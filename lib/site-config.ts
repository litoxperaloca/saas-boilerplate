const trimSlashes = (value: string) => value.replace(/\/+$/, '');

const parseLocales = (value: string | undefined) => {
  const raw = (value || 'en,es,pt')
    .split(',')
    .map((locale) => locale.trim().toLowerCase())
    .filter(Boolean);

  return Array.from(new Set(raw.length > 0 ? raw : ['en']));
};

const locales = parseLocales(process.env.NEXT_PUBLIC_SITE_LOCALES);
const defaultLocaleEnv = process.env.NEXT_PUBLIC_SITE_DEFAULT_LOCALE?.toLowerCase();
const defaultLocale =
  defaultLocaleEnv && locales.includes(defaultLocaleEnv)
    ? defaultLocaleEnv
    : locales[0];

export const siteConfig = {
  publicUrl: trimSlashes(process.env.NEXT_PUBLIC_SITE_PUBLIC_URL || 'http://localhost:3000'),
  name: process.env.NEXT_PUBLIC_SITE_NAME || 'SaaS Starter',
  slogan: process.env.NEXT_PUBLIC_SITE_SLOGAN || 'Build, launch, and scale faster.',
  description:
    process.env.NEXT_PUBLIC_SITE_DESCRIPTION ||
    'Reusable SaaS template with authentication, multi-tenant data model, and production-ready foundations.',
  logoUrl: process.env.NEXT_PUBLIC_SITE_LOGO_URL || '',
  primaryCtaLabel: process.env.NEXT_PUBLIC_SITE_PRIMARY_CTA_LABEL || 'Get Started',
  primaryCtaHref: process.env.NEXT_PUBLIC_SITE_PRIMARY_CTA_HREF || '/register',
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@example.com',
  locales,
  defaultLocale,
} as const;

export type SiteLocale = (typeof siteConfig.locales)[number];
