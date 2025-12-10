import React, { useRef, useState, useEffect } from 'react';
import { translations } from '../locales';
import { Language } from '../types';

interface SeamlessPlayerProps {
  videoUrls: string[];
  lang?: Language;
  onComplete?: () => void;
}

export const SeamlessPlayer: React.FC<SeamlessPlayerProps> = ({ videoUrls, lang = 'en', onComplete }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMerging, setIsMerging] = useState(false);

  const t = translations[lang];

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.src = videoUrls[currentIndex];
      // Force muted to true to ensure compliance with "no audio" requirement,
      // as Veo might generate audio tracks even if prompted otherwise.
      videoRef.current.muted = true; 
      if (isPlaying) {
        videoRef.current.play().catch(e => console.error("Autoplay blocked", e));
      }
    }
  }, [currentIndex, videoUrls]);

  // Handle fullscreen change events to update state
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const handleEnded = () => {
    if (currentIndex < videoUrls.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      setIsPlaying(false);
      setCurrentIndex(0); // Reset to start
      if (onComplete) onComplete();
    }
  };

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!videoRef.current) return;
    
    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const toggleFullscreen = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!containerRef.current) return;

    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  };

  /**
   * Client-side Video Merger
   * Records the playback of all videos sequentially into a single Blob.
   */
  const downloadFullVideo = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isMerging || videoUrls.length === 0) return;
    setIsMerging(true);

    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error("No canvas context");

      const tempVideo = document.createElement('video');
      tempVideo.muted = true;
      tempVideo.playsInline = true;
      tempVideo.crossOrigin = "anonymous"; 
      
      // Get dimensions from first video to setup canvas
      tempVideo.src = videoUrls[0];
      await new Promise<void>((resolve) => {
        tempVideo.onloadedmetadata = () => {
          canvas.width = tempVideo.videoWidth;
          canvas.height = tempVideo.videoHeight;
          resolve();
        };
      });

      // Prefer MP4 if available (Chrome/Edge supports it in MediaRecorder now), else WebM
      const mimeType = MediaRecorder.isTypeSupported('video/mp4') 
        ? 'video/mp4' 
        : 'video/webm';
        
      const stream = canvas.captureStream(30); // Record at 30 FPS
      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: Blob[] = [];
      
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      
      recorder.start();

      // Sequential playback and record
      for (const url of videoUrls) {
         tempVideo.src = url;
         await new Promise<void>((resolve) => {
             tempVideo.oncanplay = () => resolve();
         });
         
         await tempVideo.play();
         
         // Draw loop
         await new Promise<void>((resolve) => {
             const draw = () => {
                 if (tempVideo.paused || tempVideo.ended) {
                     resolve();
                     return;
                 }
                 ctx.drawImage(tempVideo, 0, 0, canvas.width, canvas.height);
                 requestAnimationFrame(draw);
             };
             draw();
             
             tempVideo.onended = () => resolve();
         });
      }

      recorder.stop();
      await new Promise<void>(r => { recorder.onstop = () => r(); });

      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `adgen-commercial-full.${mimeType === 'video/mp4' ? 'mp4' : 'webm'}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

    } catch (e) {
      console.error(e);
      alert("Error merging videos. Please try again.");
    } finally {
      setIsMerging(false);
    }
  };

  return (
    <div 
      ref={containerRef}
      className="relative group rounded-xl overflow-hidden shadow-2xl bg-black w-full h-full flex flex-col justify-center"
      style={{ aspectRatio: 'inherit' }}
    >
      <video
        ref={videoRef}
        className="w-full h-full object-cover block"
        onEnded={handleEnded}
        playsInline
        muted
        onClick={togglePlay}
      />
      
      {/* Play/Pause Overlay */}
      <div 
        className={`absolute inset-0 flex items-center justify-center bg-black/40 transition-opacity duration-300 pointer-events-none ${isPlaying ? 'opacity-0' : 'opacity-100'}`}
      >
        <div className="p-4 rounded-full bg-white/20 backdrop-blur-sm">
          <svg className="w-12 h-12 text-white ml-2" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between">
        
        {/* Progress Indicators */}
        <div className="flex gap-1 flex-1 mr-4 mb-2">
          {videoUrls.map((_, idx) => (
            <div 
              key={idx} 
              onClick={(e) => { e.stopPropagation(); setCurrentIndex(idx); }}
              className={`h-1 flex-1 rounded-full transition-colors cursor-pointer ${idx === currentIndex ? 'bg-indigo-500' : idx < currentIndex ? 'bg-indigo-900/80' : 'bg-white/20'}`}
            />
          ))}
        </div>

        <div className="flex items-center gap-2">
             {/* Download FULL Video Button */}
            <button 
              onClick={downloadFullVideo}
              disabled={isMerging}
              className={`flex items-center gap-2 px-3 py-1.5 text-xs font-bold rounded-lg transition-all border border-white/10 ${
                isMerging 
                  ? 'bg-indigo-600/50 text-white/50 cursor-not-allowed' 
                  : 'bg-white/10 text-white hover:bg-white hover:text-black'
              }`}
            >
               {isMerging ? (
                 <>
                   <div className="w-3 h-3 rounded-full border-2 border-white/50 border-t-transparent animate-spin" />
                   {t.merging}
                 </>
               ) : (
                 <>
                   <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                   <span className="hidden sm:inline">{t.downloadFull}</span>
                 </>
               )}
            </button>

            {/* Fullscreen Button */}
            <button 
              onClick={toggleFullscreen}
              className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-all"
              title="Fullscreen"
            >
              {isFullscreen ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 4l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>
              )}
            </button>
        </div>
      </div>
    </div>
  );
};