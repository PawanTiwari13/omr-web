'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '../../lib/auth-context';
import { PortalNavbar, PortalNavItem } from '../../components/portal-navbar';
import { PageTransition } from '../../components/motion-primitives';
import {
  LayoutDashboard,
  GraduationCap,
  Upload,
  Trophy,
} from 'lucide-react';

const STUDENT_NAV: PortalNavItem[] = [
  { name: 'Overview', href: '/student', icon: LayoutDashboard, exact: true },
  { name: 'My Exams', href: '/student/exams', icon: GraduationCap },
  { name: 'Submit OMR', href: '/student/submit', icon: Upload },
  { name: 'Results', href: '/student/results', icon: Trophy },
];

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && (!user || user.role !== 'STUDENT')) {
      router.push('/');
    }
  }, [user, isLoading, router]);

  if (isLoading || !user) {
    return (
      <div className="min-h-screen omr-ambient-canvas bg-[#FDF6F0] flex items-center justify-center text-zinc-500 text-sm">
        Loading candidate workspace...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col omr-ambient-canvas bg-[#FDF6F0] text-zinc-900">
      <PortalNavbar
        role="STUDENT"
        user={user}
        navItems={STUDENT_NAV}
        profileHref="/student/profile"
        homeHref="/student"
        onLogout={logout}
      />

      <main className="flex-1 px-4 sm:px-6 lg:px-8 py-7 max-w-[1340px] mx-auto w-full">
        <PageTransition routeKey={pathname}>{children}</PageTransition>
      </main>
    </div>
  );
}
