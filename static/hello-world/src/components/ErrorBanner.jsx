import React from 'react';

export default function ErrorBanner({ message, onRetry }) {
  return (
    <div
      style={{
        margin: '24px',
        padding: '20px 24px',
        background: '#ffebe6',
        border: '1px solid #ff8f73',
        borderRadius: '8px',
        display: 'flex',
        alignItems: 'flex-start',
        gap: '16px',
      }}
    >
      <span style={{ fontSize: '20px' }}>⚠️</span>
      <div style={{ flex: 1 }}>
        <p style={{ fontWeight: 600, color: '#de350b', marginBottom: '4px' }}>
          Fehler beim Laden
        </p>
        <p style={{ color: '#5e6c84', fontSize: '13px' }}>{message}</p>
      </div>
      {onRetry && (
        <button
          className="btn btn-subtle"
          onClick={onRetry}
          style={{ whiteSpace: 'nowrap', fontSize: '13px' }}
        >
          🔄 Erneut versuchen
        </button>
      )}
    </div>
  );
}
