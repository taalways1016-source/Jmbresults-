import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { Download, Printer, ShieldCheck, Loader2 } from 'lucide-react';
import { RESULT_GREEN_MOSQUE_URL } from '../lib/firebase';
import { OfficialCrest } from './OfficialCrest';
import type { PortalSettings, ResultRecord } from '../types/portal';

interface OfficialResultCardProps {
  result: ResultRecord;
  settings: PortalSettings;
  showActions?: boolean;
  onVerifyClick?: (code: string) => void;
}

/* Ornate corner floral bracket matching the reference green-and-gold certificate */
function GoldCornerOrnament({ className = '', gradId }: { className?: string; gradId: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 120"
      className={`pointer-events-none select-none w-[74px] h-[74px] sm:w-[88px] sm:h-[88px] ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff3b0" />
          <stop offset="45%" stopColor="#e2b438" />
          <stop offset="100%" stopColor="#8a5f08" />
        </linearGradient>
      </defs>
      {/* Deep Emerald Corner Quadrant */}
      <path d="M0 0 L114 0 C74 10 48 34 34 48 C18 64 8 88 0 114 Z" fill="#023c11" />
      {/* Outer Gold Curve */}
      <path
        d="M3 3 L102 3 C64 11 40 33 28 52 C16 68 9 84 3 102 Z"
        fill="none"
        stroke={`url(#${gradId})`}
        strokeWidth="3.2"
      />
      {/* Inner Arabesque Scroll Lines */}
      <path
        d="M12 12 C34 12 46 22 46 38 C46 25 58 15 76 12"
        fill="none"
        stroke={`url(#${gradId})`}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M12 12 C12 34 22 46 38 46 C25 46 15 58 12 76"
        fill="none"
        stroke={`url(#${gradId})`}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Floral Rosette & Leaves */}
      <path
        d="M28 18 Q36 8 44 18 Q36 28 28 18 Z M18 28 Q8 36 18 44 Q28 36 18 28 Z"
        fill={`url(#${gradId})`}
      />
      <path
        d="M42 30 Q58 26 66 12 Q48 18 42 30 Z M30 42 Q26 58 12 66 Q18 48 30 42 Z"
        fill={`url(#${gradId})`}
      />
      <circle cx="24" cy="24" r="7" fill={`url(#${gradId})`} />
      <circle cx="24" cy="24" r="3.4" fill="#023c11" />
      <circle cx="40" cy="40" r="3.2" fill={`url(#${gradId})`} />
    </svg>
  );
}

/* Vertical emerald-and-gold oval side medallion centered on left/right edges */
function GoldSideMedallion({ side }: { side: 'left' | 'right' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 42 150"
      className={`pointer-events-none select-none absolute top-[57%] -translate-y-1/2 w-8 sm:w-9 h-28 sm:h-32 z-20 ${
        side === 'left' ? '-left-1' : '-right-1 -scale-x-100'
      }`}
    >
      <defs>
        <linearGradient id={`jmbSideGold-${side}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#8a5f08" />
          <stop offset="45%" stopColor="#ffe896" />
          <stop offset="100%" stopColor="#c49422" />
        </linearGradient>
      </defs>
      <path
        d="M0 0 C22 18 38 44 38 75 C38 106 22 132 0 150 Z"
        fill="#023d12"
        stroke={`url(#jmbSideGold-${side})`}
        strokeWidth="3.5"
      />
      <path
        d="M4 18 C20 34 30 53 30 75 C30 97 20 116 4 132"
        fill="none"
        stroke={`url(#jmbSideGold-${side})`}
        strokeWidth="2"
      />
      <path
        d="M8 46 Q20 60 8 75 Q20 90 8 104 Q24 92 24 75 Q24 58 8 46 Z"
        fill={`url(#jmbSideGold-${side})`}
        opacity="0.92"
      />
      <circle cx="14" cy="75" r="4" fill="#023d12" />
    </svg>
  );
}

/* Ornamental gold pointed ear flourish for emerald plaques */
function GoldPlaqueEar({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 36 44"
      className={`pointer-events-none select-none w-7 h-9 sm:w-8 sm:h-10 shrink-0 ${
        flip ? '-scale-x-100 -mr-2.5' : '-ml-2.5'
      }`}
    >
      <defs>
        <linearGradient id={`jmbEarGrad-${flip ? 'r' : 'l'}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff2ae" />
          <stop offset="50%" stopColor="#dfb034" />
          <stop offset="100%" stopColor="#8d6209" />
        </linearGradient>
      </defs>
      <path
        d="M2 22 C10 17 16 10 20 4 C24 10 29 17 35 22 C29 27 24 34 20 40 C16 34 10 27 2 22 Z"
        fill={`url(#jmbEarGrad-${flip ? 'r' : 'l'})`}
        stroke="#033b11"
        strokeWidth="1.6"
      />
      <path
        d="M11 22 C15 19 18 15 20 12 C22 15 25 19 29 22 C25 25 22 29 20 32 C18 29 15 25 11 22 Z"
        fill="#044716"
      />
      <circle cx="20" cy="22" r="2.8" fill="#ffe999" />
    </svg>
  );
}

/* Soft golden-sepia mosque silhouette watermark behind signature area */
function MosqueWatermarkSvg() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 420 130"
      className="pointer-events-none select-none w-[290px] sm:w-[340px] h-auto opacity-[0.22]"
      fill="#b49246"
    >
      {/* Left & Right Minarets */}
      <rect x="64" y="34" width="12" height="96" rx="1" />
      <polygon points="70,12 62,34 78,34" />
      <rect x="108" y="48" width="9" height="82" rx="1" />
      <polygon points="112.5,28 106,48 119,48" />
      <rect x="303" y="48" width="9" height="82" rx="1" />
      <polygon points="307.5,28 301,48 314,48" />
      <rect x="344" y="34" width="12" height="96" rx="1" />
      <polygon points="350,12 342,34 358,34" />
      {/* Side Domes */}
      <path d="M126 130 L126 94 Q152 60 178 94 L178 130 Z" />
      <path d="M242 130 L242 94 Q268 60 294 94 L294 130 Z" />
      {/* Main Central Dome */}
      <path d="M168 130 L168 88 Q210 18 252 88 L252 130 Z" />
      <rect x="208" y="18" width="4" height="18" />
      <circle cx="210" cy="14" r="4" />
      {/* Base Hall */}
      <rect x="82" y="96" width="256" height="34" />
      {/* Subtle Arches */}
      <path d="M196 130 L196 112 Q210 98 224 112 L224 130 Z" fill="#f9f0cf" opacity="0.55" />
      <path d="M144 130 L144 116 Q152 106 160 116 L160 130 Z" fill="#f9f0cf" opacity="0.55" />
      <path d="M260 130 L260 116 Q268 106 276 116 L276 130 Z" fill="#f9f0cf" opacity="0.55" />
    </svg>
  );
}

/* Ornate pointed emerald-and-gold plaque for signatures and badges */
function EmeraldPlaque({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`relative flex items-center justify-center ${className}`}
      style={{
        clipPath:
          'polygon(20px 0%, calc(100% - 20px) 0%, 100% 50%, calc(100% - 20px) 100%, 20px 100%, 0% 50%)',
        background: 'linear-gradient(180deg, #ffe89a 0%, #c99824 55%, #8a5e08 100%)',
        padding: '2.5px',
      }}
    >
      <div
        className="w-full px-5 py-1.5 text-center"
        style={{
          clipPath:
            'polygon(18px 0%, calc(100% - 18px) 0%, 100% 50%, calc(100% - 18px) 100%, 18px 100%, 0% 50%)',
          background: 'linear-gradient(180deg, #076c22 0%, #034514 55%, #012b0c 100%)',
        }}
      >
        {children}
      </div>
    </div>
  );
}

export function OfficialResultCard({
  result,
  settings,
  showActions = true,
  onVerifyClick,
}: OfficialResultCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');

  const verifyUrl = `${window.location.origin}${window.location.pathname}#verify?code=${encodeURIComponent(
    result.verificationCode
  )}`;

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(verifyUrl, {
      width: 180,
      margin: 1,
      color: { dark: '#043812', light: '#fffbee' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch((err) => console.error('QR generation failed:', err));
    return () => {
      cancelled = true;
    };
  }, [verifyUrl]);

  const handleDownloadPdf = async () => {
    const node = cardRef.current;
    if (!node) return;
    setDownloading(true);
    setDownloadError('');
    try {
      await document.fonts?.ready;
      const dataUrl = await toPng(node, {
        pixelRatio: 2.5,
        cacheBust: true,
        backgroundColor: '#024715',
      });
      const img = new Image();
      img.src = dataUrl;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to rasterize result card.'));
      });

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const margin = 6;
      const maxW = pageW - margin * 2;
      const maxH = pageH - margin * 2;

      const ratio = Math.min(maxW / img.width, maxH / img.height);
      const drawW = img.width * ratio;
      const drawH = img.height * ratio;
      const offsetX = (pageW - drawW) / 2;
      const offsetY = (pageH - drawH) / 2;

      pdf.addImage(dataUrl, 'PNG', offsetX, offsetY, drawW, drawH, undefined, 'FAST');
      pdf.save(`JMB-Result-${result.year}-${result.rollNumber}.pdf`);
    } catch (err) {
      console.error('PDF export error:', err);
      setDownloadError('Could not generate PDF automatically. You can also use Print to Save as PDF.');
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const isPass = result.status === 'PASS';

  return (
    <div className="w-full space-y-5">
      {showActions && (
        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 px-2 print:hidden">
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloading}
            className="jmb-btn-gold w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60"
          >
            {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            <span>{downloading ? 'Generating PDF...' : 'Download Result Card (PDF)'}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="jmb-btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Result Card</span>
          </button>

          {onVerifyClick && (
            <button
              type="button"
              onClick={() => onVerifyClick(result.verificationCode)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#063175] text-white border border-cyan-300/60 hover:bg-[#0b47a1] transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-[#ffe799]" />
              <span>Verify Authenticity</span>
            </button>
          )}
        </div>
      )}

      {downloadError && (
        <div className="max-w-[820px] mx-auto rounded-lg bg-amber-50 border border-amber-300 px-4 py-2.5 text-xs text-amber-900 text-center print:hidden">
          {downloadError}
        </div>
      )}

      {/* Mobile hint outside the preserved green-and-gold card */}
      <p className="text-center text-xs text-[#0d356e] dark:text-sky-200 md:hidden print:hidden px-3">
        Swipe horizontally to view full card · Use Download PDF for full A4 layout
      </p>

      {/* Responsive Horizontal Scroll Wrapper on Very Small Screens Preserving Exact Aspect */}
      <div className="w-full max-w-full overflow-x-auto pb-2 px-1 sm:px-0">
        <div
          id="printable-result-card"
          ref={cardRef}
          dir="rtl"
          className="official-card-green-frame relative mx-auto w-full min-w-[680px] max-w-[860px] p-3 sm:p-4 rounded-xl shadow-[0_20px_55px_rgba(0,0,0,0.58)] border-[3px] border-[#e9c558] overflow-hidden"
        >
          {/* Outer Ornate Gold Corner Medallions */}
          <GoldCornerOrnament gradId="jmbCornerTR" className="absolute top-0 right-0 z-30 -scale-x-100 rounded-tr-lg" />
          <GoldCornerOrnament gradId="jmbCornerTL" className="absolute top-0 left-0 z-30 rounded-tl-lg" />
          <GoldCornerOrnament gradId="jmbCornerBR" className="absolute bottom-0 right-0 z-30 -scale-x-100 -scale-y-100 rounded-br-lg" />
          <GoldCornerOrnament gradId="jmbCornerBL" className="absolute bottom-0 left-0 z-30 -scale-y-100 rounded-bl-lg" />

          {/* Left & Right Emerald-and-Gold Vertical Oval Medallions */}
          <GoldSideMedallion side="left" />
          <GoldSideMedallion side="right" />

          {/* Inner Cream Parchment Official Card Canvas */}
          <div className="official-result-card relative overflow-hidden rounded-lg border-[3px] border-[#e0b43b] shadow-inner">
            {/* 1. HEADER BANNER — Bright Sky Clouds + Crest + Scalloped Emerald Title + Green-Domed Mosque */}
            <div className="relative overflow-hidden bg-gradient-to-l from-[#e7f5ff] via-[#a7daff] to-[#63b2f0]">
              <img
                src={RESULT_GREEN_MOSQUE_URL}
                alt="Green-domed Islamic Mosque"
                referrerPolicy="no-referrer"
                className="pointer-events-none select-none absolute inset-y-0 left-0 w-[58%] h-full object-cover object-left"
              />
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-l from-[#f2faff]/95 via-[#d8f0ff]/60 to-transparent"
                aria-hidden="true"
              />

              <div className="relative z-10 flex items-center justify-between gap-2 px-6 sm:px-9 pt-4 pb-8">
                {/* Right Side (RTL start): Official Crest */}
                <div className="shrink-0">
                  <OfficialCrest
                    src={settings.customCrestUrl}
                    size="xl"
                    showRibbonText={true}
                    className="drop-shadow-[0_6px_12px_rgba(0,40,12,0.28)]"
                  />
                </div>

                {/* Center: Scalloped Emerald Mughal-Arch Cartouche + Pointed Result Ribbon */}
                <div className="flex flex-col items-center justify-center flex-1 text-center px-1">
                  {/* Main Institution Title Scalloped Emerald Cartouche */}
                  <div
                    className="relative inline-flex flex-col items-center justify-center min-w-[300px] sm:min-w-[345px]"
                    style={{ filter: 'drop-shadow(0 5px 10px rgba(0, 32, 10, 0.42))' }}
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 420 112"
                      preserveAspectRatio="none"
                      className="absolute inset-0 w-full h-full pointer-events-none"
                    >
                      <defs>
                        <linearGradient id="jmbTitleGoldRim" x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#fff3b5" />
                          <stop offset="50%" stopColor="#e2b438" />
                          <stop offset="100%" stopColor="#94680a" />
                        </linearGradient>
                        <linearGradient id="jmbTitleEmerald" x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#097325" />
                          <stop offset="52%" stopColor="#034815" />
                          <stop offset="100%" stopColor="#01290b" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M50 12 Q210 -4 370 12 Q396 14 402 36 Q418 56 402 76 Q396 98 370 100 Q210 114 50 100 Q24 98 18 76 Q2 56 18 36 Q24 14 50 12 Z"
                        fill="url(#jmbTitleEmerald)"
                        stroke="url(#jmbTitleGoldRim)"
                        strokeWidth="6"
                      />
                      <path
                        d="M54 18 Q210 4 366 18 Q388 20 393 39 Q407 56 393 73 Q388 92 366 94 Q210 106 54 94 Q32 92 27 73 Q13 56 27 39 Q32 20 54 18 Z"
                        fill="none"
                        stroke="#033b11"
                        strokeWidth="1.8"
                      />
                    </svg>
                    <div className="relative z-10 px-9 sm:px-12 pt-3 pb-3.5 text-center">
                      <h1 className="font-urdu-tight text-3xl sm:text-[2.45rem] font-bold text-white leading-[1.35] drop-shadow-[0_2px_4px_rgba(0,0,0,0.68)] whitespace-nowrap">
                        {settings.institutionUr}
                      </h1>
                      <p className="jmb-tagline-single font-urdu-tight text-sm sm:text-base font-semibold text-[#ffe89e] -mt-0.5">
                        ( {settings.tagline} )
                      </p>
                    </div>
                  </div>

                  {/* Secondary Emerald Pointed Ribbon with Ornate Gold Ears: نتیجہ کارڈ */}
                  <div className="relative -mt-2 flex items-center justify-center">
                    <GoldPlaqueEar flip={true} />
                    <EmeraldPlaque className="min-w-[205px] sm:min-w-[230px] shadow-[0_4px_10px_rgba(0,28,8,0.4)]">
                      <span className="font-urdu-tight text-xl sm:text-2xl font-bold text-[#fff4c6] drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
                        نتیجہ کارڈ
                      </span>
                    </EmeraldPlaque>
                    <GoldPlaqueEar flip={false} />
                  </div>
                </div>

                {/* Left Side (RTL end): Clear Window to Show Green-Domed Mosque */}
                <div className="w-28 sm:w-40 shrink-0" aria-hidden="true" />
              </div>

              {/* Curved Emerald & Gold Arch Sweep Separating Header from Cream Parchment Body */}
              <svg
                aria-hidden="true"
                viewBox="0 0 900 48"
                preserveAspectRatio="none"
                className="pointer-events-none select-none absolute inset-x-0 bottom-0 w-full h-9 sm:h-11 z-10"
              >
                <path
                  d="M0 4 Q220 42 450 22 Q680 42 900 4 L900 48 L0 48 Z"
                  fill="#024414"
                />
                <path
                  d="M0 4 Q220 42 450 22 Q680 42 900 4"
                  fill="none"
                  stroke="#e9c558"
                  strokeWidth="4.5"
                />
                <path
                  d="M0 16 Q220 50 450 31 Q680 50 900 16 L900 48 L0 48 Z"
                  fill="#f9f0cf"
                />
                <path
                  d="M0 16 Q220 50 450 31 Q680 50 900 16"
                  fill="none"
                  stroke="#d5a830"
                  strokeWidth="2.5"
                />
              </svg>
            </div>

            {/* 2. MAIN BODY */}
            <div className="relative px-6 sm:px-9 pt-2 pb-4 space-y-3.5">
              {/* Subtle Parchment Floral Lattice + Diagonal Calligraphic Watermark */}
              <div
                className="pointer-events-none absolute inset-0 opacity-[0.045]"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 50% 50%, #05521b 1.3px, transparent 1.3px)',
                  backgroundSize: '20px 20px',
                }}
                aria-hidden="true"
              />
              <svg
                aria-hidden="true"
                viewBox="0 0 800 500"
                className="pointer-events-none select-none absolute inset-0 w-full h-full opacity-[0.055]"
                preserveAspectRatio="xMidYMid slice"
              >
                <path
                  d="M120 420 Q200 150 280 280 T420 120 Q500 320 620 140 T720 410"
                  fill="none"
                  stroke="#5b4a1e"
                  strokeWidth="12"
                  strokeLinecap="round"
                />
                <path
                  d="M80 340 Q260 60 360 320 T640 80"
                  fill="none"
                  stroke="#5b4a1e"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
              </svg>

              {/* Student Information Cream Parchment Box */}
              <div className="official-card-gold-border relative z-10 rounded-2xl bg-gradient-to-b from-[#fffef2] via-[#fcf5d8] to-[#f4e6b8] px-6 sm:px-8 py-3.5">
                <div className="grid grid-cols-2 gap-6 items-stretch">
                  {/* Right Column (RTL start) */}
                  <div className="space-y-1.5 border-l-2 border-[#073a14]/75 pl-6">
                    <div className="flex items-baseline gap-3">
                      <span className="font-urdu-tight text-base sm:text-lg font-bold text-[#053b13] w-20 shrink-0">
                        نام:
                      </span>
                      <span className="font-urdu-tight text-lg sm:text-xl font-bold text-[#10180e] truncate">
                        {result.studentNameUr || result.studentName}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-3">
                      <span className="font-urdu-tight text-base sm:text-lg font-bold text-[#053b13] w-20 shrink-0">
                        ولدیت:
                      </span>
                      <span className="font-urdu-tight text-lg sm:text-xl font-bold text-[#10180e] truncate">
                        {result.fatherNameUr || result.fatherName}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-3">
                      <span className="font-urdu-tight text-base sm:text-lg font-bold text-[#053b13] w-20 shrink-0">
                        ضلع:
                      </span>
                      <span className="font-urdu-tight text-lg sm:text-xl font-bold text-[#10180e] truncate">
                        {result.districtUr || result.district}
                      </span>
                    </div>
                  </div>

                  {/* Left Column (RTL end) */}
                  <div className="space-y-1.5">
                    <div className="flex items-baseline gap-3">
                      <span className="font-urdu-tight text-base sm:text-lg font-bold text-[#053b13] w-28 shrink-0">
                        رجسٹریشن نمبر:
                      </span>
                      <span dir="ltr" className="font-mono-num text-sm sm:text-base font-bold text-[#10180e]">
                        {result.registrationNumber}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-3">
                      <span className="font-urdu-tight text-base sm:text-lg font-bold text-[#053b13] w-28 shrink-0">
                        رول نمبر:
                      </span>
                      <span dir="ltr" className="font-mono-num text-base sm:text-lg font-bold text-[#10180e]">
                        {result.rollNumber}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-3">
                      <span className="font-urdu-tight text-base sm:text-lg font-bold text-[#053b13] w-28 shrink-0">
                        جماعت:
                      </span>
                      <span className="font-urdu-tight text-lg sm:text-xl font-bold text-[#10180e] truncate">
                        {result.classNameUr || result.className}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Examination Session / Year Strip */}
                <div className="mt-2 pt-1.5 border-t border-[#cfa230]/55 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#053b13]">
                  <span className="font-urdu-tight text-sm">
                    امتحان: <strong>{result.sessionNameUr || result.sessionName}</strong> —{' '}
                    <span dir="ltr" className="font-mono-num">{result.year}</span>
                  </span>
                  {result.examCenterUr || result.examCenter ? (
                    <span className="font-urdu-tight text-sm">
                      مرکز: <strong>{result.examCenterUr || result.examCenter}</strong>
                    </span>
                  ) : null}
                  <span dir="ltr" className="font-mono-num text-[11px] text-[#355238]">
                    {result.studentName} S/O {result.fatherName}
                  </span>
                </div>
              </div>

              {/* 3. SUBJECT-WISE MARKS TABLE (Exact Green & Gold Certificate Style) */}
              <div className="official-card-table-frame relative z-10 rounded-xl overflow-hidden bg-[#fffbed]">
                <table className="w-full border-collapse text-center">
                  <thead>
                    <tr className="bg-gradient-to-b from-[#097325] via-[#034a16] to-[#012d0c] text-[#fff8dc]">
                      <th className="py-2 px-4 font-urdu-tight text-lg font-bold border-l border-[#e6c253] w-[38%]">
                        مضمون
                      </th>
                      <th className="py-2 px-3 font-urdu-tight text-lg font-bold border-l border-[#e6c253] w-[20%]">
                        کل نمبر
                      </th>
                      <th className="py-2 px-3 font-urdu-tight text-lg font-bold border-l border-[#e6c253] w-[22%]">
                        حاصل کردہ نمبر
                      </th>
                      <th className="py-2 px-3 font-urdu-tight text-lg font-bold w-[20%]">
                        فیصد
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.subjects.map((subj, idx) => (
                      <tr
                        key={subj.subjectId || idx}
                        className={idx % 2 === 0 ? 'bg-[#fffbed]' : 'bg-[#f6ebbf]'}
                      >
                        <td className="py-1.5 px-4 font-urdu-tight text-base sm:text-lg font-bold text-[#142012] border-t border-l border-[#d4a932]">
                          {subj.nameUr || subj.name}
                          {subj.isOptional ? (
                            <span className="text-[11px] font-normal text-[#4c5b4a] mr-1.5">(اختیاری)</span>
                          ) : null}
                        </td>
                        <td
                          dir="ltr"
                          className="py-1.5 px-3 font-mono-num text-base font-bold text-[#142012] border-t border-l border-[#d4a932]"
                        >
                          {subj.maxMarks}
                        </td>
                        <td
                          dir="ltr"
                          className="py-1.5 px-3 font-mono-num text-base font-bold text-[#142012] border-t border-l border-[#d4a932]"
                        >
                          {subj.obtainedMarks}
                        </td>
                        <td
                          dir="ltr"
                          className="py-1.5 px-3 font-mono-num text-base font-bold text-[#142012] border-t border-[#d4a932]"
                        >
                          {Number(subj.percentage).toFixed(2)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* 4. TOTAL SUMMARY BAR (Emerald 3-Column Scalloped Gold Bar) */}
              <div className="relative z-10 rounded-2xl overflow-hidden border-[2.5px] border-[#e9c558] shadow-[0_4px_12px_rgba(0,30,8,0.28)]">
                <table className="w-full border-collapse text-center">
                  <thead>
                    <tr className="bg-gradient-to-b from-[#097325] to-[#024414] text-[#fff6cf]">
                      <th className="py-1.5 px-4 font-urdu-tight text-lg font-bold border-l border-[#e6c253] w-1/3">
                        کل نمبر
                      </th>
                      <th className="py-1.5 px-4 font-urdu-tight text-lg font-bold border-l border-[#e6c253] w-1/3">
                        حاصل کردہ نمبر
                      </th>
                      <th className="py-1.5 px-4 font-urdu-tight text-lg font-bold w-1/3">
                        فیصد
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="bg-gradient-to-b from-[#034e17] to-[#01290b] text-white">
                      <td
                        dir="ltr"
                        className="py-2 px-4 font-mono-num text-2xl font-bold border-t border-l border-[#e6c253]"
                      >
                        {result.totalMaxMarks}
                      </td>
                      <td
                        dir="ltr"
                        className="py-2 px-4 font-mono-num text-2xl font-bold border-t border-l border-[#e6c253]"
                      >
                        {result.totalObtainedMarks}
                      </td>
                      <td
                        dir="ltr"
                        className="py-2 px-4 font-mono-num text-2xl font-bold border-t border-[#e6c253]"
                      >
                        {Number(result.overallPercentage).toFixed(2)}%
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* 5. RESULT STATUS & GRADE CARTOUCHES */}
              <div className="relative z-10 flex flex-wrap items-center justify-center gap-5 sm:gap-7 pt-1">
                {/* Right: Result Status Cream/Gold Scalloped Plaque */}
                <div className="official-card-gold-border rounded-full bg-gradient-to-b from-[#fffef2] to-[#f4e4ad] px-9 py-1.5 inline-flex items-center justify-center gap-2 min-w-[205px]">
                  <span className="font-urdu-tight text-xl sm:text-2xl font-bold text-[#053b13]">
                    نتیجہ :
                  </span>
                  <span
                    className={`font-urdu-tight text-2xl sm:text-[1.7rem] font-bold ${
                      isPass ? 'text-[#05521b]' : 'text-[#9b1c1c]'
                    }`}
                  >
                    {isPass ? 'پاس' : 'ناکام'}
                  </span>
                </div>

                {/* Left: Deep Emerald Ornate Gold Grade Plaque */}
                <div className="relative flex items-center justify-center">
                  <GoldPlaqueEar flip={true} />
                  <EmeraldPlaque className="min-w-[235px] sm:min-w-[260px] shadow-[0_4px_12px_rgba(0,30,8,0.4)]">
                    <span className="font-urdu-tight text-2xl sm:text-[1.85rem] font-bold text-[#ffe680] drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)]">
                      درجہ : {result.gradeUr}
                    </span>
                  </EmeraldPlaque>
                  <GoldPlaqueEar flip={false} />
                </div>
              </div>

              {/* 6. CONGRATULATORY DUA */}
              <div className="relative z-10 text-center py-0.5">
                <p className="font-urdu-tight text-xl sm:text-2xl font-bold text-[#141f12]">
                  {isPass
                    ? 'اللہ تعالیٰ آپ کی مزید کامیابیوں میں اضافہ فرمائے۔ آمین'
                    : 'محنت جاری رکھیں، اللہ تعالیٰ آپ کو آئندہ کامیابی عطا فرمائے۔ آمین'}
                </p>
              </div>

              {/* 7. SIGNATURES & QR VERIFICATION ROW (Over Soft Mosque Silhouette Watermark) */}
              <div className="relative z-10 pt-3 pb-1">
                <div className="pointer-events-none select-none absolute inset-x-0 -bottom-2 flex justify-center z-0">
                  <MosqueWatermarkSvg />
                </div>

                <div className="relative z-10 flex items-end justify-between gap-4">
                  {/* Right: Principal Signature */}
                  <div className="w-[36%] text-center space-y-1.5">
                    <div className="h-12 flex items-end justify-center">
                      {settings.principalSignatureUrl ? (
                        <img
                          src={settings.principalSignatureUrl}
                          alt="Principal Signature"
                          referrerPolicy="no-referrer"
                          className="max-h-12 object-contain"
                        />
                      ) : (
                        <span className="font-urdu-tight text-sm text-[#4c5b4a]/75">
                          {settings.principalName || ''}
                        </span>
                      )}
                    </div>
                    <div className="h-[1.5px] bg-[#1a2c16] w-[86%] mx-auto" />
                    <EmeraldPlaque className="w-full shadow-[0_3px_8px_rgba(0,28,8,0.38)]">
                      <p className="font-urdu-tight text-sm sm:text-base font-bold text-[#fff4c4] leading-tight">
                        پرنسپل
                      </p>
                      <p className="font-urdu-tight text-xs text-[#ffe899] leading-tight">
                        {settings.institutionUr}
                      </p>
                    </EmeraldPlaque>
                  </div>

                  {/* Center: Official QR Verification Seal */}
                  <div className="flex flex-col items-center justify-end gap-1 shrink-0 pb-0.5">
                    {qrDataUrl && (
                      <div className="p-1 bg-[#fffbee] border-2 border-[#cfa230] rounded-lg shadow-sm">
                        <img
                          src={qrDataUrl}
                          alt={`Verification QR ${result.verificationCode}`}
                          className="w-16 h-16 sm:w-[70px] sm:h-[70px]"
                        />
                      </div>
                    )}
                    <span dir="ltr" className="font-mono-num text-[9px] font-bold text-[#053b13] tracking-tight">
                      {result.verificationCode}
                    </span>
                  </div>

                  {/* Left: Class Teacher Signature */}
                  <div className="w-[36%] text-center space-y-1.5">
                    <div className="h-12 flex items-end justify-center">
                      {settings.teacherSignatureUrl ? (
                        <img
                          src={settings.teacherSignatureUrl}
                          alt="Teacher Signature"
                          referrerPolicy="no-referrer"
                          className="max-h-12 object-contain"
                        />
                      ) : null}
                    </div>
                    <div className="h-[1.5px] bg-[#1a2c16] w-[86%] mx-auto" />
                    <EmeraldPlaque className="w-full shadow-[0_3px_8px_rgba(0,28,8,0.38)]">
                      <p className="font-urdu-tight text-sm sm:text-base font-bold text-[#fff4c4] leading-tight">
                        پڑھانے والے استاد
                      </p>
                      <p className="font-urdu-tight text-xs text-[#ffe899] leading-tight">
                        {settings.institutionUr}
                      </p>
                    </EmeraldPlaque>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Emerald & Gold Curved Edge Band */}
            <div className="relative h-6 bg-[#f9f0cf] overflow-hidden" aria-hidden="true">
              <svg
                viewBox="0 0 900 32"
                preserveAspectRatio="none"
                className="w-full h-full block"
              >
                <path
                  d="M0 4 Q225 28 450 10 Q675 28 900 4 L900 32 L0 32 Z"
                  fill="#024414"
                />
                <path
                  d="M0 4 Q225 28 450 10 Q675 28 900 4"
                  fill="none"
                  stroke="#e9c558"
                  strokeWidth="4"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
