import type { GradeRule, SubjectMark } from '../types/portal';

export const DEFAULT_GRADE_RULES: GradeRule[] = [
  { minPercentage: 80, grade: 'First Division (Mumtaz)', gradeUr: 'اول (ممتاز)' },
  { minPercentage: 60, grade: 'First Division', gradeUr: 'اول' },
  { minPercentage: 45, grade: 'Second Division', gradeUr: 'دوم' },
  { minPercentage: 33, grade: 'Third Division', gradeUr: 'سوم' },
  { minPercentage: 0, grade: 'Fail', gradeUr: 'ناکام' },
];

export function sanitizeId(raw: string): string {
  return raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 120);
}

export function normalizeTextForHash(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function buildResultDocId(sessionId: string, classId: string, rollNumber: string): string {
  return `${sanitizeId(sessionId)}_${sanitizeId(classId)}_${sanitizeId(rollNumber)}`;
}

export function formatRegistrationNumber(prefix: string, year: number, seq: number, padding: number): string {
  const cleanPrefix = prefix.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '') || 'JMB';
  const padded = String(seq).padStart(Math.max(1, Math.min(10, padding)), '0');
  return `${cleanPrefix}-${year}-${padded}`;
}

export function generateVerificationCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const arr = new Uint8Array(10);
  crypto.getRandomValues(arr);
  let code = '';
  for (let i = 0; i < arr.length; i++) {
    code += chars[arr[i] % chars.length];
  }
  return `JMB-${code.slice(0, 5)}-${code.slice(5, 10)}`;
}

export async function computeTraceHash(params: {
  year: number;
  sessionId: string;
  classId: string;
  studentName: string;
  fatherName: string;
  dateOfBirth: string;
}): Promise<string> {
  const payload = [
    String(params.year).trim(),
    normalizeTextForHash(params.sessionId),
    normalizeTextForHash(params.classId),
    normalizeTextForHash(params.studentName),
    normalizeTextForHash(params.fatherName),
    params.dateOfBirth.trim(),
  ].join('|');

  const encoder = new TextEncoder();
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(payload));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export interface CalculatedResult {
  subjects: SubjectMark[];
  totalMaxMarks: number;
  totalObtainedMarks: number;
  overallPercentage: number;
  grade: string;
  gradeUr: string;
  status: 'PASS' | 'FAIL';
}

export function calculateResult(
  rawSubjects: Array<{
    subjectId: string;
    name: string;
    nameUr: string;
    maxMarks: number;
    passingMarks: number;
    obtainedMarks: number;
    isOptional: boolean;
  }>,
  gradeRules: GradeRule[],
  passingPercentage: number
): CalculatedResult {
  const subjects: SubjectMark[] = rawSubjects.map((s) => {
    const max = Math.max(1, Number(s.maxMarks) || 100);
    const obtained = Math.max(0, Math.min(max, Number(s.obtainedMarks) || 0));
    const passMark = Math.max(0, Number(s.passingMarks) || 0);
    const pct = Number(((obtained / max) * 100).toFixed(2));
    const passed = obtained >= passMark;
    return {
      subjectId: s.subjectId,
      name: s.name,
      nameUr: s.nameUr,
      maxMarks: max,
      passingMarks: passMark,
      obtainedMarks: obtained,
      percentage: pct,
      isOptional: Boolean(s.isOptional),
      passed,
    };
  });

  const countedSubjects = subjects.filter((s) => !s.isOptional);
  const totalPool = countedSubjects.length > 0 ? countedSubjects : subjects;

  const totalMaxMarks = totalPool.reduce((sum, s) => sum + s.maxMarks, 0);
  const totalObtainedMarks = totalPool.reduce((sum, s) => sum + s.obtainedMarks, 0);
  const overallPercentage =
    totalMaxMarks > 0 ? Number(((totalObtainedMarks / totalMaxMarks) * 100).toFixed(2)) : 0;

  const failedMandatory = countedSubjects.some((s) => !s.passed);
  const status: 'PASS' | 'FAIL' =
    !failedMandatory && overallPercentage >= passingPercentage && totalMaxMarks > 0 ? 'PASS' : 'FAIL';

  const sortedRules = [...(gradeRules.length > 0 ? gradeRules : DEFAULT_GRADE_RULES)].sort(
    (a, b) => b.minPercentage - a.minPercentage
  );

  let grade = status === 'PASS' ? 'Pass' : 'Fail';
  let gradeUr = status === 'PASS' ? 'پاس' : 'ناکام';

  if (status === 'PASS') {
    const match = sortedRules.find((r) => overallPercentage >= r.minPercentage);
    if (match) {
      grade = match.grade;
      gradeUr = match.gradeUr;
    }
  } else {
    const failRule = sortedRules.find((r) => r.minPercentage === 0);
    if (failRule) {
      grade = failRule.grade;
      gradeUr = failRule.gradeUr;
    }
  }

  return {
    subjects,
    totalMaxMarks,
    totalObtainedMarks,
    overallPercentage,
    grade,
    gradeUr,
    status,
  };
}
