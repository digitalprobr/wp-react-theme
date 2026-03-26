import React, { useEffect, useRef } from 'react';

/**
 * AccountView  —  rendered for pageType: 'wc-account'
 *
 * Displays WooCommerce My Account (login, dashboard, orders, addresses, etc.)
 * The account page content is rendered by WC via do_shortcode('[woocommerce_my_account]')
 * and injected into ctx.wcAccountHtml with 2-column layout:
 * Left: Navigation menu | Right: Account content
 */
export default function AccountView({ ctx }) {
  const wrapperRef = useRef(null);

  useEffect(() => {
    if (!wrapperRef.current) return;

    // Re-initialize any WC JS that may have attached to the injected HTML
    const $ = window.jQuery;
    if ($) {
      $(wrapperRef.current).find(':password').each(function() {
        $(this).attr('autocomplete', 'current-password');
      });
    }
  }, []);

  if (!ctx.wcAccountHtml) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-16 text-center">
        <p className="text-gray-500 mb-4">Account page is not available.</p>
        <a href={ctx.homeUrl} className="text-blue-600 hover:text-blue-800 underline">
          Return to home
        </a>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <div
        ref={wrapperRef}
        className="woocommerce woocommerce-account-wrapper"
        dangerouslySetInnerHTML={{ __html: ctx.wcAccountHtml }}
      />
    </div>
  );
}
