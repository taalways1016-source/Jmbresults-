import { useState } from 'react';
import {
  Search,
  CalendarDays,
  GraduationCap,
  Hash,
  Star,
  UserPlus,
  FileSpreadsheet,
  Download,
  History,
  ShieldCheck,
  ChevronRight,
  Trophy,
  FileText,
  TrendingUp,
  BookOpen,
  Megaphone,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { QURAN_PEDESTAL_URL, SEARCH_WATERMARK_URL } from '../lib/firebase';
import type {
  ClassDegree,
  ExaminationSession,
  GazetteRecord,
  NavRoute,
  NoticeRecord,
  PositionHolderRecord,
} from '../types/portal';

interface HomePageProps {
  sessions: ExaminationSession[];
  classes: ClassDegree[];
  notices: NoticeRecord[];
  positionHolders: PositionHolderRecord[];
  gazettes: GazetteRecord[];
  onNavigate: (route: NavRoute) => void;
  onQuickSearch: (params: {
    year: number;
    sessionId: string;
    classId: string;
    rollNumber: string;
  }) => Promise<void>;
  searching: boolean;
  searchError: string;
}

export function HomePage({
  sessions,
  classes,
  notices,
  positionHolders,
  gazettes,
  onNavigate,
  onQuickSearch,
  searching,
  searchError,
}: HomePageProps) {
  const [selectedSessionId, setSelectedSessionId] = useState(sessions[0]?.id || '');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [validationMsg, setValidationMsg] = useState('');

  const effectiveSessionId = selectedSessionId || sessions[0]?.id || '';
  const effectiveSession = sessions.find((s) => s.id === effectiveSessionId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationMsg('');
    if (!effectiveSessionId) {
      setValidationMsg('No published examination session is available yet.');
      return;
    }
    if (!selectedClassId) {
      setValidationMsg('Please select a Class / Degree.');
      return;
    }
    if (!rollNumber.trim()) {
      setValidationMsg('Please enter an Examination Roll Number.');
      return;
    }
    await onQuickSearch({
      year: effectiveSession?.year || new Date().getFullYear(),
      sessionId: effectiveSessionId,
      classId: selectedClassId,
      rollNumber: rollNumber.trim(),
    });
  };

  const quickLinks: Array<{
    label: string;
    route: NavRoute;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { label: 'Trace Your Record', route: 'trace-record', icon: Search },
    { label: 'Registration Number', route: 'registration-search', icon: UserPlus },
    { label: 'Roll Number Details', route: 'roll-search', icon: FileSpreadsheet },
    { label: 'Result Card Download', route: 'download-card', icon: Download },
    { label: 'Previous Results', route: 'previous-results', icon: History },
    { label: 'Result Verification', route: 'verification', icon: ShieldCheck },
  ];

  const featureTiles: Array<{
    title: string;
    subtitle: string;
    route: NavRoute;
    icon: React.ComponentType<{ className?: string }>;
    iconColor: string;
  }> = [
    {
      title: 'Top Position Holders',
      subtitle: 'View Position Holders',
      route: 'position-holders',
      icon: Trophy,
      iconColor: 'text-[#ffe073]',
    },
    {
      title: 'Result Gazette',
      subtitle: 'View Gazette',
      route: 'gazette',
      icon: FileText,
      iconColor: 'text-sky-200',
    },
    {
      title: 'Academic Records',
      subtitle: 'Trace Your Record',
      route: 'trace-record',
      icon: TrendingUp,
      iconColor: 'text-[#ffe073]',
    },
    {
      title: 'Contact & Help',
      subtitle: 'Learn More',
      route: 'contact',
      icon: BookOpen,
      iconColor: 'text-[#ffe073]',
    },
  ];

  return (
    <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-5 sm:space-y-6">
      {/* PRIMARY HERO DASHBOARD — Balanced across mobile, tablet, laptop & desktop */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-5 items-stretch">
        {/* LEFT ON XL DESKTOP: Inspirational Quran & Pedestal Navy-Gold Card */}
        <div className="order-3 md:order-2 xl:order-1 xl:col-span-3 min-w-0 jmb-navy-gold-card rounded-2xl p-4 flex flex-col items-center justify-between text-center relative overflow-hidden">
          <div className="relative z-10 pt-1">
            <span className="text-[#ffe073] text-3xl leading-none block" aria-hidden="true">
              “
            </span>
            <p className="font-display text-xl font-bold text-[#fff3c4] leading-snug -mt-1">
              Education for a
              <br />
              Better Tomorrow”
            </p>
          </div>
          <div className="relative w-full mt-3 rounded-xl overflow-hidden border border-[#e4bd5d]/40">
            <img
              src={QURAN_PEDESTAL_URL}
              alt="Open illuminated Quran on wooden rehal stand"
              referrerPolicy="no-referrer"
              className="w-full h-56 sm:h-60 xl:h-64 object-cover object-bottom"
            />
          </div>
        </div>

        {/* CENTER ON XL / FIRST ON MOBILE & TABLET: Main Luminous Glass Result Search Card */}
        <div className="order-1 md:order-1 md:col-span-2 xl:order-2 xl:col-span-6 min-w-0 jmb-glass-panel rounded-2xl p-3.5 sm:p-6 xl:p-7 relative overflow-hidden flex flex-col justify-between">
          {/* Mosque Silhouette Watermark Background */}
          <img
            src={SEARCH_WATERMARK_URL}
            alt="Soft blue mosque silhouette"
            referrerPolicy="no-referrer"
            className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover opacity-35 dark:opacity-20"
          />

          <div className="relative z-10 flex flex-col items-center text-center">
            {/* Ornate Dark-Navy Gold-Trimmed Header Ribbon */}
            <div className="flex items-center justify-center max-w-full">
              <span className="w-3 h-3 sm:w-3.5 sm:h-3.5 rotate-45 bg-[#e4bd5d] -mr-2 z-0 shrink-0" aria-hidden="true" />
              <div className="jmb-gold-ribbon relative z-10 rounded-full px-5 sm:px-10 py-1.5 sm:py-2 max-w-full">
                <h2 className="font-display text-lg sm:text-2xl font-bold text-white tracking-wide whitespace-nowrap">
                  Result Search
                </h2>
              </div>
              <span className="w-3 h-3 sm:w-3.5 sm:h-3.5 rotate-45 bg-[#e4bd5d] -ml-2 z-0 shrink-0" aria-hidden="true" />
            </div>

            <p
              dir="rtl"
              className="font-urdu-tight text-2xl sm:text-3xl font-bold text-[#072a66] dark:text-[#fff6d6] mt-2"
            >
              اپنا رزلٹ معلوم کریں
            </p>
          </div>

          <form onSubmit={handleSubmit} className="relative z-10 mt-5 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {/* Session Selector */}
              <div className="rounded-xl overflow-hidden bg-white dark:bg-[#082b68] border-2 border-sky-200 dark:border-cyan-400/60 shadow-md">
                <label
                  htmlFor="home-session"
                  className="flex items-center gap-1.5 px-3 py-2 bg-gradient-to-b from-[#0d4aa3] to-[#062b69] text-white text-xs font-semibold"
                >
                  <CalendarDays className="w-3.5 h-3.5 text-[#ffe073] shrink-0" />
                  <span className="truncate">Examination Session</span>
                </label>
                <div className="p-2">
                  <select
                    id="home-session"
                    value={effectiveSessionId}
                    onChange={(e) => setSelectedSessionId(e.target.value)}
                    className="w-full h-10 px-2 rounded-lg bg-white dark:bg-[#0a3682] text-[#07224d] dark:text-white text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    {sessions.length === 0 ? (
                      <option value="">No published sessions</option>
                    ) : (
                      sessions.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.year} — {s.sessionName}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              {/* Class / Degree Selector */}
              <div className="rounded-xl overflow-hidden bg-white dark:bg-[#082b68] border-2 border-sky-200 dark:border-cyan-400/60 shadow-md">
                <label
                  htmlFor="home-class"
                  className="flex items-center gap-1.5 px-3 py-2 bg-gradient-to-b from-[#0d4aa3] to-[#062b69] text-white text-xs font-semibold"
                >
                  <GraduationCap className="w-3.5 h-3.5 text-[#ffe073] shrink-0" />
                  <span className="truncate">Class / Degree</span>
                </label>
                <div className="p-2">
                  <select
                    id="home-class"
                    value={selectedClassId}
                    onChange={(e) => setSelectedClassId(e.target.value)}
                    className="w-full h-10 px-2 rounded-lg bg-white dark:bg-[#0a3682] text-[#07224d] dark:text-white text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    <option value="">Select Class</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.nameUr})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Roll Number Input */}
              <div className="rounded-xl overflow-hidden bg-white dark:bg-[#082b68] border-2 border-sky-200 dark:border-cyan-400/60 shadow-md">
                <label
                  htmlFor="home-roll"
                  className="flex items-center gap-1.5 px-3 py-2 bg-gradient-to-b from-[#0d4aa3] to-[#062b69] text-white text-xs font-semibold"
                >
                  <Hash className="w-3.5 h-3.5 text-[#ffe073] shrink-0" />
                  <span className="truncate">Roll Number</span>
                </label>
                <div className="p-2">
                  <input
                    id="home-roll"
                    type="text"
                    value={rollNumber}
                    onChange={(e) => setRollNumber(e.target.value)}
                    placeholder="Enter Roll Number"
                    className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] text-[#07224d] dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-300/70 font-mono-num text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  />
                </div>
              </div>
            </div>

            {(validationMsg || searchError) && (
              <div className="flex items-center justify-center gap-2 rounded-xl bg-red-50 dark:bg-red-950/70 border border-red-300 dark:border-red-500/60 px-4 py-2.5 text-xs sm:text-sm font-medium text-red-800 dark:text-red-100">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{validationMsg || searchError}</span>
              </div>
            )}

            <div className="flex justify-center">
              <button
                type="submit"
                disabled={searching}
                className="jmb-btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 sm:px-14 py-3 sm:py-3.5 rounded-full text-base sm:text-lg font-bold cursor-pointer disabled:opacity-60"
              >
                {searching ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Search className="w-5 h-5" />
                )}
                <span>{searching ? 'Searching...' : 'View Result'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* RIGHT COLUMN: Quick Links Glass Card */}
        <div className="order-2 md:order-3 xl:order-3 xl:col-span-3 min-w-0 jmb-glass-panel rounded-2xl overflow-hidden flex flex-col">
          <div className="bg-gradient-to-b from-[#0d4aa3] to-[#05265e] px-4 py-3 flex items-center gap-2 border-b-2 border-[#e4bd5d]">
            <Star className="w-5 h-5 text-[#ffe073] fill-[#ffe073] shrink-0" />
            <h2 className="text-base font-bold text-[#ffe799]">Quick Links</h2>
          </div>

          <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
            {quickLinks.map((ql) => {
              const Icon = ql.icon;
              return (
                <button
                  key={ql.route + ql.label}
                  type="button"
                  onClick={() => onNavigate(ql.route)}
                  className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-white/95 dark:bg-[#072a66]/90 hover:bg-sky-50 dark:hover:bg-[#0b3a8a] text-[#07285c] dark:text-white border border-sky-200 dark:border-cyan-400/40 shadow-sm transition-all cursor-pointer group"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 text-[#0c4aa6] dark:text-cyan-300 shrink-0" />
                    <span className="text-sm font-semibold truncate">{ql.label}</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#0c4aa6] dark:text-cyan-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4 BOTTOM FEATURE TILES (Matching Reference Screenshot) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {featureTiles.map((tile) => {
          const Icon = tile.icon;
          return (
            <button
              key={tile.title}
              type="button"
              onClick={() => onNavigate(tile.route)}
              className="jmb-navy-gold-card rounded-2xl px-5 py-4 flex items-center justify-between gap-3 text-left text-white hover:brightness-110 transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-white/10 border border-[#e4bd5d]/50 flex items-center justify-center shrink-0">
                  <Icon className={`w-6 h-6 ${tile.iconColor}`} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm sm:text-base font-bold text-white truncate">{tile.title}</p>
                  <p className="text-xs text-sky-200/90 truncate">{tile.subtitle}</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-[#ffe073] group-hover:translate-x-0.5 transition-transform shrink-0" />
            </button>
          );
        })}
      </div>

      {/* PUBLISHED PORTAL SECTIONS (Real Firestore Data Only — Zero Invented Announcements) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
        {/* Latest Result Announcements */}
        <section className="min-w-0 jmb-glass-panel rounded-2xl overflow-hidden">
          <div className="bg-gradient-to-b from-[#0d4aa3] to-[#062a66] px-4 sm:px-5 py-3 border-b-2 border-[#e4bd5d] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-white min-w-0">
              <Megaphone className="w-5 h-5 text-[#ffe073] shrink-0" />
              <h3 className="text-sm sm:text-base font-bold truncate">Latest Result Announcements</h3>
            </div>
            <span dir="rtl" className="font-urdu-tight text-sm sm:text-base text-[#ffe799] shrink-0">
              اہم اعلانات
            </span>
          </div>
          <div className="p-5">
            {notices.length === 0 ? (
              <p className="text-sm text-[#0d356e] dark:text-sky-200/85 py-6 text-center">
                No official notices or result announcements have been published yet.
              </p>
            ) : (
              <div className="divide-y divide-sky-900/15 dark:divide-cyan-300/20">
                {notices.slice(0, 4).map((notice) => (
                  <article key={notice.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-[#072a66] dark:text-white">
                        {notice.title}
                      </h4>
                      <span className="text-xs text-[#0b4b9e] dark:text-cyan-300 font-medium capitalize">
                        {notice.category}
                      </span>
                    </div>
                    {notice.titleUr && (
                      <p dir="rtl" className="font-urdu-tight text-base font-semibold text-[#0b3e91] dark:text-[#ffe799]">
                        {notice.titleUr}
                      </p>
                    )}
                    <p className="text-xs text-[#1c3d70] dark:text-sky-100/85 leading-relaxed">
                      {notice.body}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Examination Sessions & Quick Gazette Snapshot */}
        <section className="min-w-0 jmb-glass-panel rounded-2xl overflow-hidden">
          <div className="bg-gradient-to-b from-[#0d4aa3] to-[#062a66] px-4 sm:px-5 py-3 border-b-2 border-[#e4bd5d] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-white min-w-0">
              <CalendarDays className="w-5 h-5 text-[#ffe073] shrink-0" />
              <h3 className="text-sm sm:text-base font-bold truncate">Examination Sessions & Gazette</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('gazette')}
              className="text-xs font-semibold text-[#ffe799] hover:underline cursor-pointer shrink-0"
            >
              View Gazette
            </button>
          </div>
          <div className="p-5 space-y-4">
            {sessions.length === 0 ? (
              <p className="text-sm text-[#0d356e] dark:text-sky-200/85 py-6 text-center">
                No examination sessions have been published yet. Authorized administrators can add sessions from Admin Login.
              </p>
            ) : (
              <div className="divide-y divide-sky-900/15 dark:divide-cyan-300/20">
                {sessions.slice(0, 4).map((sess) => (
                  <div key={sess.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#072a66] dark:text-white">
                        {sess.sessionName}
                      </p>
                      <p dir="rtl" className="font-urdu-tight text-sm text-[#0b3e91] dark:text-sky-200">
                        {sess.sessionNameUr}
                      </p>
                    </div>
                    <span className="font-mono-num text-sm font-bold text-[#0b4b9e] dark:text-[#ffe799]">
                      {sess.year}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {gazettes.length > 0 && (
              <div className="pt-2 border-t border-sky-900/15 dark:border-cyan-300/20">
                <p className="text-xs font-bold text-[#072a66] dark:text-cyan-200 mb-2">
                  Published Gazettes ({gazettes.length})
                </p>
                <div className="space-y-1.5">
                  {gazettes.slice(0, 2).map((g) => (
                    <div
                      key={g.id}
                      className="flex items-center justify-between gap-2 text-xs text-[#0d356e] dark:text-sky-100"
                    >
                      <span className="truncate font-semibold">{g.title}</span>
                      <span className="font-mono-num shrink-0">
                        {g.year} · {g.totalCandidates} candidates
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Position Holders Strip (Shown Cleanly — Only Real Published Holders) */}
      <section className="min-w-0 jmb-glass-panel rounded-2xl overflow-hidden">
        <div className="bg-gradient-to-b from-[#0d4aa3] to-[#062a66] px-4 sm:px-5 py-3 border-b-2 border-[#e4bd5d] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-white min-w-0">
            <Trophy className="w-5 h-5 text-[#ffe073] shrink-0" />
            <h3 className="text-sm sm:text-base font-bold truncate">Top Position Holders</h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('position-holders')}
            className="text-xs font-semibold text-[#ffe799] hover:underline cursor-pointer shrink-0"
          >
            View All
          </button>
        </div>
        <div className="p-5">
          {positionHolders.length === 0 ? (
            <p className="text-sm text-[#0d356e] dark:text-sky-200/85 py-4 text-center">
              Top position holders will appear here once finalized and officially published by Jamiah Muhammadia Badaria.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {positionHolders.slice(0, 3).map((ph) => (
                <div
                  key={ph.id}
                  className="jmb-navy-gold-card rounded-xl p-4 text-white flex flex-col items-center text-center gap-1"
                >
                  <span className="font-mono-num text-xs font-bold text-[#ffe073]">
                    Position #{ph.position} · {ph.year}
                  </span>
                  <p dir="rtl" className="font-urdu-tight text-xl font-bold text-white">
                    {ph.studentNameUr || ph.studentName}
                  </p>
                  <p className="text-xs text-sky-200">
                    {ph.className} · Roll {ph.rollNumber}
                  </p>
                  <p className="font-mono-num text-base font-bold text-[#ffe799] pt-1">
                    {ph.obtainedMarks}/{ph.totalMarks} ({ph.percentage.toFixed(2)}%)
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
