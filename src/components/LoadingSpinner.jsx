// ── LoadingSpinner.jsx ───────────────────────────────────────────────────────
import React from 'react';

export default function LoadingSpinner({ label = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16" role="status" aria-live="polite">
      <span className="w-10 h-10 border-2 border-gray-200 border-t-blue-600 rounded-full animate-spin" aria-hidden="true" />
      <span className="text-sm text-gray-500">{label}</span>
    </div>
  );
}
