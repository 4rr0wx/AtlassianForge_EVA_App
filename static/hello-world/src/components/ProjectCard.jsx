import React from 'react';
import StatusBadge from './StatusBadge';

export default function ProjectCard({ project, onSelect }) {
  const { eva } = project;

  return (
    <div
      className="card"
      style={{
        padding: '20px',
        cursor: 'pointer',
        transition: 'box-shadow .15s, transform .15s',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
      }}
      onClick={onSelect}
      onMouseEnter={(e) => {
        e.currentTarget.style.boxShadow = '0 4px 14px rgba(9,30,66,.2)';
        e.currentTarget.style.transform = 'translateY(-1px)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.boxShadow = '';
        e.currentTarget.style.transform = '';
      }}
    >
      {/* Header */}
      <div className="flex items-center gap-2 justify-between">
        <div className="flex items-center gap-2" style={{ minWidth: 0 }}>
          {project.avatarUrls?.['24x24'] && (
            <img
              src={project.avatarUrls['24x24']}
              alt=""
              style={{ width: 24, height: 24, borderRadius: '4px' }}
            />
          )}
          <div style={{ minWidth: 0 }}>
            <p
              style={{
                fontWeight: 700,
                fontSize: '14px',
                color: '#172b4d',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {project.name}
            </p>
            <p style={{ fontSize: '11px', color: '#5e6c84' }}>{project.key}</p>
          </div>
        </div>
        <StatusBadge status={eva.status} />
      </div>

      {/* Progress Bar */}
      <div>
        <div
          className="flex justify-between"
          style={{ marginBottom: '6px', fontSize: '12px' }}
        >
          <span style={{ color: '#5e6c84' }}>Fertigstellung</span>
          <span style={{ fontWeight: 600 }}>
            {eva.percentComplete.toFixed(1)}%
          </span>
        </div>
        <div
          style={{
            height: '6px',
            background: '#dfe1e6',
            borderRadius: '3px',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${Math.min(100, eva.percentComplete)}%`,
              background: getProgressColor(eva.percentComplete, eva.pvRatio),
              borderRadius: '3px',
              transition: 'width .3s ease',
            }}
          />
        </div>
        <div
          style={{
            height: '3px',
            background: '#dfe1e6',
            borderRadius: '3px',
            overflow: 'hidden',
            marginTop: '3px',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${Math.min(100, eva.pvRatio)}%`,
              background: '#b3d4ff',
              borderRadius: '3px',
            }}
            title={`Geplanter Fortschritt: ${eva.pvRatio}%`}
          />
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginTop: '4px',
            fontSize: '10px',
            color: '#5e6c84',
          }}
        >
          <span>EV: {eva.percentComplete.toFixed(1)}%</span>
          <span>PV: {eva.pvRatio.toFixed(1)}%</span>
        </div>
      </div>

      {/* KPI Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '8px',
        }}
      >
        <KPICell label="SPI" value={eva.SPI} format="index" />
        <KPICell label="CPI" value={eva.CPI} format="index" />
        <KPICell label="EV" value={eva.EV} unit={eva.unit} format="number" />
        <KPICell label="BAC" value={eva.BAC} unit={eva.unit} format="number" />
      </div>

      {/* Issue Stats */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          flexWrap: 'wrap',
          borderTop: '1px solid #dfe1e6',
          paddingTop: '12px',
        }}
      >
        <IssuePill label="Gesamt" value={eva.issueStats.total} color="#5e6c84" />
        <IssuePill label="Erledigt" value={eva.issueStats.done} color="#00875a" />
        <IssuePill
          label="Laufend"
          value={eva.issueStats.inProgress}
          color="#0052cc"
        />
        <IssuePill label="Offen" value={eva.issueStats.open} color="#6b778c" />
      </div>
    </div>
  );
}

function KPICell({ label, value, unit, format }) {
  let display = '–';
  let color = '#5e6c84';

  if (value !== null && value !== undefined) {
    if (format === 'index') {
      display = value.toFixed(2);
      color = getIndexColor(value);
    } else {
      display =
        value >= 1000
          ? `${(value / 1000).toFixed(1)}k`
          : value.toFixed(value % 1 === 0 ? 0 : 1);
    }
  }

  return (
    <div
      style={{
        textAlign: 'center',
        background: '#f4f5f7',
        borderRadius: '6px',
        padding: '8px 4px',
      }}
    >
      <p style={{ fontSize: '16px', fontWeight: 700, color }}>{display}</p>
      <p style={{ fontSize: '10px', color: '#5e6c84', marginTop: '2px' }}>
        {label}
        {unit ? ` (${unit.slice(0, 2)})` : ''}
      </p>
    </div>
  );
}

function IssuePill({ label, value, color }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '4px',
        fontSize: '11px',
      }}
    >
      <span
        style={{
          width: '8px',
          height: '8px',
          borderRadius: '50%',
          background: color,
          display: 'inline-block',
        }}
      />
      <span style={{ color: '#5e6c84' }}>{label}:</span>
      <span style={{ fontWeight: 600, color: '#172b4d' }}>{value}</span>
    </div>
  );
}

function getProgressColor(pct, pvRatio) {
  if (pct >= pvRatio * 0.95) return '#00875a';
  if (pct >= pvRatio * 0.8) return '#ff991f';
  return '#de350b';
}

function getIndexColor(value) {
  if (value >= 0.95) return '#00875a';
  if (value >= 0.8) return '#974f0c';
  return '#de350b';
}
