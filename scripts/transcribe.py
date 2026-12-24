#!/usr/bin/env python3
"""Transcribe the narration reference with word timestamps (local faster-whisper)."""
import json, sys, os
from faster_whisper import WhisperModel

audio = sys.argv[1]
out_json = sys.argv[2]
model_name = sys.argv[3] if len(sys.argv) > 3 else "small.en"
import wave, numpy as np
with wave.open(audio, "rb") as wf:
    assert wf.getframerate() == 16000 and wf.getnchannels() == 1 and wf.getsampwidth() == 2, "need 16k mono s16le wav"
    pcm = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
model = WhisperModel(model_name, device="cpu", compute_type="int8", cpu_threads=2)
segments, info = model.transcribe(
    pcm, language="en", beam_size=5, word_timestamps=True,
    vad_filter=True, vad_parameters={"min_silence_duration_ms": 300},
    condition_on_previous_text=True,
)
res = {"audio": audio, "model": model_name, "duration": info.duration,
       "language": info.language, "language_probability": info.language_probability,
       "segments": []}
for s in segments:
    res["segments"].append({
        "id": s.id, "start": round(s.start, 3), "end": round(s.end, 3),
        "text": s.text.strip(), "avg_logprob": s.avg_logprob,
        "no_speech_prob": s.no_speech_prob,
        "words": [{"start": round(w.start, 3), "end": round(w.end, 3),
                   "word": w.word, "prob": round(w.probability, 3)} for w in (s.words or [])],
    })
    print(f"[{s.start:7.2f}-{s.end:7.2f}] {s.text.strip()}", flush=True)
os.makedirs(os.path.dirname(out_json) or ".", exist_ok=True)
with open(out_json, "w") as f:
    json.dump(res, f, indent=1)
print("DONE", out_json, len(res["segments"]))
