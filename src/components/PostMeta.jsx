// ── PostMeta.jsx ─────────────────────────────────────────────────────────────
import React from 'react';

export default function PostMeta({ author, date, modified, commentCount, compact = false }) {
  const formattedDate = date
    ? new Date(date).toLocaleDateString(undefined, {
        year: 'numeric', month: 'long', day: 'numeric',
      })
    : null;

  const formattedModified = modified && modified !== date
    ? new Date(modified).toLocaleDateString(undefined, {
        year: 'numeric', month: 'long', day: 'numeric',
      })
    : null;

  return (
    <div className={`flex flex-wrap items-center gap-3 text-sm text-gray-500${compact ? ' mt-auto' : ''}`}>
      {author && (
        <span className="flex items-center gap-2">
          {!compact && author.avatar && (
            <img
              src={author.avatar}
              alt={author.name}
              className="w-6 h-6 rounded-full object-cover"
              width={24}
              height={24}
              loading="lazy"
            />
          )}
          <a href={author.link} className="font-medium text-gray-600 hover:text-blue-600 transition-colors">
            {author.name}
          </a>
        </span>
      )}

      {formattedDate && (
        <time
          className="text-gray-500"
          dateTime={date}
          itemProp="datePublished"
        >
          {formattedDate}
        </time>
      )}

      {formattedModified && !compact && (
        <time
          className="text-xs text-gray-400"
          dateTime={modified}
          itemProp="dateModified"
        >
          Updated {formattedModified}
        </time>
      )}

      {typeof commentCount === 'number' && !compact && (
        <span>
          {commentCount} comment{commentCount !== 1 ? 's' : ''}
        </span>
      )}
    </div>
  );
}
