"""Import all models to register with SQLAlchemy."""
from backend_api.models.models import (
    User,
    UserSession,
    Faculty,
    Qualification,
    Availability,
    Subject,
    Section,
    WorkloadPolicy,
    Allocation,
    Scenario,
)

__all__ = [
    "User",
    "UserSession",
    "Faculty",
    "Qualification",
    "Availability",
    "Subject",
    "Section",
    "WorkloadPolicy",
    "Allocation",
    "Scenario",
]


