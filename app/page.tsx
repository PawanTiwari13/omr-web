'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
  useMotionTemplate,
} from 'motion/react';
import { useAuth } from '../lib/auth-context';
import { ThemeToggle } from '../components/theme-toggle';
import { EASE_OUT_EXPO, SPRING_SNAPPY } from '../components/motion-primitives';
import {
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  Mail,
  Lock,
  User,
  Hash,
  ShieldCheck,
  KeyRound,
  GraduationCap,
} from 'lucide-react';

const OmrScanner3D = dynamic(
  () => import('../components/omr-scanner-3d').then((m) => m.OmrScanner3D),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[370px] sm:h-[430px] lg:h-[470px] flex items-center justify-center">
        <div className="text-xs font-mono text-zinc-400 tracking-wide">
          INITIALIZING 3D OPTICAL STAGE...
        </div>
      </div>
    ),
  },
);

export default function AuthLandingPage() {
  const router = useRouter();
  const { user, login, register, isLoading } = useAuth();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Ref for zero-rerender vertical seam pulse synced live to the Left 3D OMR scan beam
  const seamPulseRef = useRef<HTMLDivElement>(null);

  const handleScanProgress = useCallback((progress01: number) => {
    if (!seamPulseRef.current) return;
    // Map [0..1] to 18%..82% of the vertical center divider height so it tracks the 3D laser beam smoothly
    const pct = 18 + progress01 * 64;
    seamPulseRef.current.style.top = `${pct}%`;
  }, []);

  // Dynamic height tracking for silky 3D flip between Sign In (front) and Create Account (back)
  const frontFaceRef = useRef<HTMLDivElement>(null);
  const backFaceRef = useRef<HTMLDivElement>(null);
  const [cardHeight, setCardHeight] = useState<number>(364);

  // Subtle 3D perspective tilt + specular spotlight on the Auth card stack (auto-flattens on input focus)
  const tiltContainerRef = useRef<HTMLDivElement>(null);
  const pointerNormX = useMotionValue(0.5);
  const pointerNormY = useMotionValue(0.5);
  const spotX = useMotionValue(-320);
  const spotY = useMotionValue(-320);

  const tiltRotateX = useSpring(useTransform(pointerNormY, [0, 1], [4.5, -4.5]), {
    stiffness: 240,
    damping: 26,
    mass: 0.75,
  });
  const tiltRotateY = useSpring(useTransform(pointerNormX, [0, 1], [-4.5, 4.5]), {
    stiffness: 240,
    damping: 26,
    mass: 0.75,
  });
  // Parallax offsets for the 2 physical 3D backing stack plates behind the primary Auth card
  const stack1X = useSpring(useTransform(pointerNormX, [0, 1], [10, 2]), { stiffness: 220, damping: 24 });
  const stack1Y = useSpring(useTransform(pointerNormY, [0, 1], [10, 2]), { stiffness: 220, damping: 24 });
  const stack2X = useSpring(useTransform(pointerNormX, [0, 1], [19, 5]), { stiffness: 200, damping: 24 });
  const stack2Y = useSpring(useTransform(pointerNormY, [0, 1], [19, 5]), { stiffness: 200, damping: 24 });

  const cardSpotlight = useMotionTemplate`radial-gradient(340px circle at ${spotX}px ${spotY}px, rgba(165, 180, 252, 0.10), transparent 70%)`;

  useEffect(() => {
    if (!isLoading && user) {
      router.replace(user.role === 'INSTRUCTOR' ? '/instructor' : '/student');
    }
  }, [user, isLoading, router]);

  useEffect(() => {
    const syncHeight = () => {
      const targetEl = mode === 'signin' ? frontFaceRef.current : backFaceRef.current;
      if (targetEl && targetEl.offsetHeight > 0) {
        setCardHeight(targetEl.offsetHeight);
      }
    };
    syncHeight();

    const ro = new ResizeObserver(syncHeight);
    if (frontFaceRef.current) ro.observe(frontFaceRef.current);
    if (backFaceRef.current) ro.observe(backFaceRef.current);
    return () => ro.disconnect();
  }, [mode, errorMsg]);

  useEffect(() => {
    if (isInputFocused) {
      pointerNormX.set(0.5);
      pointerNormY.set(0.5);
    }
  }, [isInputFocused, pointerNormX, pointerNormY]);

  const handleCardPointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = tiltContainerRef.current?.getBoundingClientRect();
    if (!rect) return;
    spotX.set(e.clientX - rect.left);
    spotY.set(e.clientY - rect.top);
    if (!isInputFocused) {
      pointerNormX.set((e.clientX - rect.left) / rect.width);
      pointerNormY.set((e.clientY - rect.top) / rect.height);
    }
  };

  const handleCardPointerLeave = () => {
    pointerNormX.set(0.5);
    pointerNormY.set(0.5);
    spotX.set(-320);
    spotY.set(-320);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const signedInUser =
        mode === 'signin'
          ? await login(email, password)
          : await register({ name, email, password, role: 'STUDENT', rollNumber });
      router.push(signedInUser.role === 'INSTRUCTOR' ? '/instructor' : '/student');
    } catch (err: any) {
      setErrorMsg(err.message || 'Authentication failed. Please check your credentials.');
      setSubmitting(false);
    }
  };

  // Fiducial bracket styling shared with the 3D OMR sheet on the left
  const fiducialColorClass = isInputFocused || submitting
    ? 'border-emerald-500/90'
    : 'border-stone-400/55 dark:border-zinc-500/45';

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#FDF6F0] text-zinc-900">
      {/* LEFT STAGE: Real-Time Interactive 3D OMR Optical Scanner */}
      <section className="lg:col-span-7 relative flex flex-col justify-between px-6 sm:px-10 lg:px-14 py-7 sm:py-9 omr-auth-hero border-b lg:border-b-0 lg:border-r border-stone-200/90 overflow-hidden">
        {/* Top Wordmark Bar */}
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
          className="h-9 flex items-center justify-between"
        >
          <div className="flex items-center gap-2.5">
            <motion.div
              whileHover={{ rotate: 90 }}
              transition={SPRING_SNAPPY}
              className="w-8 h-8 rounded-lg bg-zinc-900 text-white flex items-center justify-center shadow-xs"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
                <circle cx="8" cy="8" r="2.5" fill="currentColor" />
                <circle cx="16" cy="8" r="2.5" />
                <circle cx="8" cy="16" r="2.5" />
                <circle cx="16" cy="16" r="2.5" fill="currentColor" />
              </svg>
            </motion.div>
            <span className="text-[15px] font-bold tracking-tight text-zinc-900">SmartOMR</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-block text-[11px] font-mono tracking-wide text-zinc-500 uppercase">
              Drag to inspect · 200 DPI Engine
            </span>
            <ThemeToggle className="lg:hidden" />
          </div>
        </motion.div>

        {/* Crisp Architectural Heading + Interactive WebGL 3D Stage */}
        <div className="my-4 lg:my-2 flex-1 flex flex-col justify-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.05, ease: EASE_OUT_EXPO }}
            className="max-w-xl mb-1"
          >
            <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-semibold tracking-[-0.03em] text-zinc-900 leading-[1.15]">
              Precision OMR grading for physical exams.
            </h1>
            <p className="text-[13.5px] text-zinc-500 mt-2 leading-relaxed">
              Printable A4 vector sheets, 4-corner fiducial deskewing, and audit-logged MCQ scoring for JEE, NEET, and institutional assessments.
            </p>
          </motion.div>

          {/* True 3D Interactive OMR Sheet & Volumetric Laser Scanner (synced with Right Auth Panel) */}
          <OmrScanner3D
            authMode={mode}
            authFocused={isInputFocused}
            onScanProgress={handleScanProgress}
          />
        </div>
      </section>

      {/* RIGHT STAGE: Synchronized Rectilinear Calibration Stage + Layered 3D Flip Auth Card */}
      <section className="lg:col-span-5 relative omr-auth-right-glow flex flex-col justify-between px-5 sm:px-10 lg:px-12 py-7 sm:py-9 overflow-hidden">
        {/* Subtle Matching Rectilinear Calibration Plane (echoes the Left 3D Stage Floor Grid) */}
        <div
          aria-hidden="true"
          className="omr-right-grid-plane pointer-events-none absolute inset-0 z-0"
        />

        {/* Real-Time Synchronized Optical Bridge Pulse on the Left Divider Seam */}
        <div
          aria-hidden="true"
          className="hidden lg:block pointer-events-none absolute inset-y-0 left-0 w-[2px] z-10 overflow-hidden"
        >
          <div
            ref={seamPulseRef}
            style={{ top: '24%' }}
            className="absolute left-0 -translate-y-1/2 w-[2px] h-28 rounded-full bg-gradient-to-b from-transparent via-amber-600/80 dark:via-indigo-400/90 to-transparent shadow-[0_0_12px_rgba(129,140,248,0.65)]"
          />
        </div>

        {/* Top Utility Header (exact 36px baseline match with Left Wordmark Bar) */}
        <div className="relative z-10 h-9 flex items-center justify-between">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-zinc-500">
            <span
              className={`w-1.5 h-1.5 rounded-full transition-colors duration-300 ${
                isInputFocused ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]' : 'bg-emerald-500/80'
              }`}
            />
            <span>{isInputFocused ? 'Credential Lock Active' : 'Examination Portal'}</span>
          </div>
          <div className="hidden lg:flex items-center gap-2">
            <ThemeToggle />
          </div>
        </div>

        {/* Center 3D Layered Auth Card Assembly */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08, ease: EASE_OUT_EXPO }}
          className="relative z-10 w-full max-w-[408px] mx-auto my-6 space-y-4"
        >
          {/* Floating Segmented Switcher Docked Above the 3D Flipping Card */}
          <div className="omr-auth-track grid grid-cols-2 p-1 rounded-xl text-xs font-semibold relative backdrop-blur-md">
            {(['signin', 'signup'] as const).map((tab) => {
              const isSelected = mode === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setMode(tab);
                    setErrorMsg('');
                  }}
                  className={`relative py-2.5 rounded-[9px] transition-colors z-10 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 ${
                    isSelected ? 'text-zinc-900' : 'text-zinc-500 hover:text-zinc-800'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="auth-mode-pill"
                      transition={SPRING_SNAPPY}
                      className="omr-auth-pill absolute inset-0 rounded-[9px] -z-10"
                    />
                  )}
                  {tab === 'signin' ? 'Sign In' : 'Create Account'}
                </button>
              );
            })}
          </div>

          {/* 3D Perspective Stage with Physical Layered Stack + Fiducial Corner Brackets + 180-deg Flip */}
          <div
            ref={tiltContainerRef}
            onMouseMove={handleCardPointerMove}
            onMouseLeave={handleCardPointerLeave}
            className="omr-flip-perspective relative"
          >
            {/* 4 Precision Corner Registration Brackets (echoing the 4 Fiducials on the Left 3D OMR Sheet) */}
            <motion.div
              aria-hidden="true"
              animate={{
                scale: isInputFocused || submitting ? 0.985 : 1.015,
                opacity: isInputFocused || submitting ? 1 : 0.72,
              }}
              transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
              className="pointer-events-none absolute -inset-3 z-20"
            >
              <span className={`absolute top-0 left-0 w-3.5 h-3.5 border-t-[1.5px] border-l-[1.5px] rounded-tl-[3px] transition-colors duration-300 ${fiducialColorClass}`} />
              <span className={`absolute top-0 right-0 w-3.5 h-3.5 border-t-[1.5px] border-r-[1.5px] rounded-tr-[3px] transition-colors duration-300 ${fiducialColorClass}`} />
              <span className={`absolute bottom-0 left-0 w-3.5 h-3.5 border-b-[1.5px] border-l-[1.5px] rounded-bl-[3px] transition-colors duration-300 ${fiducialColorClass}`} />
              <span className={`absolute bottom-0 right-0 w-3.5 h-3.5 border-b-[1.5px] border-r-[1.5px] rounded-br-[3px] transition-colors duration-300 ${fiducialColorClass}`} />
            </motion.div>

            {/* Physical 3D Stacked Backing Plates (mirrors the 2 backing OMR sheets on the Left) */}
            <motion.div
              aria-hidden="true"
              style={{ x: stack2X, y: stack2Y }}
              animate={{ height: cardHeight }}
              transition={{ duration: 0.46, ease: EASE_OUT_EXPO }}
              className="omr-auth-stack-2 pointer-events-none absolute inset-x-0 top-0 rounded-[22px] -z-20 rotate-[1.4deg]"
            />
            <motion.div
              aria-hidden="true"
              style={{ x: stack1X, y: stack1Y }}
              animate={{ height: cardHeight }}
              transition={{ duration: 0.46, ease: EASE_OUT_EXPO }}
              className="omr-auth-stack-1 pointer-events-none absolute inset-x-0 top-0 rounded-[22px] -z-10 rotate-[0.7deg]"
            />

            {/* Primary 3D Tilt & 180-deg Flip Container */}
            <motion.div
              style={{
                rotateX: tiltRotateX,
                rotateY: tiltRotateY,
                transformStyle: 'preserve-3d',
              }}
              animate={{ height: cardHeight }}
              transition={{ duration: 0.46, ease: EASE_OUT_EXPO }}
              className="relative w-full"
            >
              <motion.div
                animate={{ rotateY: mode === 'signin' ? 0 : 180 }}
                transition={{
                  type: 'spring',
                  stiffness: 185,
                  damping: 22,
                  mass: 0.9,
                }}
                className="omr-flip-stage relative w-full h-full"
              >
                {/* ================= FRONT FACE: SIGN IN ================= */}
                <div
                  ref={frontFaceRef}
                  style={{ pointerEvents: mode === 'signin' ? 'auto' : 'none' }}
                  className="omr-flip-face omr-auth-card absolute inset-x-0 top-0 rounded-[22px] p-6 sm:p-8 overflow-hidden"
                >
                  {/* Specular Top Edge Rim Highlight */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent"
                  />
                  {/* Interactive Cursor Spotlight */}
                  <motion.div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-[22px]"
                    style={{ background: cardSpotlight }}
                  />
                  {/* Optical Verification Laser Beam (only appears when actively submitting) */}
                  <AnimatePresence>
                    {submitting && mode === 'signin' && (
                      <motion.div
                        aria-hidden="true"
                        initial={{ top: '0%', opacity: 0 }}
                        animate={{ top: ['0%', '100%', '0%'], opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                        className="pointer-events-none absolute inset-x-0 h-[2px] z-20 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_16px_rgba(16,185,129,0.75)]"
                      />
                    )}
                  </AnimatePresence>

                  <div className="relative z-10 space-y-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-[22px] font-semibold tracking-[-0.025em] text-zinc-900">
                          Welcome back
                        </h2>
                        <p className="text-[13px] text-zinc-500 mt-1">
                          Sign in to access exams, OMR sheets, and scorecards.
                        </p>
                      </div>
                      <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-200/80 text-indigo-700 flex items-center justify-center shrink-0">
                        <KeyRound className="w-4 h-4" />
                      </div>
                    </div>

                    <AnimatePresence initial={false}>
                      {errorMsg && mode === 'signin' && (
                        <motion.div
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.2 }}
                          className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5"
                        >
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{errorMsg}</span>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <form onSubmit={handleSubmit} className="space-y-4">
                      <div className="space-y-1.5">
                        <label htmlFor="signin-email" className="block text-xs font-medium text-zinc-600">
                          Email Address
                        </label>
                        <div className="relative group">
                          <Mail className="w-4 h-4 text-zinc-400 group-focus-within:text-indigo-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="signin-email"
                            type="email"
                            required
                            autoComplete="email"
                            value={email}
                            onFocus={() => setIsInputFocused(true)}
                            onBlur={() => setIsInputFocused(false)}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="name@institution.edu"
                            className="omr-auth-input w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm placeholder:text-zinc-400 focus:outline-none transition-all"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="signin-password" className="block text-xs font-medium text-zinc-600">
                          Password
                        </label>
                        <div className="relative group">
                          <Lock className="w-4 h-4 text-zinc-400 group-focus-within:text-indigo-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="signin-password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            minLength={6}
                            autoComplete="current-password"
                            value={password}
                            onFocus={() => setIsInputFocused(true)}
                            onBlur={() => setIsInputFocused(false)}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter your password"
                            className="omr-auth-input w-full pl-10 pr-10 py-2.5 rounded-xl text-sm placeholder:text-zinc-400 focus:outline-none transition-all"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 transition focus:outline-none"
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <motion.button
                        type="submit"
                        disabled={submitting}
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.985 }}
                        transition={SPRING_SNAPPY}
                        className="omr-auth-cta group w-full py-2.5 px-4 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-50 mt-2 focus:outline-none"
                      >
                        <span>{submitting ? 'Verifying...' : 'Continue'}</span>
                        {!submitting && (
                          <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                        )}
                      </motion.button>
                    </form>
                  </div>
                </div>

                {/* ================= BACK FACE: CREATE STUDENT ACCOUNT ================= */}
                <div
                  ref={backFaceRef}
                  style={{ pointerEvents: mode === 'signup' ? 'auto' : 'none' }}
                  className="omr-flip-face omr-flip-back omr-auth-card absolute inset-x-0 top-0 rounded-[22px] p-6 sm:p-8 overflow-hidden"
                >
                  {/* Specular Top Edge Rim Highlight */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent"
                  />
                  {/* Interactive Cursor Spotlight */}
                  <motion.div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-[22px]"
                    style={{ background: cardSpotlight }}
                  />
                  {/* Optical Verification Laser Beam (only appears when actively submitting) */}
                  <AnimatePresence>
                    {submitting && mode === 'signup' && (
                      <motion.div
                        aria-hidden="true"
                        initial={{ top: '0%', opacity: 0 }}
                        animate={{ top: ['0%', '100%', '0%'], opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                        className="pointer-events-none absolute inset-x-0 h-[2px] z-20 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_16px_rgba(16,185,129,0.75)]"
                      />
                    )}
                  </AnimatePresence>

                  <div className="relative z-10 space-y-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-[22px] font-semibold tracking-[-0.025em] text-zinc-900">
                          Create student account
                        </h2>
                        <p className="text-[13px] text-zinc-500 mt-1">
                          Register your candidate profile to take exams and view scorecards.
                        </p>
                      </div>
                      <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-700 flex items-center justify-center shrink-0">
                        <GraduationCap className="w-4 h-4" />
                      </div>
                    </div>

                    <AnimatePresence initial={false}>
                      {errorMsg && mode === 'signup' && (
                        <motion.div
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.2 }}
                          className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5"
                        >
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{errorMsg}</span>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <form onSubmit={handleSubmit} className="space-y-3.5">
                      <div className="space-y-1.5">
                        <label htmlFor="signup-name" className="block text-xs font-medium text-zinc-600">
                          Full Name
                        </label>
                        <div className="relative group">
                          <User className="w-4 h-4 text-zinc-400 group-focus-within:text-emerald-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="signup-name"
                            type="text"
                            required
                            value={name}
                            onFocus={() => setIsInputFocused(true)}
                            onBlur={() => setIsInputFocused(false)}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Ananya Verma"
                            className="omr-auth-input w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm placeholder:text-zinc-400 focus:outline-none transition-all"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="signup-roll" className="block text-xs font-medium text-zinc-600">
                          Roll Number <span className="font-normal text-zinc-400">(optional)</span>
                        </label>
                        <div className="relative group">
                          <Hash className="w-4 h-4 text-zinc-400 group-focus-within:text-emerald-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="signup-roll"
                            type="text"
                            value={rollNumber}
                            onFocus={() => setIsInputFocused(true)}
                            onBlur={() => setIsInputFocused(false)}
                            onChange={(e) => setRollNumber(e.target.value)}
                            placeholder="2026004"
                            className="omr-auth-input w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm font-mono placeholder:text-zinc-400 focus:outline-none transition-all"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="signup-email" className="block text-xs font-medium text-zinc-600">
                          Email Address
                        </label>
                        <div className="relative group">
                          <Mail className="w-4 h-4 text-zinc-400 group-focus-within:text-emerald-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="signup-email"
                            type="email"
                            required
                            autoComplete="email"
                            value={email}
                            onFocus={() => setIsInputFocused(true)}
                            onBlur={() => setIsInputFocused(false)}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="name@institution.edu"
                            className="omr-auth-input w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm placeholder:text-zinc-400 focus:outline-none transition-all"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="signup-password" className="block text-xs font-medium text-zinc-600">
                          Password
                        </label>
                        <div className="relative group">
                          <Lock className="w-4 h-4 text-zinc-400 group-focus-within:text-emerald-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="signup-password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            minLength={6}
                            autoComplete="new-password"
                            value={password}
                            onFocus={() => setIsInputFocused(true)}
                            onBlur={() => setIsInputFocused(false)}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter your password"
                            className="omr-auth-input w-full pl-10 pr-10 py-2.5 rounded-xl text-sm placeholder:text-zinc-400 focus:outline-none transition-all"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 transition focus:outline-none"
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <motion.button
                        type="submit"
                        disabled={submitting}
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.985 }}
                        transition={SPRING_SNAPPY}
                        className="omr-auth-cta group w-full py-2.5 px-4 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-50 mt-2 focus:outline-none"
                      >
                        <span>{submitting ? 'Creating account...' : 'Create account'}</span>
                        {!submitting && (
                          <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                        )}
                      </motion.button>
                    </form>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </motion.div>

        {/* Bottom Architectural Bar (aligned horizontally with the Left Telemetry Bar) */}
        <div className="relative z-10 flex items-center justify-between gap-3 pt-3 border-t border-stone-200/80 text-[11px] font-mono text-zinc-500">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>AUTHORIZED ACCESS</span>
          </span>
          <span>INSTRUCTOR · CANDIDATE</span>
        </div>
      </section>
    </div>
  );
}
