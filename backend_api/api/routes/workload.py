"""Workload optimization endpoints."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import exists
from typing import List
import uuid
from datetime import datetime

from backend_api.core.database import get_db
from backend_api.models import Allocation, Faculty, Section, WorkloadPolicy
from backend_api.schemas import (
    OptimizationRequest, OptimizationResponse, AllocationDetailResponse,
    WorkloadPolicyResponse
)
from backend_api.optimization_engine import (
    GeneticAlgorithm, ConstraintRepair, FeasibilityCheck,
    TabuSearch, FitnessEvaluator
)

router = APIRouter()



@router.get("/policy-profiles", response_model=List[WorkloadPolicyResponse])
def get_policy_profiles(db: Session = Depends(get_db)):
    """Return active institutional policies without creating defaults."""
    return db.query(WorkloadPolicy).filter(
        WorkloadPolicy.active.is_(True)
    ).all()



def _execute_optimization(
    request: OptimizationRequest,
    db: Session,
    persist_allocations: bool,
):
    """Execute the optimization algorithm."""
    run_id = str(uuid.uuid4())
    
    try:
        # Get policy
        if request.policy_id is not None:
            policy = db.query(WorkloadPolicy).filter(
                WorkloadPolicy.id == request.policy_id
            ).first()
        else:
            policy = db.query(WorkloadPolicy).filter(
                WorkloadPolicy.active == True
            ).first()
        
        if not policy:
            raise HTTPException(status_code=404, detail="Policy not found")
        
        # Override policy with request parameters if provided
        ft_max = request.ft_max_units if request.ft_max_units is not None else policy.ft_max_units
        pt_max = request.pt_max_units if request.pt_max_units is not None else policy.pt_max_units
        overload_limit = request.overload_limit if request.overload_limit is not None else policy.overload_limit
        spec_required = request.specialization_required if request.specialization_required is not None else policy.specialization_required
        balance_priority = request.balance_priority if request.balance_priority is not None else policy.balance_priority
        consecutive_limit = (
            request.consecutive_limit
            if request.consecutive_limit is not None
            else policy.consecutive_limit
        )
        utilization_target = (
            request.utilization_target
            if request.utilization_target is not None
            else 0.85
        )
        
        # Fetch data for optimization
        faculty_list = db.query(Faculty).filter(Faculty.available == True).all()
        active_allocation = exists().where(
            Allocation.section_id == Section.id,
            Allocation.approval_status.in_(["pending", "approved"]),
        )
        sections_list = (
            db.query(Section)
            .filter(Section.assigned.is_(False), ~active_allocation)
            .order_by(Section.id.asc())
            .all()
        )
        
        if not faculty_list or not sections_list:
            raise HTTPException(status_code=422, detail="Optimization requires available faculty and unassigned sections.")
        
        # Prepare data structures for optimization
        faculty_specs = {}
        for fac in faculty_list:
            faculty_specs[fac.id] = {
                "id": fac.id,
                "full_name": fac.full_name,
                "employment_type": fac.employment_type,
                "max_units": pt_max if fac.employment_type == "part-time" else ft_max,
                "overload_allowed": overload_limit,
                "qualifications": [
                    {
                        "degree": q.degree,
                        "specialization": q.specialization,
                        "proficiency_level": q.proficiency_level
                    }
                    for q in fac.qualifications
                ],
                "availability": [
                    {
                        "day_of_week": a.day_of_week,
                        "start_time": a.start_time,
                        "end_time": a.end_time
                    }
                    for a in fac.availability
                ]
            }
        
        sections_data = {}
        for sec in sections_list:
            subject = sec.subject
            sections_data[sec.id] = {
                "id": sec.id,
                "section_code": sec.section_code,
                "subject_id": subject.id,
                "name": subject.name,
                "code": subject.code,
                "units": subject.units,
                "required_specialization": subject.required_specialization,
                "schedule_day": sec.schedule_day,
                "schedule_start_time": sec.schedule_start_time,
                "schedule_end_time": sec.schedule_end_time,
                "enrollment": sec.enrollment,
                "min_class_size": subject.min_class_size,
                "max_class_size": subject.max_class_size,
                "room": sec.room,
                "semester": sec.semester,
                "id": sec.id,
            }
        
        policies_dict = {
            "ft_max_units": ft_max,
            "pt_max_units": pt_max,
            "overload_limit": overload_limit,
            "specialization_required": spec_required,
            "balance_priority": balance_priority,
            "consecutive_limit": consecutive_limit,
            "utilization_target": utilization_target,
        }
        
        # Generate eligible pairs without weakening institutional policy.
        constraint_repair = ConstraintRepair(faculty_specs, sections_data, policies_dict)
        eligible_pairs = [
            (fac_id, sec_id)
            for fac_id in faculty_specs
            for sec_id, section in sections_data.items()
            if (
                not spec_required
                or not section.get("required_specialization")
                or constraint_repair._has_specialization(
                    fac_id, section["required_specialization"]
                )
            )
        ]
        if not eligible_pairs:
            raise HTTPException(
                status_code=422,
                detail="No faculty-section pairs satisfy the active specialization policy."
            )

        fitness_eval = FitnessEvaluator(faculty_specs, sections_data, policies_dict)

        def penalized_fitness(allocations):
            # Feasibility dominates the objective: each hard-constraint violation
            # (including an unassigned section) outweighs any quality gain.
            return fitness_eval.evaluate(allocations) - 100.0 * len(
                constraint_repair.detect_violations(allocations)
            )
        ga = GeneticAlgorithm(
            population_size=30,
            generations=50,
            mutation_rate=0.15,
            crossover_rate=0.85,
        )
        def repair_fn(allocations):
            return constraint_repair.repair(allocations, eligible_pairs)

        def violation_count(allocations):
            return len(constraint_repair.detect_violations(allocations))

        # GA with constraint repair on the initial population and every offspring.
        best_ga = ga.evolve(
            fitness_func=lambda chromosome: penalized_fitness(chromosome.allocations),
            eligible_pairs=eligible_pairs,
            repair_fn=repair_fn,
        )

        # Refine several distinct GA elites with a hard-constraint-screened Tabu Search.
        feasibility_check = FeasibilityCheck(constraint_repair)
        candidates = []
        for elite in ga.get_elites(5):
            ts_candidate = TabuSearch(tabu_tenure=10, max_iterations=100)
            refined = ts_candidate.refine(
                initial_solution=repair_fn(elite.allocations),
                fitness_func=penalized_fitness,
                eligible_pairs=eligible_pairs,
                violation_count_fn=violation_count,
            )
            candidates.append((penalized_fitness(refined), refined, ts_candidate))
        candidates.sort(key=lambda item: item[0], reverse=True)

        # Final feasibility check with next-ranked fallback.
        best_solution = None
        ts = candidates[0][2]
        for _, refined, ts_candidate in candidates:
            if feasibility_check.is_feasible(refined):
                best_solution, ts = refined, ts_candidate
                break

        if best_solution is None:
            violations = constraint_repair.detect_violations(candidates[0][1])
            raise HTTPException(
                status_code=422,
                detail={
                    "message": "No fully feasible allocation could be generated; no allocations were saved.",
                    "violations": [
                        {
                            "type": item.type,
                            "faculty_id": item.faculty_id,
                            "section_id": item.section_id,
                            "details": item.details,
                        }
                        for item in violations
                    ],
                },
            )

        allocations_response = []
        total_fitness = fitness_eval.evaluate(best_solution)
        total_units_by_faculty = {}
        for faculty_id, section_id in best_solution:
            total_units_by_faculty[faculty_id] = (
                total_units_by_faculty.get(faculty_id, 0) + sections_data[section_id]["units"]
            )

        for faculty_id, section_id in best_solution:
            fac = faculty_specs[faculty_id]
            sec = sections_data[section_id]
            details = fitness_eval.get_allocation_details(faculty_id, section_id)
            capacity = max(int(fac["max_units"]), 1)
            workload_balance = min(1.0, total_units_by_faculty[faculty_id] / capacity)
            allocations_response.append(
                AllocationDetailResponse(
                    id=0,
                    section_id=section_id,
                    optimization_run_id=str(run_id),
                    faculty_name=fac["full_name"],
                    faculty_id=faculty_id,
                    section_code=sec["section_code"],
                    subject_name=sec["name"],
                    subject_code=sec["code"],
                    semester=sec["semester"],
                    units=sec["units"],
                    match_quality=details["match_quality"],
                    match_level=details["match_level"],
                    workload_balance=workload_balance,
                    conflict_score=0.0,
                    explanation=details["explanation"],
                    approval_status="pending",
                )
            )
            if persist_allocations:
                db.add(
                    Allocation(
                        faculty_id=faculty_id,
                        section_id=section_id,
                        optimization_run_id=run_id,
                        match_quality=details["match_quality"],
                        workload_balance=workload_balance,
                        conflict_score=0.0,
                        explanation=details["explanation"],
                        approval_status="pending",
                    )
                )

        if persist_allocations:
            try:
                db.commit()
            except Exception:
                db.rollback()
                raise

        avg_match = (sum(a.match_quality for a in allocations_response) / len(allocations_response)
                    if allocations_response else 0.0)
        
        return OptimizationResponse(
            run_id=run_id,
            timestamp=datetime.utcnow(),
            status="success",
            allocations=allocations_response,
            total_fitness=total_fitness,
            avg_match_quality=avg_match,
            total_conflicts=len([a for a in allocations_response if a.conflict_score > 0]),
            facultyWithConflicts=[a.faculty_name for a in allocations_response if a.conflict_score > 0],
            metrics={
                "ga_generations": len(ga.fitness_history),
                "ts_iterations": len(ts.iteration_history),
                "total_sections": len(sections_list),
                "assigned_sections": len(allocations_response),
                "unassigned_sections": len(sections_list) - len(allocations_response)
            }
        )
    
    except HTTPException:
        db.rollback()
        raise
    except Exception:
        db.rollback()
        raise HTTPException(status_code=500, detail="Workload optimization failed. Check the protected server logs.")


@router.post("/optimize", response_model=OptimizationResponse)
def run_optimization(
    request: OptimizationRequest,
    db: Session = Depends(get_db),
):
    """Run optimization and persist pending allocations."""
    return _execute_optimization(request, db, persist_allocations=True)


@router.post("/simulate", response_model=OptimizationResponse)
def simulate_optimization(
    request: OptimizationRequest,
    db: Session = Depends(get_db),
):
    """Run a non-persisting scenario preview."""
    return _execute_optimization(request, db, persist_allocations=False)



@router.get("/allocations", response_model=List[AllocationDetailResponse])
def get_allocations(run_id: str = None, db: Session = Depends(get_db)):
    """Read persisted allocations without changing their status or data."""
    query = db.query(Allocation)
    if run_id:
        query = query.filter(Allocation.optimization_run_id == run_id)

    allocations = query.all()
    result = []

    for alloc in allocations:
        faculty = alloc.faculty
        section = alloc.section
        subject = section.subject

        result.append(AllocationDetailResponse(
            id=alloc.id,
            faculty_name=faculty.full_name,
            faculty_id=faculty.id,
            section_id=section.id,
            optimization_run_id=alloc.optimization_run_id,
            section_code=section.section_code,
            subject_name=subject.name,
            subject_code=subject.code,
            semester=section.semester,
            schedule_day=section.schedule_day,
            schedule_start_time=section.schedule_start_time,
            schedule_end_time=section.schedule_end_time,
            room=section.room,
            units=subject.units,
            match_quality=alloc.match_quality,
            match_level="Exact" if alloc.match_quality > 0.8 else "Partial" if alloc.match_quality > 0.5 else "Unmatched",
            workload_balance=alloc.workload_balance,
            conflict_score=alloc.conflict_score,
            explanation=alloc.explanation,
            approval_status=alloc.approval_status
        ))

    return result


@router.put("/allocations/{allocation_id}/status")
def update_allocation_status(
    allocation_id: int,
    status: str,
    db: Session = Depends(get_db)
):
    """Update the approval status of an allocation."""
    allocation = db.query(Allocation).filter(Allocation.id == allocation_id).first()
    
    if not allocation:
        raise HTTPException(status_code=404, detail="Allocation not found")
    
    if status not in ["pending", "approved", "flagged"]:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    allocation.approval_status = status
    if status == "approved":
        allocation.section.assigned = True
    elif status == "flagged":
        allocation.section.assigned = False
    db.commit()
    
    return {
        "id": allocation.id,
        "status": allocation.approval_status,
        "message": f"Allocation status updated to {status}"
    }
