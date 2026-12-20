import uvicorn
from fastapi import FastAPI

app = FastAPI(
    title="MeetingSummaryApp"
)

@app.get(
    "/health",
    tags=["Health"]
)
async def health():
    return {"status": "OK"}

if __name__ == "__main__":
    uvicorn.run("main:app", host="localhost", port=8000, reload=True)