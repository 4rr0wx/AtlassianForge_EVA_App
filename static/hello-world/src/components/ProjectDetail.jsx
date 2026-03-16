import React from 'react';
import StatusBadge from './StatusBadge';
import EVAMetricsTable from './EVAMetricsTable';
import EVAChart from './EVAChart';
import LoadingSpinner from './LoadingSpinner';

export default function ProjectDetail({ project, detail, loading, onBack, onRefresh }) {
  if (!project) return null;

  const eva = detail?.eva || project.eva;

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Breadcrumb & Actions */}
      <div
        className="flex items-center justify-between"
        style={{ marginBottom: '24px' }}
      >
        <div className="flex items-center gap-2">
          <button
            className="btn btn-subtle"
            onClick={onBack}
            style={{ fontSize: '13px' }}
          >
            ← Zurück
          </button>
          <span style={{ color: '#dfe1e6' }}>|</span>
          <span style={{ color: '#5e6c84', fontSize: '13px' }}>
            EVA Dashboard
          </span>
          <span style={{ color: '#5e6c84', fontSize: '13px' }}>/</span>
          <span style={{ fontSize: '13px', fontWeight: 600 }}>
            {project.name}
          </span>
        </div>
        <button className="btn btn-primary" onClick={onRefresh} style={{ fontSize: '13px' }}>
          🔄 Aktualisieren
        </button>
      </div>

      {/* Project Header */}
      <div
        className="card"
        style={{ padding: '24px', marginBottom: '24px' }}
      >
        <div className="flex items-center gap-4 justify-between flex-wrap">
          <div className="flex items-center gap-3">
            {project.avatarUrls?.['48x48'] && (
              <img
                src={project.avatarUrls['48x48']}
                alt=""
                style={{ width: 48, height: 48, borderRadius: '8px' }}
              />
            )}
            <div>
              <h2
                style={{ fontSize: '22px', fontWeight: 700, color: '#172b4d' }}
              >
                {project.name}
              </h2>
              <div
                className="flex items-center gap-2"
                style={{ marginTop: '4px' }}
              >
                <span
                  style={{
                    fontSize: '12px',
                    background: '#dfe1e6',
                    padding: '2px 8px',
                    borderRadius: '4px',
                    fontWeight: 500,
                  }}
                >
                  {project.key}
                </span>
                <span style={{ fontSize: '12px', color: '#5e6c84' }}>
                  Lead: {project.lead}
                </span>
              </div>
            </div>
          </div>
          <StatusBadge status={eva.status} />
        </div>

        {project.description && (
          <p
            style={{
              marginTop: '16px',
              color: '#5e6c84',
              fontSize: '13px',
              borderTop: '1px solid #dfe1e6',
              paddingTop: '12px',
            }}
          >
            {project.description}
          </p>
        )}
      </div>

      {loading ? (
        <LoadingSpinner message="Detail-Daten werden geladen…" />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* KPI Cards Row */}
          <KPICardsRow eva={eva} />

          {/* Chart + Table Side by Side */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '24px',
            }}
          >
            <EVAChart eva={eva} evHistory={detail?.evHistory || []} />
            <EVAMetricsTable eva={eva} />
          </div>

          {/* Issue Distribution */}
          <IssueDistribution eva={eva} />
        </div>
      )}
    </div>
  );
}

// ─── KPI Cards ────────────────────────────────────────────────────────────────

function KPICardsRow({ eva }) {
  const cards = [
    {
      label: 'BAC',
      sublabel: 'Budget at Completion',
      value: fmt(eva.BAC, eva.unit),
      icon: '🎯',
      color: '#0052cc',
      bg: '#deebff',
      description: 'Gesamtes geplantes Budget',
    },
    {
      label: 'PV',
      sublabel: 'Planned Value',
      value: fmt(eva.PV, eva.unit),
      icon: '📅',
      color: '#5243aa',
      bg: '#eae6ff',
      description: `${eva.pvRatio?.toFixed(1)}% des Projekts sollte fertig sein`,
    },
    {
      label: 'EV',
      sublabel: 'Earned Value',
      value: fmt(eva.EV, eva.unit),
      icon: '✅',
      color: '#00875a',
      bg: '#e3fcef',
      description: `${eva.percentComplete?.toFixed(1)}% tatsächlich erledigt`,
    },
    {
      label: 'AC',
      sublabel: 'Actual Cost',
      value: fmt(eva.AC, eva.unit),
      icon: '💸',
      color: '#974f0c',
      bg: '#fffae6',
      description: 'Tatsächlich aufgewendeter Aufwand',
    },
  ];

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
        gap: '16px',
      }}
    >
      {cards.map((card) => (
        <div
          key={card.label}
          className="card"
          style={{ padding: '20px', background: card.bg, border: `1px solid ${card.color}22` }}
        >
          <div className="flex justify-between items-center" style={{ marginBottom: '12px' }}>
            <span style={{ fontSize: '22px' }}>{card.icon}</span>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                color: card.color,
                background: `${card.color}18`,
                padding: '2px 8px',
                borderRadius: '10px',
              }}
            >
              {card.label}
            </span>
          </div>
          <p style={{ fontSize: '28px', fontWeight: 700, color: card.color }}>
            {card.value}
          </p>
          <p style={{ fontSize: '11px', fontWeight: 600, color: card.color, marginTop: '4px' }}>
            {card.sublabel}
          </p>
          <p style={{ fontSize: '11px', color: '#5e6c84', marginTop: '4px' }}>
            {card.description}
          </p>
        </div>
      ))}
    </div>
  );
}

function IssueDistribution({ eva }) {
  const { issueStats } = eva;
  const total = issueStats.total || 1;

  const bars = [
    { label: 'Erledigt', value: issueStats.done, color: '#00875a', bg: '#e3fcef' },
    { label: 'In Bearbeitung', value: issueStats.inProgress, color: '#0052cc', bg: '#deebff' },
    { label: 'Offen', value: issueStats.open, color: '#6b778c', bg: '#f4f5f7' },
  ];

  return (
    <div className="card" style={{ padding: '20px' }}>
      <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px' }}>
        Issue-Verteilung
      </h3>
      <div style={{ display: 'flex', gap: '8px', height: '40px', borderRadius: '6px', overflow: 'hidden', marginBottom: '16px' }}>
        {bars.map((b) =>
          b.value > 0 ? (
            <div
              key={b.label}
              style={{
                flex: b.value / total,
                background: b.color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                fontSize: '11px',
                fontWeight: 700,
                transition: 'flex .3s ease',
              }}
              title={`${b.label}: ${b.value}`}
            >
              {Math.round((b.value / total) * 100) >= 10
                ? `${b.value}`
                : ''}
            </div>
          ) : null
        )}
      </div>
      <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
        {bars.map((b) => (
          <div key={b.label} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div
              style={{
                width: '12px',
                height: '12px',
                borderRadius: '3px',
                background: b.color,
              }}
            />
            <span style={{ fontSize: '13px', color: '#5e6c84' }}>{b.label}:</span>
            <span style={{ fontSize: '13px', fontWeight: 600, color: '#172b4d' }}>
              {b.value}
            </span>
            <span style={{ fontSize: '11px', color: '#5e6c84' }}>
              ({Math.round((b.value / total) * 100)}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function fmt(val, unit) {
  if (val === null || val === undefined) return '–';
  const n = Number(val);
  if (isNaN(n)) return '–';
  const str = n >= 1000 ? `${(n / 1000).toFixed(1)}k` : n % 1 === 0 ? `${n}` : n.toFixed(1);
  if (unit === 'Stunden') return `${str} h`;
  if (unit === 'Story Points') return `${str} SP`;
  return str;
}
