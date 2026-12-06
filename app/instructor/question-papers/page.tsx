'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchWithAuth } from '../../../lib/api';
import { Exam } from '../../../lib/types';
import {
  FileSpreadsheet,
  Upload,
  Code,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Save,
  CheckCheck,
} from 'lucide-react';

export default function QuestionPaperBuilderPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'MANUAL' | 'JSON' | 'PDF'>('MANUAL');
  const [selectedExamId, setSelectedExamId] = useState<string>('');

  const [paperTitle, setPaperTitle] = useState('Official Question Paper - Set A');
  const [questions, setQuestions] = useState<any[]>([
    {
      questionNumber: 1,
      text: 'What is the SI unit of electric flux?',
      options: [
        { key: 'A', text: 'Volt-meter' },
        { key: 'B', text: 'Newton / Coulomb' },
        { key: 'C', text: 'Tesla-meter' },
        { key: 'D', text: 'Weber' },
      ],
      correctAnswer: 'A',
      subject: 'Physics',
      marks: 4,
      negativeMarks: 1,
    },
    {
      questionNumber: 2,
      text: 'Which noble gas has the highest boiling point?',
      options: [
        { key: 'A', text: 'Helium' },
        { key: 'B', text: 'Argon' },
        { key: 'C', text: 'Xenon' },
        { key: 'D', text: 'Radon' },
      ],
      correctAnswer: 'D',
      subject: 'Chemistry',
      marks: 4,
      negativeMarks: 1,
    },
  ]);

  const [jsonInput, setJsonInput] = useState(`{
  "title": "Comprehensive Mock Paper Set A",
  "questions": [
    {
      "questionNumber": 1,
      "text": "What is the speed of light in vacuum?",
      "options": ["3 x 10^8 m/s", "2 x 10^8 m/s", "1.5 x 10^8 m/s", "3 x 10^6 m/s"],
      "correctAnswer": "A",
      "subject": "Physics",
      "marks": 4,
      "negativeMarks": 1
    },
    {
      "questionNumber": 2,
      "text": "The chemical formula of heavy water is:",
      "options": ["H2O", "D2O", "H2O2", "T2O"],
      "correctAnswer": "B",
      "subject": "Chemistry",
      "marks": 4,
      "negativeMarks": 1
    }
  ]
}`);

  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [pdfExtracting, setPdfExtracting] = useState(false);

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

  const savePaperMutation = useMutation({
    mutationFn: (payload: any) =>
      fetchWithAuth(`/question-papers/exam/${selectedExamId}`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (data: any) => {
      setSuccessMsg(
        `Question paper saved with ${data.questions?.length || questions.length} questions. Master Answer Key Set A synchronized.`,
      );
      queryClient.invalidateQueries({ queryKey: ['instructor-exams'] });
      setTimeout(() => setSuccessMsg(''), 5000);
    },
    onError: (err: any) => {
      setErrorMsg(err.message || 'Failed to save question paper');
    },
  });

  const handleAddQuestion = () => {
    const nextNum = questions.length + 1;
    setQuestions([
      ...questions,
      {
        questionNumber: nextNum,
        text: `Question ${nextNum}: `,
        options: [
          { key: 'A', text: 'Option A' },
          { key: 'B', text: 'Option B' },
          { key: 'C', text: 'Option C' },
          { key: 'D', text: 'Option D' },
        ],
        correctAnswer: 'A',
        subject: 'General',
        marks: 4,
        negativeMarks: 1,
      },
    ]);
  };

  const handleRemoveQuestion = (idx: number) => {
    const updated = questions.filter((_, i) => i !== idx).map((q, i) => ({ ...q, questionNumber: i + 1 }));
    setQuestions(updated);
  };

  const handleOptionTextChange = (qIdx: number, optKey: string, newText: string) => {
    const updated = [...questions];
    updated[qIdx].options = updated[qIdx].options.map((opt: any) =>
      opt.key === optKey ? { ...opt, text: newText } : opt,
    );
    setQuestions(updated);
  };

  const handleJsonImport = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      if (!parsed.questions || !Array.isArray(parsed.questions)) {
        throw new Error('JSON must contain a "questions" array');
      }

      const formatted = parsed.questions.map((q: any, idx: number) => {
        let opts = q.options;
        if (Array.isArray(opts) && typeof opts[0] === 'string') {
          const keys = ['A', 'B', 'C', 'D'];
          opts = opts.map((t: string, i: number) => ({ key: keys[i] || `${i + 1}`, text: t }));
        }
        return {
          questionNumber: q.questionNumber || idx + 1,
          text: q.text || `Question ${idx + 1}`,
          options: opts || [
            { key: 'A', text: 'A' },
            { key: 'B', text: 'B' },
            { key: 'C', text: 'C' },
            { key: 'D', text: 'D' },
          ],
          correctAnswer: q.correctAnswer || 'A',
          subject: q.subject || 'General',
          marks: q.marks !== undefined ? Number(q.marks) : 4,
          negativeMarks: q.negativeMarks !== undefined ? Number(q.negativeMarks) : 1,
        };
      });

      if (parsed.title) setPaperTitle(parsed.title);
      setQuestions(formatted);
      setActiveTab('MANUAL');
      setSuccessMsg(`Imported ${formatted.length} questions from JSON into the editor for review.`);
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err: any) {
      setErrorMsg(`JSON validation error: ${err.message}`);
    }
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPdfExtracting(true);
    setErrorMsg('');
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetchWithAuth('/question-papers/parse-document', {
        method: 'POST',
        body: formData,
      });

      if (res.questions && res.questions.length > 0) {
        setQuestions(res.questions);
        setActiveTab('MANUAL');
        setSuccessMsg(
          `Extracted ${res.extractedCount} questions from document. Please verify text and assign correct keys before saving.`,
        );
        setTimeout(() => setSuccessMsg(''), 6000);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to extract document');
    } finally {
      setPdfExtracting(false);
    }
  };

  const handleSavePaper = () => {
    if (!selectedExamId) {
      setErrorMsg('Please select an examination first');
      return;
    }
    savePaperMutation.mutate({
      title: paperTitle,
      importMethod: activeTab,
      questions,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-stone-200/90">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-1">
            Authoring
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-900 tracking-[-0.025em]">
            Question Paper Builder
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Author questions manually, import structured JSON, or extract text from PDF and scanned papers.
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

      {/* Import Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-stone-100 border border-stone-200/80">
        <button
          type="button"
          onClick={() => setActiveTab('MANUAL')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
            activeTab === 'MANUAL'
              ? 'bg-white text-zinc-900 shadow-xs'
              : 'text-zinc-600 hover:text-zinc-900'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
          <span>Editor &amp; Verification ({questions.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('JSON')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
            activeTab === 'JSON'
              ? 'bg-white text-zinc-900 shadow-xs'
              : 'text-zinc-600 hover:text-zinc-900'
          }`}
        >
          <Code className="w-4 h-4 text-indigo-600" />
          <span>JSON Import</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('PDF')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
            activeTab === 'PDF'
              ? 'bg-white text-zinc-900 shadow-xs'
              : 'text-zinc-600 hover:text-zinc-900'
          }`}
        >
          <Upload className="w-4 h-4 text-indigo-600" />
          <span>PDF / Image / Scanner</span>
        </button>
      </div>

      {/* JSON Import */}
      {activeTab === 'JSON' && (
        <div className="bg-white border border-stone-200/90 rounded-2xl p-6 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-zinc-900">Import Structured JSON</h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Provide question text, options, marks, and optional answer keys for batch import.
              </p>
            </div>
            <button
              type="button"
              onClick={handleJsonImport}
              className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Validate &amp; Load</span>
            </button>
          </div>

          <textarea
            rows={14}
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            className="w-full bg-[#FAF9F6] font-mono text-xs text-zinc-800 p-4 rounded-xl border border-stone-300 focus:outline-none focus:border-indigo-600 leading-relaxed"
          />
        </div>
      )}

      {/* PDF / Scanner OCR */}
      {activeTab === 'PDF' && (
        <div className="bg-white border border-stone-200/90 rounded-2xl p-10 text-center space-y-4 max-w-2xl mx-auto shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center mx-auto">
            <Upload className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-zinc-900">Upload PDF, Image, or Scanned Question Paper</h2>
            <p className="text-xs text-zinc-500 max-w-md mx-auto mt-1.5 leading-relaxed">
              Extracts structured patterns like <code className="font-mono text-indigo-700 bg-indigo-50 px-1 rounded">Q1. ... (A) ... (B) ...</code> into the editor for instructor verification before saving.
            </p>
          </div>

          <label className="inline-flex items-center gap-2 px-5 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white font-semibold rounded-xl text-xs cursor-pointer transition">
            <span>{pdfExtracting ? 'Extracting document...' : 'Choose PDF or Image File'}</span>
            <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={handlePdfUpload} className="hidden" />
          </label>
        </div>
      )}

      {/* Manual / Verification Editor */}
      {activeTab === 'MANUAL' && (
        <div className="space-y-4">
          <div className="bg-white border border-stone-200/90 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="w-full sm:w-80">
              <label className="block text-xs text-zinc-500 font-semibold mb-1">Paper Title</label>
              <input
                type="text"
                value={paperTitle}
                onChange={(e) => setPaperTitle(e.target.value)}
                className="w-full bg-[#FAF9F6] border border-stone-300 rounded-xl px-3 py-2 text-sm text-zinc-900 font-medium focus:outline-none focus:border-indigo-600"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAddQuestion}
                className="px-3.5 py-2 bg-white hover:bg-stone-50 text-zinc-800 border border-stone-300 rounded-xl text-xs font-semibold transition flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4 text-indigo-600" />
                <span>Add Question</span>
              </button>
              <button
                type="button"
                disabled={savePaperMutation.isPending}
                onClick={handleSavePaper}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5 disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{savePaperMutation.isPending ? 'Saving...' : 'Save & Sync Key'}</span>
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {questions.map((q, qIdx) => (
              <div
                key={q.questionNumber}
                className="bg-white border border-stone-200/90 rounded-2xl p-5 space-y-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-indigo-50 border border-indigo-200/80 text-indigo-700 font-bold text-xs flex items-center justify-center font-mono">
                      {q.questionNumber}
                    </span>
                    <input
                      type="text"
                      placeholder="Subject (e.g. Physics)"
                      value={q.subject || 'General'}
                      onChange={(e) => {
                        const updated = [...questions];
                        updated[qIdx].subject = e.target.value;
                        setQuestions(updated);
                      }}
                      className="bg-[#FAF9F6] border border-stone-200 rounded-lg px-2.5 py-1 text-xs text-zinc-700 font-medium focus:outline-none focus:border-indigo-600"
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                      <span>Correct:</span>
                      <select
                        value={q.correctAnswer || 'A'}
                        onChange={(e) => {
                          const updated = [...questions];
                          updated[qIdx].correctAnswer = e.target.value;
                          setQuestions(updated);
                        }}
                        className="bg-indigo-50 border border-indigo-200 text-indigo-800 rounded-lg px-2 py-1 font-semibold text-xs"
                      >
                        <option value="A">Option A</option>
                        <option value="B">Option B</option>
                        <option value="C">Option C</option>
                        <option value="D">Option D</option>
                      </select>
                    </div>

                    <div className="text-xs text-zinc-500 flex items-center gap-1.5">
                      <span>Marks:</span>
                      <input
                        type="number"
                        value={q.marks || 4}
                        onChange={(e) => {
                          const updated = [...questions];
                          updated[qIdx].marks = Number(e.target.value);
                          setQuestions(updated);
                        }}
                        className="w-14 bg-[#FAF9F6] border border-stone-300 rounded-lg px-2 py-1 text-center text-xs text-zinc-900 font-semibold"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveQuestion(qIdx)}
                      className="p-1.5 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                      title="Delete question"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <textarea
                  rows={2}
                  value={q.text}
                  onChange={(e) => {
                    const updated = [...questions];
                    updated[qIdx].text = e.target.value;
                    setQuestions(updated);
                  }}
                  className="w-full bg-[#FAF9F6] border border-stone-200 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 focus:outline-none focus:bg-white focus:border-indigo-600"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  {q.options?.map((opt: any) => (
                    <div
                      key={opt.key}
                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border transition ${
                        q.correctAnswer === opt.key
                          ? 'bg-indigo-50/70 border-indigo-300'
                          : 'bg-[#FAF9F6] border-stone-200'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-md font-bold text-xs flex items-center justify-center shrink-0 ${
                          q.correctAnswer === opt.key
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white border border-stone-300 text-zinc-600'
                        }`}
                      >
                        {opt.key}
                      </span>
                      <input
                        type="text"
                        value={opt.text}
                        onChange={(e) => handleOptionTextChange(qIdx, opt.key, e.target.value)}
                        className="flex-1 bg-transparent text-zinc-800 focus:outline-none text-xs font-medium"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
