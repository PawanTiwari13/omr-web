'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchWithAuth, resolveStorageUrl } from '../../../lib/api';
import { Exam } from '../../../lib/types';
import {
  FileCheck2,
  Download,
  Printer,
  QrCode,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Eye,
} from 'lucide-react';

function OMRTemplateContent() {
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const initialExamId = searchParams.get('examId') || '';

  const [selectedExamId, setSelectedExamId] = useState<string>(initialExamId);
  const [selectedSet, setSelectedSet] = useState<string>('A');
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

  const { data: templates } = useQuery<any[]>({
    queryKey: ['exam-templates', selectedExamId],
    queryFn: () => fetchWithAuth(`/omr-templates/exam/${selectedExamId}`),
    enabled: !!selectedExamId,
  });

  const generateMutation = useMutation({
    mutationFn: () =>
      fetchWithAuth(`/omr-templates/exam/${selectedExamId}/generate?setCode=${selectedSet}`, {
        method: 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exam-templates', selectedExamId] });
      setSuccessMsg(`Printable A4 OMR template generated for Set ${selectedSet}.`);
      setTimeout(() => setSuccessMsg(''), 5000);
    },
    onError: (err: any) => {
      setErrorMsg(err.message || 'Failed to generate template');
    },
  });

  const activeTemplate = templates && templates.length > 0 ? templates[0] : null;
  const currentExam = exams?.find((e) => e.id === selectedExamId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-stone-200/90">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-1">
            Print Production
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-900 tracking-[-0.025em]">
            OMR Template Generator
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Generate printable A4 PDF OMR answer sheets with corner alignment anchors and QR codes.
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

      {/* Control Strip */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div>
          <h2 className="text-sm font-bold text-zinc-900">Generate Vector PDF Sheet</h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Spec: <strong className="text-zinc-800">{currentExam?.totalQuestions || 50} MCQs</strong> · 4 options (A–D) · 200 DPI canonical alignment grid.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-stone-100 rounded-xl border border-stone-200/80 text-xs">
            <span className="text-zinc-500 font-semibold px-2">Set</span>
            {['A', 'B', 'C', 'D'].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSelectedSet(s)}
                className={`w-7 h-7 rounded-lg font-bold text-xs transition ${
                  selectedSet === s
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={generateMutation.isPending}
            onClick={() => generateMutation.mutate()}
            className="px-4 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-semibold transition flex items-center gap-2 disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            <span>{generateMutation.isPending ? 'Generating...' : `Generate Set ${selectedSet}`}</span>
          </button>
        </div>
      </div>

      {/* Preview + Specs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-stone-200/90 rounded-2xl p-6 flex flex-col items-center shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="w-full flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-zinc-900 flex items-center gap-2">
              <Eye className="w-4 h-4 text-indigo-600" />
              <span>Template Preview</span>
            </h3>
            <span className="text-xs text-zinc-500 font-mono">A4 · 210 × 297 mm</span>
          </div>

          {activeTemplate?.previewImagePath ? (
            <div className="omr-paper-frame bg-[#FAF9F6] rounded-xl p-4 border border-stone-200 max-w-lg w-full">
              <img
                src={resolveStorageUrl(activeTemplate.previewImagePath)}
                alt="OMR Template Preview"
                className="w-full h-auto object-contain rounded-lg shadow-md border border-stone-200 bg-white"
              />
            </div>
          ) : (
            <div className="w-full h-96 rounded-xl border border-dashed border-stone-300 bg-[#FAF9F6] flex flex-col items-center justify-center text-zinc-500 text-xs gap-3">
              <FileCheck2 className="w-8 h-8 text-zinc-400" />
              <span>No template generated yet for this exam. Click Generate above.</span>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="bg-white border border-stone-200/90 rounded-2xl p-6 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <h3 className="text-sm font-bold text-zinc-900 flex items-center gap-2">
              <Printer className="w-4 h-4 text-emerald-600" />
              <span>Print &amp; Download</span>
            </h3>

            {activeTemplate?.pdfPath ? (
              <div className="space-y-3">
                <a
                  href={resolveStorageUrl(activeTemplate.pdfPath)}
                  target="_blank"
                  rel="noreferrer"
                  download
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-2 transition"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Printable PDF</span>
                </a>
                <p className="text-xs text-zinc-500 leading-relaxed">
                  Print at 100% actual size on standard A4 paper (75–80 GSM) with page scaling disabled.
                </p>
              </div>
            ) : (
              <p className="text-xs text-zinc-500">Generate a template first to unlock PDF download.</p>
            )}
          </div>

          <div className="bg-white border border-stone-200/90 rounded-2xl p-6 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <h3 className="text-sm font-bold text-zinc-900 flex items-center gap-2">
              <QrCode className="w-4 h-4 text-indigo-600" />
              <span>Optical Specifications</span>
            </h3>

            <div className="text-xs space-y-2.5 divide-y divide-stone-100">
              <div className="flex justify-between pt-1">
                <span className="text-zinc-500">QR Metadata</span>
                <span className="font-semibold text-zinc-900">JSON Exam &amp; Set ID</span>
              </div>
              <div className="flex justify-between pt-2.5">
                <span className="text-zinc-500">Corner Anchors</span>
                <span className="font-mono font-semibold text-zinc-900">4 Squares (94.5 px)</span>
              </div>
              <div className="flex justify-between pt-2.5">
                <span className="text-zinc-500">Bubble Radius</span>
                <span className="font-mono font-semibold text-zinc-900">14 px (0.82r inner)</span>
              </div>
              <div className="flex justify-between pt-2.5">
                <span className="text-zinc-500">Canonical Canvas</span>
                <span className="font-mono font-semibold text-zinc-900">1654 × 2339 px</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OMRTemplateGeneratorPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-zinc-500">Loading templates...</div>}>
      <OMRTemplateContent />
    </Suspense>
  );
}
