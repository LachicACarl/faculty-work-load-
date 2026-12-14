"""Analytics and KPI endpoints."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import datetime, timedelta

from backend_api.core.database import get_db
from backend_api.models import Allocation, Faculty, Section, Subject
from backend_api.schemas import KPIHistory, KPIDataPoint

router = APIRouter()


@router.get("/kpi-history", response_model=KPIHistory)
def get_kpi_history(db: Session = Depends(get_db)):
    """Return current KPI values derived from persisted database records."""
    allocations = db.query(Allocation).all()
    faculty_list = db.query(Faculty).all()
    sections_list = db.query(Section).all()
    subjects_list = db.query(Subject).all()

    total_units = sum(subject.units for subject in subjects_list)
    assigned_units = sum(
        section.subject.units for section in sections_list if section.assigned
    )
    utilization = (
        (assigned_units / total_units) * 100 if total_units > 0 else 0.0
    )

    avg_match = (
        sum(allocation.match_quality for allocation in allocations)
        / len(allocations)
        if allocations else 0.0
    )

    conflicts = sum(
        1 for allocation in allocations if allocation.conflict_score > 0
    )

    today = datetime.utcnow().strftime("%Y-%m-%d")
    kpi_points = [
        KPIDataPoint(
            timestamp=today,
            metric_name="faculty_utilization",
            value=utilization,
        ),
        KPIDataPoint(
            timestamp=today,
            metric_name="avg_match_quality",
            value=avg_match * 100,
        ),
        KPIDataPoint(
            timestamp=today,
            metric_name="conflict_frequency",
            value=conflicts,
        ),
    ]

    return KPIHistory(
        kpi_points=kpi_points,
        metric_summary={
            "avg_utilization": utilization,
            "avg_match_quality": avg_match,
            "total_conflicts": conflicts,
            "faculty_count": len(faculty_list),
        },
    )


@router.get("/conflict-analysis")
def analyze_conflicts(db: Session = Depends(get_db)):
    """Analyze conflicts in current allocations."""
    allocations = db.query(Allocation).all()
    
    conflicts_by_faculty = {}
    for alloc in allocations:
        if alloc.conflict_score > 0:
            fac_name = alloc.faculty.full_name
            if fac_name not in conflicts_by_faculty:
                conflicts_by_faculty[fac_name] = []
            conflicts_by_faculty[fac_name].append({
                "section": alloc.section.section_code,
                "conflict_score": alloc.conflict_score,
                "details": f"Conflict: {alloc.conflict_score:.0%} severity"
            })
    
    return {
        "total_conflicts": sum(1 for a in allocations if a.conflict_score > 0),
        "conflicts_by_faculty": conflicts_by_faculty,
        "timestamp": datetime.utcnow()
    }
