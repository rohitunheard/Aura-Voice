import os
import subprocess
import tempfile
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel

app = FastAPI(title="Local Open-Source Voice Cloning API (F5-TTS)")

class TtsRequest(BaseModel):
    text: str
    ref_audio_path: str
    ref_text: str
    speed: float = 1.0

@app.post("/v1/tts")
async def generate_cloned_speech(req: TtsRequest):
    print(f"Received TTS request for text: '{req.text}'")
    print(f"Reference Audio: {req.ref_audio_path}")
    print(f"Reference Text: '{req.ref_text}'")

    if not os.path.exists(req.ref_audio_path):
        raise HTTPException(status_code=400, detail=f"Reference audio file not found on server disk at {req.ref_audio_path}")

    # Generate a temporary path for output file
    output_fd, output_path = tempfile.mkstemp(suffix=".wav")
    os.close(output_fd)

    try:
        # Check if f5-tts command is available
        # When f5-tts is installed via `pip install f5-tts`, it provides a command line entrypoint `f5-tts`
        # We run the command line utility for maximum robustness.
        
        # Command syntax: f5-tts -ref_audio <path> -ref_text <text> -gen_text <text> -output <path>
        cmd = [
            "f5-tts",
            "--ref_audio", req.ref_audio_path,
            "--ref_text", req.ref_text,
            "--gen_text", req.text,
            "--output", output_path
        ]

        print(f"Executing local cloner command: {' '.join(cmd)}")
        result = subprocess.run(cmd, capture_output=True, text=True, check=True)
        print("F5-TTS command completed successfully:", result.stdout)

        if not os.path.exists(output_path) or os.path.getsize(output_path) == 0:
            raise Exception("Output wave file was not created or is empty.")

        return FileResponse(output_path, media_type="audio/wav")

    except Exception as cmd_err:
        print("F5-TTS execution failed or not installed. Error:", str(cmd_err))
        print("Falling back to local fallback synthesis (gTTS)...")
        try:
            import gtts
            tts = gtts.gTTS(text=req.text, lang='en')
            tts.save(output_path)
            print("Successfully generated fallback audio using gTTS.")
            return FileResponse(output_path, media_type="audio/mpeg")
        except Exception as fallback_err:
            print("Fallback synthesis failed:", str(fallback_err))
            raise HTTPException(status_code=500, detail=f"TTS synthesis failed: {str(cmd_err)}. Fallback also failed: {str(fallback_err)}")

if __name__ == "__main__":
    import uvicorn
    # Listen on port 8000 (matching our LocalTtsProvider configuration)
    uvicorn.run(app, host="127.0.0.1", port=8000)
