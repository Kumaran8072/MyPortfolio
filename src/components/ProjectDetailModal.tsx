import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, ChevronLeft, ChevronRight, Github, X } from 'lucide-react';
import type { Project } from '../types/project';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import {
  getStatusBadgeClass,
  getStatusLabel,
  splitFeatureItem,
} from '../utils/projectUtils';
import { getSafeHttpUrl, getSafeImageSrc } from '../utils/safe';
import { PlaceholderFrame } from './ProjectCard';

const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

interface ProjectDetailModalProps {
  project: Project | null;
  onClose: () => void;
}

export function ProjectDetailModal({ project, onClose }: ProjectDetailModalProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [failedScreenshotIndices, setFailedScreenshotIndices] = useState<Set<number>>(
    () => new Set(),
  );
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useBodyScrollLock(Boolean(project));

  const safeLiveUrl = getSafeHttpUrl(project?.liveUrl);
  const safeGithubUrl = getSafeHttpUrl(project?.githubUrl);
  const safeCoverSrc = getSafeImageSrc(project?.imageUrl);

  const safeScreenshots = useMemo(() => {
    if (!project?.screenshots) {
      return [];
    }
    return project.screenshots
      .map((item) => getSafeImageSrc(item))
      .filter((item): item is string => item !== null);
  }, [project?.screenshots]);

  const screenshotCount = safeScreenshots.length;

  useEffect(() => {
    setImageFailed(false);
  }, [project?.imageUrl]);

  useEffect(() => {
    setLightboxIndex(null);
    setFailedScreenshotIndices(new Set());
  }, [project?.id]);

  const markScreenshotFailed = useCallback((index: number) => {
    setFailedScreenshotIndices((prev) => {
      if (prev.has(index)) {
        return prev;
      }
      const next = new Set(prev);
      next.add(index);
      return next;
    });
  }, []);

  const handleCloseLightbox = useCallback(() => {
    setLightboxIndex(null);
  }, []);

  const handlePrevScreenshot = useCallback(() => {
    if (screenshotCount < 2) {
      return;
    }
    setLightboxIndex((prev) =>
      prev === null ? 0 : (prev - 1 + screenshotCount) % screenshotCount,
    );
  }, [screenshotCount]);

  const handleNextScreenshot = useCallback(() => {
    if (screenshotCount < 2) {
      return;
    }
    setLightboxIndex((prev) =>
      prev === null ? 0 : (prev + 1) % screenshotCount,
    );
  }, [screenshotCount]);

  useEffect(() => {
    if (!project) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (lightboxIndex !== null) {
        if (event.key === 'Escape') {
          event.stopPropagation();
          setLightboxIndex(null);
          return;
        }
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          handlePrevScreenshot();
          return;
        }
        if (event.key === 'ArrowRight') {
          event.preventDefault();
          handleNextScreenshot();
          return;
        }
        return;
      }

      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [project, lightboxIndex, onClose, handlePrevScreenshot, handleNextScreenshot]);

  const showImage = Boolean(safeCoverSrc) && !imageFailed;
  const hasLinks = Boolean(safeLiveUrl || safeGithubUrl);
  const activeScreenshot =
    lightboxIndex !== null && lightboxIndex < screenshotCount
      ? safeScreenshots[lightboxIndex]
      : null;
  const isActiveScreenshotFailed =
    lightboxIndex !== null && failedScreenshotIndices.has(lightboxIndex);

  return (
    <>
      <AnimatePresence>
        {project && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-detail-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={onClose}
              className="absolute inset-0 bg-[#181A19]/40 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
              className="relative z-10 max-w-2xl w-full max-h-[88vh] overflow-y-auto rounded-2xl bg-[#FCFBFA] border border-[#DDD8CE] p-6 sm:p-8 shadow-2xl"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-[#EDEAE4] border border-[#E2DDD4]">
                {showImage && safeCoverSrc ? (
                  <img
                    src={safeCoverSrc}
                    alt={project.title}
                    referrerPolicy="no-referrer"
                    onError={() => {
                      if (!imageFailed) {
                        setImageFailed(true);
                      }
                    }}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <PlaceholderFrame />
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close project details"
                  className="absolute top-3 right-3 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-[#FCFBFA]/92 backdrop-blur-xs border border-[#DDD8CE] text-[#555956] hover:text-[#181A19] hover:border-[#BFB8AA] shadow-[0_2px_8px_rgba(24,26,25,0.06)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/40"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3 min-w-0">
                <h2
                  id="project-detail-title"
                  className="min-w-0 break-words text-2xl sm:text-3xl font-semibold tracking-tight text-[#181A19]"
                >
                  {project.title}
                </h2>
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${getStatusBadgeClass(project.status)}`}
                >
                  {getStatusLabel(project.status)}
                </span>
              </div>

              <p className="mt-2 text-sm text-[#555956] break-words">
                <span>{project.role}</span>
                {project.timeline && (
                  <>
                    <span className="mx-2 text-[#828682]" aria-hidden="true">
                      ·
                    </span>
                    <span>{project.timeline}</span>
                  </>
                )}
              </p>

              {(hasLinks || project.deploymentNote) && (
                <div className="mt-5">
                  {hasLinks && (
                    <div className="flex flex-wrap items-center gap-2.5">
                      {safeLiveUrl && (
                        <a
                          href={safeLiveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E4D3B] hover:bg-[#15382B] px-4 py-2.5 text-sm font-medium text-[#FCFBFA] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCFBFA]"
                        >
                          <span>Live Link</span>
                          <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                        </a>
                      )}
                      {safeGithubUrl && (
                        <a
                          href={safeGithubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#DDD8CE] bg-[#FCFBFA] hover:border-[#BFB8AA] hover:bg-[#F5F3EF] px-4 py-2.5 text-sm font-medium text-[#181A19] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCFBFA]"
                        >
                          <Github className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>GitHub</span>
                        </a>
                      )}
                    </div>
                  )}
                  {project.deploymentNote && (
                    <p className="mt-2 text-xs leading-relaxed text-[#828682] break-words">
                      {project.deploymentNote}
                    </p>
                  )}
                </div>
              )}

              <div className="mt-7 space-y-6">
                <section>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#828682]">
                    Overview
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#555956] break-words">
                    {project.fullDescription}
                  </p>
                </section>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <section className="rounded-xl bg-[#F5F3EF] border border-[#E2DDD4] p-4 min-w-0">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#828682]">
                      Problem
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#555956] break-words">
                      {project.problem}
                    </p>
                  </section>
                  <section className="rounded-xl bg-[#F5F3EF] border border-[#E2DDD4] p-4 min-w-0">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#828682]">
                      Solution
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#555956] break-words">
                      {project.solution}
                    </p>
                  </section>
                </div>

                {project.features.length > 0 && (
                  <section>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#828682]">
                      Key Features
                    </h3>
                    <ul className="mt-2.5 space-y-2">
                      {project.features.map((feature, idx) => {
                        const parts = splitFeatureItem(feature);
                        return (
                          <li
                            key={`${project.id}-feature-${idx}`}
                            className="flex items-start gap-2.5 text-sm leading-relaxed text-[#555956]"
                          >
                            <span
                              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1E4D3B]"
                              aria-hidden="true"
                            />
                            <span className="min-w-0 break-words">
                              {parts.lead ? (
                                <>
                                  <strong className="font-semibold text-[#181A19]">
                                    {parts.lead}
                                  </strong>{' '}
                                  {parts.body}
                                </>
                              ) : (
                                parts.body
                              )}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                )}

                {screenshotCount > 0 && (
                  <section>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#828682]">
                      Screenshots
                    </h3>
                    <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {safeScreenshots.map((src, idx) => {
                        const shotFailed = failedScreenshotIndices.has(idx);
                        return (
                          <button
                            key={`${project.id}-shot-${idx}`}
                            type="button"
                            onClick={() => setLightboxIndex(idx)}
                            aria-label={`View screenshot ${idx + 1} of ${screenshotCount}`}
                            className="group relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-[#DDD8CE] bg-[#EDEAE4] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCFBFA]"
                          >
                            {shotFailed ? (
                              <PlaceholderFrame />
                            ) : (
                              <img
                                src={src}
                                alt={`${project.title} screenshot ${idx + 1}`}
                                referrerPolicy="no-referrer"
                                onError={() => markScreenshotFailed(idx)}
                                className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02]"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {project.techStack.length > 0 && (
                  <section>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#828682]">
                      Tech Stack
                    </h3>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {project.techStack.map((tech) => (
                        <span
                          key={`${project.id}-tech-${tech}`}
                          className="inline-flex items-center rounded-lg bg-[#E9F1EC] px-3 py-1.5 text-xs font-medium text-[#1E4D3B]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </section>
                )}

                {project.impact && (
                  <section className="rounded-xl bg-[#F5F3EF] border border-[#E2DDD4] p-4 min-w-0">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#828682]">
                      Engineering &amp; Impact
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#555956] break-words">
                      {project.impact}
                    </p>
                  </section>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {project && activeScreenshot !== null && lightboxIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
            onClick={handleCloseLightbox}
            role="dialog"
            aria-modal="true"
            aria-label={`${project.title} screenshot viewer`}
            className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-[#181A19]/90 backdrop-blur-sm p-4 sm:p-6"
          >
            <div
              onClick={(event) => event.stopPropagation()}
              className="absolute top-4 left-4 right-4 sm:top-6 sm:left-6 sm:right-6 flex items-center justify-between"
            >
              <span className="rounded-full bg-[#181A19]/70 border border-white/15 px-3 py-1 text-xs font-medium tabular-nums text-[#FCFBFA]">
                {lightboxIndex + 1} / {screenshotCount}
              </span>
              <button
                type="button"
                onClick={handleCloseLightbox}
                aria-label="Close screenshot viewer"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#181A19]/70 border border-white/15 text-[#FCFBFA] hover:bg-white/15 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {screenshotCount > 1 && (
              <>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    handlePrevScreenshot();
                  }}
                  aria-label="Previous screenshot"
                  className="hidden sm:flex absolute left-6 top-1/2 -translate-y-1/2 z-10 h-10 w-10 items-center justify-center rounded-full bg-[#181A19]/70 border border-white/15 text-[#FCFBFA] hover:bg-white/15 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    handleNextScreenshot();
                  }}
                  aria-label="Next screenshot"
                  className="hidden sm:flex absolute right-6 top-1/2 -translate-y-1/2 z-10 h-10 w-10 items-center justify-center rounded-full bg-[#181A19]/70 border border-white/15 text-[#FCFBFA] hover:bg-white/15 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  <ChevronRight className="w-5 h-5" aria-hidden="true" />
                </button>
              </>
            )}

            {isActiveScreenshotFailed ? (
              <div
                onClick={(event) => event.stopPropagation()}
                className="w-full max-w-lg aspect-[16/10] overflow-hidden rounded-xl border border-white/15 bg-[#EDEAE4] shadow-2xl"
              >
                <PlaceholderFrame />
              </div>
            ) : (
              <motion.img
                key={lightboxIndex}
                src={activeScreenshot}
                alt={`${project.title} screenshot ${lightboxIndex + 1}`}
                referrerPolicy="no-referrer"
                onError={() => markScreenshotFailed(lightboxIndex)}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
                onClick={(event) => event.stopPropagation()}
                className="max-h-[85vh] max-w-[92vw] object-contain rounded-xl shadow-2xl"
              />
            )}

            {screenshotCount > 1 && (
              <div
                onClick={(event) => event.stopPropagation()}
                className="sm:hidden mt-5 flex items-center gap-3"
              >
                <button
                  type="button"
                  onClick={handlePrevScreenshot}
                  aria-label="Previous screenshot"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[#181A19]/75 border border-white/15 text-[#FCFBFA] hover:bg-white/15 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleNextScreenshot}
                  aria-label="Next screenshot"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[#181A19]/75 border border-white/15 text-[#FCFBFA] hover:bg-white/15 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  <ChevronRight className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
