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

function GoldCornerOrnament({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 110 110"
      className={`pointer-events-none select-none w-16 h-16 sm:w-20 sm:h-20 ${className}`}
    >
      <defs>
        <linearGradient id="jmbGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff0a6" />
          <stop offset="48%" stopColor="#d9aa33" />
          <stop offset="100%" stopColor="#8c620a" />
        </linearGradient>
      </defs>
      <path d="M0 0 L102 0 Q60 12 42 42 Q12 60 0 102 Z" fill="#033b11" />
      <path
        d="M2 2 L92 2 C54 10 34 32 24 54 C14 70 8 82 2 92 Z"
        fill="none"
        stroke="url(#jmbGoldGrad)"
        strokeWidth="3"
      />
      <path
        d="M10 10 C32 10 42 20 42 34 C42 22 52 14 68 10"
        fill="none"
        stroke="url(#jmbGoldGrad)"
        strokeWidth="2.2"
      />
      <path
        d="M10 10 C10 32 20 42 34 42 C22 42 14 52 10 68"
        fill="none"
        stroke="url(#jmbGoldGrad)"
        strokeWidth="2.2"
      />
      <circle cx="24" cy="24" r="6" fill="url(#jmbGoldGrad)" />
      <circle cx="24" cy="24" r="3" fill="#033b11" />
      <path
        d="M36 28 Q52 24 56 12 Q42 18 36 28 Z M28 36 Q24 52 12 56 Q18 42 28 36 Z"
        fill="url(#jmbGoldGrad)"
      />
    </svg>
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
        <div className="flex flex-wrap items-center justify-center gap-3 print:hidden">
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloading}
            className="jmb-btn-gold inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60"
          >
            {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            <span>{downloading ? 'Generating PDF...' : 'Download Result Card (PDF)'}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="jmb-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Result Card</span>
          </button>

          {onVerifyClick && (
            <button
              type="button"
              onClick={() => onVerifyClick(result.verificationCode)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#063175] text-white border border-cyan-300/60 hover:bg-[#0b47a1] transition-colors cursor-pointer"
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

      {/* Responsive Horizontal Scroll Wrapper on Very Small Screens Preserving Exact Aspect */}
      <div className="w-full overflow-x-auto pb-2">
        <div
          id="printable-result-card"
          ref={cardRef}
          dir="rtl"
          className="official-card-green-frame relative mx-auto w-full min-w-[680px] max-w-[860px] p-2.5 sm:p-3.5 rounded-xl shadow-[0_18px_50px_rgba(0,0,0,0.55)] border-[3px] border-[#e6be4c]"
        >
          {/* Outer Ornate Gold Corner Medallions */}
          <GoldCornerOrnament className="absolute top-0 right-0 z-20 -scale-x-100 rounded-tr-lg" />
          <GoldCornerOrnament className="absolute top-0 left-0 z-20 rounded-tl-lg" />
          <GoldCornerOrnament className="absolute bottom-0 right-0 z-20 -scale-x-100 -scale-y-100 rounded-br-lg" />
          <GoldCornerOrnament className="absolute bottom-0 left-0 z-20 -scale-y-100 rounded-bl-lg" />

          {/* Inner Cream Parchment Official Card Canvas */}
          <div className="official-result-card relative overflow-hidden rounded-lg border-[3px] border-[#d9ae38] shadow-inner">
            {/* 1. HEADER BANNER — Sky Blue Clouds + Crest + Emerald Title Cartouche + Green-Domed Mosque */}
            <div className="relative overflow-hidden border-b-[4px] border-[#034715] bg-gradient-to-l from-[#e7f5ff] via-[#a7daff] to-[#68b6f2]">
              <img
                src={RESULT_GREEN_MOSQUE_URL}
                alt="Green-domed Islamic Mosque"
                referrerPolicy="no-referrer"
                className="pointer-events-none select-none absolute inset-y-0 left-0 w-[56%] h-full object-cover object-left"
              />
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-l from-[#f0f9ff]/92 via-[#dff2ff]/65 to-transparent"
                aria-hidden="true"
              />

              {/* Subtle Golden Wave Separator Along Bottom of Header */}
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-2 bg-gradient-to-r from-[#8f660c] via-[#ffe699] to-[#8f660c]"
                aria-hidden="true"
              />

              <div className="relative z-10 flex items-center justify-between gap-3 px-5 sm:px-8 pt-4 pb-5">
                {/* Right Side (RTL start): Official Crest */}
                <div className="shrink-0">
                  <OfficialCrest
                    src={settings.customCrestUrl}
                    size="xl"
                    showRibbonText={true}
                    className="shadow-[0_4px_14px_rgba(0,40,12,0.3)]"
                  />
                </div>

                {/* Center: Scalloped Emerald Institution Name + Result Card Ribbon */}
                <div className="flex flex-col items-center justify-center flex-1 text-center px-2">
                  <div className="official-card-emerald-banner rounded-[2rem] px-6 sm:px-10 pt-2 pb-2.5 inline-flex flex-col items-center min-w-[260px]">
                    <h1 className="font-urdu-tight text-3xl sm:text-4xl font-bold text-white leading-snug drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]">
                      {settings.institutionUr}
                    </h1>
                    <p className="font-urdu-tight text-sm sm:text-base font-semibold text-[#ffe89e] -mt-0.5">
                      ( {settings.tagline} )
                    </p>
                  </div>

                  {/* Secondary Emerald Gold-Tipped Ribbon: نتیجہ کارڈ */}
                  <div className="relative -mt-2 flex items-center justify-center">
                    <span
                      className="w-4 h-4 rotate-45 bg-[#e6c253] border border-[#034013] -ml-2 z-0"
                      aria-hidden="true"
                    />
                    <div className="official-card-emerald-banner relative z-10 rounded-full px-8 sm:px-12 py-1">
                      <span className="font-urdu-tight text-xl sm:text-2xl font-bold text-[#fff3c4] drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
                        نتیجہ کارڈ
                      </span>
                    </div>
                    <span
                      className="w-4 h-4 rotate-45 bg-[#e6c253] border border-[#034013] -mr-2 z-0"
                      aria-hidden="true"
                    />
                  </div>
                </div>

                {/* Left Side (RTL end): Clear Window to Show Green-Domed Mosque */}
                <div className="w-28 sm:w-40 shrink-0" aria-hidden="true" />
              </div>
            </div>

            {/* 2. MAIN BODY */}
            <div className="relative px-5 sm:px-8 pt-5 pb-6 space-y-4">
              {/* Subtle Parchment Floral Overlay */}
              <div
                className="pointer-events-none absolute inset-0 opacity-[0.045]"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 50% 50%, #05521b 1.2px, transparent 1.2px)',
                  backgroundSize: '20px 20px',
                }}
                aria-hidden="true"
              />

              {/* Student Information Cream Parchment Box */}
              <div className="official-card-gold-border relative z-10 rounded-2xl bg-gradient-to-b from-[#fffdf0] to-[#f8efcc] px-5 sm:px-8 py-3.5">
                <div className="grid grid-cols-2 gap-6 items-stretch">
                  {/* Right Column (RTL start) */}
                  <div className="space-y-2 border-l-2 border-[#083814]/70 pl-6">
                    <div className="flex items-baseline gap-3">
                      <span className="font-urdu-tight text-base font-bold text-[#053b13] w-20 shrink-0">
                        نام:
                      </span>
                      <span className="font-urdu-tight text-lg font-bold text-[#111] truncate">
                        {result.studentNameUr || result.studentName}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-3">
                      <span className="font-urdu-tight text-base font-bold text-[#053b13] w-20 shrink-0">
                        ولدیت:
                      </span>
                      <span className="font-urdu-tight text-lg font-bold text-[#111] truncate">
                        {result.fatherNameUr || result.fatherName}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-3">
                      <span className="font-urdu-tight text-base font-bold text-[#053b13] w-20 shrink-0">
                        ضلع:
                      </span>
                      <span className="font-urdu-tight text-lg font-bold text-[#111] truncate">
                        {result.districtUr || result.district}
                      </span>
                    </div>
                  </div>

                  {/* Left Column (RTL end) */}
                  <div className="space-y-2">
                    <div className="flex items-baseline gap-3">
                      <span className="font-urdu-tight text-base font-bold text-[#053b13] w-24 shrink-0">
                        رجسٹریشن نمبر:
                      </span>
                      <span dir="ltr" className="font-mono-num text-sm sm:text-base font-bold text-[#111]">
                        {result.registrationNumber}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-3">
                      <span className="font-urdu-tight text-base font-bold text-[#053b13] w-24 shrink-0">
                        رول نمبر:
                      </span>
                      <span dir="ltr" className="font-mono-num text-base font-bold text-[#111]">
                        {result.rollNumber}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-3">
                      <span className="font-urdu-tight text-base font-bold text-[#053b13] w-24 shrink-0">
                        جماعت:
                      </span>
                      <span className="font-urdu-tight text-lg font-bold text-[#111] truncate">
                        {result.classNameUr || result.className}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Examination Session / Year Strip */}
                <div className="mt-2.5 pt-2 border-t border-[#cfa230]/50 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#053b13]">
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

              {/* 3. SUBJECT-WISE MARKS TABLE (Exact Green & Gold Style) */}
              <div className="relative z-10 rounded-xl overflow-hidden border-[2.5px] border-[#d4aa38] shadow-sm">
                <table className="w-full border-collapse text-center">
                  <thead>
                    <tr className="bg-gradient-to-b from-[#076622] via-[#024514] to-[#012c0c] text-[#fff8dc]">
                      <th className="py-2 px-4 font-urdu-tight text-lg font-bold border-l border-[#e3be53] w-[38%]">
                        مضمون
                      </th>
                      <th className="py-2 px-3 font-urdu-tight text-lg font-bold border-l border-[#e3be53] w-[20%]">
                        کل نمبر
                      </th>
                      <th className="py-2 px-3 font-urdu-tight text-lg font-bold border-l border-[#e3be53] w-[22%]">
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
                        className={idx % 2 === 0 ? 'bg-[#fffbed]' : 'bg-[#f6edca]'}
                      >
                        <td className="py-1.5 px-4 font-urdu-tight text-base sm:text-lg font-bold text-[#142012] border-t border-l border-[#cfa230]">
                          {subj.nameUr || subj.name}
                          {subj.isOptional ? (
                            <span className="text-[11px] font-normal text-[#4c5b4a] mr-1.5">(اختیاری)</span>
                          ) : null}
                        </td>
                        <td
                          dir="ltr"
                          className="py-1.5 px-3 font-mono-num text-base font-bold text-[#142012] border-t border-l border-[#cfa230]"
                        >
                          {subj.maxMarks}
                        </td>
                        <td
                          dir="ltr"
                          className="py-1.5 px-3 font-mono-num text-base font-bold text-[#142012] border-t border-l border-[#cfa230]"
                        >
                          {subj.obtainedMarks}
                        </td>
                        <td
                          dir="ltr"
                          className="py-1.5 px-3 font-mono-num text-base font-bold text-[#142012] border-t border-[#cfa230]"
                        >
                          {Number(subj.percentage).toFixed(2)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* 4. TOTAL SUMMARY BAR (Emerald 3-Column Table) */}
              <div className="relative z-10 rounded-xl overflow-hidden border-[2.5px] border-[#e6be4c] shadow-md">
                <table className="w-full border-collapse text-center">
                  <thead>
                    <tr className="bg-gradient-to-b from-[#076622] to-[#024012] text-[#fff6cf]">
                      <th className="py-1.5 px-4 font-urdu-tight text-lg font-bold border-l border-[#e3be53] w-1/3">
                        کل نمبر
                      </th>
                      <th className="py-1.5 px-4 font-urdu-tight text-lg font-bold border-l border-[#e3be53] w-1/3">
                        حاصل کردہ نمبر
                      </th>
                      <th className="py-1.5 px-4 font-urdu-tight text-lg font-bold w-1/3">
                        فیصد
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="bg-gradient-to-b from-[#034a16] to-[#01290b] text-white">
                      <td
                        dir="ltr"
                        className="py-2 px-4 font-mono-num text-2xl font-bold border-t border-l border-[#e3be53]"
                      >
                        {result.totalMaxMarks}
                      </td>
                      <td
                        dir="ltr"
                        className="py-2 px-4 font-mono-num text-2xl font-bold border-t border-l border-[#e3be53]"
                      >
                        {result.totalObtainedMarks}
                      </td>
                      <td
                        dir="ltr"
                        className="py-2 px-4 font-mono-num text-2xl font-bold border-t border-[#e3be53]"
                      >
                        {Number(result.overallPercentage).toFixed(2)}%
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* 5. RESULT STATUS & GRADE CARTOUCHES */}
              <div className="relative z-10 flex flex-wrap items-center justify-center gap-4 sm:gap-6 pt-1">
                {/* Right: Result Status Cream/Gold Cartouche */}
                <div className="official-card-gold-border rounded-full bg-gradient-to-b from-[#fffdf0] to-[#f4e5b2] px-8 py-1.5 inline-flex items-center justify-center gap-2 min-w-[200px]">
                  <span className="font-urdu-tight text-xl font-bold text-[#053b13]">
                    نتیجہ :
                  </span>
                  <span
                    className={`font-urdu-tight text-2xl font-bold ${
                      isPass ? 'text-[#05521b]' : 'text-[#9b1c1c]'
                    }`}
                  >
                    {isPass ? 'پاس' : 'ناکام'}
                  </span>
                </div>

                {/* Left: Deep Emerald Ornate Gold Grade Cartouche */}
                <div className="relative flex items-center justify-center">
                  <span
                    className="w-5 h-5 rotate-45 bg-[#e6c253] border-2 border-[#034013] -ml-2.5 z-0"
                    aria-hidden="true"
                  />
                  <div className="official-card-emerald-banner relative z-10 rounded-full px-10 py-1.5 inline-flex items-center justify-center gap-2 min-w-[230px]">
                    <span className="font-urdu-tight text-2xl sm:text-3xl font-bold text-[#ffe680] drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)]">
                      درجہ : {result.gradeUr}
                    </span>
                  </div>
                  <span
                    className="w-5 h-5 rotate-45 bg-[#e6c253] border-2 border-[#034013] -mr-2.5 z-0"
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* 6. CONGRATULATORY DUA */}
              <div className="relative z-10 text-center py-1">
                <p className="font-urdu-tight text-xl sm:text-2xl font-bold text-[#141f12]">
                  {isPass
                    ? 'اللہ تعالیٰ آپ کی مزید کامیابیوں میں اضافہ فرمائے۔ آمین'
                    : 'محنت جاری رکھیں، اللہ تعالیٰ آپ کو آئندہ کامیابی عطا فرمائے۔ آمین'}
                </p>
              </div>

              {/* 7. SIGNATURES & QR VERIFICATION ROW */}
              <div className="relative z-10 flex items-end justify-between gap-4 pt-4">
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
                      <span className="font-urdu-tight text-sm text-[#4c5b4a]/70">
                        {settings.principalName || ''}
                      </span>
                    )}
                  </div>
                  <div className="h-[1.5px] bg-[#1a2c16] w-full" />
                  <div className="official-card-emerald-banner rounded-full px-4 py-1 inline-block w-full">
                    <p className="font-urdu-tight text-sm font-bold text-[#fff4c4] leading-tight">
                      پرنسپل
                    </p>
                    <p className="font-urdu-tight text-xs text-[#ffe899] leading-tight">
                      {settings.institutionUr}
                    </p>
                  </div>
                </div>

                {/* Center: Official QR Verification Seal */}
                <div className="flex flex-col items-center justify-end gap-1 shrink-0 pb-0.5">
                  {qrDataUrl && (
                    <div className="p-1 bg-[#fffbee] border-2 border-[#cfa230] rounded-lg shadow-sm">
                      <img src={qrDataUrl} alt={`Verification QR ${result.verificationCode}`} className="w-16 h-16 sm:w-[72px] sm:h-[72px]" />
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
                  <div className="h-[1.5px] bg-[#1a2c16] w-full" />
                  <div className="official-card-emerald-banner rounded-full px-4 py-1 inline-block w-full">
                    <p className="font-urdu-tight text-sm font-bold text-[#fff4c4] leading-tight">
                      پڑھانے والے استاد
                    </p>
                    <p className="font-urdu-tight text-xs text-[#ffe899] leading-tight">
                      {settings.institutionUr}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Emerald & Gold Edge Band */}
            <div
              className="h-4 bg-gradient-to-r from-[#012b0c] via-[#065d1e] to-[#012b0c] border-t-2 border-[#e6be4c]"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
