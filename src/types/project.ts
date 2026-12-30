export type ProjectStatus = 'live' | 'not-deployed' | 'in-progress';

export interface Project {
  id: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  problem: string;
  solution: string;
  features: string[];
  techStack: string[];
  role: string;
  timeline?: string;
  status: ProjectStatus;
  deploymentNote?: string;
  liveUrl?: string;
  githubUrl?: string;
  impact?: string;
  imageUrl?: string;
  screenshots?: string[];
}

export interface ProjectFormValues {
  title: string;
  status: ProjectStatus;
  role: string;
  timeline: string;
  shortDescription: string;
  fullDescription: string;
  problem: string;
  solution: string;
  featuresText: string;
  techStackText: string;
  impact: string;
  deploymentNote: string;
  liveUrl: string;
  githubUrl: string;
  imageUrl: string;
  screenshots: string[];
}

export interface ProfileInfo {
  name: string;
  summary: string;
  email: string;
  githubUrl: string;
  linkedinUrl: string;
}
