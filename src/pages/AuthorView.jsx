import React, { useState } from 'react';
import PostCard from '../components/PostCard.jsx';
import Pagination from '../components/Pagination.jsx';
import { useWpPosts } from '../hooks/useWpFetch.js';

export default function AuthorView({ ctx }) {
  const author = ctx.author;
  const [currentPage, setCurrentPage] = useState(1);
  const isFirstPage = currentPage === 1;

  const { posts: fetchedPosts, totalPages, loading, error } = useWpPosts({
    author: author?.id,
    page: currentPage,
    perPage: ctx.pagination?.perPage || 10,
    skip: isFirstPage || !author?.id,
  });

  const posts     = isFirstPage ? (ctx.posts || []) : fetchedPosts;
  const pageTotal = isFirstPage ? ctx.pagination?.totalPages : totalPages;

  return (
    <div>
      {author && (
        <header className="max-w-5xl mx-auto px-6 pb-10 mb-10 border-b border-gray-200 flex items-center gap-6 flex-wrap">
          <img
            src={author.avatar}
            alt={author.name}
            className="w-24 h-24 rounded-full object-cover shrink-0 shadow-md"
            width={96}
            height={96}
          />
          <div>
            <h1 className="text-3xl font-bold text-gray-900 leading-tight">{author.name}</h1>
            {author.description && (
              <p className="mt-2 text-gray-500 max-w-2xl">{author.description}</p>
            )}
          </div>
        </header>
      )}

      <section className="max-w-5xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {loading && <div className="col-span-full text-center py-12 text-gray-500">Loading…</div>}
        {error   && <p className="col-span-full text-red-600 py-4 px-4 bg-red-50 border border-red-200 rounded-lg">{error}</p>}
        {posts.map(post => <PostCard key={post.id} post={post} />)}
        {!loading && posts.length === 0 && <p className="col-span-full text-center py-16 text-gray-400 text-lg">No posts by this author.</p>}
      </section>

      <Pagination currentPage={currentPage} totalPages={pageTotal} onPageChange={setCurrentPage} />
    </div>
  );
}
