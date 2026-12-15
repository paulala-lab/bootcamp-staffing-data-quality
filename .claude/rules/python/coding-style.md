---
paths:
  - "**/*.py"
  - "**/*.pyi"
---
# Python Coding Style

> This file extends [common/coding-style.md](../common/coding-style.md) with Python specific content.

## Standards

- Follow **PEP 8** conventions
- Use **type annotations** on all function signatures

## Service Layout (FastAPI / backend services)

Vertical slices, one folder per bounded context. Each slice co-locates its routes, schemas, domain logic, and persistence models so the cohesion lives in the filesystem rather than in the developer's head.

```text
src/<package_name>/
├── app.py              # composition root — app factory, middleware, routers
├── main.py             # entry point
├── config.py           # env-driven settings
├── logging_config.py
├── auth/               # bounded context: authentication
│   ├── dependencies.py
│   ├── validator.py
│   ├── user.py         # the AuthUser dataclass / token model
│   └── __init__.py
├── projects/           # bounded context: projects
│   ├── routes.py
│   ├── service.py      # use-cases, business rules, validation
│   ├── models.py       # SQLAlchemy ORM
│   ├── schemas.py      # Pydantic DTOs
│   └── authz.py        # role/scope rules specific to this context
├── users/
│   ├── routes.py
│   ├── models.py
│   ├── schemas.py
│   └── upsert.py
├── audit/
│   ├── routes.py
│   ├── middleware.py   # access-log middleware lives with the audit context
│   ├── models.py
│   └── schemas.py
└── shared/
    ├── db/             # Base, session factory, naming convention, shared enums
    └── middleware/     # cross-cutting (CSRF, request-id)
```

### Anti-pattern: technology-axis top level

```text
src/<package_name>/
├── routes/       ← 40 files, alphabetical, tells you nothing
├── schemas/      ← mirror of routes; every feature touches two places
├── models/
├── services/
└── middleware/
```

This is a FastAPI tutorial shape. It scales badly: adding a feature means touching five parallel trees, and cross-cutting concerns disguise themselves as feature-specific ones. Prefer vertical slices from day one.

### Python package naming

The package name is the **domain**, not the transport or the technology.

- **Good**: `sales_assistant`, `rfp_analyzer`, `product_recommender`
- **Bad**: `sales_assistant_api`, `rfp_analyzer_service`, `product_recommender_backend`

The `_api` / `_service` / `_backend` suffix leaks implementation into a name that appears in every import statement. If the service grows a second transport (gRPC, MCP, a CLI) the suffix becomes a lie.

## Immutability

Prefer immutable data structures:

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class User:
    name: str
    email: str

from typing import NamedTuple

class Point(NamedTuple):
    x: float
    y: float
```

## Formatting

- **black** for code formatting
- **isort** for import sorting
- **ruff** for linting

## Reference

See skill: `python-patterns` for comprehensive Python idioms and patterns.
