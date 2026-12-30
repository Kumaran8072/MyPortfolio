import type { ProfileInfo, Project } from '../types/project';

export const PROFILE_INFO: ProfileInfo = {
  name: 'Kumaran Sivaraj',
  summary:
    'M.Sc. Computer Science student focused on software engineering and full-stack web development. I build practical, reliable web applications using TypeScript, React, Node.js, Python, Java, PHP, MySQL, and MongoDB—currently seeking a software engineering internship.',
  email: 'kumaranwork46@gmail.com',
  githubUrl: 'https://github.com/Kumaran8072',
  linkedinUrl: 'https://www.linkedin.com/in/kumaran-s-7487a6246/',
};

export const initialProjects: Project[] = [
  {
    id: 'ab2-study-hub',
    title: 'AB² — Aspirants Beyond Boundaries',
    shortDescription:
      'Offline-first study workspace for Indian competitive exams with local PDF search, auto-generated MCQs, and 1-3-7-21 spaced repetition.',
    fullDescription:
      'A 100% client-side, offline-first study workspace built for Indian competitive exam aspirants (SSC CGL, UGC NET, and central/state government exams). It combines document management, local search, adaptive quizzing, and structured revision planning in one distraction-free browser app with zero backend or external API costs.',
    problem:
      'Aspirants often deal with fragmented PDF notes, distracting online tools that require constant internet or paid AI APIs, and poor long-term retention caused by inconsistent revision schedules.',
    solution:
      'Engineered a browser-native workspace using IndexedDB and client-side PDF processing to deliver offline search, automatic subject tagging, fact-based MCQ practice, and scheduled spaced repetition with full data ownership.',
    features: [
      'Smart Study Files & Offline "Ask Notes" (Local RAG): Client-side PDF indexing with SHA-256 duplicate detection, TF-IDF auto-tagging across six exam subjects, a built-in Canvas PDF viewer, and instant offline search with direct page citations.',
      'Offline Tricky-Fact MCQ Engine: Extracts high-precision exam facts (dates, articles, formulas, and exceptions) from uploaded PDFs into 4-option MCQs with smart spaced cooldowns to prevent back-to-back repeats.',
      'Revision Hub (Mistake Notebook & 1-3-7-21 Queue): Logs missed concepts by error type, exports compact monochrome print-ready revision PDFs client-side via jsPDF, and automates 1-, 3-, 7-, and 21-day spaced repetition tasks synced with the planner.',
      'Focus Timer, Warm-Up Drills & Analytics: Timestamp-accurate Pomodoro timer, 5-minute offline math/flashcard warm-up drills, Daily/Monthly/Syllabus planners, streak and heatmap analytics, and full JSON backup/restore.',
    ],
    techStack: [
      'React',
      'TypeScript',
      'Vite',
      'Tailwind CSS',
      'Lucide React',
      'IndexedDB',
      'LocalStorage',
      'pdfjs-dist',
      'jsPDF',
      'Vercel',
    ],
    role: 'Solo Developer · M.Sc. Computer Science Project',
    timeline: 'Late 2026',
    status: 'live',
    liveUrl: 'https://aurvi-study-hub.vercel.app/',
    githubUrl: 'https://github.com/Kumaran8072/aurvi-study-hub',
    impact:
      'Delivered local RAG search, automatic subject classification, and adaptive MCQ generation entirely inside the browser at zero API cost. Hardened client security against XSS from untrusted PDFs (no dangerouslySetInnerHTML), regex crashes on math/CS symbols (escapeRegExp), spoofed PDF uploads (%PDF- magic-byte validation), and runtime failures via React Error Boundaries.',
  },
  {
    id: 'tapnserve',
    title: 'TapNserve',
    shortDescription:
      'Multi-role on-demand service marketplace connecting local customers, workers, and admins with geolocation discovery and listing approvals.',
    fullDescription:
      'A multi-role on-demand local service and supply web application that connects customers with verified service providers and workers under administrator oversight. Built with a structured relational database and modular PHP codebase to streamline booking and moderation.',
    problem:
      'Finding and hiring local service providers often relies on unstructured phone calls and word of mouth, leading to poor visibility, inconsistent booking tracking, and unverified listings.',
    solution:
      'Built a centralized marketplace separating customer, worker, and admin workflows—pairing location-aware provider discovery and booking management with a mandatory admin approval queue before listings go live.',
    features: [
      'Three-Role Architecture (Customer, Worker, Admin): Dedicated flows for customers to discover and book services, workers to publish and manage listings, and admins to moderate the platform.',
      'Service Discovery & Geolocation Tracking: Location-aware discovery to help customers quickly find nearby service providers.',
      'Admin-Led Approval Workflow: Verification queue requiring administrator approval before provider listings become visible to customers.',
      'Account & Feedback System: End-to-end user authentication with password recovery and post-service customer feedback submission.',
    ],
    techStack: [
      'AngularJS 1.3',
      'HTML5',
      'CSS3',
      'Bootstrap',
      'Suha UI',
      'PHP',
      'MySQL',
      'phpMyAdmin',
      'XAMPP',
    ],
    role: 'Solo Developer · Undergraduate CS Project',
    timeline: '2025',
    status: 'not-deployed',
    deploymentNote:
      'Completed locally on XAMPP (PHP/MySQL). Source code available on GitHub.',
    githubUrl: 'https://github.com/Kumaran8072/TapNserve',
    impact:
      'Designed a structured relational MySQL schema and multi-role PHP workflow cleanly separating customer bookings, worker listings, and admin approval controls inside a modular codebase (css, js, images, includes, database).',
  },
];
