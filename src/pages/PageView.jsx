// ── PageView.jsx ────────────────────────────────────────────────────────────
import React from 'react';
import FeaturedImage from '../components/FeaturedImage.jsx';

export default function PageView({ ctx }) {
  const post = ctx.post;
  if (!post) return <p className="error-message">Page not found.</p>;

  return (
    <article>
      {post.thumbnail && <FeaturedImage image={post.thumbnail} />}
      <div className="max-w-3xl mx-auto px-6 py-10">
        <header className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 leading-tight">{post.title}</h1>
        </header>
        <div
          className="prose"
          dangerouslySetInnerHTML={{ __html: post.content }}
        />
      </div>
    </article>
  );
}
