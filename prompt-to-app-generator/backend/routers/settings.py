from fastapi import APIRouter

router = APIRouter(prefix="/api/settings", tags=["Settings"])

@router.get("/")
async def get_settings():
    return {"theme": "dark", "notifications": True}

@router.post("/")
async def update_settings(settings: dict):
    return {"status": "success", "settings": settings}
