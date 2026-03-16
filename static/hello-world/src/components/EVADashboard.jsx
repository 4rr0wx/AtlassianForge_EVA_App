import React, { useState, useMemo } from 'react';
import ProjectCard from './ProjectCard';
import SummaryBar from './SummaryBar';

const SORT_OPTIONS = [
  { value: 'name',   label: 'Projektname' },
  { value: 'spi',    label: 'SPI' },
  { value: 'cpi',    label: 'CPI' },
  { value: 'pct',    label: '% Fertig' },
  { value: 'status', label: 'Status' },
];

const FILTER_OPTIONS = [
  { value: 'all',      label: 'Alle' },
  { value: 'on-track', label: 'Im Plan' },
  { value: 'at-risk',  label: 'Gefährdet' },
  { value: 'critical', label: 'Kritisch' },
];

export default function EVADashboard({ projects, onSelectProject, onRefresh }) {
  const [sortBy, setSortBy] = useState('name');
  const [filterBy, setFilterBy] = useState('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    let list = [...projects];

    // Suche
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.key.toLowerCase().includes(q)
      );
    }

    // Status-Filter
    if (filterBy !== 'all') {
      list = list.filter((p) => p.eva.status === filterBy);
    }

    // Sortierung
    list.sort((a, b) => {
      switch (sortBy) {
        case 'spi':
          return (b.eva.SPI ?? -1) - (a.eva.SPI ?? -1);
        case 'cpi':
          return (b.eva.CPI ?? -1) - (a.eva.CPI ?? -1);
        case 'pct':
          return b.eva.percentComplete - a.eva.percentComplete;
        case 'status': {
          const order = { critical: 0, 'at-risk': 1, 'on-track': 2, unknown: 3 };
          return (order[a.eva.status] ?? 3) - (order[b.eva.status] ?? 3);
        }
        default:
          return a.name.localeCompare(b.name);
      }
    });

    return list;
  }, [projects, sortBy, filterBy, search]);

  return (
    <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Header */}
      <div
        className="flex items-center justify-between"
        style={{ marginBottom: '24px' }}
      >
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 700, color: '#172b4d' }}>
            EVA Dashboard
          </h1>
          <p style={{ color: '#5e6c84', marginTop: '4px', fontSize: '13px' }}>
            Earned Value Analysis für alle Jira-Projekte
          </p>
        </div>
        <button className="btn btn-primary" onClick={onRefresh}>
          🔄 Aktualisieren
        </button>
      </div>

      {/* Summary */}
      <SummaryBar projects={projects} />

      {/* Filter & Sort Bar */}
      <div
        className="flex flex-wrap gap-4 items-center"
        style={{
          marginBottom: '20px',
          padding: '12px 16px',
          background: '#fff',
          borderRadius: '8px',
          border: '1px solid #dfe1e6',
          boxShadow: '0 1px 3px rgba(9,30,66,.08)',
        }}
      >
        {/* Search */}
        <input
          type="text"
          placeholder="🔍  Projekt suchen…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            flex: '1',
            minWidth: '200px',
            padding: '6px 12px',
            borderRadius: '4px',
            border: '1px solid #dfe1e6',
            fontSize: '13px',
            outline: 'none',
          }}
        />

        {/* Status Filter */}
        <div className="flex gap-2 flex-wrap">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setFilterBy(opt.value)}
              style={{
                padding: '4px 12px',
                borderRadius: '20px',
                fontSize: '12px',
                fontWeight: 500,
                border: '1px solid',
                transition: 'all .15s',
                background: filterBy === opt.value ? '#0052cc' : '#fff',
                color: filterBy === opt.value ? '#fff' : '#5e6c84',
                borderColor: filterBy === opt.value ? '#0052cc' : '#dfe1e6',
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Sort */}
        <div className="flex items-center gap-2" style={{ fontSize: '13px' }}>
          <span style={{ color: '#5e6c84', whiteSpace: 'nowrap' }}>Sortieren:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            style={{
              padding: '5px 8px',
              borderRadius: '4px',
              border: '1px solid #dfe1e6',
              fontSize: '13px',
              color: '#172b4d',
              background: '#fff',
            }}
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <span style={{ color: '#5e6c84', fontSize: '12px', marginLeft: 'auto' }}>
          {filtered.length} Projekt{filtered.length !== 1 ? 'e' : ''}
        </span>
      </div>

      {/* Project Grid */}
      {filtered.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '60px 24px',
            color: '#5e6c84',
            background: '#fff',
            borderRadius: '8px',
            border: '1px solid #dfe1e6',
          }}
        >
          <div style={{ fontSize: '40px', marginBottom: '12px' }}>📋</div>
          <p style={{ fontWeight: 600 }}>Keine Projekte gefunden</p>
          <p style={{ fontSize: '13px', marginTop: '4px' }}>
            Bitte Filter oder Suchbegriff anpassen.
          </p>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
            gap: '16px',
          }}
        >
          {filtered.map((project) => (
            <ProjectCard
              key={project.key}
              project={project}
              onSelect={() => onSelectProject(project.key)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
