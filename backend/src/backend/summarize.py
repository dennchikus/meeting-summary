from fastapi import APIRouter, HTTPException
from openai import APITimeoutError, APIConnectionError, APIStatusError
from pydantic import ValidationError

from schemas.clientrequest import ClientRequest
from schemas.server_response import SummarizeResponse, Task
from backend.ai import transcript_to_json

router = APIRouter(tags=["Обработка"])

@router.post(
    path="/api/summarize",
    response_model= SummarizeResponse
)
async def summarize(
        client_text: ClientRequest
):
    try:
        result = await transcript_to_json(transcript=client_text.transcript)
    except APITimeoutError:
        raise HTTPException(
            status_code=504,
            detail="Модель не успела ответить. Попробуйте ещё раз"
        )
    except ValidationError:
        raise HTTPException(
            status_code=502,
            detail="Модель вернула некорректный ответ. Попробуйте ещё раз"
        )
    except (APIConnectionError, APIStatusError):
        raise HTTPException(
            status_code=502,
            detail="Сервис модели временно недоступен. Попробуйте ещё раз"
        )
    summary: str = result.summary
    tasks: list[Task] = result.tasks

    return {
        "summary": summary,
        "tasks": tasks
    }

