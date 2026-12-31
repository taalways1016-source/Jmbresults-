import { useState } from 'react';
import { Plus, Trash2, Check, Loader2 } from 'lucide-react';
import {
  saveSession,
  saveClassDegree,
  saveSubject,
  createStudentWithAutoReg,
  createExaminationEntryWithAutoRoll,
  deleteDocumentByPath,
} from '../lib/firestoreService';
import { DEFAULT_GRADE_RULES } from '../lib/calculations';
import type {
  ClassDegree,
  ExaminationEntry,
  ExaminationSession,
  GradeRule,
  PortalSettings,
  RegistrationRecord,
  Student,
  Subject,
} from '../types/portal';

interface CommonTabProps {
  onRefresh: () => Promise<void>;
  notify: (msg: string, isErr?: boolean) => void;
}

export function SessionsTab({
  sessions,
  onRefresh,
  notify,
}: CommonTabProps & { sessions: ExaminationSession[] }) {
  const [year, setYear] = useState(new Date().getFullYear());
  const [name, setName] = useState('Annual Examination');
  const [nameUr, setNameUr] = useState('سالانہ امتحان');
  const [passingPct, setPassingPct] = useState(33);
  const [isPublished, setIsPublished] = useState(true);
  const [rules, setRules] = useState<GradeRule[]>(DEFAULT_GRADE_RULES);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !nameUr.trim()) {
      notify('Session name in English and Urdu is required.', true);
      return;
    }
    setSaving(true);
    try {
      await saveSession({
        year: Number(year),
        sessionName: name,
        sessionNameUr: nameUr,
        passingPercentage: Number(passingPct),
        gradeRules: rules,
        isActive: true,
        isPublished,
      });
      notify('Examination session saved successfully.');
      await onRefresh();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save session.', true);
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (s: ExaminationSession) => {
    try {
      await saveSession({ ...s, isPublished: !s.isPublished });
      notify(`Session ${!s.isPublished ? 'published' : 'unpublished'}.`);
      await onRefresh();
    } catch {
      notify('Failed to update session status.', true);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSave} className="rounded-xl bg-white/90 dark:bg-[#072863]/80 border border-sky-200 dark:border-cyan-400/35 p-3.5 sm:p-5 space-y-4">
        <h3 className="text-base font-bold text-[#072a66] dark:text-[#ffe799]">
          Create / Update Examination Session & Grading Policy
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="text-xs font-semibold space-y-1">
            <span>Year</span>
            <input
              type="number"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 dark:border-cyan-400/50"
            />
          </label>
          <label className="text-xs font-semibold space-y-1">
            <span>Session Name (EN)</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 dark:border-cyan-400/50"
            />
          </label>
          <label className="text-xs font-semibold space-y-1">
            <span>Session Name (UR)</span>
            <input
              type="text"
              dir="rtl"
              value={nameUr}
              onChange={(e) => setNameUr(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 dark:border-cyan-400/50 font-urdu-tight"
            />
          </label>
          <label className="text-xs font-semibold space-y-1">
            <span>Passing Percentage (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              value={passingPct}
              onChange={(e) => setPassingPct(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 dark:border-cyan-400/50 font-mono-num"
            />
          </label>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#0b3e91] dark:text-cyan-200">
            Configurable Grade Rules (min % → English / Urdu Grade)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {rules.map((rule, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <input
                  type="number"
                  value={rule.minPercentage}
                  onChange={(e) => {
                    const copy = [...rules];
                    copy[idx] = { ...copy[idx], minPercentage: Number(e.target.value) };
                    setRules(copy);
                  }}
                  className="w-16 h-9 px-2 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 font-mono-num text-xs"
                  aria-label="Minimum percentage"
                />
                <input
                  type="text"
                  value={rule.grade}
                  onChange={(e) => {
                    const copy = [...rules];
                    copy[idx] = { ...copy[idx], grade: e.target.value };
                    setRules(copy);
                  }}
                  className="flex-1 h-9 px-2 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs min-w-0"
                  aria-label="Grade English"
                />
                <input
                  type="text"
                  dir="rtl"
                  value={rule.gradeUr}
                  onChange={(e) => {
                    const copy = [...rules];
                    copy[idx] = { ...copy[idx], gradeUr: e.target.value };
                    setRules(copy);
                  }}
                  className="w-20 sm:w-24 h-9 px-2 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs font-urdu-tight shrink-0"
                  aria-label="Grade Urdu"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="w-4 h-4 accent-[#0b4ca6]"
            />
            <span>Make session publicly visible for result searches</span>
          </label>
          <button
            type="submit"
            disabled={saving}
            className="jmb-btn-primary inline-flex items-center gap-1.5 px-5 py-2 rounded-lg text-xs font-bold cursor-pointer"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            Save Session
          </button>
        </div>
      </form>

      <div className="w-full max-w-full overflow-x-auto rounded-xl border border-sky-200 dark:border-cyan-400/30">
        <table className="w-full text-xs">
          <thead className="bg-[#062d6e] text-[#ffe799] text-left">
            <tr>
              <th className="p-3">Year</th>
              <th className="p-3">Session</th>
              <th className="p-3">Urdu</th>
              <th className="p-3">Pass %</th>
              <th className="p-3">Public</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sky-200/70 dark:divide-cyan-400/20 bg-white/85 dark:bg-[#072458]/80">
            {sessions.map((s) => (
              <tr key={s.id}>
                <td className="p-3 font-mono-num font-bold">{s.year}</td>
                <td className="p-3 font-semibold">{s.sessionName}</td>
                <td dir="rtl" className="p-3 font-urdu-tight text-sm">{s.sessionNameUr}</td>
                <td className="p-3 font-mono-num">{s.passingPercentage}%</td>
                <td className="p-3 font-semibold">{s.isPublished ? 'Published' : 'Hidden'}</td>
                <td className="p-3 text-right space-x-2 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => togglePublish(s)}
                    className="px-2.5 py-1 rounded bg-[#0b4ca6] text-white font-semibold cursor-pointer"
                  >
                    {s.isPublished ? 'Hide' : 'Publish'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteDocumentByPath('examination_sessions', s.id);
                      notify('Session deleted.');
                      await onRefresh();
                    }}
                    className="px-2 py-1 rounded bg-red-600/90 text-white cursor-pointer"
                    aria-label="Delete session"
                  >
                    <Trash2 className="w-3.5 h-3.5 inline" />
                  </button>
                </td>
              </tr>
            ))}
            {sessions.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center opacity-70">
                  No examination sessions created yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ClassesSubjectsTab({
  classes,
  subjects,
  onRefresh,
  notify,
}: CommonTabProps & { classes: ClassDegree[]; subjects: Subject[] }) {
  const [clsCode, setClsCode] = useState('');
  const [clsName, setClsName] = useState('');
  const [clsNameUr, setClsNameUr] = useState('');
  const [clsPass, setClsPass] = useState(33);
  const [clsOrder, setClsOrder] = useState(classes.length + 1);

  const [subClassId, setSubClassId] = useState(classes[0]?.id || '');
  const [subName, setSubName] = useState('');
  const [subNameUr, setSubNameUr] = useState('');
  const [subMax, setSubMax] = useState(100);
  const [subPass, setSubPass] = useState(33);
  const [subOpt, setSubOpt] = useState(false);

  const handleAddClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clsCode.trim() || !clsName.trim() || !clsNameUr.trim()) {
      notify('Code, English name, and Urdu name are required.', true);
      return;
    }
    try {
      const id = await saveClassDegree({
        code: clsCode,
        name: clsName,
        nameUr: clsNameUr,
        order: clsOrder,
        defaultPassingMarks: clsPass,
      });
      setSubClassId(id);
      setClsCode('');
      setClsName('');
      setClsNameUr('');
      notify('Class / Degree added.');
      await onRefresh();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error saving class.', true);
    }
  };

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    const cid = subClassId || classes[0]?.id || '';
    if (!cid || !subName.trim() || !subNameUr.trim()) {
      notify('Select a class and enter subject names in English & Urdu.', true);
      return;
    }
    try {
      await saveSubject({
        classId: cid,
        name: subName,
        nameUr: subNameUr,
        maxMarks: subMax,
        passingMarks: subPass,
        isOptional: subOpt,
        order: subjects.filter((s) => s.classId === cid).length + 1,
      });
      setSubName('');
      setSubNameUr('');
      notify('Subject added.');
      await onRefresh();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error saving subject.', true);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onSubmit={handleAddClass} className="rounded-xl bg-white/90 dark:bg-[#072863]/80 border border-sky-200 dark:border-cyan-400/35 p-3.5 sm:p-5 space-y-3">
          <h3 className="text-base font-bold text-[#072a66] dark:text-[#ffe799]">
            Add Class / Degree
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Code (e.g. DN1)"
              value={clsCode}
              onChange={(e) => setClsCode(e.target.value)}
              className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs"
            />
            <input
              type="number"
              placeholder="Order"
              value={clsOrder}
              onChange={(e) => setClsOrder(Number(e.target.value))}
              className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs font-mono-num"
            />
            <input
              type="text"
              placeholder="Class Name (e.g. Dars-e-Nizami)"
              value={clsName}
              onChange={(e) => setClsName(e.target.value)}
              className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs sm:col-span-2"
            />
            <input
              type="text"
              dir="rtl"
              placeholder="جماعت کا نام (مثلاً درس نظامی)"
              value={clsNameUr}
              onChange={(e) => setClsNameUr(e.target.value)}
              className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs font-urdu-tight"
            />
            <input
              type="number"
              placeholder="Default Pass Marks"
              value={clsPass}
              onChange={(e) => setClsPass(Number(e.target.value))}
              className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs font-mono-num"
            />
          </div>
          <button type="submit" className="jmb-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> Add Class
          </button>
        </form>

        <form onSubmit={handleAddSubject} className="rounded-xl bg-white/90 dark:bg-[#072863]/80 border border-sky-200 dark:border-cyan-400/35 p-3.5 sm:p-5 space-y-3">
          <h3 className="text-base font-bold text-[#072a66] dark:text-[#ffe799]">
            Add Subject to Class
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={subClassId || classes[0]?.id || ''}
              onChange={(e) => setSubClassId(e.target.value)}
              className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs sm:col-span-2"
            >
              <option value="">Select Class</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.nameUr})
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Subject Name (EN)"
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs"
            />
            <input
              type="text"
              dir="rtl"
              placeholder="مضمون (مثلاً قرآن مجید)"
              value={subNameUr}
              onChange={(e) => setSubNameUr(e.target.value)}
              className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs font-urdu-tight"
            />
            <input
              type="number"
              placeholder="Max Marks"
              value={subMax}
              onChange={(e) => setSubMax(Number(e.target.value))}
              className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs font-mono-num"
            />
            <input
              type="number"
              placeholder="Passing Marks"
              value={subPass}
              onChange={(e) => setSubPass(Number(e.target.value))}
              className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs font-mono-num"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={subOpt}
                onChange={(e) => setSubOpt(e.target.checked)}
                className="w-4 h-4 accent-[#0b4ca6]"
              />
              <span>Optional Subject</span>
            </label>
            <button type="submit" className="jmb-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Add Subject
            </button>
          </div>
        </form>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="w-full max-w-full overflow-x-auto rounded-xl border border-sky-200 dark:border-cyan-400/30">
          <table className="w-full text-xs">
            <thead className="bg-[#062d6e] text-[#ffe799] text-left">
              <tr>
                <th className="p-2.5">Code</th>
                <th className="p-2.5">Class Name</th>
                <th className="p-2.5">Urdu</th>
                <th className="p-2.5 text-right">Del</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-200/70 dark:divide-cyan-400/20 bg-white/85 dark:bg-[#072458]/80">
              {classes.map((c) => (
                <tr key={c.id}>
                  <td className="p-2.5 font-mono-num font-bold">{c.code}</td>
                  <td className="p-2.5 font-semibold">{c.name}</td>
                  <td dir="rtl" className="p-2.5 font-urdu-tight">{c.nameUr}</td>
                  <td className="p-2.5 text-right">
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteDocumentByPath('classes', c.id);
                        notify('Class removed.');
                        await onRefresh();
                      }}
                      className="text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="w-full max-w-full overflow-x-auto rounded-xl border border-sky-200 dark:border-cyan-400/30">
          <table className="w-full text-xs">
            <thead className="bg-[#062d6e] text-[#ffe799] text-left">
              <tr>
                <th className="p-2.5">Subject</th>
                <th className="p-2.5">Class</th>
                <th className="p-2.5 text-right">Max/Pass</th>
                <th className="p-2.5 text-right">Del</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-200/70 dark:divide-cyan-400/20 bg-white/85 dark:bg-[#072458]/80">
              {subjects.map((sub) => {
                const cls = classes.find((c) => c.id === sub.classId);
                return (
                  <tr key={sub.id}>
                    <td className="p-2.5">
                      <span className="font-semibold block">{sub.name}</span>
                      <span dir="rtl" className="font-urdu-tight opacity-80">{sub.nameUr}</span>
                    </td>
                    <td className="p-2.5">{cls?.name || sub.classId}</td>
                    <td className="p-2.5 text-right font-mono-num">
                      {sub.maxMarks}/{sub.passingMarks}
                    </td>
                    <td className="p-2.5 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteDocumentByPath('subjects', sub.id);
                          notify('Subject removed.');
                          await onRefresh();
                        }}
                        className="text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function StudentsRegistrationsTab({
  students,
  registrations,
  classes,
  settings,
  onRefresh,
  notify,
}: CommonTabProps & {
  students: Student[];
  registrations: RegistrationRecord[];
  classes: ClassDegree[];
  settings: PortalSettings;
}) {
  const [studentName, setStudentName] = useState('');
  const [studentNameUr, setStudentNameUr] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [fatherNameUr, setFatherNameUr] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('2008-01-01');
  const [district, setDistrict] = useState('');
  const [districtUr, setDistrictUr] = useState('');
  const [classId, setClassId] = useState(classes[0]?.id || '');
  const [year, setYear] = useState(new Date().getFullYear());
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const cid = classId || classes[0]?.id || '';
    if (!studentName.trim() || !fatherName.trim() || !cid || !district.trim()) {
      notify('Student Name, Father Name, District, and Class are required.', true);
      return;
    }
    setSaving(true);
    try {
      const created = await createStudentWithAutoReg({
        studentName,
        studentNameUr: studentNameUr.trim() || studentName,
        fatherName,
        fatherNameUr: fatherNameUr.trim() || fatherName,
        dateOfBirth,
        district,
        districtUr: districtUr.trim() || district,
        classId: cid,
        year,
        contactPhone: phone,
      });
      notify(`Registered successfully! Permanent Reg No: ${created.registrationNumber}`);
      setStudentName('');
      setStudentNameUr('');
      setFatherName('');
      setFatherNameUr('');
      setDistrict('');
      setDistrictUr('');
      setPhone('');
      await onRefresh();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to register student.', true);
    } finally {
      setSaving(false);
    }
  };

  const nextPreview = `${settings.regFormatPrefix}-${year}-${String(settings.nextRegSeq).padStart(
    settings.regSeqPadding,
    '0'
  )}`;

  return (
    <div className="space-y-6">
      <form onSubmit={handleRegister} className="rounded-xl bg-white/90 dark:bg-[#072863]/80 border border-sky-200 dark:border-cyan-400/35 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#072a66] dark:text-[#ffe799]">
            Register Student (Auto Permanent Registration Number)
          </h3>
          <span className="font-mono-num text-xs font-bold text-[#0b4b9e] dark:text-cyan-300">
            Next Auto ID: {nextPreview}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            placeholder="Student Name (EN)"
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs"
          />
          <input
            type="text"
            dir="rtl"
            placeholder="طالب علم کا نام"
            value={studentNameUr}
            onChange={(e) => setStudentNameUr(e.target.value)}
            className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs font-urdu-tight"
          />
          <input
            type="text"
            placeholder="Father's Name (EN)"
            value={fatherName}
            onChange={(e) => setFatherName(e.target.value)}
            className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs"
          />
          <input
            type="text"
            dir="rtl"
            placeholder="والد کا نام"
            value={fatherNameUr}
            onChange={(e) => setFatherNameUr(e.target.value)}
            className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs font-urdu-tight"
          />
          <input
            type="date"
            value={dateOfBirth}
            onChange={(e) => setDateOfBirth(e.target.value)}
            className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs font-mono-num"
          />
          <input
            type="text"
            placeholder="District (EN)"
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs"
          />
          <input
            type="text"
            dir="rtl"
            placeholder="ضلع"
            value={districtUr}
            onChange={(e) => setDistrictUr(e.target.value)}
            className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs font-urdu-tight"
          />
          <select
            value={classId || classes[0]?.id || ''}
            onChange={(e) => setClassId(e.target.value)}
            className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs"
          >
            <option value="">Select Class</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            placeholder="Registration Year"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs font-mono-num"
          />
          <input
            type="text"
            placeholder="Contact Phone (Private)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs font-mono-num"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="jmb-btn-gold inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-bold cursor-pointer"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
          Register Student & Generate Reg No.
        </button>
      </form>

      <div className="w-full max-w-full overflow-x-auto rounded-xl border border-sky-200 dark:border-cyan-400/30">
        <table className="w-full text-xs">
          <thead className="bg-[#062d6e] text-[#ffe799] text-left">
            <tr>
              <th className="p-3">Reg Number</th>
              <th className="p-3">Student</th>
              <th className="p-3">Father</th>
              <th className="p-3">DOB</th>
              <th className="p-3">District</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sky-200/70 dark:divide-cyan-400/20 bg-white/85 dark:bg-[#072458]/80">
            {students.map((s) => {
              const reg = registrations.find((r) => r.registrationNumber === s.registrationNumber);
              return (
                <tr key={s.id}>
                  <td className="p-3 font-mono-num font-bold text-[#0b4b9e] dark:text-[#ffe073]">
                    {s.registrationNumber}
                  </td>
                  <td className="p-3">
                    <span className="font-semibold block">{s.studentName}</span>
                    <span dir="rtl" className="font-urdu-tight opacity-80">{s.studentNameUr}</span>
                  </td>
                  <td className="p-3">{s.fatherName}</td>
                  <td className="p-3 font-mono-num">{s.dateOfBirth}</td>
                  <td className="p-3">{s.district}</td>
                  <td className="p-3 font-semibold">{reg?.status || 'active'}</td>
                </tr>
              );
            })}
            {students.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center opacity-70">
                  No students registered yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function EntriesRollTab({
  students,
  sessions,
  classes,
  entries,
  settings,
  onRefresh,
  notify,
}: CommonTabProps & {
  students: Student[];
  sessions: ExaminationSession[];
  classes: ClassDegree[];
  entries: ExaminationEntry[];
  settings: PortalSettings;
}) {
  const [studentId, setStudentId] = useState(students[0]?.id || '');
  const [sessionId, setSessionId] = useState(sessions[0]?.id || '');
  const [classId, setClassId] = useState(classes[0]?.id || '');
  const [customRoll, setCustomRoll] = useState('');
  const [center, setCenter] = useState('');
  const [centerUr, setCenterUr] = useState('');
  const [saving, setSaving] = useState(false);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => s.id === (studentId || students[0]?.id));
    const sess = sessions.find((s) => s.id === (sessionId || sessions[0]?.id));
    const cid = classId || stu?.classId || classes[0]?.id || '';
    if (!stu || !sess || !cid) {
      notify('Select a student, examination session, and class.', true);
      return;
    }
    setSaving(true);
    try {
      const assigned = await createExaminationEntryWithAutoRoll({
        student: stu,
        session: sess,
        classId: cid,
        customRollNumber: customRoll,
        examCenter: center,
        examCenterUr: centerUr,
      });
      notify(`Assigned unique Roll Number ${assigned.rollNumber} to ${stu.studentName}`);
      setCustomRoll('');
      await onRefresh();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to assign roll number.', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleAssign} className="rounded-xl bg-white/90 dark:bg-[#072863]/80 border border-sky-200 dark:border-cyan-400/35 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#072a66] dark:text-[#ffe799]">
            Assign Examination Roll Number
          </h3>
          <span className="font-mono-num text-xs font-bold text-[#0b4b9e] dark:text-cyan-300">
            Next Auto Roll: {settings.nextRollSeq}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <select
            value={studentId || students[0]?.id || ''}
            onChange={(e) => setStudentId(e.target.value)}
            className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs"
          >
            <option value="">Select Student</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.registrationNumber} — {s.studentName}
              </option>
            ))}
          </select>
          <select
            value={sessionId || sessions[0]?.id || ''}
            onChange={(e) => setSessionId(e.target.value)}
            className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs"
          >
            <option value="">Select Session</option>
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.year} — {s.sessionName}
              </option>
            ))}
          </select>
          <select
            value={classId || classes[0]?.id || ''}
            onChange={(e) => setClassId(e.target.value)}
            className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs"
          >
            <option value="">Select Class</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Custom Roll No. (leave blank for auto)"
            value={customRoll}
            onChange={(e) => setCustomRoll(e.target.value)}
            className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs font-mono-num"
          />
          <input
            type="text"
            placeholder="Exam Centre (EN, optional)"
            value={center}
            onChange={(e) => setCenter(e.target.value)}
            className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs"
          />
          <input
            type="text"
            dir="rtl"
            placeholder="امتحانی مرکز (اختیاری)"
            value={centerUr}
            onChange={(e) => setCenterUr(e.target.value)}
            className="h-10 px-3 rounded-lg bg-white dark:bg-[#0a3682] border border-sky-300 text-xs font-urdu-tight"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="jmb-btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-bold cursor-pointer"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
          Assign Roll Number
        </button>
      </form>

      <div className="w-full max-w-full overflow-x-auto rounded-xl border border-sky-200 dark:border-cyan-400/30">
        <table className="w-full text-xs">
          <thead className="bg-[#062d6e] text-[#ffe799] text-left">
            <tr>
              <th className="p-3">Roll No.</th>
              <th className="p-3">Reg Number</th>
              <th className="p-3">Year</th>
              <th className="p-3">Class</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sky-200/70 dark:divide-cyan-400/20 bg-white/85 dark:bg-[#072458]/80">
            {entries.map((e) => {
              const cls = classes.find((c) => c.id === e.classId);
              return (
                <tr key={e.id}>
                  <td className="p-3 font-mono-num font-bold text-[#0b4b9e] dark:text-[#ffe073]">
                    {e.rollNumber}
                  </td>
                  <td className="p-3 font-mono-num">{e.registrationNumber}</td>
                  <td className="p-3 font-mono-num">{e.year}</td>
                  <td className="p-3">{cls?.name || e.classId}</td>
                  <td className="p-3 font-semibold capitalize">{e.status.replace('_', ' ')}</td>
                </tr>
              );
            })}
            {entries.length === 0 && (
              <tr>
                <td colSpan={5} className="p-6 text-center opacity-70">
                  No roll number entries assigned yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
