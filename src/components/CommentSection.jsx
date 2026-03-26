import React, { useState } from 'react';
import { useWpFetch } from '../hooks/useWpFetch.js';

function CommentItem({ comment }) {
  return (
    <article className="border border-gray-200 rounded-xl p-4 mb-3 bg-white">
      <div className="flex items-center gap-3 mb-2">
        <strong className="text-sm text-gray-900">{comment.author_name || 'Anonymous'}</strong>
        <span className="text-xs text-gray-500">{new Date(comment.date).toLocaleString()}</span>
      </div>
      <div className="text-sm text-gray-700" dangerouslySetInnerHTML={{ __html: comment.content?.rendered || '' }} />
    </article>
  );
}

export default function CommentSection({ postId }) {
  const { data, loading, error, refetch } = useWpFetch(`wp/v2/comments?post=${postId}&per_page=50&order=asc`);
  const comments = data?.items || [];

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  const restUrl = window.WP_CONTEXT?.restUrl || '/wp-json/';
  const nonce = window.WP_CONTEXT?.nonce || '';

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError(null);
    setSuccessMessage(null);

    if (!content.trim()) {
      setSubmitError('Please add a comment before submitting.');
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(`${restUrl}wp/v2/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-WP-Nonce': nonce,
        },
        body: JSON.stringify({
          post: postId,
          content,
          author_name: name || 'Guest',
          author_email: email || '',
        }),
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        throw new Error(errorBody.message || `HTTP ${response.status}`);
      }

      setContent('');
      setName('');
      setEmail('');
      setSuccessMessage('Comentário enviado! Aguarde aprovação se necessário.');
      refetch();
    } catch (err) {
      setSubmitError(err.message || 'Erro ao enviar comentário.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="max-w-3xl mx-auto px-6 py-8 bg-white rounded-xl border border-gray-200 shadow-sm mt-10" aria-label="Comments">
      <h2 className="text-2xl font-bold mb-4">Comentários</h2>

      {loading && <p className="text-gray-500">Carregando comentários...</p>}
      {error && <p className="text-red-600">Falha ao carregar comentários: {error}</p>}

      {!loading && comments.length === 0 && (
        <p className="text-gray-600 mb-4">Nenhum comentário ainda. Seja o primeiro a comentar!</p>
      )}

      {comments.map(comment => (
        <CommentItem key={comment.id} comment={comment} />
      ))}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <p className="text-sm text-gray-600">Escreva seu comentário abaixo.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            type="text"
            placeholder="Seu nome"
            value={name}
            onChange={e => setName(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="email"
            placeholder="Seu e-mail"
            value={email}
            onChange={e => setEmail(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <textarea
          rows={5}
          placeholder="Seu comentário"
          value={content}
          onChange={e => setContent(e.target.value)}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          required
        />

        {submitError && <p className="text-red-600">{submitError}</p>}
        {successMessage && <p className="text-green-600">{successMessage}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="px-5 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-60"
        >
          {submitting ? 'Enviando...' : 'Enviar comentário'}
        </button>
      </form>
    </section>
  );
}
