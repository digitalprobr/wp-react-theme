import React from 'react';
import PostMeta from '../components/PostMeta.jsx';
import TagList from '../components/TagList.jsx';
import FeaturedImage from '../components/FeaturedImage.jsx';
import CommentSection from '../components/CommentSection.jsx';

/**
 * SinglePost  —  rendered for pageType: 'single'
 *
 * ctx.post is already fully serialized by PHP (title, content, author, etc.),
 * so this renders immediately with zero network requests.
 */
export default function SinglePost({ ctx }) {
  const post = ctx.post;

  if (!post) {
    return <p className="error-message">Post data not found.</p>;
  }

  return (
    <article itemScope itemType="https://schema.org/BlogPosting">
      {post.thumbnail && (
        <FeaturedImage image={post.thumbnail} />
      )}

      <div className="max-w-3xl mx-auto px-6 py-10">
        <header className="mb-8">
          {post.categories?.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {post.categories.map(cat => (
                <a key={cat.id} href={cat.link} className="text-xs font-semibold uppercase tracking-wider text-blue-600 hover:text-blue-800 transition-colors">
                  {cat.name}
                </a>
              ))}
            </div>
          )}

          <h1 className="text-4xl font-bold text-gray-900 leading-tight mb-5" itemProp="headline">
            {post.title}
          </h1>

          <PostMeta
            author={post.author}
            date={post.date}
            modified={post.modified}
            commentCount={post.commentCount}
          />
        </header>

        <div
          className="prose"
          itemProp="articleBody"
          /* WordPress already sanitizes content server-side via wp_kses */
          dangerouslySetInnerHTML={{ __html: post.content }}
        />

        <footer className="mt-10 pt-8 border-t border-gray-200 flex flex-col gap-6">
          {post.tags?.length > 0 && (
            <TagList tags={post.tags} />
          )}

          {/* Author Bio */}
          {post.author && (
            <div className="flex items-center gap-4 p-5 bg-gray-50 rounded-xl border border-gray-100">
              <img
                src={post.author.avatar}
                alt={post.author.name}
                className="w-16 h-16 rounded-full shrink-0"
                width={64}
                height={64}
                loading="lazy"
              />
              <div>
                <a href={post.author.link} className="font-bold text-gray-900 text-lg hover:text-blue-600 transition-colors">
                  {post.author.name}
                </a>
              </div>
            </div>
          )}
        </footer>

        {/* Comment widget */}
        <CommentSection postId={post.id} />
      </div>
    </article>
  );
}
