import os
import logging
from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel, HttpUrl
from downloader import VideoDownloader

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("api")

app = FastAPI(
    title="Social Media Video Downloader Web Service",
    description="Backend service for extracting video quality options and downloading media from YouTube, Instagram, Facebook, etc.",
    version="1.0.0"
)

# Enable CORS for mobile web app clients
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

downloader = VideoDownloader()

class AnalyzeRequest(BaseModel):
    url: str

class DownloadRequest(BaseModel):
    url: str
    format_id: str = "best"

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "Social Video Downloader API",
        "supported_platforms": ["YouTube", "Instagram", "Facebook", "TikTok", "X / Twitter"]
    }

@app.post("/api/analyze")
def analyze_video(payload: AnalyzeRequest):
    """Analyze video URL and return title, thumbnail, duration, and list of resolution options."""
    if not payload.url or not payload.url.strip():
        raise HTTPException(status_code=400, detail="URL cannot be empty")
    
    url = payload.url.strip()
    logger.info(f"Analyzing URL: {url}")
    try:
        data = downloader.analyze_url(url)
        return data
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        logger.error(f"Unexpected analysis error: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to analyze video: {str(e)}")

def remove_file(filepath: str):
    """Cleanup temporary downloaded file after serving."""
    try:
        if os.path.exists(filepath):
            os.remove(filepath)
            # Remove parent directory if temporary
            parent = os.path.dirname(filepath)
            if "video_downloader_" in parent and os.path.exists(parent):
                os.rmdir(parent)
    except Exception as e:
        logger.warning(f"Failed to cleanup temp file {filepath}: {e}")

@app.post("/api/download")
def download_video(payload: DownloadRequest, background_tasks: BackgroundTasks):
    """Download video in selected resolution and stream the resulting file."""
    if not payload.url or not payload.url.strip():
        raise HTTPException(status_code=400, detail="URL cannot be empty")

    url = payload.url.strip()
    format_id = payload.format_id or "best"
    logger.info(f"Downloading URL: {url} with format_id: {format_id}")

    try:
        file_path = downloader.download_video(url, format_id=format_id)
        if not file_path or not os.path.exists(file_path):
            raise HTTPException(status_code=500, detail="Downloaded file not found.")

        filename = os.path.basename(file_path)
        background_tasks.add_task(remove_file, file_path)

        media_type = "video/mp4"
        if filename.endswith(".mp3"):
            media_type = "audio/mpeg"

        return FileResponse(
            path=file_path,
            filename=filename,
            media_type=media_type,
            headers={
                "Content-Disposition": f'attachment; filename="{filename}"'
            }
        )
    except Exception as e:
        logger.error(f"Download failed: {e}")
        raise HTTPException(status_code=500, detail=f"Download failed: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
