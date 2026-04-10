'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getDictionary } from '@/lib/i18n';
import { useSitePreferences } from '@/hooks/use-site-preferences';
import { Badge, Button, Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui';

interface Post {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  author: {
    name: string;
    email: string;
  };
}

export default function PostDetail() {
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const params = useParams();
  const router = useRouter();
  const { locale } = useSitePreferences();
  const t = getDictionary(locale);

  useEffect(() => {
    const fetchPost = async () => {
      try {
        const res = await fetch(`/api/posts/${params.id}`);
        if (res.ok) {
          const data = await res.json();
          setPost(data.post);
        } else {
          router.push('/dashboard');
        }
      } catch (error) {
        console.error('Failed to fetch post', error);
      } finally {
        setLoading(false);
      }
    };

    if (params.id) {
      fetchPost();
    }
  }, [params.id, router]);

  if (loading) return <div className="text-[var(--text-secondary)]">{t.dashboard.loadingPost}</div>;
  if (!post) return <div className="text-[var(--text-secondary)]">{t.dashboard.postNotFound}</div>;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle>{post.title}</CardTitle>
            <p className="mt-1 max-w-2xl text-sm text-[var(--text-secondary)]">
              {t.dashboard.by} {post.author.name || post.author.email} on{' '}
              {new Date(post.createdAt).toLocaleDateString(locale)}
            </p>
          </div>
          <Badge variant="success">{t.dashboard.published}</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="whitespace-pre-wrap text-[var(--text-primary)]">{post.content}</div>
      </CardContent>
      <CardFooter className="justify-end bg-[var(--surface-muted)]">
        <Button variant="outline" onClick={() => router.back()}>
          {t.common.back}
        </Button>
      </CardFooter>
    </Card>
  );
}
