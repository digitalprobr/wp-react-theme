<?php
/**
 * woocommerce.php
 *
 * WooCommerce page shell — delegates ALL rendering to React.
 * This single file handles every WC page type:
 *   • Shop page       (pageType: 'wc-shop')
 *   • Product category (pageType: 'wc-product-category')
 *   • Single product  (pageType: 'wc-product')
 *
 * WP_CONTEXT is injected by functions.php with the correct pageType and
 * product data before this file is served, so React renders immediately.
 */
defined('ABSPATH') || exit;
require get_template_directory() . '/_shell.php';
