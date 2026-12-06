'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { fetchWithAuth } from '../../../../lib/api';
import { StudentResultSummary } from '../../../../lib/types';
import {
  ArrowLeft,
  Trophy,
  CheckCircle2,
  XCircle,
  Layers,
  BookOpen,
  AlertCircle,
} from 'lucide-react';

export default function StudentScorecardDetailPage() {
  const params = useParams();
  const examId = params.examId as string;

  const { data: resultData, isLoading, error } = useQuery<StudentResultSummary>({
    queryKey: ['student-exam-result', examId],
    queryFn: () => fetchWithAuth(`/results/exam/${examId}/student`),
    retry: false,
  });

  if (isLoading) {
    return <div className="p-12 text-center text-sm text-zinc-500">Loading scorecard...</div>;
  }

  if (error || !resultData) {
    return (
      <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center max-w-lg mx-auto space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <AlertCircle className="w-10 h-10 text-amber-600 mx-auto" />
        <h2 className="text-base font-bold text-zinc-900">Results Not Accessible</h2>
        <p className="text-xs text-zinc-500 leading-relaxed">
          Official results for this examination have not been published yet, or you are not authorized to access this scorecard.
        </p>
        <Link
          href="/student/results"
          className="inline-flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Results</span>
        </Link>
      </div>
    );
  }

  const { exam, summary, subjectBreakdown, questionAnalysis } = resultData;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-stone-200/90">
        <Link
          href="/student/results"
          className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-500 hover:text-zinc-900 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>All Results</span>
        </Link>
        <div className="text-xs text-zinc-500 font-mono">
          Published {new Date(summary.publishedAt).toLocaleDateString()}
        </div>
      </div>

      {/* Scorecard Header */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-6 sm:p-8 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-lg border border-emerald-200">
                {exam.code}
              </span>
              <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-stone-100 text-zinc-700 border border-stone-200">
                {exam.type}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-900 tracking-[-0.025em]">{exam.title}</h1>
          </div>

          {summary.rank && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl px-6 py-4 text-center shrink-0">
              <div className="text-xs font-semibold text-amber-800 flex items-center justify-center gap-1">
                <Trophy className="w-3.5 h-3.5" />
                <span>Standing</span>
              </div>
              <div className="text-2xl font-extrabold text-amber-900 mt-0.5 tabular-nums">
                Rank #{summary.rank}
              </div>
              <div className="text-xs font-mono text-amber-700">{summary.percentile}%ile</div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 pt-6 border-t border-stone-100 text-center">
          <div className="bg-[#FAF9F6] p-4 rounded-xl border border-stone-200/80">
            <div className="text-xs text-zinc-500 font-medium">Final Score</div>
            <div className="text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">
              {summary.totalScore} <span className="text-xs font-normal text-zinc-500">/ {summary.maxScore}</span>
            </div>
          </div>
          <div className="bg-[#FAF9F6] p-4 rounded-xl border border-stone-200/80">
            <div className="text-xs text-zinc-500 font-medium">Percentage</div>
            <div className="text-2xl font-extrabold text-zinc-900 mt-1 tabular-nums">{summary.percentage}%</div>
          </div>
          <div className="bg-[#FAF9F6] p-4 rounded-xl border border-stone-200/80">
            <div className="text-xs text-emerald-700 font-medium">Correct</div>
            <div className="text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">{summary.correctCount}</div>
          </div>
          <div className="bg-[#FAF9F6] p-4 rounded-xl border border-stone-200/80">
            <div className="text-xs text-rose-700 font-medium">Incorrect</div>
            <div className="text-2xl font-extrabold text-rose-700 mt-1 tabular-nums">{summary.incorrectCount}</div>
          </div>
        </div>
      </div>

      {/* Subject Breakdown */}
      {subjectBreakdown && Object.keys(subjectBreakdown).length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-zinc-900 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-emerald-600" />
            <span>Subject Breakdown</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(subjectBreakdown).map(([subject, stats]) => {
              const subPct = stats.maxScore > 0 ? Math.round((Math.max(0, stats.score) / stats.maxScore) * 100) : 0;
              return (
                <div
                  key={subject}
                  className="bg-white border border-stone-200/90 rounded-2xl p-5 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-zinc-900">{subject}</span>
                    <span className="text-xs font-mono font-bold text-emerald-700">{subPct}%</span>
                  </div>

                  <div className="text-xs text-zinc-600">
                    Score: <strong className="text-zinc-900">{stats.score}</strong> / {stats.maxScore} M
                  </div>

                  <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden">
                    <div className="bg-emerald-600 h-full rounded-full transition-all" style={{ width: `${subPct}%` }} />
                  </div>

                  <div className="flex items-center justify-between text-xs text-zinc-500 pt-1">
                    <span>{stats.correct} right</span>
                    <span>{stats.incorrect} wrong</span>
                    <span>{stats.unanswered} blank</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Question-by-Question Audit */}
      <div className="bg-white border border-stone-200/90 rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="px-6 py-4 border-b border-stone-200/80">
          <h2 className="text-sm font-bold text-zinc-900 flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-600" />
            <span>Question-by-Question Analysis</span>
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Your marked OMR bubbles compared against the published master answer key.
          </p>
        </div>

        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-[#FAF9F6] text-zinc-500 border-b border-stone-200/80 text-xs sticky top-0">
              <tr>
                <th className="px-5 py-3 font-semibold">Q</th>
                <th className="px-4 py-3 font-semibold">Subject</th>
                <th className="px-4 py-3 font-semibold">Your Bubble</th>
                <th className="px-4 py-3 font-semibold">Master Key</th>
                <th className="px-4 py-3 font-semibold">Result</th>
                <th className="px-5 py-3 font-semibold text-right">Marks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {questionAnalysis?.map((q) => (
                <tr key={q.questionNumber} className="hover:bg-stone-50/70 transition">
                  <td className="px-5 py-3 font-mono font-bold text-zinc-900">Q{q.questionNumber}</td>
                  <td className="px-4 py-3 text-zinc-500 text-xs">{q.subject}</td>
                  <td className="px-4 py-3 font-mono">
                    <span className="px-2.5 py-0.5 rounded-md bg-stone-100 font-bold text-zinc-900 border border-stone-200 text-xs">
                      {q.studentAnswer}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono">
                    <span className="px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-bold border border-indigo-200 text-xs">
                      {q.correctAnswer}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {q.isBonus ? (
                      <span className="text-violet-700 font-semibold">Bonus</span>
                    ) : q.isDropped ? (
                      <span className="text-amber-700 font-semibold">Dropped</span>
                    ) : q.isCorrect ? (
                      <span className="text-emerald-700 font-semibold inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Correct
                      </span>
                    ) : q.studentAnswer === 'EMPTY' ? (
                      <span className="text-zinc-400">Blank</span>
                    ) : (
                      <span className="text-rose-600 font-semibold inline-flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5" /> Incorrect
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right font-mono font-bold tabular-nums">
                    {q.marksAwarded > 0 ? (
                      <span className="text-emerald-700">+{q.marksAwarded}</span>
                    ) : q.marksAwarded < 0 ? (
                      <span className="text-rose-600">{q.marksAwarded}</span>
                    ) : (
                      <span className="text-zinc-400">0</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
