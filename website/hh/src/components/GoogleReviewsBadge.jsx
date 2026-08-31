import React from 'react';

const reviewerAvatars = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&auto=format&fit=crop&crop=faces", // Professional
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&auto=format&fit=crop&crop=faces", // Man with glasses
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&auto=format&fit=crop&crop=faces", // Man in jacket
  "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100&h=100&auto=format&fit=crop&crop=faces", // Woman with hair bun
];

export default function GoogleReviewsBadge({ className = '' }) {
  return (
    <div
      className={`inline-flex items-center gap-3 sm:gap-3.5 px-3.5 py-1.5 sm:px-4 sm:py-2 bg-[#071747] text-white rounded-full shadow-lg shadow-[#071747]/20 border border-white/15 select-none backdrop-blur-md hover:scale-[1.02] transition-transform duration-200 ${className}`}
      title="Google Verified Rating: 4.5/5 based on 20,000+ client reviews"
    >
      {/* 1. Overlapping Circular Avatar Cluster */}
      <div className="flex items-center -space-x-2 sm:-space-x-2.5">
        
        {/* Google Official Emblem Circle */}
        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white border-2 border-white shadow-md flex items-center justify-center relative z-20 flex-shrink-0">
          <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-4.5 sm:h-4.5">
            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z" />
            <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.98 0 12s.45 3.82 1.25 5.42l4.03-3.15z" />
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
          </svg>
        </div>

        {/* 4 Client Avatars */}
        {reviewerAvatars.map((src, idx) => (
          <img
            key={idx}
            src={src}
            alt={`Google Reviewer ${idx + 1}`}
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 border-white object-cover shadow-sm flex-shrink-0"
            style={{ zIndex: 15 - idx }}
          />
        ))}
      </div>

      {/* 2. Golden Star Rating (4.5 Stars) */}
      <div className="flex items-center gap-0.5 sm:gap-1 text-[#FBBF24]">
        {/* 4 Full Golden Stars */}
        {[...Array(4)].map((_, i) => (
          <svg key={i} className="w-4 h-4 sm:w-4.5 sm:h-4.5 fill-[#FBBF24]" viewBox="0 0 20 20">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        ))}

        {/* 1 Half Star (Exact Outline & 50% Fill) */}
        <svg className="w-4 h-4 sm:w-4.5 sm:h-4.5" viewBox="0 0 20 20">
          <defs>
            <linearGradient id="googleReviewHalfStar" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="50%" stopColor="#FBBF24" />
              <stop offset="50%" stopColor="transparent" />
            </linearGradient>
          </defs>
          <path
            fill="url(#googleReviewHalfStar)"
            stroke="#FBBF24"
            strokeWidth="1.2"
            strokeLinejoin="round"
            d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"
          />
        </svg>
      </div>

      {/* 3. Rating Score & Count Typography */}
      <div className="flex items-center gap-1 text-xs sm:text-sm tracking-tight whitespace-nowrap">
        <span className="font-bold text-white font-sans text-sm sm:text-[15px]">4.5/5</span>
        <span className="font-medium text-slate-200 text-xs sm:text-[13px]">(20k+ Reviews)</span>
      </div>
    </div>
  );
}
