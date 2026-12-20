from pydantic import BaseModel
from typing import Annotated
from pydantic.types import StringConstraints

StripedStr = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=20_000)]

class ClientRequest(BaseModel):
    transcript: StripedStr