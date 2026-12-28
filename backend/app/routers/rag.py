import os
import shutil
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from app.schemas import ChatRequest, ChatResponse, UploadResponse
from app.services.pdf_service import extract_and_chunk_pdf
from app.services.rag_service import store_document_and_chunks, ask_question

router = APIRouter(prefix="/api", tags=["RAG"])

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("/upload", response_model=UploadResponse)
async def upload_pdf(
    title: str = Form(...),
    file: UploadFile = File(...),
):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    file_path = os.path.join(UPLOAD_DIR, file.filename)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    total_pages, chunks = extract_and_chunk_pdf(file_path)
    if not chunks:
        raise HTTPException(status_code=400, detail="No readable text found in PDF.")

    doc_id = store_document_and_chunks(
        title=title,
        filename=file.filename,
        storage_url=f"local://{file_path}",
        total_pages=total_pages,
        chunks=chunks,
    )

    return UploadResponse(
        document_id=doc_id,
        title=title,
        total_pages=total_pages,
        chunks_indexed=len(chunks),
    )

@router.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest):
    if not request.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty.")
    result = ask_question(request.question, top_k=request.top_k)
    return ChatResponse(**result)