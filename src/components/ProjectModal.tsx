import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent, FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, ImagePlus, X } from 'lucide-react';
import type { Project, ProjectFormValues, ProjectStatus } from '../types/project';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { compressImage } from '../utils/image';
import { validateProjectForm } from '../utils/projectUtils';
import { getSafeImageSrc } from '../utils/safe';

const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;
const MAX_SCREENSHOTS = 6;
const ACCEPTED_IMAGE_TYPES = 'image/png,image/jpeg,image/webp';

interface ProjectModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialProject?: Project;
  onClose: () => void;
  onSubmit: (values: ProjectFormValues, existingId?: string) => void;
}

const EMPTY_VALUES: ProjectFormValues = {
  title: '',
  status: 'live',
  role: '',
  timeline: '',
  shortDescription: '',
  fullDescription: '',
  problem: '',
  solution: '',
  featuresText: '',
  techStackText: '',
  impact: '',
  deploymentNote: '',
  liveUrl: '',
  githubUrl: '',
  imageUrl: '',
  screenshots: [],
};

const INPUT_CLASS =
  'w-full rounded-xl border border-[#DDD8CE] bg-[#F5F3EF]/60 px-3.5 py-2.5 text-sm text-[#181A19] placeholder:text-[#828682]/80 focus:border-[#1E4D3B] focus:outline-none focus:ring-2 focus:ring-[#1E4D3B]/20 transition-colors';

function toFormValues(project?: Project): ProjectFormValues {
  if (!project) {
    return { ...EMPTY_VALUES, screenshots: [] };
  }
  const safeCover = getSafeImageSrc(project.imageUrl) ?? '';
  const safeShots = (project.screenshots ?? [])
    .map((item) => getSafeImageSrc(item))
    .filter((item): item is string => item !== null);

  return {
    title: project.title,
    status: project.status,
    role: project.role,
    timeline: project.timeline ?? '',
    shortDescription: project.shortDescription,
    fullDescription: project.fullDescription,
    problem: project.problem,
    solution: project.solution,
    featuresText: project.features.join('\n'),
    techStackText: project.techStack.join(', '),
    impact: project.impact ?? '',
    deploymentNote: project.deploymentNote ?? '',
    liveUrl: project.liveUrl ?? '',
    githubUrl: project.githubUrl ?? '',
    imageUrl: safeCover,
    screenshots: safeShots,
  };
}

export function ProjectModal({
  isOpen,
  mode,
  initialProject,
  onClose,
  onSubmit,
}: ProjectModalProps) {
  const [values, setValues] = useState<ProjectFormValues>(() => toFormValues(initialProject));
  const [errors, setErrors] = useState<Partial<Record<keyof ProjectFormValues, string>>>({});
  const [isDragging, setIsDragging] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isDraggingScreenshots, setIsDraggingScreenshots] = useState(false);
  const [isCompressingScreenshots, setIsCompressingScreenshots] = useState(false);
  const [screenshotNotice, setScreenshotNotice] = useState<string | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const screenshotInputRef = useRef<HTMLInputElement | null>(null);
  const requestTokenRef = useRef(0);

  const isProcessing = isCompressing || isCompressingScreenshots;

  useBodyScrollLock(isOpen);

  useEffect(() => {
    requestTokenRef.current += 1;
    if (!isOpen) {
      setIsCompressing(false);
      setIsCompressingScreenshots(false);
      return;
    }
    setValues(toFormValues(initialProject));
    setErrors({});
    setIsDragging(false);
    setIsCompressing(false);
    setIsDraggingScreenshots(false);
    setIsCompressingScreenshots(false);
    setScreenshotNotice(null);
    const frame = window.requestAnimationFrame(() => {
      titleInputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isOpen, initialProject]);

  useEffect(() => {
    return () => {
      requestTokenRef.current += 1;
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isProcessing) {
          event.preventDefault();
          return;
        }
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isProcessing, onClose]);

  const handleRequestClose = () => {
    if (isProcessing) {
      return;
    }
    onClose();
  };

  const updateField = <K extends keyof ProjectFormValues>(
    key: K,
    value: ProjectFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const processFile = async (file: File) => {
    const token = requestTokenRef.current;
    setIsCompressing(true);
    setErrors((prev) => {
      const next = { ...prev };
      delete next.imageUrl;
      return next;
    });
    try {
      const dataUrl = await compressImage(file);
      if (requestTokenRef.current !== token) {
        return;
      }
      updateField('imageUrl', dataUrl);
    } catch (error) {
      if (requestTokenRef.current !== token) {
        return;
      }
      const message = error instanceof Error ? error.message : 'Invalid image file';
      setErrors((prev) => ({ ...prev, imageUrl: message }));
    } finally {
      if (requestTokenRef.current === token) {
        setIsCompressing(false);
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const processScreenshotFiles = async (fileList: FileList) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) {
      return;
    }

    const remainingSlots = MAX_SCREENSHOTS - values.screenshots.length;
    if (remainingSlots <= 0) {
      setScreenshotNotice(`Maximum ${MAX_SCREENSHOTS} screenshots per project.`);
      if (screenshotInputRef.current) {
        screenshotInputRef.current.value = '';
      }
      return;
    }

    const exceededLimit = incoming.length > remainingSlots;
    const filesToProcess = incoming.slice(0, remainingSlots);
    const token = requestTokenRef.current;

    setIsCompressingScreenshots(true);
    setScreenshotNotice(null);

    try {
      const results = await Promise.allSettled(
        filesToProcess.map((file) =>
          compressImage(file, { maxWidth: 880, quality: 0.72 }),
        ),
      );

      if (requestTokenRef.current !== token) {
        return;
      }

      const added: string[] = [];
      let firstError: string | null = null;

      for (const result of results) {
        if (result.status === 'fulfilled') {
          added.push(result.value);
        } else if (!firstError) {
          firstError =
            result.reason instanceof Error
              ? result.reason.message
              : 'One or more images could not be processed.';
        }
      }

      if (added.length > 0) {
        setValues((prev) => ({
          ...prev,
          screenshots: [...prev.screenshots, ...added].slice(0, MAX_SCREENSHOTS),
        }));
      }

      const notices: string[] = [];
      if (exceededLimit) {
        notices.push(`Maximum ${MAX_SCREENSHOTS} screenshots per project.`);
      }
      if (firstError) {
        notices.push(firstError);
      }
      if (notices.length > 0) {
        setScreenshotNotice(notices.join(' '));
      }
    } finally {
      if (requestTokenRef.current === token) {
        setIsCompressingScreenshots(false);
      }
      if (screenshotInputRef.current) {
        screenshotInputRef.current.value = '';
      }
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleOpenPicker = () => {
    fileInputRef.current?.click();
  };

  const handleScreenshotFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      void processScreenshotFiles(event.target.files);
    }
  };

  const handleScreenshotDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDraggingScreenshots(true);
  };

  const handleScreenshotDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDraggingScreenshots(false);
  };

  const handleScreenshotDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDraggingScreenshots(false);
    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      void processScreenshotFiles(event.dataTransfer.files);
    }
  };

  const handleOpenScreenshotPicker = () => {
    screenshotInputRef.current?.click();
  };

  const handleMoveScreenshot = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= values.screenshots.length) {
      return;
    }
    setValues((prev) => {
      const next = [...prev.screenshots];
      const current = next[index];
      next[index] = next[targetIndex];
      next[targetIndex] = current;
      return { ...prev, screenshots: next };
    });
  };

  const handleRemoveScreenshot = (index: number) => {
    setValues((prev) => ({
      ...prev,
      screenshots: prev.screenshots.filter((_, idx) => idx !== index),
    }));
    setScreenshotNotice(null);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isProcessing) {
      return;
    }
    const validation = validateProjectForm(values);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    onSubmit(values, mode === 'edit' ? initialProject?.id : undefined);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={handleRequestClose}
            className="absolute inset-0 bg-[#181A19]/40 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
            className="relative z-10 max-w-2xl w-full max-h-[88vh] overflow-y-auto rounded-2xl bg-[#FCFBFA] border border-[#DDD8CE] p-6 sm:p-8 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4">
              <h2
                id="project-modal-title"
                className="font-display text-2xl font-medium tracking-tight text-[#181A19]"
              >
                {mode === 'edit' ? 'Edit Project' : 'New Project'}
              </h2>
              <button
                type="button"
                onClick={handleRequestClose}
                disabled={isProcessing}
                aria-label="Close"
                className="rounded-lg p-1.5 text-[#828682] hover:text-[#181A19] hover:bg-[#EDEAE4] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/40"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="project-title"
                    className="block text-[13px] font-medium text-[#181A19] mb-1.5"
                  >
                    Title
                  </label>
                  <input
                    ref={titleInputRef}
                    id="project-title"
                    type="text"
                    maxLength={60}
                    value={values.title}
                    onChange={(event) => updateField('title', event.target.value)}
                    className={INPUT_CLASS}
                  />
                  {errors.title && (
                    <p className="mt-1.5 text-xs text-[#9E3B33]">{errors.title}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="project-status"
                    className="block text-[13px] font-medium text-[#181A19] mb-1.5"
                  >
                    Status
                  </label>
                  <select
                    id="project-status"
                    value={values.status}
                    onChange={(event) =>
                      updateField('status', event.target.value as ProjectStatus)
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="live">Live</option>
                    <option value="not-deployed">Not Deployed</option>
                    <option value="in-progress">In Progress</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="project-role"
                    className="block text-[13px] font-medium text-[#181A19] mb-1.5"
                  >
                    Role
                  </label>
                  <input
                    id="project-role"
                    type="text"
                    value={values.role}
                    onChange={(event) => updateField('role', event.target.value)}
                    placeholder="Solo Developer"
                    className={INPUT_CLASS}
                  />
                  {errors.role && (
                    <p className="mt-1.5 text-xs text-[#9E3B33]">{errors.role}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="project-timeline"
                    className="block text-[13px] font-medium text-[#181A19] mb-1.5"
                  >
                    Timeline <span className="text-[#828682] font-normal">(optional)</span>
                  </label>
                  <input
                    id="project-timeline"
                    type="text"
                    value={values.timeline}
                    onChange={(event) => updateField('timeline', event.target.value)}
                    placeholder="e.g., 2025"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="project-short-description"
                    className="block text-[13px] font-medium text-[#181A19]"
                  >
                    Short Summary
                  </label>
                  <span className="text-xs tabular-nums text-[#828682]">
                    {values.shortDescription.length}/160
                  </span>
                </div>
                <textarea
                  id="project-short-description"
                  rows={2}
                  maxLength={160}
                  value={values.shortDescription}
                  onChange={(event) => updateField('shortDescription', event.target.value)}
                  className={`${INPUT_CLASS} resize-none`}
                />
                {errors.shortDescription && (
                  <p className="mt-1.5 text-xs text-[#9E3B33]">{errors.shortDescription}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="project-overview"
                  className="block text-[13px] font-medium text-[#181A19] mb-1.5"
                >
                  Overview
                </label>
                <textarea
                  id="project-overview"
                  rows={3}
                  value={values.fullDescription}
                  onChange={(event) => updateField('fullDescription', event.target.value)}
                  className={`${INPUT_CLASS} resize-y`}
                />
                {errors.fullDescription && (
                  <p className="mt-1.5 text-xs text-[#9E3B33]">{errors.fullDescription}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="project-problem"
                    className="block text-[13px] font-medium text-[#181A19] mb-1.5"
                  >
                    Problem
                  </label>
                  <textarea
                    id="project-problem"
                    rows={3}
                    value={values.problem}
                    onChange={(event) => updateField('problem', event.target.value)}
                    className={`${INPUT_CLASS} resize-y`}
                  />
                  {errors.problem && (
                    <p className="mt-1.5 text-xs text-[#9E3B33]">{errors.problem}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="project-solution"
                    className="block text-[13px] font-medium text-[#181A19] mb-1.5"
                  >
                    Solution
                  </label>
                  <textarea
                    id="project-solution"
                    rows={3}
                    value={values.solution}
                    onChange={(event) => updateField('solution', event.target.value)}
                    className={`${INPUT_CLASS} resize-y`}
                  />
                  {errors.solution && (
                    <p className="mt-1.5 text-xs text-[#9E3B33]">{errors.solution}</p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="project-features"
                  className="block text-[13px] font-medium text-[#181A19] mb-1.5"
                >
                  Key Features{' '}
                  <span className="text-[#828682] font-normal">(one per line)</span>
                </label>
                <textarea
                  id="project-features"
                  rows={4}
                  value={values.featuresText}
                  onChange={(event) => updateField('featuresText', event.target.value)}
                  placeholder="Feature Name: Brief description"
                  className={`${INPUT_CLASS} resize-y`}
                />
              </div>

              <div>
                <label
                  htmlFor="project-tech-stack"
                  className="block text-[13px] font-medium text-[#181A19] mb-1.5"
                >
                  Tech Stack{' '}
                  <span className="text-[#828682] font-normal">(comma-separated)</span>
                </label>
                <input
                  id="project-tech-stack"
                  type="text"
                  value={values.techStackText}
                  onChange={(event) => updateField('techStackText', event.target.value)}
                  placeholder="React, TypeScript, Tailwind CSS"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label
                  htmlFor="project-impact"
                  className="block text-[13px] font-medium text-[#181A19] mb-1.5"
                >
                  Engineering &amp; Impact{' '}
                  <span className="text-[#828682] font-normal">(optional)</span>
                </label>
                <textarea
                  id="project-impact"
                  rows={2}
                  value={values.impact}
                  onChange={(event) => updateField('impact', event.target.value)}
                  className={`${INPUT_CLASS} resize-y`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="project-live-url"
                    className="block text-[13px] font-medium text-[#181A19] mb-1.5"
                  >
                    Live Link <span className="text-[#828682] font-normal">(optional)</span>
                  </label>
                  <input
                    id="project-live-url"
                    type="text"
                    inputMode="url"
                    value={values.liveUrl}
                    onChange={(event) => updateField('liveUrl', event.target.value)}
                    placeholder="app.vercel.app"
                    className={INPUT_CLASS}
                  />
                  {errors.liveUrl && (
                    <p className="mt-1.5 text-xs text-[#9E3B33]">{errors.liveUrl}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="project-github-url"
                    className="block text-[13px] font-medium text-[#181A19] mb-1.5"
                  >
                    GitHub Link <span className="text-[#828682] font-normal">(optional)</span>
                  </label>
                  <input
                    id="project-github-url"
                    type="text"
                    inputMode="url"
                    value={values.githubUrl}
                    onChange={(event) => updateField('githubUrl', event.target.value)}
                    placeholder="github.com/username/repo"
                    className={INPUT_CLASS}
                  />
                  {errors.githubUrl && (
                    <p className="mt-1.5 text-xs text-[#9E3B33]">{errors.githubUrl}</p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="project-deployment-note"
                  className="block text-[13px] font-medium text-[#181A19] mb-1.5"
                >
                  Deployment Note{' '}
                  <span className="text-[#828682] font-normal">(optional)</span>
                </label>
                <input
                  id="project-deployment-note"
                  type="text"
                  value={values.deploymentNote}
                  onChange={(event) => updateField('deploymentNote', event.target.value)}
                  placeholder="e.g., Built and tested locally — source available on GitHub."
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label
                  htmlFor="project-thumbnail-input"
                  className="block text-[13px] font-medium text-[#181A19] mb-1.5"
                >
                  Cover Thumbnail <span className="text-[#828682] font-normal">(optional)</span>
                </label>

                <input
                  ref={fileInputRef}
                  id="project-thumbnail-input"
                  type="file"
                  accept={ACCEPTED_IMAGE_TYPES}
                  onChange={handleFileChange}
                  className="sr-only"
                />

                {values.imageUrl ? (
                  <div className="space-y-2.5">
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-[#DDD8CE] bg-[#EDEAE4]">
                      <img
                        src={values.imageUrl}
                        alt="Cover thumbnail"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleOpenPicker}
                        disabled={isProcessing}
                        className="rounded-lg border border-[#DDD8CE] bg-[#FCFBFA] px-3 py-1.5 text-xs font-medium text-[#181A19] hover:border-[#BFB8AA] disabled:opacity-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/40"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={() => updateField('imageUrl', '')}
                        disabled={isProcessing}
                        className="rounded-lg border border-[#DDD8CE] bg-[#FCFBFA] px-3 py-1.5 text-xs font-medium text-[#9E3B33] hover:border-[#9E3B33]/50 disabled:opacity-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E3B33]/40"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={`rounded-xl border-2 border-dashed transition-colors ${
                      isDragging
                        ? 'border-[#1E4D3B] bg-[#E9F1EC]/50'
                        : 'border-[#CEC8BC] bg-[#F5F3EF]/60 hover:border-[#1E4D3B]/70'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={handleOpenPicker}
                      disabled={isCompressing}
                      className="flex w-full flex-col items-center justify-center gap-2 py-7 text-center cursor-pointer disabled:cursor-wait rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/40"
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E9F1EC] text-[#1E4D3B]">
                        <ImagePlus className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-medium text-[#555956]">
                        {isCompressing ? 'Processing...' : 'Upload'}
                      </span>
                    </button>
                  </div>
                )}

                {errors.imageUrl && (
                  <p className="mt-1.5 text-xs text-[#9E3B33]">{errors.imageUrl}</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="project-screenshots-input"
                    className="block text-[13px] font-medium text-[#181A19]"
                  >
                    Screenshots <span className="text-[#828682] font-normal">(optional)</span>
                  </label>
                  <span className="text-xs tabular-nums text-[#828682]">
                    {values.screenshots.length}/{MAX_SCREENSHOTS}
                  </span>
                </div>

                <input
                  ref={screenshotInputRef}
                  id="project-screenshots-input"
                  type="file"
                  accept={ACCEPTED_IMAGE_TYPES}
                  multiple
                  onChange={handleScreenshotFileChange}
                  className="sr-only"
                />

                {values.screenshots.length < MAX_SCREENSHOTS && (
                  <div
                    onDragOver={handleScreenshotDragOver}
                    onDragLeave={handleScreenshotDragLeave}
                    onDrop={handleScreenshotDrop}
                    className={`rounded-xl border-2 border-dashed transition-colors ${
                      isDraggingScreenshots
                        ? 'border-[#1E4D3B] bg-[#E9F1EC]/50'
                        : 'border-[#CEC8BC] bg-[#F5F3EF]/60 hover:border-[#1E4D3B]/70'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={handleOpenScreenshotPicker}
                      disabled={isCompressingScreenshots}
                      className="flex w-full flex-col items-center justify-center gap-2 py-5 text-center cursor-pointer disabled:cursor-wait rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/40"
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E9F1EC] text-[#1E4D3B]">
                        <ImagePlus className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-medium text-[#555956]">
                        {isCompressingScreenshots ? 'Processing...' : 'Add screenshots'}
                      </span>
                    </button>
                  </div>
                )}

                {values.screenshots.length > 0 && (
                  <div
                    className={`grid grid-cols-2 sm:grid-cols-3 gap-2.5 ${
                      values.screenshots.length < MAX_SCREENSHOTS ? 'mt-3' : ''
                    }`}
                  >
                    {values.screenshots.map((src, index) => (
                      <div
                        key={`screenshot-thumb-${index}`}
                        className="relative aspect-[16/10] w-full overflow-hidden rounded-lg border border-[#DDD8CE] bg-[#EDEAE4]"
                      >
                        <img
                          src={src}
                          alt={`Screenshot ${index + 1}`}
                          className="h-full w-full object-cover"
                        />

                        <button
                          type="button"
                          onClick={() => handleRemoveScreenshot(index)}
                          aria-label={`Remove screenshot ${index + 1}`}
                          className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#FCFBFA]/92 backdrop-blur-xs border border-[#DDD8CE] text-[#9E3B33] hover:border-[#9E3B33]/50 shadow-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E3B33]/40"
                        >
                          <X className="w-3 h-3" aria-hidden="true" />
                        </button>

                        <div className="absolute bottom-1.5 left-1.5 flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveScreenshot(index, -1)}
                            disabled={index === 0}
                            aria-label={`Move screenshot ${index + 1} left`}
                            className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FCFBFA]/92 backdrop-blur-xs border border-[#DDD8CE] text-[#555956] hover:text-[#181A19] disabled:opacity-35 disabled:cursor-not-allowed shadow-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/40"
                          >
                            <ChevronLeft className="w-3 h-3" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveScreenshot(index, 1)}
                            disabled={index === values.screenshots.length - 1}
                            aria-label={`Move screenshot ${index + 1} right`}
                            className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FCFBFA]/92 backdrop-blur-xs border border-[#DDD8CE] text-[#555956] hover:text-[#181A19] disabled:opacity-35 disabled:cursor-not-allowed shadow-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/40"
                          >
                            <ChevronRight className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {screenshotNotice && (
                  <p className="mt-1.5 text-xs text-[#9E3B33]">{screenshotNotice}</p>
                )}
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={handleRequestClose}
                  disabled={isProcessing}
                  className="rounded-xl px-4 py-2.5 text-sm font-medium text-[#555956] hover:text-[#181A19] hover:bg-[#EDEAE4] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/40"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="rounded-xl px-5 py-2.5 text-sm font-medium text-white bg-[#1E4D3B] hover:bg-[#15382B] disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCFBFA]"
                >
                  Save
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
