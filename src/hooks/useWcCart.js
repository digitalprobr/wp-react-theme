import { useState, useEffect, useCallback } from 'react';

const ctx   = window.WP_CONTEXT || {};
const BASE  = (ctx.restUrl || '/wp-json/').replace(/\/+$/, '');
const STORE = `${BASE}/wc/store/v1`;

function storeHeaders() {
  return {
    'Content-Type': 'application/json',
    'Nonce': ctx.wcStoreNonce || '',
  };
}

/**
 * useWcCart
 *
 * Manages the WooCommerce cart via the WC Store API (/wc/store/v1/cart).
 *
 * Returns:
 *   cart        – raw cart object from the Store API
 *   items       – cart.items array (shortcut)
 *   totals      – cart.totals object
 *   loading     – initial fetch in progress
 *   updating    – mutation (qty change / remove) in progress
 *   error       – error message string or null
 *   updateQty   – (itemKey, newQty) => Promise
 *   removeItem  – (itemKey) => Promise
 *   clearCart   – () => Promise
 */
export function useWcCart() {
  const [cart,     setCart]     = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error,    setError]    = useState(null);

  // ── helpers ──────────────────────────────────────────────────────────────
  async function request(url, method = 'GET', body = null) {
    const opts = { method, headers: storeHeaders() };
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(url, opts);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || `HTTP ${res.status}`);
    return json;
  }

  // ── initial fetch ────────────────────────────────────────────────────────
  useEffect(() => {
    setLoading(true);
    request(`${STORE}/cart`)
      .then(setCart)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  // ── mutations ────────────────────────────────────────────────────────────
  const updateQty = useCallback(async (itemKey, newQty) => {
    setUpdating(true);
    setError(null);
    try {
      const updated = await request(
        `${STORE}/cart/items/${itemKey}`,
        'PUT',
        { quantity: newQty }
      );
      // PUT returns the updated item; refetch full cart for correct totals
      const fresh = await request(`${STORE}/cart`);
      setCart(fresh);
      return updated;
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdating(false);
    }
  }, []);

  const removeItem = useCallback(async (itemKey) => {
    setUpdating(true);
    setError(null);
    try {
      await request(`${STORE}/cart/items/${itemKey}`, 'DELETE');
      const fresh = await request(`${STORE}/cart`);
      setCart(fresh);
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdating(false);
    }
  }, []);

  const addItem = useCallback(async (productId, quantity = 1) => {
    setUpdating(true);
    setError(null);
    try {
      await request(`${STORE}/cart/items`, 'POST', {
        id: productId,
        quantity,
      });
      const fresh = await request(`${STORE}/cart`);
      setCart(fresh);
      return fresh;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setUpdating(false);
    }
  }, []);

  const applyCoupon = useCallback(async (couponCode) => {
    setUpdating(true);
    setError(null);
    try {
      await request(`${STORE}/cart/coupons`, 'POST', { code: couponCode });
      const fresh = await request(`${STORE}/cart`);
      setCart(fresh);
      return fresh;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setUpdating(false);
    }
  }, []);

  const removeCoupon = useCallback(async (couponCode) => {
    setUpdating(true);
    setError(null);
    try {
      await request(`${STORE}/cart/coupons/${encodeURIComponent(couponCode)}`, 'DELETE');
      const fresh = await request(`${STORE}/cart`);
      setCart(fresh);
      return fresh;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setUpdating(false);
    }
  }, []);

  const clearCart = useCallback(async () => {
    setUpdating(true);
    setError(null);
    try {
      await request(`${STORE}/cart/items`, 'DELETE');
      const fresh = await request(`${STORE}/cart`);
      setCart(fresh);
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdating(false);
    }
  }, []);

  return {
    addItem,
    applyCoupon,
    removeCoupon,
    cart,
    items:     cart?.items     || [],
    totals:    cart?.totals    || {},
    loading,
    updating,
    error,
    updateQty,
    removeItem,
    clearCart,
  };
}
