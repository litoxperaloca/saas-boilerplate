'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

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
  const [error, setError] = useState('');
  const params = useParams();
  const router = useRouter();

  useEffect(() => {
    const fetchPost = async () => {
      try {
        const res = await fetch(`/api/posts/${params.id}`);
        if (!res.ok) {
          throw new Error('Failed to fetch post');
        }
        const data = await res.json();
        setPost(data.post);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (params.id) {
      fetchPost();
    }
  }, [params.id]);

  if (loading) return <div className="p-8">Loading...</div>;
  if (error) return <div className="p-8 text-red-500">{error}</div>;
  if (!post) return <div className="p-8">Post not found</div>;

  return (
    <div className="max-w-3xl mx-auto bg-white p-8 rounded-lg shadow">
      <div className="mb-6">
        <button onClick={() => router.back()} className="text-indigo-600 hover:text-indigo-800 text-sm font-medium">
          &larr; Back to Dashboard
        </button>
      </div>
      <h1 className="text-3xl font-bold text-gray-900 mb-2">{post.title}</h1>
      <div className="text-sm text-gray-500 mb-8 pb-4 border-b">
        By {post.author.name || post.author.email} on {new Date(post.createdAt).toLocaleDateString()}
      </div>
      <div className="prose max-w-none text-gray-800 whitespace-pre-wrap">
        {post.content}
      </div>
    </div>
  );
}
