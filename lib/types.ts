export type UserRole = 'INSTRUCTOR' | 'STUDENT';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  rollNumber?: string | null;
}

export interface Exam {
  id: string;
  title: string;
  code: string;
  slug?: string;
  type: string;
  description?: string;
  durationMinutes: number;
  totalQuestions: number;
  maxMarks: number;
  passingMarks?: number;
  status: 'DRAFT' | 'PUBLISHED' | 'CLOSED';
  startDate?: string;
  submissionDeadline?: string;
  assignedStudentsCount?: number;
  submissionsCount?: number;
  evaluationsCount?: number;
  questionPapersCount?: number;
  answerKeysCount?: number;
  templatesCount?: number;
  resultsCount?: number;
  omrTemplates?: Array<{ id: string; pdfPath: string; previewImagePath: string }>;
  answerKeys?: Array<{ id: string; setCode: string; name: string }>;
}

export interface AssignedExam {
  assignmentId: string;
  examId: string;
  title: string;
  code: string;
  slug?: string;
  type: string;
  totalQuestions: number;
  maxMarks: number;
  durationMinutes: number;
  status: string;
  submissionDeadline?: string;
  submissionStatus: 'NOT_SUBMITTED' | 'SUBMITTED' | 'PENDING' | 'PROCESSING' | 'EVALUATED' | 'REVIEW_REQUIRED' | 'FAILED' | string;
  submissionId?: string | null;
  submittedAt?: string | null;
  hasPublishedResult: boolean;
  resultId?: string | null;
  templatePdfUrl?: string | null;
}

export interface ExtractedResponse {
  id: string;
  submissionId: string;
  questionNumber: number;
  detectedAnswer: string;
  confidence: number;
  fillPercentages: string; // JSON
  status: 'CLEAR' | 'AMBIGUOUS' | 'OVERRIDDEN';
  originalAnswer?: string;
  finalAnswer?: string;
  reviewNotes?: string;
}

export interface Submission {
  id: string;
  examId: string;
  studentId: string;
  originalFilePath: string;
  fileType: string;
  fileSize: number;
  status: 'PENDING' | 'PROCESSING' | 'EVALUATED' | 'REVIEW_REQUIRED' | 'FAILED';
  detectedSetCode?: string;
  detectedSheetCode?: string;
  submittedAt: string;
  evaluatedAt?: string;
  student: {
    id: string;
    name: string;
    email: string;
    rollNumber?: string;
  };
  responses?: ExtractedResponse[];
  evaluations?: Array<{
    id: string;
    totalScore: number;
    maxScore: number;
    percentage: number;
    status: string;
  }>;
}

export interface StudentResultSummary {
  resultId: string;
  exam: {
    id: string;
    title: string;
    code: string;
    type: string;
    totalQuestions: number;
    maxMarks: number;
    passingMarks?: number;
  };
  summary: {
    totalScore: number;
    maxScore: number;
    percentage: number;
    rank?: number;
    percentile?: number;
    correctCount: number;
    incorrectCount: number;
    unansweredCount: number;
    multipleCount: number;
    publishedAt: string;
  };
  subjectBreakdown: Record<string, {
    totalQuestions: number;
    correct: number;
    incorrect: number;
    unanswered: number;
    score: number;
    maxScore: number;
  }>;
  questionAnalysis: Array<{
    questionNumber: number;
    subject: string;
    studentAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
    isBonus: boolean;
    isDropped: boolean;
    marksAwarded: number;
    confidence: number;
    fillPercentages: Record<string, number>;
  }>;
}
