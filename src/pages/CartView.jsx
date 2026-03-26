import React from 'react';
import { useWcCart } from '../hooks/useWcCart.js';
import LoadingSpinner from '../components/LoadingSpinner.jsx';

const ctx = window.WP_CONTEXT || {};

/**
 * CartView  —  rendered for pageType: 'wc-cart'
 *
 * Fetches cart contents live from the WC Store API (/wc/store/v1/cart).
 * Allows updating quantities and removing items inline.
 */
export default function CartView() {
  const { items, totals, cart, loading, updating, error, updateQty, removeItem, clearCart, applyCoupon, removeCoupon } = useWcCart();
  const [couponCode, setCouponCode] = React.useState('');
  const [couponMessage, setCouponMessage] = React.useState(null);

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Your Cart</h1>

      {error && (
        <p className="mb-6 px-4 py-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">
          {error}
        </p>
      )}

      {items.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-gray-400 text-lg mb-6">Your cart is empty.</p>
          <a
            href={ctx.wcShopUrl || ctx.homeUrl}
            className="inline-flex items-center px-6 py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors"
          >
            Continue Shopping
          </a>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">

          {/* ── Line items ──────────────────────────────────────────── */}
          <div className="lg:col-span-2 flex flex-col gap-4">
            {items.map(item => {
              const image = item.images?.[0];
              return (
                <div
                  key={item.key}
                  className={`flex gap-4 p-4 bg-white border border-gray-100 rounded-xl shadow-sm transition-opacity ${updating ? 'opacity-60 pointer-events-none' : ''}`}
                >
                  {/* Thumbnail */}
                  <a href={item.permalink} className="shrink-0">
                    {image ? (
                      <img
                        src={image.thumbnail}
                        alt={image.alt || item.name}
                        className="w-20 h-20 object-cover rounded-lg bg-gray-50"
                        width={80}
                        height={80}
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400 text-xs">
                        No img
                      </div>
                    )}
                  </a>

                  {/* Details */}
                  <div className="flex-1 min-w-0">
                    <a
                      href={item.permalink}
                      className="font-semibold text-gray-900 hover:text-blue-600 transition-colors line-clamp-2"
                    >
                      {item.name}
                    </a>

                    {/* Variation attributes */}
                    {item.variation?.length > 0 && (
                      <p className="mt-0.5 text-xs text-gray-400">
                        {item.variation.map(v => `${v.attribute}: ${v.value}`).join(' · ')}
                      </p>
                    )}

                    <div className="mt-3 flex items-center gap-3 flex-wrap">
                      {/* Qty stepper */}
                      <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden text-sm">
                        <button
                          onClick={() => updateQty(item.key, Math.max(1, item.quantity - 1))}
                          aria-label="Decrease"
                          className="px-3 py-1.5 hover:bg-gray-50 transition-colors"
                        >
                          −
                        </button>
                        <span className="px-3 py-1.5 min-w-10 text-center font-medium">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQty(item.key, item.quantity + 1)}
                          aria-label="Increase"
                          className="px-3 py-1.5 hover:bg-gray-50 transition-colors"
                        >
                          +
                        </button>
                      </div>

                      <button
                        onClick={() => removeItem(item.key)}
                        className="text-xs text-gray-400 hover:text-red-500 transition-colors"
                      >
                        Remove
                      </button>
                    </div>
                  </div>

                  {/* Line total */}
                  <div className="text-right shrink-0">
                    <span
                      className="font-bold text-gray-900 text-sm"
                      dangerouslySetInnerHTML={{
                        __html: item.totals?.line_total
                          ? formatPrice(item.totals.line_total, totals.currency_symbol, totals.currency_minor_unit)
                          : '',
                      }}
                    />
                  </div>
                </div>
              );
            })}

            <button
              onClick={clearCart}
              disabled={updating}
              className="self-start text-sm text-gray-400 hover:text-red-500 transition-colors disabled:opacity-40"
            >
              Clear cart
            </button>
          </div>

          {/* ── Order summary ────────────────────────────────────────── */}
          <aside className="lg:col-span-1">
            <div className="bg-gray-50 border border-gray-100 rounded-xl p-6 flex flex-col gap-4 sticky top-24">
              <h2 className="text-lg font-bold text-gray-900">Order Summary</h2>

              <dl className="flex flex-col gap-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-gray-500">Subtotal</dt>
                  <dd
                    className="font-medium text-gray-900"
                    dangerouslySetInnerHTML={{
                      __html: formatPrice(totals.total_items, totals.currency_symbol, totals.currency_minor_unit),
                    }}
                  />
                </div>
                {parseFloat(totals.total_discount || 0) > 0 && (
                  <div className="flex justify-between text-green-600">
                    <dt>Discount</dt>
                    <dd
                      dangerouslySetInnerHTML={{
                        __html: `−${formatPrice(totals.total_discount, totals.currency_symbol, totals.currency_minor_unit)}`,
                      }}
                    />
                  </div>
                )}
                {parseFloat(totals.total_shipping || 0) > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Shipping</dt>
                    <dd
                      className="font-medium text-gray-900"
                      dangerouslySetInnerHTML={{
                        __html: formatPrice(totals.total_shipping, totals.currency_symbol, totals.currency_minor_unit),
                      }}
                    />
                  </div>
                )}
                {parseFloat(totals.total_tax || 0) > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Tax</dt>
                    <dd
                      className="font-medium text-gray-900"
                      dangerouslySetInnerHTML={{
                        __html: formatPrice(totals.total_tax, totals.currency_symbol, totals.currency_minor_unit),
                      }}
                    />
                  </div>
                )}
                <div className="flex justify-between border-t border-gray-200 pt-3 mt-1">
                  <dt className="font-bold text-gray-900">Total</dt>
                  <dd
                    className="font-black text-gray-900 text-base"
                    dangerouslySetInnerHTML={{
                      __html: formatPrice(totals.total_price, totals.currency_symbol, totals.currency_minor_unit),
                    }}
                  />
                </div>
              </dl>

              <div className="pt-4 border-t border-gray-200">
                <h3 className="text-sm font-semibold text-gray-900 mb-2">Coupon</h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={e => setCouponCode(e.target.value)}
                    placeholder="Cupom"
                    className="flex-1 min-w-0 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    onClick={async () => {
                      setCouponMessage(null);
                      try {
                        await applyCoupon(couponCode.trim());
                        setCouponMessage({ type: 'success', text: 'Cupom aplicado com sucesso.' });
                        setCouponCode('');
                      } catch (err) {
                        setCouponMessage({ type: 'error', text: err?.message || 'Não foi possível aplicar o cupom.' });
                      }
                    }}
                    className="w-10 h-10 flex items-center justify-center bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    aria-label="Apply coupon"
                  >
                    <span className="text-sm font-semibold">✓</span>
                  </button>
                </div>
                {couponMessage && (
                  <p className={`mt-2 text-sm ${couponMessage.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>
                    {couponMessage.text}
                  </p>
                )}

                {(cart?.coupons?.length > 0) && (
                  <div className="mt-3 space-y-2">
                    {cart.coupons.map(coupon => (
                      <div key={coupon.code} className="flex items-center justify-between rounded-lg bg-green-50 p-2 text-sm">
                        <span>{coupon.label || coupon.code} - {coupon.discount}</span>
                        <button
                          onClick={async () => {
                            try {
                              await removeCoupon(coupon.code);
                              setCouponMessage({ type: 'success', text: 'Cupom removido com sucesso.' });
                            } catch (err) {
                              setCouponMessage({ type: 'error', text: err?.message || 'Não foi possível remover o cupom.' });
                            }
                          }}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <a
                href={ctx.wcCheckoutUrl || '/checkout'}
                className="w-full inline-flex items-center justify-center px-6 py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 active:bg-blue-800 transition-colors text-base"
              >
                Proceed to Checkout
              </a>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

/**
 * WC Store API returns prices as integers in minor units (e.g. cents).
 * Convert back to a display string using the symbol and minor_unit exponent.
 */
function formatPrice(value, symbol = '$', minorUnit = 2) {
  if (value == null) return '';
  const amount = (parseInt(value, 10) / Math.pow(10, minorUnit)).toFixed(minorUnit);
  return `${symbol}${amount}`;
}
