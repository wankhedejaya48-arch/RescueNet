"""HeatWatch API application entry point."""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from routes.advisories import router as advisories_router
from routes.ai_intelligence import ai_router
from routes.forecast import router as forecast_router
from routes.health_impact import router as health_impact_router
from routes.intelligence import router as intelligence_router
from routes.observations import router as observations_router
from routes.risk import router as risk_router
from routes.survey import router as survey_router
from routes.thermal import router as thermal_router
from routes.wards import router as wards_router
from routes.weather import router as weather_router

app = FastAPI(
    title="HeatWatch API",
    version="1.0.0",
    description="Human-Centric Heatwave Early Warning & Thermal Stress Monitoring System.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(
    request: Request, exc: Exception
) -> JSONResponse:
    """Avoid leaking implementation details while preserving a consistent API error."""
    return JSONResponse(
        status_code=500,
        content={"detail": f"An unexpected server error occurred: {str(exc)}"},
    )


@app.get("/health", tags=["System"])
async def health_check() -> dict[str, str]:
    return {"status": "ok", "service": "heatwatch-api"}


app.include_router(weather_router)
app.include_router(forecast_router)
app.include_router(risk_router)
app.include_router(thermal_router)
app.include_router(intelligence_router)
app.include_router(wards_router)
app.include_router(advisories_router)
app.include_router(health_impact_router)
app.include_router(ai_router)
app.include_router(observations_router)
app.include_router(survey_router)
