import json
import os
import sys

from app.main import app

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))


def export_schema() -> None:
    openapi_schema = app.openapi()

    os.makedirs("docs", exist_ok=True)

    with open("docs/openapi.json", "w", encoding="utf-8") as f:
        json.dump(openapi_schema, f, indent=2)

    print("✅ OpenAPI schema exportado exitosamente en docs/openapi.json")


if __name__ == "__main__":
    export_schema()
