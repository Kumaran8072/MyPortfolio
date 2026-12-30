import { useEffect, useState } from 'react';
import type {
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from 'react';
import { motion, useMotionTemplate, useMotionValue } from 'framer-motion';
import { ArrowUpRight, Pencil, Trash2 } from 'lucide-react';
import type { Project } from '../types/project';
import { getStatusBadgeClass, getStatusLabel } from '../utils/projectUtils';
import { getSafeHostname, getSafeHttpUrl, getSafeImageSrc } from '../utils/safe';

const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

interface ProjectCardProps {
  project: Project;
  index: number;
  isEditMode: boolean;
  onSelect: (project: Project) => void;
  onEdit: (project: Project) => void;
  onDelete: (projectId: string) => void;
}

export function PlaceholderFrame() {
  return (
    <svg
      viewBox="0 0 320 200"
      className="h-full w-full"
      fill="none"
      aria-hidden="true"
    >
      <rect width="320" height="200" fill="#EDEAE4" />
      <rect
        x="48"
        y="34"
        width="224"
        height="132"
        rx="8"
        stroke="#D6D0C5"
        strokeWidth="1.25"
      />
      <path d="M48 56H272" stroke="#D6D0C5" strokeWidth="1.25" />
      <circle cx="62" cy="45" r="2.2" fill="#D6D0C5" />
      <circle cx="71" cy="45" r="2.2" fill="#D6D0C5" />
      <circle cx="80" cy="45" r="2.2" fill="#D6D0C5" />
      <rect x="68" y="76" width="84" height="68" rx="4" stroke="#D6D0C5" strokeWidth="1.25" />
      <path d="M172 86H250" stroke="#D6D0C5" strokeWidth="1.25" strokeLinecap="round" />
      <path d="M172 104H234" stroke="#D6D0C5" strokeWidth="1.25" strokeLinecap="round" />
      <path d="M172 122H242" stroke="#D6D0C5" strokeWidth="1.25" strokeLinecap="round" />
      <rect x="172" y="136" width="44" height="8" rx="4" stroke="#D6D0C5" strokeWidth="1.25" />
    </svg>
  );
}

export function ProjectCard({
  project,
  index,
  isEditMode,
  onSelect,
  onEdit,
  onDelete,
}: ProjectCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const mouseX = useMotionValue(-300);
  const mouseY = useMotionValue(-300);
  const sheenBackground = useMotionTemplate`radial-gradient(420px circle at ${mouseX}px ${mouseY}px, rgba(30, 77, 59, 0.045), transparent 72%)`;

  const safeImageSrc = getSafeImageSrc(project.imageUrl);
  const safeLiveUrl = getSafeHttpUrl(project.liveUrl);
  const hostLabel = getSafeHostname(safeLiveUrl ?? undefined);

  useEffect(() => {
    setImageFailed(false);
  }, [project.imageUrl]);

  useEffect(() => {
    if (!isEditMode) {
      setConfirmingDelete(false);
    }
  }, [isEditMode]);

  const showImage = Boolean(safeImageSrc) && !imageFailed;
  const statusLabel = getStatusLabel(project.status);
  const statusBadgeClass = getStatusBadgeClass(project.status);
  const fallbackNote = project.status === 'in-progress' ? 'In progress' : 'Completed locally';

  const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType !== 'mouse') {
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    mouseX.set(event.clientX - rect.left);
    mouseY.set(event.clientY - rect.top);
  };

  const handleCardKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget) {
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect(project);
    }
  };

  const handleEditClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onEdit(project);
  };

  const handleDeletePrompt = (event: ReactMouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    setConfirmingDelete(true);
  };

  const handleConfirmDelete = (event: ReactMouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    setConfirmingDelete(false);
    onDelete(project.id);
  };

  const handleCancelDelete = (event: ReactMouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    setConfirmingDelete(false);
  };

  const handleViewDetailsClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onSelect(project);
  };

  return (
    <motion.article
      role="button"
      tabIndex={0}
      aria-label={`View details for ${project.title}`}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{
        duration: 0.52,
        delay: (index % 2) * 0.08,
        ease: EDITORIAL_EASE,
      }}
      whileHover={{
        y: -4,
        transition: { duration: 0.25, ease: EDITORIAL_EASE },
      }}
      onClick={() => onSelect(project)}
      onKeyDown={handleCardKeyDown}
      onPointerMove={handlePointerMove}
      className="group relative flex flex-col h-full min-w-0 cursor-pointer rounded-2xl bg-[#FCFBFA]/92 backdrop-blur-md border border-[#DDD8CE] hover:border-[#BFB8AA] p-5 sm:p-6 shadow-[0_8px_28px_rgba(24,26,25,0.04)] hover:shadow-[0_18px_38px_rgba(24,26,25,0.08)] transition-[border-color,box-shadow] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F5F3EF]"
    >
      <motion.div
        aria-hidden="true"
        style={{ background: sheenBackground }}
        className="pointer-events-none absolute inset-0 rounded-2xl hidden md:block opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
      />

      <div className="relative z-10 aspect-[16/10] w-full rounded-xl bg-[#EDEAE4] border border-[#E2DDD4] overflow-hidden">
        {showImage && safeImageSrc ? (
          <img
            src={safeImageSrc}
            alt={project.title}
            referrerPolicy="no-referrer"
            onError={() => {
              if (!imageFailed) {
                setImageFailed(true);
              }
            }}
            className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
          />
        ) : (
          <div className="h-full w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]">
            <PlaceholderFrame />
          </div>
        )}

        {isEditMode && (
          <div
            onClick={(event) => event.stopPropagation()}
            className={`absolute top-3 right-3 flex items-center gap-1.5 transition-opacity duration-200 ${
              confirmingDelete
                ? 'opacity-100'
                : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'
            }`}
          >
            {confirmingDelete ? (
              <div
                role="group"
                aria-label="Confirm"
                className="inline-flex items-center gap-2 rounded-full bg-[#FCFBFA]/95 backdrop-blur-xs border border-[#DDD8CE] px-3 py-1 text-xs shadow-[0_4px_12px_rgba(24,26,25,0.08)]"
              >
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="font-semibold text-[#9E3B33] hover:opacity-80 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E3B33]/40 rounded"
                >
                  Yes
                </button>
                <span className="text-[#DDD8CE]" aria-hidden="true">
                  /
                </span>
                <button
                  type="button"
                  onClick={handleCancelDelete}
                  className="font-medium text-[#555956] hover:text-[#181A19] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/40 rounded"
                >
                  No
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleEditClick}
                  aria-label={`Edit ${project.title}`}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FCFBFA]/95 backdrop-blur-xs border border-[#DDD8CE] text-[#555956] hover:text-[#181A19] hover:border-[#BFB8AA] shadow-[0_2px_8px_rgba(24,26,25,0.06)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/40"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleDeletePrompt}
                  aria-label={`Delete ${project.title}`}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FCFBFA]/95 backdrop-blur-xs border border-[#DDD8CE] text-[#9E3B33] hover:border-[#9E3B33]/50 shadow-[0_2px_8px_rgba(24,26,25,0.06)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E3B33]/40"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        )}
      </div>

      <div className="relative z-10 mt-5 flex items-start justify-between gap-3 min-w-0">
        <h2 className="min-w-0 break-words text-xl font-semibold tracking-tight text-[#181A19] leading-snug">
          {project.title}
        </h2>
        <span
          className={`shrink-0 mt-0.5 inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${statusBadgeClass}`}
        >
          {statusLabel}
        </span>
      </div>

      <p className="relative z-10 mt-2 min-w-0 break-words text-sm leading-relaxed text-[#555956] line-clamp-3">
        {project.shortDescription}
      </p>

      <div className="relative z-10 mt-auto pt-6 min-w-0">
        {safeLiveUrl ? (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <a
                href={safeLiveUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(event) => event.stopPropagation()}
                className="group/btn w-full rounded-xl border border-[#D4CEC2] bg-[#FCFBFA] hover:bg-[#1E4D3B] hover:border-[#1E4D3B] py-3 px-4 flex items-center justify-center gap-2 text-sm font-medium text-[#1E4D3B] hover:text-[#FCFBFA] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCFBFA]"
              >
                <span>Live Link</span>
                <ArrowUpRight
                  className="w-4 h-4 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/btn:translate-x-[2px] group-hover/btn:-translate-y-[2px]"
                  aria-hidden="true"
                />
              </a>
              <button
                type="button"
                onClick={handleViewDetailsClick}
                className="w-full rounded-xl border border-[#DDD8CE] bg-[#F5F3EF] hover:border-[#BFB8AA] hover:bg-[#EDEAE4] py-3 px-4 flex items-center justify-center text-sm font-medium text-[#181A19] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCFBFA]"
              >
                <span>Details</span>
              </button>
            </div>
            {hostLabel && (
              <p className="mt-2 text-center text-xs text-[#828682] truncate min-w-0 break-words">
                {hostLabel}
              </p>
            )}
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={handleViewDetailsClick}
              className="group/btn w-full rounded-xl border border-[#D4CEC2] bg-[#FCFBFA] hover:bg-[#1E4D3B] hover:border-[#1E4D3B] py-3 px-4 flex items-center justify-center gap-2 text-sm font-medium text-[#1E4D3B] hover:text-[#FCFBFA] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCFBFA]"
            >
              <span>View Details</span>
            </button>
            <p className="mt-2 text-center text-xs text-[#828682] truncate min-w-0 break-words">
              {fallbackNote}
            </p>
          </>
        )}
      </div>
    </motion.article>
  );
}
