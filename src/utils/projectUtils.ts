import type { Project, ProjectFormValues, ProjectStatus } from '../types/project';
import {
  generateId,
  getSafeHostname,
  getSafeHttpUrl,
  getSafeImageSrc,
  normalizeHttpUrlInput,
} from './safe';

export interface ValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof ProjectFormValues, string>>;
}

export function getStatusLabel(status: ProjectStatus): string {
  if (status === 'live') {
    return 'Live';
  }
  if (status === 'in-progress') {
    return 'In Progress';
  }
  return 'Not Deployed';
}

export function getStatusBadgeClass(status: ProjectStatus): string {
  if (status === 'live') {
    return 'bg-[#E9F1EC] text-[#1E4D3B]';
  }
  return 'bg-[#EDEAE4] text-[#555956]';
}

export function normalizeUrl(raw: string): string {
  return normalizeHttpUrlInput(raw) ?? '';
}

export function getDisplayHost(url: string): string {
  const safeHost = getSafeHostname(url);
  if (safeHost) {
    return safeHost;
  }
  return getSafeHostname(normalizeHttpUrlInput(url) ?? undefined);
}

export function isSafeHttpUrl(raw: string): boolean {
  const normalized = normalizeHttpUrlInput(raw);
  if (!normalized) {
    return false;
  }
  try {
    const parsed = new URL(normalized);
    return parsed.hostname.includes('.');
  } catch {
    return false;
  }
}

export function parseLineList(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export function parseCommaList(raw: string): string[] {
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function splitFeatureItem(feature: string): { lead?: string; body: string } {
  const colonIndex = feature.indexOf(':');
  if (colonIndex > 0 && colonIndex < feature.length - 1) {
    return {
      lead: feature.slice(0, colonIndex + 1),
      body: feature.slice(colonIndex + 1).trim(),
    };
  }
  return { body: feature };
}

export function validateProjectForm(values: ProjectFormValues): ValidationResult {
  const errors: Partial<Record<keyof ProjectFormValues, string>> = {};

  if (!values.title.trim()) {
    errors.title = 'Required';
  } else if (values.title.trim().length > 60) {
    errors.title = 'Max 60 characters';
  }

  if (!values.role.trim()) {
    errors.role = 'Required';
  }

  if (!values.shortDescription.trim()) {
    errors.shortDescription = 'Required';
  } else if (values.shortDescription.trim().length > 160) {
    errors.shortDescription = 'Max 160 characters';
  }

  if (!values.fullDescription.trim()) {
    errors.fullDescription = 'Required';
  }

  if (!values.problem.trim()) {
    errors.problem = 'Required';
  }

  if (!values.solution.trim()) {
    errors.solution = 'Required';
  }

  if (values.liveUrl.trim() && !isSafeHttpUrl(values.liveUrl)) {
    errors.liveUrl = 'Enter a valid http(s) URL';
  }

  if (values.githubUrl.trim() && !isSafeHttpUrl(values.githubUrl)) {
    errors.githubUrl = 'Enter a valid http(s) URL';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function createProjectFromValues(
  values: ProjectFormValues,
  existingId?: string,
): Project {
  const timeline = values.timeline.trim() || undefined;
  const deploymentNote = values.deploymentNote.trim() || undefined;
  const liveUrlNormalized = values.liveUrl.trim()
    ? normalizeHttpUrlInput(values.liveUrl)
    : null;
  const liveUrl = liveUrlNormalized ? (getSafeHttpUrl(liveUrlNormalized) ?? undefined) : undefined;
  const githubUrlNormalized = values.githubUrl.trim()
    ? normalizeHttpUrlInput(values.githubUrl)
    : null;
  const githubUrl = githubUrlNormalized
    ? (getSafeHttpUrl(githubUrlNormalized) ?? undefined)
    : undefined;
  const impact = values.impact.trim() || undefined;
  const imageUrl = getSafeImageSrc(values.imageUrl) ?? undefined;
  const screenshots = values.screenshots
    .map((item) => getSafeImageSrc(item))
    .filter((item): item is string => item !== null);

  return {
    id: existingId ?? generateId(),
    title: values.title.trim(),
    shortDescription: values.shortDescription.trim(),
    fullDescription: values.fullDescription.trim(),
    problem: values.problem.trim(),
    solution: values.solution.trim(),
    features: parseLineList(values.featuresText),
    techStack: parseCommaList(values.techStackText),
    role: values.role.trim(),
    ...(timeline ? { timeline } : {}),
    status: values.status,
    ...(deploymentNote ? { deploymentNote } : {}),
    ...(liveUrl ? { liveUrl } : {}),
    ...(githubUrl ? { githubUrl } : {}),
    ...(impact ? { impact } : {}),
    ...(imageUrl ? { imageUrl } : {}),
    ...(screenshots.length > 0 ? { screenshots } : {}),
  };
}

export function formatProjectsAsTypeScript(projects: readonly Project[]): string {
  const formatStringArray = (items: readonly string[]): string => {
    if (items.length === 0) {
      return '[]';
    }
    const lines = items.map((item) => `      ${JSON.stringify(item)},`);
    return `[\n${lines.join('\n')}\n    ]`;
  };

  const entries = projects.map((project) => {
    const lines = [
      '  {',
      `    id: ${JSON.stringify(project.id)},`,
      `    title: ${JSON.stringify(project.title)},`,
      `    shortDescription: ${JSON.stringify(project.shortDescription)},`,
      `    fullDescription: ${JSON.stringify(project.fullDescription)},`,
      `    problem: ${JSON.stringify(project.problem)},`,
      `    solution: ${JSON.stringify(project.solution)},`,
      `    features: ${formatStringArray(project.features)},`,
      `    techStack: ${formatStringArray(project.techStack)},`,
      `    role: ${JSON.stringify(project.role)},`,
    ];
    if (project.timeline) {
      lines.push(`    timeline: ${JSON.stringify(project.timeline)},`);
    }
    lines.push(`    status: ${JSON.stringify(project.status)},`);
    if (project.deploymentNote) {
      lines.push(`    deploymentNote: ${JSON.stringify(project.deploymentNote)},`);
    }
    if (project.liveUrl) {
      lines.push(`    liveUrl: ${JSON.stringify(project.liveUrl)},`);
    }
    if (project.githubUrl) {
      lines.push(`    githubUrl: ${JSON.stringify(project.githubUrl)},`);
    }
    if (project.impact) {
      lines.push(`    impact: ${JSON.stringify(project.impact)},`);
    }
    if (project.imageUrl) {
      lines.push(`    imageUrl: ${JSON.stringify(project.imageUrl)},`);
    }
    if (project.screenshots && project.screenshots.length > 0) {
      lines.push(`    screenshots: ${formatStringArray(project.screenshots)},`);
    }
    lines.push('  },');
    return lines.join('\n');
  });

  return [
    "import type { Project } from '../types/project';",
    '',
    'export const initialProjects: Project[] = [',
    ...entries,
    '];',
    '',
  ].join('\n');
}
