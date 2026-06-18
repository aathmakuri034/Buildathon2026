"""POST /api/v1/analyze — analyze an SMS message for scam signals."""

from fastapi import APIRouter, Depends, HTTPException, status

from app.schemas import AnalysisData, AnalyzeRequest, AnalyzeResponse, ErrorResponse
from app.services.analyzer import Analyzer, AnalyzerError, StubAnalyzer
from app.services.risk import map_action

router = APIRouter(prefix="/api/v1", tags=["analyze"])

# Default analyzer. Swap the return value (or override in tests via
# app.dependency_overrides) to plug in the real LLM-backed analyzer.
_default_analyzer = StubAnalyzer()


def get_analyzer() -> Analyzer:
    """Provide the analyzer implementation used by the endpoint."""
    return _default_analyzer


@router.post(
    "/analyze",
    response_model=AnalyzeResponse,
    responses={502: {"model": ErrorResponse}},
    summary="Analyze an SMS message for scam signals",
)
async def analyze(
    payload: AnalyzeRequest,
    analyzer: Analyzer = Depends(get_analyzer),
) -> AnalyzeResponse:
    """Run scam analysis and return a risk score, action, and explanation."""
    try:
        result = await analyzer.analyze(payload.message)
    except AnalyzerError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to analyze message at this time.",
        ) from exc

    return AnalyzeResponse(
        data=AnalysisData(
            risk_score=result.risk_score,
            action=map_action(result.risk_score),
            detected_signals=result.detected_signals,
            explanation=result.explanation,
        )
    )
