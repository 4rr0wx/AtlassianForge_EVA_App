import React from 'react';

const STATUS_CONFIG = {
  'on-track': { label: '✓ Im Plan',    className: 'badge-success' },
  'at-risk':  { label: '⚠ Gefährdet', className: 'badge-warning' },
  'critical': { label: '✕ Kritisch',  className: 'badge-danger'  },
  'unknown':  { label: '– Unbekannt', className: 'badge-neutral' },
};

export default function StatusBadge({ status }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG['unknown'];
  return (
    <span className={`badge ${config.className}`}>
      {config.label}
    </span>
  );
}
