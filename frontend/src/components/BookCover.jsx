import { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';

export default function BookCover({
  src,
  alt = 'Bìa sách',
  className = '',
  compact = false,
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`relative flex flex-col justify-between overflow-hidden bg-[#EDE5D4] text-[#2B2622] select-none ${
          compact ? 'items-center justify-center' : 'p-4 sm:p-5'
        } ${className}`}
      >
        {/* Đường gáy sách bên trái */}
        <span
          aria-hidden="true"
          className={`absolute inset-y-0 left-0 bg-gradient-to-r from-[#1B4D3E]/20 via-[#1B4D3E]/8 to-transparent border-r border-[#1B4D3E]/12 ${
            compact ? 'w-1.5' : 'w-3'
          }`}
        />

        {compact ? (
          <BookOpen className="w-4 h-4 text-[#1B4D3E]/70 relative z-10" strokeWidth={1.75} />
        ) : (
          <div className="relative z-10 h-full w-full px-3 py-5 flex flex-col items-center justify-between text-center">
            <span className="w-10 h-0.5 rounded-full bg-[#B84A27]/65 mt-3" aria-hidden="true" />
            <span className="font-display text-sm sm:text-base font-bold leading-snug line-clamp-4 text-[#1C1917] px-1">
              {alt}
            </span>
            <div className="flex flex-col items-center gap-1 text-[#1B4D3E]/75 pt-2 border-t border-[#1B4D3E]/15 w-3/4">
              <BookOpen className="w-4 h-4" strokeWidth={1.65} aria-hidden="true" />
              <span className="text-xs font-medium tracking-wide text-[#5E574E]">
                HiHIBookstore
              </span>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={`object-cover bg-base-200 ${className}`}
      loading="lazy"
    />
  );
}
