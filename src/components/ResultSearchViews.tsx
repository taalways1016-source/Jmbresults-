import { useState } from 'react';
import {
  Search,
  UserCheck,
  UserPlus,
  FileSpreadsheet,
  Loader2,
  AlertCircle,
  Eye,
  Download,
  ShieldCheck,
  Lock,
} from 'lucide-react';
import {
  lookupPublishedResult,
  searchPublishedResultsByRegistration,
  searchPublishedResultsByRoll,
  traceStudentRecord,
  fetchPublishedResultById,
} from '../lib/firestoreService';
import type {
  ClassDegree,
  ExaminationSession,
  ResultRecord,
  TraceIndexRecord,
} from '../types/portal';

interface SharedSearchProps {
  sessions: ExaminationSession[];
  classes: ClassDegree[];
  onResultFound: (result: ResultRecord, mode: 'preview' | 'download') => void;
  onVerifyCode: (code: string) => void;
}

export function CheckResultView({ sessions, classes, onResultFound }: SharedSearchProps) {
  const years = Array.from(new Set(sessions.map((s) => s.year))).sort((a, b) => b - a);
  const [year, setYear] = useState<string>(years[0] ? String(years[0]) : '');
  const [sessionId, setSessionId] = useState(sessions[0]?.id || '');
  const [classId, setClassId] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [found, setFound] = useState<ResultRecord | null>(null);

  const filteredSessions = year
    ? sessions.filter((s) => String(s.year) === year)
    : sessions;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFound(null);
    const activeSessionId = sessionId || filteredSessions[0]?.id || '';
    if (!activeSessionId || !classId || !rollNumber.trim()) {
      setError('Please fill in Examination Year, Session, Class / Degree, and Roll Number.');
      return;
    }
    setLoading(true);
    try {
      const res = await lookupPublishedResult({
        year: year ? Number(year) : undefined,
        sessionId: activeSessionId,
        classId,
        rollNumber: rollNumber.trim(),
      });
      if (!res) {
        setError(
          'No officially published result was found for the entered details. Unpublished results remain private.'
        );
      } else {
        setFound(res);
      }
    } catch {
      setError('Unable to check result right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-6">
      <div className="jmb-glass-panel rounded-2xl overflow-hidden">
        <div className="bg-gradient-to-b from-[#0d4aa3] to-[#05265e] px-4 sm:px-6 py-4 border-b-2 border-[#e4bd5d] flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-bold text-white">
              Check Examination Result
            </h1>
            <p className="text-xs text-sky-200 mt-0.5">
              Search officially published examination results from JMB Results.
            </p>
          </div>
          <span dir="rtl" className="font-urdu-tight text-2xl text-[#ffe799]">
            نتیجہ معلوم کریں
          </span>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="space-y-1.5 text-sm font-semibold text-[#072a66] dark:text-sky-100">
              <span>Examination Year</span>
              <select
                value={year}
                onChange={(e) => {
                  setYear(e.target.value);
                  const next = sessions.find((s) => String(s.year) === e.target.value);
                  setSessionId(next?.id || '');
                }}
                className="w-full h-11 px-3 rounded-xl bg-white dark:bg-[#082b68] border-2 border-sky-200 dark:border-cyan-400/50 text-[#07224d] dark:text-white"
              >
                <option value="">All Years</option>
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 text-sm font-semibold text-[#072a66] dark:text-sky-100">
              <span>Examination Session</span>
              <select
                value={sessionId}
                onChange={(e) => setSessionId(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-white dark:bg-[#082b68] border-2 border-sky-200 dark:border-cyan-400/50 text-[#07224d] dark:text-white"
              >
                <option value="">Select Session</option>
                {filteredSessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.sessionName} ({s.year})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 text-sm font-semibold text-[#072a66] dark:text-sky-100">
              <span>Class / Degree</span>
              <select
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-white dark:bg-[#082b68] border-2 border-sky-200 dark:border-cyan-400/50 text-[#07224d] dark:text-white"
              >
                <option value="">Select Class</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.nameUr})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 text-sm font-semibold text-[#072a66] dark:text-sky-100">
              <span>Roll Number</span>
              <input
                type="text"
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                placeholder="e.g. 1001"
                className="w-full h-11 px-3 rounded-xl bg-white dark:bg-[#082b68] border-2 border-sky-200 dark:border-cyan-400/50 text-[#07224d] dark:text-white font-mono-num"
              />
            </label>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-red-50 dark:bg-red-950/70 border border-red-300 dark:border-red-500/60 px-4 py-3 text-sm text-red-800 dark:text-red-100">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="jmb-btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>{loading ? 'Searching Database...' : 'Check Result'}</span>
          </button>
        </form>
      </div>

      {found && (
        <ResultSummaryCard result={found} onResultFound={onResultFound} />
      )}
    </div>
  );
}

export function TraceRecordView({ sessions, classes, onResultFound }: SharedSearchProps) {
  const years = Array.from(new Set(sessions.map((s) => s.year))).sort((a, b) => b - a);
  const [studentName, setStudentName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [classId, setClassId] = useState('');
  const [year, setYear] = useState(years[0] ? String(years[0]) : '');
  const [sessionId, setSessionId] = useState(sessions[0]?.id || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [record, setRecord] = useState<TraceIndexRecord | null>(null);

  const handleTrace = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setRecord(null);
    if (!studentName.trim() || !fatherName.trim() || !dateOfBirth || !classId || !sessionId || !year) {
      setError('All six identification fields are required to protect student privacy.');
      return;
    }
    setLoading(true);
    try {
      const match = await traceStudentRecord({
        year: Number(year),
        sessionId,
        classId,
        studentName: studentName.trim(),
        fatherName: fatherName.trim(),
        dateOfBirth,
      });
      if (!match) {
        setError(
          'No matching published academic record found. Double-check exact spelling of Student Name, Father’s Name, and Date of Birth.'
        );
      } else {
        setRecord(match);
      }
    } catch {
      setError('Failed to trace record. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const openFullCard = async (mode: 'preview' | 'download') => {
    if (!record) return;
    setLoading(true);
    try {
      const full = await fetchPublishedResultById(record.resultId);
      if (full) {
        onResultFound(full, mode);
      } else {
        setError('Full result card is not currently published.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-6">
      <div className="jmb-glass-panel rounded-2xl overflow-hidden">
        <div className="bg-gradient-to-b from-[#0d4aa3] to-[#05265e] px-4 sm:px-6 py-4 border-b-2 border-[#e4bd5d] flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
              <UserCheck className="w-6 h-6 text-[#ffe073]" />
              Trace Your Record
            </h1>
            <p className="text-xs text-sky-200 mt-0.5 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-cyan-300" />
              Privacy-protected exact-match lookup. All fields are hashed client-side before verification.
            </p>
          </div>
          <span dir="rtl" className="font-urdu-tight text-2xl text-[#ffe799]">
            ریکارڈ تلاش کریں
          </span>
        </div>

        <form onSubmit={handleTrace} className="p-4 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="space-y-1.5 text-sm font-semibold text-[#072a66] dark:text-sky-100">
              <span>Student Name (English)</span>
              <input
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="Exact registered name"
                className="w-full h-11 px-3 rounded-xl bg-white dark:bg-[#082b68] border-2 border-sky-200 dark:border-cyan-400/50 text-[#07224d] dark:text-white"
              />
            </label>

            <label className="space-y-1.5 text-sm font-semibold text-[#072a66] dark:text-sky-100">
              <span>Father&apos;s Name (English)</span>
              <input
                type="text"
                value={fatherName}
                onChange={(e) => setFatherName(e.target.value)}
                placeholder="Exact father's name"
                className="w-full h-11 px-3 rounded-xl bg-white dark:bg-[#082b68] border-2 border-sky-200 dark:border-cyan-400/50 text-[#07224d] dark:text-white"
              />
            </label>

            <label className="space-y-1.5 text-sm font-semibold text-[#072a66] dark:text-sky-100">
              <span>Date of Birth</span>
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-white dark:bg-[#082b68] border-2 border-sky-200 dark:border-cyan-400/50 text-[#07224d] dark:text-white font-mono-num"
              />
            </label>

            <label className="space-y-1.5 text-sm font-semibold text-[#072a66] dark:text-sky-100">
              <span>Class / Degree</span>
              <select
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-white dark:bg-[#082b68] border-2 border-sky-200 dark:border-cyan-400/50 text-[#07224d] dark:text-white"
              >
                <option value="">Select Class</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.nameUr})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 text-sm font-semibold text-[#072a66] dark:text-sky-100">
              <span>Examination Year</span>
              <select
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-white dark:bg-[#082b68] border-2 border-sky-200 dark:border-cyan-400/50 text-[#07224d] dark:text-white"
              >
                <option value="">Select Year</option>
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 text-sm font-semibold text-[#072a66] dark:text-sky-100">
              <span>Examination Session</span>
              <select
                value={sessionId}
                onChange={(e) => setSessionId(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-white dark:bg-[#082b68] border-2 border-sky-200 dark:border-cyan-400/50 text-[#07224d] dark:text-white"
              >
                <option value="">Select Session</option>
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.sessionName} ({s.year})
                  </option>
                ))}
              </select>
            </label>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-red-50 dark:bg-red-950/70 border border-red-300 dark:border-red-500/60 px-4 py-3 text-sm text-red-800 dark:text-red-100">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="jmb-btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>Trace Record</span>
          </button>
        </form>
      </div>

      {record && (
        <div className="jmb-navy-gold-card rounded-2xl p-4 sm:p-6 text-white space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-300/25 pb-3">
            <div>
              <h2 className="font-display text-xl font-bold text-[#ffe799]">
                Record Located
              </h2>
              <p className="text-xs text-sky-200">
                Permanent registration and examination details matched successfully.
              </p>
            </div>
            <span className="font-mono-num text-xs font-bold text-emerald-300">
              Published · {record.status}
            </span>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            <div>
              <dt className="text-sky-200/80 text-xs">Student Name</dt>
              <dd className="font-bold">{record.studentName}</dd>
              <dd dir="rtl" className="font-urdu-tight text-base text-[#ffe799]">
                {record.studentNameUr}
              </dd>
            </div>
            <div>
              <dt className="text-sky-200/80 text-xs">Father&apos;s Name</dt>
              <dd className="font-bold">{record.fatherName}</dd>
              <dd dir="rtl" className="font-urdu-tight text-base text-[#ffe799]">
                {record.fatherNameUr}
              </dd>
            </div>
            <div>
              <dt className="text-sky-200/80 text-xs">Permanent Registration No.</dt>
              <dd className="font-mono-num text-base font-bold text-[#ffe073]">
                {record.registrationNumber}
              </dd>
            </div>
            <div>
              <dt className="text-sky-200/80 text-xs">Examination Roll Number</dt>
              <dd className="font-mono-num text-base font-bold">{record.rollNumber}</dd>
            </div>
            <div>
              <dt className="text-sky-200/80 text-xs">Class / Degree</dt>
              <dd className="font-bold">
                {record.className} ({record.classNameUr})
              </dd>
            </div>
            <div>
              <dt className="text-sky-200/80 text-xs">Session & Year</dt>
              <dd className="font-bold">
                {record.sessionName} · {record.year}
              </dd>
            </div>
            {record.examCenter && (
              <div>
                <dt className="text-sky-200/80 text-xs">Examination Centre</dt>
                <dd className="font-bold">{record.examCenter}</dd>
              </div>
            )}
          </dl>

          <div className="flex flex-wrap gap-2.5 sm:gap-3 pt-2">
            <button
              type="button"
              onClick={() => openFullCard('preview')}
              className="jmb-btn-gold w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <span>Preview Result Card</span>
            </button>
            <button
              type="button"
              onClick={() => openFullCard('download')}
              className="jmb-btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download Result Card</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function RegistrationSearchView({ onResultFound }: Pick<SharedSearchProps, 'onResultFound'>) {
  const [regNumber, setRegNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState<ResultRecord[]>([]);
  const [searched, setSearched] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSearched(false);
    if (!regNumber.trim()) {
      setError('Please enter a Permanent Registration Number (e.g. JMB-2026-000001).');
      return;
    }
    setLoading(true);
    try {
      const list = await searchPublishedResultsByRegistration(regNumber.trim());
      setResults(list);
      setSearched(true);
    } catch {
      setError('Unable to query registration records right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-6">
      <div className="jmb-glass-panel rounded-2xl overflow-hidden">
        <div className="bg-gradient-to-b from-[#0d4aa3] to-[#05265e] px-4 sm:px-6 py-4 border-b-2 border-[#e4bd5d] flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
              <UserPlus className="w-5 h-5 sm:w-6 sm:h-6 text-[#ffe073] shrink-0" />
              <span>Registration Number Search</span>
            </h1>
            <p className="text-xs text-sky-200 mt-0.5">
              Find published examination history linked to a permanent registration number.
            </p>
          </div>
          <span dir="rtl" className="font-urdu-tight text-xl sm:text-2xl text-[#ffe799] shrink-0">
            رجسٹریشن تلاش
          </span>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={regNumber}
            onChange={(e) => setRegNumber(e.target.value)}
            placeholder="Enter Registration Number (e.g. JMB-2026-000001)"
            className="flex-1 h-12 px-4 rounded-xl bg-white dark:bg-[#082b68] border-2 border-sky-200 dark:border-cyan-400/50 text-[#07224d] dark:text-white font-mono-num font-semibold"
          />
          <button
            type="submit"
            disabled={loading}
            className="jmb-btn-primary inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>Search</span>
          </button>
        </form>

        {error && (
          <div className="px-6 pb-5">
            <div className="flex items-center gap-2 rounded-xl bg-red-50 dark:bg-red-950/70 border border-red-300 px-4 py-2.5 text-sm text-red-800 dark:text-red-100">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          </div>
        )}
      </div>

      {searched && results.length === 0 && (
        <div className="jmb-glass-panel rounded-2xl p-8 text-center text-sm text-[#0d356e] dark:text-sky-200">
          No published examination results were found for registration number{' '}
          <strong className="font-mono-num">{regNumber.toUpperCase()}</strong>.
        </div>
      )}

      <div className="space-y-4">
        {results.map((r) => (
          <ResultSummaryCard key={r.id} result={r} onResultFound={onResultFound} />
        ))}
      </div>
    </div>
  );
}

export function RollNumberSearchView({ onResultFound }: Pick<SharedSearchProps, 'onResultFound'>) {
  const [roll, setRoll] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState<ResultRecord[]>([]);
  const [searched, setSearched] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSearched(false);
    if (!roll.trim()) {
      setError('Please enter an Examination Roll Number.');
      return;
    }
    setLoading(true);
    try {
      const list = await searchPublishedResultsByRoll(roll.trim());
      setResults(list);
      setSearched(true);
    } catch {
      setError('Unable to search roll number right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-6">
      <div className="jmb-glass-panel rounded-2xl overflow-hidden">
        <div className="bg-gradient-to-b from-[#0d4aa3] to-[#05265e] px-4 sm:px-6 py-4 border-b-2 border-[#e4bd5d] flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 sm:w-6 sm:h-6 text-[#ffe073] shrink-0" />
              <span>Roll Number Search</span>
            </h1>
            <p className="text-xs text-sky-200 mt-0.5">
              Retrieve published examination records assigned to a roll number.
            </p>
          </div>
          <span dir="rtl" className="font-urdu-tight text-xl sm:text-2xl text-[#ffe799] shrink-0">
            رول نمبر تلاش
          </span>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={roll}
            onChange={(e) => setRoll(e.target.value)}
            placeholder="Enter Examination Roll Number"
            className="flex-1 h-12 px-4 rounded-xl bg-white dark:bg-[#082b68] border-2 border-sky-200 dark:border-cyan-400/50 text-[#07224d] dark:text-white font-mono-num font-semibold"
          />
          <button
            type="submit"
            disabled={loading}
            className="jmb-btn-primary inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>Search</span>
          </button>
        </form>

        {error && (
          <div className="px-6 pb-5">
            <div className="flex items-center gap-2 rounded-xl bg-red-50 dark:bg-red-950/70 border border-red-300 px-4 py-2.5 text-sm text-red-800 dark:text-red-100">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          </div>
        )}
      </div>

      {searched && results.length === 0 && (
        <div className="jmb-glass-panel rounded-2xl p-8 text-center text-sm text-[#0d356e] dark:text-sky-200">
          No published records found for roll number <strong className="font-mono-num">{roll}</strong>.
        </div>
      )}

      <div className="space-y-4">
        {results.map((r) => (
          <ResultSummaryCard key={r.id} result={r} onResultFound={onResultFound} />
        ))}
      </div>
    </div>
  );
}

export function ResultSummaryCard({
  result,
  onResultFound,
}: {
  result: ResultRecord;
  onResultFound: (result: ResultRecord, mode: 'preview' | 'download') => void;
}) {
  const isPass = result.status === 'PASS';
  return (
    <div className="jmb-navy-gold-card rounded-2xl p-4 sm:p-6 text-white space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-300/25 pb-4">
        <div className="min-w-0">
          <p className="text-xs font-mono-num text-[#ffe073] break-words">
            Roll {result.rollNumber} · Reg {result.registrationNumber}
          </p>
          <h3 className="text-lg sm:text-xl font-bold mt-0.5 break-words">{result.studentName}</h3>
          <p dir="rtl" className="font-urdu-tight text-xl sm:text-2xl text-[#fff3c4]">
            {result.studentNameUr} ولد {result.fatherNameUr}
          </p>
        </div>
        <div className="text-left sm:text-right">
          <p className="font-mono-num text-2xl font-bold text-[#ffe073]">
            {result.totalObtainedMarks} / {result.totalMaxMarks}
          </p>
          <p className="text-sm font-semibold text-sky-100">
            {result.overallPercentage.toFixed(2)}% · {isPass ? 'PASS' : 'FAIL'} ({result.gradeUr})
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div>
          <span className="text-sky-200/75 block">Class / Degree</span>
          <span className="font-semibold">{result.className}</span>
        </div>
        <div>
          <span className="text-sky-200/75 block">Session</span>
          <span className="font-semibold">
            {result.sessionName} ({result.year})
          </span>
        </div>
        <div>
          <span className="text-sky-200/75 block">Grade</span>
          <span className="font-semibold">{result.grade}</span>
        </div>
        <div>
          <span className="text-sky-200/75 block">Verification ID</span>
          <span className="font-mono-num font-semibold flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
            {result.verificationCode}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2.5 sm:gap-3 pt-1">
        <button
          type="button"
          onClick={() => onResultFound(result, 'preview')}
          className="jmb-btn-gold w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
        >
          <Eye className="w-4 h-4" />
          <span>Preview Result Card</span>
        </button>
        <button
          type="button"
          onClick={() => onResultFound(result, 'download')}
          className="jmb-btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Download Result Card</span>
        </button>
      </div>
    </div>
  );
}
