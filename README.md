# Social Media Video Downloader (Web Service + Mobile App)

A full-stack video downloader solution featuring a **Python FastAPI Web Service** powered by `yt-dlp` and a **Mobile Client Application** built with React + Vite (PWA ready).

Allows users to paste links or grab links from **YouTube, Instagram, Facebook, and TikTok**, inspect available resolutions/qualities, and automatically download the best available video quality by default.

---

## Architecture Overview

```
social_video_downloader/
├── backend/                  # Python FastAPI Web Service
│   ├── main.py               # REST API (/api/analyze & /api/download)
│   ├── downloader.py         # yt-dlp format parser & media downloader
│   ├── requirements.txt      # Python dependencies
│   └── venv/                 # Python virtual environment
├── mobile_app/               # Mobile Client Application (React/Vite PWA)
│   ├── src/                  # App components & modern glassmorphic styling
│   ├── package.json          # Node dependencies
│   └── index.html            # Mobile viewport & HTML shell
├── .gitignore
└── README.md
```

---

## Features

- ⚡ **Multi-Platform Support**: YouTube, Instagram, Facebook, TikTok, and X/Twitter.
- 📋 **Clipboard Auto-Paste**: One-tap link paste detector.
- 🎬 **Quality & Resolution Selector**: Lists all available resolutions (1080p HD, 720p HD, 480p, 360p, MP3 Audio).
- 🏆 **Best Quality Default**: Automatically selects the highest quality video format by default.
- ⚙️ **Configurable Web Service Address**: Connect your mobile app to any self-hosted backend server endpoint.
- 🎨 **Modern Dark UI**: Responsive mobile glassmorphism interface with micro-animations.

---

## Setup & Running Locally

### 1. Backend Web Service

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python3 -m uvicorn main:app --host 0.0.0.0 --port 8090
```

The web service will start at `http://localhost:8090`. Health check endpoint: `http://localhost:8090/api/health`.

### 2. Mobile App Client

```bash
cd mobile_app
npm install
npm run dev -- --host --port 5173
```

Open `http://localhost:5173` on your mobile browser or desktop.

---

## How to Push to GitHub

You can publish this project to your GitHub account using either **GitHub CLI (`gh`)** or standard **Git commands**:

### Option A: Using GitHub CLI (Recommended)

Run the following command inside the project directory:

```bash
cd /Users/christos/.gemini/antigravity-ide/scratch/social_video_downloader
git init
git add .
git commit -m "Initial commit: Social Video Downloader Web Service & Mobile App"
gh repo create social-video-downloader --public --source=. --remote=origin --push
```

### Option B: Manual GitHub Push

1. Go to [GitHub New Repository](https://github.com/new) and create a repository named `social-video-downloader`.
2. Run in your terminal:

```bash
cd /Users/christos/.gemini/antigravity-ide/scratch/social_video_downloader
git init
git add .
git commit -m "Initial commit: Social Video Downloader Web Service & Mobile App"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/social-video-downloader.git
git push -u origin main
```
