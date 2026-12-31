import { useState } from 'react';
import {
  Home,
  BarChart3,
  Search,
  UserPlus,
  FileSpreadsheet,
  FileCheck2,
  Download,
  History,
  ShieldCheck,
  Phone,
  Settings,
  Sun,
  Moon,
  Menu,
  X,
} from 'lucide-react';
import { HEADER_BLUE_MOSQUE_URL } from '../lib/firebase';
import { OfficialCrest } from './OfficialCrest';
import type { NavRoute, PortalSettings } from '../types/portal';

interface HeaderBannerProps {
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  darkMode: boolean;
  onToggleTheme: () => void;
  settings: PortalSettings;
  isAdmin: boolean;
}

const NAV_ITEMS: Array<{ id: NavRoute; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'check-result', label: 'Check Result', icon: BarChart3 },
  { id: 'trace-record', label: 'Trace Your Record', icon: Search },
  { id: 'registration-search', label: 'Registration Search', icon: UserPlus },
  { id: 'roll-search', label: 'Roll Number Search', icon: FileSpreadsheet },
  { id: 'result-preview', label: 'Result Preview', icon: FileCheck2 },
  { id: 'download-card', label: 'Download Card', icon: Download },
  { id: 'previous-results', label: 'Previous Results', icon: History },
  { id: 'verification', label: 'Verification', icon: ShieldCheck },
  { id: 'contact', label: 'Contact / Help', icon: Phone },
  { id: 'admin', label: 'Admin Login', icon: Settings },
];

export function HeaderBanner({
  activeRoute,
  onNavigate,
  darkMode,
  onToggleTheme,
  settings,
  isAdmin,
}: HeaderBannerProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (route: NavRoute) => {
    onNavigate(route);
    setMobileMenuOpen(false);
  };

  return (
    <div className="w-full relative z-30">
      {/* Official Sky-Blue Mosque Header Banner */}
      <header className="relative overflow-hidden bg-gradient-to-r from-[#87cbff] via-[#d8efff] to-[#8ccaff] dark:from-[#062966] dark:via-[#0b4494] dark:to-[#041d4d] border-b border-sky-200/70 dark:border-cyan-500/40">
        {/* Background Mosque Sky Image on Right */}
        <img
          src={HEADER_BLUE_MOSQUE_URL}
          alt="Blue-domed mosque under sky clouds"
          referrerPolicy="no-referrer"
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-right opacity-95 dark:opacity-55"
        />
        {/* Readability Gradient Scrim on Left/Center */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#b8e2ff]/92 via-[#e2f3ff]/80 to-transparent dark:from-[#031b46]/92 dark:via-[#062d6e]/82 dark:to-[#041d4d]/30"
          aria-hidden="true"
        />

        {/* Top-Right Compact Theme Toggle & Mobile Menu Button */}
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3 pb-3.5 lg:py-4">
          <div className="flex items-center justify-between gap-3 sm:gap-4">
            {/* Institutional Identity Lockup */}
            <button
              type="button"
              onClick={() => handleNavClick('home')}
              className="flex items-center gap-2.5 sm:gap-4 text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-xl min-w-0"
            >
              <OfficialCrest src={settings.customCrestUrl} size="lg" />

              <div className="flex flex-col lg:flex-row lg:items-center lg:gap-5 min-w-0">
                {/* English Identity + Ornate Tagline Ribbon */}
                <div className="flex flex-col items-start min-w-0">
                  <div className="font-display font-bold text-[#072a66] dark:text-white leading-snug tracking-tight drop-shadow-[0_1px_0_rgba(255,255,255,0.8)] dark:drop-shadow-[0_2px_8px_rgba(0,12,40,0.8)]">
                    <span className="block text-xl sm:text-3xl lg:text-[2.15rem] truncate">
                      {settings.siteName}
                    </span>
                    <span className="block text-xs sm:text-sm font-semibold text-[#0b3e91] dark:text-sky-200 leading-normal">
                      {settings.institutionEn}
                    </span>
                  </div>
                  <div
                    dir="rtl"
                    className="jmb-gold-ribbon mt-1.5 px-4 sm:px-5 py-0.5 rounded-full inline-flex items-center justify-center"
                  >
                    <span className="font-urdu-tight text-sm sm:text-base font-bold text-[#ffeaa3]">
                      {settings.tagline}
                    </span>
                  </div>
                </div>

                {/* Vertical Divider (Desktop) */}
                <div
                  className="hidden lg:block w-[2px] h-20 bg-gradient-to-b from-transparent via-[#0b3b8c]/70 to-transparent dark:via-cyan-300/60"
                  aria-hidden="true"
                />

                {/* Urdu Identity */}
                <div dir="rtl" className="hidden md:flex flex-col items-center lg:items-start">
                  <span className="font-urdu-tight text-2xl lg:text-[2.3rem] font-bold text-[#072a66] dark:text-[#fff6d6] leading-snug drop-shadow-[0_1px_0_rgba(255,255,255,0.85)] dark:drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]">
                    {settings.institutionUr}
                  </span>
                  <span className="font-urdu-tight text-base lg:text-lg font-bold text-[#0c3f92] dark:text-sky-200 -mt-1">
                    {settings.tagline}
                  </span>
                </div>
              </div>
            </button>

            {/* Right Controls: Theme Toggle + Mobile Hamburger */}
            <div className="flex items-center gap-2 shrink-0 self-start">
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                title={darkMode ? 'Light Mode' : 'Dark Mode'}
                className="h-10 px-3 rounded-lg bg-[#052968]/85 hover:bg-[#073a91] text-[#ffe799] border border-[#e4bd5d]/80 shadow-md flex items-center gap-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                <span className="hidden sm:inline">{darkMode ? 'Light' : 'Dark'}</span>
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label="Toggle navigation menu"
                className="lg:hidden h-10 w-10 rounded-lg bg-[#052968]/90 text-white border border-cyan-300/70 shadow-md flex items-center justify-center shrink-0 cursor-pointer"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Glossy Electric Royal-Blue Navigation Bar (Desktop & Laptop) */}
      <nav aria-label="Primary Navigation" className="jmb-navbar hidden lg:block sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-3 lg:px-4">
          <div className="flex flex-wrap xl:flex-nowrap items-center justify-center gap-1 py-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeRoute === item.id;
              const label = item.id === 'admin' && isAdmin ? 'Admin Panel' : item.label;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[13px] font-semibold leading-snug transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'jmb-nav-active'
                      : 'text-white/95 hover:text-[#ffe799] hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Mobile Compact Bar (under 15% mobile height cap) */}
      <div className="lg:hidden jmb-navbar px-3 py-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {NAV_ITEMS.slice(0, 6).map((item) => {
          const Icon = item.icon;
          const isActive = activeRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                isActive ? 'jmb-nav-active' : 'text-white/95 hover:bg-white/10'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Mobile Full Slide-down Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#04235c] border-b-2 border-[#e4bd5d] shadow-2xl px-4 py-3 grid grid-cols-2 gap-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeRoute === item.id;
            const label = item.id === 'admin' && isAdmin ? 'Admin Panel' : item.label;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold text-left transition-colors cursor-pointer ${
                  isActive
                    ? 'jmb-nav-active'
                    : 'bg-white/5 text-white hover:bg-white/15 border border-sky-400/25'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
