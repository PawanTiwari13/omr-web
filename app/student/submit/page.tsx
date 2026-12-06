'use client';

import React, { useState, useRef, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchWithAuth, getAuthToken } from '../../../lib/api';
import { AssignedExam } from '../../../lib/types';
import {
  Upload,
  Camera,
  RotateCw,
  FileCheck2,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
  Send,
  Eye,
} from 'lucide-react';

function StudentSubmitContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedExamId = searchParams.get('examId') || '';
  const queryClient = useQueryClient();

  const [selectedExamId, setSelectedExamId] = useState(preselectedExamId);
  const [submissionMode, setSubmissionMode] = useState<'FILE' | 'CAMERA'>('FILE');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [rotationDegrees, setRotationDegrees] = useState<number>(0);

  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [capturedImageBase64, setCapturedImageBase64] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const { data: assignedExams } = useQuery<AssignedExam[]>({
    queryKey: ['student-assigned-exams'],
    queryFn: () => fetchWithAuth('/exams/student/assigned'),
  });

  useEffect(() => {
    if (assignedExams && assignedExams.length > 0 && !selectedExamId) {
      setSelectedExamId(assignedExams[0].examId);
    }
  }, [assignedExams, selectedExamId]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      setErrorMsg('File size exceeds the 15 MB limit.');
      return;
    }

    setSelectedFile(file);
    setErrorMsg('');

    if (file.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl(null);
    }
  };

  const startCamera = async () => {
    setCameraError('');
    setIsCameraActive(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      mediaStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err: any) {
      setCameraError(err.message || 'Camera access unavailable. Allow browser permissions or upload a file instead.');
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/png');
      setCapturedImageBase64(dataUrl);
      setPreviewUrl(dataUrl);
      stopCamera();
    }
  };

  const handleRotate = () => {
    setRotationDegrees((prev) => (prev + 90) % 360);
  };

  const uploadViaFrontendBlob = async (
    file: File,
    examId: string,
  ): Promise<{ storedPath: string; fileType: string; fileSize: number } | null> => {
    const token = getAuthToken();
    const formData = new FormData();
    formData.append('file', file);
    formData.append('examId', examId);

    const res = await fetch('/api/blob/upload', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: formData,
    });

    if (res.status === 503) {
      // Frontend Blob token not configured — let caller fall back to backend upload
      return null;
    }

    if (!res.ok) {
      let msg = `Blob upload failed (${res.status})`;
      try {
        const errJson = await res.json();
        msg = errJson.message || msg;
      } catch (_) {}
      throw new Error(msg);
    }

    return res.json();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!selectedExamId) {
      setErrorMsg('Please select an examination.');
      return;
    }

    setSubmitting(true);
    try {
      if (submissionMode === 'CAMERA' && capturedImageBase64) {
        const blobResp = await fetch(capturedImageBase64);
        const imageBlob = await blobResp.blob();
        const cameraFile = new File([imageBlob], `camera_capture_${Date.now()}.png`, {
          type: 'image/png',
        });

        const uploaded = await uploadViaFrontendBlob(cameraFile, selectedExamId);
        if (uploaded) {
          await fetchWithAuth(`/submissions/exam/${selectedExamId}/blob`, {
            method: 'POST',
            body: JSON.stringify({
              blobPath: uploaded.storedPath,
              fileType: uploaded.fileType,
              fileSize: uploaded.fileSize,
              rotationDegrees,
            }),
          });
        } else {
          await fetchWithAuth(`/submissions/exam/${selectedExamId}/camera`, {
            method: 'POST',
            body: JSON.stringify({
              image: capturedImageBase64,
              rotationDegrees,
            }),
          });
        }
        setSuccessMsg('Camera scan submitted successfully. Your sheet is queued for evaluation.');
      } else if (selectedFile) {
        const uploaded = await uploadViaFrontendBlob(selectedFile, selectedExamId);
        if (uploaded) {
          await fetchWithAuth(`/submissions/exam/${selectedExamId}/blob`, {
            method: 'POST',
            body: JSON.stringify({
              blobPath: uploaded.storedPath,
              fileType: uploaded.fileType,
              fileSize: uploaded.fileSize,
              rotationDegrees,
            }),
          });
        } else {
          const formData = new FormData();
          formData.append('file', selectedFile);
          formData.append('rotationDegrees', String(rotationDegrees));

          await fetchWithAuth(`/submissions/exam/${selectedExamId}/upload`, {
            method: 'POST',
            body: formData,
          });
        }
        setSuccessMsg('OMR sheet uploaded successfully. Your sheet is queued for evaluation.');
      } else {
        throw new Error('Please choose a file or capture a sheet with your camera.');
      }

      queryClient.invalidateQueries({ queryKey: ['student-assigned-exams'] });
      setTimeout(() => {
        router.push('/student');
      }, 2200);
    } catch (err: any) {
      setErrorMsg(err.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  const currentExam = assignedExams?.find((e) => e.examId === selectedExamId);

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="pb-6 border-b border-stone-200/90">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 mb-1">
          Submission
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-900 tracking-[-0.025em]">
          Submit Completed OMR Sheet
        </h1>
        <p className="text-sm text-zinc-500 mt-1">
          Upload a scanned PDF or image, or capture your completed sheet directly with your camera.
        </p>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold text-emerald-900">Submission Received</div>
            <div className="mt-0.5">{successMsg} Redirecting to your dashboard...</div>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Step 1: Exam Selection */}
        <div className="bg-white border border-stone-200/90 rounded-2xl p-6 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <label className="block text-xs font-bold text-zinc-800 uppercase tracking-wider">
            1. Select Examination
          </label>
          <select
            value={selectedExamId}
            onChange={(e) => setSelectedExamId(e.target.value)}
            className="w-full bg-[#FAF9F6] border border-stone-300 text-zinc-900 rounded-xl px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:bg-white focus:border-emerald-600"
          >
            {assignedExams?.map((ex) => (
              <option key={ex.examId} value={ex.examId}>
                {ex.code} — {ex.title} ({ex.totalQuestions} Questions)
              </option>
            ))}
          </select>
          {currentExam && (
            <div className="text-xs text-zinc-500 flex flex-wrap items-center gap-3 pt-1">
              <span>Format: <strong className="text-zinc-800">{currentExam.type}</strong></span>
              <span>·</span>
              <span>Max Marks: <strong className="text-emerald-700">{currentExam.maxMarks} M</strong></span>
              <span>·</span>
              <span>Status: <strong className="text-zinc-800">{currentExam.submissionStatus.replace('_', ' ')}</strong></span>
            </div>
          )}
        </div>

        {/* Step 2: Capture Method */}
        <div className="bg-white border border-stone-200/90 rounded-2xl p-6 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <label className="block text-xs font-bold text-zinc-800 uppercase tracking-wider">
            2. Upload or Scan OMR Sheet
          </label>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setSubmissionMode('FILE');
                stopCamera();
              }}
              className={`flex items-center justify-center gap-2 py-3 rounded-xl border text-xs font-semibold transition ${
                submissionMode === 'FILE'
                  ? 'bg-emerald-50 border-emerald-600 text-emerald-800'
                  : 'bg-[#FAF9F6] border-stone-200 text-zinc-600 hover:border-stone-300'
              }`}
            >
              <Upload className="w-4 h-4" />
              <span>File Upload (PDF / Image)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSubmissionMode('CAMERA');
                startCamera();
              }}
              className={`flex items-center justify-center gap-2 py-3 rounded-xl border text-xs font-semibold transition ${
                submissionMode === 'CAMERA'
                  ? 'bg-emerald-50 border-emerald-600 text-emerald-800'
                  : 'bg-[#FAF9F6] border-stone-200 text-zinc-600 hover:border-stone-300'
              }`}
            >
              <Camera className="w-4 h-4" />
              <span>Live Camera Scanner</span>
            </button>
          </div>

          {submissionMode === 'FILE' && (
            <div className="space-y-4 pt-1">
              <label className="border-2 border-dashed border-stone-300 hover:border-emerald-500 rounded-2xl p-9 flex flex-col items-center justify-center cursor-pointer transition bg-[#FAF9F6]">
                <Upload className="w-7 h-7 text-zinc-400 mb-2.5" />
                <span className="text-sm font-semibold text-zinc-900">Choose your scanned OMR file</span>
                <span className="text-xs text-zinc-500 mt-1">PDF, JPG, JPEG, or PNG up to 15 MB</span>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {selectedFile && (
                <div className="flex items-center justify-between p-3.5 bg-[#FAF9F6] rounded-xl border border-stone-200 text-xs text-zinc-800">
                  <div className="flex items-center gap-2 truncate">
                    <FileCheck2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-semibold truncate">{selectedFile.name}</span>
                    <span className="text-zinc-500 font-mono">({Math.round(selectedFile.size / 1024)} KB)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFile(null);
                      setPreviewUrl(null);
                    }}
                    className="text-zinc-400 hover:text-zinc-900"
                    aria-label="Remove selected file"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {submissionMode === 'CAMERA' && (
            <div className="space-y-4 pt-1">
              {cameraError ? (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {cameraError}
                  <button type="button" onClick={startCamera} className="block mt-2 underline font-semibold">
                    Retry Camera
                  </button>
                </div>
              ) : isCameraActive ? (
                <div className="relative rounded-2xl overflow-hidden bg-zinc-950 border border-stone-300 aspect-video flex items-center justify-center">
                  <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                  <div className="absolute inset-6 border-2 border-dashed border-emerald-400/80 rounded-xl pointer-events-none p-3">
                    <span className="text-xs font-mono text-emerald-200 bg-black/60 px-2.5 py-1 rounded">
                      Align all 4 OMR corners within frame
                    </span>
                  </div>
                  <div className="absolute bottom-4 inset-x-0 flex items-center justify-center">
                    <button
                      type="button"
                      onClick={capturePhoto}
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-full font-semibold text-xs shadow-lg flex items-center gap-2 transition"
                    >
                      <Camera className="w-4 h-4" />
                      <span>Capture Sheet</span>
                    </button>
                  </div>
                </div>
              ) : capturedImageBase64 ? (
                <div className="flex items-center justify-between text-xs text-zinc-600">
                  <span className="font-medium text-emerald-700">Frame captured cleanly.</span>
                  <button
                    type="button"
                    onClick={startCamera}
                    className="text-indigo-600 hover:underline font-semibold inline-flex items-center gap-1"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retake Photo</span>
                  </button>
                </div>
              ) : null}
            </div>
          )}

          {previewUrl && (
            <div className="pt-4 border-t border-stone-100 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-800 flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Sheet Preview</span>
                </span>
                <button
                  type="button"
                  onClick={handleRotate}
                  className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-zinc-800 rounded-lg text-xs font-semibold transition flex items-center gap-1.5"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Rotate 90°</span>
                </button>
              </div>

              <div className="p-3 bg-[#FAF9F6] rounded-xl border border-stone-200 flex items-center justify-center overflow-hidden max-h-80">
                <img
                  src={previewUrl}
                  alt="OMR Sheet Preview"
                  style={{ transform: `rotate(${rotationDegrees}deg)` }}
                  className="max-h-72 object-contain rounded transition-transform duration-300"
                />
              </div>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting || (!selectedFile && !capturedImageBase64)}
          className="w-full py-3 bg-zinc-900 hover:bg-zinc-800 text-white font-semibold rounded-xl text-sm transition flex items-center justify-center gap-2 disabled:opacity-40 shadow-xs"
        >
          <Send className="w-4 h-4" />
          <span>{submitting ? 'Submitting sheet...' : 'Confirm & Submit OMR Sheet'}</span>
        </button>
      </form>
    </div>
  );
}

export default function StudentOMRSubmissionPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-zinc-500">Loading submission form...</div>}>
      <StudentSubmitContent />
    </Suspense>
  );
}
