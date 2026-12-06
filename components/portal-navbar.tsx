'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import { User as AuthUser } from '../lib/types';
import { ThemeToggle } from './theme-toggle';
import { SPRING_SNAPPY, EASE_OUT_EXPO } from './motion-primitives';
import {
  ChevronDown,
  UserCircle2,
  LogOut,
  Menu,
  X,
  LucideIcon,
} from 'lucide-react';

export interface PortalNavItem {
  name: string;
  href: string;
  icon: LucideIcon;
  exact?: boolean;
}

interface PortalNavbarProps {
  role: 'INSTRUCTOR' | 'STUDENT';
  user: AuthUser;
  navItems: PortalNavItem[];
  profileHref: string;
  homeHref: string;
  onLogout: () => void;
}

function getInitials(name?: string, fallback = 'US') {
  if (!name) return fallback;
  const parts = name.replace(/\(.*?\)/g, '').trim().split(/\s+/);
  return parts.length >= 2
    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    : parts[0].slice(0, 2).toUpperCase();
}

function getShortName(name?: string) {
  if (!name) return 'Account';
  const cleaned = name.replace(/\(.*?\)/g, '').trim();
  const parts = cleaned.split(/\s+/);
  if (parts.length <= 2) return cleaned;
  return `${parts[0]} ${parts[1]}`;
}

export function PortalNavbar({
  role,
  user,
  navItems,
  profileHref,
  homeHref,
  onLogout,
}: PortalNavbarProps) {
  const pathname = usePathname();
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isStudent = role === 'STUDENT';
  const isProfileActive = pathname.startsWith(profileHref);

  useEffect(() => {
    setProfileOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProfileOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const checkActive = (item: PortalNavItem) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href);

  return (
    <header className="omr-navbar sticky top-0 z-40 w-full">
      <div className="max-w-[1340px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* LEFT: Brand + Role Badge */}
        <Link href={homeHref} className="flex items-center gap-2.5 shrink-0">
          <motion.div
            whileHover={{ rotate: 90 }}
            transition={SPRING_SNAPPY}
            className={`w-8 h-8 rounded-lg flex items-center justify-center text-white shadow-xs ${
              isStudent ? 'bg-emerald-700' : 'bg-zinc-900'
            }`}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
              <circle cx="8" cy="8" r="2.5" fill="currentColor" />
              <circle cx="16" cy="8" r="2.5" />
              <circle cx="8" cy="16" r="2.5" />
              <circle cx="16" cy="16" r="2.5" fill="currentColor" />
            </svg>
          </motion.div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-[15px] tracking-tight text-zinc-900">SmartOMR</span>
            <span
              className={`hidden sm:inline-flex text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                isStudent
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                  : 'bg-indigo-50 text-indigo-700 border-indigo-200/80'
              }`}
            >
              {isStudent ? 'Student' : 'Instructor'}
            </span>
          </div>
        </Link>

        {/* CENTER: Horizontal Pill Navigation (Desktop) */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center p-1 rounded-xl omr-nav-track gap-0.5"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = checkActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] transition-colors whitespace-nowrap ${
                  active
                    ? 'text-zinc-900 font-semibold'
                    : 'text-zinc-600 hover:text-zinc-900 font-medium'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={`navbar-active-pill-${role}`}
                    transition={SPRING_SNAPPY}
                    className="omr-nav-pill absolute inset-0 rounded-lg"
                  />
                )}
                <Icon
                  className={`relative z-10 w-3.5 h-3.5 shrink-0 ${
                    active
                      ? isStudent
                        ? 'text-emerald-700'
                        : 'text-indigo-600'
                      : 'text-zinc-400'
                  }`}
                />
                <span className="relative z-10">{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* RIGHT: Theme Toggle + Profile Menu + Mobile Nav Toggle */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <ThemeToggle />

          {/* User Profile Menu Trigger */}
          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen((v) => !v)}
              aria-expanded={profileOpen}
              aria-haspopup="menu"
              className={`flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full border transition-all focus:outline-none ${
                profileOpen || isProfileActive
                  ? isStudent
                    ? 'bg-white border-emerald-600/60 shadow-xs'
                    : 'bg-white border-indigo-600/60 shadow-xs'
                  : 'bg-white/80 border-stone-200 hover:border-stone-300'
              }`}
            >
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0 ${
                  isStudent
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-indigo-100 text-indigo-700'
                }`}
              >
                {getInitials(user.name, isStudent ? 'ST' : 'IN')}
              </span>
              <span className="hidden md:inline text-xs font-semibold text-zinc-800 max-w-[130px] truncate">
                {getShortName(user.name)}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-zinc-400 transition-transform duration-200 ${
                  profileOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <AnimatePresence>
              {profileOpen && (
                <motion.div
                  role="menu"
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                  className="omr-dropdown-menu absolute right-0 mt-2 w-64 rounded-2xl p-2 z-50"
                >
                  {/* User Summary Header */}
                  <div className="px-3 py-2.5 rounded-xl bg-stone-50/70 border border-stone-200/70 mb-1.5">
                    <div className="text-xs font-semibold text-zinc-900 truncate">{user.name}</div>
                    <div className="text-[11px] text-zinc-500 truncate mt-0.5">{user.email}</div>
                    <div className="flex items-center gap-2 mt-2">
                      <span
                        className={`text-[10.5px] font-semibold px-2 py-0.5 rounded-full border ${
                          isStudent
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                            : 'bg-indigo-50 text-indigo-700 border-indigo-200/80'
                        }`}
                      >
                        {isStudent ? 'Student' : 'Instructor'}
                      </span>
                      {isStudent && user.rollNumber && (
                        <span className="text-[10.5px] font-mono text-zinc-500">
                          Roll {user.rollNumber}
                        </span>
                      )}
                    </div>
                  </div>

                  <Link
                    href={profileHref}
                    role="menuitem"
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition ${
                      isProfileActive
                        ? 'bg-stone-100 text-zinc-900 font-semibold'
                        : 'text-zinc-700 hover:bg-stone-100 hover:text-zinc-900'
                    }`}
                  >
                    <UserCircle2 className="w-4 h-4 text-zinc-400" />
                    <span>My Profile &amp; Security</span>
                  </Link>

                  <div className="my-1.5 border-t border-stone-200/70" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={onLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 transition text-left"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign out</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Mobile Hamburger Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-xl border border-stone-200 bg-white text-zinc-700 hover:text-zinc-900 transition"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Slide-Down Dropdown Nav (No Sidebar) */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
            className="lg:hidden overflow-hidden border-t border-stone-200/80"
          >
            <div className="max-w-7xl mx-auto px-4 py-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = checkActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs transition ${
                      active
                        ? 'bg-white text-zinc-900 font-semibold border border-stone-200/90 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900 hover:bg-stone-100 font-medium'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 ${
                        active
                          ? isStudent
                            ? 'text-emerald-700'
                            : 'text-indigo-600'
                          : 'text-zinc-400'
                      }`}
                    />
                    <span>{item.name}</span>
                  </Link>
                );
              })}

              <div className="pt-2 mt-2 border-t border-stone-200/80 grid grid-cols-2 gap-2">
                <Link
                  href={profileHref}
                  className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white border border-stone-200 text-xs font-semibold text-zinc-800"
                >
                  <UserCircle2 className="w-4 h-4" />
                  <span>My Profile</span>
                </Link>
                <button
                  type="button"
                  onClick={onLogout}
                  className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

