import { useState } from 'react';

interface MadrasahLogoProps {
  logoUrl?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function MadrasahLogo({ logoUrl, size = 'md', className = '' }: MadrasahLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const dims =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-14 h-14' : 'w-10 h-10';

  if (logoUrl && !imgFailed) {
    return (
      <img
        src={logoUrl}
        alt="Logo MA Mafatihul Huda Cipari"
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${dims} rounded-lg object-contain bg-white p-0.5 border border-emerald-700/15 shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${dims} shrink-0 rounded-lg bg-emerald-800 dark:bg-emerald-700 flex items-center justify-center border border-amber-400/50 shadow-sm ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 48 48" className="w-4/5 h-4/5" fill="none">
        {/* Eight-pointed Islamic star (Rub el Hizb) in warm antique gold */}
        <rect
          x="10"
          y="10"
          width="28"
          height="28"
          rx="2"
          stroke="#EAB308"
          strokeWidth="1.75"
        />
        <rect
          x="10"
          y="10"
          width="28"
          height="28"
          rx="2"
          transform="rotate(45 24 24)"
          stroke="#EAB308"
          strokeWidth="1.75"
        />
        {/* Open book silhouette representing Mafatihul Huda (Keys of Guidance) */}
        <path
          d="M15 28.5C17.8 27 21 27 24 28.8C27 27 30.2 27 33 28.5V19.5C30.2 18 27 18 24 19.8C21 18 17.8 18 15 19.5V28.5Z"
          fill="#FFFFFF"
          fillOpacity="0.95"
        />
        <path d="M24 19.8V28.8" stroke="#065F46" strokeWidth="1.4" />
        <circle cx="24" cy="14.5" r="1.6" fill="#FDE047" />
      </svg>
    </div>
  );
}
