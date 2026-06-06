import sys
import io

# Enforce UTF-8 encoding on standard streams to avoid 'charmap' codec errors on Windows
if sys.stdout and sys.stdout.encoding != 'utf-8':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except AttributeError:
        sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

if sys.stderr and sys.stderr.encoding != 'utf-8':
    try:
        sys.stderr.reconfigure(encoding='utf-8')
    except AttributeError:
        sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers.studio import router as studio_router
from routers.templates import router as templates_router
from routers.versions import router as versions_router
from routers.auth import router as auth_router
from routers.projects import router as projects_router
from routers.settings import router as settings_router
from database import init_db

# Initialize database tables
init_db()

app = FastAPI(title="BuildX Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(projects_router)
app.include_router(settings_router)
app.include_router(studio_router)
app.include_router(templates_router)
app.include_router(versions_router)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
