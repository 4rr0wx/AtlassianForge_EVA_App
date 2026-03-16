import React, { useMemo } from 'react';

export default function SummaryBar({ projects }) {
  const stats = useMemo(() => {
    const total = projects.length;
    const onTrack = projects.filter((p) => p.eva.status === 'on-track').length;
    const atRisk = projects.filter((p) => p.eva.status === 'at-risk').length;
    const critical = projects.filter((p) => p.eva.status === 'critical').length;

    const avgSPI =
      projects.filter((p) => p.eva.SPI !== null).length > 0
        ? projects
            .filter((p) => p.eva.SPI !== null)
            .reduce((s, p) => s + p.eva.SPI, 0) /
          projects.filter((p) => p.eva.SPI !== null).length
        : null;

    const avgCPI =
      projects.filter((p) => p.eva.CPI !== null).length > 0
        ? projects
            .filter((p) => p.eva.CPI !== null)
            .reduce((s, p) => s + p.eva.CPI, 0) /
          projects.filter((p) => p.eva.CPI !== null).length
        : null;

    return { total, onTrack, atRisk, critical, avgSPI, avgCPI };
  }, [projects]);

  const tiles = [
    {
      label: 'Gesamt Projekte',
      value: stats.total,
      icon: '📁',
      color: '#0052cc',
      bg: '#deebff',
    },
    {
      label: 'Im Plan',
      value: stats.onTrack,
      icon: '✅',
      color: '#00875a',
      bg: '#e3fcef',
    },
    {
      label: 'Gefährdet',
      value: stats.atRisk,
      icon: '⚠️',
      color: '#974f0c',
      bg: '#fffae6',
    },
    {
      label: 'Kritisch',
      value: stats.critical,
      icon: '🔴',
      color: '#de350b',
      bg: '#ffebe6',
    },
    {
      label: 'Ø SPI',
      value: stats.avgSPI !== null ? stats.avgSPI.toFixed(2) : '–',
      icon: '📅',
      color: getSPIColor(stats.avgSPI),
      bg: '#f4f5f7',
    },
    {
      label: 'Ø CPI',
      value: stats.avgCPI !== null ? stats.avgCPI.toFixed(2) : '–',
      icon: '💰',
      color: getCPIColor(stats.avgCPI),
      bg: '#f4f5f7',
    },
  ];

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
        gap: '12px',
        marginBottom: '24px',
      }}
    >
      {tiles.map((tile) => (
        <div
          key={tile.label}
          style={{
            background: tile.bg,
            borderRadius: '10px',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
            border: `1px solid ${tile.color}22`,
          }}
        >
          <span style={{ fontSize: '20px' }}>{tile.icon}</span>
          <span
            style={{ fontSize: '26px', fontWeight: 700, color: tile.color }}
          >
            {tile.value}
          </span>
          <span style={{ fontSize: '11px', color: '#5e6c84', fontWeight: 500 }}>
            {tile.label}
          </span>
        </div>
      ))}
    </div>
  );
}

function getSPIColor(spi) {
  if (spi === null) return '#5e6c84';
  if (spi >= 0.95) return '#00875a';
  if (spi >= 0.8) return '#974f0c';
  return '#de350b';
}

function getCPIColor(cpi) {
  if (cpi === null) return '#5e6c84';
  if (cpi >= 0.95) return '#00875a';
  if (cpi >= 0.8) return '#974f0c';
  return '#de350b';
}
