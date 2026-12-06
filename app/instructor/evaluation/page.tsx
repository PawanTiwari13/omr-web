'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, useMutation } from '@tanstack/react-query';
import { fetchWithAuth } from '../../../lib/api';
import { Exam, Submission } from '../../../lib/types';
import {
  CheckCircle2,
  Play,
  RotateCw,
  Eye,
  CheckCheck,
  Share2,
  AlertCircle,
  X,
} from 'lucide-react';

function EvaluationCenterContent() {
  const searchParams = useSearchParams();
  const initialExamId = searchParams.get('examId') || '';

  const [selectedExamId, setSelectedExamId] = useState<string>(initialExamId);
  const [selectedSubmission, setSelectedSubmission] = useState<any>(null);
  const [overrideQNum, setOverrideQNum] = useState<number | null>(null);
  const [overrideAnswer, setOverrideAnswer] = useState<string>('A');
  const [overrideNote, setOverrideNote] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const { data: exams } = useQuery<Exam[]>({
    queryKey: ['instructor-exams'],
    queryFn: () => fetchWithAuth('/exams/instructor/all'),
  });

  useEffect(() => {
    if (exams && exams.length > 0 && !selectedExamId) {
      setSelectedExamId(exams[0].id);
    }
  }, [exams, selectedExamId]);

  const { data: centerStats, refetch: refetchStats } = useQuery<any>({
    queryKey: ['evaluation-center-stats', selectedExamId],
    queryFn: () => fetchWithAuth(`/evaluations/exam/${selectedExamId}/center-stats`),
    enabled: !!selectedExamId,
  });

  const {
    data: submissions,
    isLoading: submissionsLoading,
    refetch: refetchSubmissions,
  } = useQuery<Submission[]>({
    queryKey: ['exam-submissions', selectedExamId],
    queryFn: () => fetchWithAuth(`/submissions/exam/${selectedExamId}`),
    enabled: !!selectedExamId,
  });

  const processSingleMutation = useMutation({
    mutationFn: (submissionId: string) =>
      fetchWithAuth(`/evaluations/submission/${submissionId}/process`, { method: 'POST' }),
    onSuccess: (data: any) => {
      refetchSubmissions();
      refetchStats();
      setSuccessMsg(
        `Sheet evaluated — Status: ${data.status}, Score: ${data.evaluation?.totalScore}/${data.evaluation?.maxScore}`,
      );
      setTimeout(() => setSuccessMsg(''), 5000);
    },
    onError: (err: any) => {
      setErrorMsg(err.message || 'Evaluation failed');
    },
  });

  const processAllMutation = useMutation({
    mutationFn: () =>
      fetchWithAuth(`/evaluations/exam/${selectedExamId}/process-all`, { method: 'POST' }),
    onSuccess: (data: any) => {
      refetchSubmissions();
      refetchStats();
      setSuccessMsg(`Batch evaluation complete: ${data.processed} evaluated, ${data.failed} failed.`);
      setTimeout(() => setSuccessMsg(''), 5000);
    },
    onError: (err: any) => {
      setErrorMsg(err.message || 'Batch evaluation failed');
    },
  });

  const approveMutation = useMutation({
    mutationFn: (evalId: string) =>
      fetchWithAuth(`/evaluations/${evalId}/approve`, { method: 'POST' }),
    onSuccess: () => {
      refetchSubmissions();
      refetchStats();
      if (selectedSubmission) {
        setSelectedSubmission((prev: any) => ({
          ...prev,
          status: 'EVALUATED',
          evaluations: [{ ...prev.evaluations[0], status: 'APPROVED' }],
        }));
      }
      setSuccessMsg('Evaluation approved.');
      setTimeout(() => setSuccessMsg(''), 4000);
    },
  });

  const overrideMutation = useMutation({
    mutationFn: ({ subId, qNum, ans, note }: { subId: string; qNum: number; ans: string; note: string }) =>
      fetchWithAuth(`/evaluations/submission/${subId}/override`, {
        method: 'POST',
        body: JSON.stringify({ questionNumber: qNum, finalAnswer: ans, reviewNotes: note }),
      }),
    onSuccess: async () => {
      if (selectedSubmission) {
        const fresh = await fetchWithAuth(`/submissions/${selectedSubmission.id}`);
        setSelectedSubmission(fresh);
      }
      refetchSubmissions();
      refetchStats();
      setOverrideQNum(null);
      setOverrideNote('');
      setSuccessMsg('Response updated and score recalculated.');
      setTimeout(() => setSuccessMsg(''), 4000);
    },
  });

  const publishMutation = useMutation({
    mutationFn: () => fetchWithAuth(`/results/exam/${selectedExamId}/publish`, { method: 'POST' }),
    onSuccess: (data: any) => {
      refetchStats();
      setSuccessMsg(data.message || 'Results published to students.');
      setTimeout(() => setSuccessMsg(''), 6000);
    },
    onError: (err: any) => {
      setErrorMsg(err.message || 'Failed to publish results');
    },
  });

  const handleOpenInspection = async (sub: Submission) => {
    try {
      const details = await fetchWithAuth(`/submissions/${sub.id}`);
      setSelectedSubmission(details);
    } catch (_) {
      setSelectedSubmission(sub);
    }
  };

  const stats = centerStats?.stats || {
    totalAssigned: 0,
    totalSubmissions: 0,
    pending: 0,
    processing: 0,
    evaluated: 0,
    reviewRequired: 0,
    failed: 0,
    publishedResults: 0,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-stone-200/90">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-1">
            Optical Grading
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-900 tracking-[-0.025em]">
            Evaluation Center
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Run optical mark recognition, inspect flagged bubbles, apply overrides, and publish results.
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

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {[
          { label: 'Assigned', val: stats.totalAssigned, color: 'text-zinc-900' },
          { label: 'Submitted', val: stats.totalSubmissions, color: 'text-indigo-700' },
          { label: 'Pending', val: stats.pending, color: 'text-amber-700' },
          { label: 'Review Req.', val: stats.reviewRequired, color: 'text-violet-700' },
          { label: 'Evaluated', val: stats.evaluated, color: 'text-emerald-700' },
          { label: 'Failed', val: stats.failed, color: 'text-rose-700' },
          { label: 'Published', val: stats.publishedResults, color: 'text-zinc-900' },
        ].map((item) => (
          <div
            key={item.label}
            className="bg-white border border-stone-200/90 rounded-xl p-3.5 text-center shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
          >
            <div className="text-[11px] text-zinc-500 font-medium">{item.label}</div>
            <div className={`text-xl font-bold mt-1 tabular-nums ${item.color}`}>{item.val}</div>
          </div>
        ))}
      </div>

      {/* Batch Action Bar */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div>
          <h2 className="text-sm font-bold text-zinc-900">Batch Processing &amp; Release</h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Evaluate pending sheets with OpenCV alignment, review any ambiguous bubbles, then release scorecards.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={processAllMutation.isPending || stats.pending + stats.reviewRequired === 0}
            onClick={() => processAllMutation.mutate()}
            className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-semibold transition flex items-center gap-2 disabled:opacity-40"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{processAllMutation.isPending ? 'Processing...' : 'Process All Pending'}</span>
          </button>

          <button
            type="button"
            disabled={publishMutation.isPending || stats.evaluated === 0}
            onClick={() => publishMutation.mutate()}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition flex items-center gap-2 disabled:opacity-40"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{publishMutation.isPending ? 'Publishing...' : 'Publish Results'}</span>
          </button>
        </div>
      </div>

      {/* Submissions Table */}
      <div className="bg-white border border-stone-200/90 rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="px-6 py-4 border-b border-stone-200/80 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-zinc-900">Submitted OMR Sheets</h2>
            <p className="text-xs text-zinc-500 mt-0.5">Candidate uploads awaiting processing or review</p>
          </div>
          <button
            type="button"
            onClick={() => refetchSubmissions()}
            className="text-xs text-indigo-600 hover:text-indigo-800 flex items-center gap-1.5 font-semibold"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-[#FAF9F6] text-zinc-500 border-b border-stone-200/80 text-xs">
              <tr>
                <th className="px-6 py-3 font-semibold">Candidate</th>
                <th className="px-5 py-3 font-semibold">File</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Set</th>
                <th className="px-5 py-3 font-semibold">Score</th>
                <th className="px-5 py-3 font-semibold">Submitted</th>
                <th className="px-6 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {submissionsLoading ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-zinc-400 text-sm">
                    Loading submissions...
                  </td>
                </tr>
              ) : submissions && submissions.length > 0 ? (
                submissions.map((sub) => {
                  const latestEval = sub.evaluations && sub.evaluations.length > 0 ? sub.evaluations[0] : null;
                  return (
                    <tr key={sub.id} className="hover:bg-stone-50/70 transition">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-zinc-900">{sub.student?.name}</div>
                        <div className="text-xs text-zinc-500 font-mono mt-0.5">
                          Roll {sub.student?.rollNumber || 'N/A'} · {sub.student?.email}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className="font-mono text-zinc-700 text-xs font-medium">{sub.fileType}</span>
                        <div className="text-xs text-zinc-400">{Math.round(sub.fileSize / 1024)} KB</div>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            sub.status === 'EVALUATED'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : sub.status === 'REVIEW_REQUIRED'
                              ? 'bg-violet-50 text-violet-700 border-violet-200'
                              : sub.status === 'PROCESSING'
                              ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                              : sub.status === 'FAILED'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {sub.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className="font-mono font-bold text-zinc-800 bg-stone-100 px-2 py-0.5 rounded-md text-xs border border-stone-200">
                          Set {sub.detectedSetCode || 'A'}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        {latestEval ? (
                          <div className="font-bold text-emerald-700 tabular-nums">
                            {latestEval.totalScore} / {latestEval.maxScore}
                            <span className="text-xs text-zinc-500 font-normal ml-1.5">
                              ({latestEval.percentage}%)
                            </span>
                          </div>
                        ) : (
                          <span className="text-zinc-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-zinc-500 text-xs tabular-nums">
                        {new Date(sub.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            disabled={processSingleMutation.isPending}
                            onClick={() => processSingleMutation.mutate(sub.id)}
                            className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80 rounded-lg text-xs font-semibold transition"
                          >
                            Evaluate
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenInspection(sub)}
                            className="px-3 py-1.5 bg-white hover:bg-stone-50 text-zinc-700 border border-stone-300 rounded-lg text-xs font-semibold transition inline-flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Inspect</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-zinc-400 text-sm">
                    No OMR submissions received yet for this examination.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inspection & Manual Override Modal */}
      {selectedSubmission && (
        <div className="fixed inset-0 z-50 bg-zinc-900/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-stone-200 rounded-2xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden text-zinc-900 shadow-2xl">
            <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-zinc-900 flex flex-wrap items-center gap-2">
                  <span>{selectedSubmission.student?.name}</span>
                  <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                    Roll {selectedSubmission.student?.rollNumber || 'N/A'}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-stone-100 text-zinc-700 border border-stone-200">
                    Set {selectedSubmission.detectedSetCode || 'A'}
                  </span>
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Review optical detections, override ambiguous marks, and approve the final score.
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                {selectedSubmission.evaluations?.[0] && (
                  <button
                    type="button"
                    onClick={() => approveMutation.mutate(selectedSubmission.evaluations[0].id)}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5"
                  >
                    <CheckCheck className="w-4 h-4" />
                    <span>Approve Evaluation</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedSubmission(null)}
                  className="p-1.5 text-zinc-400 hover:text-zinc-900 rounded-lg hover:bg-stone-100"
                  aria-label="Close modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {selectedSubmission.evaluations?.[0] && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-[#FAF9F6] p-4 rounded-xl border border-stone-200 text-center">
                  <div>
                    <div className="text-xs text-zinc-500">Total Score</div>
                    <div className="text-lg font-bold text-emerald-700 mt-0.5 tabular-nums">
                      {selectedSubmission.evaluations[0].totalScore} / {selectedSubmission.evaluations[0].maxScore}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-zinc-500">Percentage</div>
                    <div className="text-lg font-bold text-zinc-900 mt-0.5 tabular-nums">
                      {selectedSubmission.evaluations[0].percentage}%
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-zinc-500">Correct</div>
                    <div className="text-lg font-bold text-emerald-700 mt-0.5 tabular-nums">
                      {selectedSubmission.evaluations[0].correctCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-zinc-500">Incorrect</div>
                    <div className="text-lg font-bold text-rose-700 mt-0.5 tabular-nums">
                      {selectedSubmission.evaluations[0].incorrectCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-zinc-500">Blank</div>
                    <div className="text-lg font-bold text-zinc-600 mt-0.5 tabular-nums">
                      {selectedSubmission.evaluations[0].unansweredCount}
                    </div>
                  </div>
                </div>
              )}

              <div>
                <h4 className="text-xs font-bold text-zinc-700 uppercase tracking-wider mb-3">
                  Detected Responses &amp; Confidence
                </h4>
                <div className="border border-stone-200 rounded-xl overflow-hidden max-h-80 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAF9F6] text-zinc-500 border-b border-stone-200 sticky top-0">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Q</th>
                        <th className="px-4 py-2.5 font-semibold">Answer</th>
                        <th className="px-4 py-2.5 font-semibold">Conf.</th>
                        <th className="px-4 py-2.5 font-semibold">Fill Density (A / B / C / D)</th>
                        <th className="px-4 py-2.5 font-semibold">Status</th>
                        <th className="px-4 py-2.5 font-semibold">Notes</th>
                        <th className="px-4 py-2.5 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {selectedSubmission.responses?.map((r: any) => {
                        const fills = JSON.parse(r.fillPercentages || '{}');
                        const isAmbiguous = r.status === 'AMBIGUOUS';
                        return (
                          <tr
                            key={r.questionNumber}
                            className={isAmbiguous ? 'bg-violet-50/50' : 'hover:bg-stone-50'}
                          >
                            <td className="px-4 py-2.5 font-mono font-bold text-zinc-900">Q{r.questionNumber}</td>
                            <td className="px-4 py-2.5">
                              <span className="font-mono font-bold text-indigo-700 px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200">
                                {r.finalAnswer || r.detectedAnswer}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 font-mono text-zinc-700 tabular-nums">
                              {Math.round(r.confidence * 100)}%
                            </td>
                            <td className="px-4 py-2.5 font-mono text-zinc-500 tabular-nums">
                              {Math.round((fills.A || 0) * 100)}% · {Math.round((fills.B || 0) * 100)}% ·{' '}
                              {Math.round((fills.C || 0) * 100)}% · {Math.round((fills.D || 0) * 100)}%
                            </td>
                            <td className="px-4 py-2.5">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                                  r.status === 'OVERRIDDEN'
                                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                    : isAmbiguous
                                    ? 'bg-violet-50 text-violet-700 border-violet-200'
                                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                }`}
                              >
                                {r.status}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-amber-800">{r.reviewNotes || '—'}</td>
                            <td className="px-4 py-2.5 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setOverrideQNum(r.questionNumber);
                                  setOverrideAnswer(r.finalAnswer || r.detectedAnswer || 'A');
                                }}
                                className="px-2.5 py-1 bg-white hover:bg-stone-100 text-zinc-700 border border-stone-300 rounded-md font-semibold transition"
                              >
                                Override
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {overrideQNum !== null && (
                <div className="bg-[#FAF9F6] p-4 rounded-xl border border-stone-300 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-900">
                      Manual Override — Question {overrideQNum}
                    </span>
                    <button
                      type="button"
                      onClick={() => setOverrideQNum(null)}
                      className="text-xs text-zinc-500 hover:text-zinc-900 font-medium"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <div className="flex items-center gap-1.5">
                      {['A', 'B', 'C', 'D', 'EMPTY', 'MULTI'].map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setOverrideAnswer(opt)}
                          className={`px-2.5 py-1.5 rounded-lg font-bold font-mono transition ${
                            overrideAnswer === opt
                              ? 'bg-zinc-900 text-white'
                              : 'bg-white border border-stone-300 text-zinc-700 hover:border-zinc-500'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>

                    <input
                      type="text"
                      placeholder="Audit note (e.g. Light pencil mark verified)"
                      value={overrideNote}
                      onChange={(e) => setOverrideNote(e.target.value)}
                      className="flex-1 min-w-[200px] bg-white border border-stone-300 rounded-lg px-3 py-1.5 text-xs text-zinc-900"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        overrideMutation.mutate({
                          subId: selectedSubmission.id,
                          qNum: overrideQNum,
                          ans: overrideAnswer,
                          note: overrideNote || 'Manually verified by instructor',
                        })
                      }
                      className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-xs transition"
                    >
                      Apply Override
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function OMREvaluationCenterPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-zinc-500">Loading evaluation center...</div>}>
      <EvaluationCenterContent />
    </Suspense>
  );
}
