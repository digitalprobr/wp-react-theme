import React from 'react';

/**
 * ProductCard  —  used in ShopView and ProductCategoryView.
 *
 * Expects a product object in the wprt_serialize_wc_product() shape:
 * { id, name, permalink, image, priceHtml, onSale, inStock,
 *   categories, addToCartUrl, addToCartText }
 */
export default function ProductCard({ product }) {
  const image = product.image;

  return (
    <article className="bg-white border border-gray-100 rounded-xl overflow-hidden flex flex-col shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200">
      {/* Thumbnail */}
      <a
        href={product.permalink}
        className="relative block overflow-hidden bg-gray-50 aspect-square"
        tabIndex="-1"
        aria-hidden="true"
      >
        {product.onSale && (
          <span className="absolute top-2 left-2 z-10 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
            Sale
          </span>
        )}
        {!product.inStock && (
          <span className="absolute top-2 right-2 z-10 bg-gray-500 text-white text-xs font-semibold px-2 py-0.5 rounded-full">
            Out of stock
          </span>
        )}
        {image ? (
          <img
            src={image.url}
            alt={image.alt || product.name}
            className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
            width={image.width}
            height={image.height}
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gray-100 text-gray-400 text-sm">
            No image
          </div>
        )}
      </a>

      {/* Info */}
      <div className="p-4 flex flex-col flex-1 gap-1.5">
        {product.categories?.length > 0 && (
          <span className="text-xs font-medium uppercase tracking-wide text-blue-600">
            {product.categories[0].name}
          </span>
        )}

        <h2 className="text-sm font-semibold text-gray-900 leading-snug line-clamp-2">
          <a href={product.permalink} className="hover:text-blue-600 transition-colors">
            {product.name}
          </a>
        </h2>

        <div className="mt-auto pt-3 flex items-center justify-between gap-2">
          {/* Price — uses WooCommerce's own HTML for correct currency formatting */}
          <span
            className="wc-price text-sm font-bold text-gray-900"
            dangerouslySetInnerHTML={{ __html: product.priceHtml || '' }}
          />

          <a
            href={product.addToCartUrl}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800 transition-colors shrink-0"
          >
            {product.addToCartText || 'Add to cart'}
          </a>
        </div>
      </div>
    </article>
  );
}
