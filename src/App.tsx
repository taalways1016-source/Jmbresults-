import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Search, FileCheck2 } from 'lucide-react';
import { auth, testConnection } from './lib/firebase';
import {
  DEFAULT_SETTINGS,
  checkIsAdmin,
  fetchClasses,
  fetchPortalSettings,
  fetchPublishedGazettes,
  fetchPublishedNotices,
  fetchPublishedPositionHolders,
  fetchPublishedSessions,
  lookupPublishedResult,
} from './lib/firestoreService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoadingScreen } from './components/LoadingScreen';
import { HeaderBanner } from './components/HeaderBanner';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import {
  CheckResultView,
  TraceRecordView,
  RegistrationSearchView,
  RollNumberSearchView,
} from './components/ResultSearchViews';
import { OfficialResultCard } from './components/OfficialResultCard';
import {
  PreviousResultsView,
  VerificationView,
  PositionHoldersView,
  GazetteView,
  ContactHelpView,
} from './components/ArchivePages';
import { AdminPanel } from './components/AdminPanel';
import type {
  ClassDegree,
  ExaminationSession,
  GazetteRecord,
  NavRoute,
  NoticeRecord,
  PortalSettings,
  PositionHolderRecord,
  ResultRecord,
} from './types/portal';

function parseHashRoute(): { route: NavRoute; verifyCode: string } {
  const hash = window.location.hash || '';
  if (hash.startsWith('#verify')) {
    const queryIndex = hash.indexOf('?');
    if (queryIndex !== -1) {
      const params = new URLSearchParams(hash.slice(queryIndex + 1));
      return { route: 'verification', verifyCode: params.get('code') || '' };
    }
    return { route: 'verification', verifyCode: '' };
  }
  return { route: 'home', verifyCode: '' };
}

function JmbPortalApp() {
  const initialHash = parseHashRoute();
  const [route, setRoute] = useState<NavRoute>(initialHash.route);
  const [verifyCode, setVerifyCode] = useState(initialHash.verifyCode);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('jmb-theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [bootLoading, setBootLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [settings, setSettings] = useState<PortalSettings>(DEFAULT_SETTINGS);
  const [sessions, setSessions] = useState<ExaminationSession[]>([]);
  const [classes, setClasses] = useState<ClassDegree[]>([]);
  const [notices, setNotices] = useState<NoticeRecord[]>([]);
  const [positionHolders, setPositionHolders] = useState<PositionHolderRecord[]>([]);
  const [gazettes, setGazettes] = useState<GazetteRecord[]>([]);

  const [activeResult, setActiveResult] = useState<ResultRecord | null>(null);
  const [quickSearching, setQuickSearching] = useState(false);
  const [quickSearchError, setQuickSearchError] = useState('');

  // Sync Tailwind v4 class-based dark mode
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('jmb-theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage failures
    }
  }, [darkMode]);

  // Keep public views indexable and exclude admin/private views from search indexing
  useEffect(() => {
    const robotsMeta = document.querySelector('meta[name="robots"]');
    if (robotsMeta) {
      robotsMeta.setAttribute(
        'content',
        route === 'admin'
          ? 'noindex, nofollow'
          : 'index, follow, max-image-preview:large, max-snippet:-1'
      );
    }
  }, [route]);

  // Listen to browser hash changes for QR code deep links
  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashRoute();
      if (parsed.route === 'verification') {
        setRoute('verification');
        setVerifyCode(parsed.verifyCode);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const loadPublicData = useCallback(async () => {
    try {
      const [setRes, sessRes, clsRes, ntcRes, phRes, gazRes] = await Promise.allSettled([
        fetchPortalSettings(),
        fetchPublishedSessions(),
        fetchClasses(),
        fetchPublishedNotices(),
        fetchPublishedPositionHolders(),
        fetchPublishedGazettes(),
      ]);
      if (setRes.status === 'fulfilled') setSettings(setRes.value);
      if (sessRes.status === 'fulfilled') setSessions(sessRes.value);
      if (clsRes.status === 'fulfilled') setClasses(clsRes.value);
      if (ntcRes.status === 'fulfilled') setNotices(ntcRes.value);
      if (phRes.status === 'fulfilled') setPositionHolders(phRes.value);
      if (gazRes.status === 'fulfilled') setGazettes(gazRes.value);
    } catch (err) {
      console.error('Public data fetch error:', err);
    }
  }, []);

  // Boot connectivity check + Auth state listener + initial public fetch
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const adminOk = await checkIsAdmin(
          nextUser.uid,
          nextUser.email,
          Boolean(nextUser.emailVerified)
        );
        setIsAdmin(adminOk);
      } else {
        setIsAdmin(false);
      }
    });

    loadPublicData().finally(() => setBootLoading(false));
    return unsub;
  }, [loadPublicData]);

  const handleNavigate = (nextRoute: NavRoute) => {
    setRoute(nextRoute);
    setQuickSearchError('');
    if (nextRoute !== 'verification') {
      if (window.location.hash) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleVerifyCode = (code: string) => {
    setVerifyCode(code);
    setRoute('verification');
    window.history.replaceState(null, '', `#verify?code=${encodeURIComponent(code)}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResultFound = (result: ResultRecord, mode: 'preview' | 'download') => {
    setActiveResult(result);
    setRoute(mode === 'download' ? 'download-card' : 'result-preview');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickSearch = async (params: {
    year: number;
    sessionId: string;
    classId: string;
    rollNumber: string;
  }) => {
    setQuickSearching(true);
    setQuickSearchError('');
    try {
      const found = await lookupPublishedResult(params);
      if (!found) {
        setQuickSearchError(
          'No officially published result matched that Session, Class, and Roll Number.'
        );
      } else {
        setActiveResult(found);
        setRoute('result-preview');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch {
      setQuickSearchError('Unable to reach the result database. Please try again.');
    } finally {
      setQuickSearching(false);
    }
  };

  if (bootLoading) {
    return <LoadingScreen />;
  }

  return (
    <div className="min-h-screen flex flex-col jmb-canvas islamic-geo-pattern">
      <HeaderBanner
        activeRoute={route}
        onNavigate={handleNavigate}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((d) => !d)}
        settings={settings}
        isAdmin={isAdmin}
      />

      <main className="flex-1 w-full pb-10">
        {route === 'home' && (
          <HomePage
            sessions={sessions}
            classes={classes}
            notices={notices}
            positionHolders={positionHolders}
            gazettes={gazettes}
            onNavigate={handleNavigate}
            onQuickSearch={handleQuickSearch}
            searching={quickSearching}
            searchError={quickSearchError}
          />
        )}

        {route === 'check-result' && (
          <CheckResultView
            sessions={sessions}
            classes={classes}
            onResultFound={handleResultFound}
            onVerifyCode={handleVerifyCode}
          />
        )}

        {route === 'trace-record' && (
          <TraceRecordView
            sessions={sessions}
            classes={classes}
            onResultFound={handleResultFound}
            onVerifyCode={handleVerifyCode}
          />
        )}

        {route === 'registration-search' && (
          <RegistrationSearchView onResultFound={handleResultFound} />
        )}

        {route === 'roll-search' && (
          <RollNumberSearchView onResultFound={handleResultFound} />
        )}

        {(route === 'result-preview' || route === 'download-card') && (
          <div className="w-full max-w-5xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-6">
            {activeResult ? (
              <>
                <div className="text-center space-y-1 print:hidden">
                  <h1 className="font-display text-xl sm:text-3xl font-bold text-[#072a66] dark:text-[#ffe799]">
                    {route === 'download-card'
                      ? 'Download Official Result Card'
                      : 'Official Result Card Preview'}
                  </h1>
                  <p className="text-xs sm:text-sm text-[#0d356e] dark:text-sky-200 break-words">
                    Preserved original Jamiah Muhammadia Badaria green-and-gold Urdu template · Verification ID:{' '}
                    <span className="font-mono-num font-bold">{activeResult.verificationCode}</span>
                  </p>
                </div>
                <OfficialResultCard
                  result={activeResult}
                  settings={settings}
                  showActions={true}
                  onVerifyClick={handleVerifyCode}
                />
              </>
            ) : (
              <div className="jmb-glass-panel rounded-2xl p-6 sm:p-10 text-center space-y-4 max-w-xl mx-auto">
                <FileCheck2 className="w-12 h-12 text-[#0b4b9e] dark:text-[#ffe073] mx-auto" />
                <h1 className="font-display text-2xl font-bold text-[#072a66] dark:text-white">
                  {route === 'download-card' ? 'Download Result Card' : 'Result Card Preview'}
                </h1>
                <p className="text-sm text-[#0d356e] dark:text-sky-200">
                  Search for a published examination result first to preview or download the official green-and-gold Urdu result card PDF.
                </p>
                <button
                  type="button"
                  onClick={() => handleNavigate('check-result')}
                  className="jmb-btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl text-sm font-bold cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                  Check Result Now
                </button>
              </div>
            )}
          </div>
        )}

        {route === 'previous-results' && (
          <PreviousResultsView
            sessions={sessions}
            classes={classes}
            onSelectResult={(r) => handleResultFound(r, 'preview')}
          />
        )}

        {route === 'verification' && <VerificationView initialCode={verifyCode} />}

        {route === 'position-holders' && <PositionHoldersView holders={positionHolders} />}

        {route === 'gazette' && <GazetteView gazettes={gazettes} />}

        {route === 'contact' && <ContactHelpView settings={settings} />}

        {route === 'admin' && (
          <AdminPanel
            user={user}
            isAdmin={isAdmin}
            settings={settings}
            onPublicDataChanged={loadPublicData}
          />
        )}
      </main>

      <Footer settings={settings} onNavigate={handleNavigate} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <JmbPortalApp />
    </ErrorBoundary>
  );
}
