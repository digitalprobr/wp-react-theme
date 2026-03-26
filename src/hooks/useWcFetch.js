import { useState, useEffect, useRef } from 'react';

const ctx  = window.WP_CONTEXT || {};
const BASE = ctx.restUrl || '/wp-json/';

/**
 * useWcProducts
 *
 * Fetches products from the theme's custom REST endpoint:
 *   GET /wp-json/wprt/v1/products
 *
 * The response format exactly matches wprt_serialize_wc_product() in functions.php,
 * so the same ProductCard component works for both server-injected (first page)
 * and client-fetched (subsequent pages) data.
 */
export function useWcProducts({
  page         = 1,
  perPage      = 12,
  categorySlug = null,
  search       = null,
  orderBy      = 'date',
  order        = 'desc',
  skip         = false,
} = {}) {
  const [products,   setProducts]   = useState([]);
  const [total,      setTotal]      = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading,    setLoading]    = useState(!skip);
  const [error,      setError]      = useState(null);
  const abortRef = useRef(null);

  useEffect(() => {
    if (skip) {
      setLoading(false);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const params = new URLSearchParams({ page, per_page: perPage, orderby: orderBy, order });
    if (categorySlug) params.set('category_slug', categorySlug);
    if (search)       params.set('search', search);

    setLoading(true);
    setError(null);

    fetch(`${BASE}wprt/v1/products?${params}`, { signal: controller.signal })
      .then(async res => {
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.message || `HTTP ${res.status}`);
        }
        const json = await res.json();
        setTotal(+(res.headers.get('X-WP-Total') || 0));
        setTotalPages(+(res.headers.get('X-WP-TotalPages') || 0));
        setProducts(json);
      })
      .catch(err => {
        if (err.name !== 'AbortError') setError(err.message);
      })
      .finally(() => setLoading(false));

    return () => abortRef.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, perPage, categorySlug, search, orderBy, order, skip]);

  return { products, total, totalPages, loading, error };
}
