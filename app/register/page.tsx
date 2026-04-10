'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useStore } from '@/store/useStore';
import { siteConfig } from '@/lib/site-config';
import { getDictionary } from '@/lib/i18n';
import { useSitePreferences } from '@/hooks/use-site-preferences';
import { SitePreferencesControls } from '@/components/site-preferences-controls';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input } from '@/components/ui';

const getInitials = (value: string) =>
  value
    .split(' ')
    .map((chunk) => chunk.trim()[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tenantName, setTenantName] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();
  const setUser = useStore((state) => state.setUser);
  const { locale } = useSitePreferences();
  const t = getDictionary(locale);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, tenantName }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || t.auth.registerErrorFallback);
      }

      setUser(data.user);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--background)] py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex justify-end">
          <SitePreferencesControls
            compact
            languageLabel={t.common.language}
            themeLabel={t.common.theme}
          />
        </div>

        <div className="mx-auto max-w-md rounded-2xl border border-[var(--border-color)] bg-[var(--surface)] p-8 shadow-xl shadow-black/10">
          <Card className="border-0 bg-transparent shadow-none">
            <CardHeader className="p-0">
              <div className="mb-4 flex justify-center">
                {siteConfig.logoUrl ? (
                  <Image
                    src={siteConfig.logoUrl}
                    alt={`${siteConfig.name} logo`}
                    width={48}
                    height={48}
                    className="h-12 w-12 rounded-xl border border-[var(--border-color)] object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent)] text-sm font-bold text-white">
                    {getInitials(siteConfig.name)}
                  </div>
                )}
              </div>
              <p className="text-center text-sm font-medium text-[var(--accent)]">{siteConfig.name}</p>
              <CardTitle className="mt-6 text-center text-3xl font-extrabold">
                {t.auth.registerTitle}
              </CardTitle>
              <CardDescription className="text-center">{siteConfig.slogan}</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
                {error && <div className="text-center text-sm text-red-500">{error}</div>}
                <div className="space-y-2">
                  <Input
                    type="text"
                    required
                    placeholder={t.auth.fullNamePlaceholder}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                  <Input
                    type="text"
                    required
                    placeholder={t.auth.tenantPlaceholder}
                    value={tenantName}
                    onChange={(e) => setTenantName(e.target.value)}
                  />
                  <Input
                    type="email"
                    required
                    placeholder={t.auth.emailPlaceholder}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <Input
                    type="password"
                    required
                    placeholder={t.auth.passwordPlaceholder}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>

                <Button type="submit" className="w-full">
                  {t.auth.signUpButton}
                </Button>
              </form>
            </CardContent>
          </Card>
          <div className="mt-4 text-center">
            <Link href="/login" className="text-sm text-[var(--accent)] hover:opacity-90">
              {t.auth.hasAccount}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
