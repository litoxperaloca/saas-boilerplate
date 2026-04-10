'use client';

import { useStore } from '@/store/useStore';
import { getDictionary } from '@/lib/i18n';
import { useSitePreferences } from '@/hooks/use-site-preferences';
import { Card, CardContent, CardHeader, CardTitle, PageHeader } from '@/components/ui';

export default function Profile() {
  const { user } = useStore();
  const { locale } = useSitePreferences();
  const t = getDictionary(locale);

  if (!user) return null;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader title={t.dashboard.profileTitle} description={t.dashboard.profileDescription} />
      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>{t.dashboard.profileTitle}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <dl>
            <div className="bg-[var(--surface-muted)] px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt className="text-sm font-medium text-[var(--text-secondary)]">{t.dashboard.fullName}</dt>
              <dd className="mt-1 text-sm text-[var(--text-primary)] sm:mt-0 sm:col-span-2">
                {user.name || t.dashboard.notProvided}
              </dd>
            </div>
            <div className="bg-[var(--surface)] px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt className="text-sm font-medium text-[var(--text-secondary)]">{t.dashboard.emailAddress}</dt>
              <dd className="mt-1 text-sm text-[var(--text-primary)] sm:mt-0 sm:col-span-2">{user.email}</dd>
            </div>
            <div className="bg-[var(--surface-muted)] px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt className="text-sm font-medium text-[var(--text-secondary)]">{t.dashboard.role}</dt>
              <dd className="mt-1 text-sm text-[var(--text-primary)] sm:mt-0 sm:col-span-2">{user.role}</dd>
            </div>
            <div className="bg-[var(--surface)] px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt className="text-sm font-medium text-[var(--text-secondary)]">{t.dashboard.tenantId}</dt>
              <dd className="mt-1 text-sm text-[var(--text-primary)] sm:mt-0 sm:col-span-2">{user.tenantId}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
