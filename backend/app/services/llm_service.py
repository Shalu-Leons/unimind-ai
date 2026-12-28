from google import genai
from app.core.config import settings

def generate_answer(prompt: str) -> str:
    provider = settings.LLM_PROVIDER.lower()

    if provider == "gemini":
        if not settings.GEMINI_API_KEY:
            raise ValueError("GEMINI_API_KEY is not set in backend/.env")
        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=prompt,
        )
        return response.text

    elif provider == "ollama":
        raise NotImplementedError("Ollama provider will be wired up in a later step.")

    else:
        raise ValueError(f"Unsupported LLM_PROVIDER: {provider}")