from app.services.pdf_service import extract_and_chunk_pdf
from app.services.rag_service import store_document_and_chunks, ask_question

total_pages, chunks = extract_and_chunk_pdf("sample.pdf")
print(f"Extracted {len(chunks)} chunks from {total_pages} pages.")

doc_id = store_document_and_chunks(
    title="Sample University Doc",
    filename="sample.pdf",
    storage_url="local://sample.pdf",
    total_pages=total_pages,
    chunks=chunks,
)
print(f"Indexed document ID: {doc_id}")

from app.services.rag_service import ask_question

result = ask_question("How much total fee amount was paid and what is the receipt number?")
print("\n--- ANSWER ---")
print(result["answer"])
print("\n--- CITATIONS ---")
for c in result["citations"]:
    print(f"- {c['doc_title']} (p. {c['page']}) | similarity: {c['score']}")