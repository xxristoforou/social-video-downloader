import os
import re
import json
import logging
from urllib.parse import quote
from fastapi import FastAPI, HTTPException, BackgroundTasks, Request, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel
from downloader import VideoDownloader

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("api")

app = FastAPI(
    title="Social Media Video Downloader Web Service",
    description="Backend service for extracting video quality options and downloading media from YouTube, Instagram, Facebook, etc.",
    version="1.0.2"
)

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

@app.get("/api/version")
def get_version():
    return {
        "versionCode": 5,
        "versionName": "1.0.4",
        "downloadUrl": "https://downloader.maths.cy/MediaGrabber.apk",
        "releaseNotes": "Enhanced download resilience and cookie management"
    }

@app.post("/api/upload-cookies")
async def upload_cookies(request: Request, file: UploadFile = None):
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    cookie_path = os.path.join(backend_dir, "cookies.txt")
    content = ""

    try:
        if file is not None:
            content_bytes = await file.read()
            content = content_bytes.decode("utf-8", errors="ignore")
        else:
            body_bytes = await request.body()
            body_str = body_bytes.decode("utf-8", errors="ignore").strip()
            
            if body_str.startswith("{") and '"cookies"' in body_str:
                try:
                    data = json.loads(body_str)
                    content = data.get("cookies", "")
                except Exception:
                    match = re.search(r'"cookies"\s*:\s*"(.*)"\s*}', body_str, re.DOTALL)
                    if match:
                        content = match.group(1)
                    else:
                        content = body_str
            else:
                content = body_str

        content = content.strip()
        if not content:
            raise HTTPException(status_code=400, detail="Cookies content cannot be empty")

        if content.startswith("/") or content.startswith("C:") or (chr(10) not in content):
            if not any(token in content for token in ["# Netscape", ".youtube.com", ".instagram.com", chr(9)]):
                raise HTTPException(
                    status_code=400,
                    detail="Invalid cookies format. Did you forget the @ symbol in curl? (e.g. --data-binary @/path/to/cookies.txt)"
                )

        with open(cookie_path, "w", encoding="utf-8") as f:
            f.write(content + "\n")

        logger.info(f"Successfully updated cookies.txt ({len(content)} chars)")
        return {"status": "success", "message": "cookies.txt updated successfully!"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to write cookies.txt: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to save cookies: {str(e)}")

@app.post("/api/analyze")
def analyze_video(payload: AnalyzeRequest):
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
    try:
        if os.path.exists(filepath):
            os.remove(filepath)
            parent = os.path.dirname(filepath)
            if "video_downloader_" in parent and os.path.exists(parent):
                os.rmdir(parent)
    except Exception as e:
        logger.warning(f"Failed to cleanup temp file {filepath}: {e}")

@app.post("/api/download")
def download_video(payload: DownloadRequest, background_tasks: BackgroundTasks):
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

        ascii_filename = re.sub(r'[^\w\s\.-]', '_', filename)
        encoded_filename = quote(filename)

        media_type = "video/mp4"
        if filename.endswith(".mp3"):
            media_type = "audio/mpeg"

        return FileResponse(
            path=file_path,
            filename=ascii_filename,
            media_type=media_type,
            headers={
                "Content-Disposition": f'attachment; filename="{ascii_filename}"; filename*=UTF-8\'\'{encoded_filename}'
            }
        )
    except Exception as e:
        logger.error(f"Download failed: {e}")
        raise HTTPException(status_code=500, detail=f"Download failed: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
