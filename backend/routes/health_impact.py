"""Scientific health impact model architecture (mortality & hospitalization estimation framework)."""

from fastapi import APIRouter

router = APIRouter(prefix="/api", tags=["Health Impact"])


@router.get("/health-impact")
async def get_health_impact_architecture() -> dict:
    """Return health impact model status and scientific methodology specifications.

    No unvalidated or synthetic clinical predictions are returned.
    """
    return {
        "status": "DATASET_REQUIRED",
        "model_architecture": "Distributed Lag Non-Linear Model (DLNM) & Generalised Additive Models (GAM)",
        "objective": "Estimate attributable fraction and relative risk of heat-related hospitalizations and excess mortality in Pune.",
        "prerequisites": [
            "Minimum 3-5 years daily ward-level/district all-cause and cardiovascular/respiratory mortality time series.",
            "Daily public and private hospital admissions data for heat exhaustion, heat stroke, and acute dehydration.",
            "Independent demographic and socioeconomic vulnerability covariates (Census/PMC).",
        ],
        "potential_outputs": [
            "Heat-related hospitalization risk index (relative risk ratio)",
            "Heat-related excess mortality risk band",
            "Population-attributable heat strain burden",
        ],
        "safeguard_notice": "Scientific integrity safeguard: In the absence of an empirically validated municipal health dataset, no arbitrary mortality figures are displayed.",
    }
