import React, { useEffect, useRef } from 'react';

/**
 * CheckoutView  —  rendered for pageType: 'wc-checkout'
 *
 * Strategy: WooCommerce renders its own checkout form via
 * do_shortcode('[woocommerce_checkout]') in PHP and injects the HTML into
 * ctx.wcCheckoutHtml. The WC checkout scripts (jQuery, payment gateways, etc.)
 * are already enqueued and present in wp_footer().
 *
 * The one caveat is that WC initialises many checkout behaviours on jQuery's
 * $(document).ready() / DOMContentLoaded — before React has mounted the HTML.
 * We re-trigger the standard WC checkout init events from useEffect so that
 * payment methods, address toggles, etc. all work correctly.
 */
export default function CheckoutView({ ctx }) {
  const wrapperRef = useRef(null);

  useEffect(() => {
    if (!wrapperRef.current) return;

    // Re-initialise WC checkout UI after React has written the HTML to the DOM.
    // We defer with setTimeout so WC's own document-ready handlers finish first.
    // NOTE: 'country_to_state_changing' is intentionally omitted — address-i18n.js
    // requires it to be dispatched from a <select> element context, not document.body.
    const timer = setTimeout(() => {
      const $ = window.jQuery;
      if ($) {
        $(document.body).trigger('init_checkout');
        $(document.body).trigger('updated_checkout');
      }
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  if (!ctx.wcCheckoutHtml) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16 text-center text-gray-400">
        Checkout is not available.
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-10">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Checkout</h1>

      {/*
        WC checkout form output — WC scripts are loaded via wp_footer() and will
        handle form validation, payment method switching, address autocomplete, etc.
        The `woocommerce-checkout` class is required by WC's own JS selectors.
      */}
      <div
        ref={wrapperRef}
        className="woocommerce woocommerce-checkout-wrapper"
        dangerouslySetInnerHTML={{ __html: ctx.wcCheckoutHtml }}
      />
    </div>
  );
}
