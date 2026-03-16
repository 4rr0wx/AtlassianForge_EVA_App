import React from 'react';
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';

/**
 * EVAChart – zeigt zwei Diagramme:
 * 1. Balkendiagramm: BAC / PV / EV / AC
 * 2. Zeitreihenkurve: EV-Verlauf (kumuliert) – wenn Verlaufsdaten vorhanden sind
 */
export default function EVAChart({ eva, evHistory }) {
  const comparisonData = [
    { name: 'BAC', value: eva.BAC, fill: '#6554c0' },
    { name: 'PV',  value: eva.PV,  fill: '#0052cc' },
    { name: 'EV',  value: eva.EV,  fill: '#00875a' },
    { name: 'AC',  value: eva.AC,  fill: '#ff991f' },
  ];

  const unitLabel = eva.unit === 'Stunden' ? 'h' : eva.unit === 'Story Points' ? 'SP' : '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* ── Balkendiagramm EVA-Grundwerte ── */}
      <div className="card" style={{ padding: '20px' }}>
        <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px' }}>
          EVA Vergleich
        </h3>
        <ResponsiveContainer width="100%" height={220}>
          <ComposedChart data={comparisonData} barCategoryGap="30%">
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 12, fill: '#5e6c84' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#5e6c84' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) =>
                v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v
              }
              label={{
                value: unitLabel,
                angle: -90,
                position: 'insideLeft',
                style: { fontSize: 11, fill: '#5e6c84' },
              }}
            />
            <Tooltip
              formatter={(value, name) => [
                `${value.toFixed(1)} ${unitLabel}`,
                name,
              ]}
              contentStyle={{
                borderRadius: '6px',
                border: '1px solid #dfe1e6',
                fontSize: '12px',
              }}
            />
            <Bar dataKey="value" name="Wert" radius={[4, 4, 0, 0]}>
              {comparisonData.map((entry) => (
                <rect key={entry.name} fill={entry.fill} />
              ))}
            </Bar>
          </ComposedChart>
        </ResponsiveContainer>

        {/* Index Gauge */}
        <div
          style={{
            display: 'flex',
            gap: '16px',
            marginTop: '16px',
            borderTop: '1px solid #dfe1e6',
            paddingTop: '12px',
          }}
        >
          <IndexGauge label="SPI" value={eva.SPI} />
          <IndexGauge label="CPI" value={eva.CPI} />
          <IndexGauge label="TCPI" value={eva.TCPI} />
        </div>
      </div>

      {/* ── EV Verlaufskurve ── */}
      {evHistory && evHistory.length > 1 && (
        <div className="card" style={{ padding: '20px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px' }}>
            EV-Verlauf (kumuliert)
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <ComposedChart data={evHistory}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 11, fill: '#5e6c84' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                yAxisId="left"
                tick={{ fontSize: 11, fill: '#5e6c84' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) =>
                  v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v
                }
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                tick={{ fontSize: 11, fill: '#5e6c84' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `${v}%`}
                domain={[0, 100]}
              />
              <Tooltip
                formatter={(value, name) => {
                  if (name === 'EV %') return [`${value.toFixed(1)}%`, name];
                  return [`${value.toFixed(1)} ${unitLabel}`, name];
                }}
                contentStyle={{
                  borderRadius: '6px',
                  border: '1px solid #dfe1e6',
                  fontSize: '12px',
                }}
              />
              <Legend
                wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
              />
              <ReferenceLine
                y={100}
                yAxisId="right"
                stroke="#00875a"
                strokeDasharray="4 4"
                label={{ value: '100%', position: 'right', fontSize: 10 }}
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="EV"
                stroke="#00875a"
                strokeWidth={2}
                dot={{ r: 3 }}
                name={`EV (${unitLabel})`}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="EVpct"
                stroke="#0052cc"
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={false}
                name="EV %"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

// ─── Index Gauge ──────────────────────────────────────────────────────────────

function IndexGauge({ label, value }) {
  if (value === null || value === undefined) {
    return (
      <div style={{ flex: 1, textAlign: 'center' }}>
        <p style={{ fontSize: '10px', color: '#5e6c84', marginBottom: '6px' }}>
          {label}
        </p>
        <p style={{ fontSize: '18px', fontWeight: 700, color: '#5e6c84' }}>–</p>
      </div>
    );
  }

  const clamped = Math.min(2, Math.max(0, value));
  // 0 = rot, 1 = grün, 2 = dunkelgrün
  const color =
    clamped >= 0.95 ? '#00875a' : clamped >= 0.8 ? '#ff991f' : '#de350b';

  // Mini-Arc via SVG (0–180 Grad = 0–2)
  const pct = Math.min(1, clamped / 2); // 0..1 maps to 0..180°
  const angle = pct * 180;
  const rad = (angle - 90) * (Math.PI / 180);
  const r = 28;
  const cx = 36;
  const cy = 36;
  const x = cx + r * Math.cos(rad);
  const y = cy + r * Math.sin(rad);

  const describeArc = (startAngle, endAngle) => {
    const s = ((startAngle - 90) * Math.PI) / 180;
    const e = ((endAngle - 90) * Math.PI) / 180;
    const x1 = cx + r * Math.cos(s);
    const y1 = cy + r * Math.sin(s);
    const x2 = cx + r * Math.cos(e);
    const y2 = cy + r * Math.sin(e);
    const large = endAngle - startAngle > 180 ? 1 : 0;
    return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`;
  };

  return (
    <div style={{ flex: 1, textAlign: 'center' }}>
      <p style={{ fontSize: '10px', color: '#5e6c84', marginBottom: '2px' }}>
        {label}
      </p>
      <svg width="72" height="44" viewBox="0 0 72 44" style={{ overflow: 'visible' }}>
        {/* Background arc */}
        <path
          d={describeArc(0, 180)}
          fill="none"
          stroke="#dfe1e6"
          strokeWidth="6"
          strokeLinecap="round"
        />
        {/* Value arc */}
        {angle > 0 && (
          <path
            d={describeArc(0, angle)}
            fill="none"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
          />
        )}
        {/* Needle */}
        <line
          x1={cx}
          y1={cy}
          x2={x}
          y2={y}
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r="3" fill={color} />
      </svg>
      <p style={{ fontSize: '16px', fontWeight: 700, color, marginTop: '-4px' }}>
        {value.toFixed(2)}
      </p>
      <p style={{ fontSize: '10px', color: '#5e6c84' }}>
        {label === 'SPI'
          ? value >= 1 ? 'On Schedule' : 'Behind'
          : label === 'CPI'
          ? value >= 1 ? 'Under Budget' : 'Over Budget'
          : value <= 1 ? 'On Track' : 'Needs Improvement'}
      </p>
    </div>
  );
}
