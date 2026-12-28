from pydantic import BaseModel

class ChatRequest(BaseModel):
    question: str
    top_k: int = 5

class Citation(BaseModel):
    doc_title: str
    page: int
    snippet: str
    score: float

class ChatResponse(BaseModel):
    answer: str
    citations: list[Citation]

class UploadResponse(BaseModel):
    document_id: str
    title: str
    total_pages: int
    chunks_indexed: int