# Buildathon2026 — SentinelSMS

AI-powered SMS scam detection. This repo contains the **backend** (FastAPI):
a `POST /api/v1/analyze` endpoint that scores an SMS message, recommends an
action, and explains why. See `demo-backend-plan.md` for the product plan.

## Setup

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## Running the tests

```bash
pytest                       # run all tests with coverage (config in pyproject.toml)
```

Useful variants:

```bash
pytest -v                    # verbose, one line per test
pytest tests/test_risk.py    # a single test file
pytest -k analyze            # only tests matching "analyze"
pytest -x                    # stop at the first failure
```

Coverage is reported automatically (`--cov=app`). For an HTML report:

```bash
pytest --cov-report=html     # then open htmlcov/index.html
```

## Running the API

```bash
uvicorn app.main:app --reload
```

- Health check: `curl localhost:8000/health`
- Analyze a message:
  ```bash
  curl -X POST localhost:8000/api/v1/analyze \
    -H 'Content-Type: application/json' \
    -d '{"message":"Your bank account is locked, verify now http://x.xyz"}'
  ```
- Interactive API docs (Swagger): http://localhost:8000/docs
