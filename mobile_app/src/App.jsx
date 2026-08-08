import React, { useState, useEffect } from 'react';
import { 
  Download, 
  Sparkles, 
  Clipboard, 
  X, 
  CheckCircle, 
  AlertCircle, 
  Settings, 
  Film, 
  Check, 
  ArrowRight,
  HardDriveDownload,
  Play
} from 'lucide-react';
import './index.css';

const YoutubeIcon = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
  </svg>
);

const InstagramIcon = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
  </svg>
);

const FacebookIcon = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
  </svg>
);

const TikTokIcon = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 1 1-5.2-1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V5.8a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 3 12a6.34 6.34 0 0 0 10.86 4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.04-.86z"/>
  </svg>
);

export default function App() {
  const [serverUrl, setServerUrl] = useState(() => {
    return localStorage.getItem('downloader_server_url') || 'http://localhost:8090';
  });
  const [serverStatus, setServerStatus] = useState('checking'); // 'online', 'offline', 'checking'
  const [showSettings, setShowSettings] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  const [url, setUrl] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [videoData, setVideoData] = useState(null);
  const [selectedFormatId, setSelectedFormatId] = useState('best');
  const [errorMessage, setErrorMessage] = useState('');

  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadSuccessMessage, setDownloadSuccessMessage] = useState('');
  const [recentDownloads, setRecentDownloads] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('downloader_recent_history') || '[]');
    } catch {
      return [];
    }
  });

  // Check health of backend web service
  useEffect(() => {
    checkHealth();
  }, [serverUrl]);

  const checkHealth = async () => {
    setServerStatus('checking');
    try {
      const res = await fetch(`${serverUrl}/api/health`, { method: 'GET' });
      if (res.ok) {
        setServerStatus('online');
      } else {
        setServerStatus('offline');
      }
    } catch {
      setServerStatus('offline');
    }
  };

  const saveServerUrl = (newUrl) => {
    let formatted = newUrl.trim();
    if (formatted.endsWith('/')) {
      formatted = formatted.slice(0, -1);
    }
    setServerUrl(formatted);
    localStorage.setItem('downloader_server_url', formatted);
    setShowSettings(false);
  };

  // Clipboard paste detection
  const handlePasteClipboard = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text) {
          setUrl(text.trim());
          setErrorMessage('');
        }
      }
    } catch (err) {
      console.warn('Clipboard read failed:', err);
    }
  };

  // Analyze video link
  const handleAnalyze = async (overrideUrl) => {
    const targetUrl = overrideUrl || url;
    if (!targetUrl || !targetUrl.trim()) {
      setErrorMessage('Please paste or enter a valid video link.');
      return;
    }

    setErrorMessage('');
    setIsAnalyzing(true);
    setVideoData(null);

    try {
      const response = await fetch(`${serverUrl}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl.trim() }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || 'Failed to analyze video URL.');
      }

      const data = await response.json();
      setVideoData(data);
      setSelectedFormatId(data.default_format_id || 'best');
    } catch (err) {
      setErrorMessage(err.message || 'Error connecting to downloader server.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Download requested video format
  const handleDownload = async () => {
    if (!videoData) return;

    setIsDownloading(true);
    setDownloadProgress(15);
    setErrorMessage('');
    setDownloadSuccessMessage('');

    try {
      // Progress simulation for UI feedback
      const progressTimer = setInterval(() => {
        setDownloadProgress((prev) => (prev < 90 ? prev + 15 : prev));
      }, 400);

      const response = await fetch(`${serverUrl}/api/download`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: videoData.url,
          format_id: selectedFormatId,
        }),
      });

      clearInterval(progressTimer);

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || 'Failed to download video file.');
      }

      setDownloadProgress(100);

      // Trigger file save prompt
      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;

      // Extract filename from headers or default
      let filename = `${videoData.title.slice(0, 30)}.mp4`;
      const disposition = response.headers.get('content-disposition');
      if (disposition && disposition.includes('filename=')) {
        const match = disposition.match(/filename="?([^"]+)"?/);
        if (match && match[1]) filename = match[1];
      }

      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(downloadUrl);

      setDownloadSuccessMessage(`Downloaded "${filename}" successfully!`);

      // Add to recent history
      const newEntry = {
        id: Date.now(),
        title: videoData.title,
        platform: videoData.platform,
        thumbnail: videoData.thumbnail,
        filename: filename,
        date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      const updatedHistory = [newEntry, ...recentDownloads.slice(0, 4)];
      setRecentDownloads(updatedHistory);
      localStorage.setItem('downloader_recent_history', JSON.stringify(updatedHistory));

    } catch (err) {
      setErrorMessage(err.message || 'Download failed. Check server status.');
    } finally {
      setIsDownloading(false);
      setTimeout(() => setDownloadProgress(0), 1000);
    }
  };

  const formatDuration = (seconds) => {
    if (!seconds) return '';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <>
      {/* App Top Bar */}
      <header className="app-header">
        <div className="brand-container">
          <div className="brand-icon">
            <Film size={20} />
          </div>
          <span className="brand-title">MediaGrabber</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button 
            className="clear-btn" 
            style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.1)', borderRadius: 20, color: 'white', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 4 }}
            onClick={() => setShowGuide(true)}
          >
            📖 Guide
          </button>

          <div 
            className="status-badge" 
            onClick={() => setShowSettings(true)}
            title="Click to configure web service address"
          >
            <div className={`status-dot ${serverStatus}`} />
            <span>{serverStatus === 'online' ? 'Connected' : serverStatus === 'checking' ? 'Checking...' : 'Offline'}</span>
            <Settings size={14} style={{ marginLeft: 2 }} />
          </div>
        </div>
      </header>

      {/* App Body */}
      <main className="app-body">
        {/* Quick Platform Tags */}
        <div className="platform-chips">
          <div className="platform-chip youtube">
            <YoutubeIcon size={16} />
            <span>YouTube</span>
          </div>
          <div className="platform-chip instagram">
            <InstagramIcon size={16} />
            <span>Instagram</span>
          </div>
          <div className="platform-chip facebook">
            <FacebookIcon size={16} />
            <span>Facebook</span>
          </div>
          <div className="platform-chip tiktok">
            <TikTokIcon size={16} />
            <span>TikTok</span>
          </div>
        </div>

        {/* Input & Analyze Form */}
        <section className="input-section">
          <div className="input-header">
            <span className="input-label">Video URL</span>
            <button className="paste-btn" onClick={handlePasteClipboard}>
              <Clipboard size={14} />
              <span>Paste Link</span>
            </button>
          </div>

          <div className="url-input-wrapper">
            <input
              type="text"
              className="url-input"
              placeholder="Paste YouTube, Instagram, or Facebook link..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAnalyze()}
            />
            {url && (
              <button className="clear-btn" onClick={() => setUrl('')}>
                <X size={18} />
              </button>
            )}
          </div>

          <button
            className="btn-primary"
            onClick={() => handleAnalyze()}
            disabled={isAnalyzing || !url.trim()}
          >
            {isAnalyzing ? (
              <>
                <Sparkles className="animate-spin" size={18} />
                <span>Connecting & Extracting...</span>
              </>
            ) : (
              <>
                <Sparkles size={18} />
                <span>Get Video Info</span>
              </>
            )}
          </button>
        </section>

        {/* Error Notification */}
        {errorMessage && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.15)',
            border: '1px solid rgba(239, 68, 68, 0.4)',
            padding: '12px 16px',
            borderRadius: 'var(--radius-md)',
            color: '#fca5a5',
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}>
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Download Success Notification */}
        {downloadSuccessMessage && (
          <div style={{
            background: 'rgba(16, 185, 129, 0.15)',
            border: '1px solid rgba(16, 185, 129, 0.4)',
            padding: '12px 16px',
            borderRadius: 'var(--radius-md)',
            color: '#6ee7b7',
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}>
            <CheckCircle size={18} style={{ flexShrink: 0 }} />
            <span>{downloadSuccessMessage}</span>
          </div>
        )}

        {/* Video Card Result & Quality Options */}
        {videoData && (
          <section className="result-card">
            <div className="thumbnail-container">
              <img 
                src={videoData.thumbnail || 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=800'} 
                alt="Video Thumbnail"
                className="thumbnail-img" 
              />
              <div className="platform-tag">{videoData.platform}</div>
              {videoData.duration > 0 && (
                <div className="duration-tag">{formatDuration(videoData.duration)}</div>
              )}
            </div>

            <div className="result-details">
              <h2 className="video-title">{videoData.title}</h2>
              <div className="uploader-info">Channel / Author: <strong>{videoData.uploader}</strong></div>

              {/* Quality Selection Grid */}
              <div className="quality-section">
                <div className="section-subtitle">
                  <span>Select Video Quality</span>
                  <span className="default-badge">Best Quality Auto-Selected</span>
                </div>

                <div className="format-grid">
                  {videoData.formats.map((fmt) => {
                    const isActive = selectedFormatId === fmt.id;
                    return (
                      <div
                        key={fmt.id}
                        className={`format-option ${isActive ? 'active' : ''}`}
                        onClick={() => setSelectedFormatId(fmt.id)}
                      >
                        <div className="format-info">
                          <div className="format-radio" />
                          <div>
                            <div className="format-title">{fmt.label}</div>
                            <div className="format-sub">
                              {fmt.ext.toUpperCase()} {fmt.filesize_approx_mb ? `• ~${fmt.filesize_approx_mb} MB` : ''} {fmt.note ? `(${fmt.note})` : ''}
                            </div>
                          </div>
                        </div>

                        {fmt.is_default && (
                          <span style={{ 
                            fontSize: '0.7rem', 
                            background: 'rgba(99, 102, 241, 0.2)', 
                            color: '#a5b4fc', 
                            padding: '2px 8px', 
                            borderRadius: '4px',
                            fontWeight: 600
                          }}>
                            BEST
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Download Action Button */}
              <button
                className="btn-primary"
                onClick={handleDownload}
                disabled={isDownloading}
                style={{ marginTop: 8 }}
              >
                {isDownloading ? (
                  <>
                    <HardDriveDownload className="animate-bounce" size={20} />
                    <span>Downloading Media File...</span>
                  </>
                ) : (
                  <>
                    <Download size={20} />
                    <span>Download {selectedFormatId === 'best' ? 'Best Quality Video' : 'Selected Quality'}</span>
                  </>
                )}
              </button>

              {/* Download Progress Bar */}
              {isDownloading && (
                <div className="progress-container">
                  <div className="progress-bar-bg">
                    <div 
                      className="progress-bar-fill" 
                      style={{ width: `${downloadProgress}%` }} 
                    />
                  </div>
                  <div className="progress-text">Server processing stream... {downloadProgress}%</div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Download History Preview */}
        {recentDownloads.length > 0 && (
          <section style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
            <span className="input-label">Recent Downloads</span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {recentDownloads.map((item) => (
                <div 
                  key={item.id} 
                  style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '10px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, overflow: 'hidden' }}>
                    <div style={{
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      background: 'rgba(99, 102, 241, 0.2)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#a5b4fc',
                      flexShrink: 0
                    }}>
                      <Play size={16} />
                    </div>
                    <div style={{ overflow: 'hidden' }}>
                      <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.title}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {item.platform} • {item.date}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Server Settings Modal */}
      {showSettings && (
        <div className="modal-overlay" onClick={() => setShowSettings(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Web Service Settings</span>
              <button className="clear-btn" onClick={() => setShowSettings(false)}>
                <X size={20} />
              </button>
            </div>

            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Enter the URL of your backend web service (FastAPI running on server):
            </div>

            <input
              type="text"
              className="url-input"
              defaultValue={serverUrl}
              placeholder="e.g. http://localhost:8090 or http://your-server-ip:8090"
              onKeyDown={(e) => {
                if (e.key === 'Enter') saveServerUrl(e.target.value);
              }}
              id="server-url-input"
            />

            <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
              <button 
                className="btn-primary" 
                onClick={() => {
                  const val = document.getElementById('server-url-input').value;
                  saveServerUrl(val);
                }}
              >
                Save Server Link
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Guide Modal */}
      {showGuide && (
        <div className="modal-overlay" onClick={() => setShowGuide(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 550, maxHeight: '85vh', overflowY: 'auto' }}>
            <div className="modal-header">
              <span className="modal-title">📖 Οδηγός Χρήσης / User Guide</span>
              <button className="clear-btn" onClick={() => setShowGuide(false)}>
                <X size={20} />
              </button>
            </div>

            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
              <h3 style={{ color: 'var(--accent)', marginTop: 0 }}>📥 Media Grabber — Δυνατότητες & Οδηγίες</h3>
              <p>Το <strong>Media Grabber</strong> είναι μια εφαρμογή λήψης βίντεο και ήχου από κοινωνικά δίκτυα.</p>

              <h4>✨ Κύριες Δυνατότητες / Key Features</h4>
              <ul style={{ paddingLeft: 20 }}>
                <li><strong>🎬 Πολλαπλές Πλατφόρμες</strong>: YouTube, Instagram, Facebook, TikTok, X (Twitter).</li>
                <li><strong>🔍 Επιλογή Ποιότητας</strong>: 1080p Full HD, 720p HD, 480p & MP3 Audio.</li>
                <li><strong>🏆 Αυτόματη Επιλογή</strong>: Προεπιλογή της υψηλότερης διαθέσιμης ανάλυσης.</li>
                <li><strong>📱 Φιλικό προς Κινητά</strong>: Σύγχρονο περιβάλλον χρήσης για κινητές συσκευές.</li>
              </ul>

              <h4>💡 Πώς να το χρησιμοποιήσετε / How to Use</h4>
              <ol style={{ paddingLeft: 20 }}>
                <li>Επικολλήστε το σύνδεσμο του βίντεο στο πλαίσιο.</li>
                <li>Πατήστε <strong>Ανάλυση / Analyze</strong>.</li>
                <li>Επιλέξτε ποιότητα και πατήστε <strong>Download Video</strong>.</li>
              </ol>
            </div>

            <div style={{ marginTop: 20, textAlign: 'right' }}>
              <button className="btn-primary" onClick={() => setShowGuide(false)}>
                OK, Κατάλαβα!
              </button>
            </div>
          </div>
        </div>
      )}

      {/* App Footer */}
      <footer className="app-footer">
        MediaGrabber Mobile Service • YouTube, Instagram, Facebook Video Downloader
      </footer>
    </>
  );
}
