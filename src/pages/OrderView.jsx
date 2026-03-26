import React from 'react';

/**
 * OrderView  —  rendered for pageType: 'wc-order'  (order-received / thank-you)
 *
 * ctx.wcOrder is fully serialized by PHP:
 * { id, number, status, date, total, subtotal, shippingTotal, taxTotal,
 *   paymentMethod, billing, shipping, items[], customerNote }
 */
export default function OrderView({ ctx }) {
  const order = ctx.wcOrder;

  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16 text-center text-gray-400">
        Order not found.
      </div>
    );
  }

  const hasShipping = order.shipping?.address1;

  return (
    <div className="max-w-3xl mx-auto px-6 py-10">

      {/* ── Thank-you header ────────────────────────────────────────── */}
      <div className="text-center mb-10">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 text-green-600 text-3xl mb-4">
          ✓
        </div>
        <h1 className="text-3xl font-bold text-gray-900">Thank you for your order!</h1>
        <p className="mt-2 text-gray-500">
          Order <span className="font-semibold text-gray-700">#{order.number}</span> has been placed successfully.
        </p>
      </div>

      {/* ── Summary strip ────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-10">
        {[
          { label: 'Order',   value: `#${order.number}` },
          { label: 'Date',    value: order.date ? new Date(order.date).toLocaleDateString() : '—' },
          { label: 'Payment', value: order.paymentMethod || '—' },
          { label: 'Status',  value: <StatusBadge status={order.status} /> },
        ].map(({ label, value }) => (
          <div key={label} className="bg-gray-50 border border-gray-100 rounded-xl p-4 text-center">
            <p className="text-xs text-gray-400 mb-1">{label}</p>
            <p className="text-sm font-semibold text-gray-900">{value}</p>
          </div>
        ))}
      </div>

      {/* ── Order items ──────────────────────────────────────────────── */}
      <section className="mb-10">
        <h2 className="text-lg font-bold text-gray-900 mb-4">Items Ordered</h2>
        <div className="border border-gray-100 rounded-xl overflow-hidden">
          {order.items.map((item, i) => (
            <div
              key={i}
              className="flex items-center gap-4 p-4 border-b border-gray-100 last:border-b-0"
            >
              {item.imageUrl && (
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="w-12 h-12 object-cover rounded-lg bg-gray-50 shrink-0"
                />
              )}
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900 truncate">{item.name}</p>
                <p className="text-xs text-gray-400">Qty: {item.qty}</p>
              </div>
              <span
                className="text-sm font-semibold text-gray-900 shrink-0"
                dangerouslySetInnerHTML={{ __html: item.total }}
              />
            </div>
          ))}
        </div>
      </section>

      {/* ── Totals ───────────────────────────────────────────────────── */}
      <section className="mb-10 bg-gray-50 border border-gray-100 rounded-xl p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">Order Totals</h2>
        <dl className="flex flex-col gap-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-gray-500">Subtotal</dt>
            <dd
              className="font-medium text-gray-900"
              dangerouslySetInnerHTML={{ __html: order.subtotal }}
            />
          </div>
          {order.shippingTotal && order.shippingTotal !== '<span class="woocommerce-Price-amount amount"><bdi>&#36;0.00</bdi></span>' && (
            <div className="flex justify-between">
              <dt className="text-gray-500">Shipping</dt>
              <dd
                className="font-medium text-gray-900"
                dangerouslySetInnerHTML={{ __html: order.shippingTotal }}
              />
            </div>
          )}
          {order.taxTotal && (
            <div className="flex justify-between">
              <dt className="text-gray-500">Tax</dt>
              <dd
                className="font-medium text-gray-900"
                dangerouslySetInnerHTML={{ __html: order.taxTotal }}
              />
            </div>
          )}
          <div className="flex justify-between border-t border-gray-200 pt-3 mt-1">
            <dt className="font-bold text-gray-900">Total</dt>
            <dd
              className="font-black text-gray-900 text-base"
              dangerouslySetInnerHTML={{ __html: order.total }}
            />
          </div>
        </dl>
      </section>

      {/* ── Addresses ────────────────────────────────────────────────── */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-10">
        <div className="bg-gray-50 border border-gray-100 rounded-xl p-5">
          <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wide mb-3">
            Billing Address
          </h2>
          <address className="not-italic text-sm text-gray-600 leading-6">
            {order.billing.firstName} {order.billing.lastName}<br />
            {order.billing.address1}{order.billing.address2 ? `, ${order.billing.address2}` : ''}<br />
            {order.billing.city}{order.billing.state ? `, ${order.billing.state}` : ''} {order.billing.postcode}<br />
            {order.billing.country}<br />
            <a href={`mailto:${order.billing.email}`} className="text-blue-600 hover:underline">
              {order.billing.email}
            </a>
          </address>
        </div>

        {hasShipping && (
          <div className="bg-gray-50 border border-gray-100 rounded-xl p-5">
            <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wide mb-3">
              Shipping Address
            </h2>
            <address className="not-italic text-sm text-gray-600 leading-6">
              {order.shipping.firstName} {order.shipping.lastName}<br />
              {order.shipping.address1}{order.shipping.address2 ? `, ${order.shipping.address2}` : ''}<br />
              {order.shipping.city}{order.shipping.state ? `, ${order.shipping.state}` : ''} {order.shipping.postcode}<br />
              {order.shipping.country}
            </address>
          </div>
        )}
      </section>

      {order.customerNote && (
        <section className="mb-10 p-5 bg-yellow-50 border border-yellow-100 rounded-xl">
          <h2 className="text-sm font-bold text-gray-700 mb-2">Note</h2>
          <p className="text-sm text-gray-600">{order.customerNote}</p>
        </section>
      )}

      <a
        href={window.WP_CONTEXT?.homeUrl || '/'}
        className="inline-flex items-center px-6 py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors"
      >
        Continue Shopping
      </a>
    </div>
  );
}

function StatusBadge({ status }) {
  const map = {
    pending:    ['bg-yellow-100 text-yellow-700',  'Pending'],
    processing: ['bg-blue-100 text-blue-700',      'Processing'],
    'on-hold':  ['bg-orange-100 text-orange-700',  'On Hold'],
    completed:  ['bg-green-100 text-green-700',    'Completed'],
    cancelled:  ['bg-red-100 text-red-600',        'Cancelled'],
    refunded:   ['bg-gray-100 text-gray-600',      'Refunded'],
    failed:     ['bg-red-100 text-red-600',        'Failed'],
  };
  const [cls, label] = map[status] || ['bg-gray-100 text-gray-600', status];
  return (
    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${cls}`}>
      {label}
    </span>
  );
}
