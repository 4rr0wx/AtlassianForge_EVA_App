import React, { useState, useEffect, useCallback } from 'react';
import invoke from '@forge/bridge';
import EVADashboard from './components/EVADashboard';
import ProjectDetail from './components/ProjectDetail';
import LoadingSpinner from './components/LoadingSpinner';
import ErrorBanner from './components/ErrorBanner';

export default function App() {
  const [state, setState] = useState({
    loading: true,
    error: null,
    projects: [],
    selectedProject: null,
    projectDetail: null,
    detailLoading: false,
  });

  const loadProjects = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const result = await invoke('getAllProjectsEVA');
      if (result.success) {
        setState((prev) => ({
          ...prev,
          loading: false,
          projects: result.projects,
        }));
      } else {
        setState((prev) => ({
          ...prev,
          loading: false,
          error: result.error || 'Unbekannter Fehler beim Laden der Projekte.',
        }));
      }
    } catch (err) {
      setState((prev) => ({
        ...prev,
        loading: false,
        error: err.message || 'Verbindungsfehler zum Forge-Backend.',
      }));
    }
  }, []);

  const loadProjectDetail = useCallback(async (projectKey) => {
    setState((prev) => ({ ...prev, detailLoading: true, selectedProject: projectKey }));
    try {
      const result = await invoke('getProjectEVA', { projectKey });
      setState((prev) => ({
        ...prev,
        detailLoading: false,
        projectDetail: result.success ? result : null,
      }));
    } catch (err) {
      setState((prev) => ({
        ...prev,
        detailLoading: false,
        projectDetail: null,
      }));
    }
  }, []);

  const handleBack = useCallback(() => {
    setState((prev) => ({
      ...prev,
      selectedProject: null,
      projectDetail: null,
    }));
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  if (state.loading) {
    return <LoadingSpinner message="Projekte und EVA-Daten werden geladen…" />;
  }

  if (state.error) {
    return <ErrorBanner message={state.error} onRetry={loadProjects} />;
  }

  if (state.selectedProject) {
    const project = state.projects.find((p) => p.key === state.selectedProject);
    return (
      <ProjectDetail
        project={project}
        detail={state.projectDetail}
        loading={state.detailLoading}
        onBack={handleBack}
        onRefresh={() => loadProjectDetail(state.selectedProject)}
      />
    );
  }

  return (
    <EVADashboard
      projects={state.projects}
      onSelectProject={loadProjectDetail}
      onRefresh={loadProjects}
    />
  );
}
