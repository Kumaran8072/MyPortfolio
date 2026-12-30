import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useScroll,
  useSpring,
} from 'framer-motion';
import { Check } from 'lucide-react';
import { initialProjects, PROFILE_INFO } from './data/projects';
import type { Project, ProjectFormValues } from './types/project';
import {
  createProjectFromValues,
  formatProjectsAsTypeScript,
} from './utils/projectUtils';
import {
  copyToClipboard,
  parseStoredProjects,
  safeStorage,
} from './utils/safe';
import { Header } from './components/Header';
import { ProjectCard } from './components/ProjectCard';
import { ProjectDetailModal } from './components/ProjectDetailModal';

const CAN_EDIT = import.meta.env.DEV;
const STORAGE_KEY = 'kumaran_portfolio_projects_v2';
const EDIT_MODE_SESSION_KEY = 'kumaran_portfolio_edit_mode_v1';
const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

const LazyProjectModal = CAN_EDIT
  ? lazy(() =>
      import('./components/ProjectModal').then((module) => ({
        default: module.ProjectModal,
      })),
    )
  : null;

const LazyAddProjectCard = CAN_EDIT
  ? lazy(() =>
      import('./components/AddProjectCard').then((module) => ({
        default: module.AddProjectCard,
      })),
    )
  : null;

const LazyFooter = CAN_EDIT
  ? lazy(() =>
      import('./components/Footer').then((module) => ({
        default: module.Footer,
      })),
    )
  : null;

function loadInitialProjects(): Project[] {
  if (!CAN_EDIT) {
    return initialProjects;
  }
  return parseStoredProjects(safeStorage.get('local', STORAGE_KEY), initialProjects);
}

function loadInitialEditMode(): boolean {
  if (!CAN_EDIT) {
    return false;
  }
  return safeStorage.get('session', EDIT_MODE_SESSION_KEY) === 'true';
}

interface ModalState {
  open: boolean;
  mode: 'create' | 'edit';
  project?: Project;
}

export default function App() {
  const [projects, setProjects] = useState<Project[]>(loadInitialProjects);
  const [isEditMode, setIsEditMode] = useState<boolean>(loadInitialEditMode);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [toast, setToast] = useState<{ message: string; isError: boolean } | null>(null);
  const [modalState, setModalState] = useState<ModalState>({
    open: false,
    mode: 'create',
  });
  const toastTimerRef = useRef<number | null>(null);

  const effectiveEditMode = CAN_EDIT && isEditMode;

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 200,
    damping: 30,
    restDelta: 0.001,
  });

  const showToast = useCallback((message: string, isError = false) => {
    setToast({ message, isError });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  const toggleEditMode = useCallback(() => {
    if (!CAN_EDIT) {
      return;
    }
    setIsEditMode((prev) => !prev);
  }, []);

  useEffect(() => {
    if (!CAN_EDIT) {
      return;
    }
    const status = safeStorage.set('local', STORAGE_KEY, JSON.stringify(projects));
    if (status === 'quota') {
      showToast('Storage full — try fewer or smaller screenshots', true);
    }
  }, [projects, showToast]);

  useEffect(() => {
    if (!CAN_EDIT) {
      return;
    }
    safeStorage.set('session', EDIT_MODE_SESSION_KEY, String(isEditMode));
  }, [isEditMode]);

  useEffect(() => {
    if (!CAN_EDIT) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.shiftKey &&
        event.key.toLowerCase() === 'e'
      ) {
        event.preventDefault();
        toggleEditMode();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleEditMode]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const handleOpenCreate = () => {
    if (!CAN_EDIT) {
      return;
    }
    setModalState({ open: true, mode: 'create' });
  };

  const handleOpenEdit = (project: Project) => {
    if (!CAN_EDIT) {
      return;
    }
    setModalState({ open: true, mode: 'edit', project });
  };

  const handleCloseModal = () => {
    setModalState((prev) => ({ ...prev, open: false }));
  };

  const handleSelectProject = (project: Project) => {
    setSelectedProject(project);
  };

  const handleCloseDetailModal = useCallback(() => {
    setSelectedProject(null);
  }, []);

  const handleSaveProject = (values: ProjectFormValues, existingId?: string) => {
    if (!CAN_EDIT) {
      return;
    }
    const saved = createProjectFromValues(values, existingId);
    if (existingId) {
      setProjects((prev) =>
        prev.map((item) => (item.id === existingId ? saved : item)),
      );
      setSelectedProject((prev) => (prev?.id === existingId ? saved : prev));
      return;
    }
    setProjects((prev) => [...prev, saved]);
  };

  const handleDeleteProject = (projectId: string) => {
    if (!CAN_EDIT) {
      return;
    }
    setProjects((prev) => prev.filter((item) => item.id !== projectId));
    setSelectedProject((prev) => (prev?.id === projectId ? null : prev));
  };

  const handleExport = async () => {
    if (!CAN_EDIT) {
      return;
    }
    const snippet = formatProjectsAsTypeScript(projects);
    const copied = await copyToClipboard(snippet);
    if (copied) {
      showToast('Copied');
    } else {
      showToast('Copy failed', true);
    }
  };

  const handleReset = () => {
    if (!CAN_EDIT) {
      return;
    }
    setProjects(initialProjects);
    setSelectedProject(null);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen w-full overflow-x-clip">
        <motion.div
          aria-hidden="true"
          style={{ scaleX }}
          className="fixed top-0 left-0 right-0 z-50 h-[2px] origin-left bg-[#1E4D3B] pointer-events-none"
        />

        <div className="max-w-5xl mx-auto px-5 sm:px-8 py-14 sm:py-20">
          <Header profile={PROFILE_INFO} />

          <main className="mt-12">
            <section
              aria-label="Projects"
              className="grid grid-cols-1 md:grid-cols-2 gap-7"
            >
              <AnimatePresence mode="popLayout">
                {projects.map((project, index) => (
                  <motion.div
                    key={project.id}
                    layout
                    exit={{
                      opacity: 0,
                      scale: 0.96,
                      transition: { duration: 0.22, ease: EDITORIAL_EASE },
                    }}
                    transition={{
                      layout: { duration: 0.35, ease: EDITORIAL_EASE },
                    }}
                    className="h-full min-w-0"
                  >
                    <ProjectCard
                      project={project}
                      index={index}
                      isEditMode={effectiveEditMode}
                      onSelect={handleSelectProject}
                      onEdit={handleOpenEdit}
                      onDelete={handleDeleteProject}
                    />
                  </motion.div>
                ))}

                {CAN_EDIT && LazyAddProjectCard && (effectiveEditMode || projects.length === 0) && (
                  <motion.div
                    key="add-project-card"
                    layout
                    exit={{
                      opacity: 0,
                      scale: 0.96,
                      transition: { duration: 0.22, ease: EDITORIAL_EASE },
                    }}
                    transition={{
                      layout: { duration: 0.35, ease: EDITORIAL_EASE },
                    }}
                    className="h-full min-w-0"
                  >
                    <Suspense fallback={null}>
                      <LazyAddProjectCard
                        onClick={handleOpenCreate}
                        delayIndex={projects.length}
                      />
                    </Suspense>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          </main>

          {CAN_EDIT && LazyFooter && (
            <Suspense fallback={null}>
              <LazyFooter
                canEdit={CAN_EDIT}
                isEditMode={effectiveEditMode}
                onToggleEditMode={toggleEditMode}
                onExport={handleExport}
                onReset={handleReset}
              />
            </Suspense>
          )}
        </div>

        <ProjectDetailModal
          project={selectedProject}
          onClose={handleCloseDetailModal}
        />

        {CAN_EDIT && LazyProjectModal && (
          <Suspense fallback={null}>
            <LazyProjectModal
              isOpen={modalState.open}
              mode={modalState.mode}
              initialProject={modalState.project}
              onClose={handleCloseModal}
              onSubmit={handleSaveProject}
            />
          </Suspense>
        )}

        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
              role="status"
              aria-live="polite"
              className={`fixed bottom-5 right-5 z-50 rounded-xl px-4 py-2.5 text-xs font-medium text-[#FCFBFA] shadow-[0_12px_28px_rgba(24,26,25,0.2)] flex items-center gap-2 ${
                toast.isError ? 'bg-[#9E3B33]' : 'bg-[#181A19]'
              }`}
            >
              {!toast.isError && (
                <Check className="w-3.5 h-3.5 text-[#E9F1EC] shrink-0" aria-hidden="true" />
              )}
              <span>{toast.message}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
