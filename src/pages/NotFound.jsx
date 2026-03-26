import React from 'react';

export default function NotFound({ ctx }) {
  return (
    <div className="max-w-5xl mx-auto px-6 py-24 flex items-center justify-center min-h-[60vh]">
      <div className="text-center">
        <span className="block text-[10rem] font-black text-gray-100 leading-none mb-4" aria-hidden="true">404</span>
        <h1 className="text-3xl font-bold text-gray-900 mb-4">Page not found</h1>
        <p className="text-gray-500 mb-8">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <a href={ctx?.homeUrl || '/'} className="inline-flex items-center px-6 py-3 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors">
          Back to home
        </a>
      </div>
    </div>
  );
}
