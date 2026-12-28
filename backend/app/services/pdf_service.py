import fitz  # PyMuPDF

def extract_and_chunk_pdf(file_path: str, chunk_size: int = 500, overlap: int = 100) -> tuple[int, list[dict]]:
    """
    Extracts text from a PDF page-by-page and splits it into overlapping chunks.
    Returns: (total_pages, list_of_chunk_dicts)
    """
    doc = fitz.open(file_path)
    total_pages = len(doc)
    chunks = []
    chunk_index = 0

    for page_idx in range(total_pages):
        page_number = page_idx + 1
        text = doc[page_idx].get_text("text").strip()
        if not text:
            continue

        start = 0
        while start < len(text):
            end = start + chunk_size
            chunk_text = text[start:end].strip()
            if chunk_text:
                chunks.append({
                    "page_number": page_number,
                    "chunk_index": chunk_index,
                    "content": chunk_text,
                })
                chunk_index += 1
            start += chunk_size - overlap

    doc.close()
    return total_pages, chunks