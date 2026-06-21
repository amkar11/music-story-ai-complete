import urllib.parse

def generate_image(mood: str, story: str) -> str:
    prompt = f"""Cinematic digital illustration inspired by music.
Mood: {mood}.
Scene should reflect this story: {story[:350]}.
Atmospheric lighting, highly detailed, epic composition, masterpiece, best quality, vibrant colors"""

    encoded_prompt = urllib.parse.quote(prompt)
    image_url = (
        f"https://image.pollinations.ai/prompt/{encoded_prompt}"
        f"?width=1024&height=1024&safe=false&model=flux"
    )
    return image_url