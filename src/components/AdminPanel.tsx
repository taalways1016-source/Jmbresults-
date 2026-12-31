import { useCallback, useEffect, useState } from 'react';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  LayoutDashboard,
  CalendarDays,
  BookOpen,
  Users,
  FileSpreadsheet,
  Calculator,
  CheckCircle2,
  Trophy,
  Megaphone,
  Download,
  Settings,
  Shield,
  LogOut,
  Loader2,
  Eye,
  Lock,
  Trash2,
} from 'lucide-react';
import { auth, googleProvider, BOOTSTRAP_ADMIN_EMAIL } from '../lib/firebase';
import {
  adminFetchAllCollection,
  adminFetchAuditLogs,
  saveCalculatedMarksResult,
  togglePublishResult,
  saveNotice,
  saveGazette,
  savePositionHolder,
  savePortalSettings,
  saveAdminUser,
  deleteDocumentByPath,
  fetchPortalSettings,
} from '../lib/firestoreService';
import { calculateResult } from '../lib/calculations';
import { OfficialCrest } from './OfficialCrest';
import { OfficialResultCard } from './OfficialResultCard';
import {
  SessionsTab,
  ClassesSubjectsTab,
  StudentsRegistrationsTab,
  EntriesRollTab,
} from './AdminAcademicsTabs';
import type {
  AdminUserRecord,
  AuditLogRecord,
  ClassDegree,
  ExaminationEntry,
  ExaminationSession,
  GazetteRecord,
  NoticeRecord,
  PortalSettings,
  PositionHolderRecord,
  RegistrationRecord,
  ResultRecord,
  Student,
  Subject,
} from '../types/portal';

type AdminTab =
  | 'dashboard'
  | 'sessions'
  | 'classes'
  | 'students'
  | 'entries'
  | 'marks'
  | 'results'
  | 'gazettes'
  | 'notices'
  | 'logs'
  | 'settings'
  | 'admins';

interface AdminPanelProps {
  user: User | null;
  isAdmin: boolean;
  settings: PortalSettings;
  onPublicDataChanged: () => Promise<void>;
}

export function AdminPanel({
  user,
  isAdmin,
  settings,
  onPublicDataChanged,
}: AdminPanelProps) {
  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ msg: string; isErr?: boolean } | null>(null);

  const [sessions, setSessions] = useState<ExaminationSession[]>([]);
  const [classes, setClasses] = useState<ClassDegree[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [entries, setEntries] = useState<ExaminationEntry[]>([]);
  const [results, setResults] = useState<ResultRecord[]>([]);
  const [gazettes, setGazettes] = useState<GazetteRecord[]>([]);
  const [holders, setHolders] = useState<PositionHolderRecord[]>([]);
  const [notices, setNotices] = useState<NoticeRecord[]>([]);
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [admins, setAdmins] = useState<AdminUserRecord[]>([]);
  const [localSettings, setLocalSettings] = useState<PortalSettings>(settings);
  const [previewResult, setPreviewResult] = useState<ResultRecord | null>(null);

  // Marks entry state
  const [selectedEntryId, setSelectedEntryId] = useState('');
  const [marksMap, setMarksMap] = useState<Record<string, number>>({});
  const [publishNow, setPublishNow] = useState(false);

  // Notices / Gazette / Position holder / Admins local forms
  const [noticeForm, setNoticeForm] = useState({
    title: '',
    titleUr: '',
    body: '',
    bodyUr: '',
    category: 'announcement' as NoticeRecord['category'],
    isPublished: true,
  });
  const [gazetteForm, setGazetteForm] = useState({
    title: '',
    titleUr: '',
    sessionId: '',
    year: new Date().getFullYear(),
    fileUrl: '',
    totalCandidates: 0,
    isPublished: true,
  });
  const [posForm, setPosForm] = useState({
    resultId: '',
    position: 1,
    isPublished: true,
  });
  const [adminForm, setAdminForm] = useState({
    uid: '',
    email: '',
    displayName: '',
    role: 'admin' as AdminUserRecord['role'],
  });

  const notify = useCallback((msg: string, isErr = false) => {
    setToast({ msg, isErr });
    setTimeout(() => setToast(null), 4500);
  }, []);

  const refreshAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [
        sess,
        cls,
        sub,
        stu,
        reg,
        ent,
        res,
        gaz,
        ph,
        ntc,
        aud,
        adm,
        setDoc,
      ] = await Promise.all([
        adminFetchAllCollection<ExaminationSession>('examination_sessions'),
        adminFetchAllCollection<ClassDegree>('classes'),
        adminFetchAllCollection<Subject>('subjects'),
        adminFetchAllCollection<Student>('students'),
        adminFetchAllCollection<RegistrationRecord>('registrations'),
        adminFetchAllCollection<ExaminationEntry>('examination_entries'),
        adminFetchAllCollection<ResultRecord>('results'),
        adminFetchAllCollection<GazetteRecord>('gazettes'),
        adminFetchAllCollection<PositionHolderRecord>('position_holders'),
        adminFetchAllCollection<NoticeRecord>('notices'),
        adminFetchAuditLogs(),
        adminFetchAllCollection<AdminUserRecord>('admins'),
        fetchPortalSettings(),
      ]);
      setSessions(sess.sort((a, b) => b.year - a.year));
      setClasses(cls.sort((a, b) => a.order - b.order));
      setSubjects(sub.sort((a, b) => a.order - b.order));
      setStudents(stu);
      setRegistrations(reg);
      setEntries(ent);
      setResults(res.sort((a, b) => b.year - a.year || a.rollNumber.localeCompare(b.rollNumber)));
      setGazettes(gaz);
      setHolders(ph.sort((a, b) => b.year - a.year || a.position - b.position));
      setNotices(ntc);
      setLogs(aud);
      setAdmins(adm);
      setLocalSettings(setDoc);
      await onPublicDataChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error loading admin data.', true);
    } finally {
      setLoading(false);
    }
  }, [isAdmin, notify, onPublicDataChanged]);

  useEffect(() => {
    if (isAdmin) {
      void refreshAll();
    }
  }, [isAdmin, refreshAll]);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in cancelled or failed.');
    } finally {
      setSigningIn(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-14">
        <div className="jmb-navy-gold-card rounded-3xl p-5 sm:p-8 text-white text-center space-y-5">
          <OfficialCrest src={settings.customCrestUrl} size="xl" />
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold text-[#ffe799]">
              JMB Results Admin Panel
            </h1>
            <p className="text-xs text-sky-200">
              Restricted portal for authorized Examination Office administrators of Jamiah Muhammadia Badaria.
            </p>
            <p dir="rtl" className="jmb-tagline-single font-urdu-tight text-xl text-white pt-1">
              {settings.tagline}
            </p>
          </div>
          {authError && (
            <div className="rounded-lg bg-red-950/70 border border-red-400/60 p-3 text-xs text-red-100">
              {authError}
            </div>
          )}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={signingIn}
            className="jmb-btn-gold w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            {signingIn ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
            <span>Sign In with Authorized Google Account</span>
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-14">
        <div className="jmb-navy-gold-card rounded-3xl p-5 sm:p-8 text-white text-center space-y-4">
          <Shield className="w-12 h-12 text-amber-300 mx-auto" />
          <h1 className="font-display text-2xl font-bold text-[#ffe799]">Access Restricted</h1>
          <p className="text-sm text-sky-100">
            Your signed-in account (<strong className="font-mono-num">{user.email}</strong>) is not currently authorized as a JMB Results administrator.
          </p>
          <p className="text-xs text-sky-200/80">
            Ask the super administrator ({BOOTSTRAP_ADMIN_EMAIL}) to authorize your UID:{' '}
            <code className="bg-white/10 px-1.5 py-0.5 rounded font-mono-num">{user.uid}</code>
          </p>
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="jmb-btn-primary px-6 py-2.5 rounded-xl text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  const activeEntry = entries.find((e) => e.id === (selectedEntryId || entries[0]?.id));
  const activeStudent = activeEntry ? students.find((s) => s.id === activeEntry.studentId) : undefined;
  const activeSession = activeEntry ? sessions.find((s) => s.id === activeEntry.sessionId) : undefined;
  const activeClass = activeEntry ? classes.find((c) => c.id === activeEntry.classId) : undefined;
  const activeClassSubjects = activeEntry
    ? subjects.filter((s) => s.classId === activeEntry.classId)
    : [];

  const liveCalc =
    activeSession && activeClassSubjects.length > 0
      ? calculateResult(
          activeClassSubjects.map((sub) => ({
            subjectId: sub.id,
            name: sub.name,
            nameUr: sub.nameUr,
            maxMarks: sub.maxMarks,
            passingMarks: sub.passingMarks,
            obtainedMarks: marksMap[sub.id] ?? 0,
            isOptional: sub.isOptional,
          })),
          activeSession.gradeRules,
          activeSession.passingPercentage
        )
      : null;

  const handleSaveMarks = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEntry || !activeStudent || !activeSession || !activeClass) {
      notify('Select an examination entry with valid student, session, and class.', true);
      return;
    }
    if (activeClassSubjects.length === 0) {
      notify('Add subjects for this class before entering marks.', true);
      return;
    }
    try {
      const saved = await saveCalculatedMarksResult({
        entry: activeEntry,
        student: activeStudent,
        session: activeSession,
        classInfo: activeClass,
        rawSubjects: activeClassSubjects.map((sub) => ({
          subjectId: sub.id,
          name: sub.name,
          nameUr: sub.nameUr,
          maxMarks: sub.maxMarks,
          passingMarks: sub.passingMarks,
          obtainedMarks: Number(marksMap[sub.id] ?? 0),
          isOptional: sub.isOptional,
        })),
        publishNow,
      });
      notify(
        `Saved result for Roll ${saved.rollNumber}: ${saved.totalObtainedMarks}/${saved.totalMaxMarks} (${saved.overallPercentage}%) — ${publishNow ? 'PUBLISHED' : 'DRAFT'}`
      );
      await refreshAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save marks.', true);
    }
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      portal: 'JMB Results',
      settings: localSettings,
      sessions,
      classes,
      subjects,
      students,
      registrations,
      entries,
      results,
      gazettes,
      positionHolders: holders,
      notices,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jmb-results-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Backup JSON exported successfully.');
  };

  const NAV_TABS: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'sessions', label: 'Sessions & Rules', icon: CalendarDays },
    { id: 'classes', label: 'Classes & Subjects', icon: BookOpen },
    { id: 'students', label: 'Students & Reg No.', icon: Users },
    { id: 'entries', label: 'Roll Numbers', icon: FileSpreadsheet },
    { id: 'marks', label: 'Marks Entry', icon: Calculator },
    { id: 'results', label: 'Results & Publish', icon: CheckCircle2 },
    { id: 'gazettes', label: 'Gazette & Positions', icon: Trophy },
    { id: 'notices', label: 'Notices', icon: Megaphone },
    { id: 'logs', label: 'Backup & Audit Logs', icon: Download },
    { id: 'settings', label: 'Website Settings', icon: Settings },
    { id: 'admins', label: 'Admin Roles', icon: Shield },
  ];

  return (
    <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
      <div className="jmb-glass-panel rounded-2xl overflow-hidden">
        {/* Admin Header */}
        <div className="bg-gradient-to-r from-[#04235c] via-[#0b459e] to-[#04235c] px-4 sm:px-5 py-4 border-b-2 border-[#e4bd5d] flex flex-wrap items-center justify-between gap-3 text-white">
          <div className="flex items-center gap-3 min-w-0">
            <OfficialCrest src={localSettings.customCrestUrl} size="sm" showRibbonText={false} />
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-xl font-bold text-[#ffe799] truncate">
                JMB Results — Administration Panel
              </h1>
              <p className="text-xs text-sky-200 break-all sm:break-normal">
                Signed in as {user.email} ·{' '}
                <span dir="rtl" className="jmb-tagline-single font-urdu-tight text-sm text-[#ffe799]">
                  {localSettings.tagline}
                </span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {loading && <Loader2 className="w-4 h-4 animate-spin text-cyan-300" />}
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 border border-cyan-300/40 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {toast && (
          <div
            className={`px-5 py-2.5 text-xs font-semibold text-center ${
              toast.isErr
                ? 'bg-red-600 text-white'
                : 'bg-emerald-700 text-white'
            }`}
          >
            {toast.msg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[600px]">
          {/* Sidebar */}
          <aside className="lg:col-span-3 xl:col-span-2 min-w-0 bg-[#052359] text-white p-2.5 sm:p-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1 border-b lg:border-b-0 lg:border-r border-[#e4bd5d]/40">
            {NAV_TABS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setPreviewResult(null);
                  }}
                  className={`w-full flex items-center gap-2 px-2.5 sm:px-3 py-2 sm:py-2.5 rounded-lg text-xs font-semibold text-left transition-colors cursor-pointer min-w-0 ${
                    active
                      ? 'jmb-nav-active'
                      : 'text-sky-100 hover:bg-white/10 hover:text-[#ffe799]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </aside>

          {/* Main Admin Workspace */}
          <div className="lg:col-span-9 xl:col-span-10 min-w-0 p-3.5 sm:p-5 text-[#07224d] dark:text-sky-50 overflow-x-hidden">
            {tab === 'dashboard' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                  {[
                    { label: 'Students Registered', val: students.length },
                    { label: 'Exam Sessions', val: sessions.length },
                    { label: 'Classes & Degrees', val: classes.length },
                    { label: 'Subjects Configured', val: subjects.length },
                    { label: 'Roll Number Entries', val: entries.length },
                    { label: 'Total Results', val: results.length },
                    { label: 'Published Results', val: results.filter((r) => r.isPublished).length },
                    { label: 'Published Notices', val: notices.filter((n) => n.isPublished).length },
                  ].map((k) => (
                    <div key={k.label} className="jmb-navy-gold-card rounded-xl p-4 text-white">
                      <p className="text-xs text-sky-200">{k.label}</p>
                      <p className="font-mono-num text-3xl font-bold text-[#ffe799] mt-1">{k.val}</p>
                    </div>
                  ))}
                </div>
                <div className="rounded-xl bg-white/85 dark:bg-[#072863]/75 border border-sky-200 dark:border-cyan-400/35 p-5 space-y-2 text-sm">
                  <h2 className="font-bold text-[#072a66] dark:text-[#ffe799]">
                    Official Result Publishing Workflow
                  </h2>
                  <p className="text-xs leading-relaxed opacity-90">
                    1. Create an Examination Session & Grading Policy → 2. Add Classes & Subjects → 3. Register Students (auto-generates unique permanent registration numbers) → 4. Assign Roll Numbers → 5. Enter Marks (automatic calculations) → 6. Review Green-and-Gold Official Result Card preview → 7. Publish so results appear publicly with QR verification.
                  </p>
                </div>
              </div>
            )}

            {tab === 'sessions' && (
              <SessionsTab sessions={sessions} onRefresh={refreshAll} notify={notify} />
            )}

            {tab === 'classes' && (
              <ClassesSubjectsTab classes={classes} subjects={subjects} onRefresh={refreshAll} notify={notify} />
            )}

            {tab === 'students' && (
              <StudentsRegistrationsTab
                students={students}
                registrations={registrations}
                classes={classes}
                settings={localSettings}
                onRefresh={refreshAll}
                notify={notify}
              />
            )}

            {tab === 'entries' && (
              <EntriesRollTab
                students={students}
                sessions={sessions}
                classes={classes}
                entries={entries}
                settings={localSettings}
                onRefresh={refreshAll}
                notify={notify}
              />
            )}

            {tab === 'marks' && (
              <form onSubmit={handleSaveMarks} className="space-y-5">
                <div className="rounded-xl bg-white/90 dark:bg-[#072863]/80 border border-sky-200 dark:border-cyan-400/35 p-5 space-y-4">
                  <h3 className="text-base font-bold text-[#072a66] dark:text-[#ffe799]">
                    Marks Entry & Automatic Calculation
                  </h3>
                  <select
                    value={selectedEntryId || entries[0]?.id || ''}
                    onChange={(e) => {
                      setSelectedEntryId(e.target.value);
                      setMarksMap({});
                    }}
                    className="w-full h-11 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs font-semibold"
                  >
                    <option value="">Select Roll Number Entry</option>
                    {entries.map((e) => {
                      const s = students.find((st) => st.id === e.studentId);
                      const c = classes.find((cl) => cl.id === e.classId);
                      return (
                        <option key={e.id} value={e.id}>
                          Roll {e.rollNumber} — {s?.studentName || e.registrationNumber} ({c?.name || e.classId}, {e.year})
                        </option>
                      );
                    })}
                  </select>

                  {activeEntry && activeClassSubjects.length > 0 && (
                    <div className="space-y-2.5">
                      {activeClassSubjects.map((sub) => (
                        <div
                          key={sub.id}
                          className="grid grid-cols-1 sm:grid-cols-12 items-start sm:items-center gap-2 sm:gap-3 p-2.5 rounded-lg bg-sky-50/70 dark:bg-[#0a3682]/60 border border-sky-200/70 dark:border-cyan-400/25 text-xs"
                        >
                          <div className="sm:col-span-6 min-w-0">
                            <p className="font-bold">{sub.name}</p>
                            <p dir="rtl" className="font-urdu-tight opacity-85">{sub.nameUr}</p>
                          </div>
                          <div className="sm:col-span-3 font-mono-num sm:text-right">
                            Max: {sub.maxMarks} · Pass: {sub.passingMarks}
                          </div>
                          <div className="sm:col-span-3 w-full">
                            <input
                              type="number"
                              min={0}
                              max={sub.maxMarks}
                              value={marksMap[sub.id] ?? 0}
                              onChange={(e) =>
                                setMarksMap((prev) => ({
                                  ...prev,
                                  [sub.id]: Number(e.target.value),
                                }))
                              }
                              className="w-full h-9 px-2.5 rounded-lg bg-white dark:bg-[#062457] border border-sky-300 font-mono-num font-bold text-right"
                            />
                          </div>
                        </div>
                      ))}

                      {liveCalc && (
                        <div className="jmb-navy-gold-card rounded-xl p-4 text-white flex flex-wrap items-center justify-between gap-3 text-sm">
                          <div>
                            <span className="text-xs text-sky-200 block">Live Calculated Total</span>
                            <span className="font-mono-num text-xl font-bold text-[#ffe799]">
                              {liveCalc.totalObtainedMarks} / {liveCalc.totalMaxMarks} ({liveCalc.overallPercentage.toFixed(2)}%)
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-xs text-sky-200 block">Grade & Status</span>
                            <span className="font-bold">
                              {liveCalc.status} · {liveCalc.grade} ({liveCalc.gradeUr})
                            </span>
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={publishNow}
                            onChange={(e) => setPublishNow(e.target.checked)}
                            className="w-4 h-4 accent-emerald-600"
                          />
                          <span>Approve & Publish Result Immediately</span>
                        </label>
                        <button type="submit" className="jmb-btn-gold px-6 py-2.5 rounded-lg text-xs font-bold cursor-pointer">
                          Save Calculated Result
                        </button>
                      </div>
                    </div>
                  )}

                  {activeEntry && activeClassSubjects.length === 0 && (
                    <p className="text-xs text-amber-800 dark:text-amber-200">
                      No subjects found for this class yet. Add subjects under Classes & Subjects first.
                    </p>
                  )}
                </div>
              </form>
            )}

            {tab === 'results' && (
              <div className="space-y-6">
                {previewResult ? (
                  <div className="space-y-4">
                    <button
                      type="button"
                      onClick={() => setPreviewResult(null)}
                      className="px-4 py-2 rounded-lg bg-[#062d6e] text-white text-xs font-semibold cursor-pointer"
                    >
                      ← Back to Results List
                    </button>
                    <OfficialResultCard result={previewResult} settings={localSettings} />
                  </div>
                ) : (
                  <div className="w-full max-w-full overflow-x-auto rounded-xl border border-sky-200 dark:border-cyan-400/30">
                    <table className="w-full text-xs">
                      <thead className="bg-[#062d6e] text-[#ffe799] text-left">
                        <tr>
                          <th className="p-3">Roll</th>
                          <th className="p-3">Student</th>
                          <th className="p-3">Class</th>
                          <th className="p-3 text-right">Total</th>
                          <th className="p-3 text-right">%</th>
                          <th className="p-3">Status</th>
                          <th className="p-3">Published</th>
                          <th className="p-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-sky-200/70 dark:divide-cyan-400/20 bg-white/85 dark:bg-[#072458]/80">
                        {results.map((r) => (
                          <tr key={r.id}>
                            <td className="p-3 font-mono-num font-bold">{r.rollNumber}</td>
                            <td className="p-3 font-semibold">{r.studentName}</td>
                            <td className="p-3">{r.className}</td>
                            <td className="p-3 text-right font-mono-num">
                              {r.totalObtainedMarks}/{r.totalMaxMarks}
                            </td>
                            <td className="p-3 text-right font-mono-num">{r.overallPercentage.toFixed(2)}%</td>
                            <td className="p-3 font-semibold">{r.status}</td>
                            <td className="p-3 font-semibold">
                              {r.isPublished ? 'Published' : 'Draft (Private)'}
                            </td>
                            <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setPreviewResult(r)}
                                className="px-2.5 py-1 rounded bg-[#0b4ca6] text-white font-semibold cursor-pointer inline-flex items-center gap-1"
                              >
                                <Eye className="w-3 h-3" /> Preview
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await togglePublishResult(r, !r.isPublished);
                                  notify(`Result ${!r.isPublished ? 'published' : 'unpublished'}.`);
                                  await refreshAll();
                                }}
                                className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                                  r.isPublished
                                    ? 'bg-amber-600 text-white'
                                    : 'bg-emerald-700 text-white'
                                }`}
                              >
                                {r.isPublished ? 'Unpublish' : 'Publish'}
                              </button>
                            </td>
                          </tr>
                        ))}
                        {results.length === 0 && (
                          <tr>
                            <td colSpan={8} className="p-6 text-center opacity-70">
                              No results calculated yet. Use Marks Entry first.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {tab === 'gazettes' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const sess = sessions.find((s) => s.id === (gazetteForm.sessionId || sessions[0]?.id));
                    if (!gazetteForm.title.trim() || !sess) {
                      notify('Enter Gazette title and select a session.', true);
                      return;
                    }
                    await saveGazette({
                      ...gazetteForm,
                      sessionId: sess.id,
                      sessionName: sess.sessionName,
                      year: sess.year,
                    });
                    notify('Gazette saved.');
                    setGazetteForm({ ...gazetteForm, title: '', titleUr: '', fileUrl: '' });
                    await refreshAll();
                  }}
                  className="rounded-xl bg-white/90 dark:bg-[#072863]/80 border border-sky-200 p-5 space-y-3"
                >
                  <h3 className="font-bold text-sm text-[#072a66] dark:text-[#ffe799]">
                    Publish Result Gazette
                  </h3>
                  <input
                    placeholder="Gazette Title (EN)"
                    value={gazetteForm.title}
                    onChange={(e) => setGazetteForm({ ...gazetteForm, title: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs"
                  />
                  <input
                    dir="rtl"
                    placeholder="گزٹ کا عنوان"
                    value={gazetteForm.titleUr}
                    onChange={(e) => setGazetteForm({ ...gazetteForm, titleUr: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs font-urdu-tight"
                  />
                  <select
                    value={gazetteForm.sessionId || sessions[0]?.id || ''}
                    onChange={(e) => setGazetteForm({ ...gazetteForm, sessionId: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs"
                  >
                    {sessions.map((s) => (
                      <option key={s.id} value={s.id}>{s.year} — {s.sessionName}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    placeholder="Total Candidates"
                    value={gazetteForm.totalCandidates}
                    onChange={(e) => setGazetteForm({ ...gazetteForm, totalCandidates: Number(e.target.value) })}
                    className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs font-mono-num"
                  />
                  <input
                    placeholder="Downloadable PDF URL (optional)"
                    value={gazetteForm.fileUrl}
                    onChange={(e) => setGazetteForm({ ...gazetteForm, fileUrl: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs"
                  />
                  <button type="submit" className="jmb-btn-primary px-5 py-2 rounded-lg text-xs font-bold cursor-pointer">
                    Save Gazette
                  </button>
                </form>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = results.find((r) => r.id === posForm.resultId && r.isPublished);
                    if (!res) {
                      notify('Only finalized & published results can be added as position holders.', true);
                      return;
                    }
                    await savePositionHolder({
                      resultId: res.id,
                      studentName: res.studentName,
                      studentNameUr: res.studentNameUr,
                      fatherNameUr: res.fatherNameUr,
                      classId: res.classId,
                      className: res.className,
                      classNameUr: res.classNameUr,
                      sessionName: res.sessionName,
                      year: res.year,
                      position: posForm.position,
                      rollNumber: res.rollNumber,
                      totalMarks: res.totalMaxMarks,
                      obtainedMarks: res.totalObtainedMarks,
                      percentage: res.overallPercentage,
                      gradeUr: res.gradeUr,
                      isPublished: posForm.isPublished,
                    });
                    notify(`Published Position #${posForm.position} for ${res.studentName}.`);
                    await refreshAll();
                  }}
                  className="rounded-xl bg-white/90 dark:bg-[#072863]/80 border border-sky-200 p-5 space-y-3"
                >
                  <h3 className="font-bold text-sm text-[#072a66] dark:text-[#ffe799]">
                    Add Position Holder (Published Results Only)
                  </h3>
                  <select
                    value={posForm.resultId}
                    onChange={(e) => setPosForm({ ...posForm, resultId: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs"
                  >
                    <option value="">Select Published Result</option>
                    {results.filter((r) => r.isPublished).map((r) => (
                      <option key={r.id} value={r.id}>
                        Roll {r.rollNumber} — {r.studentName} ({r.overallPercentage.toFixed(2)}%)
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={posForm.position}
                    onChange={(e) => setPosForm({ ...posForm, position: Number(e.target.value) })}
                    className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs font-mono-num"
                    placeholder="Position Rank (1, 2, 3...)"
                  />
                  <button type="submit" className="jmb-btn-gold px-5 py-2 rounded-lg text-xs font-bold cursor-pointer">
                    Publish Position Holder
                  </button>
                  <div className="pt-2 space-y-1 text-xs">
                    {holders.map((h) => (
                      <div key={h.id} className="flex items-center justify-between gap-2 py-1 border-b border-sky-200/40">
                        <span>#{h.position} · {h.studentName} ({h.percentage.toFixed(2)}%)</span>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteDocumentByPath('position_holders', h.id);
                            notify('Position holder removed.');
                            await refreshAll();
                          }}
                          className="text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </form>
              </div>
            )}

            {tab === 'notices' && (
              <div className="space-y-5">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!noticeForm.title.trim() || !noticeForm.body.trim()) {
                      notify('Notice title and body are required.', true);
                      return;
                    }
                    await saveNotice({
                      ...noticeForm,
                      titleUr: noticeForm.titleUr.trim() || noticeForm.title,
                      bodyUr: noticeForm.bodyUr.trim() || noticeForm.body,
                    });
                    notify('Notice saved.');
                    setNoticeForm({ title: '', titleUr: '', body: '', bodyUr: '', category: 'announcement', isPublished: true });
                    await refreshAll();
                  }}
                  className="rounded-xl bg-white/90 dark:bg-[#072863]/80 border border-sky-200 p-5 space-y-3"
                >
                  <h3 className="font-bold text-sm text-[#072a66] dark:text-[#ffe799]">
                    Publish Official Notice / Result Announcement
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      placeholder="Title (English)"
                      value={noticeForm.title}
                      onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
                      className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs"
                    />
                    <input
                      dir="rtl"
                      placeholder="عنوان (اردو)"
                      value={noticeForm.titleUr}
                      onChange={(e) => setNoticeForm({ ...noticeForm, titleUr: e.target.value })}
                      className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs font-urdu-tight"
                    />
                    <textarea
                      rows={3}
                      placeholder="Announcement body (English)"
                      value={noticeForm.body}
                      onChange={(e) => setNoticeForm({ ...noticeForm, body: e.target.value })}
                      className="p-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs"
                    />
                    <textarea
                      rows={3}
                      dir="rtl"
                      placeholder="اعلان کی تفصیل (اردو)"
                      value={noticeForm.bodyUr}
                      onChange={(e) => setNoticeForm({ ...noticeForm, bodyUr: e.target.value })}
                      className="p-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs font-urdu-tight"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <select
                      value={noticeForm.category}
                      onChange={(e) =>
                        setNoticeForm({ ...noticeForm, category: e.target.value as NoticeRecord['category'] })
                      }
                      className="h-9 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs"
                    >
                      <option value="announcement">Announcement</option>
                      <option value="result">Result Release</option>
                      <option value="schedule">Exam Schedule</option>
                      <option value="notice">Important Notice</option>
                    </select>
                    <button type="submit" className="jmb-btn-primary px-5 py-2 rounded-lg text-xs font-bold cursor-pointer">
                      Publish Notice
                    </button>
                  </div>
                </form>

                <div className="space-y-2">
                  {notices.map((n) => (
                    <div key={n.id} className="rounded-lg bg-white/85 dark:bg-[#072458]/80 border border-sky-200 p-3 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <p className="font-bold">{n.title}</p>
                        <p className="opacity-80">{n.body}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteDocumentByPath('notices', n.id);
                          notify('Notice deleted.');
                          await refreshAll();
                        }}
                        className="text-red-600 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'logs' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-bold text-base text-[#072a66] dark:text-[#ffe799]">
                    Database Backup & Immutable Audit Logs
                  </h3>
                  <button
                    type="button"
                    onClick={handleExportBackup}
                    className="jmb-btn-gold px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" /> Export Full JSON Backup
                  </button>
                </div>
                <div className="w-full max-w-full overflow-x-auto rounded-xl border border-sky-200 dark:border-cyan-400/30">
                  <table className="w-full text-xs">
                    <thead className="bg-[#062d6e] text-[#ffe799] text-left">
                      <tr>
                        <th className="p-2.5">Actor</th>
                        <th className="p-2.5">Action</th>
                        <th className="p-2.5">Entity</th>
                        <th className="p-2.5">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sky-200/70 dark:divide-cyan-400/20 bg-white/85 dark:bg-[#072458]/80">
                      {logs.map((l) => (
                        <tr key={l.id}>
                          <td className="p-2.5 font-mono-num">{l.actorEmail}</td>
                          <td className="p-2.5 font-bold">{l.action}</td>
                          <td className="p-2.5 font-mono-num">{l.entity}</td>
                          <td className="p-2.5">{l.details}</td>
                        </tr>
                      ))}
                      {logs.length === 0 && (
                        <tr>
                          <td colSpan={4} className="p-6 text-center opacity-70">
                            No administrative actions logged yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'settings' && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await savePortalSettings(localSettings);
                  notify('Website settings saved.');
                  await refreshAll();
                }}
                className="rounded-xl bg-white/90 dark:bg-[#072863]/80 border border-sky-200 p-5 space-y-4"
              >
                <h3 className="font-bold text-base text-[#072a66] dark:text-[#ffe799]">
                  Website & Numbering Settings
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  <label className="space-y-1 font-semibold">
                    <span>Website Name (Official)</span>
                    <input value={localSettings.siteName} onChange={(e) => setLocalSettings({ ...localSettings, siteName: e.target.value })} className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300" />
                  </label>
                  <label className="space-y-1 font-semibold">
                    <span>Official Tagline (Locked)</span>
                    <input dir="rtl" value="علم، عمل، اصلاح" disabled className="w-full h-10 px-3 rounded-lg bg-slate-100 dark:bg-[#062457] border border-sky-300 font-urdu-tight opacity-80" />
                  </label>
                  <label className="space-y-1 font-semibold">
                    <span>Registration Prefix</span>
                    <input value={localSettings.regFormatPrefix} onChange={(e) => setLocalSettings({ ...localSettings, regFormatPrefix: e.target.value })} className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 font-mono-num" />
                  </label>
                  <label className="space-y-1 font-semibold">
                    <span>Reg Sequence Padding</span>
                    <input type="number" min={1} max={10} value={localSettings.regSeqPadding} onChange={(e) => setLocalSettings({ ...localSettings, regSeqPadding: Number(e.target.value) })} className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 font-mono-num" />
                  </label>
                  <label className="space-y-1 font-semibold">
                    <span>Next Reg Sequence #</span>
                    <input type="number" min={1} value={localSettings.nextRegSeq} onChange={(e) => setLocalSettings({ ...localSettings, nextRegSeq: Number(e.target.value) })} className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 font-mono-num" />
                  </label>
                  <label className="space-y-1 font-semibold">
                    <span>Next Roll Number #</span>
                    <input type="number" min={1} value={localSettings.nextRollSeq} onChange={(e) => setLocalSettings({ ...localSettings, nextRollSeq: Number(e.target.value) })} className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 font-mono-num" />
                  </label>
                  <label className="space-y-1 font-semibold">
                    <span>Contact Email</span>
                    <input value={localSettings.contactEmail || ''} onChange={(e) => setLocalSettings({ ...localSettings, contactEmail: e.target.value })} className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300" />
                  </label>
                  <label className="space-y-1 font-semibold">
                    <span>Contact Phone</span>
                    <input value={localSettings.contactPhone || ''} onChange={(e) => setLocalSettings({ ...localSettings, contactPhone: e.target.value })} className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 font-mono-num" />
                  </label>
                  <label className="space-y-1 font-semibold">
                    <span>Principal Name</span>
                    <input value={localSettings.principalName || ''} onChange={(e) => setLocalSettings({ ...localSettings, principalName: e.target.value })} className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300" />
                  </label>
                  <label className="space-y-1 font-semibold sm:col-span-2">
                    <span>Custom Official Crest Image URL (optional override)</span>
                    <input value={localSettings.customCrestUrl || ''} onChange={(e) => setLocalSettings({ ...localSettings, customCrestUrl: e.target.value })} placeholder="Leave empty to use default bundled crest" className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300" />
                  </label>
                  <label className="space-y-1 font-semibold">
                    <span>Address (EN)</span>
                    <input value={localSettings.address || ''} onChange={(e) => setLocalSettings({ ...localSettings, address: e.target.value })} className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300" />
                  </label>
                  <label className="space-y-1 font-semibold">
                    <span>Principal Signature URL</span>
                    <input value={localSettings.principalSignatureUrl || ''} onChange={(e) => setLocalSettings({ ...localSettings, principalSignatureUrl: e.target.value })} className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300" />
                  </label>
                  <label className="space-y-1 font-semibold">
                    <span>Teacher Signature URL</span>
                    <input value={localSettings.teacherSignatureUrl || ''} onChange={(e) => setLocalSettings({ ...localSettings, teacherSignatureUrl: e.target.value })} className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300" />
                  </label>
                </div>
                <button type="submit" className="jmb-btn-primary px-6 py-2.5 rounded-lg text-xs font-bold cursor-pointer">
                  Save Website Settings
                </button>
              </form>
            )}

            {tab === 'admins' && (
              <div className="space-y-5">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!adminForm.uid.trim() || !adminForm.email.trim()) {
                      notify('Firebase UID and Email are required.', true);
                      return;
                    }
                    await saveAdminUser({ ...adminForm, active: true });
                    notify('Admin account authorized.');
                    setAdminForm({ uid: '', email: '', displayName: '', role: 'admin' });
                    await refreshAll();
                  }}
                  className="rounded-xl bg-white/90 dark:bg-[#072863]/80 border border-sky-200 p-5 space-y-3"
                >
                  <h3 className="font-bold text-sm text-[#072a66] dark:text-[#ffe799]">
                    Authorize Administrator
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <input placeholder="Firebase UID" value={adminForm.uid} onChange={(e) => setAdminForm({ ...adminForm, uid: e.target.value })} className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs font-mono-num" />
                    <input placeholder="Email" value={adminForm.email} onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })} className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs" />
                    <input placeholder="Display Name" value={adminForm.displayName} onChange={(e) => setAdminForm({ ...adminForm, displayName: e.target.value })} className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs" />
                    <select value={adminForm.role} onChange={(e) => setAdminForm({ ...adminForm, role: e.target.value as AdminUserRecord['role'] })} className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs">
                      <option value="admin">Admin</option>
                      <option value="editor">Marks Editor</option>
                      <option value="super_admin">Super Admin</option>
                    </select>
                  </div>
                  <button type="submit" className="jmb-btn-primary px-5 py-2 rounded-lg text-xs font-bold cursor-pointer">
                    Authorize Admin
                  </button>
                </form>

                <div className="rounded-xl border border-sky-200 dark:border-cyan-400/30 p-4 bg-white/85 dark:bg-[#072458]/80 space-y-2 text-xs">
                  <p className="font-bold">Primary Super Admin: <span className="font-mono-num">{BOOTSTRAP_ADMIN_EMAIL}</span></p>
                  {admins.map((a) => (
                    <div key={a.uid} className="flex flex-wrap items-center justify-between gap-2 border-t border-sky-200/40 pt-2">
                      <span className="break-all sm:break-normal">{a.displayName} ({a.email}) · <strong>{a.role}</strong></span>
                      <span className="font-mono-num opacity-75 break-all">{a.uid}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
