import React, { useState } from 'react';
import { useWcCart } from '../hooks/useWcCart.js';

/**
 * ProductView  —  rendered for pageType: 'wc-product'
 *
 * ctx.wcProduct is fully serialized by PHP (name, price, images, gallery, etc.)
 * so this renders immediately with zero network requests.
 *
 * Add-to-cart:
 *   • Simple products  → quantity picker + WC add-to-cart URL (?add-to-cart=ID&quantity=N)
 *   • Variable products → "Select options" link to product permalink
 */
export default function ProductView({ ctx }) {
  const product = ctx.wcProduct;
  const [activeImage, setActiveImage] = useState(0);
  const [qty, setQty] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [activeTab, setActiveTab] = useState('description');
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState(null);

  const { addItem } = useWcCart();

  if (!product) {
    return (
      <p className="text-center py-16 text-gray-500">Product data not found.</p>
    );
  }

  const allImages = [product.image, ...( product.gallery || [])].filter(Boolean);
  const isVariable = product.type === 'variable';

  return (
    <article
      className="max-w-5xl mx-auto px-6 py-10"
      itemScope
      itemType="https://schema.org/Product"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-16">

        {/* ── Product images ─────────────────────────────────────────── */}
        <div className="flex flex-col gap-3">
          {allImages.length > 0 ? (
            <>
              <div className="aspect-square rounded-xl overflow-hidden bg-gray-50 border border-gray-100">
                <img
                  src={allImages[activeImage].url}
                  alt={allImages[activeImage].alt || product.name}
                  className="w-full h-full object-contain"
                  itemProp="image"
                />
              </div>

              {allImages.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {allImages.map((img, i) => (
                    <button
                      key={i}
                      onClick={() => setActiveImage(i)}
                      aria-label={`View image ${i + 1}`}
                      className={`shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-colors ${
                        i === activeImage
                          ? 'border-blue-600'
                          : 'border-gray-200 hover:border-gray-400'
                      }`}
                    >
                      <img
                        src={img.url}
                        alt={img.alt || ''}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="aspect-square rounded-xl bg-gray-100 flex items-center justify-center text-gray-400">
              No image
            </div>
          )}
        </div>

        {/* ── Product info ───────────────────────────────────────────── */}
        <div className="flex flex-col gap-5">

          {/* Category breadcrumb */}
          {product.categories?.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {product.categories.map(cat => (
                <a
                  key={cat.id}
                  href={cat.link}
                  className="text-xs font-semibold uppercase tracking-wider text-blue-600 hover:text-blue-800 transition-colors"
                >
                  {cat.name}
                </a>
              ))}
            </div>
          )}

          <h1 className="text-3xl font-bold text-gray-900 leading-tight" itemProp="name">
            {product.name}
          </h1>

          {product.sku && (
            <p className="text-xs text-gray-400">
              SKU: <span className="font-medium text-gray-600">{product.sku}</span>
            </p>
          )}

          {/* Price */}
          <div
            className="py-4 border-t border-b border-gray-100"
            itemProp="offers"
            itemScope
            itemType="https://schema.org/Offer"
          >
            <meta itemProp="priceCurrency" content="USD" />
            <meta itemProp="price" content={product.price} />
            <span
              className="wc-price text-3xl font-black text-gray-900"
              dangerouslySetInnerHTML={{ __html: product.priceHtml || '' }}
            />
          </div>

          {/* Short description */}
          {product.shortDescription && (
            <div
              className="prose text-sm"
              dangerouslySetInnerHTML={{ __html: product.shortDescription }}
            />
          )}

          {/* Stock status */}
          <p className={`text-sm font-medium ${product.inStock ? 'text-green-600' : 'text-red-500'}`}>
            {product.inStock
              ? (product.stockQuantity !== null
                  ? `In stock (${product.stockQuantity} available)`
                  : 'In stock')
              : 'Out of stock'}
          </p>

          {/* Add to cart */}
          {isVariable ? (
            <a
              href={product.permalink}
              className="inline-flex items-center justify-center px-8 py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 active:bg-blue-800 transition-colors text-base"
            >
              Select options
            </a>
          ) : product.inStock ? (
            <div className="flex items-center gap-3">
              {/* Quantity picker */}
              <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden">
                <button
                  onClick={() => setQty(q => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="px-4 py-2.5 text-lg font-medium hover:bg-gray-50 transition-colors"
                >
                  −
                </button>
                <span className="px-4 py-2.5 text-sm font-medium min-w-12 text-center select-none">
                  {qty}
                </span>
                <button
                  onClick={() => setQty(q => q + 1)}
                  aria-label="Increase quantity"
                  className="px-4 py-2.5 text-lg font-medium hover:bg-gray-50 transition-colors"
                >
                  +
                </button>
              </div>

              <button
                onClick={async () => {
                  setAddError(null);
                  setAdding(true);
                  try {
                    await addItem(product.id, qty);
                    setShowModal(true);
                  } catch (err) {
                    setAddError(err?.message || 'Não foi possível adicionar ao carrinho.');
                  } finally {
                    setAdding(false);
                  }
                }}
                disabled={adding}
                className="flex-1 inline-flex items-center justify-center px-8 py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 active:bg-blue-800 transition-colors text-base disabled:opacity-60"
              >
                {adding ? 'Adicionando...' : (product.addToCartText || 'Add to cart')}
              </button>
            </div>
          ) : null}

          {addError && <p className="text-red-600 text-sm mt-2">{addError}</p>}

          {/* Rating */}
          {product.reviewCount > 0 && (
            <p className="text-sm text-gray-500">
              ⭐ {product.averageRating.toFixed(1)}{' '}
              <span className="text-gray-400">
                ({product.reviewCount} {product.reviewCount === 1 ? 'review' : 'reviews'})
              </span>
            </p>
          )}

          {/* Tags */}
          {product.tags?.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100">
              <span className="text-xs text-gray-400">Tags:</span>
              {product.tags.map(tag => (
                <a
                  key={tag.id}
                  href={tag.link}
                  className="text-xs px-2 py-1 rounded-md bg-gray-100 text-gray-600 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                >
                  {tag.name}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Description & Characteristics tabs ─────────────────────────────────────────── */}
      <section className="mt-14 pt-10 border-t border-gray-200">
        <div className="flex items-center gap-2 border-b border-gray-200 mb-6">
          <button
            type="button"
            onClick={() => setActiveTab('description')}
            className={`px-4 py-2 font-semibold rounded-t-lg ${activeTab === 'description' ? 'bg-blue-50 text-blue-700 border border-blue-200 border-b-0' : 'bg-white text-gray-700 hover:bg-gray-100'}`}
          >
            Descrição
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('characteristics')}
            className={`px-4 py-2 font-semibold rounded-t-lg ${activeTab === 'characteristics' ? 'bg-blue-50 text-blue-700 border border-blue-200 border-b-0' : 'bg-white text-gray-700 hover:bg-gray-100'}`}
          >
            Características
          </button>
        </div>

        <div className="p-4 bg-white border border-gray-200 rounded-b-lg">
          {activeTab === 'description' && (
            <div className="prose" dangerouslySetInnerHTML={{ __html: product.description || '<p>Sem descrição disponível.</p>' }} />
          )}

          {activeTab === 'characteristics' && (
            <div>
              {product.attributes?.length > 0 ? (
                <dl className="grid grid-cols-1 gap-3 text-sm text-gray-700">
                  {product.attributes.map(attr => (
                    <div key={attr.id || attr.name} className="flex flex-wrap gap-2">
                      <dt className="font-semibold text-gray-900 min-w-40">{attr.name}</dt>
                      <dd>{attr.options?.join(', ') || attr.option || '—'}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="text-gray-600">Sem características disponíveis.</p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* ── Add to Cart Modal ───────────────────────────────────────── */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full mx-4 overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-bold text-gray-900">Added to Cart</h3>
            </div>

            {/* Modal Body */}
            <div className="px-6 py-6 text-center">
              <p className="text-gray-600 mb-4">
                <span className="font-semibold text-gray-900">{qty}</span> x {product.name}
              </p>
              <p className="text-2xl font-bold text-gray-900">
                {product.priceHtml && (
                  <span dangerouslySetInnerHTML={{ __html: product.priceHtml }} />
                )}
              </p>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-gray-200 flex gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-900 font-semibold rounded-lg hover:bg-gray-200 transition-colors"
              >
                Close
              </button>
              <a
                href="/cart"
                className="flex-1 inline-flex items-center justify-center px-4 py-2.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors"
              >
                Cart
              </a>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
