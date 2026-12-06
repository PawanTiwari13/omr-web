'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useMotionTemplate,
} from 'motion/react';
import { RotateCw, RotateCcw, ArrowLeft, ArrowRight, Check, ArrowUpRight, Download } from 'lucide-react';
import { EASE_OUT_EXPO } from './motion-primitives';

export interface ExamCardStep {
  key: string;
  label: string;
  short: string;
  done: boolean;
  active: boolean;
  href?: string;
  externalDownload?: boolean;
}

export interface ExamCard3DProps {
  role: 'INSTRUCTOR' | 'STUDENT';
  code: string;
  title: string;
  type: string;
  metaText: string;
  badgeText: string;
  badgeVariant: 'draft' | 'live' | 'action' | 'neutral';
  stripeVariant: 'draft' | 'ready' | 'action' | 'wait';
  progressPct: number;
  nextStageText: string;
  steps: ExamCardStep[];
  ctaLabel: string;
  ctaVariant: 'solid-ink' | 'solid-green' | 'soft-accent' | 'soft-neutral';
  ctaHref?: string;
  onCtaClick?: () => void;
  ctaDisabled?: boolean;
  detailsHref?: string;
  downloadHref?: string | null;
  index?: number;
}

export function ExamCard3D({
  role,
  code,
  title,
  type,
  metaText,
  badgeText,
  badgeVariant,
  stripeVariant,
  progressPct,
  nextStageText,
  steps,
  ctaLabel,
  ctaVariant,
  ctaHref,
  onCtaClick,
  ctaDisabled,
  detailsHref,
  downloadHref,
  index = 0,
}: ExamCard3DProps) {
  const isStudent = role === 'STUDENT';
  const [flipped, setFlipped] = useState(false);
  const [hovered, setHovered] = useState(false);
  const sceneRef = useRef<HTMLDivElement>(null);

  // 60fps damped spring cursor tilt + dynamic specular glare
  const normX = useMotionValue(0.5);
  const normY = useMotionValue(0.5);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);

  const tiltX = useSpring(useTransform(normY, [0, 1], [8, -8]), {
    stiffness: 260,
    damping: 24,
    mass: 0.7,
  });
  const tiltY = useSpring(useTransform(normX, [0, 1], [-8, 8]), {
    stiffness: 260,
    damping: 24,
    mass: 0.7,
  });

  const glareBg = useMotionTemplate`radial-gradient(260px circle at ${glareX}% ${glareY}%, rgba(255, 255, 255, 0.16), transparent 68%)`;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = sceneRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    normX.set(nx);
    normY.set(ny);
    glareX.set(nx * 100);
    glareY.set(ny * 100);
  };

  const handlePointerEnter = () => setHovered(true);
  const handlePointerLeave = () => {
    setHovered(false);
    normX.set(0.5);
    normY.set(0.5);
  };

  // Visual tokens
  const stripeClasses: Record<ExamCard3DProps['stripeVariant'], string> = {
    action: 'from-transparent via-indigo-500 to-transparent',
    ready: 'from-transparent via-emerald-500 to-transparent',
    draft: 'from-transparent via-amber-500 to-transparent',
    wait: 'from-transparent via-stone-400/60 to-transparent',
  };

  const badgeClasses: Record<ExamCard3DProps['badgeVariant'], string> = {
    draft: 'bg-amber-50 text-amber-800 border-amber-200',
    live: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    action: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    neutral: 'bg-stone-100 text-zinc-600 border-stone-200',
  };

  const ctaClasses: Record<ExamCard3DProps['ctaVariant'], string> = {
    'solid-ink': 'bg-zinc-900 hover:bg-zinc-800 text-white border-transparent shadow-xs',
    'solid-green': 'bg-emerald-700 hover:bg-emerald-800 text-white border-transparent shadow-xs',
    'soft-accent': 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200/80',
    'soft-neutral': 'bg-stone-50 hover:bg-stone-100 text-zinc-800 border-stone-200',
  };

  // SVG progress ring geometry
  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (Math.min(100, Math.max(0, progressPct)) / 100) * circumference;

  const renderPrimaryCta = () => {
    const commonCls = `omr-exam3d-cta-sheen flex-1 py-2 px-3 rounded-[10px] text-xs font-semibold border transition inline-flex items-center justify-center gap-1.5 disabled:opacity-50 ${ctaClasses[ctaVariant]}`;
    if (onCtaClick) {
      return (
        <button
          type="button"
          onClick={onCtaClick}
          disabled={ctaDisabled}
          className={commonCls}
        >
          <span className="truncate">{ctaLabel}</span>
          {!ctaDisabled && <ArrowRight className="w-3.5 h-3.5 shrink-0" />}
        </button>
      );
    }
    if (ctaHref) {
      return (
        <Link href={ctaHref} className={commonCls}>
          <span className="truncate">{ctaLabel}</span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
        </Link>
      );
    }
    return (
      <span className={`${commonCls} cursor-default opacity-80`}>
        <span className="truncate">{ctaLabel}</span>
      </span>
    );
  };

  return (
    <motion.div
      ref={sceneRef}
      onPointerMove={handlePointerMove}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.05, 0.3), ease: EASE_OUT_EXPO }}
      className="omr-exam3d-scene relative min-h-[322px]"
    >
      {/* Outer spring-damped hover tilt wrapper */}
      <motion.div
        style={{
          rotateX: tiltX,
          rotateY: tiltY,
          transformStyle: 'preserve-3d',
        }}
        animate={{ z: hovered ? 12 : 0 }}
        transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
        className="omr-exam3d-rig relative w-full h-full"
      >
        {/* Ground Contact Shadow */}
        <div
          aria-hidden="true"
          className="omr-exam3d-shadow pointer-events-none absolute left-[10%] right-[10%] -bottom-2.5 h-5 rounded-full"
        />

        {/* Recessed Physical Backing Plate (matches Landing Page 3D Stack aesthetic) */}
        <div
          aria-hidden="true"
          className="omr-exam3d-plate pointer-events-none absolute inset-0 rounded-[18px]"
        />

        {/* Inner 180-Degree 3D Flip Rig */}
        <motion.div
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ type: 'spring', stiffness: 190, damping: 22, mass: 0.9 }}
          style={{ transformStyle: 'preserve-3d' }}
          className="relative w-full h-full min-h-[322px]"
        >
          {/* ===================== FRONT FACE: OVERVIEW ===================== */}
          <article
            style={{ pointerEvents: flipped ? 'none' : 'auto' }}
            className="omr-exam3d-face relative w-full h-full min-h-[322px] rounded-[18px] p-4 sm:p-[18px] flex flex-col gap-3"
          >
            {/* Clipped top accent bevel + cursor specular glare */}
            <div className="pointer-events-none absolute inset-0 rounded-[18px] overflow-hidden" style={{ transform: 'translateZ(1px)' }}>
              <span className={`absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r ${stripeClasses[stripeVariant]}`} />
              <motion.div
                className="absolute inset-0 transition-opacity duration-200"
                style={{ background: glareBg, opacity: hovered ? 1 : 0 }}
              />
            </div>

            {/* Top Row: Code + Status Badge */}
            <div className="omr-exam3d-z1 flex items-center justify-between gap-2">
              <span
                className={`text-[11.5px] font-mono font-bold tracking-wide truncate ${
                  isStudent ? 'text-emerald-700' : 'text-indigo-700'
                }`}
              >
                {code}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap tracking-wide ${badgeClasses[badgeVariant]}`}
              >
                {badgeText}
              </span>
            </div>

            {/* Title + Compact Meta */}
            <div className="omr-exam3d-z1">
              <h3 className="text-[14.5px] font-semibold text-zinc-900 leading-[1.32] line-clamp-2 min-h-[38px]">
                {title}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-[11.5px] text-zinc-500">
                <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-stone-100 text-zinc-700 border border-stone-200">
                  {type}
                </span>
                <span className="tabular-nums">{metaText}</span>
              </div>
            </div>

            {/* Floating 3D Progress Ring + Next Step Box (click to flip!) */}
            <button
              type="button"
              onClick={() => setFlipped(true)}
              title="Flip card to view all steps"
              className="omr-exam3d-z2 omr-exam3d-ringbox w-full flex items-center gap-3 px-3 py-2.5 rounded-[13px] text-left group transition hover:border-stone-300 focus:outline-none"
            >
              <div className="relative w-11 h-11 shrink-0">
                <svg viewBox="0 0 44 44" className="w-11 h-11 -rotate-90">
                  <circle
                    cx="22"
                    cy="22"
                    r={radius}
                    fill="none"
                    className="stroke-stone-300/60 dark:stroke-zinc-700/80"
                    strokeWidth="3.5"
                  />
                  <circle
                    cx="22"
                    cy="22"
                    r={radius}
                    fill="none"
                    className={
                      progressPct === 100 || isStudent
                        ? 'stroke-emerald-600 dark:stroke-emerald-400'
                        : 'stroke-amber-700 dark:stroke-indigo-400'
                    }
                    strokeWidth="3.5"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeOffset}
                    strokeLinecap="round"
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-[10.5px] font-mono font-bold text-zinc-900">
                  {progressPct}%
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="text-[9.5px] font-bold uppercase tracking-wider text-zinc-400">
                  Next Step
                </div>
                <div className="text-[12.5px] font-semibold text-zinc-900 truncate mt-0.5">
                  {nextStageText}
                </div>
              </div>

              <RotateCw className="w-3.5 h-3.5 text-zinc-400 group-hover:text-zinc-700 group-hover:rotate-90 transition-all shrink-0" />
            </button>

            {/* Quick-Jump Step Chips */}
            <div className="omr-exam3d-z2 flex flex-wrap gap-1.5">
              {steps.slice(0, 3).map((st) => {
                const chipCls = `inline-flex items-center gap-1 px-2 py-1 rounded-[7px] text-[10.5px] font-semibold border transition ${
                  st.done
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80 hover:bg-emerald-100'
                    : 'bg-stone-50/70 text-zinc-600 border-stone-200 hover:border-stone-300 hover:text-zinc-900'
                }`;

                if (st.href && st.externalDownload) {
                  return (
                    <a
                      key={st.key}
                      href={st.href}
                      target="_blank"
                      rel="noreferrer"
                      download
                      className={chipCls}
                    >
                      {st.done && <Check className="w-2.5 h-2.5" />}
                      <span>{st.short}</span>
                    </a>
                  );
                }

                if (st.href) {
                  return (
                    <Link key={st.key} href={st.href} className={chipCls}>
                      {st.done && <Check className="w-2.5 h-2.5" />}
                      <span>{st.short}</span>
                    </Link>
                  );
                }

                return (
                  <span key={st.key} className={chipCls}>
                    {st.done && <Check className="w-2.5 h-2.5" />}
                    <span>{st.short}</span>
                  </span>
                );
              })}
            </div>

            {/* Bottom Pinned Primary Action + Flip Trigger */}
            <div className="omr-exam3d-z3 mt-auto pt-1 flex items-center gap-2">
              {renderPrimaryCta()}
              <button
                type="button"
                onClick={() => setFlipped(true)}
                title="Flip card to see full step checklist"
                className="w-9 h-9 rounded-[10px] shrink-0 border border-stone-200 bg-stone-50/70 hover:bg-stone-100 hover:border-stone-300 text-zinc-600 hover:text-zinc-900 inline-flex items-center justify-center transition"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </article>

          {/* ===================== BACK FACE: FULL STEP CHECKLIST ===================== */}
          <article
            style={{ pointerEvents: flipped ? 'auto' : 'none' }}
            className="omr-exam3d-face omr-exam3d-back absolute inset-0 rounded-[18px] p-4 sm:p-[18px] flex flex-col gap-3"
          >
            {/* Clipped top accent bevel + cursor specular glare */}
            <div className="pointer-events-none absolute inset-0 rounded-[18px] overflow-hidden" style={{ transform: 'translateZ(1px)' }}>
              <span className={`absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r ${stripeClasses[stripeVariant]}`} />
              <motion.div
                className="absolute inset-0 transition-opacity duration-200"
                style={{ background: glareBg, opacity: hovered ? 1 : 0 }}
              />
            </div>

            {/* Back Header */}
            <div className="omr-exam3d-z1 flex items-center justify-between gap-2">
              <span
                className={`text-[11px] font-mono font-bold tracking-wide truncate ${
                  isStudent ? 'text-emerald-700' : 'text-indigo-700'
                }`}
              >
                {code} · CHECKLIST
              </span>
              <div className="flex items-center gap-1">
                {detailsHref && (
                  <Link
                    href={detailsHref}
                    title="Open exam details"
                    className="w-7 h-7 rounded-lg border border-stone-200 bg-stone-50/70 hover:bg-stone-100 text-zinc-600 hover:text-zinc-900 inline-flex items-center justify-center transition"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                )}
                {downloadHref && (
                  <a
                    href={downloadHref}
                    target="_blank"
                    rel="noreferrer"
                    download
                    title="Download OMR PDF"
                    className="w-7 h-7 rounded-lg border border-stone-200 bg-stone-50/70 hover:bg-stone-100 text-zinc-600 hover:text-zinc-900 inline-flex items-center justify-center transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setFlipped(false)}
                  title="Flip back to overview"
                  className="w-7 h-7 rounded-lg border border-stone-200 bg-stone-50/70 hover:bg-stone-100 text-zinc-600 hover:text-zinc-900 inline-flex items-center justify-center transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Clickable 5-Step (or 3-Step) Checklist */}
            <div className="omr-exam3d-z2 flex flex-col gap-1.5 flex-1 justify-center">
              {steps.map((st, idx) => {
                const rowCls = `flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[9px] text-[11.5px] border transition ${
                  st.active
                    ? isStudent
                      ? 'bg-emerald-50 border-emerald-200 text-zinc-900 font-semibold'
                      : 'bg-indigo-50 border-indigo-200 text-zinc-900 font-semibold'
                    : st.done
                    ? 'bg-stone-50/70 border-stone-200/80 text-zinc-800 hover:border-stone-300'
                    : 'bg-white/60 border-stone-200/60 text-zinc-500 hover:border-stone-300 hover:text-zinc-800'
                }`;

                const inner = (
                  <>
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-[18px] h-[18px] rounded-full flex items-center justify-center text-[9.5px] font-bold border shrink-0 ${
                          st.done
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : st.active
                            ? isStudent
                              ? 'bg-emerald-700 border-emerald-700 text-white'
                              : 'bg-indigo-600 border-indigo-600 text-white'
                            : 'bg-stone-100 border-stone-200 text-zinc-400'
                        }`}
                      >
                        {st.done ? <Check className="w-2.5 h-2.5" /> : idx + 1}
                      </span>
                      <span className="truncate">{st.label}</span>
                    </span>
                    <span className="text-[10px] font-mono text-zinc-400 shrink-0">
                      {st.done ? 'Done' : st.active ? 'Next' : ''}
                    </span>
                  </>
                );

                if (st.href && st.externalDownload) {
                  return (
                    <a
                      key={st.key}
                      href={st.href}
                      target="_blank"
                      rel="noreferrer"
                      download
                      className={rowCls}
                    >
                      {inner}
                    </a>
                  );
                }

                if (st.href) {
                  return (
                    <Link key={st.key} href={st.href} className={rowCls}>
                      {inner}
                    </Link>
                  );
                }

                return (
                  <div key={st.key} className={rowCls}>
                    {inner}
                  </div>
                );
              })}
            </div>

            {/* Back Footer */}
            <div className="omr-exam3d-z3 mt-auto pt-1 flex items-center gap-2">
              {renderPrimaryCta()}
              <button
                type="button"
                onClick={() => setFlipped(false)}
                title="Back to front face"
                className="w-9 h-9 rounded-[10px] shrink-0 border border-stone-200 bg-stone-50/70 hover:bg-stone-100 hover:border-stone-300 text-zinc-600 hover:text-zinc-900 inline-flex items-center justify-center transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </article>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

