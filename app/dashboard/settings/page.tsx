'use client';

import { getDictionary } from '@/lib/i18n';
import { useSitePreferences } from '@/hooks/use-site-preferences';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, PageHeader } from '@/components/ui';

export default function Settings() {
  const { locale } = useSitePreferences();
  const t = getDictionary(locale);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader title={t.dashboard.settingsTitle} description={t.dashboard.settingsDescription} />
      <Card>
        <CardHeader>
          <CardTitle>{t.dashboard.settingsTitle}</CardTitle>
          <CardDescription>{t.dashboard.settingsDescription}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" variant="danger">
            {t.dashboard.deleteAccount}
          </Button>
          <p className="mt-3 text-xs text-[var(--text-secondary)]">
            Placeholder action for future account lifecycle workflows.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
