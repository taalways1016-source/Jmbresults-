import { useState } from 'react';
import { DEFAULT_CREST_URL } from '../lib/firebase';

interface OfficialCrestProps {
  src?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showRibbonText?: boolean;
}

const SIZE_MAP = {
  sm: 'w-10 h-10 sm:w-11 sm:h-11',
  md: 'w-14 h-14 sm:w-16 sm:h-16',
  lg: 'w-14 h-14 min-[375px]:w-16 min-[375px]:h-16 sm:w-24 sm:h-24 lg:w-28 lg:h-28',
  xl: 'w-24 h-24 sm:w-28 sm:h-28',
};

export function OfficialCrest({
  src,
  size = 'lg',
  className = '',
}: OfficialCrestProps) {
  const [errored, setErrored] = useState(false);
  const crestSrc = src && src.trim().length > 0 && !errored ? src : DEFAULT_CREST_URL;

  return (
    <div
      className={`relative shrink-0 inline-flex items-center justify-center select-none ${SIZE_MAP[size]} ${className}`}
      aria-label="Jamiah Muhammadia Badaria Official Crest"
    >
      {!errored ? (
        <img
          src={crestSrc}
          alt="Jamiah Muhammadia Badaria Official Crest"
          referrerPolicy="no-referrer"
          onError={() => setErrored(true)}
          className="w-full h-full object-contain drop-shadow-[0_4px_10px_rgba(0,20,50,0.35)]"
        />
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
