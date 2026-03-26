import React from 'react';

export default function SiteFooter({ siteName, siteDesc, menu = [] }) {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-gray-900 text-gray-300 mt-16" role="contentinfo">
      <div className="max-w-5xl mx-auto px-6 py-12 flex flex-wrap items-start justify-between gap-8">
        <div>
          <strong className="block text-lg font-bold text-white mb-2">{siteName}</strong>
          {siteDesc && <p className="text-sm text-gray-400">{siteDesc}</p>}
        </div>

        {menu.length > 0 && (
          <nav aria-label="Footer navigation">
            <ul className="flex flex-wrap gap-x-6 gap-y-2 list-none" role="list">
              {menu.map(item => (
                <li key={item.id}>
                  <a
                    href={item.url}
                    target={item.target || '_self'}
                    className="text-sm text-gray-400 hover:text-white transition-colors"
                  >
                    {item.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <p className="w-full text-sm text-gray-500 pt-6 border-t border-gray-800">
          &copy; {year} {siteName}. Powered by{' '}
          <a href="https://wordpress.org" className="text-gray-400 hover:text-white transition-colors" target="_blank" rel="noopener">
            WordPress
          </a>{' '}
          &amp; React.
        </p>
      </div>
    </footer>
  );
}
