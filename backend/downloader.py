import os
import tempfile
import logging
from typing import Dict, Any, List, Optional
import yt_dlp

logger = logging.getLogger(__name__)

class VideoDownloader:
    """Wrapper around yt-dlp to inspect link formats and download media files."""

    @staticmethod
    def _detect_platform(url: str) -> str:
        url_lower = url.lower()
        if "youtube.com" in url_lower or "youtu.be" in url_lower:
            return "YouTube"
        elif "instagram.com" in url_lower:
            return "Instagram"
        elif "facebook.com" in url_lower or "fb.watch" in url_lower:
            return "Facebook"
        elif "tiktok.com" in url_lower:
            return "TikTok"
        elif "twitter.com" in url_lower or "x.com" in url_lower:
            return "X / Twitter"
        return "Social Platform"

    def analyze_url(self, url: str) -> Dict[str, Any]:
        """Extract metadata and format resolution options for a given video URL."""
        ydl_opts = {
            'quiet': True,
            'no_warnings': True,
            'extract_flat': False,
            'skip_download': True,
        }

        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            try:
                info = ydl.extract_info(url, download=False)
            except Exception as e:
                logger.error(f"Error extracting info for {url}: {e}")
                raise ValueError(f"Unable to process link: {str(e)}")

        if not info:
            raise ValueError("No video information found for the provided URL.")

        title = info.get('title') or "Untitled Video"
        thumbnail = info.get('thumbnail') or ""
        duration = info.get('duration') or 0
        uploader = info.get('uploader') or info.get('channel') or "Unknown"
        platform = self._detect_platform(url)

        # Parse available format options
        formats_raw = info.get('formats', [])
        format_options = []
        seen_resolutions = set()

        # Add explicit Best Quality Default Option first
        format_options.append({
            "id": "best",
            "label": "Best Quality Available (Auto)",
            "resolution": "Best",
            "height": 9999,
            "ext": "mp4",
            "filesize_approx_mb": None,
            "is_default": True,
            "note": "Automatically downloads video & audio combined at max resolution"
        })

        for f in formats_raw:
            vcodec = f.get('vcodec', 'none')
            height = f.get('height')
            format_id = f.get('format_id')
            ext = f.get('ext', 'mp4')

            # Skip audio-only unless explicit or no height
            if vcodec == 'none' and height is None:
                continue

            if height:
                res_key = f"{height}p"
                if res_key not in seen_resolutions:
                    seen_resolutions.add(res_key)
                    filesize = f.get('filesize') or f.get('filesize_approx')
                    filesize_mb = round(filesize / (1024 * 1024), 1) if filesize else None
                    fps = f.get('fps')

                    label = f"{height}p HD" if height >= 720 else f"{height}p"
                    if fps and fps > 30:
                        label += f" ({fps}fps)"

                    format_options.append({
                        "id": format_id,
                        "label": label,
                        "resolution": f"{height}p",
                        "height": height,
                        "ext": ext,
                        "filesize_approx_mb": filesize_mb,
                        "is_default": False,
                        "note": f"Format code {format_id}"
                    })

        # Sort resolution options descending by height (excluding 'best' which stays at index 0)
        best_option = format_options[0]
        other_options = sorted(format_options[1:], key=lambda x: x['height'] or 0, reverse=True)
        final_format_options = [best_option] + other_options

        # Also add an MP3 audio extraction option
        final_format_options.append({
            "id": "bestaudio",
            "label": "Audio Only (MP3)",
            "resolution": "Audio",
            "height": 0,
            "ext": "mp3",
            "filesize_approx_mb": None,
            "is_default": False,
            "note": "Extract high quality audio stream"
        })

        return {
            "url": url,
            "title": title,
            "thumbnail": thumbnail,
            "duration": duration,
            "uploader": uploader,
            "platform": platform,
            "formats": final_format_options,
            "default_format_id": "best"
        }

    def download_video(self, url: str, format_id: str = "best", output_dir: str = None) -> str:
        """Download video using specified format and return full file path."""
        if not output_dir:
            output_dir = tempfile.mkdtemp(prefix="video_downloader_")

        out_template = os.path.join(output_dir, '%(title).100s_%(id)s.%(ext)s')

        if format_id == "bestaudio":
            ydl_format = 'bestaudio/best'
            postprocessors = [{
                'key': 'FFmpegExtractAudio',
                'preferredcodec': 'mp3',
                'preferredquality': '192',
            }]
        elif format_id == "best":
            ydl_format = 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best'
            postprocessors = []
        else:
            ydl_format = f"{format_id}+bestaudio/best"
            postprocessors = []

        ydl_opts = {
            'format': ydl_format,
            'outtmpl': out_template,
            'quiet': True,
            'no_warnings': True,
            'postprocessors': postprocessors,
            'merge_output_format': 'mp4'
        }

        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=True)
            filename = ydl.prepare_filename(info)
            if format_id == "bestaudio" and not filename.endswith(".mp3"):
                base, _ = os.path.splitext(filename)
                filename = f"{base}.mp3"
            elif not os.path.exists(filename):
                # Try finding created file in directory
                files = os.listdir(output_dir)
                if files:
                    filename = os.path.join(output_dir, files[0])

        return filename
