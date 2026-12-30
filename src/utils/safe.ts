import type { Project, ProjectStatus } from '../types/project';

const RELATIVE_IMAGE_PATH_RE = /^\/(?!\/)(?!.*\.\.)/;
const RASTER_DATA_URL_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
const HAS_SCHEME_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

export type StorageType = 'local' | 'session';
export type StorageWriteResult = 'ok' | 'quota' | 'error';

export function getSafeHttpUrl(raw?: string): string | null {
  if (!raw) {
    return null;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function normalizeHttpUrlInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  const candidate = HAS_SCHEME_RE.test(trimmed) ? trimmed : `https://${trimmed}`;
  return getSafeHttpUrl(candidate);
}

export function getSafeHostname(raw?: string): string {
  const safeUrl = getSafeHttpUrl(raw);
  if (!safeUrl) {
    return '';
  }
  try {
    return new URL(safeUrl).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function getSafeImageSrc(raw?: string): string | null {
  if (!raw) {
    return null;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  if (RELATIVE_IMAGE_PATH_RE.test(trimmed)) {
    return trimmed;
  }
  if (RASTER_DATA_URL_RE.test(trimmed)) {
    return trimmed;
  }
  return null;
}

function getStorageArea(type: StorageType): Storage | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return type === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

function isQuotaError(error: unknown): boolean {
  if (error instanceof DOMException) {
    return error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED';
  }
  return false;
}

export const safeStorage = {
  get(type: StorageType, key: string): string | null {
    try {
      const storage = getStorageArea(type);
      return storage ? storage.getItem(key) : null;
    } catch {
      return null;
    }
  },
  set(type: StorageType, key: string, value: string): StorageWriteResult {
    try {
      const storage = getStorageArea(type);
      if (!storage) {
        return 'error';
      }
      storage.setItem(key, value);
      return 'ok';
    } catch (error) {
      return isQuotaError(error) ? 'quota' : 'error';
    }
  },
  remove(type: StorageType, key: string): void {
    try {
      const storage = getStorageArea(type);
      storage?.removeItem(key);
    } catch {
      // Ignore storage access errors in restricted browsers.
    }
  },
};

function isValidStatus(value: unknown): value is ProjectStatus {
  return value === 'live' || value === 'not-deployed' || value === 'in-progress';
}

function sanitizeStringList(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function sanitizeProjectEntry(value: unknown): Project | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const candidate = value as Record<string, unknown>;

  if (
    typeof candidate.id !== 'string' ||
    !candidate.id.trim() ||
    typeof candidate.title !== 'string' ||
    !candidate.title.trim() ||
    typeof candidate.shortDescription !== 'string' ||
    typeof candidate.fullDescription !== 'string' ||
    typeof candidate.problem !== 'string' ||
    typeof candidate.solution !== 'string' ||
    typeof candidate.role !== 'string' ||
    !isValidStatus(candidate.status)
  ) {
    return null;
  }

  const timeline =
    typeof candidate.timeline === 'string' && candidate.timeline.trim()
      ? candidate.timeline.trim()
      : undefined;
  const deploymentNote =
    typeof candidate.deploymentNote === 'string' && candidate.deploymentNote.trim()
      ? candidate.deploymentNote.trim()
      : undefined;
  const impact =
    typeof candidate.impact === 'string' && candidate.impact.trim()
      ? candidate.impact.trim()
      : undefined;
  const liveUrl =
    typeof candidate.liveUrl === 'string'
      ? (getSafeHttpUrl(candidate.liveUrl) ?? undefined)
      : undefined;
  const githubUrl =
    typeof candidate.githubUrl === 'string'
      ? (getSafeHttpUrl(candidate.githubUrl) ?? undefined)
      : undefined;
  const imageUrl =
    typeof candidate.imageUrl === 'string'
      ? (getSafeImageSrc(candidate.imageUrl) ?? undefined)
      : undefined;

  const screenshots = Array.isArray(candidate.screenshots)
    ? candidate.screenshots
        .filter((item): item is string => typeof item === 'string')
        .map((item) => getSafeImageSrc(item))
        .filter((item): item is string => item !== null)
    : [];

  return {
    id: candidate.id.trim(),
    title: candidate.title.trim(),
    shortDescription: candidate.shortDescription.trim(),
    fullDescription: candidate.fullDescription.trim(),
    problem: candidate.problem.trim(),
    solution: candidate.solution.trim(),
    features: sanitizeStringList(candidate.features),
    techStack: sanitizeStringList(candidate.techStack),
    role: candidate.role.trim(),
    ...(timeline ? { timeline } : {}),
    status: candidate.status,
    ...(deploymentNote ? { deploymentNote } : {}),
    ...(liveUrl ? { liveUrl } : {}),
    ...(githubUrl ? { githubUrl } : {}),
    ...(impact ? { impact } : {}),
    ...(imageUrl ? { imageUrl } : {}),
    ...(screenshots.length > 0 ? { screenshots } : {}),
  };
}

export function parseStoredProjects(raw: string | null, fallback: Project[]): Project[] {
  if (!raw) {
    return fallback;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return fallback;
    }
    const sanitized: Project[] = [];
    for (const entry of parsed) {
      const clean = sanitizeProjectEntry(entry);
      if (clean) {
        sanitized.push(clean);
      }
    }
    return sanitized;
  } catch {
    return fallback;
  }
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function'
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below handles restricted clipboard contexts.
    }
  }

  if (typeof document === 'undefined') {
    return false;
  }

  let textarea: HTMLTextAreaElement | null = null;
  try {
    textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    if (textarea && textarea.parentNode) {
      textarea.parentNode.removeChild(textarea);
    }
  }
}
