import os
from groq import Groq
from typing import Dict, Any

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")

def generate_story(features: Dict[str, Any], mood: str) -> str:
    if not GROQ_API_KEY:
        return f"""**Początek:** W krainie {mood} pewna postać wyruszyła w niezwykłą podróż.

**Rozwinięcie:** Muzyka prowadziła ją przez emocje i przeszkody.

**Zakończenie:** Echo tej historii zostało w niej na zawsze."""

    client = Groq(api_key=GROQ_API_KEY)

    prompt = f"""Opis muzyki: {mood}
Cechy audio: {features}

Stwórz krótką, angażującą historię po polsku z wyraźną strukturą:
**Początek:**
**Rozwinięcie:**
**Zakończenie:**

Historia powinna mieć 180-250 słów."""

    try:
        completion = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {
                    "role": "system",
                    "content": "Jesteś kreatywnym pisarzem. Zawsze używaj struktury **Początek:** / **Rozwinięcie:** / **Zakończenie:**"
                },
                {"role": "user", "content": prompt}
            ],
            temperature=0.85,
            max_tokens=650
        )
        return completion.choices[0].message.content.strip()
    except Exception as e:
        return f"Błąd Llama 3: {str(e)}"