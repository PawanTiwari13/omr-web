'use client';

import React, { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { fetchWithAuth } from '../lib/api';
import { useAuth } from '../lib/auth-context';
import {
  StaggerContainer,
  TiltCard3D,
  AnimatedCounter,
  EASE_OUT_EXPO,
  SPRING_SNAPPY,
} from './motion-primitives';
import {
  User,
  Mail,
  Hash,
  ShieldCheck,
  Calendar,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  LogOut,
  GraduationCap,
  ClipboardCheck,
  Trophy,
  Activity,
} from 'lucide-react';

interface MeResponse {
  id: string;
  email: string;
  name: string;
  role: 'INSTRUCTOR' | 'STUDENT';
  rollNumber?: string | null;
  createdAt: string;
  updatedAt?: string;
  _count?: {
    createdExams: number;
    assignments: number;
    submissions: number;
    results: number;
    auditLogs: number;
  };
}

function getInitials(name?: string) {
  if (!name) return 'US';
  const parts = name.replace(/\(.*?\)/g, '').trim().split(/\s+/);
  return parts.length >= 2
    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    : parts[0].slice(0, 2).toUpperCase();
}

export function ProfileView() {
  const { user, updateUser, logout } = useAuth();
  const queryClient = useQueryClient();

  const { data: me, isLoading } = useQuery<MeResponse>({
    queryKey: ['auth-me'],
    queryFn: () => fetchWithAuth('/auth/me'),
  });

  const isStudent = (me?.role || user?.role) === 'STUDENT';

  // Profile form state
  const [name, setName] = useState(user?.name || '');
  const [rollNumber, setRollNumber] = useState(user?.rollNumber || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileStatus, setProfileStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (me) {
      setName(me.name || '');
      setRollNumber(me.rollNumber || '');
    }
  }, [me]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileStatus(null);
    setSavingProfile(true);
    try {
      const payload: Record<string, string> = { name: name.trim() };
      if (isStudent) {
        payload.rollNumber = rollNumber.trim();
      }
      const res = await fetchWithAuth('/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      if (res?.user) {
        updateUser(res.user, res.token);
      }
      queryClient.invalidateQueries({ queryKey: ['auth-me'] });
      setProfileStatus({ type: 'ok', text: 'Profile updated successfully.' });
    } catch (err: any) {
      setProfileStatus({ type: 'err', text: err.message || 'Could not update profile.' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordStatus(null);
    if (newPassword !== confirmPassword) {
      setPasswordStatus({ type: 'err', text: 'New password and confirmation do not match.' });
      return;
    }
    if (newPassword.length < 6) {
      setPasswordStatus({ type: 'err', text: 'New password must be at least 6 characters.' });
      return;
    }

    setSavingPassword(true);
    try {
      await fetchWithAuth('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordStatus({ type: 'ok', text: 'Password changed successfully.' });
    } catch (err: any) {
      setPasswordStatus({ type: 'err', text: err.message || 'Could not change password.' });
    } finally {
      setSavingPassword(false);
    }
  };

  const joinedDate = me?.createdAt
    ? new Date(me.createdAt).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : '—';

  const displayName = me?.name || user?.name || 'User';
  const displayEmail = me?.email || user?.email || '';
  const displayRoll = me?.rollNumber ?? user?.rollNumber;

  return (
    <div className="space-y-7">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-stone-200/90">
        <div>
          <p
            className={`text-xs font-semibold uppercase tracking-wider mb-1 ${
              isStudent ? 'text-emerald-700' : 'text-indigo-600'
            }`}
          >
            {isStudent ? 'Candidate Account' : 'Instructor Account'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-900 tracking-[-0.025em]">
            Profile &amp; Account Security
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Manage your identity details, review account activity, and keep your password up to date.
          </p>
        </div>

        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-zinc-700 hover:text-rose-700 border border-stone-300 hover:border-rose-200 text-xs font-semibold transition self-start sm:self-auto"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign out</span>
        </button>
      </div>

      {/* Identity Overview Hero Card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.36, ease: EASE_OUT_EXPO }}
        className="bg-white border border-stone-200/90 rounded-2xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-6"
      >
        <div className="flex items-center gap-4 min-w-0">
          <div
            className={`w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-bold shrink-0 border ${
              isStudent
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                : 'bg-indigo-50 text-indigo-700 border-indigo-200/80'
            }`}
          >
            {getInitials(displayName)}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-lg font-bold text-zinc-900 truncate">{displayName}</h2>
              <span
                className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                  isStudent
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                    : 'bg-indigo-50 text-indigo-700 border-indigo-200/80'
                }`}
              >
                {isStudent ? 'Student' : 'Instructor'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500 mt-1.5">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-zinc-400" />
                <span>{displayEmail}</span>
              </span>
              {isStudent && (
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <Hash className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Roll {displayRoll || 'Not assigned'}</span>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                <span>Joined {joinedDate}</span>
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-3.5 py-2 rounded-xl shrink-0 self-start md:self-center">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span className="font-semibold">Verified Active Session</span>
        </div>
      </motion.div>

      {/* Live Role Activity Metrics */}
      {isStudent ? (
        <StaggerContainer className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <TiltCard3D className="bg-white border border-stone-200/90 rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
              <span>Assigned Exams</span>
              <GraduationCap className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="text-3xl font-bold text-zinc-900 mt-3 tabular-nums">
              {isLoading ? '—' : <AnimatedCounter value={me?._count?.assignments || 0} />}
            </div>
            <div className="text-xs text-zinc-500 mt-1">Linked to your roll profile</div>
          </TiltCard3D>

          <TiltCard3D className="bg-white border border-stone-200/90 rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
              <span>OMR Submissions</span>
              <ClipboardCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-3xl font-bold text-emerald-700 mt-3 tabular-nums">
              {isLoading ? '—' : <AnimatedCounter value={me?._count?.submissions || 0} />}
            </div>
            <div className="text-xs text-zinc-500 mt-1">Uploaded &amp; camera captures</div>
          </TiltCard3D>

          <TiltCard3D className="bg-white border border-stone-200/90 rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
              <span>Evaluated Scorecards</span>
              <Trophy className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-3xl font-bold text-amber-700 mt-3 tabular-nums">
              {isLoading ? '—' : <AnimatedCounter value={me?._count?.results || 0} />}
            </div>
            <div className="text-xs text-zinc-500 mt-1">Verified exam results</div>
          </TiltCard3D>
        </StaggerContainer>
      ) : (
        <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <TiltCard3D className="bg-white border border-stone-200/90 rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
              <span>Examinations Created</span>
              <GraduationCap className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="text-3xl font-bold text-zinc-900 mt-3 tabular-nums">
              {isLoading ? '—' : <AnimatedCounter value={me?._count?.createdExams || 0} />}
            </div>
            <div className="text-xs text-zinc-500 mt-1">Active and draft assessments owned by you</div>
          </TiltCard3D>

          <TiltCard3D className="bg-white border border-stone-200/90 rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
              <span>Audit Log Actions</span>
              <Activity className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-3xl font-bold text-zinc-900 mt-3 tabular-nums">
              {isLoading ? '—' : <AnimatedCounter value={me?._count?.auditLogs || 0} />}
            </div>
            <div className="text-xs text-zinc-500 mt-1">Grading approvals, overrides &amp; publications</div>
          </TiltCard3D>
        </StaggerContainer>
      )}

      {/* Forms Grid: Personal Details + Password Security */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Personal Information Form */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: 0.08, ease: EASE_OUT_EXPO }}
          className="bg-white border border-stone-200/90 rounded-2xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-5"
        >
          <div className="flex items-center gap-2.5 pb-4 border-b border-stone-100">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center border ${
                isStudent
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                  : 'bg-indigo-50 text-indigo-700 border-indigo-200/80'
              }`}
            >
              <User className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-900">Personal Details</h3>
              <p className="text-xs text-zinc-500">Update how your name and identity appear across SmartOMR.</p>
            </div>
          </div>

          {profileStatus && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                profileStatus.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {profileStatus.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{profileStatus.text}</span>
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="profile-name" className="block text-xs font-semibold text-zinc-700">
                Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-300 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/15 focus:border-indigo-600 transition"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="profile-email" className="block text-xs font-semibold text-zinc-700">
                Email Address
              </label>
              <input
                id="profile-email"
                type="email"
                value={displayEmail}
                disabled
                className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm text-zinc-500 cursor-not-allowed"
              />
              <p className="text-[11px] text-zinc-400">
                Account email is managed by your institution and cannot be changed here.
              </p>
            </div>

            {isStudent && (
              <div className="space-y-1.5">
                <label htmlFor="profile-roll" className="block text-xs font-semibold text-zinc-700">
                  Roll Number
                </label>
                <input
                  id="profile-roll"
                  type="text"
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  placeholder="e.g. 2026001"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-300 text-sm font-mono text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/15 focus:border-emerald-600 transition"
                />
              </div>
            )}

            <motion.button
              type="submit"
              disabled={savingProfile}
              whileTap={{ scale: 0.985 }}
              transition={SPRING_SNAPPY}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold transition disabled:opacity-50 shadow-xs"
            >
              {savingProfile ? 'Saving changes...' : 'Save Changes'}
            </motion.button>
          </form>
        </motion.div>

        {/* Password Security Form */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: 0.14, ease: EASE_OUT_EXPO }}
          className="bg-white border border-stone-200/90 rounded-2xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-5"
        >
          <div className="flex items-center gap-2.5 pb-4 border-b border-stone-100">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 border border-amber-200/80 flex items-center justify-center">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-900">Password &amp; Security</h3>
              <p className="text-xs text-zinc-500">Choose a strong password with at least 6 characters.</p>
            </div>
          </div>

          {passwordStatus && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                passwordStatus.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {passwordStatus.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{passwordStatus.text}</span>
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="cur-pass" className="block text-xs font-semibold text-zinc-700">
                Current Password
              </label>
              <div className="relative">
                <input
                  id="cur-pass"
                  type={showCurrent ? 'text' : 'password'}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-white border border-stone-300 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/15 focus:border-indigo-600 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                  aria-label="Toggle current password visibility"
                >
                  {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="new-pass" className="block text-xs font-semibold text-zinc-700">
                New Password
              </label>
              <div className="relative">
                <input
                  id="new-pass"
                  type={showNew ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-white border border-stone-300 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/15 focus:border-indigo-600 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                  aria-label="Toggle new password visibility"
                >
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="confirm-pass" className="block text-xs font-semibold text-zinc-700">
                Confirm New Password
              </label>
              <input
                id="confirm-pass"
                type={showNew ? 'text' : 'password'}
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-300 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/15 focus:border-indigo-600 transition"
              />
            </div>

            <motion.button
              type="submit"
              disabled={savingPassword}
              whileTap={{ scale: 0.985 }}
              transition={SPRING_SNAPPY}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold transition disabled:opacity-50 shadow-xs"
            >
              {savingPassword ? 'Updating password...' : 'Update Password'}
            </motion.button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}

