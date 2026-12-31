import { useEffect, useState } from 'react';
import {
  History,
  Trophy,
  FileText,
  ShieldCheck,
  Search,
  ExternalLink,
  Mail,
  Phone,
  MapPin,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Eye,
} from 'lucide-react';
import {
  fetchPublishedResultsHistory,
  verifyResultByCode,
} from '../lib/firestoreService';
import { OfficialCrest } from './OfficialCrest';
import type {
  ClassDegree,
  ExaminationSession,
  GazetteRecord,
  PortalSettings,
  PositionHolderRecord,
  ResultRecord,
  VerificationRecord,
} from '../types/portal';

export function PreviousResultsView({
  sessions,
  classes,
  onSelectResult,
}: {
  sessions: ExaminationSession[];
  classes: ClassDegree[];
  onSelectResult: (result: ResultRecord) => void;
}) {
  const years = Array.from(new Set(sessions.map((s) => s.year))).sort((a, b) => b - a);
  const [year, setYear] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [classId, setClassId] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [rows, setRows] = useState<ResultRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setLoading(true);
    setSearched(true);
    try {
      const list = await fetchPublishedResultsHistory({
        year: year ? Number(year) : undefined,
        sessionId: sessionId || undefined,
        classId: classId || undefined,
        rollNumber: rollNumber.trim() || undefined,
      });
      setRows(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void handleSearch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-6">
      <div className="jmb-glass-panel rounded-2xl overflow-hidden">
        <div className="bg-gradient-to-b from-[#0d4aa3] to-[#05265e] px-4 sm:px-6 py-4 border-b-2 border-[#e4bd5d] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-white min-w-0">
            <History className="w-5 h-5 sm:w-6 sm:h-6 text-[#ffe073] shrink-0" />
            <h1 className="font-display text-xl sm:text-2xl font-bold truncate">Previous Results</h1>
          </div>
          <span dir="rtl" className="font-urdu-tight text-xl sm:text-2xl text-[#ffe799] shrink-0">
            گزشتہ نتائج
          </span>
        </div>

        <form onSubmit={handleSearch} className="p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <label className="space-y-1 text-xs font-semibold text-[#072a66] dark:text-sky-100">
            <span>Year</span>
            <select
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#082b68] border border-sky-300 dark:border-cyan-400/50 text-[#07224d] dark:text-white"
            >
              <option value="">All Years</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs font-semibold text-[#072a66] dark:text-sky-100">
            <span>Session</span>
            <select
              value={sessionId}
              onChange={(e) => setSessionId(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#082b68] border border-sky-300 dark:border-cyan-400/50 text-[#07224d] dark:text-white"
            >
              <option value="">All Sessions</option>
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.sessionName} ({s.year})
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs font-semibold text-[#072a66] dark:text-sky-100">
            <span>Class / Degree</span>
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#082b68] border border-sky-300 dark:border-cyan-400/50 text-[#07224d] dark:text-white"
            >
              <option value="">All Classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs font-semibold text-[#072a66] dark:text-sky-100">
            <span>Roll Number</span>
            <input
              type="text"
              value={rollNumber}
              onChange={(e) => setRollNumber(e.target.value)}
              placeholder="Optional"
              className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#082b68] border border-sky-300 dark:border-cyan-400/50 text-[#07224d] dark:text-white font-mono-num"
            />
          </label>
          <button
            type="submit"
            disabled={loading}
            className="jmb-btn-primary h-10 px-5 rounded-lg text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>Filter</span>
          </button>
        </form>

        <div className="w-full max-w-full px-3 sm:px-6 pb-5 sm:pb-6 overflow-x-auto">
          {loading ? (
            <div className="py-10 text-center text-sm text-[#0d356e] dark:text-sky-200">
              Loading published records...
            </div>
          ) : searched && rows.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#0d356e] dark:text-sky-200">
              No published historical results match the selected criteria.
            </div>
          ) : (
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-[#062d6e] text-[#ffe799] text-left">
                  <th className="py-2.5 px-3 font-semibold">Year</th>
                  <th className="py-2.5 px-3 font-semibold">Roll No.</th>
                  <th className="py-2.5 px-3 font-semibold">Student</th>
                  <th className="py-2.5 px-3 font-semibold">Class</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Marks</th>
                  <th className="py-2.5 px-3 font-semibold text-right">%</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-900/15 dark:divide-cyan-300/20">
                {rows.map((r) => (
                  <tr
                    key={r.id}
                    className="hover:bg-sky-50/70 dark:hover:bg-white/5 text-[#07224d] dark:text-sky-100"
                  >
                    <td className="py-2.5 px-3 font-mono-num">{r.year}</td>
                    <td className="py-2.5 px-3 font-mono-num font-bold">{r.rollNumber}</td>
                    <td className="py-2.5 px-3">
                      <span className="font-semibold block">{r.studentName}</span>
                      <span dir="rtl" className="font-urdu-tight text-xs opacity-80">
                        {r.studentNameUr}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">{r.className}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num">
                      {r.totalObtainedMarks}/{r.totalMaxMarks}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num">
                      {r.overallPercentage.toFixed(2)}%
                    </td>
                    <td className="py-2.5 px-3 font-semibold">
                      {r.status} · {r.gradeUr}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => onSelectResult(r)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0b4ca6] hover:bg-[#0e5fd1] text-white text-xs font-semibold cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Card
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

export function VerificationView({ initialCode }: { initialCode?: string }) {
  const [code, setCode] = useState(initialCode || '');
  const [loading, setLoading] = useState(false);
  const [record, setRecord] = useState<VerificationRecord | null>(null);
  const [error, setError] = useState('');

  const runVerify = async (target: string) => {
    setError('');
    setRecord(null);
    if (!target.trim()) {
      setError('Please enter a Result Verification Identifier.');
      return;
    }
    setLoading(true);
    try {
      const found = await verifyResultByCode(target);
      if (!found) {
        setError('No authentic published result matches this verification identifier.');
      } else {
        setRecord(found);
      }
    } catch {
      setError('Verification service error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialCode) {
      setCode(initialCode);
      void runVerify(initialCode);
    }
  }, [initialCode]);

  return (
    <div className="w-full max-w-3xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-6">
      <div className="jmb-glass-panel rounded-2xl overflow-hidden">
        <div className="bg-gradient-to-b from-[#0d4aa3] to-[#05265e] px-4 sm:px-6 py-4 border-b-2 border-[#e4bd5d] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-white min-w-0">
            <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6 text-[#ffe073] shrink-0" />
            <h1 className="font-display text-xl sm:text-2xl font-bold truncate">Result Verification</h1>
          </div>
          <span dir="rtl" className="font-urdu-tight text-xl sm:text-2xl text-[#ffe799] shrink-0">
            نتیجہ تصدیق
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runVerify(code);
          }}
          className="p-4 sm:p-6 space-y-4"
        >
          <p className="text-sm text-[#0d356e] dark:text-sky-100">
            Scan the QR code printed on any official Jamiah Muhammadia Badaria result card or enter its unique verification code below.
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Enter Verification Code (e.g. JMB-XXXXX-XXXXX)"
              className="flex-1 h-12 px-4 rounded-xl bg-white dark:bg-[#082b68] border-2 border-sky-200 dark:border-cyan-400/50 text-[#07224d] dark:text-white font-mono-num font-bold tracking-wider"
            />
            <button
              type="submit"
              disabled={loading}
              className="jmb-btn-primary inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl text-sm font-bold cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
              <span>Verify</span>
            </button>
          </div>
          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-red-50 dark:bg-red-950/70 border border-red-300 px-4 py-3 text-sm text-red-800 dark:text-red-100">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </form>
      </div>

      {record && (
        <div className="jmb-navy-gold-card rounded-2xl p-4 sm:p-6 text-white space-y-4">
          <div className="flex items-center gap-3 border-b border-emerald-400/40 pb-4">
            <CheckCircle2 className="w-8 h-8 text-emerald-300 shrink-0" />
            <div>
              <h2 className="font-display text-xl font-bold text-[#ffe799]">
                Authentic Result Verified
              </h2>
              <p className="text-xs text-emerald-200">
                Officially published by JMB Results — Jamiah Muhammadia Badaria
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-sky-200/80">Verification Code</dt>
              <dd className="font-mono-num font-bold text-[#ffe073]">{record.verificationCode}</dd>
            </div>
            <div>
              <dt className="text-xs text-sky-200/80">Publication Status</dt>
              <dd className="font-bold text-emerald-300">Officially Published</dd>
            </div>
            <div>
              <dt className="text-xs text-sky-200/80">Student Name</dt>
              <dd className="font-bold">{record.studentName}</dd>
              <dd dir="rtl" className="font-urdu-tight text-lg text-[#ffe799]">
                {record.studentNameUr}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-sky-200/80">Roll Number / Registration</dt>
              <dd className="font-mono-num font-bold">
                {record.rollNumber} · {record.registrationNumber}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-sky-200/80">Class & Session</dt>
              <dd className="font-bold">
                {record.className} · {record.sessionName} ({record.year})
              </dd>
            </div>
            <div>
              <dt className="text-xs text-sky-200/80">Marks & Result Status</dt>
              <dd className="font-mono-num font-bold text-lg text-[#ffe073]">
                {record.totalObtainedMarks}/{record.totalMaxMarks} ({record.overallPercentage.toFixed(2)}%) — {record.status}
              </dd>
            </div>
          </dl>
        </div>
      )}
    </div>
  );
}

export function PositionHoldersView({ holders }: { holders: PositionHolderRecord[] }) {
  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-8">
      <div className="jmb-glass-panel rounded-2xl overflow-hidden">
        <div className="bg-gradient-to-b from-[#0d4aa3] to-[#05265e] px-4 sm:px-6 py-4 border-b-2 border-[#e4bd5d] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-white min-w-0">
            <Trophy className="w-5 h-5 sm:w-6 sm:h-6 text-[#ffe073] shrink-0" />
            <h1 className="font-display text-xl sm:text-2xl font-bold truncate">Top Position Holders</h1>
          </div>
          <span dir="rtl" className="font-urdu-tight text-xl sm:text-2xl text-[#ffe799] shrink-0">
            پوزیشن ہولڈرز
          </span>
        </div>

        <div className="p-4 sm:p-6">
          {holders.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#0d356e] dark:text-sky-200">
              No finalized position holders have been officially published yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {holders.map((ph) => (
                <div key={ph.id} className="jmb-navy-gold-card rounded-2xl p-5 text-white text-center space-y-2">
                  <span className="font-mono-num text-xs font-bold text-[#ffe073]">
                    Position #{ph.position} · {ph.year}
                  </span>
                  <h2 dir="rtl" className="font-urdu-tight text-2xl font-bold text-white">
                    {ph.studentNameUr || ph.studentName}
                  </h2>
                  <p className="text-sm text-sky-100">{ph.studentName}</p>
                  <p className="text-xs text-sky-200">
                    {ph.className} ({ph.classNameUr}) · Roll {ph.rollNumber}
                  </p>
                  <p className="font-mono-num text-xl font-bold text-[#ffe799] pt-2 border-t border-sky-300/20">
                    {ph.obtainedMarks} / {ph.totalMarks} ({ph.percentage.toFixed(2)}%)
                  </p>
                  <p dir="rtl" className="font-urdu-tight text-base text-emerald-300">
                    درجہ: {ph.gradeUr}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function GazetteView({ gazettes }: { gazettes: GazetteRecord[] }) {
  return (
    <div className="w-full max-w-5xl mx-auto px-3 sm:px-6 py-5 sm:py-8">
      <div className="jmb-glass-panel rounded-2xl overflow-hidden">
        <div className="bg-gradient-to-b from-[#0d4aa3] to-[#05265e] px-4 sm:px-6 py-4 border-b-2 border-[#e4bd5d] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-white min-w-0">
            <FileText className="w-5 h-5 sm:w-6 sm:h-6 text-[#ffe073] shrink-0" />
            <h1 className="font-display text-xl sm:text-2xl font-bold truncate">Published Result Gazette</h1>
          </div>
          <span dir="rtl" className="font-urdu-tight text-xl sm:text-2xl text-[#ffe799] shrink-0">
            نتیجہ گزٹ
          </span>
        </div>

        <div className="p-4 sm:p-6">
          {gazettes.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#0d356e] dark:text-sky-200">
              No result gazettes have been officially published yet.
            </p>
          ) : (
            <div className="divide-y divide-sky-900/15 dark:divide-cyan-300/20">
              {gazettes.map((g) => (
                <div
                  key={g.id}
                  className="py-4 flex flex-wrap items-center justify-between gap-4 text-[#07224d] dark:text-white"
                >
                  <div className="space-y-0.5">
                    <h2 className="text-base font-bold">{g.title}</h2>
                    {g.titleUr && (
                      <p dir="rtl" className="font-urdu-tight text-lg text-[#0b3e91] dark:text-[#ffe799]">
                        {g.titleUr}
                      </p>
                    )}
                    <p className="text-xs text-[#0d356e] dark:text-sky-200 font-mono-num">
                      {g.sessionName} · {g.year} · {g.totalCandidates} candidates
                    </p>
                  </div>
                  {g.fileUrl ? (
                    <a
                      href={g.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="jmb-btn-gold inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Download Gazette
                    </a>
                  ) : (
                    <span className="text-xs font-medium text-[#0d356e] dark:text-sky-300">
                      Published Summary
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ContactHelpView({ settings }: { settings: PortalSettings }) {
  return (
    <div className="w-full max-w-4xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-6">
      <div className="jmb-glass-panel rounded-2xl overflow-hidden">
        <div className="bg-gradient-to-b from-[#0d4aa3] to-[#05265e] px-4 sm:px-6 py-4 border-b-2 border-[#e4bd5d] flex flex-wrap items-center justify-between gap-2">
          <h1 className="font-display text-xl sm:text-2xl font-bold text-white">
            Contact & Examination Help
          </h1>
          <span dir="rtl" className="font-urdu-tight text-xl sm:text-2xl text-[#ffe799] shrink-0">
            رابطہ اور رہنمائی
          </span>
        </div>

        <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div className="flex flex-col items-center text-center gap-3 min-w-0">
            <OfficialCrest src={settings.customCrestUrl} size="xl" />
            <h2 className="font-display text-2xl font-bold text-[#072a66] dark:text-[#ffe799]">
              {settings.siteName}
            </h2>
            <p className="text-sm font-semibold text-[#0b3e91] dark:text-sky-100">
              {settings.institutionEn}
            </p>
            <p dir="rtl" className="font-urdu-tight text-xl font-bold text-[#072a66] dark:text-white">
              {settings.institutionUr}
            </p>
            <p dir="rtl" className="jmb-tagline-single font-urdu-tight text-lg font-bold text-[#0b3e91] dark:text-[#ffe799]">
              {settings.tagline}
            </p>
          </div>

          <div className="space-y-4 text-sm text-[#07224d] dark:text-sky-100">
            {settings.address && (
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#0b4b9e] dark:text-[#ffe073] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Institution Address</p>
                  <p>{settings.address}</p>
                  {settings.addressUr && (
                    <p dir="rtl" className="font-urdu-tight text-base">
                      {settings.addressUr}
                    </p>
                  )}
                </div>
              </div>
            )}

            {settings.contactPhone && (
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#0b4b9e] dark:text-[#ffe073] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Examination Office Phone</p>
                  <p className="font-mono-num">{settings.contactPhone}</p>
                </div>
              </div>
            )}

            {settings.contactEmail && (
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#0b4b9e] dark:text-[#ffe073] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Official Email</p>
                  <p>{settings.contactEmail}</p>
                </div>
              </div>
            )}

            {!settings.address && !settings.contactPhone && !settings.contactEmail && (
              <p className="text-sm text-[#0d356e] dark:text-sky-200 leading-relaxed">
                For examination corrections, missing roll numbers, or registration inquiries, please contact the Examination Controller Office of Jamiah Muhammadia Badaria. Administrators can configure official contact details inside Website Settings.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
