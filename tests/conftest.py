"""Shared fixtures and test doubles for the analyzer seam."""

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.routes.analyze import get_analyzer
from app.services.analyzer import AnalysisResult, AnalyzerError


class FixedAnalyzer:
    """Analyzer returning a preset result — keeps endpoint tests deterministic."""

    def __init__(self, result: AnalysisResult) -> None:
        self._result = result

    async def analyze(self, message: str) -> AnalysisResult:
        return self._result


class FailingAnalyzer:
    """Analyzer that always raises, to exercise the 502 path."""

    async def analyze(self, message: str) -> AnalysisResult:
        raise AnalyzerError("upstream boom")


@pytest.fixture
def client() -> TestClient:
    """TestClient backed by the default (stub) analyzer."""
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def override_analyzer():
    """Return a callable that swaps in a given analyzer via dependency override."""

    def _override(analyzer) -> None:
        app.dependency_overrides[get_analyzer] = lambda: analyzer

    yield _override
    app.dependency_overrides.clear()
