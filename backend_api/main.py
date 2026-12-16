"""Faculty Workload Allocation System - FastAPI Backend"""
from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from backend_api.core.config import settings
from backend_api.core.database import init_db
from backend_api.api.routes import health, faculty, curriculum, workload, analytics, reports, institutional
from backend_api.api.routes import auth, scenarios
from backend_api.api.routes.auth import require_admin


# Initialize database on startup
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    if settings.APP_ENV == "production":
        raise RuntimeError(
            "Production startup is blocked: institutional identity and authorization "
            "integration has not been implemented or approved."
        )
    init_db()
    print("âœ“ Database initialized")
    yield
    # Shutdown
    print("âœ“ Application shutting down")


# Create FastAPI app
app = FastAPI(
    title="Faculty Workload Allocation System",
    description="Optimization-based faculty workload allocation using Modified Hybrid GA + Tabu Search",
    version="1.0.0",
    lifespan=lifespan
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5175",
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(health.router, tags=["Health"])
app.include_router(auth.router, prefix="/auth", tags=["Authentication"])
app.include_router(faculty.router, prefix="/api/faculty", tags=["Faculty"], dependencies=[Depends(require_admin)])
app.include_router(curriculum.router, prefix="/api/curriculum", tags=["Curriculum"], dependencies=[Depends(require_admin)])
app.include_router(workload.router, prefix="/api/workload", tags=["Workload"], dependencies=[Depends(require_admin)])
app.include_router(scenarios.router, prefix="/api/scenarios", tags=["Scenarios"], dependencies=[Depends(require_admin)])
app.include_router(analytics.router, prefix="/api/analytics", tags=["Analytics"], dependencies=[Depends(require_admin)])
app.include_router(reports.router, prefix="/api/reports", tags=["Reports"], dependencies=[Depends(require_admin)])
app.include_router(institutional.router, prefix="/api/institutional", tags=["Institutional"], dependencies=[Depends(require_admin)])


# Global exception handler
@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error. Check protected server logs."}
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "backend_api.main:app",
        host="127.0.0.1",
        port=8001,
        reload=True
    )


