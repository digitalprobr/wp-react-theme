import React, { useState } from 'react';
import PostCard from '../components/PostCard.jsx';
import Pagination from '../components/Pagination.jsx';
import { useWpPosts } from '../hooks/useWpFetch.js';

export default function CategoryView({ ctx }) {
  const term = ctx.term;
  const [currentPage, setCurrentPage] = useState(1);
  const isFirstPage = currentPage === 1;

  const { posts: fetchedPosts, totalPages, loading, error } = useWpPosts({
    category: term?.id,
    page: currentPage,
    perPage: ctx.pagination?.perPage || 10,
    skip: isFirstPage || !term?.id,
  });

  const posts     = isFirstPage ? (ctx.posts || []) : fetchedPosts;
  const pageTotal = isFirstPage ? ctx.pagination?.totalPages : totalPages;

  return (
    <div>
      <header className="max-w-5xl mx-auto px-6 mb-10 pb-8 border-b border-gray-200">
        <span className="inline-block text-xs font-bold tracking-widest uppercase text-blue-600 mb-2">Category</span>
        <h1 className="text-4xl font-bold text-gray-900 leading-tight">{term?.name || 'Category'}</h1>
        {term?.description && (
          <p className="mt-3 text-gray-500 max-w-2xl">{term.description}</p>
        )}
        {term?.count !== undefined && (
          <p className="mt-2 text-sm text-gray-500">{term.count} posts</p>
        )}
      </header>

      <section className="max-w-5xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {loading && <div className="col-span-full text-center py-12 text-gray-500">Loading…</div>}
        {error   && <p className="col-span-full text-red-600 py-4 px-4 bg-red-50 border border-red-200 rounded-lg">{error}</p>}
        {posts.map(post => <PostCard key={post.id} post={post} />)}
        {!loading && posts.length === 0 && (
          <p className="col-span-full text-center py-16 text-gray-400 text-lg">No posts in this category.</p>
        )}
      </section>

      <Pagination currentPage={currentPage} totalPages={pageTotal} onPageChange={setCurrentPage} />
    </div>
  );
}
