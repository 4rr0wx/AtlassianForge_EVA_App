import React from 'react';

export default function LoadingSpinner({ message = 'Laden…' }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '300px',
        gap: '16px',
        color: '#5e6c84',
      }}
    >
      <div className="spinner" />
      <p style={{ fontSize: '14px' }}>{message}</p>
    </div>
  );
}
