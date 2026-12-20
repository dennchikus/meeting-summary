from pydantic import BaseModel

class Task(BaseModel):
    description: str
    assignee: str | None
    deadline: str | None

class SummarizeResponse(BaseModel):
    summary: str
    tasks: list[Task]