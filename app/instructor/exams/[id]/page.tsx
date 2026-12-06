'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchWithAuth } from '../../../../lib/api';
import {
  ArrowLeft,
  Users,
  UserCheck,
  CheckCircle2,
  KeyRound,
  FileCheck2,
  Plus,
} from 'lucide-react';

export default function ExamDetailsPage() {
  const params = useParams();
  const examId = params.id as string;
  const queryClient = useQueryClient();
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [successMsg, setSuccessMsg] = useState('');

  const { data: exam, isLoading: examLoading } = useQuery<any>({
    queryKey: ['exam-details', examId],
    queryFn: () => fetchWithAuth(`/exams/${examId}`),
  });

  const { data: allStudents } = useQuery<any[]>({
    queryKey: ['all-students'],
    queryFn: () => fetchWithAuth('/users/students'),
  });

  const assignMutation = useMutation({
    mutationFn: (studentIds: string[]) =>
      fetchWithAuth(`/exams/${examId}/assign`, {
        method: 'POST',
        body: JSON.stringify({ studentIds }),
      }),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['exam-details', examId] });
      setSelectedStudentIds([]);
      setSuccessMsg(data.message || 'Students assigned successfully');
      setTimeout(() => setSuccessMsg(''), 4000);
    },
  });

  if (examLoading) {
    return <div className="p-10 text-center text-sm text-zinc-500">Loading examination details...</div>;
  }

  if (!exam) {
    return <div className="p-10 text-center text-sm text-rose-600">Examination not found.</div>;
  }

  const assignedStudentIdSet = new Set(exam.assignments?.map((a: any) => a.studentId) || []);
  const unassignedStudents = allStudents?.filter((s) => !assignedStudentIdSet.has(s.id)) || [];

  const handleToggleSelect = (id: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSelectAllUnassigned = () => {
    if (selectedStudentIds.length === unassignedStudents.length) {
      setSelectedStudentIds([]);
    } else {
      setSelectedStudentIds(unassignedStudents.map((s) => s.id));
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-stone-200/90">
        <Link
          href="/instructor/exams"
          className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-500 hover:text-zinc-900 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Examinations</span>
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/instructor/templates?examId=${exam.id}`}
            className="px-3 py-1.5 rounded-xl bg-white hover:bg-stone-50 text-zinc-700 border border-stone-300 text-xs font-semibold transition flex items-center gap-1.5"
          >
            <FileCheck2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>OMR Template</span>
          </Link>
          <Link
            href={`/instructor/answer-keys?examId=${exam.id}`}
            className="px-3 py-1.5 rounded-xl bg-white hover:bg-stone-50 text-zinc-700 border border-stone-300 text-xs font-semibold transition flex items-center gap-1.5"
          >
            <KeyRound className="w-3.5 h-3.5 text-indigo-600" />
            <span>Answer Keys</span>
          </Link>
          <Link
            href={`/instructor/evaluation?examId=${exam.id}`}
            className="px-3.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold transition flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Evaluation Center</span>
          </Link>
        </div>
      </div>

      {/* Exam Header Card */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex items-center gap-2.5 flex-wrap mb-3">
          <span className="text-xs font-mono font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-200/80">
            {exam.code}
          </span>
          {exam.slug && (
            <span className="text-xs font-mono text-zinc-500 bg-stone-100 px-2.5 py-1 rounded-lg border border-stone-200">
              /{exam.slug}
            </span>
          )}
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-stone-100 border border-stone-200 text-zinc-700">
            {exam.type}
          </span>
          <span
            className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
              exam.status === 'PUBLISHED'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            {exam.status}
          </span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-900 tracking-[-0.025em] mb-2">{exam.title}</h1>
        <p className="text-sm text-zinc-500 max-w-2xl">{exam.description || 'No description provided.'}</p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-5 border-t border-stone-100">
          <div>
            <div className="text-xs text-zinc-500 font-medium">Questions</div>
            <div className="text-xl font-bold text-zinc-900 mt-0.5 tabular-nums">{exam.totalQuestions}</div>
          </div>
          <div>
            <div className="text-xs text-zinc-500 font-medium">Maximum Marks</div>
            <div className="text-xl font-bold text-zinc-900 mt-0.5 tabular-nums">{exam.maxMarks} M</div>
          </div>
          <div>
            <div className="text-xs text-zinc-500 font-medium">Assigned Candidates</div>
            <div className="text-xl font-bold text-indigo-700 mt-0.5 tabular-nums">{exam.assignments?.length || 0}</div>
          </div>
          <div>
            <div className="text-xs text-zinc-500 font-medium">Sheets Submitted</div>
            <div className="text-xl font-bold text-emerald-700 mt-0.5 tabular-nums">{exam.submissions?.length || 0}</div>
          </div>
        </div>
      </div>

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Student Assignment Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Assigned */}
        <div className="bg-white border border-stone-200/90 rounded-2xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-zinc-900 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-emerald-600" />
              <span>Assigned Candidates ({exam.assignments?.length || 0})</span>
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">Students authorized to download and submit this exam</p>
          </div>

          <div className="divide-y divide-stone-100 max-h-96 overflow-y-auto">
            {exam.assignments && exam.assignments.length > 0 ? (
              exam.assignments.map((asgn: any) => (
                <div key={asgn.id} className="py-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-zinc-900 truncate">{asgn.student?.name}</div>
                    <div className="text-xs text-zinc-500 truncate">
                      Roll <span className="font-mono text-zinc-700">{asgn.student?.rollNumber || 'N/A'}</span> · {asgn.student?.email}
                    </div>
                  </div>
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border shrink-0 ${
                      asgn.status === 'EVALUATED'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : asgn.status === 'SUBMITTED'
                        ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                        : 'bg-stone-100 text-zinc-600 border-stone-200'
                    }`}
                  >
                    {asgn.status}
                  </span>
                </div>
              ))
            ) : (
              <div className="py-10 text-center text-xs text-zinc-400">
                No students assigned to this examination yet.
              </div>
            )}
          </div>
        </div>

        {/* Unassigned Pool */}
        <div className="bg-white border border-stone-200/90 rounded-2xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-zinc-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-600" />
                <span>Available Candidates ({unassignedStudents.length})</span>
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">Select students to assign to this examination</p>
            </div>
            {unassignedStudents.length > 0 && (
              <button
                type="button"
                onClick={handleSelectAllUnassigned}
                className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold"
              >
                {selectedStudentIds.length === unassignedStudents.length ? 'Deselect all' : 'Select all'}
              </button>
            )}
          </div>

          <div className="divide-y divide-stone-100 max-h-72 overflow-y-auto mb-4">
            {unassignedStudents.length > 0 ? (
              unassignedStudents.map((st) => {
                const isSelected = selectedStudentIds.includes(st.id);
                return (
                  <label
                    key={st.id}
                    className="py-2.5 px-2 flex items-center gap-3 hover:bg-stone-50 rounded-xl cursor-pointer transition"
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => handleToggleSelect(st.id)}
                      className="rounded border-stone-300 text-indigo-600 focus:ring-indigo-600 w-4 h-4"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-zinc-900 truncate">{st.name}</div>
                      <div className="text-xs text-zinc-500 font-mono truncate">
                        Roll {st.rollNumber || 'N/A'} · {st.email}
                      </div>
                    </div>
                  </label>
                );
              })
            ) : (
              <div className="py-10 text-center text-xs text-zinc-400">
                All registered students are already assigned to this examination.
              </div>
            )}
          </div>

          {unassignedStudents.length > 0 && (
            <button
              type="button"
              disabled={selectedStudentIds.length === 0 || assignMutation.isPending}
              onClick={() => assignMutation.mutate(selectedStudentIds)}
              className="w-full py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-semibold transition disabled:opacity-40 flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>
                {assignMutation.isPending
                  ? 'Assigning...'
                  : `Assign Selected (${selectedStudentIds.length})`}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
