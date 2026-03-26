import React from 'react';

/**
 * ErrorBoundary
 * Catches render errors in any child and shows a graceful fallback.
 * Must be a class component (React hooks can't catch render errors).
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unknown error' };
  }

  componentDidCatch(error, info) {
    // Log to your error tracking service here (Sentry, Datadog, etc.)
    console.error('[WP React Theme] Render error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="max-w-5xl mx-auto px-6 py-20 text-center" role="alert">
          <h2 className="text-2xl font-bold text-gray-900 mb-3">Something went wrong</h2>
          <p className="text-gray-600 mb-8">{this.state.message}</p>
          <button
            className="px-6 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
            onClick={() => this.setState({ hasError: false, message: '' })}
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
