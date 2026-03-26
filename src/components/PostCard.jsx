import React from 'react';
import PostMeta from './PostMeta.jsx';

/**
 * PostCard  —  summary card used in grids (home, category, tag, search…)
 */
export default function PostCard({ post }) {
  if (!post) return null;

  return (
    <article className="bg-white border border-gray-100 rounded-xl overflow-hidden flex flex-col shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200" itemScope itemType="https://schema.org/BlogPosting">
      {post.thumbnail && (
        <a href={post.link} className="block overflow-hidden" tabIndex="-1" aria-hidden="true">
          <img
            src={post.thumbnail.url}
            alt={post.thumbnail.alt || post.title}
            width={post.thumbnail.width}
            height={post.thumbnail.height}
            className="w-full aspect-video object-cover hover:scale-105 transition-transform duration-300"
            loading="lazy"
            decoding="async"
          />
        </a>
      )}

      <div className="flex-1 flex flex-col gap-3 p-5">
        {/* Categories */}
        {post.categories?.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {post.categories.map(cat => (
              <a key={cat.id} href={cat.link} className="text-xs font-medium uppercase tracking-wide text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full hover:bg-blue-600 hover:text-white transition-colors">
                {cat.name}
              </a>
            ))}
          </div>
        )}

        {/* Title */}
        <h2 className="text-xl font-bold leading-snug text-gray-900" itemProp="headline">
          <a href={post.link} className="hover:text-blue-600 transition-colors">
            {post.title}
          </a>
        </h2>

        {/* Excerpt */}
        {post.excerpt && (
          <div
            className="text-sm text-gray-500 leading-relaxed flex-1 line-clamp-3 [&_p]:m-0"
            dangerouslySetInnerHTML={{ __html: post.excerpt }}
          />
        )}

        <PostMeta
          author={post.author}
          date={post.date}
          commentCount={post.commentCount}
          compact
        />
      </div>
    </article>
  );
}
