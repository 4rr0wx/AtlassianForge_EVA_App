import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';

const resolver = new Resolver();

// ─── Hilfsfunktionen ─────────────────────────────────────────────────────────

/**
 * Liest alle Jira-Projekte, auf die der App-Nutzer Zugriff hat.
 */
async function fetchProjects() {
  const response = await api
    .asApp()
    .requestJira(route`/rest/api/3/project/search?maxResults=50&expand=description`);

  if (!response.ok) {
    throw new Error(`Fehler beim Laden der Projekte: ${response.status}`);
  }

  const data = await response.json();
  return data.values || [];
}

/**
 * Liest alle Issues eines Projekts (paginiert).
 * Gibt relevante Felder zurück: Status, Story Points, Zeiterfassung, Sprint.
 */
async function fetchIssues(projectKey) {
  const fields = [
    'summary',
    'status',
    'story_points',
    'customfield_10016', // Story Points (Jira Software)
    'customfield_10028', // Story Points (alternativ)
    'timespent',
    'timeoriginalestimate',
    'timeestimate',
    'created',
    'resolutiondate',
    'duedate',
    'priority',
    'issuetype',
    'sprint',
    'customfield_10020', // Sprint (Jira Software)
  ].join(',');

  let allIssues = [];
  let startAt = 0;
  const maxResults = 100;

  while (true) {
    const jql = encodeURIComponent(
      `project = "${projectKey}" ORDER BY created ASC`
    );
    const response = await api
      .asApp()
      .requestJira(
        route`/rest/api/3/search?jql=${jql}&startAt=${startAt}&maxResults=${maxResults}&fields=${fields}`
      );

    if (!response.ok) {
      console.warn(`Konnte Issues für ${projectKey} nicht laden: ${response.status}`);
      break;
    }

    const data = await response.json();
    const issues = data.issues || [];
    allIssues = allIssues.concat(issues);

    if (allIssues.length >= data.total || issues.length === 0) {
      break;
    }

    startAt += maxResults;
  }

  return allIssues;
}

/**
 * Extrahiert Story Points aus einem Issue-Objekt.
 * Versucht verschiedene bekannte Feldnamen.
 */
function getStoryPoints(fields) {
  return (
    fields.story_points ||
    fields.customfield_10016 ||
    fields.customfield_10028 ||
    null
  );
}

/**
 * Ermittelt, ob ein Issue als "erledigt" gilt (Done-Kategorie).
 */
function isDone(fields) {
  return fields.status?.statusCategory?.key === 'done';
}

/**
 * Ermittelt, ob ein Issue in Bearbeitung ist.
 */
function isInProgress(fields) {
  return fields.status?.statusCategory?.key === 'indeterminate';
}

/**
 * Berechnet den geplanten Fortschritt (PV-Ratio) basierend auf Sprint- oder Datumsdaten.
 * Gibt einen Wert zwischen 0 und 1 zurück.
 */
function calculatePVRatio(issues) {
  const now = new Date();

  // Versuche Sprint-basierte Berechnung
  const sprintIssues = issues.filter((i) => {
    const sprint = i.fields.customfield_10020;
    return sprint && Array.isArray(sprint) && sprint.length > 0;
  });

  if (sprintIssues.length > 0) {
    // Nimm den letzten Sprint als Referenz
    const allSprints = {};
    for (const issue of sprintIssues) {
      const sprints = issue.fields.customfield_10020;
      if (Array.isArray(sprints)) {
        for (const sprint of sprints) {
          if (sprint && sprint.id) {
            allSprints[sprint.id] = sprint;
          }
        }
      }
    }

    const sprintList = Object.values(allSprints);
    const closedSprints = sprintList.filter((s) => s.state === 'closed');
    const activeSprints = sprintList.filter((s) => s.state === 'active');
    const futureSprints = sprintList.filter((s) => s.state === 'future');

    const total = sprintList.length;
    if (total === 0) return 0.5;

    let plannedSprints = closedSprints.length;

    // Aktiver Sprint: anteilig nach verstrichener Zeit
    if (activeSprints.length > 0) {
      const active = activeSprints[0];
      if (active.startDate && active.endDate) {
        const start = new Date(active.startDate);
        const end = new Date(active.endDate);
        const elapsed = Math.max(0, now - start);
        const duration = end - start;
        plannedSprints += duration > 0 ? elapsed / duration : 0.5;
      } else {
        plannedSprints += 0.5;
      }
    }

    return Math.min(1, plannedSprints / total);
  }

  // Fallback: Datum-basierte Schätzung
  const dates = issues
    .map((i) => new Date(i.fields.created))
    .filter((d) => !isNaN(d));

  if (dates.length === 0) return 0.5;

  const projectStart = new Date(Math.min(...dates));
  const dueDates = issues
    .filter((i) => i.fields.duedate)
    .map((i) => new Date(i.fields.duedate))
    .filter((d) => !isNaN(d));

  const projectEnd =
    dueDates.length > 0
      ? new Date(Math.max(...dueDates))
      : new Date(projectStart.getTime() + 90 * 24 * 60 * 60 * 1000); // +90 Tage als Fallback

  const totalDuration = projectEnd - projectStart;
  if (totalDuration <= 0) return 0.5;

  const elapsed = now - projectStart;
  return Math.min(1, Math.max(0, elapsed / totalDuration));
}

// ─── EVA Kernberechnung ──────────────────────────────────────────────────────

/**
 * Berechnet alle EVA-Kennzahlen für ein Projekt.
 *
 * Legende:
 *  BAC  = Budget at Completion   (Gesamtbudget)
 *  PV   = Planned Value          (Geplanter Wert bis heute)
 *  EV   = Earned Value           (Erzielter Wert / abgeschlossene Arbeit)
 *  AC   = Actual Cost            (Tatsächlicher Aufwand)
 *  SV   = Schedule Variance      (EV - PV)
 *  CV   = Cost Variance          (EV - AC)
 *  SPI  = Schedule Performance Index (EV / PV)
 *  CPI  = Cost Performance Index     (EV / AC)
 *  EAC  = Estimate at Completion     (BAC / CPI)
 *  ETC  = Estimate to Complete       (EAC - AC)
 *  VAC  = Variance at Completion     (BAC - EAC)
 *  TCPI = To-Complete Performance Index (BAC - EV) / (BAC - AC)
 */
function calculateEVA(issues) {
  if (!issues || issues.length === 0) {
    return buildEmptyEVA();
  }

  const hasStoryPoints = issues.some((i) => getStoryPoints(i.fields) !== null);
  const hasTimeTracking = issues.some(
    (i) => i.fields.timespent || i.fields.timeoriginalestimate
  );

  // ── Wähle die Maßeinheit ──────────────────────────────────────────────────
  let unit = 'Issues';
  let getSize;

  if (hasStoryPoints) {
    unit = 'Story Points';
    getSize = (fields) => getStoryPoints(fields) || 1;
  } else if (hasTimeTracking) {
    unit = 'Stunden';
    getSize = (fields) =>
      Math.round(((fields.timeoriginalestimate || fields.timespent || 3600) / 3600) * 10) / 10;
  } else {
    unit = 'Issues';
    getSize = () => 1;
  }

  // ── BAC: Gesamtgröße aller Issues ────────────────────────────────────────
  const BAC = issues.reduce((sum, i) => sum + getSize(i.fields), 0);
  if (BAC === 0) return buildEmptyEVA();

  // ── EV: Erzielter Wert (abgeschlossene Issues) ───────────────────────────
  const doneIssues = issues.filter((i) => isDone(i.fields));
  const EV = doneIssues.reduce((sum, i) => sum + getSize(i.fields), 0);

  // ── AC: Tatsächlicher Aufwand ─────────────────────────────────────────────
  // Wenn Zeiterfassung vorhanden: Stunden aus timespent
  // Sonst: Story Points der erledigten Issues als Proxy
  let AC;
  if (hasTimeTracking) {
    const totalSeconds = issues.reduce(
      (sum, i) => sum + (i.fields.timespent || 0),
      0
    );
    if (unit === 'Stunden') {
      AC = Math.round((totalSeconds / 3600) * 10) / 10;
    } else {
      // Normalisiere auf SP-Einheit: AC = EV * (actual_hours / estimated_hours)
      const estimatedSeconds = issues.reduce(
        (sum, i) => sum + (i.fields.timeoriginalestimate || 0),
        0
      );
      AC = estimatedSeconds > 0 ? EV * (totalSeconds / estimatedSeconds) : EV;
    }
  } else {
    AC = EV; // Kein Mehraufwand messbar → CPI = 1
  }

  // ── PV: Geplanter Wert bis heute ─────────────────────────────────────────
  const pvRatio = calculatePVRatio(issues);
  const PV = BAC * pvRatio;

  // ── Abgeleitete Metriken ──────────────────────────────────────────────────
  const SV = EV - PV;
  const CV = EV - AC;
  const SPI = PV > 0 ? EV / PV : null;
  const CPI = AC > 0 ? EV / AC : null;
  const EAC = CPI && CPI > 0 ? BAC / CPI : BAC;
  const ETC = EAC - AC;
  const VAC = BAC - EAC;
  const TCPI = BAC - AC > 0 ? (BAC - EV) / (BAC - AC) : null;
  const percentComplete = BAC > 0 ? (EV / BAC) * 100 : 0;

  // ── Issue-Zähler nach Status ──────────────────────────────────────────────
  const inProgressIssues = issues.filter((i) => isInProgress(i.fields));
  const openIssues = issues.filter(
    (i) => !isDone(i.fields) && !isInProgress(i.fields)
  );

  return {
    unit,
    BAC: round2(BAC),
    PV: round2(PV),
    EV: round2(EV),
    AC: round2(AC),
    SV: round2(SV),
    CV: round2(CV),
    SPI: SPI !== null ? round2(SPI) : null,
    CPI: CPI !== null ? round2(CPI) : null,
    EAC: round2(EAC),
    ETC: round2(ETC),
    VAC: round2(VAC),
    TCPI: TCPI !== null ? round2(TCPI) : null,
    percentComplete: round2(percentComplete),
    issueStats: {
      total: issues.length,
      done: doneIssues.length,
      inProgress: inProgressIssues.length,
      open: openIssues.length,
    },
    pvRatio: round2(pvRatio * 100),
    status: deriveProjectStatus(SPI, CPI),
  };
}

function round2(n) {
  if (n === null || n === undefined || isNaN(n)) return null;
  return Math.round(n * 100) / 100;
}

function buildEmptyEVA() {
  return {
    unit: 'Issues',
    BAC: 0,
    PV: 0,
    EV: 0,
    AC: 0,
    SV: 0,
    CV: 0,
    SPI: null,
    CPI: null,
    EAC: 0,
    ETC: 0,
    VAC: 0,
    TCPI: null,
    percentComplete: 0,
    issueStats: { total: 0, done: 0, inProgress: 0, open: 0 },
    pvRatio: 0,
    status: 'unknown',
  };
}

/**
 * Leitet einen Projektstatus aus SPI und CPI ab.
 */
function deriveProjectStatus(SPI, CPI) {
  if (SPI === null && CPI === null) return 'unknown';
  const spi = SPI ?? 1;
  const cpi = CPI ?? 1;

  if (spi >= 0.95 && cpi >= 0.95) return 'on-track';
  if (spi < 0.8 || cpi < 0.8) return 'critical';
  return 'at-risk';
}

// ─── Resolver Endpunkte ───────────────────────────────────────────────────────

/**
 * Gibt eine Liste aller Projekte mit ihren EVA-Kennzahlen zurück.
 */
resolver.define('getAllProjectsEVA', async () => {
  try {
    const projects = await fetchProjects();
    const results = [];

    for (const project of projects) {
      try {
        const issues = await fetchIssues(project.key);
        const eva = calculateEVA(issues);

        results.push({
          id: project.id,
          key: project.key,
          name: project.name,
          description: project.description || '',
          projectTypeKey: project.projectTypeKey,
          lead: project.lead?.displayName || 'Unbekannt',
          avatarUrls: project.avatarUrls,
          eva,
        });
      } catch (err) {
        console.error(`Fehler bei Projekt ${project.key}:`, err.message);
        results.push({
          id: project.id,
          key: project.key,
          name: project.name,
          description: '',
          projectTypeKey: project.projectTypeKey,
          lead: project.lead?.displayName || 'Unbekannt',
          avatarUrls: project.avatarUrls,
          eva: buildEmptyEVA(),
          error: err.message,
        });
      }
    }

    return { success: true, projects: results };
  } catch (err) {
    console.error('Fehler beim Laden der Projekte:', err.message);
    return { success: false, error: err.message, projects: [] };
  }
});

/**
 * Gibt detaillierte EVA-Daten für ein einzelnes Projekt zurück.
 */
resolver.define('getProjectEVA', async ({ payload }) => {
  const { projectKey } = payload;

  try {
    const issues = await fetchIssues(projectKey);
    const eva = calculateEVA(issues);

    // Historische Daten: EV über Zeit (für Trendlinie)
    const evHistory = buildEVHistory(issues);

    return {
      success: true,
      projectKey,
      eva,
      evHistory,
      issueCount: issues.length,
    };
  } catch (err) {
    console.error(`Fehler bei getProjectEVA für ${projectKey}:`, err.message);
    return { success: false, error: err.message, projectKey };
  }
});

/**
 * Erstellt eine monatliche EV-Verlaufskurve basierend auf Abschlussdaten.
 */
function buildEVHistory(issues) {
  if (!issues || issues.length === 0) return [];

  const hasStoryPoints = issues.some((i) => getStoryPoints(i.fields) !== null);
  const getSize = hasStoryPoints
    ? (fields) => getStoryPoints(fields) || 1
    : () => 1;

  const BAC = issues.reduce((sum, i) => sum + getSize(i.fields), 0);
  if (BAC === 0) return [];

  // Gruppiere erledigte Issues nach Abschluss-Monat
  const monthlyEV = {};
  for (const issue of issues) {
    if (!isDone(issue.fields)) continue;

    const dateStr = issue.fields.resolutiondate || issue.fields.updated;
    if (!dateStr) continue;

    const date = new Date(dateStr);
    if (isNaN(date)) continue;

    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    monthlyEV[monthKey] = (monthlyEV[monthKey] || 0) + getSize(issue.fields);
  }

  // Kumulieren
  const sortedMonths = Object.keys(monthlyEV).sort();
  let cumEV = 0;
  const history = [];

  for (const month of sortedMonths) {
    cumEV += monthlyEV[month];
    history.push({
      month,
      EV: round2(cumEV),
      EVpct: round2((cumEV / BAC) * 100),
    });
  }

  return history;
}

export const handler = resolver.getDefinitions();
