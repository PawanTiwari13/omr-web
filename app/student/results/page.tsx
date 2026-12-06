'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { fetchWithAuth } from '../../../lib/api';
import { AssignedExam } from '../../../lib/types';
import { Trophy, ArrowRight, Clock } from 'lucide-react';

export default function StudentResultsListPage() {
  const { data: assignedExams, isLoading } = useQuery<AssignedExam[]>({
    queryKey: ['student-assigned-exams'],
    queryFn: () => fetchWithAuth('/exams/student/assigned'),
  });

  const publishedExams = assignedExams?.filter((e) => e.hasPublishedResult) || [];

  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-stone-200/90">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 mb-1">
          Scorecards
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-900 tracking-[-0.025em]">
          Published Results
        </h1>
        <p className="text-sm text-zinc-500 mt-1">
          Verified examination scorecards, class ranks, percentiles, and question-level breakdowns.
        </p>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          <div className="text-center py-12 text-zinc-400 text-sm">Loading examination results...</div>
        ) : publishedExams.length > 0 ? (
          publishedExams.map((exam) => (
            <div
              key={exam.examId}
              className="bg-white border border-stone-200/90 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6 hover:border-stone-300 transition shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-lg border border-emerald-200">
                    {exam.code}
                  </span>
                  <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-stone-100 text-zinc-700 border border-stone-200">
                    {exam.type}
                  </span>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Published
                  </span>
                </div>

                <h3 className="text-base font-bold text-zinc-900">{exam.title}</h3>

                <div className="text-xs text-zinc-500">
                  {exam.totalQuestions} Questions · Max <strong className="text-zinc-800">{exam.maxMarks} M</strong>
                </div>
              </div>

              <Link
                href={`/student/results/${exam.slug || exam.examId}`}
                className="px-4 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-semibold transition inline-flex items-center justify-center gap-2 shrink-0"
              >
                <Trophy className="w-4 h-4 text-amber-400" />
                <span>View Scorecard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ))
        ) : (
          <div className="text-center py-14 bg-white border border-stone-200/90 rounded-2xl text-zinc-500 space-y-2 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <Clock className="w-8 h-8 text-zinc-400 mx-auto" />
            <div className="text-sm font-semibold text-zinc-900">No published results yet</div>
            <p className="max-w-md mx-auto text-xs text-zinc-500 leading-relaxed">
              Once your instructor approves evaluations and publishes results, your verified scorecard will appear here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
