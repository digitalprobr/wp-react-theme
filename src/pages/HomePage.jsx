import React, { useState } from 'react';
import PostCard from '../components/PostCard.jsx';
import Slideshow from '../components/Slideshow.jsx';
import Pagination from '../components/Pagination.jsx';
import FeaturedImage from '../components/FeaturedImage.jsx';
import { useWpPosts } from '../hooks/useWpFetch.js';

/**
 * HomePage  —  rendered for pageType: 'home', 'front-page', 'blog'
 *
 * WP_CONTEXT already contains the first page of posts (injected by PHP),
 * so there is zero loading delay on the initial render.
 * When the user navigates to page 2+ we fetch via REST.
 */
export default function HomePage({ ctx }) {
  const [currentPage, setCurrentPage] = useState(1);
  const isFirstPage = currentPage === 1;

  // Page 1: use posts injected by PHP (no network request needed)
  // Page 2+: fetch from REST API
  const {
    posts: fetchedPosts,
    total,
    totalPages,
    loading,
    error,
  } = useWpPosts({
    perPage: ctx.pagination?.perPage || 10,
    page: currentPage,
    skip: isFirstPage,   // skip fetch on page 1; we already have the data
  });

  const posts      = isFirstPage ? (ctx.posts || []) : fetchedPosts;
  const pageTotal  = isFirstPage ? ctx.pagination?.totalPages : totalPages;

  const heroPost = posts && posts.length ? posts[0] : null;
  const otherPosts = posts && posts.length > 1 ? posts.slice(1) : [];
  const recentPosts = posts || [];

  const categoriesMap = recentPosts.reduce((acc, post) => {
    (post.categories || []).forEach(cat => {
      if (!acc[cat.id]) acc[cat.id] = cat;
    });
    return acc;
  }, {});

  const categoryHighlights = Object.values(categoriesMap).slice(0, 4);

  const testimonials = [
    { name: 'Maria Oliveira', quote: 'O site está incrível! Navegação clara e conteúdo relevante.', role: 'Leitora fiel' },
    { name: 'João Silva', quote: 'Muito fácil de usar e estilizado. Excelente para pequenos blogs.', role: 'Criador de conteúdo' },
    { name: 'Camila Souza', quote: 'O design responsivo funciona perfeitamente no celular.', role: 'Designer' },
  ];

  return (
    <div className="space-y-16">
      {/* Slideshow abaixo da top bar */}
      <Slideshow />

      {/* Latest posts grid */}
      <section className="max-w-6xl mx-auto px-6" aria-label="Latest posts">
        <h2 className="text-2xl font-bold mb-5">Latest Posts</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {recentPosts.length ? recentPosts.map(post => <PostCard key={post.id} post={post} />) : (
            <p className="col-span-full text-center py-16 text-gray-500 text-lg">No posts found.</p>
          )}
        </div>
      </section>

      <Pagination
        currentPage={currentPage}
        totalPages={pageTotal}
        onPageChange={setCurrentPage}
      />

      {/* Newsletter CTA */}
      <section className="max-w-6xl mx-auto px-6" aria-label="Newsletter signup">
        <div className="rounded-2xl bg-primary/10 border border-primary/30 p-8 md:p-10">
          <h2 className="text-3xl font-bold mb-2">Join Our Newsletter</h2>
          <p className="text-gray-700 mb-6">Get the latest posts and product updates straight to your inbox.</p>
          <form className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3" onSubmit={e => e.preventDefault()}>
            <input type="email" placeholder="Your email" className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" required />
            <button className="px-6 py-3 bg-primary text-white font-semibold rounded-lg hover:bg-primary-dark transition-colors" type="submit">Subscribe</button>
          </form>
        </div>
      </section>

      {/* Author spotlight */}
      {heroPost?.author && (
        <section className="max-w-6xl mx-auto px-6" aria-label="Author spotlight">
          <div className="flex flex-col md:flex-row items-center gap-6 border border-gray-200 rounded-xl p-6">
            <img src={heroPost.author.avatar} alt={heroPost.author.name} className="w-20 h-20 rounded-full object-cover" />
            <div>
              <h3 className="text-xl font-semibold">About {heroPost.author.name}</h3>
              <p className="text-gray-600">Expert writer delivering daily insights on web development, design and business.</p>
              <a href={heroPost.author.link} className="text-primary font-semibold mt-1 inline-block">View author page →</a>
            </div>
          </div>
        </section>
      )}

      {/* Testimonials */}
      <section className="max-w-6xl mx-auto px-6" aria-label="Testimonials">
        <h2 className="text-2xl font-bold mb-5">Readers Love It</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {testimonials.map((t, idx) => (
            <article key={idx} className="border border-gray-200 rounded-xl p-5 bg-white shadow-sm">
              <p className="text-gray-700 mb-4">“{t.quote}”</p>
              <p className="font-semibold">{t.name}</p>
              <p className="text-sm text-gray-500">{t.role}</p>
            </article>
          ))}
        </div>
      </section>

    </div>
  );
}
