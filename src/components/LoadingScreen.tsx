import { OfficialCrest } from './OfficialCrest';

export function LoadingScreen() {
  return (
    <div className="min-h-screen jmb-canvas flex flex-col items-center justify-center p-4 sm:p-6 text-center">
      <div className="jmb-navy-gold-card rounded-3xl px-5 sm:px-10 py-8 sm:py-10 flex flex-col items-center gap-4 max-w-sm w-full">
        <OfficialCrest size="xl" />
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-[#ffe799] tracking-wide">
            JMB Results
          </h1>
          <p className="text-xs font-medium text-sky-200">Jamiah Muhammadia Badaria</p>
          <p dir="rtl" className="jmb-tagline-single font-urdu-tight text-xl font-bold text-white pt-1">
            علم، عمل، اصلاح
          </p>
        </div>
        <div className="w-36 h-1.5 rounded-full bg-white/15 overflow-hidden mt-2">
          <div className="h-full w-1/2 bg-gradient-to-r from-cyan-300 via-[#ffe799] to-cyan-300 animate-pulse rounded-full" />
        </div>
      </div>
    </div>
  );
}
