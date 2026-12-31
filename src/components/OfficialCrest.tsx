import { useState } from 'react';
import { DEFAULT_CREST_URL } from '../lib/firebase';

interface OfficialCrestProps {
  src?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showRibbonText?: boolean;
}

const SIZE_MAP = {
  sm: 'w-11 h-11',
  md: 'w-16 h-16',
  lg: 'w-24 h-24 sm:w-28 sm:h-28',
  xl: 'w-28 h-28 sm:w-32 sm:h-32',
};

export function OfficialCrest({
  src,
  size = 'lg',
  className = '',
  showRibbonText = true,
}: OfficialCrestProps) {
  const [errored, setErrored] = useState(false);
  const crestSrc = src && src.trim().length > 0 && !errored ? src : DEFAULT_CREST_URL;

  return (
    <div
      className={`relative shrink-0 inline-flex items-center justify-center rounded-full select-none ${SIZE_MAP[size]} ${className}`}
      aria-label="Jamiah Muhammadia Badaria Official Crest"
    >
      {!errored ? (
        <>
          <img
            src={crestSrc}
            alt="Jamiah Muhammadia Badaria Official Crest"
            referrerPolicy="no-referrer"
            onError={() => setErrored(true)}
            className="w-full h-full object-contain rounded-full bg-white p-0.5 shadow-lg border-2 border-[#e4bd5d]"
          />
          {showRibbonText && (size === 'lg' || size === 'xl') && !src?.trim() && (
            <div
              dir="rtl"
              className="pointer-events-none absolute inset-x-[12%] bottom-[13%] flex items-center justify-center"
            >
              <span className="font-urdu-tight text-[8px] sm:text-[10px] font-bold text-[#141414] leading-none tracking-tight drop-shadow-[0_1px_0_rgba(255,255,255,0.9)]">
                جامعہ محمدیہ بدریہ
              </span>
            </div>
          )}
        </>
      ) : (
        <div className="w-full h-full rounded-full bg-gradient-to-b from-[#0b4ca6] to-[#041d4d] border-2 border-[#e4bd5d] flex flex-col items-center justify-center text-[#ffe799] shadow-lg p-1 text-center">
          <span className="font-display text-xs font-bold leading-none">JMB</span>
          <span dir="rtl" className="font-urdu-tight text-[7px] leading-tight mt-0.5">
            بدریہ
          </span>
        </div>
      )}
    </div>
  );
}
