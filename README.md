# UniMind AI

A web-based university assistant powered by Retrieval-Augmented Generation (RAG). Students can query official English-only university PDFs and receive grounded answers with exact page citations.

## Tech Stack
- **Frontend:** React + Vite
- **Backend:** FastAPI (Python)
- **Database:** PostgreSQL with `pgvector`
- **RAG Pipeline:** PyMuPDF, sentence-transformers (`all-MiniLM-L6-v2`), Gemini API (Ollama optional later)
- **Auth:** JWT with Role-Based Access Control (Student / Admin)

## Project Structure
- `/backend` — FastAPI server, RAG pipeline, and database models
- `/frontend` — React + Vite web interface