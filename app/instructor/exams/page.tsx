'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchWithAuth } from '../../../lib/api';
import { Exam } from '../../../lib/types';
import {
  Plus,
  Search,
  CheckCircle2,
  Users,
  X,
  AlertCircle,
} from 'lucide-react';

export default function ExamsManagementPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [slug, setSlug] = useState('');
  const [type, setType] = useState('JEE');
  const [totalQuestions, setTotalQuestions] = useState(50);
  const [durationMinutes, setDurationMinutes] = useState(180);
  const [maxMarks, setMaxMarks] = useState(200);
  const [description, setDescription] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const { data: exams, isLoading } = useQuery<Exam[]>({
    queryKey: ['instructor-exams'],
    queryFn: () => fetchWithAuth('/exams/instructor/all'),
  });

  const createMutation = useMutation({
    mutationFn: (data: any) =>
      fetchWithAuth('/exams', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['instructor-exams'] });
      setIsCreateOpen(false);
      resetForm();
    },
    onError: (err: any) => {
      setErrorMsg(err.message || 'Failed to create examination');
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ examId, status }: { examId: string; status: string }) =>
      fetchWithAuth(`/exams/${examId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['instructor-exams'] });
    },
  });

  const resetForm = () => {
    setTitle('');
    setCode('');
    setSlug('');
    setType('JEE');
    setTotalQuestions(50);
    setDurationMinutes(180);
    setMaxMarks(200);
    setDescription('');
    setErrorMsg('');
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    createMutation.mutate({
      title,
      code,
      slug: slug || undefined,
      type,
      totalQuestions: Number(totalQuestions),
      durationMinutes: Number(durationMinutes),
      maxMarks: Number(maxMarks),
      description,
    });
  };

  const filteredExams = exams?.filter((exam) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      exam.title.toLowerCase().includes(q) ||
      exam.code.toLowerCase().includes(q) ||
      (exam.slug || '').toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'ALL' || exam.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-stone-200/90">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-1">
            Examinations
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-900 tracking-[-0.025em]">
            Examinations Management
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Create exams, manage publishing states, assign students, and access templates or keys.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsCreateOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold rounded-xl transition shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>Create Examination</span>
        </button>
      </div>

      {/* Search & Status Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            placeholder="Search by title, exam code, or slug..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-300 rounded-xl text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-600/15 focus:border-indigo-600 transition"
          />
        </div>
        <div className="inline-flex items-center p-1 rounded-xl bg-stone-100 border border-stone-200/80 gap-1 self-start">
          {['ALL', 'PUBLISHED', 'DRAFT', 'CLOSED'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                statusFilter === st
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Exam Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {isLoading ? (
          <div className="col-span-2 text-center py-12 text-zinc-400 text-sm">Loading examinations...</div>
        ) : filteredExams && filteredExams.length > 0 ? (
          filteredExams.map((exam) => (
            <div
              key={exam.id}
              className="bg-white border border-stone-200/90 hover:border-stone-300 rounded-2xl p-6 transition shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3.5 flex-wrap">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-mono font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-200/70">
                      {exam.code}
                    </span>
                    {exam.slug && (
                      <span
                        className="text-xs font-mono text-zinc-500 bg-stone-100 px-2 py-0.5 rounded-md border border-stone-200"
                        title={`Endpoint slug: ${exam.slug}`}
                      >
                        /{exam.slug}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                        exam.status === 'PUBLISHED'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : exam.status === 'DRAFT'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-stone-100 text-zinc-600 border-stone-200'
                      }`}
                    >
                      {exam.status}
                    </span>

                    {exam.status === 'DRAFT' && (
                      <button
                        type="button"
                        onClick={() => updateStatusMutation.mutate({ examId: exam.id, status: 'PUBLISHED' })}
                        className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-0.5 rounded-full font-semibold transition"
                      >
                        Publish
                      </button>
                    )}
                    {exam.status === 'PUBLISHED' && (
                      <button
                        type="button"
                        onClick={() => updateStatusMutation.mutate({ examId: exam.id, status: 'CLOSED' })}
                        className="text-xs bg-stone-100 hover:bg-stone-200 text-zinc-700 px-2.5 py-0.5 rounded-full font-medium transition"
                      >
                        Close
                      </button>
                    )}
                  </div>
                </div>

                <h3 className="text-base font-bold text-zinc-900 mb-1.5 leading-snug">{exam.title}</h3>
                <p className="text-xs text-zinc-500 mb-5 line-clamp-2 leading-relaxed">
                  {exam.description || 'No instructions added yet.'}
                </p>

                <div className="grid grid-cols-3 gap-2 py-3 border-y border-stone-100 mb-4 text-center">
                  <div>
                    <div className="text-[11px] text-zinc-400 font-medium">Type</div>
                    <div className="text-xs font-semibold text-zinc-900 mt-0.5">{exam.type}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-zinc-400 font-medium">Questions</div>
                    <div className="text-xs font-semibold text-zinc-900 mt-0.5 tabular-nums">
                      {exam.totalQuestions} ({exam.maxMarks} M)
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-zinc-400 font-medium">Duration</div>
                    <div className="text-xs font-semibold text-zinc-900 mt-0.5 tabular-nums">
                      {exam.durationMinutes} min
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-zinc-600 mb-5">
                  <div className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-indigo-600" />
                    <span>{exam.assignedStudentsCount || 0} assigned</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{exam.submissionsCount || 0} submitted</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap gap-2">
                <Link
                  href={`/instructor/exams/${exam.slug || exam.id}`}
                  className="flex-1 text-center py-2 px-3 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-semibold transition"
                >
                  Manage Students
                </Link>
                <Link
                  href={`/instructor/answer-keys?examId=${exam.id}`}
                  className="py-2 px-3 bg-stone-100 hover:bg-stone-200 text-zinc-800 rounded-xl text-xs font-medium transition"
                >
                  Answer Key
                </Link>
                <Link
                  href={`/instructor/templates?examId=${exam.id}`}
                  className="py-2 px-3 bg-stone-100 hover:bg-stone-200 text-zinc-800 rounded-xl text-xs font-medium transition"
                >
                  OMR PDF
                </Link>
                <Link
                  href={`/instructor/evaluation?examId=${exam.id}`}
                  className="py-2 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-semibold transition"
                >
                  Evaluate
                </Link>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-2 text-center py-12 bg-white border border-stone-200 rounded-2xl text-zinc-500 text-sm">
            No examinations match your filter.
          </div>
        )}
      </div>

      {/* Create Examination Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-zinc-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-stone-200 rounded-2xl max-w-lg w-full p-6 text-zinc-900 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              className="absolute top-5 right-5 text-zinc-400 hover:text-zinc-900"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-lg font-bold mb-1">Create Physical Examination</h2>
            <p className="text-xs text-zinc-500 mb-5">
              Define exam structure, question count, and URL slug for OMR sheet generation.
            </p>

            {errorMsg && (
              <div className="p-3 mb-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-zinc-700 font-semibold mb-1">Examination Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. JEE Main 2026 - Physics & Chemistry Mock #2"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/15 focus:border-indigo-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-700 font-semibold mb-1">Exam Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. JEE-2026-02"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 font-mono uppercase focus:outline-none focus:ring-2 focus:ring-indigo-600/15 focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-zinc-700 font-semibold mb-1">Exam Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/15 focus:border-indigo-600"
                  >
                    <option value="JEE">JEE (Engineering)</option>
                    <option value="NEET">NEET (Medical)</option>
                    <option value="CUSTOM">Custom MCQ Assessment</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-zinc-700 font-semibold mb-1">
                  URL Slug <span className="text-zinc-400 font-normal">(optional, auto-generated from title)</span>
                </label>
                <div className="flex items-center">
                  <span className="bg-stone-100 border border-r-0 border-stone-300 rounded-l-xl px-3 py-2.5 text-zinc-500 font-mono text-xs">
                    /exams/
                  </span>
                  <input
                    type="text"
                    placeholder="e.g. jee-main-2026-mock-2"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9\-]/g, '-'))}
                    className="w-full bg-white border border-stone-300 rounded-r-xl px-3 py-2.5 text-sm text-zinc-900 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-600/15 focus:border-indigo-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-zinc-700 font-semibold mb-1">Questions</label>
                  <select
                    value={totalQuestions}
                    onChange={(e) => {
                      const q = Number(e.target.value);
                      setTotalQuestions(q);
                      setMaxMarks(q * 4);
                    }}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-indigo-600"
                  >
                    <option value={50}>50 Questions</option>
                    <option value={100}>100 Questions</option>
                    <option value={150}>150 Questions</option>
                    <option value={180}>180 Questions</option>
                    <option value={200}>200 Questions</option>
                  </select>
                </div>
                <div>
                  <label className="block text-zinc-700 font-semibold mb-1">Max Marks</label>
                  <input
                    type="number"
                    value={maxMarks}
                    onChange={(e) => setMaxMarks(Number(e.target.value))}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-zinc-700 font-semibold mb-1">Duration (min)</label>
                  <input
                    type="number"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-zinc-700 font-semibold mb-1">Instructions / Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Marking rules, subject sections, negative marking notes..."
                  className="w-full bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/15 focus:border-indigo-600"
                />
              </div>

              <div className="pt-2 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="flex-1 py-2.5 bg-stone-100 hover:bg-stone-200 text-zinc-700 rounded-xl font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="flex-1 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl font-semibold transition disabled:opacity-50"
                >
                  {createMutation.isPending ? 'Creating...' : 'Create Examination'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
