'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { fetchWithAuth, resolveStorageUrl } from '../../../lib/api';
import { AssignedExam } from '../../../lib/types';
import {
  Download,
  Upload,
  Clock,
  FileText,
  FileCheck2,
} from 'lucide-react';

export default function StudentExamsPage() {
  const { data: assignedExams, isLoading } = useQuery<AssignedExam[]>({
    queryKey: ['student-assigned-exams'],
    queryFn: () => fetchWithAuth('/exams/student/assigned'),
  });

  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-stone-200/90">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 mb-1">
          Examinations
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-900 tracking-[-0.025em]">
          Assigned Examinations
        </h1>
        <p className="text-sm text-zinc-500 mt-1">
          Review physical OMR marking rules, download templates, and submit completed sheets.
        </p>
      </div>

      {/* Physical Instructions */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-6 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <h2 className="text-sm font-bold text-zinc-900 flex items-center gap-2">
          <FileText className="w-4 h-4 text-emerald-600" />
          <span>OMR Sheet Marking Guidelines</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
          <div className="bg-[#FAF9F6] p-4 rounded-xl border border-stone-200/80">
            <div className="font-semibold text-zinc-900 mb-1">1. Dark Ballpoint Pen</div>
            <p className="text-zinc-600 leading-relaxed">
              Use a blue or black ballpoint pen and darken each bubble completely. Avoid faint ticks or cross marks.
            </p>
          </div>
          <div className="bg-[#FAF9F6] p-4 rounded-xl border border-stone-200/80">
            <div className="font-semibold text-zinc-900 mb-1">2. Keep Corners Visible</div>
            <p className="text-zinc-600 leading-relaxed">
              Keep the sheet flat without creases. Ensure all 4 black corner alignment squares remain clean and unobstructed.
            </p>
          </div>
          <div className="bg-[#FAF9F6] p-4 rounded-xl border border-stone-200/80">
            <div className="font-semibold text-zinc-900 mb-1">3. Even Lighting on Scan</div>
            <p className="text-zinc-600 leading-relaxed">
              Capture in good, even lighting and verify that both the bubbles and top-right QR code are sharp before uploading.
            </p>
          </div>
        </div>
      </div>

      {/* Exam Cards */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="text-center py-12 text-zinc-400 text-sm">Loading assigned examinations...</div>
        ) : assignedExams && assignedExams.length > 0 ? (
          assignedExams.map((exam) => (
            <div
              key={exam.examId}
              className="bg-white border border-stone-200/90 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-lg border border-emerald-200">
                    {exam.code}
                  </span>
                  <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-stone-100 text-zinc-700 border border-stone-200">
                    {exam.type}
                  </span>
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                      exam.submissionStatus === 'EVALUATED'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : exam.submissionStatus === 'SUBMITTED' || exam.submissionStatus === 'PENDING'
                        ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                        : 'bg-stone-100 text-zinc-600 border-stone-200'
                    }`}
                  >
                    {exam.submissionStatus.replace('_', ' ')}
                  </span>
                </div>

                <h3 className="text-base font-bold text-zinc-900">{exam.title}</h3>

                <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-500 pt-0.5">
                  <div className="flex items-center gap-1.5">
                    <FileCheck2 className="w-3.5 h-3.5 text-zinc-400" />
                    <span>{exam.totalQuestions} Questions</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-zinc-400" />
                    <span>{exam.durationMinutes} min</span>
                  </div>
                  <span className="font-semibold text-zinc-700">Max {exam.maxMarks} M</span>
                </div>
              </div>

              <div className="flex sm:flex-col items-stretch sm:items-end gap-2 shrink-0">
                {exam.templatePdfUrl && (
                  <a
                    href={resolveStorageUrl(exam.templatePdfUrl)}
                    target="_blank"
                    rel="noreferrer"
                    download
                    className="px-4 py-2 bg-white hover:bg-stone-50 text-zinc-800 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 border border-stone-300"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download OMR PDF</span>
                  </a>
                )}

                <Link
                  href={`/student/submit?examId=${exam.examId}`}
                  className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{exam.submissionStatus === 'NOT_SUBMITTED' ? 'Submit OMR Sheet' : 'Re-submit Sheet'}</span>
                </Link>

                {exam.hasPublishedResult && (
                  <Link
                    href={`/student/results/${exam.slug || exam.examId}`}
                    className="text-xs text-emerald-700 hover:underline font-semibold text-right pt-0.5"
                  >
                    View Published Results →
                  </Link>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-12 bg-white border border-stone-200 rounded-2xl text-zinc-500 text-sm">
            No examinations currently assigned.
          </div>
        )}
      </div>
    </div>
  );
}
