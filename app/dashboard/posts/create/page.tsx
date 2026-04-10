'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { getDictionary } from '@/lib/i18n';
import { useSitePreferences } from '@/hooks/use-site-preferences';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Textarea } from '@/components/ui';

export default function CreatePost() {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { locale } = useSitePreferences();
  const t = getDictionary(locale);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content }),
      });

      if (res.ok) {
        router.push('/dashboard');
      } else {
        alert(t.dashboard.failedCreatePost);
      }
    } catch (error) {
      console.error(error);
      alert(t.dashboard.genericError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="mx-auto max-w-2xl">
      <CardHeader>
        <CardTitle>{t.dashboard.createPostTitle}</CardTitle>
        <CardDescription>Reusable editor form with shared input primitives.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="title" className="mb-1 block text-sm font-medium text-[var(--text-secondary)]">
              {t.dashboard.titleLabel}
            </label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="content" className="mb-1 block text-sm font-medium text-[var(--text-secondary)]">
              {t.dashboard.contentLabel}
            </label>
            <Textarea
              id="content"
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => router.back()}>
              {t.common.cancel}
            </Button>
            <Button type="submit" loading={loading}>
              {loading ? t.dashboard.saving : t.dashboard.savePost}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
