'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Sparkles, ArrowRight } from 'lucide-react';
import { siteConfig } from '@/lib/site-config';
import { getDictionary } from '@/lib/i18n';
import { useSitePreferences } from '@/hooks/use-site-preferences';
import { SitePreferencesControls } from '@/components/site-preferences-controls';

const getInitials = (name: string) =>
  name
    .split(' ')
    .map((chunk) => chunk.trim()[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

export default function Home() {
  const { locale } = useSitePreferences();
  const t = getDictionary(locale);

  return (
    <div className="landing-grid min-h-screen bg-[var(--background)] px-4 py-6 text-[var(--text-primary)] transition-colors duration-300 sm:px-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <header className="fade-rise relative overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--surface)] p-4 shadow-lg shadow-black/5 sm:p-5">
          <div
            className="pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full blur-2xl float-slow"
            style={{ backgroundColor: 'var(--highlight)', opacity: 0.2 }}
          />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              {siteConfig.logoUrl ? (
                <Image
                  src={siteConfig.logoUrl}
                  alt={`${siteConfig.name} logo`}
                  width={40}
                  height={40}
                  className="h-10 w-10 rounded-xl border border-[var(--border-color)] object-cover"
                />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent)] font-semibold text-white">
                  {getInitials(siteConfig.name)}
                </div>
              )}
              <div>
                <p className="text-lg font-bold">{siteConfig.name}</p>
                <p className="text-sm text-[var(--text-secondary)]">{siteConfig.slogan}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <SitePreferencesControls
                languageLabel={t.common.language}
                themeLabel={t.common.theme}
              />
              <Link
                href="/login"
                className="rounded-lg px-3 py-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {t.common.login}
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-[var(--accent)] px-3 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-strong)]"
              >
                {t.common.signup}
              </Link>
            </div>
          </div>
        </header>

        <main className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
          <section className="fade-rise rounded-3xl border border-[var(--border-color)] bg-[var(--surface)] p-8 shadow-2xl shadow-black/10 sm:p-10">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[var(--surface-muted)] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              <Sparkles size={14} />
              {t.landing.launchBadge}
            </div>
            <h1 className="text-4xl font-black leading-tight sm:text-5xl">{siteConfig.name}</h1>
            <p className="mt-3 text-xl font-semibold text-[var(--text-secondary)]">{siteConfig.slogan}</p>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)]">
              {siteConfig.description}
            </p>
            <p className="mt-3 text-base font-medium text-[var(--text-primary)]">{t.landing.heroLine}</p>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">{t.landing.trustLine}</p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href={siteConfig.primaryCtaHref}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3 font-semibold text-white hover:bg-[var(--accent-strong)]"
              >
                {siteConfig.primaryCtaLabel}
                <ArrowRight size={16} />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] px-5 py-3 font-semibold text-[var(--text-primary)]"
              >
                {t.common.login}
              </Link>
            </div>
          </section>

          <aside className="fade-rise rounded-3xl border border-[var(--border-color)] bg-[var(--surface)] p-7 shadow-2xl shadow-black/10">
            <div className="float-delayed rounded-2xl border border-[var(--border-color)] bg-[var(--surface-muted)] p-5">
              <h2 className="text-lg font-bold">{t.landing.cardTitle}</h2>
              <ul className="mt-4 space-y-3 text-sm text-[var(--text-secondary)]">
                <li className="rounded-lg bg-[var(--surface)] px-3 py-2">{t.landing.card1}</li>
                <li className="rounded-lg bg-[var(--surface)] px-3 py-2">{t.landing.card2}</li>
                <li className="rounded-lg bg-[var(--surface)] px-3 py-2">{t.landing.card3}</li>
              </ul>
            </div>

            <div className="mt-5 rounded-2xl border border-[var(--border-color)] bg-[var(--surface-muted)] p-4 text-sm text-[var(--text-secondary)]">
              <p className="font-semibold text-[var(--text-primary)]">{t.common.support}</p>
              <p className="mt-1">{siteConfig.supportEmail}</p>
              <p className="mt-1 break-all">{siteConfig.publicUrl}</p>
            </div>
          </aside>
        </main>
      </div>
    </div>
  );
}
