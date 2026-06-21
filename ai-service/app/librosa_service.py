import librosa
import numpy as np
from pydub import AudioSegment
import os
from typing import Dict, Any

def analyze_audio_with_clap(audio_path: str) -> Dict[str, Any]:
    try:
        if not audio_path.lower().endswith('.wav'):
            audio = AudioSegment.from_file(audio_path)
            if audio.channels > 1:
                audio = audio.set_channels(1)
            audio = audio.set_frame_rate(22050)
            wav_path = audio_path.rsplit('.', 1)[0] + "_temp.wav"
            audio.export(wav_path, format="wav")
            audio_path = wav_path
        else:
            wav_path = None

        y, sr = librosa.load(audio_path, sr=22050, mono=True, duration=120)
        tempo_result = librosa.beat.beat_track(y=y, sr=sr)
        tempo = float(tempo_result[0]) if isinstance(tempo_result[0], (list, np.ndarray)) else float(tempo_result[0])
        rms = float(np.mean(librosa.feature.rms(y=y)))
        spectral_centroid = float(np.mean(librosa.feature.spectral_centroid(y=y, sr=sr)))
        zcr = float(np.mean(librosa.feature.zero_crossing_rate(y)))
        mood_description = _infer_mood_from_features(tempo, rms, spectral_centroid)
        features = {
            "tempo": round(tempo, 1),
            "energy": round(rms, 4),
            "brightness": round(spectral_centroid, 1),
            "zero_crossing_rate": round(zcr, 4),
            "duration_sec": round(float(librosa.get_duration(y=y, sr=sr)), 1)
        }
        if wav_path and os.path.exists(wav_path):
            os.remove(wav_path)

        return {
            "mood_description": mood_description,
            "features": features
        }
    except Exception as e:
        print(f"Audio analysis error: {e}")
        return {
            "mood_description": "atmospheric and emotional music piece",
            "features": {"error": str(e)}
        }

def _infer_mood_from_features(tempo: float,
                              energy: float,
                              brightness: float) -> str:
    descriptors = []
    if energy > 0.12:
        descriptors.append("energetic and powerful")
    elif energy > 0.07:
        descriptors.append("moderately energetic")
    else:
        descriptors.append("calm and introspective")

    if tempo > 140:
        descriptors.append("fast-paced and driving")
    elif tempo > 110:
        descriptors.append("mid-tempo with steady groove")
    else:
        descriptors.append("slow and atmospheric")

    if brightness > 3200:
        descriptors.append("bright and sparkling")
    elif brightness > 2200:
        descriptors.append("warm and clear")
    else:
        descriptors.append("dark and moody")

    return ", ".join(descriptors)