import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublicBundle } from '@/lib/dataStore';
import { BlogDetailClient } from '@/components/BlogDetailClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { blogs } = await getPublicBundle();
  const post = blogs.find((b) => b.slug === slug);
  if (!post) return { title: 'Article Not Found' };
  return {
    title: post.title_en,
    description: post.excerpt_en,
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { blogs, settings } = await getPublicBundle();
  const post = blogs.find((b) => b.slug === slug);
  if (!post) notFound();

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title_en,
    description: post.excerpt_en,
    datePublished: post.published_at,
    author: { '@type': 'Person', name: post.author_name },
    publisher: { '@type': 'Organization', name: settings.company_name },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleSchema).replace(/</g, '\\u003c'),
        }}
      />
      <BlogDetailClient
        post={post}
        relatedPosts={blogs.filter((b) => b.slug !== post.slug).slice(0, 3)}
      />
    </>
  );
}
