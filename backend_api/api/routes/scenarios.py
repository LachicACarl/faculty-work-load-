"""Authenticated CRUD endpoints for saved workload scenarios."""

from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from backend_api.core.database import get_db
from backend_api.models.models import Scenario, User
from backend_api.schemas.schemas import ScenarioCreate, ScenarioUpdate, ScenarioResponse
from backend_api.api.routes.auth import require_admin

router = APIRouter()


@router.post("/", response_model=ScenarioResponse, status_code=status.HTTP_201_CREATED)
def create_scenario(
    payload: ScenarioCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    duplicate = db.query(Scenario).filter(
        Scenario.created_by == current_user.id,
        Scenario.name == payload.name,
    ).first()
    if duplicate:
        raise HTTPException(status_code=409, detail="A scenario with this name already exists.")

    scenario = Scenario(
        name=payload.name,
        configuration=payload.configuration,
        created_by=current_user.id,
    )
    db.add(scenario)
    db.commit()
    db.refresh(scenario)
    return scenario


@router.get("/", response_model=list[ScenarioResponse])
def list_scenarios(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    return (
        db.query(Scenario)
        .filter(Scenario.created_by == current_user.id)
        .order_by(Scenario.updated_at.desc(), Scenario.id.desc())
        .all()
    )


@router.get("/{scenario_id}", response_model=ScenarioResponse)
def get_scenario(
    scenario_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    scenario = db.query(Scenario).filter(
        Scenario.id == scenario_id,
        Scenario.created_by == current_user.id,
    ).first()
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found.")
    return scenario


@router.put("/{scenario_id}", response_model=ScenarioResponse)
def update_scenario(
    scenario_id: int,
    payload: ScenarioUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    scenario = db.query(Scenario).filter(
        Scenario.id == scenario_id,
        Scenario.created_by == current_user.id,
    ).first()
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found.")

    changes = payload.model_dump(exclude_unset=True)
    if "name" in changes:
        duplicate = db.query(Scenario).filter(
            Scenario.created_by == current_user.id,
            Scenario.name == changes["name"],
            Scenario.id != scenario_id,
        ).first()
        if duplicate:
            raise HTTPException(status_code=409, detail="A scenario with this name already exists.")

    for key, value in changes.items():
        setattr(scenario, key, value)

    scenario.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(scenario)
    return scenario


@router.delete("/{scenario_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_scenario(
    scenario_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    scenario = db.query(Scenario).filter(
        Scenario.id == scenario_id,
        Scenario.created_by == current_user.id,
    ).first()
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found.")

    db.delete(scenario)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
