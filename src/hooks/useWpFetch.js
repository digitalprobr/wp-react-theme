import { useState, useEffect, useRef } from 'react';

const ctx = window.WP_CONTEXT || {};
const BASE = ctx.restUrl || '/wp-json/';
const NONCE = ctx.nonce || '';

/**
 * useWpFetch
 * Generic hook for the WordPress REST API.
 *
 * @param {string|null} endpoint  – REST path, e.g. 'wp/v2/posts?per_page=10'
 * @param {object}      [options] – { skip: bool, deps: [] }
 * @returns {{ data, loading, error, refetch }}
 */
export function useWpFetch(endpoint, { skip = false, deps = [] } = {}) {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(!skip);
  const [error,   setError]   = useState(null);
  const abortRef = useRef(null);

  async function fetchData() {
    if (!endpoint || skip) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${BASE}${endpoint}`, {
        headers: {
          'X-WP-Nonce': NONCE,
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || `HTTP ${res.status}`);
      }

      // Capture pagination headers
      const total      = res.headers.get('X-WP-Total');
      const totalPages = res.headers.get('X-WP-TotalPages');
      const json       = await res.json();

      setData(
        total !== null
          ? { items: json, total: +total, totalPages: +totalPages }
          : json
      );
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
    return () => abortRef.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint, skip, ...deps]);

  return { data, loading, error, refetch: fetchData };
}

/**
 * useWpPost  –  fetch a single post/page by ID or slug
 */
export function useWpPost(idOrSlug, postType = 'posts') {
  const isId = typeof idOrSlug === 'number';
  const endpoint = isId
    ? `wp/v2/${postType}/${idOrSlug}?_embed`
    : `wp/v2/${postType}?slug=${idOrSlug}&_embed`;

  const { data, loading, error } = useWpFetch(endpoint, { skip: !idOrSlug });

  const post = Array.isArray(data?.items) ? data.items[0] : data;
  return { post, loading, error };
}

/**
 * useWpPosts  –  fetch a list of posts with optional filters
 */
export function useWpPosts({
  perPage   = 10,
  page      = 1,
  category  = null,
  tag       = null,
  author    = null,
  search    = null,
  postType  = 'posts',
  orderBy   = 'date',
  order     = 'desc',
} = {}) {
  const params = new URLSearchParams({
    per_page: perPage,
    page,
    _embed: '1',
    orderby: orderBy,
    order,
  });
  if (category) params.set('categories', category);
  if (tag)      params.set('tags', tag);
  if (author)   params.set('author', author);
  if (search)   params.set('search', search);

  const endpoint = `wp/v2/${postType}?${params}`;
  const { data, loading, error, refetch } = useWpFetch(endpoint, {
    deps: [perPage, page, category, tag, author, search],
  });

  return {
    posts:      data?.items || [],
    total:      data?.total || 0,
    totalPages: data?.totalPages || 0,
    loading,
    error,
    refetch,
  };
}

/**
 * useWpTerm  –  fetch a category or tag by slug
 */
export function useWpTerm(slug, taxonomy = 'categories') {
  const endpoint = slug ? `wp/v2/${taxonomy}?slug=${slug}` : null;
  const { data, loading, error } = useWpFetch(endpoint, { skip: !slug });
  const term = Array.isArray(data?.items) ? data.items[0] : null;
  return { term, loading, error };
}
