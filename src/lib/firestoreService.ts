import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  writeBatch,
  runTransaction,
} from 'firebase/firestore/lite';
import {
  db,
  auth,
  handleFirestoreError,
  OperationType,
  BOOTSTRAP_ADMIN_EMAIL,
} from './firebase';
import {
  buildResultDocId,
  computeTraceHash,
  formatRegistrationNumber,
  generateVerificationCode,
  sanitizeId,
  calculateResult,
} from './calculations';
import type {
  PortalSettings,
  ExaminationSession,
  ClassDegree,
  Subject,
  Student,
  RegistrationRecord,
  ExaminationEntry,
  ResultRecord,
  TraceIndexRecord,
  VerificationRecord,
  GazetteRecord,
  PositionHolderRecord,
  NoticeRecord,
  AuditLogRecord,
  AdminUserRecord,
  GradeRule,
} from '../types/portal';

export const DEFAULT_SETTINGS: PortalSettings = {
  siteName: 'JMB Results',
  institutionEn: 'Jamiah Muhammadia Badaria',
  institutionUr: 'جامعہ محمدیہ بدریہ',
  tagline: 'علم، عمل، اصلاح',
  regFormatPrefix: 'JMB',
  regSeqPadding: 6,
  nextRegSeq: 1,
  nextRollSeq: 1001,
  contactEmail: '',
  contactPhone: '',
  address: '',
  addressUr: '',
  principalName: '',
  principalSignatureUrl: '',
  teacherSignatureUrl: '',
  customCrestUrl: '',
};

export async function checkIsAdmin(uid: string | undefined, email: string | null | undefined, emailVerified: boolean): Promise<boolean> {
  if (!uid || !emailVerified) return false;
  if (email && email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists() && snap.data()?.active === true;
  } catch {
    return false;
  }
}

export async function logAudit(action: string, entity: string, entityId: string, details: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const id = `log_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  try {
    await setDoc(doc(db, 'audit_logs', id), {
      id,
      actorUid: user.uid,
      actorEmail: user.email || 'unknown',
      action: action.slice(0, 80),
      entity: entity.slice(0, 60),
      entityId: entityId.slice(0, 180),
      details: details.slice(0, 1000),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Audit log write warning:', err);
  }
}

// ------------------------------------------------------------------
// Public Reads
// ------------------------------------------------------------------
export async function fetchPortalSettings(): Promise<PortalSettings> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'portal'));
    if (snap.exists()) {
      return { ...DEFAULT_SETTINGS, ...(snap.data() as PortalSettings) };
    }
    return DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function fetchPublishedSessions(): Promise<ExaminationSession[]> {
  try {
    const q = query(
      collection(db, 'examination_sessions'),
      where('isPublished', '==', true),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as ExaminationSession)
      .sort((a, b) => b.year - a.year || a.sessionName.localeCompare(b.sessionName));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'examination_sessions');
  }
}

export async function fetchClasses(): Promise<ClassDegree[]> {
  try {
    const q = query(collection(db, 'classes'), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as ClassDegree)
      .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'classes');
  }
}

export async function fetchSubjectsByClass(classId?: string): Promise<Subject[]> {
  try {
    const q = classId
      ? query(collection(db, 'subjects'), where('classId', '==', classId), limit(100))
      : query(collection(db, 'subjects'), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Subject)
      .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'subjects');
  }
}

export async function lookupPublishedResult(params: {
  sessionId: string;
  classId: string;
  rollNumber: string;
  year?: number;
}): Promise<ResultRecord | null> {
  const docId = buildResultDocId(params.sessionId, params.classId, params.rollNumber);
  try {
    const snap = await getDoc(doc(db, 'results', docId));
    if (snap.exists()) {
      const data = snap.data() as ResultRecord;
      if (data.isPublished && (!params.year || data.year === params.year)) {
        return data;
      }
      return null;
    }
    // Fallback query strictly scoped to isPublished == true
    const q = query(
      collection(db, 'results'),
      where('isPublished', '==', true),
      where('sessionId', '==', params.sessionId),
      where('classId', '==', params.classId),
      where('rollNumber', '==', params.rollNumber.trim()),
      limit(1)
    );
    const qs = await getDocs(q);
    if (qs.empty) return null;
    const found = qs.docs[0].data() as ResultRecord;
    if (params.year && found.year !== params.year) return null;
    return found;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('permission') || msg.includes('PERMISSION_DENIED')) {
      return null;
    }
    handleFirestoreError(err, OperationType.GET, `results/${docId}`);
  }
}

export async function searchPublishedResultsByRoll(rollNumber: string): Promise<ResultRecord[]> {
  try {
    const q = query(
      collection(db, 'results'),
      where('isPublished', '==', true),
      where('rollNumber', '==', rollNumber.trim()),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ResultRecord).sort((a, b) => b.year - a.year);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'results');
  }
}

export async function searchPublishedResultsByRegistration(registrationNumber: string): Promise<ResultRecord[]> {
  try {
    const q = query(
      collection(db, 'results'),
      where('isPublished', '==', true),
      where('registrationNumber', '==', registrationNumber.trim().toUpperCase()),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ResultRecord).sort((a, b) => b.year - a.year);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'results');
  }
}

export async function fetchPublishedResultsHistory(params: {
  year?: number;
  sessionId?: string;
  classId?: string;
  rollNumber?: string;
}): Promise<ResultRecord[]> {
  try {
    const constraints = [where('isPublished', '==', true)];
    if (params.sessionId) constraints.push(where('sessionId', '==', params.sessionId));
    if (params.classId) constraints.push(where('classId', '==', params.classId));
    if (params.year) constraints.push(where('year', '==', params.year));
    if (params.rollNumber && params.rollNumber.trim()) {
      constraints.push(where('rollNumber', '==', params.rollNumber.trim()));
    }
    const q = query(collection(db, 'results'), ...constraints, limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as ResultRecord)
      .sort((a, b) => b.year - a.year || a.rollNumber.localeCompare(b.rollNumber));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'results');
  }
}

export async function traceStudentRecord(params: {
  year: number;
  sessionId: string;
  classId: string;
  studentName: string;
  fatherName: string;
  dateOfBirth: string;
}): Promise<TraceIndexRecord | null> {
  const hash = await computeTraceHash(params);
  try {
    const snap = await getDoc(doc(db, 'trace_index', hash));
    if (!snap.exists()) return null;
    const data = snap.data() as TraceIndexRecord;
    return data.isPublished ? data : null;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('permission') || msg.includes('PERMISSION_DENIED')) {
      return null;
    }
    handleFirestoreError(err, OperationType.GET, `trace_index/${hash}`);
  }
}

export async function verifyResultByCode(code: string): Promise<VerificationRecord | null> {
  const clean = code.trim().toUpperCase();
  if (!/^[A-Z0-9_-]{4,80}$/.test(clean)) return null;
  try {
    const snap = await getDoc(doc(db, 'result_verifications', clean));
    if (!snap.exists()) return null;
    const data = snap.data() as VerificationRecord;
    return data.isPublished ? data : null;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('permission') || msg.includes('PERMISSION_DENIED')) {
      return null;
    }
    handleFirestoreError(err, OperationType.GET, `result_verifications/${clean}`);
  }
}

export async function fetchPublishedNotices(): Promise<NoticeRecord[]> {
  try {
    const q = query(collection(db, 'notices'), where('isPublished', '==', true), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as NoticeRecord).sort((a, b) => {
      const ta = a.publishedAt?.toMillis?.() ?? a.createdAt?.toMillis?.() ?? 0;
      const tb = b.publishedAt?.toMillis?.() ?? b.createdAt?.toMillis?.() ?? 0;
      return tb - ta;
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'notices');
  }
}

export async function fetchPublishedPositionHolders(): Promise<PositionHolderRecord[]> {
  try {
    const q = query(collection(db, 'position_holders'), where('isPublished', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as PositionHolderRecord)
      .sort((a, b) => b.year - a.year || a.position - b.position);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'position_holders');
  }
}

export async function fetchPublishedGazettes(): Promise<GazetteRecord[]> {
  try {
    const q = query(collection(db, 'gazettes'), where('isPublished', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as GazetteRecord)
      .sort((a, b) => b.year - a.year || a.title.localeCompare(b.title));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'gazettes');
  }
}

export async function fetchPublishedResultById(resultId: string): Promise<ResultRecord | null> {
  try {
    const snap = await getDoc(doc(db, 'results', resultId));
    if (!snap.exists()) return null;
    const data = snap.data() as ResultRecord;
    return data.isPublished ? data : null;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('permission') || msg.includes('PERMISSION_DENIED')) {
      return null;
    }
    handleFirestoreError(err, OperationType.GET, `results/${resultId}`);
  }
}

// ------------------------------------------------------------------
// Admin Reads
// ------------------------------------------------------------------
export async function adminFetchAllCollection<T>(name: string, maxDocs = 200): Promise<T[]> {
  try {
    const q = query(collection(db, name), limit(maxDocs));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as T);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, name);
  }
}

export async function adminFetchAuditLogs(): Promise<AuditLogRecord[]> {
  try {
    const q = query(collection(db, 'audit_logs'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AuditLogRecord);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'audit_logs');
  }
}

// ------------------------------------------------------------------
// Admin Writes
// ------------------------------------------------------------------
export async function savePortalSettings(settings: PortalSettings): Promise<void> {
  const ref = doc(db, 'settings', 'portal');
  try {
    const payload = {
      siteName: settings.siteName.trim().slice(0, 80) || 'JMB Results',
      institutionEn: settings.institutionEn.trim().slice(0, 120) || 'Jamiah Muhammadia Badaria',
      institutionUr: settings.institutionUr.trim().slice(0, 120) || 'جامعہ محمدیہ بدریہ',
      tagline: 'علم، عمل، اصلاح', // Strictly locked official tagline
      regFormatPrefix: settings.regFormatPrefix.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 20) || 'JMB',
      regSeqPadding: Math.max(1, Math.min(10, Number(settings.regSeqPadding) || 6)),
      nextRegSeq: Math.max(1, Number(settings.nextRegSeq) || 1),
      nextRollSeq: Math.max(1, Number(settings.nextRollSeq) || 1001),
      contactEmail: (settings.contactEmail || '').slice(0, 200),
      contactPhone: (settings.contactPhone || '').slice(0, 60),
      address: (settings.address || '').slice(0, 300),
      addressUr: (settings.addressUr || '').slice(0, 300),
      principalName: (settings.principalName || '').slice(0, 120),
      principalSignatureUrl: (settings.principalSignatureUrl || '').slice(0, 500),
      teacherSignatureUrl: (settings.teacherSignatureUrl || '').slice(0, 500),
      customCrestUrl: (settings.customCrestUrl || '').slice(0, 500),
      updatedAt: serverTimestamp(),
    };
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, payload);
    }
    await logAudit('UPDATE', 'settings', 'portal', `Updated portal settings (prefix ${payload.regFormatPrefix})`);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/portal');
  }
}

export async function saveSession(data: {
  id?: string;
  year: number;
  sessionName: string;
  sessionNameUr: string;
  passingPercentage: number;
  gradeRules: GradeRule[];
  isActive: boolean;
  isPublished: boolean;
}): Promise<string> {
  const id = data.id ? sanitizeId(data.id) : sanitizeId(`sess_${data.year}_${data.sessionName}`);
  const ref = doc(db, 'examination_sessions', id);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        year: Number(data.year),
        sessionName: data.sessionName.trim().slice(0, 120),
        sessionNameUr: data.sessionNameUr.trim().slice(0, 120),
        passingPercentage: Math.max(0, Math.min(100, Number(data.passingPercentage))),
        gradeRules: data.gradeRules.slice(0, 20),
        isActive: Boolean(data.isActive),
        isPublished: Boolean(data.isPublished),
        updatedAt: serverTimestamp(),
      });
      await logAudit('UPDATE', 'examination_sessions', id, `Updated session ${data.sessionName} (${data.year})`);
    } else {
      await setDoc(ref, {
        id,
        year: Number(data.year),
        sessionName: data.sessionName.trim().slice(0, 120),
        sessionNameUr: data.sessionNameUr.trim().slice(0, 120),
        passingPercentage: Math.max(0, Math.min(100, Number(data.passingPercentage))),
        gradeRules: data.gradeRules.slice(0, 20),
        isActive: Boolean(data.isActive),
        isPublished: Boolean(data.isPublished),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logAudit('CREATE', 'examination_sessions', id, `Created session ${data.sessionName} (${data.year})`);
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `examination_sessions/${id}`);
  }
}

export async function saveClassDegree(data: {
  id?: string;
  code: string;
  name: string;
  nameUr: string;
  order: number;
  defaultPassingMarks: number;
}): Promise<string> {
  const id = data.id ? sanitizeId(data.id) : sanitizeId(`cls_${data.code}_${data.name}`);
  const ref = doc(db, 'classes', id);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        code: data.code.trim().slice(0, 40),
        name: data.name.trim().slice(0, 120),
        nameUr: data.nameUr.trim().slice(0, 120),
        order: Number(data.order) || 1,
        defaultPassingMarks: Number(data.defaultPassingMarks) || 33,
        updatedAt: serverTimestamp(),
      });
      await logAudit('UPDATE', 'classes', id, `Updated class ${data.name}`);
    } else {
      await setDoc(ref, {
        id,
        code: data.code.trim().slice(0, 40),
        name: data.name.trim().slice(0, 120),
        nameUr: data.nameUr.trim().slice(0, 120),
        order: Number(data.order) || 1,
        defaultPassingMarks: Number(data.defaultPassingMarks) || 33,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logAudit('CREATE', 'classes', id, `Created class ${data.name}`);
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `classes/${id}`);
  }
}

export async function saveSubject(data: {
  id?: string;
  classId: string;
  name: string;
  nameUr: string;
  maxMarks: number;
  passingMarks: number;
  isOptional: boolean;
  order: number;
}): Promise<string> {
  const id = data.id ? sanitizeId(data.id) : sanitizeId(`sub_${data.classId}_${data.name}_${Date.now().toString(36)}`);
  const ref = doc(db, 'subjects', id);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        classId: data.classId,
        name: data.name.trim().slice(0, 120),
        nameUr: data.nameUr.trim().slice(0, 120),
        maxMarks: Math.max(1, Number(data.maxMarks) || 100),
        passingMarks: Math.max(0, Number(data.passingMarks) || 33),
        isOptional: Boolean(data.isOptional),
        order: Number(data.order) || 1,
        updatedAt: serverTimestamp(),
      });
      await logAudit('UPDATE', 'subjects', id, `Updated subject ${data.name}`);
    } else {
      await setDoc(ref, {
        id,
        classId: data.classId,
        name: data.name.trim().slice(0, 120),
        nameUr: data.nameUr.trim().slice(0, 120),
        maxMarks: Math.max(1, Number(data.maxMarks) || 100),
        passingMarks: Math.max(0, Number(data.passingMarks) || 33),
        isOptional: Boolean(data.isOptional),
        order: Number(data.order) || 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logAudit('CREATE', 'subjects', id, `Created subject ${data.name}`);
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `subjects/${id}`);
  }
}

export async function createStudentWithAutoReg(data: {
  studentName: string;
  studentNameUr: string;
  fatherName: string;
  fatherNameUr: string;
  dateOfBirth: string;
  district: string;
  districtUr: string;
  classId: string;
  year: number;
  contactPhone?: string;
  address?: string;
}): Promise<{ studentId: string; registrationNumber: string }> {
  const studentId = `stu_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const settingsRef = doc(db, 'settings', 'portal');
  try {
    const registrationNumber = await runTransaction(db, async (tx) => {
      const sSnap = await tx.get(settingsRef);
      const current = sSnap.exists() ? (sSnap.data() as PortalSettings) : DEFAULT_SETTINGS;
      const seq = Number(current.nextRegSeq) || 1;
      const prefix = current.regFormatPrefix || 'JMB';
      const pad = current.regSeqPadding || 6;
      const regNum = formatRegistrationNumber(prefix, data.year, seq, pad);

      const regDocRef = doc(db, 'registrations', sanitizeId(regNum));
      const regSnap = await tx.get(regDocRef);
      if (regSnap.exists()) {
        throw new Error(`Registration number ${regNum} already exists. Please increment sequence in Website Settings.`);
      }

      const stuRef = doc(db, 'students', studentId);
      tx.set(stuRef, {
        id: studentId,
        registrationNumber: regNum,
        studentName: data.studentName.trim().slice(0, 120),
        studentNameUr: data.studentNameUr.trim().slice(0, 120),
        fatherName: data.fatherName.trim().slice(0, 120),
        fatherNameUr: data.fatherNameUr.trim().slice(0, 120),
        dateOfBirth: data.dateOfBirth.trim().slice(0, 20),
        district: data.district.trim().slice(0, 80),
        districtUr: data.districtUr.trim().slice(0, 80),
        classId: data.classId,
        contactPhone: (data.contactPhone || '').trim().slice(0, 40),
        address: (data.address || '').trim().slice(0, 300),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.set(regDocRef, {
        registrationNumber: regNum,
        studentId,
        studentName: data.studentName.trim().slice(0, 120),
        studentNameUr: data.studentNameUr.trim().slice(0, 120),
        fatherName: data.fatherName.trim().slice(0, 120),
        fatherNameUr: data.fatherNameUr.trim().slice(0, 120),
        classId: data.classId,
        year: Number(data.year),
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const nextSettings = {
        ...DEFAULT_SETTINGS,
        ...current,
        tagline: 'علم، عمل، اصلاح',
        nextRegSeq: seq + 1,
        updatedAt: serverTimestamp(),
      };
      if (sSnap.exists()) {
        tx.update(settingsRef, { nextRegSeq: seq + 1, updatedAt: serverTimestamp() });
      } else {
        tx.set(settingsRef, nextSettings);
      }

      return regNum;
    });

    await logAudit('CREATE', 'students', studentId, `Registered student ${data.studentName} as ${registrationNumber}`);
    return { studentId, registrationNumber };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'students');
  }
}

export async function createExaminationEntryWithAutoRoll(params: {
  student: Student;
  session: ExaminationSession;
  classId: string;
  customRollNumber?: string;
  examCenter?: string;
  examCenterUr?: string;
}): Promise<{ entryId: string; rollNumber: string }> {
  const settingsRef = doc(db, 'settings', 'portal');
  try {
    const result = await runTransaction(db, async (tx) => {
      const sSnap = await tx.get(settingsRef);
      const current = sSnap.exists() ? (sSnap.data() as PortalSettings) : DEFAULT_SETTINGS;
      const rollSeq = Number(current.nextRollSeq) || 1001;
      const rollNumber = (params.customRollNumber?.trim() || String(rollSeq)).slice(0, 40);

      const entryId = sanitizeId(`ent_${params.session.id}_${params.classId}_${rollNumber}`);
      const entryRef = doc(db, 'examination_entries', entryId);
      const existing = await tx.get(entryRef);
      if (existing.exists()) {
        throw new Error(`Roll number ${rollNumber} is already assigned in this session and class.`);
      }

      tx.set(entryRef, {
        id: entryId,
        studentId: params.student.id,
        registrationNumber: params.student.registrationNumber,
        sessionId: params.session.id,
        classId: params.classId,
        year: params.session.year,
        rollNumber,
        examCenter: (params.examCenter || '').trim().slice(0, 120),
        examCenterUr: (params.examCenterUr || '').trim().slice(0, 120),
        status: 'enrolled',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (!params.customRollNumber?.trim()) {
        if (sSnap.exists()) {
          tx.update(settingsRef, { nextRollSeq: rollSeq + 1, updatedAt: serverTimestamp() });
        } else {
          tx.set(settingsRef, {
            ...DEFAULT_SETTINGS,
            ...current,
            tagline: 'علم، عمل، اصلاح',
            nextRollSeq: rollSeq + 1,
            updatedAt: serverTimestamp(),
          });
        }
      }

      return { entryId, rollNumber };
    });

    await logAudit(
      'CREATE',
      'examination_entries',
      result.entryId,
      `Assigned roll ${result.rollNumber} to ${params.student.registrationNumber}`
    );
    return result;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'examination_entries');
  }
}

export async function saveCalculatedMarksResult(params: {
  entry: ExaminationEntry;
  student: Student;
  session: ExaminationSession;
  classInfo: ClassDegree;
  rawSubjects: Array<{
    subjectId: string;
    name: string;
    nameUr: string;
    maxMarks: number;
    passingMarks: number;
    obtainedMarks: number;
    isOptional: boolean;
  }>;
  publishNow: boolean;
}): Promise<ResultRecord> {
  const resultId = buildResultDocId(params.session.id, params.classInfo.id, params.entry.rollNumber);
  const calc = calculateResult(params.rawSubjects, params.session.gradeRules, params.session.passingPercentage);

  const traceHash = await computeTraceHash({
    year: params.session.year,
    sessionId: params.session.id,
    classId: params.classInfo.id,
    studentName: params.student.studentName,
    fatherName: params.student.fatherName,
    dateOfBirth: params.student.dateOfBirth,
  });

  try {
    const resRef = doc(db, 'results', resultId);
    const existingSnap = await getDoc(resRef);
    const existingData = existingSnap.exists() ? (existingSnap.data() as ResultRecord) : null;
    const verificationCode = existingData?.verificationCode || generateVerificationCode();

    const batch = writeBatch(db);
    const now = serverTimestamp();

    const resultPayload = {
      id: resultId,
      entryId: params.entry.id,
      studentId: params.student.id,
      registrationNumber: params.student.registrationNumber,
      rollNumber: params.entry.rollNumber,
      studentName: params.student.studentName,
      studentNameUr: params.student.studentNameUr,
      fatherName: params.student.fatherName,
      fatherNameUr: params.student.fatherNameUr,
      district: params.student.district,
      districtUr: params.student.districtUr,
      sessionId: params.session.id,
      sessionName: params.session.sessionName,
      sessionNameUr: params.session.sessionNameUr,
      year: params.session.year,
      classId: params.classInfo.id,
      className: params.classInfo.name,
      classNameUr: params.classInfo.nameUr,
      examCenter: params.entry.examCenter || '',
      examCenterUr: params.entry.examCenterUr || '',
      subjects: calc.subjects,
      totalMaxMarks: calc.totalMaxMarks,
      totalObtainedMarks: calc.totalObtainedMarks,
      overallPercentage: calc.overallPercentage,
      grade: calc.grade,
      gradeUr: calc.gradeUr,
      status: calc.status,
      verificationCode,
      isPublished: params.publishNow,
      publishedAt: params.publishNow ? now : existingData?.publishedAt || null,
      updatedAt: now,
    };

    if (existingSnap.exists()) {
      batch.update(resRef, resultPayload);
    } else {
      batch.set(resRef, { ...resultPayload, createdAt: now });
    }

    batch.set(
      doc(db, 'trace_index', traceHash),
      {
        traceHash,
        resultId,
        studentName: params.student.studentName,
        studentNameUr: params.student.studentNameUr,
        fatherName: params.student.fatherName,
        fatherNameUr: params.student.fatherNameUr,
        registrationNumber: params.student.registrationNumber,
        rollNumber: params.entry.rollNumber,
        className: params.classInfo.name,
        classNameUr: params.classInfo.nameUr,
        sessionName: params.session.sessionName,
        sessionNameUr: params.session.sessionNameUr,
        year: params.session.year,
        examCenter: params.entry.examCenter || '',
        status: calc.status,
        isPublished: params.publishNow,
        updatedAt: now,
      },
      { merge: false }
    );

    batch.set(
      doc(db, 'result_verifications', verificationCode),
      {
        verificationCode,
        resultId,
        studentName: params.student.studentName,
        studentNameUr: params.student.studentNameUr,
        fatherNameUr: params.student.fatherNameUr,
        registrationNumber: params.student.registrationNumber,
        rollNumber: params.entry.rollNumber,
        className: params.classInfo.name,
        classNameUr: params.classInfo.nameUr,
        sessionName: params.session.sessionName,
        sessionNameUr: params.session.sessionNameUr,
        year: params.session.year,
        totalMaxMarks: calc.totalMaxMarks,
        totalObtainedMarks: calc.totalObtainedMarks,
        overallPercentage: calc.overallPercentage,
        grade: calc.grade,
        gradeUr: calc.gradeUr,
        status: calc.status,
        isPublished: params.publishNow,
        publishedAt: params.publishNow ? now : null,
        updatedAt: now,
      },
      { merge: false }
    );

    batch.update(doc(db, 'examination_entries', params.entry.id), {
      status: params.publishNow ? 'published' : 'marks_entered',
      updatedAt: now,
    });

    await batch.commit();
    await logAudit(
      params.publishNow ? 'PUBLISH_RESULT' : 'SAVE_MARKS',
      'results',
      resultId,
      `Roll ${params.entry.rollNumber}: ${calc.totalObtainedMarks}/${calc.totalMaxMarks} (${calc.overallPercentage}%) - ${calc.status}`
    );

    return resultPayload as unknown as ResultRecord;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `results/${resultId}`);
  }
}

export async function togglePublishResult(result: ResultRecord, publish: boolean): Promise<void> {
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.update(doc(db, 'results', result.id), {
      isPublished: publish,
      publishedAt: publish ? now : null,
      updatedAt: now,
    });

    batch.update(doc(db, 'result_verifications', result.verificationCode), {
      isPublished: publish,
      publishedAt: publish ? now : null,
      updatedAt: now,
    });

    batch.update(doc(db, 'examination_entries', result.entryId), {
      status: publish ? 'published' : 'marks_entered',
      updatedAt: now,
    });

    // Update trace index if we can locate student DOB
    const stuSnap = await getDoc(doc(db, 'students', result.studentId));
    if (stuSnap.exists()) {
      const stu = stuSnap.data() as Student;
      const hash = await computeTraceHash({
        year: result.year,
        sessionId: result.sessionId,
        classId: result.classId,
        studentName: stu.studentName,
        fatherName: stu.fatherName,
        dateOfBirth: stu.dateOfBirth,
      });
      const tRef = doc(db, 'trace_index', hash);
      const tSnap = await getDoc(tRef);
      if (tSnap.exists()) {
        batch.update(tRef, { isPublished: publish, updatedAt: now });
      }
    }

    await batch.commit();
    await logAudit(
      publish ? 'PUBLISH' : 'UNPUBLISH',
      'results',
      result.id,
      `${publish ? 'Published' : 'Unpublished'} result for Roll ${result.rollNumber}`
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `results/${result.id}`);
  }
}

export async function saveNotice(data: {
  id?: string;
  title: string;
  titleUr: string;
  body: string;
  bodyUr: string;
  category: 'announcement' | 'result' | 'schedule' | 'notice';
  isPublished: boolean;
}): Promise<string> {
  const id = data.id ? sanitizeId(data.id) : `ntc_${Date.now().toString(36)}`;
  const ref = doc(db, 'notices', id);
  try {
    const existing = await getDoc(ref);
    const payload = {
      title: data.title.trim().slice(0, 200),
      titleUr: data.titleUr.trim().slice(0, 200),
      body: data.body.trim().slice(0, 2000),
      bodyUr: data.bodyUr.trim().slice(0, 2000),
      category: data.category,
      isPublished: Boolean(data.isPublished),
      publishedAt: data.isPublished ? serverTimestamp() : null,
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await updateDoc(ref, payload);
      await logAudit('UPDATE', 'notices', id, `Updated notice ${data.title}`);
    } else {
      await setDoc(ref, { id, ...payload, createdAt: serverTimestamp() });
      await logAudit('CREATE', 'notices', id, `Created notice ${data.title}`);
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `notices/${id}`);
  }
}

export async function saveGazette(data: {
  id?: string;
  title: string;
  titleUr: string;
  sessionId: string;
  sessionName: string;
  classId?: string;
  className?: string;
  year: number;
  fileUrl?: string;
  totalCandidates: number;
  isPublished: boolean;
}): Promise<string> {
  const id = data.id ? sanitizeId(data.id) : `gaz_${data.year}_${Date.now().toString(36)}`;
  const ref = doc(db, 'gazettes', id);
  try {
    const existing = await getDoc(ref);
    const payload = {
      title: data.title.trim().slice(0, 180),
      titleUr: data.titleUr.trim().slice(0, 180),
      sessionId: data.sessionId,
      sessionName: data.sessionName.trim().slice(0, 120),
      classId: (data.classId || '').slice(0, 128),
      className: (data.className || '').slice(0, 120),
      year: Number(data.year),
      fileUrl: (data.fileUrl || '').slice(0, 500),
      totalCandidates: Math.max(0, Number(data.totalCandidates) || 0),
      isPublished: Boolean(data.isPublished),
      publishedAt: data.isPublished ? serverTimestamp() : null,
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, { id, ...payload, createdAt: serverTimestamp() });
    }
    await logAudit(existing.exists() ? 'UPDATE' : 'CREATE', 'gazettes', id, `Gazette ${data.title}`);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `gazettes/${id}`);
  }
}

export async function savePositionHolder(data: {
  id?: string;
  resultId?: string;
  studentName: string;
  studentNameUr: string;
  fatherNameUr: string;
  classId?: string;
  className: string;
  classNameUr: string;
  sessionName: string;
  year: number;
  position: number;
  rollNumber: string;
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  gradeUr: string;
  isPublished: boolean;
}): Promise<string> {
  const id = data.id ? sanitizeId(data.id) : `pos_${data.year}_${data.position}_${Date.now().toString(36)}`;
  const ref = doc(db, 'position_holders', id);
  try {
    const existing = await getDoc(ref);
    const payload = {
      resultId: (data.resultId || '').slice(0, 180),
      classId: (data.classId || '').slice(0, 128),
      studentName: data.studentName.trim().slice(0, 120),
      studentNameUr: data.studentNameUr.trim().slice(0, 120),
      fatherNameUr: data.fatherNameUr.trim().slice(0, 120),
      className: data.className.trim().slice(0, 120),
      classNameUr: data.classNameUr.trim().slice(0, 120),
      sessionName: data.sessionName.trim().slice(0, 120),
      year: Number(data.year),
      position: Math.max(1, Math.min(20, Number(data.position) || 1)),
      rollNumber: data.rollNumber.trim().slice(0, 40),
      totalMarks: Math.max(1, Number(data.totalMarks) || 100),
      obtainedMarks: Math.max(0, Number(data.obtainedMarks) || 0),
      percentage: Math.max(0, Math.min(100, Number(data.percentage) || 0)),
      gradeUr: data.gradeUr.trim().slice(0, 60),
      isPublished: Boolean(data.isPublished),
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, { id, ...payload, createdAt: serverTimestamp() });
    }
    await logAudit(existing.exists() ? 'UPDATE' : 'CREATE', 'position_holders', id, `Position #${data.position}: ${data.studentName}`);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `position_holders/${id}`);
  }
}

export async function deleteDocumentByPath(collectionName: string, docId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, collectionName, docId));
    await logAudit('DELETE', collectionName, docId, `Deleted ${collectionName}/${docId}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${collectionName}/${docId}`);
  }
}

export async function saveAdminUser(data: AdminUserRecord): Promise<void> {
  const ref = doc(db, 'admins', sanitizeId(data.uid));
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        email: data.email.trim().slice(0, 200),
        displayName: data.displayName.trim().slice(0, 120),
        role: data.role,
        active: Boolean(data.active),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: sanitizeId(data.uid),
        email: data.email.trim().slice(0, 200),
        displayName: data.displayName.trim().slice(0, 120),
        role: data.role,
        active: Boolean(data.active),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await logAudit('UPSERT', 'admins', data.uid, `Updated admin role ${data.role} for ${data.email}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `admins/${data.uid}`);
  }
}
