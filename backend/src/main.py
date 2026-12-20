import uvicorn
from fastapi import FastAPI

import sys
from pathlib import Path

sys.path.append(str(Path(__file__).parent.parent))

from src.backend.summarize import router as summarize_router

app = FastAPI(
    title="MeetingSummaryApp"
)

app.include_router(summarize_router)

@app.get(
    "/health",
    tags=["Health"]
)
async def health():
    return {"status": "OK"}

if __name__ == "__main__":
    uvicorn.run("main:app", host="localhost", port=8000, reload=True)