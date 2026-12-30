import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createProjectFromValues,
  formatProjectsAsTypeScript,
  getDisplayHost,
  getStatusLabel,
  isSafeHttpUrl,
  normalizeUrl,
  parseCommaList,
  parseLineList,
  splitFeatureItem,
  validateProjectForm,
} from './projectUtils';
import {
  generateId,
  getSafeHostname,
  getSafeHttpUrl,
  getSafeImageSrc,
  normalizeHttpUrlInput,
  parseStoredProjects,
} from './safe';
import type { Project } from '../types/project';

test('safe URL helpers allow only http/https and never throw', () => {
  assert.equal(getSafeHttpUrl('https://aurvi-study-hub.vercel.app/'), 'https://aurvi-study-hub.vercel.app/');
  assert.equal(getSafeHttpUrl('javascript:alert(1)'), null);
  assert.equal(getSafeHttpUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(getSafeHttpUrl(''), null);
  assert.equal(normalizeHttpUrlInput('aurvi-study-hub.vercel.app'), 'https://aurvi-study-hub.vercel.app/');
  assert.equal(normalizeHttpUrlInput('ftp://example.com'), null);
  assert.equal(getSafeHostname('https://www.example.com/path'), 'example.com');
  assert.equal(getSafeHostname('not a url'), '');
  assert.equal(normalizeUrl('aurvi-study-hub.vercel.app/'), 'https://aurvi-study-hub.vercel.app/');
  assert.equal(isSafeHttpUrl('https://github.com/Kumaran8072/TapNserve'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('ftp://example.com'), false);
  assert.equal(getDisplayHost('https://aurvi-study-hub.vercel.app/'), 'aurvi-study-hub.vercel.app');
});

test('getSafeImageSrc allows only single-slash relative paths and raster base64 data URLs', () => {
  assert.equal(getSafeImageSrc('/images/cover.png'), '/images/cover.png');
  assert.equal(getSafeImageSrc('//evil.com/x.png'), null);
  assert.equal(getSafeImageSrc('/../secret.png'), null);
  assert.equal(getSafeImageSrc('data:image/webp;base64,AAA='), 'data:image/webp;base64,AAA=');
  assert.equal(getSafeImageSrc('data:image/png;base64,iVBORw=='), 'data:image/png;base64,iVBORw==');
  assert.equal(getSafeImageSrc('data:image/svg+xml;base64,PHN2Zz4='), null);
  assert.equal(getSafeImageSrc('https://evil.example/track.png'), null);
  assert.equal(getSafeImageSrc('javascript:alert(1)'), null);
});

test('parseStoredProjects sanitizes entries, drops unsafe URLs/images, and handles corrupt JSON', () => {
  const fallback: Project[] = [
    {
      id: 'fallback',
      title: 'Fallback',
      shortDescription: 'Short',
      fullDescription: 'Full',
      problem: 'Problem',
      solution: 'Solution',
      features: [],
      techStack: [],
      role: 'Developer',
      status: 'live',
    },
  ];

  assert.deepEqual(parseStoredProjects(null, fallback), fallback);
  assert.deepEqual(parseStoredProjects('{not json', fallback), fallback);
  assert.deepEqual(parseStoredProjects('{}', fallback), fallback);

  const mixed = JSON.stringify([
    {
      id: ' valid ',
      title: ' Safe Project ',
      shortDescription: ' Summary ',
      fullDescription: ' Overview ',
      problem: ' P ',
      solution: ' S ',
      features: [' One ', '', 42],
      techStack: [' React ', ' '],
      role: ' Solo ',
      status: 'live',
      liveUrl: 'javascript:alert(1)',
      githubUrl: 'https://github.com/Kumaran8072/aurvi-study-hub',
      imageUrl: 'data:image/svg+xml;base64,PHN2Zz4=',
      screenshots: ['data:image/webp;base64,AAA=', 'data:image/svg+xml;base64,PHN2Zz4=', '//evil.com/a.png'],
    },
    { id: 'bad', title: 'Missing fields', status: 'invalid' },
  ]);

  const parsed = parseStoredProjects(mixed, fallback);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].id, 'valid');
  assert.equal(parsed[0].title, 'Safe Project');
  assert.deepEqual(parsed[0].features, ['One']);
  assert.deepEqual(parsed[0].techStack, ['React']);
  assert.equal(parsed[0].liveUrl, undefined);
  assert.equal(parsed[0].githubUrl, 'https://github.com/Kumaran8072/aurvi-study-hub');
  assert.equal(parsed[0].imageUrl, undefined);
  assert.deepEqual(parsed[0].screenshots, ['data:image/webp;base64,AAA=']);
});

test('generateId returns unique non-empty ids', () => {
  const first = generateId();
  const second = generateId();
  assert.ok(first.length > 0);
  assert.notEqual(first, second);
});

test('getStatusLabel maps all project status values', () => {
  assert.equal(getStatusLabel('live'), 'Live');
  assert.equal(getStatusLabel('not-deployed'), 'Not Deployed');
  assert.equal(getStatusLabel('in-progress'), 'In Progress');
});

test('parseLineList and parseCommaList trim and remove empty entries', () => {
  assert.deepEqual(parseLineList('  One \n\n  Two\r\n  '), ['One', 'Two']);
  assert.deepEqual(parseCommaList('React, TypeScript, , Vite  '), ['React', 'TypeScript', 'Vite']);
});

test('splitFeatureItem extracts prefix before first colon when present', () => {
  assert.deepEqual(splitFeatureItem('Offline Search: Instant PDF lookups.'), {
    lead: 'Offline Search:',
    body: 'Instant PDF lookups.',
  });
  assert.deepEqual(splitFeatureItem('Simple feature without colon'), {
    body: 'Simple feature without colon',
  });
});

test('validateProjectForm enforces required fields and allows optional liveUrl/githubUrl', () => {
  const missing = validateProjectForm({
    title: '',
    status: 'not-deployed',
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
  });
  assert.equal(missing.valid, false);
  assert.ok(missing.errors.title);
  assert.ok(missing.errors.role);
  assert.ok(missing.errors.shortDescription);
  assert.ok(missing.errors.fullDescription);
  assert.ok(missing.errors.problem);
  assert.ok(missing.errors.solution);
  assert.equal(missing.errors.liveUrl, undefined);
  assert.equal(missing.errors.githubUrl, undefined);

  const badUrls = validateProjectForm({
    title: 'TapNserve',
    status: 'not-deployed',
    role: 'Solo Developer',
    timeline: '2025',
    shortDescription: 'Local service marketplace.',
    fullDescription: 'Full case study.',
    problem: 'Unstructured discovery.',
    solution: 'Multi-role workflow.',
    featuresText: 'Feature A',
    techStackText: 'PHP, MySQL',
    impact: '',
    deploymentNote: '',
    liveUrl: 'javascript:bad()',
    githubUrl: 'not-a-url',
    imageUrl: '',
    screenshots: [],
  });
  assert.equal(badUrls.valid, false);
  assert.ok(badUrls.errors.liveUrl);
  assert.ok(badUrls.errors.githubUrl);

  const valid = validateProjectForm({
    title: 'TapNserve',
    status: 'not-deployed',
    role: 'Solo Developer',
    timeline: '2025',
    shortDescription: 'Local service marketplace.',
    fullDescription: 'Full case study.',
    problem: 'Unstructured discovery.',
    solution: 'Multi-role workflow.',
    featuresText: 'Feature A',
    techStackText: 'PHP, MySQL',
    impact: '',
    deploymentNote: 'Runs on XAMPP.',
    liveUrl: '',
    githubUrl: 'github.com/Kumaran8072/TapNserve',
    imageUrl: '',
    screenshots: [],
  });
  assert.equal(valid.valid, true);
});

test('createProjectFromValues and formatProjectsAsTypeScript preserve all fields cleanly', () => {
  const created = createProjectFromValues(
    {
      title: 'AB²',
      status: 'live',
      role: 'Solo Developer',
      timeline: 'Late 2026',
      shortDescription: 'Offline study workspace.',
      fullDescription: 'Client-side study app.',
      problem: 'Fragmented notes.',
      solution: 'IndexedDB workspace.',
      featuresText: 'Search: Fast PDF lookups.\nMCQs: Fact drills.',
      techStackText: 'React, TypeScript',
      impact: 'Zero API cost.',
      deploymentNote: '',
      liveUrl: 'aurvi-study-hub.vercel.app',
      githubUrl: 'github.com/Kumaran8072/aurvi-study-hub',
      imageUrl: '',
      screenshots: ['data:image/webp;base64,AAA', 'data:image/svg+xml;base64,PHN2Zz4='],
    },
    'ab2',
  );
  assert.equal(created.liveUrl, 'https://aurvi-study-hub.vercel.app/');
  assert.equal(created.githubUrl, 'https://github.com/Kumaran8072/aurvi-study-hub');
  assert.deepEqual(created.features, ['Search: Fast PDF lookups.', 'MCQs: Fact drills.']);
  assert.deepEqual(created.techStack, ['React', 'TypeScript']);
  assert.deepEqual(created.screenshots, ['data:image/webp;base64,AAA']);
  assert.equal('deploymentNote' in created, false);

  const withoutScreenshots = createProjectFromValues(
    {
      title: 'Empty Shots',
      status: 'in-progress',
      role: 'Solo Developer',
      timeline: '',
      shortDescription: 'Draft.',
      fullDescription: 'Draft overview.',
      problem: 'Draft problem.',
      solution: 'Draft solution.',
      featuresText: '',
      techStackText: '',
      impact: '',
      deploymentNote: '',
      liveUrl: '',
      githubUrl: '',
      imageUrl: '',
      screenshots: [],
    },
  );
  assert.ok(withoutScreenshots.id.length > 0);
  assert.equal('screenshots' in withoutScreenshots, false);

  const exported = formatProjectsAsTypeScript([created]);
  assert.match(exported, /export const initialProjects: Project\[\] = \[/);
  assert.match(exported, /status: "live"/);
  assert.match(exported, /shortDescription: "Offline study workspace\."/);
  assert.match(exported, /"Search: Fast PDF lookups\."/);
  assert.match(exported, /"TypeScript"/);
  assert.match(exported, /screenshots: \[/);
  assert.match(exported, /"data:image\/webp;base64,AAA"/);
});
