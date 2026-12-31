import { OfficialCrest } from './OfficialCrest';
import type { NavRoute, PortalSettings } from '../types/portal';

interface FooterProps {
  settings: PortalSettings;
  onNavigate: (route: NavRoute) => void;
}

export function Footer({ settings, onNavigate }: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="jmb-footer relative overflow-hidden text-white mt-auto">
      {/* Decorative Golden Corner Flourishes (SVG) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="pointer-events-none select-none absolute left-0 bottom-0 w-24 h-24 text-[#e4bd5d]/35"
      >
        <path
          d="M0 120 L0 30 Q30 30 45 55 Q60 80 90 95 L120 120 Z"
          fill="currentColor"
          opacity="0.35"
        />
        <path
          d="M0 110 C28 110 48 92 60 66 C70 92 88 106 112 112"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
        />
        <circle cx="24" cy="96" r="10" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="pointer-events-none select-none absolute right-0 bottom-0 w-24 h-24 text-[#e4bd5d]/35 -scale-x-100"
      >
        <path
          d="M0 120 L0 30 Q30 30 45 55 Q60 80 90 95 L120 120 Z"
          fill="currentColor"
          opacity="0.35"
        />
        <path
          d="M0 110 C28 110 48 92 60 66 C70 92 88 106 112 112"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
        />
        <circle cx="24" cy="96" r="10" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>

      <div className="relative w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-6 text-center md:text-left">
          {/* Left: Copyright & Site Links */}
          <div className="space-y-1.5">
            <p className="text-sm font-semibold text-white">
              © {year} {settings.siteName} · {settings.institutionEn}
            </p>
            <p className="text-xs text-sky-200/85">All Rights Reserved.</p>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 pt-1 text-xs text-sky-200">
              <button
                type="button"
                onClick={() => onNavigate('check-result')}
                className="hover:text-[#ffe799] transition-colors cursor-pointer"
              >
                Check Result
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onNavigate('verification')}
                className="hover:text-[#ffe799] transition-colors cursor-pointer"
              >
                Verify Result
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="hover:text-[#ffe799] transition-colors cursor-pointer"
              >
                Contact / Help
              </button>
            </div>
          </div>

          {/* Center: Exact Official Urdu Tagline with Golden Ornamental Rules */}
          <div className="flex items-center justify-center gap-2 sm:gap-3 min-w-0">
            <span className="h-[2px] w-6 sm:w-12 shrink-0 bg-gradient-to-r from-transparent to-[#e4bd5d]" aria-hidden="true" />
            <span
              dir="rtl"
              className="jmb-tagline-single font-urdu-tight text-xl min-[360px]:text-2xl lg:text-3xl font-bold text-[#ffe799] drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]"
            >
              {settings.tagline}
            </span>
            <span className="h-[2px] w-6 sm:w-12 shrink-0 bg-gradient-to-l from-transparent to-[#e4bd5d]" aria-hidden="true" />
          </div>

          {/* Right: Institutional Branding + Crest */}
          <div className="flex items-center justify-center md:justify-end gap-3">
            <div className="text-center md:text-right">
              <p className="text-sm font-bold text-[#ffe799]">{settings.siteName}</p>
              <p dir="rtl" className="font-urdu-tight text-lg text-white leading-tight">
                {settings.institutionUr}
              </p>
            </div>
            <OfficialCrest src={settings.customCrestUrl} size="md" showRibbonText={false} />
          </div>
        </div>
      </div>
    </footer>
  );
}
