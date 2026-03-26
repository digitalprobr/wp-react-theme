import React, { useState } from 'react';

/**
 * RegisterView  —  rendered for pageType: 'wc-register'
 *
 * Simple registration form with Name and Email fields.
 * Submits to POST /wp-json/wprt/v1/register
 * WordPress creates the user and sends credentials via email.
 */
export default function RegisterView({ ctx }) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
  });

  const [status, setStatus] = useState({
    loading: false,
    error: null,
    success: false,
    message: '',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ loading: true, error: null, success: false, message: '' });

    try {
      const response = await fetch(`${ctx.restUrl}wprt/v1/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-WP-Nonce': ctx.nonce,
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setStatus({
          loading: false,
          error: null,
          success: true,
          message: data.message,
        });
        setFormData({ name: '', email: '' });

        // Redirect to login after 3 seconds
        setTimeout(() => {
          window.location.href = ctx.wcAccountUrl;
        }, 3000);
      } else {
        setStatus({
          loading: false,
          error: true,
          success: false,
          message: data.message || 'Registration failed. Please try again.',
        });
      }
    } catch (err) {
      setStatus({
        loading: false,
        error: true,
        success: false,
        message: 'Network error. Please check your connection and try again.',
      });
    }
  };

  return (
    <div className="max-w-md mx-auto px-6 py-12">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Create Account</h1>
        <p className="text-gray-600 mb-8">Join us and start shopping</p>

        {/* Success Message */}
        {status.success && (
          <div className="mb-6 p-4 bg-green-50 border-l-4 border-green-600 text-green-800 rounded">
            <p className="font-medium mb-1">✓ Registration Successful!</p>
            <p className="text-sm">{status.message}</p>
            <p className="text-xs mt-2">Redirecting to login...</p>
          </div>
        )}

        {/* Error Message */}
        {status.error && (
          <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-600 text-red-800 rounded">
            <p className="font-medium">✗ Registration Failed</p>
            <p className="text-sm">{status.message}</p>
          </div>
        )}

        {/* Registration Form */}
        {!status.success && (
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Name Field */}
            <div>
              <label htmlFor="name" className="block font-medium text-gray-700 mb-2">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                id="name"
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="John Doe"
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              />
            </div>

            {/* Email Field */}
            <div>
              <label htmlFor="email" className="block font-medium text-gray-700 mb-2">
                Email Address <span className="text-red-500">*</span>
              </label>
              <input
                id="email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="john@example.com"
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              />
              <p className="text-xs text-gray-500 mt-1">
                We'll send your login credentials to this email.
              </p>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={status.loading}
              className="w-full py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 active:bg-blue-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {status.loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>
        )}

        {/* Login Link */}
        <div className="mt-6 pt-6 border-t border-gray-200 text-center">
          <p className="text-gray-600">
            Already have an account?{' '}
            <a href={ctx.wcAccountUrl} className="text-blue-600 hover:text-blue-800 font-medium">
              Sign in
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
