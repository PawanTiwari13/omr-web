'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { fetchWithAuth, resolveStorageUrl } from '../../lib/api';
import { AssignedExam } from '../../lib/types';
import { useAuth } from '../../lib/auth-context';
import { ExamCard3D, ExamCardStep } from '../../components/exam-card-3d';
import { EASE_OUT_EXPO } from '../../components/motion-primitives';
import { Camera, ArrowRight, Search, FileText } from 'lucide-react';

type StudentFilter = 'all' | 'pending' | 'submitted' | 'done';

interface ResolvedStudentCard {
  exam: AssignedExam;
  pdfHref: string | null;
  steps: ExamCardStep[];
  progressPct: number;
  stageText: string;
  ctaLabel: string;
  ctaVariant: 'solid-ink' | 'solid-green' | 'soft-accent' | 'soft-neutral';
  ctaHref?: string;
  badgeText: string;
  badgeVariant: 'draft' | 'live' | 'action' | 'neutral';
  stripeVariant: 'draft' | 'ready' | 'action' | 'wait';
  bucket: Exclude<StudentFilter, 'all'>;
  priority: number;
  focusMessage: string;
}

function resolveStudentCard(exam: AssignedExam): ResolvedStudentCard {
  const isSubmitted = exam.submissionStatus !== 'NOT_SUBMITTED';
  const pdfHref = exam.templatePdfUrl ? resolveStorageUrl(exam.templatePdfUrl) : null;

  const steps: ExamCardStep[] = [
    {
      key: 'pdf',
      label: 'Download OMR PDF',
      short: 'OMR PDF',
      done: Boolean(pdfHref) && isSubmitted,
      active: Boolean(pdfHref) && !isSubmitted,
      href: pdfHref || undefined,
      externalDownload: Boolean(pdfHref),
    },
    {
      key: 'submit',
      label: 'Submit Filled Scan',
      short: 'Upload Scan',
      done: isSubmitted,
      active: !isSubmitted,
      href: `/student/submit?examId=${exam.examId}`,
    },
    {
      key: 'result',
      label: 'Verified Scorecard',
      short: 'Scorecard',
      done: exam.hasPublishedResult,
      active: isSubmitted && !exam.hasPublishedResult,
      href: exam.hasPublishedResult ? `/student/results/${exam.slug || exam.examId}` : `/student/results`,
    },
  ];

  const doneCount = steps.filter((s) => s.done).length;
  const progressPct = Math.round((doneCount / steps.length) * 100);

  if (exam.hasPublishedResult) {
    return {
      exam,
      pdfHref,
      steps,
      progressPct: 100,
      stageText: 'Verified scorecard ready',
      ctaLabel: 'View Scorecard',
      ctaVariant: 'solid-green',
      ctaHref: `/student/results/${exam.slug || exam.examId}`,
      badgeText: 'PUBLISHED',
      badgeVariant: 'live',
      stripeVariant: 'ready',
      bucket: 'done',
      priority: 100,
      focusMessage: `Your verified scorecard for ${exam.code} is published and ready to review.`,
    };
  }

  if (!isSubmitted) {
    return {
      exam,
      pdfHref,
      steps,
      progressPct,
      stageText: 'Submit filled OMR scan',
      ctaLabel: 'Submit OMR',
      ctaVariant: 'solid-ink',
      ctaHref: `/student/submit?examId=${exam.examId}`,
      badgeText: 'PENDING',
      badgeVariant: 'draft',
      stripeVariant: 'draft',
      bucket: 'pending',
      priority: 90,
      focusMessage: `${exam.code} is waiting for your completed OMR sheet scan.`,
    };
  }

  return {
    exam,
    pdfHref,
    steps,
    progressPct,
    stageText: 'Grading in progress',
    ctaLabel: 'Track Status',
    ctaVariant: 'soft-neutral',
    ctaHref: '/student/exams',
    badgeText: exam.submissionStatus.replace('_', ' '),
    badgeVariant: 'action',
    stripeVariant: 'wait',
    bucket: 'submitted',
    priority: 40,
    focusMessage: `Your OMR scan for ${exam.code} is received — scorecard will appear once released.`,
  };
}

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const [activeFilter, setActiveFilter] = useState<StudentFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const { data: assignedExams, isLoading } = useQuery<AssignedExam[]>({
    queryKey: ['student-assigned-exams'],
    queryFn: () => fetchWithAuth('/exams/student/assigned'),
  });

  const resolvedCards = useMemo(
    () => (assignedExams || []).map(resolveStudentCard),
    [assignedExams],
  );

  const counts = useMemo(
    () => ({
      all: resolvedCards.length,
      pending: resolvedCards.filter((c) => c.bucket === 'pending').length,
      submitted: resolvedCards.filter((c) => c.bucket === 'submitted').length,
      done: resolvedCards.filter((c) => c.bucket === 'done').length,
    }),
    [resolvedCards],
  );

  const topFocus = useMemo(
    () =>
      resolvedCards.length > 0
        ? [...resolvedCards].sort((a, b) => b.priority - a.priority)[0]
        : null,
    [resolvedCards],
  );

  const visibleCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return resolvedCards.filter((c) => {
      if (activeFilter !== 'all' && c.bucket !== activeFilter) return false;
      if (q && !c.exam.title.toLowerCase().includes(q) && !c.exam.code.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [resolvedCards, activeFilter, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Compact Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-stone-200/90">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 mb-1">
            Candidate Portal · Roll {user?.rollNumber || 'Not Assigned'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-900 tracking-[-0.025em]">
            Your Examinations
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Hover any card for 3D depth or click the flip icon to view your step-by-step progress.
          </p>
        </div>

        <Link
          href="/student/submit"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-semibold transition shadow-xs self-start sm:self-auto"
        >
          <Camera className="w-4 h-4" />
          <span>Submit OMR Sheet</span>
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-[322px] rounded-[18px] bg-white/70 border border-stone-200/80 animate-pulse"
            />
          ))}
        </div>
      ) : resolvedCards.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, ease: EASE_OUT_EXPO }}
          className="bg-white border border-stone-200/90 rounded-2xl p-8 sm:p-10 text-center space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
        >
          <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
            <FileText className="w-5 h-5" />
          </div>
          <h2 className="text-base font-semibold text-zinc-900">No examinations assigned yet</h2>
          <p className="text-sm text-zinc-500 max-w-md mx-auto">
            Once your instructor publishes an exam and assigns your account, it will appear here with your downloadable OMR sheet and submission steps.
          </p>
        </motion.div>
      ) : (
        <>
          {/* Compact 1-Line Next-Step Strip */}
          {topFocus && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: EASE_OUT_EXPO }}
              className="bg-white border border-emerald-200/80 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-2 h-2 rounded-full bg-emerald-600 ring-4 ring-emerald-50 shrink-0" />
                <p className="text-[13px] text-zinc-600 truncate">
                  <strong className="text-zinc-900 font-semibold">Next up: </strong>
                  {topFocus.focusMessage}
                </p>
              </div>

              <Link
                href={topFocus.ctaHref || '/student/submit'}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition shrink-0"
              >
                <span>{topFocus.ctaLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </motion.div>
          )}

          {/* Filter Tabs + Search Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `All (${counts.all})` },
                  { id: 'pending', label: `Pending Submit (${counts.pending})` },
                  { id: 'submitted', label: `Submitted (${counts.submitted})` },
                  { id: 'done', label: `Results Ready (${counts.done})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-[9px] text-xs font-semibold border transition ${
                    activeFilter === tab.id
                      ? 'bg-white text-zinc-900 border-stone-300 shadow-xs'
                      : 'bg-transparent text-zinc-500 border-stone-200 hover:border-stone-300 hover:text-zinc-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by exam code or title..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white border border-stone-200 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-600 transition"
              />
            </div>
          </div>

          {/* 4-Column Vertical 3D Flippable Exam Card Grid */}
          {visibleCards.length === 0 ? (
            <div className="bg-white border border-stone-200/90 rounded-2xl p-10 text-center text-sm text-zinc-500">
              No assigned examinations match the selected filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 items-stretch">
              {visibleCards.map((c, idx) => (
                <ExamCard3D
                  key={c.exam.examId}
                  index={idx}
                  role="STUDENT"
                  code={c.exam.code}
                  title={c.exam.title}
                  type={c.exam.type}
                  metaText={`${c.exam.totalQuestions} Q · ${c.exam.maxMarks} M · ${c.exam.durationMinutes}m`}
                  badgeText={c.badgeText}
                  badgeVariant={c.badgeVariant}
                  stripeVariant={c.stripeVariant}
                  progressPct={c.progressPct}
                  nextStageText={c.stageText}
                  steps={c.steps}
                  ctaLabel={c.ctaLabel}
                  ctaVariant={c.ctaVariant}
                  ctaHref={c.ctaHref}
                  downloadHref={c.pdfHref}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
