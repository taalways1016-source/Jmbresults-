import { Timestamp } from 'firebase/firestore/lite';

export type NavRoute =
  | 'home'
  | 'check-result'
  | 'trace-record'
  | 'registration-search'
  | 'roll-search'
  | 'result-preview'
  | 'download-card'
  | 'previous-results'
  | 'verification'
  | 'position-holders'
  | 'gazette'
  | 'contact'
  | 'admin';

export interface GradeRule {
  minPercentage: number;
  grade: string;
  gradeUr: string;
}

export interface PortalSettings {
  siteName: string;
  institutionEn: string;
  institutionUr: string;
  tagline: string;
  regFormatPrefix: string;
  regSeqPadding: number;
  nextRegSeq: number;
  nextRollSeq: number;
  contactEmail?: string;
  contactPhone?: string;
  address?: string;
  addressUr?: string;
  principalName?: string;
  principalSignatureUrl?: string;
  teacherSignatureUrl?: string;
  customCrestUrl?: string;
  updatedAt?: Timestamp;
}

export interface ExaminationSession {
  id: string;
  year: number;
  sessionName: string;
  sessionNameUr: string;
  passingPercentage: number;
  gradeRules: GradeRule[];
  isActive: boolean;
  isPublished: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ClassDegree {
  id: string;
  code: string;
  name: string;
  nameUr: string;
  order: number;
  defaultPassingMarks: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Subject {
  id: string;
  classId: string;
  name: string;
  nameUr: string;
  maxMarks: number;
  passingMarks: number;
  isOptional: boolean;
  order: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Student {
  id: string;
  registrationNumber: string;
  studentName: string;
  studentNameUr: string;
  fatherName: string;
  fatherNameUr: string;
  dateOfBirth: string;
  district: string;
  districtUr: string;
  classId: string;
  contactPhone?: string;
  address?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface RegistrationRecord {
  registrationNumber: string;
  studentId: string;
  studentName: string;
  studentNameUr: string;
  fatherName: string;
  fatherNameUr: string;
  classId: string;
  year: number;
  status: 'active' | 'archived';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ExaminationEntry {
  id: string;
  studentId: string;
  registrationNumber: string;
  sessionId: string;
  classId: string;
  year: number;
  rollNumber: string;
  examCenter?: string;
  examCenterUr?: string;
  status: 'enrolled' | 'marks_entered' | 'published' | 'withheld';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface SubjectMark {
  subjectId: string;
  name: string;
  nameUr: string;
  maxMarks: number;
  passingMarks: number;
  obtainedMarks: number;
  percentage: number;
  isOptional: boolean;
  passed: boolean;
}

export interface ResultRecord {
  id: string;
  entryId: string;
  studentId: string;
  registrationNumber: string;
  rollNumber: string;
  studentName: string;
  studentNameUr: string;
  fatherName: string;
  fatherNameUr: string;
  district: string;
  districtUr: string;
  sessionId: string;
  sessionName: string;
  sessionNameUr: string;
  year: number;
  classId: string;
  className: string;
  classNameUr: string;
  examCenter?: string;
  examCenterUr?: string;
  subjects: SubjectMark[];
  totalMaxMarks: number;
  totalObtainedMarks: number;
  overallPercentage: number;
  grade: string;
  gradeUr: string;
  status: 'PASS' | 'FAIL';
  verificationCode: string;
  isPublished: boolean;
  publishedAt?: Timestamp | null;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface TraceIndexRecord {
  traceHash: string;
  resultId: string;
  studentName: string;
  studentNameUr: string;
  fatherName: string;
  fatherNameUr: string;
  registrationNumber: string;
  rollNumber: string;
  className: string;
  classNameUr: string;
  sessionName: string;
  sessionNameUr: string;
  year: number;
  examCenter?: string;
  status: 'PASS' | 'FAIL';
  isPublished: boolean;
  updatedAt?: Timestamp;
}

export interface VerificationRecord {
  verificationCode: string;
  resultId: string;
  studentName: string;
  studentNameUr: string;
  fatherNameUr: string;
  registrationNumber: string;
  rollNumber: string;
  className: string;
  classNameUr: string;
  sessionName: string;
  sessionNameUr: string;
  year: number;
  totalMaxMarks: number;
  totalObtainedMarks: number;
  overallPercentage: number;
  grade: string;
  gradeUr: string;
  status: 'PASS' | 'FAIL';
  isPublished: boolean;
  publishedAt?: Timestamp | null;
  updatedAt?: Timestamp;
}

export interface GazetteRecord {
  id: string;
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
  publishedAt?: Timestamp | null;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PositionHolderRecord {
  id: string;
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
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface NoticeRecord {
  id: string;
  title: string;
  titleUr: string;
  body: string;
  bodyUr: string;
  category: 'announcement' | 'result' | 'schedule' | 'notice';
  isPublished: boolean;
  publishedAt?: Timestamp | null;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AuditLogRecord {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  entity: string;
  entityId: string;
  details: string;
  createdAt?: Timestamp;
}

export interface AdminUserRecord {
  uid: string;
  email: string;
  displayName: string;
  role: 'super_admin' | 'admin' | 'editor';
  active: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}
