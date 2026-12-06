'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '../../lib/auth-context';
import { PortalNavbar, PortalNavItem } from '../../components/portal-navbar';
import { PageTransition } from '../../components/motion-primitives';
import {
  LayoutDashboard,
  GraduationCap,
  FileSpreadsheet,
  KeyRound,
  FileCheck2,
  CheckCircle2,
  BarChart3,
} from 'lucide-react';

const INSTRUCTOR_NAV: PortalNavItem[] = [
  { name: 'Overview', href: '/instructor', icon: LayoutDashboard, exact: true },
  { name: 'Exams', href: '/instructor/exams', icon: GraduationCap },
  { name: 'Papers', href: '/instructor/question-papers', icon: FileSpreadsheet },
  { name: 'Keys', href: '/instructor/answer-keys', icon: KeyRound },
  { name: 'Templates', href: '/instructor/templates', icon: FileCheck2 },
  { name: 'Evaluate', href: '/instructor/evaluation', icon: CheckCircle2 },
  { name: 'Results', href: '/instructor/results', icon: BarChart3 },
];

export default function InstructorLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && (!user || user.role !== 'INSTRUCTOR')) {
      router.push('/');
    }
  }, [user, isLoading, router]);

  if (isLoading || !user) {
    return (
      <div className="min-h-screen omr-ambient-canvas bg-[#FDF6F0] flex items-center justify-center text-zinc-500 text-sm">
        Loading workspace...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col omr-ambient-canvas bg-[#FDF6F0] text-zinc-900">
      <PortalNavbar
        role="INSTRUCTOR"
        user={user}
        navItems={INSTRUCTOR_NAV}
        profileHref="/instructor/profile"
        homeHref="/instructor"
        onLogout={logout}
      />

      <main className="flex-1 px-4 sm:px-6 lg:px-8 py-7 max-w-[1340px] mx-auto w-full">
        <PageTransition routeKey={pathname}>{children}</PageTransition>
      </main>
    </div>
  );
}
