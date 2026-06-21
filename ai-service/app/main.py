from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Dict, Any
import tempfile
import os
import shutil
import  logging
from .librosa_service import analyze_audio_with_clap
from .llama_service import generate_story
from .pollai_service import generate_image

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(message)s",
    datefmt="%H:%M:%S"
)
logger = logging.getLogger("uvicorn")

app = FastAPI(title="Music Story AI Service v3 - API Only")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], allow_methods=["*"], allow_headers=["*"]
)

class ProcessResponse(BaseModel):
    mood: str
    features: Dict[str, Any]
    story: str
    imageUrl: str

@app.post("/process", response_model=ProcessResponse)
async def process(file: UploadFile = File(...)):
    logger.info(f"Received a file: {file}")
    suffix = os.path.splitext(file.filename or "audio.mp3")[1]
    logger.info(f"Suffix: {suffix}")
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        shutil.copyfileobj(file.file, tmp)
        tmp_path = tmp.name
        logger.info(f"Temporary file path: {tmp_path}")

    try:
        clap_result = analyze_audio_with_clap(tmp_path)
        mood = clap_result["mood_description"]
        features = clap_result["features"]
        story = generate_story(features, mood)
        image_url = generate_image(mood, story)

        pr_resp = ProcessResponse(mood=mood,
                         features=features,
                         story=story,
                         imageUrl=image_url)
        return pr_resp
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if os.path.exists(tmp_path):
            os.unlink(tmp_path)
