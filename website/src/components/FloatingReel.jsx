import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Volume2, VolumeX, Maximize2, Minimize2, X, Play, RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react';

const defaultReels = [
  "/Video-41650.mp4",
  "/Video-47351.mp4"
];

export default function FloatingReel({
  videos = defaultReels,
  poster = "/logo.webp",
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isClosed, setIsClosed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [canLoadVideo, setCanLoadVideo] = useState(false);
  const videoRef = useRef(null);
  const fullscreenVideoRef = useRef(null);

  const currentSrc = videos[currentIndex] || videos[0];

  useEffect(() => {
    // Idle/deferred loading of secondary reel video
    const timer = setTimeout(() => {
      setCanLoadVideo(true);
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  const handleNextVideo = (e) => {
    if (e) e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % videos.length);
  };

  const handlePrevVideo = (e) => {
    if (e) e.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + videos.length) % videos.length);
  };

  const togglePlay = (e) => {
    e.stopPropagation();
    if (!canLoadVideo) setCanLoadVideo(true);
    const v = isFullscreen ? fullscreenVideoRef.current : videoRef.current;
    if (!v) return;
    if (isPlaying) {
      v.pause();
      setIsPlaying(false);
    } else {
      v.play();
      setIsPlaying(true);
    }
  };

  const toggleMute = (e) => {
    e.stopPropagation();
    const v = isFullscreen ? fullscreenVideoRef.current : videoRef.current;
    if (v) v.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const toggleFullscreen = (e) => {
    e.stopPropagation();
    if (!canLoadVideo) setCanLoadVideo(true);
    setIsFullscreen(!isFullscreen);
  };

  // Re-sync and autoplay playback when switching videos or loading
  useEffect(() => {
    if (!canLoadVideo) return;
    const v = isFullscreen ? fullscreenVideoRef.current : videoRef.current;
    if (v) {
      v.currentTime = 0;
      v.play().catch(() => {});
      setIsPlaying(true);
    }
  }, [currentIndex, isFullscreen, canLoadVideo]);

  if (isClosed) {
    return (
      <div className="fixed bottom-24 left-6 z-50">
        <button
          onClick={() => setIsClosed(false)}
          className="flex items-center gap-2 px-3.5 py-2 bg-black/85 hover:bg-black text-white rounded-full shadow-2xl border border-white/20 text-xs font-semibold backdrop-blur-md transition-all hover:scale-105"
        >
          <RotateCcw className="w-3.5 h-3.5 text-blue-400" />
          <span>Watch Reel</span>
        </button>
      </div>
    );
  }

  return (
    <>
      {/* Draggable Floating Reel Card */}
      <motion.div
        drag
        dragMomentum={false}
        whileDrag={{ scale: 1.03, cursor: 'grabbing' }}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.8 }}
        className="fixed bottom-20 sm:bottom-24 left-3 sm:left-8 z-50 cursor-grab select-none touch-none"
        style={{ width: isFullscreen ? 'min(90vw, 340px)' : '118px' }}
      >
        <div
          className="relative w-full rounded-xl overflow-hidden shadow-[0_8px_30px_rgba(0,0,0,0.5)] border border-white/20 bg-black aspect-[9/16] group"
          onClick={togglePlay}
        >
          {/* Pure Clean Video Layer */}
          <video
            ref={videoRef}
            key={currentSrc}
            src={canLoadVideo ? currentSrc : undefined}
            poster={poster}
            autoPlay={canLoadVideo}
            preload="none"
            loop={videos.length === 1}
            onEnded={videos.length > 1 ? handleNextVideo : undefined}
            muted={isMuted}
            playsInline
            className="w-full h-full object-cover pointer-events-none"
          />

          {/* Top Reel Indicators */}
          {videos.length > 1 && (
            <div className="absolute top-2.5 left-2.5 flex gap-1 z-20 pointer-events-none">
              {videos.map((_, i) => (
                <div
                  key={i}
                  className={`h-1 rounded-full transition-all ${
                    i === currentIndex ? 'w-4 bg-white shadow-sm' : 'w-1.5 bg-white/40'
                  }`}
                />
              ))}
            </div>
          )}

          {/* Top-Right: Transparent Close Button (Exact as screenshot) */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsClosed(true);
            }}
            aria-label="Close"
            className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/40 hover:bg-black/75 text-white/90 hover:text-white flex items-center justify-center backdrop-blur-md transition-colors border border-white/10 z-20"
          >
            <X className="w-3.5 h-3.5" />
          </button>

          {/* Video Switch Arrows on hover */}
          {videos.length > 1 && (
            <>
              <button
                onClick={handlePrevVideo}
                className="absolute left-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center backdrop-blur-sm z-20 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={handleNextVideo}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center backdrop-blur-sm z-20 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          {/* Bottom-Left: Transparent Expand / Maximize Button (Exact as screenshot) */}
          <button
            onClick={toggleFullscreen}
            aria-label="Expand"
            className="absolute bottom-2.5 left-2.5 w-7 h-7 rounded-full bg-black/40 hover:bg-black/75 text-white/90 hover:text-white flex items-center justify-center backdrop-blur-md transition-colors border border-white/10 z-20"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>

          {/* Bottom-Right: Transparent Mute / Unmute Button (Exact as screenshot) */}
          <button
            onClick={toggleMute}
            aria-label={isMuted ? "Unmute" : "Mute"}
            className="absolute bottom-2.5 right-2.5 w-7 h-7 rounded-full bg-black/40 hover:bg-black/75 text-white/90 hover:text-white flex items-center justify-center backdrop-blur-md transition-colors border border-white/10 z-20"
          >
            {isMuted ? (
              <VolumeX className="w-3.5 h-3.5 text-white/90" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
            )}
          </button>

          {/* Pause overlay icon */}
          {!isPlaying && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/30 pointer-events-none z-10">
              <div className="w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center backdrop-blur-sm">
                <Play className="w-4 h-4 ml-0.5 fill-white" />
              </div>
            </div>
          )}
        </div>
      </motion.div>

      {/* Fullscreen Video Modal if expanded */}
      <AnimatePresence>
        {isFullscreen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4"
            onClick={() => setIsFullscreen(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="relative w-full max-w-sm aspect-[9/16] rounded-3xl overflow-hidden shadow-2xl bg-black border border-white/20"
              onClick={(e) => e.stopPropagation()}
            >
              <video
                ref={fullscreenVideoRef}
                key={currentSrc}
                src={currentSrc}
                poster={poster}
                autoPlay
                preload="auto"
                loop={videos.length === 1}
                onEnded={videos.length > 1 ? handleNextVideo : undefined}
                muted={isMuted}
                playsInline
                className="w-full h-full object-cover"
                onClick={togglePlay}
              />

              {/* Multiple Video Switch in Fullscreen */}
              {videos.length > 1 && (
                <>
                  <button
                    onClick={handlePrevVideo}
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/60 hover:bg-black text-white flex items-center justify-center backdrop-blur-md border border-white/20 z-20"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={handleNextVideo}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/60 hover:bg-black text-white flex items-center justify-center backdrop-blur-md border border-white/20 z-20"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}

              {/* Close Fullscreen */}
              <button
                onClick={() => setIsFullscreen(false)}
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/60 hover:bg-black text-white flex items-center justify-center backdrop-blur-md border border-white/20 z-20"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Mute button */}
              <button
                onClick={toggleMute}
                className="absolute bottom-4 right-4 w-9 h-9 rounded-full bg-black/60 hover:bg-black text-white flex items-center justify-center backdrop-blur-md border border-white/20 z-20"
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
