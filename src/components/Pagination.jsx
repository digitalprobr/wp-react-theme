import React from 'react';

/**
 * Pagination
 * Pure React — does NOT navigate the browser (no page reload).
 * Calls onPageChange(n) so the parent fetches the new page via REST.
 */
export default function Pagination({ currentPage, totalPages, onPageChange }) {
  if (!totalPages || totalPages <= 1) return null;

  const pages = buildPageRange(currentPage, totalPages);

  return (
    <nav className="flex flex-wrap items-center justify-center gap-2 mt-16" aria-label="Page navigation">
      <button
        className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:border-blue-500 hover:text-blue-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
        aria-label="Previous page"
      >
        ‹ Prev
      </button>

      <ul className="flex items-center gap-1 list-none" role="list">
        {pages.map((p, i) =>
          p === '…' ? (
            <li key={`ellipsis-${i}`} className="min-w-9 h-9 flex items-center justify-center text-gray-400" aria-hidden="true">
              …
            </li>
          ) : (
            <li key={p}>
              <button
                className={`min-w-9 h-9 px-2 text-sm font-medium rounded-lg transition-colors border ${
                  p === currentPage
                    ? 'bg-blue-600 text-white border-blue-600 hover:bg-blue-700'
                    : 'text-gray-700 bg-white border-gray-200 hover:border-blue-500 hover:text-blue-600'
                }`}
                onClick={() => onPageChange(p)}
                aria-label={`Page ${p}`}
                aria-current={p === currentPage ? 'page' : undefined}
              >
                {p}
              </button>
            </li>
          )
        )}
      </ul>

      <button
        className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:border-blue-500 hover:text-blue-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages}
        aria-label="Next page"
      >
        Next ›
      </button>
    </nav>
  );
}

/** Returns a compact page array like [1, '…', 4, 5, 6, '…', 10] */
function buildPageRange(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const pages = new Set([1, total, current, current - 1, current + 1].filter(p => p >= 1 && p <= total));
  const sorted = [...pages].sort((a, b) => a - b);
  const result = [];

  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) result.push('…');
    result.push(p);
  });

  return result;
}
