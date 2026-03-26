# WP React Theme

A WordPress theme where **PHP handles routing and data injection**, and **React handles all UI rendering**. Zero full-page reloads after the initial load — pagination and dynamic content use the WordPress REST API.

---

## Architecture

```
Browser Request
      │
      ▼
WordPress (PHP)
  ├── Detects page type (single, category, tag, archive…)
  ├── Serializes current page data → window.WP_CONTEXT (JSON)
  ├── Outputs <div id="wp-react-root">
  └── Enqueues dist/assets/main.js (React bundle)
              │
              ▼
        React (JS)
          ├── Reads window.WP_CONTEXT.pageType
          ├── Renders matching page component INSTANTLY (data already in ctx)
          └── Subsequent pages fetched via WP REST API (no PHP round-trip)
```

### Why is this fast?

| Concern | How it's solved |
|---|---|
| No loading flash on first visit | PHP injects the full page data as JSON, React renders without a network request |
| Fast pagination / filters | REST API fetches — no full PHP page reload |
| Small JS bundle | React.lazy() per page component — only the current page's JS is downloaded |
| No extra round-trip for menus | Menu tree is serialized and injected in WP_CONTEXT |
| Cache-friendly assets | Vite produces hashed filenames; manifest.json maps to correct file |

---

## Directory Structure

```
wp-react-theme/
│
├── style.css           ← WordPress theme header (required)
├── functions.php       ← Enqueue scripts, inject WP_CONTEXT, REST fields
├── _shell.php          ← Shared HTML shell (all templates include this)
│
├── index.php           ← Fallback template
├── single.php          ← Single post
├── page.php            ← CMS page
├── category.php        ← Category archive
├── tag.php             ← Tag archive
├── archive.php         ← Date / custom post type archive
├── author.php          ← Author archive
├── search.php          ← Search results
├── 404.php             ← Not found
│
├── vite.config.js      ← Build config
├── package.json
│
└── src/
    ├── main.jsx          ← React entry point (mounts onto #wp-react-root)
    ├── App.jsx           ← Router: reads pageType, renders matching page
    │
    ├── pages/
    │   ├── HomePage.jsx
    │   ├── SinglePost.jsx
    │   ├── PageView.jsx
    │   ├── CategoryView.jsx
    │   ├── TagView.jsx
    │   ├── ArchiveView.jsx
    │   ├── AuthorView.jsx
    │   ├── SearchView.jsx
    │   └── NotFound.jsx
    │
    ├── components/
    │   ├── SiteHeader.jsx
    │   ├── SiteFooter.jsx
    │   ├── PostCard.jsx
    │   ├── PostMeta.jsx
    │   ├── FeaturedImage.jsx
    │   ├── TagList.jsx
    │   ├── Pagination.jsx
    │   ├── LoadingSpinner.jsx
    │   └── ErrorBoundary.jsx
    │
    ├── hooks/
    │   └── useWpFetch.js   ← useWpFetch, useWpPost, useWpPosts, useWpTerm
    │
    └── styles/
        └── global.css
```

---

## Setup

### Prerequisites
- WordPress 6.0+
- Node.js 18+
- Local WP environment (LocalWP, XAMPP, Docker, etc.)

### 1. Install the theme

```bash
# Clone or copy the theme folder into your WordPress themes directory
cp -r wp-react-theme /path/to/wordpress/wp-content/themes/

# Install Node dependencies
cd /path/to/wordpress/wp-content/themes/wp-react-theme
npm install
```

### 2. Configure the dev proxy

Edit `vite.config.js` and set the proxy target to your local WordPress URL:

```js
server: {
  proxy: {
    '/wp-json': {
      target: 'http://localhost:8080', // ← your WP URL
    },
  },
},
```

### 3. Build for production

```bash
npm run build
```

This outputs hashed files to `dist/` and writes `dist/.vite/manifest.json`.
`functions.php` reads the manifest to enqueue the correct filename.

### 4. Watch mode (development)

```bash
npm run watch
```

Then activate the theme in **WordPress Admin → Appearance → Themes**.

---

## Adding a New Page Type

**Example: Custom Post Type `portfolio`**

1. **Register the CPT in `functions.php`:**

```php
add_action('init', function() {
    register_post_type('portfolio', [
        'public'       => true,
        'label'        => 'Portfolio',
        'show_in_rest' => true,   // ← required for REST API
        'supports'     => ['title','editor','thumbnail','excerpt'],
    ]);
});
```

2. **Add a PHP template:** `single-portfolio.php`

```php
<?php
defined('ABSPATH') || exit;
require get_template_directory() . '/_shell.php';
```

3. **Add the pageType to `wprt_detect_page_type()` in `functions.php`:**

```php
if (is_singular('portfolio')) return 'portfolio-single';
```

4. **Create `src/pages/PortfolioSingle.jsx`** and add it to `App.jsx`:

```jsx
const PortfolioSingle = lazy(() => import('./pages/PortfolioSingle.jsx'));
// ...
case 'portfolio-single':
  return <PortfolioSingle ctx={ctx} />;
```

5. **Run `npm run build`.**

---

## WP_CONTEXT Reference

Every page receives this base object:

```js
window.WP_CONTEXT = {
  restUrl:    'https://yoursite.com/wp-json/',
  nonce:      'abc123',         // for authenticated REST requests
  homeUrl:    'https://yoursite.com/',
  siteName:   'My Blog',
  siteDesc:   'Just another WordPress site',
  locale:     'en_US',
  isLoggedIn: false,
  menus: {
    primary: [ { id, title, url, target, parentId, children: [] } ],
    footer:  [ ... ],
  },
  pageType:   'single',         // key used by App.jsx to pick the component

  // Only on singular pages:
  post: {
    id, slug, type, status, title, content, excerpt,
    date, modified, link, commentCount,
    thumbnail: { url, width, height, alt },
    author:    { id, name, avatar, link },
    categories: [ { id, name, slug, link, count } ],
    tags:       [ { id, name, slug, link } ],
  },

  // Only on archive/list pages:
  posts:      [ /* array of serialized post objects */ ],
  pagination: { total, totalPages, currentPage, perPage },

  // Only on taxonomy pages:
  term: { id, name, slug, taxonomy, description, count, link },

  // Only on author pages:
  author: { id, name, description, avatar, link },

  // Only on search pages:
  searchQuery: 'search term',
}
```

---

## Deployment Checklist

- [ ] Run `npm run build`
- [ ] Confirm `dist/.vite/manifest.json` exists
- [ ] Activate theme in WP Admin
- [ ] Enable permalink structure (Settings → Permalinks → Post name)
- [ ] Ensure REST API is publicly accessible: `GET /wp-json/wp/v2/posts`
- [ ] Set up a caching plugin that excludes `/wp-json/` paths
- [ ] Configure CORS if serving React from a different domain

---

## Performance Tips

- **Object caching** (Redis/Memcached): cache `wprt_build_context()` per URL with `wp_cache_get/set`.
- **Transients**: cache serialized post lists for frequently-visited archives.
- **REST API caching**: use a plugin like WP REST Cache or add Cache-Control headers.
- **Image optimization**: add WebP generation via a plugin; update `wprt_serialize_post()` to return WebP URLs.
