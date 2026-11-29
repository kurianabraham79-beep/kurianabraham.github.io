/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  SITE CONFIGURATION — the single place to edit portfolio content.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 *  Source of truth: Kurian's existing portfolio at https://kurianabraham.site/
 *  (copy, skills, projects and contact were taken from it on 30 Nov 2026).
 *
 *  Rules this file follows:
 *  • Nothing here claims employers, years, metrics, certifications or results
 *    that are not on the existing site.
 *  • `null` / empty arrays mean "not available yet" → that block is hidden.
 *  • Only `verified: true` skills are published.
 */

export type Placeholder = { __placeholder: true; hint: string }
export const placeholder = (hint: string): Placeholder => ({ __placeholder: true, hint })
export type Editable = string | Placeholder

export const isPlaceholder = (v: unknown): v is Placeholder => typeof v === 'object' && v !== null && '__placeholder' in v

/* ── Identity ─────────────────────────────────────────────────────────────── */

export const identity = {
  name: 'Kurian Abraham',
  monogram: 'KA',
  title: 'Data Engineer',
  titleAccent: 'Analytics Builder',
  domain: 'kurianabraham.site',
  location: 'Bangalore, India',
  timezone: 'Asia/Kolkata',
  coordinates: { lat: 12.9716, lon: 77.5946 },
  tagline:
    'I build the pipelines, models and dashboards behind a business decision, and I can trace every number back to the row it came from.',
  philosophy: ['Ingest', 'Transform', 'Validate', 'Report'] as const,
}

/* ── Hero highlights ──────────────────────────────────────────────────────────
 * Professional highlights drawn from the existing portfolio. No invented
 * figures: counts below are counts of real case studies / domains on the site. */
export const heroFacts: { value: string; label: string; sub?: string }[] = [
  { value: '04', label: 'Case studies', sub: '3 project work · 1 concept' },
  { value: '03', label: 'Analytics domains', sub: 'Commercial · Marketing · Healthcare' },
  { value: 'Power BI', label: 'Models & dashboards', sub: 'DAX · Power Query' },
  { value: 'Row-level', label: 'Traceability', sub: 'Every number to its source' },
]

/* ── Chapters (navigation + right-hand index) ─────────────────────────────── */

export const chapters = [
  { id: 'intro', index: '01', label: 'Introduction', nav: 'Home' },
  { id: 'pipeline', index: '02', label: 'The Data Pipeline', nav: 'Pipeline' },
  { id: 'work', index: '03', label: 'Selected Work', nav: 'Work' },
  { id: 'expertise', index: '04', label: 'Technical Expertise', nav: 'Expertise' },
  { id: 'about', index: '05', label: 'About Me', nav: 'About' },
  { id: 'contact', index: '06', label: 'Contact', nav: 'Contact' },
] as const

export type ChapterId = (typeof chapters)[number]['id']

/* ── Pipeline (copy adapted from the "Method" section of the existing site) ─ */

export type StageId = 'ingest' | 'transform' | 'validate' | 'report'

export const pipelineStages: {
  id: StageId
  index: string
  name: string
  caption: string
  short: string
  summary: string
  detail: string
  /** Tools and practices used at this stage. */
  concepts: string[]
  /** What happens to a real record at this stage (from the site's worked example). */
  examples: string[]
}[] = [
  {
    id: 'ingest',
    index: '01',
    name: 'Ingest',
    caption: 'Files · APIs · Source systems',
    short: 'Bring data from files, APIs and source systems into one place.',
    summary: 'Data arrives the way it was written.',
    detail:
      'Strings for numbers, stray spaces, one order spread across shipments. Ingestion lands that data as it is, so nothing is lost before it is understood.',
    concepts: ['Files', 'APIs', 'Source systems'],
    examples: [
      '"amount": "240.00 " — a number stored as text',
      '"region": " west" — stray spaces',
      'One order spread across two shipments',
    ],
  },
  {
    id: 'transform',
    index: '02',
    name: 'Transform',
    caption: 'SQL · Python · PySpark',
    short: 'Cast, clean and shape data with SQL, Python and PySpark.',
    summary: 'The record takes the shape the model expects.',
    detail: 'Types are cast, text is cleaned, and records are joined and modelled so every measure has one definition.',
    concepts: ['SQL', 'Python', 'PySpark', 'Data modelling'],
    examples: ['amount typed as decimal(10,2)', 'region cleaned to a category: West', 'Joined to shipments: 2 rows, 1 order'],
  },
  {
    id: 'validate',
    index: '03',
    name: 'Validate',
    caption: 'Schema · Rules · Data quality',
    short: 'Check every row against the grain before it reaches a meeting.',
    summary: 'Every row is checked against the grain.',
    detail: 'One order, one row. Anything else stops here, before it reaches a meeting.',
    concepts: ['Schema checks', 'Business rules', 'Data quality'],
    examples: [
      '✓ Schema matches the model',
      '✓ amount is a number, never below zero',
      '✓ region is in the reference list',
      '✗ One row per order_id: A-1043 appears twice → grain restored',
    ],
  },
  {
    id: 'report',
    index: '04',
    name: 'Report',
    caption: 'Data models · Power BI',
    short: 'Serve trusted numbers through data models and Power BI.',
    summary: 'The number reaches the dashboard with its history attached.',
    detail:
      'Measures are defined once in the data model and agree everywhere they appear, so anyone can trace a number back to its source.',
    concepts: ['Data models', 'Power BI', 'DAX', 'KPI frameworks'],
    examples: ['Revenue = 120 + 85 + 240 + 60 = ₹505', 'A-1043 counted once', 'Traced back to orders.csv'],
  },
]

/* ── Projects (from kurianabraham.site/work/*) ────────────────────────────── */

export type ProjectStatus = 'completed' | 'concept'

export type Project = {
  slug: string
  index: string
  title: string
  /** Discipline · tool, shown above the title. */
  kicker: string
  status: ProjectStatus
  artwork: 'revenue' | 'commercial' | 'claims' | 'pipeline'
  focus: string[]
  year: Editable | null
  /** "What I built" */
  overview: Editable
  /** "The business question" */
  problem: Editable
  /** Additional notes on how it was built (optional). */
  approach: Editable | null
  /** "What you can investigate" */
  investigate: string[]
  architecture: { label: string; detail: string }[]
  stack: string[]
  dataFlow: string[]
  challenges: Editable | null
  results: Editable | null
  /** Paths under /public, e.g. '/projects/revenue-1.png' */
  screenshots: { src: string; alt: string }[]
  links: { github: string | null; demo: string | null }
}

export const projects: Project[] = [
  {
    slug: 'product-sales-revenue',
    index: '01',
    title: 'Product Sales & Revenue',
    kicker: 'Commercial analytics · Power BI',
    status: 'completed',
    artwork: 'revenue',
    focus: ['Sales', 'Revenue', 'Product trends'],
    year: null,
    overview: 'A sales performance view that brings revenue patterns, product contribution and business trends into one place.',
    problem: 'Where does revenue come from, which products contribute to it, and how are the trends moving?',
    approach: 'One Power BI data model underneath, so every measure is defined once and agrees everywhere it appears.',
    investigate: [
      'Revenue patterns over time',
      'How much each product contributes to the total',
      'How sales and revenue trends are moving',
    ],
    architecture: [],
    stack: ['Power BI'],
    dataFlow: [],
    challenges: null,
    results: null,
    screenshots: [],
    links: { github: null, demo: null },
  },
  {
    slug: 'campaign-performance',
    index: '02',
    title: 'Campaign Performance',
    kicker: 'Marketing analytics · Power BI',
    status: 'completed',
    artwork: 'commercial',
    focus: ['CTR', 'CPC', 'CPA', 'ROAS'],
    year: null,
    overview: 'Campaign reporting for channel performance, lead generation, conversion efficiency and return on marketing spend.',
    problem:
      'Which channels perform, how efficiently do they turn spend into leads and conversions, and what is the return on marketing spend?',
    approach: 'CTR, CPC, CPA and ROAS side by side for every channel, on one definition each.',
    investigate: [
      'Channel performance side by side',
      'Lead generation by channel',
      'Conversion efficiency through CTR, CPC and CPA',
      'Return on marketing spend (ROAS)',
    ],
    architecture: [],
    stack: ['Power BI'],
    dataFlow: [],
    challenges: null,
    results: null,
    screenshots: [],
    links: { github: null, demo: null },
  },
  {
    slug: 'claims-revenue-cycle',
    index: '03',
    title: 'Claims & Revenue Cycle',
    kicker: 'Healthcare analytics · Power BI',
    status: 'completed',
    artwork: 'claims',
    focus: ['Claims', 'RCM', 'Billing'],
    year: null,
    overview: 'A healthcare reporting view for claims, billing gaps, outstanding amounts and operational performance indicators.',
    problem: 'Where are claims, billing gaps and outstanding amounts holding back the revenue cycle?',
    approach: null,
    investigate: ['Claims across the revenue cycle', 'Billing gaps', 'Outstanding amounts', 'Operational performance indicators'],
    architecture: [],
    stack: ['Power BI'],
    dataFlow: ['Submitted', 'Adjudicated', 'Paid'],
    challenges: null,
    results: null,
    screenshots: [],
    links: { github: null, demo: null },
  },
  {
    slug: 'fraud-analytics-data-platform',
    index: '04',
    title: 'Fraud Analytics Data Platform',
    kicker: 'Data platform · Python · SQL',
    status: 'concept',
    artwork: 'pipeline',
    focus: ['Data quality', 'Monitoring', 'Analysis'],
    year: null,
    overview:
      'A case study concept for organising transaction signals, applying quality checks and preparing reliable datasets for analysis. A case study design for organising and checking data, not a system running in production.',
    problem: 'How can transaction signals be organised, checked for quality and prepared as reliable datasets for analysis?',
    approach: null,
    investigate: [
      'How a dataset moves from ingest to serve',
      'Where quality checks and monitoring apply',
      'What a reliable, analysis-ready dataset looks like',
    ],
    architecture: [
      { label: 'Ingest', detail: 'Files, APIs and source systems' },
      { label: 'Transform', detail: 'SQL, Python and PySpark' },
      { label: 'Validate', detail: 'Schema, rules and data quality' },
      { label: 'Serve', detail: 'Data models and Power BI' },
    ],
    stack: ['Python', 'SQL'],
    dataFlow: ['Files · APIs · Source systems', 'Ingest', 'Transform', 'Validate', 'Serve'],
    challenges: null,
    results: null,
    screenshots: [],
    links: { github: null, demo: null },
  },
]

/* ── Technical expertise ──────────────────────────────────────────────────────
 * Exactly the "Tools and practices" listed on kurianabraham.site. Categories
 * with no verified skills are hidden automatically. No proficiency levels. */

export type SkillCategory = {
  id: string
  name: string
  note: string
  skills: { name: string; verified: boolean }[]
}

export const skillCategories: SkillCategory[] = [
  {
    id: 'bi',
    name: 'Business Intelligence',
    note: 'Data models and dashboards that people can trust.',
    skills: [
      { name: 'Power BI', verified: true },
      { name: 'DAX', verified: true },
      { name: 'Power Query', verified: true },
    ],
  },
  {
    id: 'programming',
    name: 'Programming',
    note: 'Casting, cleaning and shaping data.',
    skills: [
      { name: 'SQL', verified: true },
      { name: 'Python', verified: true },
    ],
  },
  {
    id: 'engineering',
    name: 'Data Engineering',
    note: 'Moving data reliably, at scale.',
    skills: [
      { name: 'PySpark', verified: true },
      { name: 'Data quality', verified: true },
      { name: 'Automation', verified: true },
    ],
  },
  {
    id: 'modelling',
    name: 'Modelling & Metrics',
    note: 'One definition per measure, agreed everywhere.',
    skills: [
      { name: 'Data modelling', verified: true },
      { name: 'KPI frameworks', verified: true },
    ],
  },
  {
    id: 'cloud',
    name: 'Cloud',
    note: 'Managed storage and compute for data workloads.',
    skills: [{ name: 'AWS', verified: true }],
  },
]

/* ── About (from the existing site's introduction and process) ────────────── */

export const about = {
  lead: 'I start with the problem and work back to the data.',
  paragraphs: [
    'I build the pipelines, models and dashboards behind a business decision, and I can trace every number back to the row it came from.',
    'My work spans commercial, marketing and healthcare analytics in Power BI, and data-platform design with SQL, Python and PySpark — always with quality checks between the source and the meeting room.',
  ],
  principles: [
    { k: 'Discover', v: 'Align on goals, users, data sources, definitions and the decisions the solution should support.' },
    { k: 'Design', v: 'Agree on metrics, data models, pipeline flow, dashboard layout and delivery milestones.' },
    { k: 'Build', v: 'Develop iteratively, test the logic, review outputs together and improve based on feedback.' },
    { k: 'Hand over', v: 'Document the solution, explain key decisions and make the deliverables practical to maintain.' },
  ],
}

/* ── Contact ──────────────────────────────────────────────────────────────────
 * `null` hides a link. LinkedIn, GitHub and resume are not on the existing
 * site yet — add them here when available. */

export const contact: {
  heading: string
  sub: string
  availability: string | null
  email: string | null
  linkedin: string | null
  github: string | null
  resume: string | null
} = {
  heading: 'Have a data problem worth solving?',
  sub: 'Tell me what you’re trying to understand, automate or improve. I start with the problem and work back to the data.',
  availability: 'Available for remote projects',
  email: 'contact@kurianabraham.site',
  linkedin: null,
  github: null,
  resume: null,
}

/* ── Globe: illustrative connections ──────────────────────────────────────────
 * These arcs are DECORATIVE — they demonstrate data flowing from a base and are
 * labelled as illustrative in the UI. They are not claims of clients or work. */

export const globeNodes = [
  { name: 'Singapore', lat: 1.3521, lon: 103.8198 },
  { name: 'Dubai', lat: 25.2048, lon: 55.2708 },
  { name: 'Frankfurt', lat: 50.1109, lon: 8.6821 },
  { name: 'London', lat: 51.5072, lon: -0.1276 },
  { name: 'Tokyo', lat: 35.6762, lon: 139.6503 },
  { name: 'Sydney', lat: -33.8688, lon: 151.2093 },
  { name: 'Nairobi', lat: -1.2921, lon: 36.8219 },
  { name: 'Jakarta', lat: -6.2088, lon: 106.8456 },
  { name: 'Mumbai', lat: 19.076, lon: 72.8777 },
  { name: 'Delhi', lat: 28.6139, lon: 77.209 },
]
