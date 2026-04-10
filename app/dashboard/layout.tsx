'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/store/useStore';
import Link from 'next/link';
import Image from 'next/image';
import { siteConfig } from '@/lib/site-config';
import { getDictionary } from '@/lib/i18n';
import { useSitePreferences } from '@/hooks/use-site-preferences';
import { SitePreferencesControls } from '@/components/site-preferences-controls';
import { featureFlags } from '@/lib/feature-flags';

const getInitials = (value: string) =>
  value
    .split(' ')
    .map((chunk) => chunk.trim()[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, setUser, isLoading, setIsLoading } = useStore();
  const router = useRouter();
  const { locale } = useSitePreferences();
  const t = getDictionary(locale);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
        } else {
          router.push('/login');
        }
      } catch {
        router.push('/login');
      } finally {
        setIsLoading(false);
      }
    };

    if (!user) {
      checkAuth();
    } else {
      setIsLoading(false);
    }
  }, [user, setUser, setIsLoading, router]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    router.push('/login');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--background)] text-[var(--text-primary)]">
        {t.common.loading}
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen flex bg-[var(--background)] text-[var(--text-primary)] transition-colors duration-300">
      <div className="w-64 border-r border-[var(--border-color)] bg-[var(--surface)] shadow-md">
        <div className="p-4 border-b border-[var(--border-color)]">
          <div className="flex items-center gap-3">
            {siteConfig.logoUrl ? (
              <Image
                src={siteConfig.logoUrl}
                alt={`${siteConfig.name} logo`}
                width={36}
                height={36}
                className="h-9 w-9 rounded-lg border border-[var(--border-color)] object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent)] text-xs font-bold text-white">
                {getInitials(siteConfig.name)}
              </div>
            )}
            <div>
              <h2 className="text-base font-bold text-[var(--accent)]">{siteConfig.name}</h2>
              <p className="text-xs text-[var(--text-secondary)]">{siteConfig.slogan}</p>
            </div>
          </div>
        </div>
        <nav className="p-4 space-y-2">
          <Link
            href="/dashboard"
            className="block rounded-md px-4 py-2 text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
          >
            {t.dashboard.navDashboard}
          </Link>
          <Link
            href="/dashboard/posts/create"
            className="block rounded-md px-4 py-2 text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
          >
            {t.dashboard.navCreatePost}
          </Link>
          <Link
            href="/dashboard/profile"
            className="block rounded-md px-4 py-2 text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
          >
            {t.dashboard.navProfile}
          </Link>
          <Link
            href="/dashboard/settings"
            className="block rounded-md px-4 py-2 text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
          >
            {t.dashboard.navSettings}
          </Link>
          {featureFlags.enableFoundryAgents ? (
            <Link
              href="/dashboard/agents"
              className="block rounded-md px-4 py-2 text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
            >
              {t.dashboard.navAgents}
            </Link>
          ) : null}
          {featureFlags.enableUiKit ? (
            <Link
              href="/dashboard/ui-kit"
              className="block rounded-md px-4 py-2 text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
            >
              {t.dashboard.navUiKit || 'UI Kit'}
            </Link>
          ) : null}
          <button
            onClick={handleLogout}
            className="w-full text-left block rounded-md px-4 py-2 text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-red-500"
          >
            {t.common.logout}
          </button>
        </nav>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="border-b border-[var(--border-color)] bg-[var(--surface)]">
          <div className="px-4 py-4 flex flex-wrap gap-3 justify-between items-center">
            <div>
              <h1 className="text-xl font-semibold text-[var(--text-primary)]">
                {t.dashboard.welcome}, {user.name || user.email}
              </h1>
              <div className="text-sm text-[var(--text-secondary)]">
                {t.dashboard.role}: {user.role}
              </div>
            </div>
            <SitePreferencesControls
              compact
              languageLabel={t.common.language}
              themeLabel={t.common.theme}
            />
          </div>
        </header>
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-[var(--background)] p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
