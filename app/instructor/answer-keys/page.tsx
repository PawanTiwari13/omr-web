'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchWithAuth } from '../../../lib/api';
import { Exam } from '../../../lib/types';
import {
  KeyRound,
  Save,
  CheckCircle2,
  AlertCircle,
  History,
  Gift,
  Ban,
} from 'lucide-react';

function AnswerKeyContent() {
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const initialExamId = searchParams.get('examId') || '';

  const [selectedExamId, setSelectedExamId] = useState<string>(initialExamId);
  const [activeSet, setActiveSet] = useState<string>('A');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [posMarks, setPosMarks] = useState<number>(4.0);
  const [negMarks, setNegMarks] = useState<number>(1.0);
  const [unansMarks, setUnansMarks] = useState<number>(0.0);
  const [changeSummary, setChangeSummary] = useState('');
  const [items, setItems] = useState<any[]>([]);

  const { data: exams } = useQuery<Exam[]>({
    queryKey: ['instructor-exams'],
    queryFn: () => fetchWithAuth('/exams/instructor/all'),
  });

  useEffect(() => {
    if (exams && exams.length > 0 && !selectedExamId) {
      setSelectedExamId(exams[0].id);
    }
  }, [exams, selectedExamId]);

  const { data: answerKeys } = useQuery<any[]>({
    queryKey: ['exam-answer-keys', selectedExamId],
    queryFn: () => fetchWithAuth(`/answer-keys/exam/${selectedExamId}`),
    enabled: !!selectedExamId,
  });

  useEffect(() => {
    if (!answerKeys) return;
    const currentKey = answerKeys.find((k) => k.setCode === activeSet);
    if (currentKey && currentKey.items && currentKey.items.length > 0) {
      setItems(currentKey.items);
      setPosMarks(currentKey.positiveMarks ?? 4.0);
      setNegMarks(currentKey.negativeMarks ?? 1.0);
      setUnansMarks(currentKey.unansweredMarks ?? 0.0);
    } else {
      const cycle = ['A', 'B', 'C', 'D'];
      const defaultItems = [];
      const totalQ = exams?.find((e) => e.id === selectedExamId)?.totalQuestions || 50;
      for (let i = 1; i <= totalQ; i++) {
        defaultItems.push({
          questionNumber: i,
          correctAnswer: cycle[(i - 1) % 4],
          subject: i <= 25 ? 'Physics' : 'Chemistry',
          positiveMarks: posMarks,
          negativeMarks: negMarks,
          isBonus: false,
          isDropped: false,
        });
      }
      setItems(defaultItems);
    }
  }, [answerKeys, activeSet, selectedExamId, exams]);

  const saveMutation = useMutation({
    mutationFn: (payload: any) =>
      fetchWithAuth(`/answer-keys/exam/${selectedExamId}`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exam-answer-keys', selectedExamId] });
      setSuccessMsg(`Answer key for Set ${activeSet} saved and versioned.`);
      setChangeSummary('');
      setTimeout(() => setSuccessMsg(''), 5000);
    },
    onError: (err: any) => {
      setErrorMsg(err.message || 'Failed to save answer key');
    },
  });

  const handleAnswerSelect = (qNum: number, ans: string) => {
    setItems((prev) =>
      prev.map((it) => (it.questionNumber === qNum ? { ...it, correctAnswer: ans } : it)),
    );
  };

  const handleBonusToggle = (qNum: number) => {
    setItems((prev) =>
      prev.map((it) => (it.questionNumber === qNum ? { ...it, isBonus: !it.isBonus } : it)),
    );
  };

  const handleDroppedToggle = (qNum: number) => {
    setItems((prev) =>
      prev.map((it) => (it.questionNumber === qNum ? { ...it, isDropped: !it.isDropped } : it)),
    );
  };

  const handleSave = () => {
    saveMutation.mutate({
      setCode: activeSet,
      name: `Official Answer Key - Set ${activeSet}`,
      positiveMarks: Number(posMarks),
      negativeMarks: Number(negMarks),
      unansweredMarks: Number(unansMarks),
      changeSummary: changeSummary || `Updated Set ${activeSet} key`,
      items: items.map((it) => ({
        questionNumber: it.questionNumber,
        correctAnswer: it.correctAnswer,
        subject: it.subject || 'General',
        positiveMarks: it.positiveMarks !== undefined ? Number(it.positiveMarks) : Number(posMarks),
        negativeMarks: it.negativeMarks !== undefined ? Number(it.negativeMarks) : Number(negMarks),
        isBonus: !!it.isBonus,
        isDropped: !!it.isDropped,
      })),
    });
  };

  const currentKey = answerKeys?.find((k) => k.setCode === activeSet);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-stone-200/90">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-1">
            Grading Rules
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-900 tracking-[-0.025em]">
            Answer Key Management
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Configure multi-set keys, positive/negative marking rules, bonus or dropped items, and version history.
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

      {/* Set Selector & Marking Scheme */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-5 space-y-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-zinc-500 mr-1">Paper Set:</span>
            <div className="inline-flex p-1 rounded-xl bg-stone-100 border border-stone-200/80 gap-1">
              {['A', 'B', 'C', 'D'].map((set) => (
                <button
                  key={set}
                  type="button"
                  onClick={() => setActiveSet(set)}
                  className={`px-3.5 py-1.5 rounded-lg font-semibold text-xs transition ${
                    activeSet === set
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-500 hover:text-zinc-900'
                  }`}
                >
                  Set {set}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={saveMutation.isPending}
            onClick={handleSave}
            className="px-4 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-semibold transition flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saveMutation.isPending ? 'Saving...' : `Save Set ${activeSet} Key`}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5 pt-4 border-t border-stone-100 text-xs">
          <div>
            <label className="block text-zinc-600 font-semibold mb-1">Correct Marks (+)</label>
            <input
              type="number"
              step="0.5"
              value={posMarks}
              onChange={(e) => setPosMarks(Number(e.target.value))}
              className="w-full bg-[#FAF9F6] border border-stone-300 rounded-xl px-3 py-2 text-emerald-700 font-bold font-mono focus:outline-none focus:bg-white focus:border-indigo-600"
            />
          </div>
          <div>
            <label className="block text-zinc-600 font-semibold mb-1">Negative Penalty (-)</label>
            <input
              type="number"
              step="0.25"
              value={negMarks}
              onChange={(e) => setNegMarks(Number(e.target.value))}
              className="w-full bg-[#FAF9F6] border border-stone-300 rounded-xl px-3 py-2 text-rose-700 font-bold font-mono focus:outline-none focus:bg-white focus:border-indigo-600"
            />
          </div>
          <div>
            <label className="block text-zinc-600 font-semibold mb-1">Unanswered Marks</label>
            <input
              type="number"
              step="0.5"
              value={unansMarks}
              onChange={(e) => setUnansMarks(Number(e.target.value))}
              className="w-full bg-[#FAF9F6] border border-stone-300 rounded-xl px-3 py-2 text-zinc-700 font-bold font-mono focus:outline-none focus:bg-white focus:border-indigo-600"
            />
          </div>
          <div>
            <label className="block text-zinc-600 font-semibold mb-1">Version Change Note</label>
            <input
              type="text"
              placeholder="e.g. Revised Q14 after review"
              value={changeSummary}
              onChange={(e) => setChangeSummary(e.target.value)}
              className="w-full bg-[#FAF9F6] border border-stone-300 rounded-xl px-3 py-2 text-zinc-900 focus:outline-none focus:bg-white focus:border-indigo-600"
            />
          </div>
        </div>
      </div>

      {/* Bubble Grid */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-sm font-bold text-zinc-900 flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-indigo-600" />
              <span>Answer Mapping — Set {activeSet}</span>
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Select the correct bubble per question, or toggle Bonus (gift) / Dropped (ban) flags.
            </p>
          </div>
          {currentKey?.version && (
            <span className="text-xs font-mono bg-stone-100 px-3 py-1 rounded-full border border-stone-200 text-zinc-700">
              Version <strong className="text-zinc-900">v{currentKey.version}</strong>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {items.map((it) => (
            <div
              key={it.questionNumber}
              className={`p-3 rounded-xl border transition ${
                it.isBonus
                  ? 'bg-violet-50/70 border-violet-200'
                  : it.isDropped
                  ? 'bg-amber-50/70 border-amber-200'
                  : 'bg-[#FAF9F6] border-stone-200/80 hover:border-stone-300'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono font-bold text-xs text-zinc-800">Q{it.questionNumber}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleBonusToggle(it.questionNumber)}
                    className={`p-1 rounded-md transition ${
                      it.isBonus ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-violet-600 hover:bg-violet-50'
                    }`}
                    title="Bonus question (full marks to all)"
                  >
                    <Gift className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDroppedToggle(it.questionNumber)}
                    className={`p-1 rounded-md transition ${
                      it.isDropped ? 'bg-amber-600 text-white' : 'text-zinc-400 hover:text-amber-600 hover:bg-amber-50'
                    }`}
                    title="Drop question"
                  >
                    <Ban className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {['A', 'B', 'C', 'D'].map((opt) => {
                  const isSelected = it.correctAnswer === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleAnswerSelect(it.questionNumber, opt)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-bold font-mono transition ${
                        isSelected
                          ? 'bg-zinc-900 text-white shadow-xs'
                          : 'bg-white border border-stone-200 text-zinc-600 hover:border-zinc-400'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Version History */}
      {currentKey?.versions && currentKey.versions.length > 0 && (
        <div className="bg-white border border-stone-200/90 rounded-2xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <h2 className="text-sm font-bold text-zinc-900 mb-3 flex items-center gap-2">
            <History className="w-4 h-4 text-violet-600" />
            <span>Version History</span>
          </h2>
          <div className="divide-y divide-stone-100 text-xs">
            {currentKey.versions.map((ver: any) => (
              <div key={ver.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-zinc-900">v{ver.versionNumber}:</span>{' '}
                  <span className="text-zinc-700">{ver.changeSummary || 'Saved snapshot'}</span>
                  <div className="text-xs text-zinc-400 mt-0.5">By {ver.changedBy || 'Instructor'}</div>
                </div>
                <div className="text-xs text-zinc-500 font-mono">
                  {new Date(ver.createdAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AnswerKeyManagementPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-zinc-500">Loading answer keys...</div>}>
      <AnswerKeyContent />
    </Suspense>
  );
}
