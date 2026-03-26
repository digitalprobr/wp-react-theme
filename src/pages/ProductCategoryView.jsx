import React, { useState } from 'react';
import ProductCard from '../components/ProductCard.jsx';
import Pagination from '../components/Pagination.jsx';
import { useWcProducts } from '../hooks/useWcFetch.js';

/**
 * ProductCategoryView  —  rendered for pageType: 'wc-product-category'
 *
 * ctx.term    — category name, slug, description, count
 * ctx.wcProducts — first-page products injected by PHP
 */
export default function ProductCategoryView({ ctx }) {
  const term = ctx.term;
  const [currentPage, setCurrentPage] = useState(1);
  const isFirstPage = currentPage === 1;

  const { products: fetchedProducts, totalPages, loading, error } = useWcProducts({
    page:         currentPage,
    perPage:      ctx.pagination?.perPage || 12,
    categorySlug: term?.slug,
    skip:         isFirstPage || !term?.slug,
  });

  const products  = isFirstPage ? (ctx.wcProducts || []) : fetchedProducts;
  const pageTotal = isFirstPage ? ctx.pagination?.totalPages : totalPages;

  return (
    <div>
      <header className="max-w-5xl mx-auto px-6 mb-10 pb-8 border-b border-gray-200">
        <span className="inline-block text-xs font-bold tracking-widest uppercase text-blue-600 mb-2">
          Product Category
        </span>
        <h1 className="text-4xl font-bold text-gray-900 leading-tight">
          {term?.name || 'Category'}
        </h1>
        {term?.description && (
          <p className="mt-3 text-gray-500 max-w-2xl">{term.description}</p>
        )}
        {ctx.pagination?.total !== undefined && (
          <p className="mt-2 text-sm text-gray-500">{ctx.pagination.total} products</p>
        )}
      </header>

      <section className="max-w-5xl mx-auto px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {loading && (
          <div className="col-span-full text-center py-12 text-gray-500">Loading…</div>
        )}
        {error && (
          <p className="col-span-full text-red-600 py-4 px-4 bg-red-50 border border-red-200 rounded-lg">
            {error}
          </p>
        )}
        {products.map(product => (
          <ProductCard key={product.id} product={product} />
        ))}
        {!loading && products.length === 0 && (
          <p className="col-span-full text-center py-16 text-gray-400 text-lg">
            No products in this category.
          </p>
        )}
      </section>

      <Pagination
        currentPage={currentPage}
        totalPages={pageTotal}
        onPageChange={setCurrentPage}
      />
    </div>
  );
}
