import React, { useState } from 'react';
import ProductCard from '../components/ProductCard.jsx';
import Pagination from '../components/Pagination.jsx';
import { useWcProducts } from '../hooks/useWcFetch.js';

/**
 * ShopView  —  rendered for pageType: 'wc-shop'
 *
 * ctx.wcProducts holds the first page injected by PHP (zero extra fetches on load).
 * Subsequent pages are fetched client-side from /wp-json/wprt/v1/products.
 */
export default function ShopView({ ctx }) {
  const [currentPage, setCurrentPage] = useState(1);
  const isFirstPage = currentPage === 1;

  const { products: fetchedProducts, totalPages, loading, error } = useWcProducts({
    page:    currentPage,
    perPage: ctx.pagination?.perPage || 12,
    skip:    isFirstPage,
  });

  const products  = isFirstPage ? (ctx.wcProducts || []) : fetchedProducts;
  const pageTotal = isFirstPage ? ctx.pagination?.totalPages : totalPages;

  return (
    <div>
      <header className="max-w-5xl mx-auto px-6 mb-10 pb-8 border-b border-gray-200">
        <h1 className="text-4xl font-bold text-gray-900 leading-tight">Shop</h1>
        {ctx.pagination?.total > 0 && (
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
            No products found.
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
