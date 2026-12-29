import psycopg2
from pgvector.psycopg2 import register_vector
from app.core.config import settings
from app.services.embedding_service import embed_texts, embed_query
from app.services.llm_service import generate_answer


def get_db_connection():
    conn = psycopg2.connect(settings.DATABASE_URL)
    register_vector(conn)
    return conn


def store_document_and_chunks(
    title: str,
    filename: str,
    storage_url: str,
    total_pages: int,
    chunks: list[dict],
) -> str:
    texts = [c["content"] for c in chunks]
    embeddings = embed_texts(texts)

    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO documents (title, filename, storage_url, total_pages, status)
                VALUES (%s, %s, %s, %s, 'indexed')
                RETURNING id;
                """,
                (title, filename, storage_url, total_pages),
            )
            doc_id = str(cur.fetchone()[0])

            for chunk, emb in zip(chunks, embeddings):
                cur.execute(
                    """
                    INSERT INTO document_chunks (document_id, page_number, chunk_index, content, embedding)
                    VALUES (%s, %s, %s, %s, %s);
                    """,
                    (
                        doc_id,
                        chunk["page_number"],
                        chunk["chunk_index"],
                        chunk["content"],
                        emb,
                    ),
                )
        conn.commit()
    return doc_id


def ask_question(question: str, top_k: int = 5, min_score: float = 0.25) -> dict:
    query_vec = embed_query(question)

    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT d.title, c.page_number, c.content, (c.embedding <=> %s::vector) AS distance
                FROM document_chunks c
                JOIN documents d ON c.document_id = d.id
                ORDER BY c.embedding <=> %s::vector
                LIMIT %s;
                """,
                (query_vec, query_vec, top_k),
            )
            rows = cur.fetchall()

    # Keep only chunks meeting the minimum similarity score
    rows = [r for r in rows if (1 - float(r[3])) >= min_score]
    if not rows:
        return {
            "answer": "I could not find relevant information in the uploaded university documents.",
            "citations": [],
        }

    context_blocks = []
    citations = []
    for title, page_num, content, distance in rows:
        context_blocks.append(f"[{title}, p. {page_num}]\n{content}")
        citations.append(
            {
                "doc_title": title,
                "page": page_num,
                "snippet": content[:200] + ("..." if len(content) > 200 else ""),
                "score": round(1 - float(distance), 3),
            }
        )

    context_text = "\n\n---\n\n".join(context_blocks)
    prompt = f"""You are UniMind AI, a university assistant.
Answer the student's question using ONLY the context provided below.
If the answer is not in the context, say: "I could not find this information in the uploaded university documents."
Always cite the source inline like this: [Document Title, p. X].

CONTEXT:
{context_text}

QUESTION:
{question}

ANSWER:"""

    answer = generate_answer(prompt)
    return {
        "answer": answer,
        "citations": citations,
    }