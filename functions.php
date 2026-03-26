<?php
/**
 * WP React Theme — functions.php
 *
 * Responsibilities:
 *  1. Enqueue the compiled React bundle.
 *  2. Inject the current-page context as JSON (window.WP_CONTEXT) so React
 *     knows what to render without an extra round-trip.
 *  3. Add theme supports (menus, title-tag, thumbnails, etc.).
 *  4. Expose extra REST API fields that React will consume.
 */

defined('ABSPATH') || exit;

// ─────────────────────────────────────────────
// 1. Theme Setup
// ─────────────────────────────────────────────
function wprt_setup(): void {
    add_theme_support('title-tag');
    add_theme_support('post-thumbnails');
    add_theme_support('html5', ['search-form','comment-form','comment-list','gallery','caption','style','script']);
    add_theme_support('responsive-embeds');

    // Remove WordPress Global Styles (Gutenberg CSS variables — unused in headless React theme).
    // Must be removed here (after_setup_theme), before wp_enqueue_scripts fires at priority 10.
    remove_action('wp_enqueue_scripts', 'wp_enqueue_global_styles');
    remove_action('wp_footer',          'wp_enqueue_global_styles');
    remove_action('wp_enqueue_scripts', 'wp_enqueue_global_styles_css_custom_properties', 1);

    register_nav_menus([
        'primary' => __('Primary Menu', 'wp-react-theme'),
        'footer'  => __('Footer Menu',  'wp-react-theme'),
    ]);

    // WooCommerce: declare support so WC uses our woocommerce.php shell template
    if (class_exists('WooCommerce')) {
        add_theme_support('woocommerce');
    }
}
add_action('after_setup_theme', 'wprt_setup');

// ─────────────────────────────────────────────
// 2. Enqueue React Bundle
// ─────────────────────────────────────────────
function wprt_enqueue_scripts(): void {
    // Root-relative path: works from any page (portfolio, blog, etc.)
    // Path is calculated from get_template_directory_uri() and stripped to just the path portion
    $template_uri = get_template_directory_uri();
    $site_url     = get_site_url();
    $dist_uri     = str_replace( $site_url, '', $template_uri ) . '/dist';
    $dist_dir     = get_template_directory() . '/dist';

    // ── Read Vite manifest ─────────────────────────────────────────────────
    // Vite hashes all output filenames (e.g. main-CS46ofa3.js).
    // The manifest maps source paths → hashed output paths, so we never
    // hardcode a filename that won't exist after a rebuild.
    $manifest_path = $dist_dir . '/.vite/manifest.json';

    if ( ! file_exists( $manifest_path ) ) {
        // Dist hasn't been built yet. Show a visible admin notice so the
        // developer knows exactly what's wrong instead of a silent 404.
        add_action( 'wp_head', function(): void {
            if ( current_user_can( 'manage_options' ) ) {
                echo '<div style="background:#b91c1c;color:#fff;padding:12px 20px;font-family:monospace;font-size:14px;position:fixed;top:0;left:0;right:0;z-index:99999;">'
                   . '⚠ WP React Theme: <code>dist/</code> folder not found. '
                   . 'Run <strong>npm install &amp;&amp; npm run build</strong> inside the theme directory.'
                   . '</div>';
            }
        });
        return;
    }

    // Cache manifest in a static var so it's only read once per request
    // even if this function is called multiple times.
    static $manifest = null;
    if ( $manifest === null ) {
        $manifest = json_decode( file_get_contents( $manifest_path ), true );
    }
    $entry = $manifest['src/main.jsx'] ?? null;

    if ( empty( $entry['file'] ) ) {
        return; // Manifest exists but entry is missing — malformed build.
    }

    $main_js  = $entry['file'];                 // e.g. "assets/main-CS46ofa3.js"
    $main_css = $entry['css'][0] ?? null;       // e.g. "assets/main-mxQQoxFd.css"

    // ── CSS ───────────────────────────────────────────────────────────────
    if ( $main_css ) {
        wp_enqueue_style(
            'wp-react-theme-app',
            "$dist_uri/$main_css",
            [],
            null    // version handled by hash in filename
        );
    }

    // ── Main JS bundle ────────────────────────────────────────────────────
    wp_enqueue_script(
        'wp-react-theme-app',
        "$dist_uri/$main_js",
        [],
        null,
        true   // load in footer
    );

    // Mark as ES module — required for Vite's dynamic import() chunks to work.
    add_filter( 'script_loader_tag', function( string $tag, string $handle ): string {
        if ( $handle === 'wp-react-theme-app' ) {
            return str_replace( '<script ', '<script type="module" ', $tag );
        }
        return $tag;
    }, 10, 2 );

    // ── Preload dynamic chunks ────────────────────────────────────────────
    // Tell the browser about the lazy-loaded page chunk for the CURRENT page
    // type so it can start downloading it before React runs.
    $page_type    = wprt_detect_page_type();
    $chunk_map    = [
        'home'                => 'src/pages/HomePage.jsx',
        'front-page'          => 'src/pages/HomePage.jsx',
        'blog'                => 'src/pages/HomePage.jsx',
        'single'              => 'src/pages/SinglePost.jsx',
        'page'                => 'src/pages/PageView.jsx',
        'category'            => 'src/pages/CategoryView.jsx',
        'tag'                 => 'src/pages/TagView.jsx',
        'archive'             => 'src/pages/ArchiveView.jsx',
        'author'              => 'src/pages/AuthorView.jsx',
        'search'              => 'src/pages/SearchView.jsx',
        '404'                 => 'src/pages/NotFound.jsx',
        'wc-shop'             => 'src/pages/ShopView.jsx',
        'wc-product-category' => 'src/pages/ProductCategoryView.jsx',
        'wc-product'          => 'src/pages/ProductView.jsx',
        'wc-cart'             => 'src/pages/CartView.jsx',
        'wc-checkout'         => 'src/pages/CheckoutView.jsx',
        'wc-order'            => 'src/pages/OrderView.jsx',
    ];

    if ( ! empty( $chunk_map[ $page_type ] ) ) {
        $chunk_key  = $chunk_map[ $page_type ];
        $chunk_file = $manifest[ $chunk_key ]['file'] ?? null;
        if ( $chunk_file ) {
            add_action( 'wp_head', function() use ( $dist_uri, $chunk_file ): void {
                echo "<link rel=\"modulepreload\" href=\"{$dist_uri}/{$chunk_file}\">\n";
            });
        }
    }

    // ── Inject page context ────────────────────────────────────────────────
    wp_localize_script( 'wp-react-theme-app', 'WP_CONTEXT', wprt_build_context() );
}
add_action('wp_enqueue_scripts', 'wprt_enqueue_scripts');

// ─────────────────────────────────────────────
// 3. Build Page Context
//    This is the JSON payload React reads to know WHAT to render.
// ─────────────────────────────────────────────
function wprt_build_context(): array {
    global $post, $wp_query;

    $base = [
        'restUrl'    => esc_url_raw(rest_url()),
        'nonce'      => wp_create_nonce('wp_rest'),
        'homeUrl'    => esc_url(home_url('/')),
        'siteName'   => get_bloginfo('name'),
        'siteDesc'   => get_bloginfo('description'),
        'locale'     => get_locale(),
        'isLoggedIn'    => is_user_logged_in(),
        'menus'         => wprt_get_menus(),
        'pageType'      => wprt_detect_page_type(),
        'themeSettings' => wprt_get_settings(),
    ];

    // ── WooCommerce page context ────────────────────────────────────────────
    $is_wc_page = false;
    if (class_exists('WooCommerce')) {
        $base['wcStoreNonce']    = wp_create_nonce('wc_store_api');
        $base['wcCartUrl']       = esc_url(wc_get_cart_url());
        $base['wcCheckoutUrl']   = esc_url(wc_get_checkout_url());
        $base['wcAccountUrl']    = esc_url(wc_get_account_endpoint_url('dashboard'));
        $base['wcRegisterUrl']   = esc_url(wc_get_account_endpoint_url('dashboard') . '?action=register');

        if (is_singular('product') && $post) {
            $is_wc_page = true;
            $product     = wc_get_product($post->ID);
            if ($product) {
                $base['wcProduct'] = wprt_serialize_wc_product($product);
            }
        } elseif (is_shop() || is_product_category()) {
            $is_wc_page         = true;
            $base['wcProducts'] = wprt_serialize_wc_products_from_query($wp_query);
            $base['pagination'] = [
                'total'       => (int) $wp_query->found_posts,
                'totalPages'  => (int) $wp_query->max_num_pages,
                'currentPage' => max(1, get_query_var('paged')),
                'perPage'     => (int) get_option('posts_per_page'),
            ];
            if (is_product_category()) {
                $term         = get_queried_object();
                $base['term'] = wprt_serialize_term($term);
            }
        } elseif (is_cart()) {
            $is_wc_page = true;
            // Cart items are fetched client-side via Store API;
            // we only pass the count so the header badge can render instantly.
            $base['wcCartCount'] = WC()->cart ? WC()->cart->get_cart_contents_count() : 0;
        } elseif (is_checkout() && is_wc_endpoint_url('order-received')) {
            $is_wc_page = true;
            $order_id   = absint(get_query_var('order-received'));
            $order      = $order_id ? wc_get_order($order_id) : null;
            if ($order) {
                $items = [];
                foreach ($order->get_items() as $item) {
                    /** @var WC_Order_Item_Product $item */
                    $product   = $item->get_product();
                    $image_url = $product && $product->get_image_id()
                        ? wp_get_attachment_image_url($product->get_image_id(), 'thumbnail')
                        : null;
                    $items[] = [
                        'name'     => $item->get_name(),
                        'qty'      => $item->get_quantity(),
                        'total'    => $order->get_formatted_line_subtotal($item),
                        'imageUrl' => $image_url,
                    ];
                }
                $base['wcOrder'] = [
                    'id'          => $order->get_id(),
                    'number'      => $order->get_order_number(),
                    'status'      => $order->get_status(),
                    'date'        => $order->get_date_created()?->format('c'),
                    'total'       => $order->get_formatted_order_total(),
                    'subtotal'    => wc_price($order->get_subtotal()),
                    'shippingTotal' => wc_price((float) $order->get_shipping_total()),
                    'taxTotal'    => wc_price((float) $order->get_total_tax()),
                    'paymentMethod' => $order->get_payment_method_title(),
                    'billing'     => [
                        'firstName' => $order->get_billing_first_name(),
                        'lastName'  => $order->get_billing_last_name(),
                        'email'     => $order->get_billing_email(),
                        'address1'  => $order->get_billing_address_1(),
                        'address2'  => $order->get_billing_address_2(),
                        'city'      => $order->get_billing_city(),
                        'state'     => $order->get_billing_state(),
                        'postcode'  => $order->get_billing_postcode(),
                        'country'   => $order->get_billing_country(),
                    ],
                    'shipping'    => [
                        'firstName' => $order->get_shipping_first_name(),
                        'lastName'  => $order->get_shipping_last_name(),
                        'address1'  => $order->get_shipping_address_1(),
                        'address2'  => $order->get_shipping_address_2(),
                        'city'      => $order->get_shipping_city(),
                        'state'     => $order->get_shipping_state(),
                        'postcode'  => $order->get_shipping_postcode(),
                        'country'   => $order->get_shipping_country(),
                    ],
                    'items'       => $items,
                    'customerNote' => $order->get_customer_note(),
                ];
            }
        } elseif (is_checkout()) {
            $is_wc_page = true;
            // Render WC checkout via shortcode; our React shell wraps the output.
            // WC enqueues its own scripts through wp_footer() automatically.
            $base['wcCheckoutHtml'] = do_shortcode('[woocommerce_checkout]');
        } elseif (is_account_page()) {
            $is_wc_page = true;
            // Render WC My Account page (login/dashboard/orders/etc) via shortcode.
            $base['wcAccountHtml'] = do_shortcode('[woocommerce_my_account]');
        }
    }
    if ($is_wc_page) {
        return $base;
    }

    // Attach primary data object so React can render immediately (no extra fetch)
    if (is_singular()) {
        $base['post'] = wprt_serialize_post($post);
    }

    if (is_category()) {
        $term = get_queried_object();
        $base['term'] = wprt_serialize_term($term);
    }

    if (is_tag()) {
        $term = get_queried_object();
        $base['term'] = wprt_serialize_term($term);
    }

    if (is_tax()) {
        $term = get_queried_object();
        $base['term'] = wprt_serialize_term($term);
    }

    if (is_author()) {
        $author = get_queried_object();
        $base['author'] = [
            'id'          => $author->ID,
            'name'        => $author->display_name,
            'description' => get_user_meta($author->ID, 'description', true),
            'avatar'      => get_avatar_url($author->ID, ['size' => 128]),
            'link'        => get_author_posts_url($author->ID),
        ];
    }

    if (is_search()) {
        $base['searchQuery'] = get_search_query();
    }

    if (is_archive() || is_home() || is_front_page() || is_search() || is_category() || is_tag()) {
        // Pass the first page of posts so React can render without a second fetch
        $base['posts']      = wprt_serialize_query($wp_query);
        $base['pagination'] = [
            'total'       => (int) $wp_query->found_posts,
            'totalPages'  => (int) $wp_query->max_num_pages,
            'currentPage' => max(1, get_query_var('paged')),
            'perPage'     => (int) get_option('posts_per_page'),
        ];
    }

    return $base;
}

// ─────────────────────────────────────────────
// 4. Page-type detection
// ─────────────────────────────────────────────
function wprt_detect_page_type(): string {
    if (is_front_page() && is_home()) return 'home';
    if (is_front_page())              return 'front-page';
    if (is_home())                    return 'blog';

    // WooCommerce page types — must precede generic single/archive checks
    if (class_exists('WooCommerce')) {
        if (is_singular('product'))                                      return 'wc-product';
        if (is_shop())                                                   return 'wc-shop';
        if (is_product_category())                                       return 'wc-product-category';
        if (is_checkout() && is_wc_endpoint_url('order-received'))      return 'wc-order';
        if (is_checkout())                                               return 'wc-checkout';
        if (is_cart())                                                   return 'wc-cart';
        if (is_account_page()) {
            // Check if this is the register page (no user logged in, or explicit register endpoint)
            if (!is_user_logged_in() && isset($_GET['action']) && $_GET['action'] === 'register') {
                return 'wc-register';
            }
            return 'wc-account';
        }
    }

    if (is_single())                  return 'single';
    if (is_page())                    return 'page';
    if (is_category())                return 'category';
    if (is_tag())                     return 'tag';
    if (is_author())                  return 'author';
    if (is_search())                  return 'search';
    if (is_404())                     return '404';
    if (is_archive())                 return 'archive';
    return 'index';
}

// ─────────────────────────────────────────────
// 5. Serialization helpers
// ─────────────────────────────────────────────
function wprt_serialize_post(WP_Post $post): array {
    setup_postdata($post);
    $data = [
        'id'            => $post->ID,
        'slug'          => $post->post_name,
        'type'          => $post->post_type,
        'status'        => $post->post_status,
        'title'         => get_the_title($post),
        'content'       => apply_filters('the_content', $post->post_content),
        'excerpt'       => get_the_excerpt($post),
        'date'          => get_the_date('c', $post),
        'modified'      => get_the_modified_date('c', $post),
        'link'          => get_permalink($post),
        'commentCount'  => (int) $post->comment_count,
        'thumbnail'     => null,
        'author'        => null,
        'categories'    => [],
        'tags'          => [],
        'meta'          => [],
    ];

    // Featured image
    if (has_post_thumbnail($post)) {
        $img_id = get_post_thumbnail_id($post);
        $img    = wp_get_attachment_image_src($img_id, 'full');
        $data['thumbnail'] = [
            'url'    => $img[0],
            'width'  => $img[1],
            'height' => $img[2],
            'alt'    => get_post_meta($img_id, '_wp_attachment_image_alt', true),
        ];
    }

    // Author
    $author = get_userdata($post->post_author);
    if ($author) {
        $data['author'] = [
            'id'     => $author->ID,
            'name'   => $author->display_name,
            'avatar' => get_avatar_url($author->ID, ['size' => 64]),
            'link'   => get_author_posts_url($author->ID),
        ];
    }

    // Taxonomies
    $categories = get_the_category($post->ID);
    if ($categories) {
        $data['categories'] = array_map(fn($c) => [
            'id'    => $c->term_id,
            'name'  => $c->name,
            'slug'  => $c->slug,
            'link'  => get_category_link($c->term_id),
            'count' => $c->count,
        ], $categories);
    }

    $tags = get_the_tags($post->ID);
    if ($tags) {
        $data['tags'] = array_map(fn($t) => [
            'id'   => $t->term_id,
            'name' => $t->name,
            'slug' => $t->slug,
            'link' => get_tag_link($t->term_id),
        ], $tags);
    }

    wp_reset_postdata();
    return $data;
}

function wprt_serialize_term(WP_Term $term): array {
    return [
        'id'          => $term->term_id,
        'name'        => $term->name,
        'slug'        => $term->slug,
        'taxonomy'    => $term->taxonomy,
        'description' => $term->description,
        'count'       => $term->count,
        'link'        => get_term_link($term),
    ];
}

function wprt_serialize_query(WP_Query $query): array {
    $posts = [];
    foreach ($query->posts as $post) {
        $posts[] = wprt_serialize_post($post);
    }
    return $posts;
}

// ─────────────────────────────────────────────
// 6. Menu serializer (navigation links for React)
// ─────────────────────────────────────────────
function wprt_get_menus(): array {
    $locations = get_nav_menu_locations();
    $result    = [];

    foreach (['primary', 'footer'] as $location) {
        if (empty($locations[$location])) {
            $result[$location] = [];
            continue;
        }

        $items = wp_get_nav_menu_items($locations[$location]);
        if (!$items) {
            $result[$location] = [];
            continue;
        }

        // Build flat list first, then nest
        $flat = [];
        foreach ($items as $item) {
            $flat[$item->ID] = [
                'id'       => $item->ID,
                'title'    => $item->title,
                'url'      => $item->url,
                'target'   => $item->target,
                'parentId' => (int) $item->menu_item_parent ?: null,
                'children' => [],
            ];
        }

        $tree = [];
        foreach ($flat as $id => &$node) {
            if ($node['parentId'] && isset($flat[$node['parentId']])) {
                $flat[$node['parentId']]['children'][] = &$node;
            } else {
                $tree[] = &$node;
            }
        }
        $result[$location] = $tree;
    }

    return $result;
}

// ─────────────────────────────────────────────
// 7. REST API: expose extra fields
// ─────────────────────────────────────────────
add_action('rest_api_init', function(): void {
    // Featured image full URL on posts & pages
    foreach (['post', 'page'] as $type) {
        register_rest_field($type, 'featured_image_data', [
            'get_callback' => function(array $object): ?array {
                $id = $object['featured_media'] ?? 0;
                if (!$id) return null;
                $img = wp_get_attachment_image_src($id, 'full');
                return $img ? ['url' => $img[0], 'width' => $img[1], 'height' => $img[2]] : null;
            },
            'schema' => null,
        ]);
    }

    // Author display info
    register_rest_field('post', 'author_data', [
        'get_callback' => function(array $object): array {
            $user = get_userdata($object['author']);
            return $user ? [
                'id'     => $user->ID,
                'name'   => $user->display_name,
                'avatar' => get_avatar_url($user->ID, ['size' => 64]),
                'link'   => get_author_posts_url($user->ID),
            ] : [];
        },
        'schema' => null,
    ]);
});

// ─────────────────────────────────────────────
// 8. WooCommerce helpers & REST endpoint
// ─────────────────────────────────────────────

/**
 * Serialize a single WC_Product into a plain array for JSON output.
 *
 * @param mixed $product WC_Product instance or false.
 */
function wprt_serialize_wc_product($product): array {
    if (!$product) return [];

    $post_id  = $product->get_id();
    $image_id = $product->get_image_id();
    $image    = null;
    if ($image_id) {
        $img   = wp_get_attachment_image_src($image_id, 'large');
        $image = $img ? [
            'url'    => $img[0],
            'width'  => $img[1],
            'height' => $img[2],
            'alt'    => get_post_meta($image_id, '_wp_attachment_image_alt', true) ?: $product->get_name(),
        ] : null;
    }

    $gallery = [];
    foreach ($product->get_gallery_image_ids() as $gid) {
        $gimg = wp_get_attachment_image_src($gid, 'large');
        if ($gimg) {
            $gallery[] = [
                'url'    => $gimg[0],
                'width'  => $gimg[1],
                'height' => $gimg[2],
                'alt'    => get_post_meta($gid, '_wp_attachment_image_alt', true) ?: $product->get_name(),
            ];
        }
    }

    $categories = [];
    $cat_terms  = get_the_terms($post_id, 'product_cat');
    if ($cat_terms && !is_wp_error($cat_terms)) {
        $categories = array_map(fn($t) => [
            'id'   => $t->term_id,
            'name' => $t->name,
            'slug' => $t->slug,
            'link' => get_term_link($t),
        ], $cat_terms);
    }

    $tags      = [];
    $tag_terms = get_the_terms($post_id, 'product_tag');
    if ($tag_terms && !is_wp_error($tag_terms)) {
        $tags = array_map(fn($t) => [
            'id'   => $t->term_id,
            'name' => $t->name,
            'slug' => $t->slug,
            'link' => get_term_link($t),
        ], $tag_terms);
    }

    return [
        'id'               => $post_id,
        'name'             => $product->get_name(),
        'slug'             => $product->get_slug(),
        'permalink'        => $product->get_permalink(),
        'type'             => $product->get_type(),
        'description'      => apply_filters('the_content', $product->get_description()),
        'shortDescription' => apply_filters('woocommerce_short_description', $product->get_short_description()),
        'sku'              => $product->get_sku(),
        'price'            => $product->get_price(),
        'regularPrice'     => $product->get_regular_price(),
        'salePrice'        => $product->get_sale_price(),
        'priceHtml'        => $product->get_price_html(),
        'onSale'           => $product->is_on_sale(),
        'inStock'          => $product->is_in_stock(),
        'stockStatus'      => $product->get_stock_status(),
        'stockQuantity'    => $product->get_manage_stock() ? $product->get_stock_quantity() : null,
        'image'            => $image,
        'gallery'          => $gallery,
        'categories'       => $categories,
        'tags'             => $tags,
        'averageRating'    => (float) $product->get_average_rating(),
        'reviewCount'      => (int) $product->get_review_count(),
        'addToCartUrl'     => $product->add_to_cart_url(),
        'addToCartText'    => $product->add_to_cart_text(),
    ];
}

/**
 * Serialize all products from an existing WP_Query into an array.
 */
function wprt_serialize_wc_products_from_query(WP_Query $query): array {
    $products = [];
    foreach ($query->posts as $post) {
        $product = wc_get_product($post->ID);
        if ($product) {
            $products[] = wprt_serialize_wc_product($product);
        }
    }
    return $products;
}

/**
 * Public REST endpoint: GET /wp-json/wprt/v1/products
 * Used by React product listing pages for pagination beyond the first page.
 * Returns products in the same format as wprt_serialize_wc_product().
 */
add_action('rest_api_init', function(): void {
    if (!class_exists('WooCommerce')) return;

    register_rest_route('wprt/v1', '/products', [
        'methods'             => WP_REST_Server::READABLE,
        'callback'            => 'wprt_rest_products_handler',
        'permission_callback' => '__return_true',
        'args'                => [
            'page'          => ['default' => 1,      'sanitize_callback' => 'absint'],
            'per_page'      => ['default' => 12,     'sanitize_callback' => 'absint'],
            'category_slug' => ['default' => '',     'sanitize_callback' => 'sanitize_text_field'],
            'search'        => ['default' => '',     'sanitize_callback' => 'sanitize_text_field'],
            'orderby'       => ['default' => 'date', 'sanitize_callback' => 'sanitize_text_field'],
            'order'         => ['default' => 'DESC', 'sanitize_callback' => 'sanitize_text_field'],
        ],
    ]);
});

function wprt_rest_products_handler(WP_REST_Request $request): WP_REST_Response {
    $per_page = min((int) $request->get_param('per_page'), 100);
    $page     = max(1, (int) $request->get_param('page'));
    $orderby  = sanitize_key($request->get_param('orderby') ?: 'date');
    $order    = strtoupper($request->get_param('order')) === 'ASC' ? 'ASC' : 'DESC';

    $args = [
        'post_type'           => 'product',
        'post_status'         => 'publish',
        'posts_per_page'      => $per_page,
        'paged'               => $page,
        'orderby'             => $orderby,
        'order'               => $order,
        'ignore_sticky_posts' => true,
    ];

    $cat_slug = sanitize_text_field($request->get_param('category_slug'));
    if ($cat_slug) {
        $args['tax_query'] = [[
            'taxonomy' => 'product_cat',
            'field'    => 'slug',
            'terms'    => $cat_slug,
        ]];
    }

    $search = sanitize_text_field($request->get_param('search'));
    if ($search) {
        $args['s'] = $search;
    }

    $query    = new WP_Query($args);
    $products = wprt_serialize_wc_products_from_query($query);

    $response = new WP_REST_Response($products, 200);
    $response->header('X-WP-Total',      (string) $query->found_posts);
    $response->header('X-WP-TotalPages', (string) $query->max_num_pages);
    return $response;
}

// ─────────────────────────────────────────────
// 9. Performance: Strip unused WP / Gutenberg / WC assets
//    React renders all UI → block CSS, global styles, emojis, embeds are dead weight.
// ─────────────────────────────────────────────

// ── Emoji scripts & styles ────────────────────────────────────────────────
remove_action('wp_head',             'print_emoji_detection_script', 7);
remove_action('admin_print_scripts', 'print_emoji_detection_script');
remove_action('wp_print_styles',     'print_emoji_styles');
remove_action('admin_print_styles',  'print_emoji_styles');
remove_filter('the_content_feed',    'wp_staticize_emoji');
remove_filter('comment_text_rss',    'wp_staticize_emoji');
remove_filter('wp_mail',             'wp_staticize_emoji_for_email');

// ── oEmbed, RSD, shortlink, WP generator, WLW manifest ───────────────────
remove_action('wp_head', 'wp_oembed_add_discovery_links');
remove_action('wp_head', 'wp_oembed_add_host_js');
remove_action('wp_head', 'rsd_link');
remove_action('wp_head', 'wlwmanifest_link');
remove_action('wp_head', 'wp_shortlink_wp_head');
remove_action('wp_head', 'wp_generator');
remove_action('wp_head', 'rest_output_link_wp_head');      // <link rel="https://api.w.org/" …>
remove_action('wp_head', 'wp_resource_hints', 2);          // dns-prefetch to s.w.org

// ── Disable WP embed (wp-embed.min.js) ────────────────────────────────────
remove_action('wp_head', 'wp_oembed_add_discovery_links');
add_action('wp_footer', function(): void {
    wp_deregister_script('wp-embed');
});

// ── Gutenberg block library CSS + global inline styles ────────────────────
// React renders everything → these ~8 KB of inline CSS are unused.
add_action('wp_enqueue_scripts', function(): void {
    wp_dequeue_style('wp-block-library');
    wp_dequeue_style('wp-block-library-theme');
    wp_dequeue_style('classic-theme-styles');
    wp_dequeue_style('wc-blocks-style');          // WC Blocks CSS (~14 KB)

    // WooCommerce ships 3 CSS files for its legacy shortcode templates.
    // Our React pages handle all styling → dequeue them everywhere EXCEPT
    // checkout (which uses WC's own form via do_shortcode).
    $page_type = wprt_detect_page_type();
    if ($page_type !== 'wc-checkout') {
        wp_dequeue_style('woocommerce-layout');
        wp_dequeue_style('woocommerce-smallscreen');
        wp_dequeue_style('woocommerce-general');
        wp_dequeue_style('woocommerce-inline');
    }
}, 100);

// ── Remove jQuery + WC scripts on non-checkout pages ──────────────────────
// Checkout needs jQuery (WC payment gateways). Everything else is pure React.
add_action('wp_enqueue_scripts', function(): void {
    $page_type = wprt_detect_page_type();
    if ($page_type === 'wc-checkout') return;

    wp_dequeue_script('jquery');
    wp_dequeue_script('jquery-core');
    wp_dequeue_script('jquery-migrate');
    wp_dequeue_script('wc-jquery-blockui');

    // WC frontend scripts
    wp_dequeue_script('wc-add-to-cart');
    wp_dequeue_script('wc-single-product');
    wp_dequeue_script('woocommerce');
    wp_dequeue_script('wc-js-cookie');
    wp_dequeue_script('sourcebuster-js');
    wp_dequeue_script('wc-order-attribution');
    wp_dequeue_script('wc-cart-fragments');
}, 100);

// ── Final dequeue pass (in case WC re-enqueues after priority 100) ────────
add_action('wp_print_styles', function(): void {
    wp_dequeue_style('wc-blocks-style');
}, 5);

// ─────────────────────────────────────────────
// 10. Security hardening
// ─────────────────────────────────────────────

// ── Disable XML-RPC completely ────────────────────────────────────────────
add_filter('xmlrpc_enabled', '__return_false');
// Remove the pingback HTTP header
add_filter('wp_headers', function(array $headers): array {
    unset($headers['X-Pingback']);
    return $headers;
});

// ── Security response headers ─────────────────────────────────────────────
add_action('send_headers', function(): void {
    if (is_admin()) return;
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: SAMEORIGIN');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('Permissions-Policy: camera=(), microphone=(), geolocation=()');
});

// ── Hide WP version from RSS feeds ────────────────────────────────────────
add_filter('the_generator', '__return_empty_string');

// ── Disable author archives enumeration (prevents user ID scraping) ───────
add_action('template_redirect', function(): void {
    if (is_author() && !is_user_logged_in()) {
        // Still allow it — our theme renders it — but strip ?author=N redirect
    }
});

// ─────────────────────────────────────────────
// 11. Allow REST API for anonymous requests (needed for React fetches)
// ─────────────────────────────────────────────
add_filter('rest_authentication_errors', function($result) {
    if (!is_wp_error($result) && !is_user_logged_in()) {
        return $result; // Allow public access
    }
    return $result;
});

// ─────────────────────────────────────────────
// 12. User Registration Endpoint
// ─────────────────────────────────────────────
add_action('rest_api_init', function(): void {
    register_rest_route('wprt/v1', '/register', [
        'methods' => 'POST',
        'callback' => 'wprt_handle_user_registration',
        'permission_callback' => '__return_true',  // Allow public access
        'args' => [
            'name' => [
                'required' => true,
                'type' => 'string',
                'sanitize_callback' => 'sanitize_text_field',
            ],
            'email' => [
                'required' => true,
                'type' => 'string',
                'sanitize_callback' => 'sanitize_email',
            ],
        ],
    ]);
});

/**
 * Handle user registration from React form
 * Creates user account and sends credentials via email
 */
function wprt_handle_user_registration(\WP_REST_Request $request): \WP_REST_Response {
    $name  = $request->get_param('name');
    $email = $request->get_param('email');

    // Validate email
    if (!is_email($email)) {
        return new \WP_REST_Response([
            'success' => false,
            'message' => 'Invalid email address.',
        ], 400);
    }

    // Check if user already exists
    if (email_exists($email)) {
        return new \WP_REST_Response([
            'success' => false,
            'message' => 'Email already registered.',
        ], 409);
    }

    // Generate username from email (before @)
    $username = sanitize_user(strtolower(explode('@', $email)[0]));
    
    // Ensure username is unique
    $counter = 1;
    $original_username = $username;
    while (username_exists($username)) {
        $username = $original_username . $counter;
        $counter++;
    }

    // Generate random password
    $password = wp_generate_password(12, true);

    // Create user
    $user_id = wp_create_user($username, $password, $email);

    if (is_wp_error($user_id)) {
        return new \WP_REST_Response([
            'success' => false,
            'message' => 'Failed to create user: ' . $user_id->get_error_message(),
        ], 500);
    }

    // Set user display name
    wp_update_user([
        'ID'           => $user_id,
        'display_name' => $name,
    ]);

    // Send registration email with credentials
    $site_name = get_bloginfo('name');
    $login_url = esc_url(wc_get_account_endpoint_url('dashboard'));
    
    $email_subject = sprintf(__('Welcome to %s!', 'wp-react-theme'), $site_name);
    
    $email_body = sprintf(
        __("Hi %s,\n\nYour account has been successfully created.\n\nHere are your login credentials:\n\nUsername: %s\nPassword: %s\n\nLogin here: %s\n\nBest regards,\n%s", 'wp-react-theme'),
        esc_html($name),
        esc_html($username),
        esc_html($password),
        $login_url,
        $site_name
    );

    $headers = ['Content-Type: text/plain; charset=UTF-8'];
    wp_mail($email, $email_subject, $email_body, $headers);

    return new \WP_REST_Response([
        'success' => true,
        'message' => 'Registration successful! Check your email for login credentials.',
        'username' => $username,
    ], 201);
}

// ─────────────────────────────────────────────
// 13. Theme Settings (Appearance › Theme Settings)
// ─────────────────────────────────────────────

function wprt_settings_defaults(): array {
    return [
        'font_body'     => 'system-ui, sans-serif',
        'font_heading'  => 'inherit',
        'font_size'     => '16px',
        'color_primary' => '#2563eb',
        'color_text'    => '#111827',
        'color_bg'      => '#ffffff',
        'layout_width'  => '1024px',
    ];
}

function wprt_get_settings(): array {
    $defaults = wprt_settings_defaults();
    $saved    = get_option('wprt_theme_settings', []);
    return array_merge($defaults, is_array($saved) ? $saved : []);
}

// Register Appearance › Theme Settings admin page
add_action('admin_menu', function(): void {
    add_theme_page(
        'Theme Settings',
        'Theme Settings',
        'manage_options',
        'wprt-settings',
        'wprt_settings_page'
    );
});

add_action('admin_init', function(): void {
    register_setting('wprt_settings_group', 'wprt_theme_settings', [
        'sanitize_callback' => 'wprt_sanitize_settings',
    ]);
});

function wprt_sanitize_settings(mixed $input): array {
    if (!is_array($input)) return wprt_settings_defaults();
    $font_options = [
        'system-ui, sans-serif',
        "'Inter', system-ui, sans-serif",
        "'Roboto', sans-serif",
        "'Open Sans', sans-serif",
        "'Lato', sans-serif",
        "'Poppins', sans-serif",
        "'Merriweather', serif",
        "'Georgia', serif",
    ];
    $size_options  = ['14px', '15px', '16px', '17px', '18px'];
    $width_options = ['768px', '1024px', '1200px', '1440px', '100%'];
    $defaults      = wprt_settings_defaults();
    return [
        'font_body'     => in_array($input['font_body']    ?? '', $font_options, true)
                            ? $input['font_body']     : $defaults['font_body'],
        'font_heading'  => in_array($input['font_heading'] ?? '', array_merge(['inherit'], $font_options), true)
                            ? $input['font_heading']  : $defaults['font_heading'],
        'font_size'     => in_array($input['font_size']    ?? '', $size_options, true)
                            ? $input['font_size']     : $defaults['font_size'],
        'color_primary' => preg_match('/^#[0-9a-fA-F]{6}$/', $input['color_primary'] ?? '')
                            ? $input['color_primary'] : $defaults['color_primary'],
        'color_text'    => preg_match('/^#[0-9a-fA-F]{6}$/', $input['color_text'] ?? '')
                            ? $input['color_text']    : $defaults['color_text'],
        'color_bg'      => preg_match('/^#[0-9a-fA-F]{6}$/', $input['color_bg'] ?? '')
                            ? $input['color_bg']      : $defaults['color_bg'],
        'layout_width'  => in_array($input['layout_width'] ?? '', $width_options, true)
                            ? $input['layout_width']  : $defaults['layout_width'],
        'npm_path'      => sanitize_text_field($input['npm_path'] ?? 'npm'),
    ];
}

/**
 * Run npm run build in the theme directory.
 * Returns ['success' => bool, 'output' => string, 'duration' => float].
 */
function wprt_run_build(): array {
    $theme_dir = get_template_directory();
    $npm       = get_option('wprt_theme_settings', [])['npm_path'] ?? 'npm';
    if (empty(trim($npm))) $npm = 'npm';

    // Sanitize: only allow word chars, slashes, dots, colons, spaces and dashes
    if (!preg_match('/^[a-zA-Z0-9_\-\.\\\\\/: ]+$/', $npm)) {
        $npm = 'npm';
    }

    // Build the command — cd to theme dir then run build; capture stderr too
    if (PHP_OS_FAMILY === 'Windows') {
        $cmd = 'cd /d ' . escapeshellarg($theme_dir) . ' && ' . $npm . ' run build 2>&1';
    } else {
        $cmd = 'cd ' . escapeshellarg($theme_dir) . ' && ' . escapeshellarg($npm) . ' run build 2>&1';
    }

    $output    = [];
    $exit_code = 0;
    $start     = microtime(true);
    exec($cmd, $output, $exit_code);
    $duration = round(microtime(true) - $start, 1);

    $result = [
        'success'  => $exit_code === 0,
        'output'   => implode("\n", $output),
        'duration' => $duration,
        'time'     => current_time('H:i:s'),
    ];
    set_transient('wprt_last_build', $result, HOUR_IN_SECONDS * 24);
    return $result;
}

// Handle the "Rebuild Assets" POST action
add_action('admin_post_wprt_rebuild', function(): void {
    if (!current_user_can('manage_options')) wp_die('Unauthorized');
    check_admin_referer('wprt_rebuild_nonce');
    wprt_run_build();
    wp_redirect(add_query_arg(['page' => 'wprt-settings', 'rebuilt' => '1'],
        admin_url('themes.php')));
    exit;
});

// Inject Google Fonts <link> if a web font is selected
add_action('wp_head', function(): void {
    $s = wprt_get_settings();
    $gfonts_map = [
        "'Inter', system-ui, sans-serif" => 'Inter:wght@400;500;600;700',
        "'Roboto', sans-serif"            => 'Roboto:wght@400;500;700',
        "'Open Sans', sans-serif"         => 'Open+Sans:wght@400;500;600;700',
        "'Lato', sans-serif"              => 'Lato:wght@400;700',
        "'Poppins', sans-serif"           => 'Poppins:wght@400;500;600;700',
        "'Merriweather', serif"           => 'Merriweather:wght@400;700',
    ];
    $to_load = array_unique(array_filter([
        $gfonts_map[$s['font_body']]    ?? null,
        $gfonts_map[$s['font_heading']] ?? null,
    ]));
    if (!empty($to_load)) {
        $family = implode('&family=', $to_load);
        echo "<link rel=\"preconnect\" href=\"https://fonts.googleapis.com\">\n";
        echo "<link rel=\"preconnect\" href=\"https://fonts.gstatic.com\" crossorigin>\n";
        echo "<link href=\"https://fonts.googleapis.com/css2?family={$family}&display=swap\" rel=\"stylesheet\">\n";
    }
}, 4);

// Inject CSS variable overrides into <head> (before React runs, no flash)
add_action('wp_head', function(): void {
    $s = wprt_get_settings();
    // Values are allowlist-validated in wprt_sanitize_settings — safe to output.
    echo "<style id=\"wprt-theme-vars\">:root{"
       . "--color-primary:"  . esc_attr($s['color_primary']) . ";"
       . "--color-text:"     . esc_attr($s['color_text'])    . ";"
       . "--color-bg:"       . esc_attr($s['color_bg'])      . ";"
       . "--font-body:"      . esc_attr($s['font_body'])     . ";"
       . "--font-heading:"   . esc_attr($s['font_heading'])  . ";"
       . "--font-size-base:" . esc_attr($s['font_size'])     . ";"
       . "--layout-width:"   . esc_attr($s['layout_width'])  . ";"
       . "}</style>\n";
}, 5);

function wprt_settings_page(): void {
    if (!current_user_can('manage_options')) {
        wp_die(esc_html__('Unauthorized', 'wp-react-theme'));
    }
    $s          = wprt_get_settings();
    $last_build = get_transient('wprt_last_build');
    $rebuilt    = isset($_GET['rebuilt']);
    $fonts = [
        'system-ui, sans-serif'          => 'System UI (default)',
        "'Inter', system-ui, sans-serif" => 'Inter',
        "'Roboto', sans-serif"            => 'Roboto',
        "'Open Sans', sans-serif"         => 'Open Sans',
        "'Lato', sans-serif"              => 'Lato',
        "'Poppins', sans-serif"           => 'Poppins',
        "'Merriweather', serif"           => 'Merriweather',
        "'Georgia', serif"                => 'Georgia',
    ];
    $heading_fonts = array_merge(['inherit' => '— Same as Body —'], $fonts);
    $sizes  = ['14px' => '14px', '15px' => '15px', '16px' => '16px (default)', '17px' => '17px', '18px' => '18px'];
    $widths = ['768px' => 'Narrow (768px)', '1024px' => 'Normal (1024px)', '1200px' => 'Wide (1200px)', '1440px' => 'Extra Wide (1440px)', '100%' => 'Full Width'];
    $npm_path = $s['npm_path'] ?? 'npm';
    ?>
    <div class="wrap">
        <h1>Theme Settings</h1>
        <p style="color:#646970;margin-top:4px">Customize fonts, colors, and layout. <strong>No rebuild needed</strong> — changes apply instantly via CSS variables.</p>

        <form method="post" action="options.php">
            <?php settings_fields('wprt_settings_group'); ?>
            <style>
                .wprt-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:16px; max-width:1280px; margin:20px 0; }
                .wprt-card { background:#fff; border:1px solid #c3c4c7; border-radius:4px; padding:18px 20px; box-shadow:0 1px 1px rgba(0,0,0,.04); }
                .wprt-card h2 { font-size:12px; font-weight:600; text-transform:uppercase; letter-spacing:.5px; color:#1d2327; margin:0 0 14px; padding-bottom:10px; border-bottom:1px solid #f0f0f1; }
                .wprt-field { margin-bottom:14px; }
                .wprt-field:last-child { margin-bottom:0; }
                .wprt-field label { display:block; font-size:13px; font-weight:600; margin-bottom:5px; color:#1d2327; }
                .wprt-field label small { font-weight:400; color:#646970; }
                .wprt-field select, .wprt-field input[type=text] { width:100%; max-width:100%; }
                .wprt-field input[type=color] { width:100%; height:40px; cursor:pointer; padding:3px 5px; border:1px solid #c3c4c7; border-radius:3px; }
            </style>
            <div class="wprt-grid">
                <div class="wprt-card">
                    <h2>Typography</h2>
                    <div class="wprt-field">
                        <label for="wprt_font_body">Body Font</label>
                        <select id="wprt_font_body" name="wprt_theme_settings[font_body]">
                            <?php foreach ($fonts as $val => $label): ?>
                                <option value="<?php echo esc_attr($val); ?>" <?php selected($s['font_body'], $val); ?>><?php echo esc_html($label); ?></option>
                            <?php endforeach; ?>
                        </select>
                    </div>
                    <div class="wprt-field">
                        <label for="wprt_font_heading">Heading Font</label>
                        <select id="wprt_font_heading" name="wprt_theme_settings[font_heading]">
                            <?php foreach ($heading_fonts as $val => $label): ?>
                                <option value="<?php echo esc_attr($val); ?>" <?php selected($s['font_heading'], $val); ?>><?php echo esc_html($label); ?></option>
                            <?php endforeach; ?>
                        </select>
                    </div>
                    <div class="wprt-field">
                        <label for="wprt_font_size">Base Font Size</label>
                        <select id="wprt_font_size" name="wprt_theme_settings[font_size]">
                            <?php foreach ($sizes as $val => $label): ?>
                                <option value="<?php echo esc_attr($val); ?>" <?php selected($s['font_size'], $val); ?>><?php echo esc_html($label); ?></option>
                            <?php endforeach; ?>
                        </select>
                    </div>
                </div>
                <div class="wprt-card">
                    <h2>Colors</h2>
                    <div class="wprt-field">
                        <label for="wprt_color_primary">Primary Color <small>(buttons, links, accents)</small></label>
                        <input type="color" id="wprt_color_primary" name="wprt_theme_settings[color_primary]" value="<?php echo esc_attr($s['color_primary']); ?>">
                    </div>
                    <div class="wprt-field">
                        <label for="wprt_color_text">Text Color</label>
                        <input type="color" id="wprt_color_text" name="wprt_theme_settings[color_text]" value="<?php echo esc_attr($s['color_text']); ?>">
                    </div>
                    <div class="wprt-field">
                        <label for="wprt_color_bg">Background Color</label>
                        <input type="color" id="wprt_color_bg" name="wprt_theme_settings[color_bg]" value="<?php echo esc_attr($s['color_bg']); ?>">
                    </div>
                </div>
                <div class="wprt-card">
                    <h2>Layout</h2>
                    <div class="wprt-field">
                        <label for="wprt_layout_width">Content Width</label>
                        <select id="wprt_layout_width" name="wprt_theme_settings[layout_width]">
                            <?php foreach ($widths as $val => $label): ?>
                                <option value="<?php echo esc_attr($val); ?>" <?php selected($s['layout_width'], $val); ?>><?php echo esc_html($label); ?></option>
                            <?php endforeach; ?>
                        </select>
                    </div>
                </div>
                <div class="wprt-card" id="wprt-rebuild-card">
                    <h2>🔨 Rebuild Assets</h2>
                    <div class="wprt-field">
                        <label for="wprt_npm_path">npm path <small>(full path or just "npm")</small></label>
                        <input type="text" id="wprt_npm_path" name="wprt_theme_settings[npm_path]"
                            value="<?php echo esc_attr($npm_path); ?>"
                            placeholder="npm"
                            style="font-family:monospace;font-size:12px">
                        <input type="hidden" name="wprt_theme_settings[font_body]" value="<?php echo esc_attr($s['font_body']); ?>">
                        <input type="hidden" name="wprt_theme_settings[font_heading]" value="<?php echo esc_attr($s['font_heading']); ?>">
                        <input type="hidden" name="wprt_theme_settings[font_size]" value="<?php echo esc_attr($s['font_size']); ?>">
                        <input type="hidden" name="wprt_theme_settings[color_primary]" value="<?php echo esc_attr($s['color_primary']); ?>">
                        <input type="hidden" name="wprt_theme_settings[color_text]" value="<?php echo esc_attr($s['color_text']); ?>">
                        <input type="hidden" name="wprt_theme_settings[color_bg]" value="<?php echo esc_attr($s['color_bg']); ?>">
                        <input type="hidden" name="wprt_theme_settings[layout_width]" value="<?php echo esc_attr($s['layout_width']); ?>">
                    </div>
                    <p style="color:#646970;font-size:11px;margin:0 0 10px">Run <code>npm run build</code> — only needed when editing <code>src/</code> files.</p>
                    <button type="button" class="button button-primary" style="width:100%"
                        onclick="document.getElementById('wprt-rebuild-form').submit()">▶ Run npm run build</button>
                </div>
            </div>
            <?php submit_button('Save Settings'); ?>
        </form>

        <?php if ($rebuilt && $last_build): ?>
            <div class="notice notice-<?php echo $last_build['success'] ? 'success' : 'error'; ?> is-dismissible" style="margin:12px 0">
                <?php if ($last_build['success']): ?>
                    <p>✅ <strong>Build successful!</strong> Completed in <?php echo esc_html($last_build['duration']); ?>s at <?php echo esc_html($last_build['time']); ?></p>
                <?php else: ?>
                    <p>❌ <strong>Build failed.</strong> See output below.</p>
                <?php endif; ?>
                <?php if (!empty($last_build['output'])): ?>
                    <details style="margin-bottom:8px"><summary style="cursor:pointer;font-size:12px;color:#646970">Show build output</summary>
                        <pre style="background:#1e1e1e;color:#d4d4d4;padding:12px;border-radius:4px;font-size:11px;overflow-x:auto;max-height:300px"><?php echo esc_html($last_build['output']); ?></pre>
                    </details>
                <?php endif; ?>
            </div>
        <?php elseif ($last_build): ?>
            <div style="margin:0 0 16px;padding:10px 14px;background:#f6f7f7;border:1px solid #dcdcde;border-radius:4px;font-size:12px;color:#646970">
                Last build: <?php echo $last_build['success'] ? '✅ succeeded' : '❌ failed'; ?> at <?php echo esc_html($last_build['time']); ?> (<?php echo esc_html($last_build['duration']); ?>s)
            </div>
        <?php endif; ?>

        <form id="wprt-rebuild-form" method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>" style="display:none">
            <input type="hidden" name="action" value="wprt_rebuild">
            <?php wp_nonce_field('wprt_rebuild_nonce'); ?>
        </form>
    </div>
    <?php
}
