import React, { useState } from 'react';

function NavItem({ item }) {
  const [open, setOpen] = useState(false);
  const hasChildren = item.children?.length > 0;

  return (
    <li className="relative">
      <a
        href={item.url}
        target={item.target || '_self'}
        className="flex items-center gap-1 px-3 py-2 rounded text-sm font-medium text-gray-700 hover:text-blue-600 hover:bg-gray-50 transition-colors"
        aria-haspopup={hasChildren ? 'true' : undefined}
        aria-expanded={hasChildren ? open : undefined}
        onMouseEnter={() => hasChildren && setOpen(true)}
        onMouseLeave={() => hasChildren && setOpen(false)}
        onFocus={() => hasChildren && setOpen(true)}
        onBlur={() => hasChildren && setOpen(false)}
      >
        {item.title}
        {hasChildren && <span className="text-[0.6em]" aria-hidden="true">▾</span>}
      </a>
      {hasChildren && open && (
        <ul className="absolute top-full left-0 mt-1 min-w-44 bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden z-50 list-none" role="menu">
          {item.children.map(child => (
            <li key={child.id} role="menuitem">
              <a href={child.url} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-blue-600 transition-colors">{child.title}</a>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

export default function SiteHeader({ siteName, homeUrl, menu = [] }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm" role="banner">
      <div className="max-w-5xl mx-auto px-6 flex items-center justify-between h-16 gap-6">
        {/* Logo / Site Name */}
        <a href={homeUrl || '/'} className="text-xl font-bold text-gray-900 hover:text-blue-600 transition-colors whitespace-nowrap no-underline" aria-label={`${siteName} — home`}>
          {siteName}
        </a>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex" aria-label="Primary navigation">
          <ul className="flex items-center gap-1 list-none" role="list">
            {menu.map(item => (
              <NavItem key={item.id} item={item} />
            ))}
          </ul>
        </nav>

        {/* Mobile toggle */}
        <button
          className="flex md:hidden p-2 text-xl text-gray-700 bg-transparent border-0 rounded-md hover:bg-gray-100 transition-colors"
          aria-controls="mobile-menu"
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation"
          onClick={() => setMobileOpen(v => !v)}
        >
          <span aria-hidden="true">{mobileOpen ? '✕' : '☰'}</span>
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <nav
          id="mobile-menu"
          className="md:hidden border-t border-gray-200 bg-white"
          aria-label="Mobile navigation"
        >
          <ul className="flex flex-col gap-1 py-3 px-6 list-none" role="list">
            {menu.map(item => (
              <li key={item.id} className="flex flex-col">
                <a href={item.url} className="py-3 font-medium text-gray-800 border-b border-gray-100 hover:text-blue-600 transition-colors">{item.title}</a>
                {item.children?.map(child => (
                  <a key={child.id} href={child.url} className="py-2 pl-4 text-sm text-gray-500 hover:text-blue-600 transition-colors">
                    — {child.title}
                  </a>
                ))}
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
