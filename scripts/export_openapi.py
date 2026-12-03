"""Write the FastAPI OpenAPI spec to a file so the frontend can generate types and zod schemas.

Usage: uv run python3 scripts/export_openapi.py [output_path]
Doesn't need the database: the connection pool is only opened at app startup.
"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.main import app  # noqa: E402

out = Path(sys.argv[1] if len(sys.argv) > 1 else "frontend/openapi.json")
out.write_text(json.dumps(app.openapi(), indent=2) + "\n")
print(f"Wrote {out}")
