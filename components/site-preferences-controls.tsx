'use client';

import { Globe, Moon, Sun } from 'lucide-react';
import { languageLabels } from '@/lib/i18n';
import { siteConfig } from '@/lib/site-config';
import { useSitePreferences } from '@/hooks/use-site-preferences';

interface SitePreferencesControlsProps {
  compact?: boolean;
  className?: string;
  languageLabel: string;
  themeLabel: string;
}

export function SitePreferencesControls({
  compact = false,
  className = '',
  languageLabel,
  themeLabel,
}: SitePreferencesControlsProps) {
  const { locale, setLocale, theme, toggleTheme } = useSitePreferences();

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`.trim()}>
      <label
        className={`flex items-center gap-2 rounded-lg border border-[var(--border-color)] bg-[var(--surface-muted)] text-[var(--text-primary)] ${
          compact ? 'px-2 py-1 text-xs' : 'px-3 py-2 text-sm'
        }`}
      >
        <Globe size={compact ? 14 : 16} />
        <span>{languageLabel}</span>
        <select
          className="bg-transparent outline-none"
          value={locale}
          onChange={(event) => setLocale(event.target.value as keyof typeof languageLabels)}
        >
          {siteConfig.locales
            .filter((lang): lang is keyof typeof languageLabels => lang in languageLabels)
            .map((lang) => (
              <option key={lang} value={lang}>
                {languageLabels[lang]}
              </option>
            ))}
        </select>
      </label>

      <button
        type="button"
        onClick={toggleTheme}
        className={`flex items-center gap-2 rounded-lg border border-[var(--border-color)] bg-[var(--surface-muted)] text-[var(--text-primary)] ${
          compact ? 'px-2 py-1 text-xs' : 'px-3 py-2 text-sm'
        }`}
      >
        {theme === 'dark' ? <Sun size={compact ? 14 : 16} /> : <Moon size={compact ? 14 : 16} />}
        <span>{themeLabel}</span>
      </button>
    </div>
  );
}
