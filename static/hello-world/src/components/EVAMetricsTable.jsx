import React from 'react';

const METRICS = [
  {
    group: 'Grundwerte',
    items: [
      {
        key: 'BAC',
        label: 'BAC',
        fullName: 'Budget at Completion',
        description: 'Gesamtes geplantes Budget / Aufwand des Projekts',
        format: 'number',
      },
      {
        key: 'PV',
        label: 'PV',
        fullName: 'Planned Value',
        description: 'Geplanter Wert zum aktuellen Zeitpunkt (Soll)',
        format: 'number',
      },
      {
        key: 'EV',
        label: 'EV',
        fullName: 'Earned Value',
        description: 'Erzielter Wert der tatsächlich abgeschlossenen Arbeit',
        format: 'number',
      },
      {
        key: 'AC',
        label: 'AC',
        fullName: 'Actual Cost',
        description: 'Tatsächlich aufgewendeter Aufwand bisher',
        format: 'number',
      },
    ],
  },
  {
    group: 'Abweichungen',
    items: [
      {
        key: 'SV',
        label: 'SV',
        fullName: 'Schedule Variance',
        description: 'Terminabweichung = EV − PV (positiv = ahead of schedule)',
        format: 'variance',
      },
      {
        key: 'CV',
        label: 'CV',
        fullName: 'Cost Variance',
        description: 'Kostenabweichung = EV − AC (positiv = under budget)',
        format: 'variance',
      },
    ],
  },
  {
    group: 'Performance-Indizes',
    items: [
      {
        key: 'SPI',
        label: 'SPI',
        fullName: 'Schedule Performance Index',
        description: 'EV / PV – Wert < 1 = hinter dem Zeitplan',
        format: 'index',
      },
      {
        key: 'CPI',
        label: 'CPI',
        fullName: 'Cost Performance Index',
        description: 'EV / AC – Wert < 1 = Kostenüberschreitung',
        format: 'index',
      },
      {
        key: 'TCPI',
        label: 'TCPI',
        fullName: 'To-Complete Performance Index',
        description:
          '(BAC − EV) / (BAC − AC) – Benötigte Effizienz für das Restbudget',
        format: 'index',
      },
    ],
  },
  {
    group: 'Prognosen',
    items: [
      {
        key: 'EAC',
        label: 'EAC',
        fullName: 'Estimate at Completion',
        description: 'Hochgerechnete Gesamtkosten bei aktuellem CPI',
        format: 'number',
      },
      {
        key: 'ETC',
        label: 'ETC',
        fullName: 'Estimate to Complete',
        description: 'Verbleibender geschätzter Aufwand = EAC − AC',
        format: 'number',
      },
      {
        key: 'VAC',
        label: 'VAC',
        fullName: 'Variance at Completion',
        description: 'Erwartete Abweichung am Ende = BAC − EAC',
        format: 'variance',
      },
    ],
  },
];

export default function EVAMetricsTable({ eva }) {
  return (
    <div className="card" style={{ padding: '20px', overflow: 'auto' }}>
      <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px' }}>
        EVA Kennzahlen
      </h3>
      <table
        style={{
          width: '100%',
          borderCollapse: 'collapse',
          fontSize: '13px',
        }}
      >
        <thead>
          <tr>
            <th style={thStyle('#f4f5f7', 'left')}>Kennzahl</th>
            <th style={thStyle('#f4f5f7', 'left')}>Bezeichnung</th>
            <th style={thStyle('#f4f5f7', 'right')}>Wert</th>
            <th style={thStyle('#f4f5f7', 'center')}>Status</th>
          </tr>
        </thead>
        <tbody>
          {METRICS.map((group) => (
            <React.Fragment key={group.group}>
              <tr>
                <td
                  colSpan={4}
                  style={{
                    padding: '10px 12px 4px',
                    fontSize: '11px',
                    fontWeight: 700,
                    color: '#5e6c84',
                    textTransform: 'uppercase',
                    letterSpacing: '.5px',
                    background: '#fafbfc',
                    borderTop: '1px solid #dfe1e6',
                  }}
                >
                  {group.group}
                </td>
              </tr>
              {group.items.map((metric) => {
                const raw = eva[metric.key];
                const { display, color } = formatValue(raw, metric.format, eva.unit);
                const statusDot = getStatusIndicator(raw, metric.format);

                return (
                  <tr
                    key={metric.key}
                    style={{ borderBottom: '1px solid #f4f5f7' }}
                  >
                    <td style={tdStyle('left')}>
                      <span
                        style={{
                          fontWeight: 700,
                          color: '#0052cc',
                          fontSize: '12px',
                          background: '#deebff',
                          padding: '2px 6px',
                          borderRadius: '3px',
                        }}
                      >
                        {metric.label}
                      </span>
                    </td>
                    <td style={tdStyle('left')}>
                      <p style={{ fontWeight: 500, color: '#172b4d' }}>
                        {metric.fullName}
                      </p>
                      <p style={{ fontSize: '11px', color: '#5e6c84', marginTop: '1px' }}>
                        {metric.description}
                      </p>
                    </td>
                    <td
                      style={{
                        ...tdStyle('right'),
                        fontWeight: 700,
                        color,
                        fontSize: '14px',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {display}
                    </td>
                    <td style={{ ...tdStyle('center'), width: '32px' }}>
                      {statusDot}
                    </td>
                  </tr>
                );
              })}
            </React.Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function thStyle(bg, align) {
  return {
    padding: '8px 12px',
    background: bg,
    textAlign: align,
    fontSize: '11px',
    fontWeight: 600,
    color: '#5e6c84',
    textTransform: 'uppercase',
    letterSpacing: '.5px',
    borderBottom: '2px solid #dfe1e6',
    whiteSpace: 'nowrap',
  };
}

function tdStyle(align) {
  return {
    padding: '10px 12px',
    textAlign: align,
    verticalAlign: 'middle',
  };
}

function formatValue(raw, format, unit) {
  if (raw === null || raw === undefined) {
    return { display: '–', color: '#5e6c84' };
  }

  if (format === 'index') {
    const val = Number(raw);
    const color = val >= 0.95 ? '#00875a' : val >= 0.8 ? '#974f0c' : '#de350b';
    return { display: val.toFixed(2), color };
  }

  if (format === 'variance') {
    const val = Number(raw);
    const color = val >= 0 ? '#00875a' : '#de350b';
    const prefix = val > 0 ? '+' : '';
    const str = Math.abs(val) >= 1000
      ? `${(Math.abs(val) / 1000).toFixed(1)}k`
      : Math.abs(val) % 1 === 0
      ? `${Math.abs(val)}`
      : Math.abs(val).toFixed(1);
    return { display: `${prefix}${val < 0 ? '-' : ''}${str} ${unitSuffix(unit)}`, color };
  }

  // number
  const val = Number(raw);
  const str = val >= 1000
    ? `${(val / 1000).toFixed(1)}k`
    : val % 1 === 0
    ? `${val}`
    : val.toFixed(1);
  return { display: `${str} ${unitSuffix(unit)}`, color: '#172b4d' };
}

function unitSuffix(unit) {
  if (unit === 'Stunden') return 'h';
  if (unit === 'Story Points') return 'SP';
  return '';
}

function getStatusIndicator(raw, format) {
  if (raw === null || raw === undefined) return null;

  let ok = null;
  if (format === 'index') {
    const v = Number(raw);
    ok = v >= 0.95 ? 'green' : v >= 0.8 ? 'yellow' : 'red';
  } else if (format === 'variance') {
    ok = Number(raw) >= 0 ? 'green' : 'red';
  }

  if (!ok) return null;
  const colors = { green: '#00875a', yellow: '#ff991f', red: '#de350b' };
  return (
    <div
      style={{
        width: '10px',
        height: '10px',
        borderRadius: '50%',
        background: colors[ok],
        margin: '0 auto',
      }}
    />
  );
}
