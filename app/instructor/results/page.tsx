'use client';

import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { fetchWithAuth } from '../../../lib/api';
import { Exam } from '../../../lib/types';
import {
  Trophy,
  TrendingUp,
  Percent,
  CheckCircle2,
  Share2,
  AlertCircle,
  Users,
} from 'lucide-react';

export default function InstructorResultsAnalyticsPage() {
  const [selectedExamId, setSelectedExamId] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const { data: exams } = useQuery<Exam[]>({
    queryKey: ['instructor-exams'],
    queryFn: () => fetchWithAuth('/exams/instructor/all'),
  });

  React.useEffect(() => {
    if (exams && exams.length > 0 && !selectedExamId) {
      const paramExamId =
        typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search).get('examId')
          : null;
      const match = paramExamId ? exams.find((e) => e.id === paramExamId) : null;
      setSelectedExamId(match ? match.id : exams[0].id);
    }
  }, [exams, selectedExamId]);

  const { data: resultsData, isLoading: resultsLoading, refetch } = useQuery<any>({
    queryKey: ['exam-results', selectedExamId],
    queryFn: () => fetchWithAuth(`/results/exam/${selectedExamId}/all`),
    enabled: !!selectedExamId,
  });

  const publishMutation = useMutation({
    mutationFn: () => fetchWithAuth(`/results/exam/${selectedExamId}/publish`, { method: 'POST' }),
    onSuccess: (data: any) => {
      refetch();
      setSuccessMsg(data.message || 'Results published to candidates.');
      setTimeout(() => setSuccessMsg(''), 5000);
    },
    onError: (err: any) => {
      setErrorMsg(err.message || 'Failed to publish results');
    },
  });

  const analytics = resultsData?.analytics;
  const results = resultsData?.results || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-stone-200/90">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-1">
            Performance
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-900 tracking-[-0.025em]">
            Results &amp; Analytics
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Candidate rankings, percentile distributions, pass rates, and result publication control.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <label className="text-xs font-semibold text-zinc-500 whitespace-nowrap">Exam:</label>
          <select
            value={selectedExamId}
            onChange={(e) => setSelectedExamId(e.target.value)}
            className="bg-white border border-stone-300 text-zinc-900 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-indigo-600 max-w-xs"
          >
            {exams?.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.code} — {ex.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Analytics KPIs */}
      {analytics && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-stone-200/90 rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
              <span>Class Average</span>
              <TrendingUp className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="text-3xl font-bold text-zinc-900 mt-3 tabular-nums">{analytics.averageScore} M</div>
            <div className="text-xs text-zinc-500 mt-1">Mean score across cohort</div>
          </div>

          <div className="bg-white border border-stone-200/90 rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
              <span>Highest Score</span>
              <Trophy className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-3xl font-bold text-amber-700 mt-3 tabular-nums">{analytics.highestScore} M</div>
            <div className="text-xs text-zinc-500 mt-1">Rank 1 benchmark</div>
          </div>

          <div className="bg-white border border-stone-200/90 rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
              <span>Pass Rate</span>
              <Percent className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-3xl font-bold text-emerald-700 mt-3 tabular-nums">{analytics.passPercentage}%</div>
            <div className="text-xs text-zinc-500 mt-1">
              {analytics.passedCount} of {analytics.totalEvaluated} cleared cutoff
            </div>
          </div>

          <div className="bg-white border border-stone-200/90 rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
              <span>Evaluated</span>
              <Users className="w-4 h-4 text-zinc-600" />
            </div>
            <div className="text-3xl font-bold text-zinc-900 mt-3 tabular-nums">{analytics.totalEvaluated}</div>
            <div className="text-xs text-zinc-500 mt-1">Ranked candidates</div>
          </div>
        </div>
      )}

      {/* Leaderboard Table */}
      <div className="bg-white border border-stone-200/90 rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="px-6 py-4 border-b border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-zinc-900">Candidate Leaderboard</h2>
            <p className="text-xs text-zinc-500 mt-0.5">Verified marks, ranks, percentiles, and release status</p>
          </div>
          <button
            type="button"
            disabled={publishMutation.isPending || results.length === 0}
            onClick={() => publishMutation.mutate()}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5 disabled:opacity-40"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Publish / Update Results</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-[#FAF9F6] text-zinc-500 border-b border-stone-200/80 text-xs">
              <tr>
                <th className="px-6 py-3 font-semibold">Rank</th>
                <th className="px-5 py-3 font-semibold">Candidate</th>
                <th className="px-5 py-3 font-semibold">Score</th>
                <th className="px-5 py-3 font-semibold">Percentage</th>
                <th className="px-5 py-3 font-semibold">Percentile</th>
                <th className="px-5 py-3 font-semibold">Accuracy</th>
                <th className="px-6 py-3 font-semibold text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {resultsLoading ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-zinc-400 text-sm">
                    Loading results...
                  </td>
                </tr>
              ) : results && results.length > 0 ? (
                results.map((r: any) => (
                  <tr key={r.id} className="hover:bg-stone-50/70 transition">
                    <td className="px-6 py-4 font-bold text-zinc-900 tabular-nums">
                      {r.rank === 1 ? (
                        <span className="inline-flex items-center gap-1.5 text-amber-700">
                          <Trophy className="w-4 h-4" /> #1
                        </span>
                      ) : (
                        `#${r.rank}`
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-semibold text-zinc-900">{r.studentName}</div>
                      <div className="text-xs text-zinc-500 font-mono mt-0.5">
                        Roll {r.rollNumber || 'N/A'} · {r.email}
                      </div>
                    </td>
                    <td className="px-5 py-4 font-bold text-emerald-700 tabular-nums">
                      {r.totalScore} / {r.maxScore} M
                    </td>
                    <td className="px-5 py-4 text-zinc-700 font-medium tabular-nums">{r.percentage}%</td>
                    <td className="px-5 py-4 font-mono font-semibold text-indigo-700 tabular-nums">
                      {r.percentile}%ile
                    </td>
                    <td className="px-5 py-4 text-xs">
                      <span className="text-emerald-700 font-semibold">{r.correctCount} right</span> ·{' '}
                      <span className="text-rose-600">{r.incorrectCount} wrong</span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                          r.isPublished
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {r.isPublished ? 'Published' : 'Draft'}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-zinc-400 text-sm">
                    No published or evaluated results yet. Evaluate submissions in the Evaluation Center first.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
