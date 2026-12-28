import React, { useEffect, useState } from 'react';

interface SplashScreen3DProps {
  onComplete?: () => void;
  durationMs?: number;
}

export const SplashScreen3D: React.FC<SplashScreen3DProps> = ({
  onComplete,
  durationMs = 2400,
}) => {
  const [fading, setFading] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => {
      setFading(true);
    }, Math.max(500, durationMs - 450));

    const endTimer = setTimeout(() => {
      setHidden(true);
      if (onComplete) onComplete();
    }, durationMs);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(endTimer);
    };
  }, [durationMs, onComplete]);

  if (hidden) return null;

  return (
    <div
        className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#090806] text-white transition-opacity duration-500 ${
          
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <style>{`
        @keyframes atolGoldContour {
          0% { stroke-dashoffset: 560; opacity: 0.45; }
          45% { opacity: 1; }
          100% { stroke-dashoffset: 0; opacity: 0.98; }
        }
        @keyframes atolGoldBreath {
          0%, 100% { filter: drop-shadow(0 0 16px rgba(251, 191, 36, 0.4)); transform: scale(0.985); }
          50% { filter: drop-shadow(0 0 30px rgba(245, 158, 11, 0.65)); transform: scale(1.015); }
        }
        @keyframes atolLoadBar {
          0% { width: 0%; }
          100% { width: 100%; }
        }
      `}</style>

      <div
        className="absolute w-80 h-44 rounded-full blur-3xl opacity-30 pointer-events-none"
        style={{
          background: 'radial-gradient(circle, #fbbf24 0%, #b45309 50%, transparent 75%)',
        }}
      />

      <div
        className="relative w-full max-w-xl px-4 flex flex-col items-center"
        style={{ animation: 'atolGoldBreath 2.4s ease-in-out infinite' }}
      >
        <svg viewBox="0 0 760 130" className="w-full h-auto overflow-visible" role="img" aria-label="ECOSYSTEM ATOL">
          <defs>
            <linearGradient id="atolGoldFill" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
            <linearGradient id="atolGoldRim" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#92400e" />
              <stop offset="30%" stopColor="#fbbf24" />
              <stop offset="50%" stopColor="#fef9c3" />
              <stop offset="70%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#fde047" />
            </linearGradient>
          </defs>

          <text
            x="50%"
            y="64"
            textAnchor="middle"
            fill="url(#atolGoldFill)"
            fontFamily="system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
            fontSize="54"
            fontWeight="900"
            letterSpacing="8"
          >
            ECOSYSTEM ATOL
          </text>

          <text
            x="50%"
            y="64"
            textAnchor="middle"
            fill="none"
            stroke="url(#atolGoldRim)"
            strokeWidth="2.2"
            strokeLinejoin="round"
            strokeDasharray="190 95"
            fontFamily="system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
            fontSize="54"
            fontWeight="900"
            letterSpacing="8"
            style={{ animation: 'atolGoldContour 2.1s ease-in-out infinite alternate' }}
          >
            ECOSYSTEM ATOL
          </text>
        </svg>
        <p className="mt-1 text-center text-[11px] font-semibold tracking-[0.22em] uppercase text-amber-200/90">
          
          ATOL THREAT MESH GLOBAL · B2B Intelligence
        </p>

        <div className="w-48 h-1 mt-5 overflow-hidden rounded-full bg-stone-800/90">
          
          
          <div
            className="h-full bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-500 shadow-[0_0_14px_#fbbf24]"
            style={{ animation: `atolLoadBar ${durationMs}ms cubic-bezier(0.22, 1, 0.36, 1) forwards` }}
          />
        </div>
      </div>

      
    </div>
  );
};

export default SplashScreen3D;
