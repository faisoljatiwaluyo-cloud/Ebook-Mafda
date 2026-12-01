import { useState } from 'react';

interface BookCoverProps {
  title: string;
  author: string;
  subjectName: string;
  coverUrl?: string;
  accent?: string;
  className?: string;
  compact?: boolean;
}

export function BookCover({
  title,
  author,
  subjectName,
  coverUrl,
  accent = '#047857',
  className = '',
  compact = false,
}: BookCoverProps) {
  const [imgError, setImgError] = useState(false);

  if (coverUrl && !imgError) {
    return (
      <div
        className={`relative overflow-hidden rounded-lg bg-emerald-950 border border-slate-200 dark:border-slate-800 ${className}`}
      >
        <img
          src={coverUrl}
          alt={`Sampul E-Book ${title}`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />
        <div className="absolute bottom-0 inset-x-0 p-3 text-white">
          <p className="text-[11px] font-medium text-amber-200 truncate">{subjectName}</p>
          {!compact && (
            <p className="text-xs font-serif font-semibold leading-snug line-clamp-2 mt-0.5">
              {title}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800 flex flex-col justify-between p-4 text-white ${className}`}
      style={{
        background: `linear-gradient(155deg, ${accent} 0%, #06281E 100%)`,
      }}
    >
      {/* Subtle geometric Islamic frame ornament */}
      <svg
        viewBox="0 0 120 160"
        className="absolute inset-0 w-full h-full opacity-15 pointer-events-none"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <rect x="8" y="8" width="104" height="144" rx="4" fill="none" stroke="#FCD34D" strokeWidth="1" />
        <rect x="13" y="13" width="94" height="134" rx="2" fill="none" stroke="#FCD34D" strokeWidth="0.6" />
        <circle cx="60" cy="52" r="22" fill="none" stroke="#FCD34D" strokeWidth="0.8" />
        <rect
          x="44"
          y="36"
          width="32"
          height="32"
          transform="rotate(45 60 52)"
          fill="none"
          stroke="#FCD34D"
          strokeWidth="0.8"
        />
      </svg>

      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="text-[10px] font-medium tracking-wide text-amber-200 truncate">
          {subjectName}
        </span>
      </div>

      <div className="relative z-10 my-auto py-2">
        <p className={`font-serif font-semibold leading-snug text-white ${compact ? 'text-xs line-clamp-3' : 'text-sm line-clamp-4'}`}>
          {title}
        </p>
      </div>

      <div className="relative z-10 pt-2 border-t border-white/15">
        <p className="text-[10px] text-emerald-100/90 truncate">{author}</p>
        <p className="text-[9px] text-amber-200/80 mt-0.5">MA Mafatihul Huda Cipari</p>
      </div>
    </div>
  );
}
