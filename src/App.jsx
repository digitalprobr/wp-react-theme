import React, { Suspense, lazy } from 'react';
import SiteHeader from './components/SiteHeader.jsx';
import SiteFooter from './components/SiteFooter.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';

// ── Lazy-loaded page components ───────────────────────────────────────────────
// Each chunk is only downloaded when that page type is visited.
const HomePage    = lazy(() => import('./pages/HomePage.jsx'));
const SinglePost  = lazy(() => import('./pages/SinglePost.jsx'));
const PageView    = lazy(() => import('./pages/PageView.jsx'));
const CategoryView= lazy(() => import('./pages/CategoryView.jsx'));
const TagView     = lazy(() => import('./pages/TagView.jsx'));
const ArchiveView = lazy(() => import('./pages/ArchiveView.jsx'));
const AuthorView  = lazy(() => import('./pages/AuthorView.jsx'));
const SearchView  = lazy(() => import('./pages/SearchView.jsx'));
const NotFound    = lazy(() => import('./pages/NotFound.jsx'));

// WooCommerce pages
const ShopView            = lazy(() => import('./pages/ShopView.jsx'));
const ProductCategoryView = lazy(() => import('./pages/ProductCategoryView.jsx'));
const ProductView         = lazy(() => import('./pages/ProductView.jsx'));
const CartView            = lazy(() => import('./pages/CartView.jsx'));
const CheckoutView        = lazy(() => import('./pages/CheckoutView.jsx'));
const OrderView           = lazy(() => import('./pages/OrderView.jsx'));
const AccountView         = lazy(() => import('./pages/AccountView.jsx'));
const RegisterView        = lazy(() => import('./pages/RegisterView.jsx'));

// ── WP_CONTEXT is injected by functions.php via wp_localize_script ────────────
const ctx = window.WP_CONTEXT || {};

function resolvePageComponent(pageType) {
  switch (pageType) {
    case 'home':
    case 'front-page':
    case 'blog':
      return <HomePage ctx={ctx} />;

    case 'single':
      return <SinglePost ctx={ctx} />;

    case 'page':
      return <PageView ctx={ctx} />;

    case 'category':
      return <CategoryView ctx={ctx} />;

    case 'tag':
      return <TagView ctx={ctx} />;

    case 'author':
      return <AuthorView ctx={ctx} />;

    case 'search':
      return <SearchView ctx={ctx} />;

    case 'archive':
      return <ArchiveView ctx={ctx} />;

    case 'wc-shop':
      return <ShopView ctx={ctx} />;

    case 'wc-product-category':
      return <ProductCategoryView ctx={ctx} />;

    case 'wc-product':
      return <ProductView ctx={ctx} />;

    case 'wc-cart':
      return <CartView ctx={ctx} />;

    case 'wc-checkout':
      return <CheckoutView ctx={ctx} />;

    case 'wc-order':
      return <OrderView ctx={ctx} />;

    case 'wc-account':
      return <AccountView ctx={ctx} />;

    case 'wc-register':
      return <RegisterView ctx={ctx} />;

    case '404':
    default:
      return <NotFound ctx={ctx} />;
  }
}

export default function App() {
  const { pageType = '404', menus = {} } = ctx;

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col">
        <SiteHeader
          siteName={ctx.siteName}
          homeUrl={ctx.homeUrl}
          menu={menus.primary || []}
        />

        <main id="main-content" className="flex-1 py-12">
          <Suspense fallback={null}>
            {resolvePageComponent(pageType)}
          </Suspense>
        </main>

        <SiteFooter
          siteName={ctx.siteName}
          siteDesc={ctx.siteDesc}
          menu={menus.footer || []}
        />
      </div>
    </ErrorBoundary>
  );
}
