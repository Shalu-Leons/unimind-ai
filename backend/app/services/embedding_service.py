import os
from google import genai

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

def embed_query(text: str) -> list[float]:
    result = client.models.embed_content(
        model="text-embedding-004",
        contents=text,
    )
    return result.embeddings[0].values

def embed_texts(texts: list[str]) -> list[list[float]]:
    if not texts:
        return []
    result = client.models.embed_content(
        model="text-embedding-004",
        contents=texts,
    )
    return [emb.values for emb in result.embeddings]