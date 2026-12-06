'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { fetchWithAuth } from '../../lib/api';
import { Exam } from '../../lib/types';
import { ExamCard3D, ExamCardStep } from '../../components/exam-card-3d';
import { EASE_OUT_EXPO } from '../../components/motion-primitives';
import {
  Plus,
  ArrowRight,
  Send,
  Search,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

type FilterBucket = 'all' | 'action' | 'draft' | 'live';

interface ResolvedInstructorCard {
  exam: Exam;
  steps: ExamCardStep[];
  progressPct: number;
  stageText: string;
  ctaLabel: string;
  ctaVariant: 'solid-ink' | 'solid-green' | 'soft-accent' | 'soft-neutral';
  ctaHref?: string;
  canQuickPublish: boolean;
  badgeText: string;
  badgeVariant: 'draft' | 'live' | 'action' | 'neutral';
  stripeVariant: 'draft' | 'ready' | 'action' | 'wait';
  bucket: Exclude<FilterBucket, 'all'>;
  priority: number;
  focusMessage: string;
}

function resolveInstructorCard(exam: Exam): ResolvedInstructorCard {
  const hasPaper = (exam.questionPapersCount ?? 0) > 0;
  const hasKey = (exam.answerKeysCount ?? exam.answerKeys?.length ?? 0) > 0;
  const hasTemplate = (exam.templatesCount ?? exam.omrTemplates?.length ?? 0) > 0;
  const isPublished = exam.status === 'PUBLISHED' || exam.status === 'CLOSED';
  const assigned = exam.assignedStudentsCount ?? 0;
  const submissions = exam.submissionsCount ?? 0;
  const evaluations = exam.evaluationsCount ?? 0;
  const results = exam.resultsCount ?? 0;
  const pendingEval = Math.max(0, submissions - evaluations);

  let activeIdx = 4;
  if (!hasPaper) activeIdx = 0;
  else if (!hasKey) activeIdx = 1;
  else if (!hasTemplate) activeIdx = 2;
  else if (!isPublished || assigned === 0) activeIdx = 3;
  else if (results > 0) activeIdx = 5;

  const steps: ExamCardStep[] = [
    {
      key: 'paper',
      label: 'Question Paper',
      short: 'Paper',
      done: hasPaper,
      active: activeIdx === 0,
      href: `/instructor/question-papers?examId=${exam.id}`,
    },
    {
      key: 'key',
      label: 'Answer Key',
      short: 'Answer Key',
      done: hasKey,
      active: activeIdx === 1,
      href: `/instructor/answer-keys?examId=${exam.id}`,
    },
    {
      key: 'template',
      label: 'OMR Sheet PDF',
      short: 'OMR Sheet',
      done: hasTemplate,
      active: activeIdx === 2,
      href: `/instructor/templates?examId=${exam.id}`,
    },
    {
      key: 'publish',
      label: 'Publish & Assign',
      short: 'Publish',
      done: isPublished && assigned > 0,
      active: activeIdx === 3,
      href: `/instructor/exams/${exam.slug || exam.id}`,
    },
    {
      key: 'grade',
      label: 'Grade & Results',
      short: 'Results',
      done: results > 0,
      active: activeIdx === 4,
      href:
        pendingEval > 0
          ? `/instructor/evaluation?examId=${exam.id}`
          : `/instructor/results?examId=${exam.id}`,
    },
  ];

  const doneCount = steps.filter((s) => s.done).length;
  const progressPct = Math.round((doneCount / steps.length) * 100);

  if (!hasPaper) {
    return {
      exam,
      steps,
      progressPct,
      stageText: 'Add Question Paper',
      ctaLabel: 'Add Paper',
      ctaVariant: 'soft-accent',
      ctaHref: `/instructor/question-papers?examId=${exam.id}`,
      canQuickPublish: false,
      badgeText: 'DRAFT',
      badgeVariant: 'draft',
      stripeVariant: 'draft',
      bucket: 'draft',
      priority: 75,
      focusMessage: `${exam.code} is in Draft and still needs a question paper.`,
    };
  }

  if (!hasKey) {
    return {
      exam,
      steps,
      progressPct,
      stageText: 'Set Answer Key',
      ctaLabel: 'Set Key',
      ctaVariant: 'soft-accent',
      ctaHref: `/instructor/answer-keys?examId=${exam.id}`,
      canQuickPublish: false,
      badgeText: 'DRAFT',
      badgeVariant: 'draft',
      stripeVariant: 'draft',
      bucket: 'draft',
      priority: 80,
      focusMessage: `${exam.code} is missing its master answer key (Sets A–D).`,
    };
  }

  if (!hasTemplate) {
    return {
      exam,
      steps,
      progressPct,
      stageText: 'Generate OMR PDF',
      ctaLabel: 'Generate PDF',
      ctaVariant: 'soft-accent',
      ctaHref: `/instructor/templates?examId=${exam.id}`,
      canQuickPublish: false,
      badgeText: 'DRAFT',
      badgeVariant: 'draft',
      stripeVariant: 'draft',
      bucket: 'draft',
      priority: 82,
      focusMessage: `${exam.code} needs a printable A4 OMR template generated.`,
    };
  }

  if (!isPublished) {
    return {
      exam,
      steps,
      progressPct,
      stageText: 'Ready to Publish',
      ctaLabel: 'Publish Exam',
      ctaVariant: 'solid-green',
      canQuickPublish: true,
      badgeText: 'READY',
      badgeVariant: 'live',
      stripeVariant: 'ready',
      bucket: 'draft',
      priority: 88,
      focusMessage: `${exam.code} setup is complete — publish it so assigned students can submit.`,
    };
  }

  if (assigned === 0) {
    return {
      exam,
      steps,
      progressPct,
      stageText: 'Assign Students',
      ctaLabel: 'Assign Students',
      ctaVariant: 'soft-accent',
      ctaHref: `/instructor/exams/${exam.slug || exam.id}`,
      canQuickPublish: false,
      badgeText: 'NO STUDENTS',
      badgeVariant: 'draft',
      stripeVariant: 'draft',
      bucket: 'action',
      priority: 85,
      focusMessage: `${exam.code} is published, but no students are assigned yet.`,
    };
  }

  if (pendingEval > 0) {
    return {
      exam,
      steps,
      progressPct,
      stageText: `${pendingEval} sheet${pendingEval === 1 ? '' : 's'} to grade`,
      ctaLabel: `Evaluate (${pendingEval})`,
      ctaVariant: 'solid-ink',
      ctaHref: `/instructor/evaluation?examId=${exam.id}`,
      canQuickPublish: false,
      badgeText: 'NEEDS REVIEW',
      badgeVariant: 'action',
      stripeVariant: 'action',
      bucket: 'action',
      priority: 100,
      focusMessage: `${pendingEval} OMR submission${pendingEval === 1 ? '' : 's'} in ${exam.code} ${pendingEval === 1 ? 'is' : 'are'} ready for optical evaluation.`,
    };
  }

  if (evaluations > 0 && results === 0) {
    return {
      exam,
      steps,
      progressPct,
      stageText: 'Release scorecards',
      ctaLabel: 'Publish Results',
      ctaVariant: 'solid-green',
      ctaHref: `/instructor/results?examId=${exam.id}`,
      canQuickPublish: false,
      badgeText: 'GRADED',
      badgeVariant: 'live',
      stripeVariant: 'ready',
      bucket: 'action',
      priority: 95,
      focusMessage: `${evaluations} graded sheet${evaluations === 1 ? '' : 's'} in ${exam.code} are ready to publish.`,
    };
  }

  if (results > 0) {
    return {
      exam,
      steps,
      progressPct,
      stageText: `${results} result${results === 1 ? '' : 's'} released`,
      ctaLabel: 'View Results',
      ctaVariant: 'soft-neutral',
      ctaHref: `/instructor/results?examId=${exam.id}`,
      canQuickPublish: false,
      badgeText: 'COMPLETED',
      badgeVariant: 'neutral',
      stripeVariant: 'wait',
      bucket: 'live',
      priority: 20,
      focusMessage: `${exam.code} is complete with ${results} published scorecard${results === 1 ? '' : 's'}.`,
    };
  }

  return {
    exam,
    steps,
    progressPct,
    stageText: `Waiting · ${assigned} assigned`,
    ctaLabel: 'OMR Sheet',
    ctaVariant: 'soft-neutral',
    ctaHref: `/instructor/templates?examId=${exam.id}`,
    canQuickPublish: false,
    badgeText: 'LIVE',
    badgeVariant: 'live',
    stripeVariant: 'wait',
    bucket: 'live',
    priority: 40,
    focusMessage: `${exam.code} is live for ${assigned} candidate${assigned === 1 ? '' : 's'} — awaiting OMR submissions.`,
  };
}

export default function InstructorDashboard() {
  const queryClient = useQueryClient();
  const [activeFilter, setActiveFilter] = useState<FilterBucket>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const { data: exams, isLoading } = useQuery<Exam[]>({
    queryKey: ['instructor-exams'],
    queryFn: () => fetchWithAuth('/exams/instructor/all'),
  });

  const publishMutation = useMutation({
    mutationFn: async (exam: Exam) => {
      setPublishingId(exam.id);
      return fetchWithAuth(`/exams/${exam.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'PUBLISHED' }),
      });
    },
    onSuccess: (_data, exam) => {
      queryClient.invalidateQueries({ queryKey: ['instructor-exams'] });
      setToast({ type: 'ok', text: `${exam.code} published and visible to assigned students.` });
      setTimeout(() => setToast(null), 4500);
    },
    onError: (err: any) => {
      setToast({ type: 'err', text: err.message || 'Could not publish exam.' });
    },
    onSettled: () => setPublishingId(null),
  });

  const resolvedCards = useMemo(
    () => (exams || []).map(resolveInstructorCard),
    [exams],
  );

  const counts = useMemo(
    () => ({
      all: resolvedCards.length,
      action: resolvedCards.filter((c) => c.bucket === 'action').length,
      draft: resolvedCards.filter((c) => c.bucket === 'draft').length,
      live: resolvedCards.filter((c) => c.bucket === 'live').length,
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
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-1">
            Instructor Workspace
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-900 tracking-[-0.025em]">
            Your Examinations
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Hover any card for 3D depth or click the flip icon to inspect its full 5-step checklist.
          </p>
        </div>

        <Link
          href="/instructor/exams"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold rounded-xl transition shadow-xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Exam</span>
        </Link>
      </div>

      {/* Inline Toast */}
      {toast && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center gap-2.5 ${
            toast.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {toast.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span className="font-medium">{toast.text}</span>
        </div>
      )}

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
          className="bg-white border border-stone-200/90 rounded-2xl p-8 sm:p-10 text-center space-y-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
        >
          <div className="max-w-md mx-auto space-y-2">
            <h2 className="text-lg font-semibold text-zinc-900">Create your first examination</h2>
            <p className="text-sm text-zinc-500">
              Add an exam code and marking rules — SmartOMR will guide you step-by-step from question paper to published scorecards.
            </p>
          </div>
          <Link
            href="/instructor/exams"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold rounded-xl transition shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Create First Examination</span>
          </Link>
        </motion.div>
      ) : (
        <>
          {/* Compact 1-Line Recommended Next-Step Strip */}
          {topFocus && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: EASE_OUT_EXPO }}
              className="bg-white border border-indigo-200/80 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-2 h-2 rounded-full bg-indigo-600 ring-4 ring-indigo-50 shrink-0" />
                <p className="text-[13px] text-zinc-600 truncate">
                  <strong className="text-zinc-900 font-semibold">Next up: </strong>
                  {topFocus.focusMessage}
                </p>
              </div>

              {topFocus.canQuickPublish ? (
                <button
                  type="button"
                  disabled={publishingId === topFocus.exam.id}
                  onClick={() => publishMutation.mutate(topFocus.exam)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition shrink-0 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{publishingId === topFocus.exam.id ? 'Publishing...' : topFocus.ctaLabel}</span>
                </button>
              ) : (
                <Link
                  href={topFocus.ctaHref || `/instructor/exams/${topFocus.exam.slug || topFocus.exam.id}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold transition shrink-0"
                >
                  <span>{topFocus.ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </motion.div>
          )}

          {/* Filter Tabs + Search Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `All (${counts.all})` },
                  { id: 'action', label: `Needs Action (${counts.action})` },
                  { id: 'draft', label: `Draft / Setup (${counts.draft})` },
                  { id: 'live', label: `Live / Done (${counts.live})` },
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
                className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white border border-stone-200 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-indigo-600 transition"
              />
            </div>
          </div>

          {/* 4-Column Vertical 3D Flippable Exam Card Grid */}
          {visibleCards.length === 0 ? (
            <div className="bg-white border border-stone-200/90 rounded-2xl p-10 text-center text-sm text-zinc-500">
              No examinations match the selected filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 items-stretch">
              {visibleCards.map((c, idx) => (
                <ExamCard3D
                  key={c.exam.id}
                  index={idx}
                  role="INSTRUCTOR"
                  code={c.exam.code}
                  title={c.exam.title}
                  type={c.exam.type}
                  metaText={`${c.exam.totalQuestions} Q · ${c.exam.maxMarks} M · ${c.exam.assignedStudentsCount ?? 0} stu`}
                  badgeText={c.badgeText}
                  badgeVariant={c.badgeVariant}
                  stripeVariant={c.stripeVariant}
                  progressPct={c.progressPct}
                  nextStageText={c.stageText}
                  steps={c.steps}
                  ctaLabel={publishingId === c.exam.id ? 'Publishing...' : c.ctaLabel}
                  ctaVariant={c.ctaVariant}
                  ctaHref={c.canQuickPublish ? undefined : c.ctaHref}
                  onCtaClick={c.canQuickPublish ? () => publishMutation.mutate(c.exam) : undefined}
                  ctaDisabled={publishingId === c.exam.id}
                  detailsHref={`/instructor/exams/${c.exam.slug || c.exam.id}`}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
