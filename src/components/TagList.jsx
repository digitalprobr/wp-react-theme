import React from 'react';

export default function TagList({ tags = [] }) {
  if (!tags.length) return null;

  return (
    <div className="flex flex-wrap gap-2" aria-label="Post tags">
      {tags.map(tag => (
        <a key={tag.id} href={tag.link} className="text-sm text-gray-500 bg-gray-50 border border-gray-200 rounded-full px-3 py-1 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-colors">
          #{tag.name}
        </a>
      ))}
    </div>
  );
}
