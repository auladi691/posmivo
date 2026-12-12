#!/usr/bin/env node
/**
 * Posmivo — Permanent Automated Design System, Token Integrity, Legacy Naming & Contrast Gate
 *
 * Enforces:
 *  1. Required single-source-of-truth docs, workspace skill, and canonical entry points exist.
 *  2. Zero broken relative Markdown links across project-owned docs.
 *  3. Single `:root` token declaration authority (apps/web/app/tokens.css only).
 *  4. Light-only appearance: no Dark token block, OS `prefers-color-scheme: dark` rule, or dark selector in app CSS.
 *  5. Mathematical WCAG 2.2 AA contrast verification across Light semantic pairs (text, buttons, status, focus).
 *  6. Zero undefined CSS custom properties (`var(--...)`) across shared components and stylesheets.
 *  7. Zero legacy versioned filenames (`v8-tokens.css`, `mobile-v4.css`, `cashier-pilot.css`,
 *     `v8-components.css`, `design-tokens.css`) or active legacy imports (`components/v8`, `lib/v8`, `V8Button`).
 *  8. Zero deprecated Passport/TDS blue (#007cff / #0064d2) or legacy Astryx forest green (#294b38)
 *     in core Velodrome tokens, stylesheets, or shared components.
 *  9. Zero em-dash (`—`) in active TSX/locale UI copy (Anti-Slop R-02).
 * 10. No theme switcher code paths remain (ThemeSwitcher, useOptionalTheme, THEME_MODE_ENABLED).
 * 11. CSS `!important` budget check prevents new override accumulation.
 */

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const ROOT = process.cwd();
const errors = [];
const warnings = [];

function rel(p) {
  return path.relative(ROOT, p).replace(/\\/g, '/');
}

function read(file) {
  return fs.readFileSync(path.join(ROOT, file), 'utf8');
}

function exists(file) {
  return fs.existsSync(path.join(ROOT, file));
}

function walkFiles(dir, extFilter, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (
      ['node_modules', '.git', 'dist', 'build', 'artifacts', 'coverage'].includes(entry.name) ||
      // Agent worktrees are disposable full repository copies, not project-owned docs.
      path.relative(ROOT, path.join(dir, entry.name)) === path.join('.claude', 'worktrees') ||
      entry.name.startsWith('.next')
    ) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, extFilter, out);
    } else if (entry.isFile() && extFilter(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// 1. Required Single-Source-of-Truth Files & Canonical Entry Points
// ---------------------------------------------------------------------------
const requiredFiles = [
  'AGENTS.md',
  'DESIGN.md',
  'BRAND_GUIDELINES.md',
  'README.md',
  'docs/architecture.md',
  'docs/business-rules.md',
  'docs/development.md',
  'design-system/foundations.md',
  'design-system/design-tokens.md',
  'design-system/components.md',
  'design-system/layout.md',
  'design-system/navigation.md',
  'design-system/responsive.md',
  'design-system/interactions.md',
  'design-system/accessibility.md',
  'design-system/themes.md',
  'design-system/content-guidelines.md',
  'design-system/TONE_OF_VOICE.md',
  'design-system/ASSETS.md',
  'quality/ui-audit.md',
  'quality/browser-verification.md',
  'quality/device-matrix.md',
  'quality/theme-verification.md',
  'quality/visual-regression.md',
  'quality/testing.md',
  'quality/acceptance-criteria.md',
  '.agents/skills/design-system-guardian/SKILL.md',
  'apps/web/app/tokens.css',
  'apps/web/app/shared-components.css',
  'apps/web/app/responsive-mobile.css',
  'apps/web/app/cashier.css',
  'apps/web/components/design-system/index.ts',
  'scripts/visual-regression.mjs',
];

for (const file of requiredFiles) {
  if (!exists(file)) {
    errors.push(`[DOCS/ARCH] Missing required authoritative file: ${file}`);
  }
}

// ---------------------------------------------------------------------------
// 2. Markdown Relative Link Integrity Audit
// ---------------------------------------------------------------------------
const mdFiles = walkFiles(ROOT, (name) => name.endsWith('.md')).filter((full) => {
  const r = rel(full);
  return !(r.startsWith('.agents/skills/') && !r.startsWith('.agents/skills/design-system-guardian'));
});
const linkRe = /!?\[[^\]]*\]\(([^)]+)\)/g;
let brokenLinks = 0;

for (const file of mdFiles) {
  const raw = fs.readFileSync(file, 'utf8');
  const content = raw.replace(/```[\s\S]*?```/g, '');
  let match;
  while ((match = linkRe.exec(content)) !== null) {
    const rawTarget = match[1].trim().split(/\s+/)[0].replace(/^<|>$/g, '');
    if (
      !rawTarget ||
      rawTarget.startsWith('#') ||
      /^(https?:|mailto:|tel:|file:|data:)/i.test(rawTarget)
    ) {
      continue;
    }
    const cleanPath = rawTarget.split('#')[0].split('?')[0];
    if (!cleanPath) continue;
    const resolved = cleanPath.startsWith('/')
      ? path.join(ROOT, cleanPath)
      : path.resolve(path.dirname(file), decodeURIComponent(cleanPath));
    if (!fs.existsSync(resolved)) {
      const relativeFile = rel(file);
      brokenLinks += 1;
      errors.push(`[LINKS] Broken relative link in ${relativeFile} -> ${rawTarget}`);
    }
  }
}

// ---------------------------------------------------------------------------
// 3. Legacy Versioned Files & Active Import Guard
// ---------------------------------------------------------------------------
const forbiddenLegacyPaths = [
  'apps/web/app/v8-tokens.css',
  'apps/web/app/v8-components.css',
  'apps/web/app/design-tokens.css',
  'apps/web/app/mobile-v4.css',
  'apps/web/app/cashier-pilot.css',
  'apps/web/components/v8',
  'apps/web/lib/v8',
];

for (const legacy of forbiddenLegacyPaths) {
  if (exists(legacy)) {
    errors.push(`[LEGACY] Deprecated versioned path still exists: ${legacy}`);
  }
}

const tsFiles = walkFiles(path.join(ROOT, 'apps/web'), (name) => /\.(ts|tsx)$/.test(name));
const legacyImportRe = /(?:components\/v8|lib\/v8|\bV8Button\b|\bV8DataTable\b|\bV8RootProviders\b|\bZenithServiceIcon\b)/;

for (const file of tsFiles) {
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, idx) => {
    if (legacyImportRe.test(line)) {
      errors.push(`[LEGACY] Active legacy reference in ${rel(file)}:${idx + 1}: ${line.trim().slice(0, 90)}`);
    }
  });
}

// ---------------------------------------------------------------------------
// 4. Single `:root` Token Authority & Theme Contrast Audit (apps/web/app/tokens.css)
// ---------------------------------------------------------------------------
const cssFiles = walkFiles(path.join(ROOT, 'apps/web/app'), (name) => name.endsWith('.css'));
for (const file of cssFiles) {
  const r = rel(file);
  if (r === 'apps/web/app/tokens.css') continue;
  const txt = fs.readFileSync(file, 'utf8');
  if (/(?:^|\n)\s*:root(?:\[[^\]]+\]|\.dark)?\s*\{/.test(txt)) {
    errors.push(`[CSS] Duplicate :root token block outside apps/web/app/tokens.css in ${r}`);
  }
}

const tokensPath = 'apps/web/app/tokens.css';
const tokensCss = read(tokensPath);

const lightBlockMatch = tokensCss.match(/:root\s*\{([\s\S]*?)\n\}/);
if (!lightBlockMatch) errors.push(`[TOKENS] Missing :root Light token block in ${tokensPath}`);
if (!/color-scheme:\s*light\s*;/.test(lightBlockMatch?.[1] ?? '')) {
  errors.push(`[THEME] :root must declare 'color-scheme: light' in ${tokensPath}`);
}
// Light-only: dark selectors or OS dark media queries would let a stale class or OS setting recolor the POS.
for (const file of cssFiles) {
  const txt = fs.readFileSync(file, 'utf8');
  if (/prefers-color-scheme:\s*dark|data-theme=['"]dark|html\.dark|:root\.dark/.test(txt)) {
    errors.push(`[THEME] Dark-mode rule found in light-only stylesheet ${rel(file)}`);
  }
}

function parseVars(block) {
  const map = new Map();
  const varRe = /(--[a-z0-9-]+)\s*:\s*([^;]+);/gi;
  let m;
  while ((m = varRe.exec(block)) !== null) {
    map.set(m[1].trim(), m[2].trim());
  }
  return map;
}

function resolveColor(name, map, seen = new Set()) {
  if (seen.has(name)) return null;
  seen.add(name);
  const val = map.get(name);
  if (!val) return null;
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(val)) return val.toLowerCase();
  const ref = val.match(/^var\(\s*(--[a-z0-9-]+)\s*(?:,[^)]+)?\)$/i);
  if (ref) return resolveColor(ref[1], map, seen);
  return null;
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fgHex, bgHex) {
  const l1 = luminance(fgHex);
  const l2 = luminance(bgHex);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const contrastPairs = [
  // Text on surfaces
  ['--vd-ink', '--vd-canvas', 4.5, 'Primary ink on canvas'],
  ['--vd-ink', '--vd-surface', 4.5, 'Primary ink on surface'],
  ['--vd-ink-2', '--vd-surface', 4.5, 'Secondary ink on surface'],
  ['--vd-ink-3', '--vd-surface', 4.5, 'Muted ink on surface'],
  ['--vd-ink-3', '--vd-canvas', 4.5, 'Muted ink on canvas'],
  // Buttons: default and hover/pressed for each role
  ['--primary-foreground', '--primary', 4.5, 'Primary button label'],
  ['--primary-foreground', '--primary-deep', 4.5, 'Primary button label (hover/pressed)'],
  ['--primary-deep', '--primary-soft', 4.5, 'Secondary button label'],
  ['--primary-deep', '--tds-b200', 4.5, 'Secondary button label (hover/pressed)'],
  ['--vd-ink', '--color-background-hover', 4.5, 'Tertiary button label (hover)'],
  ['--primary-deep', '--vd-surface', 4.5, 'Link button label on surface'],
  ['--color-critical-foreground', '--color-critical-background', 4.5, 'Destructive button label'],
  ['--primary-foreground', '--color-critical-action', 4.5, 'Danger-solid button label'],
  ['--ring', '--vd-surface', 3.0, 'Focus ring on surface'],
  ['--ring', '--vd-canvas', 3.0, 'Focus ring on canvas'],
  // Form fields (filled input)
  ['--vd-ink', '--vd-field', 4.5, 'Input value on filled field'],
  ['--vd-ink-3', '--vd-field', 4.5, 'Placeholder on filled field'],
  ['--color-border-control', '--vd-surface', 3.0, 'Control border on surface'],
  ['--color-border-control', '--vd-canvas', 3.0, 'Control border on canvas'],
  ['--color-critical-foreground', '--vd-surface', 4.5, 'Field error text on surface'],
  // Status and feedback
  ['--vd-accent-ink', '--lime-500', 4.5, 'Accent ink on lime-500'],
  ['--vd-accent-ink', '--lime-300', 4.5, 'Accent ink on lime-300'],
  ['--color-success-foreground', '--color-success-background', 4.5, 'Success text on success bg'],
  ['--color-warning-foreground', '--color-warning-background', 4.5, 'Warning text on warning bg'],
  ['--color-critical-foreground', '--color-critical-background', 4.5, 'Critical text on critical bg'],
  ['--color-info-foreground', '--color-info-background', 4.5, 'Info text on info bg'],
  ['--color-neutral-foreground', '--color-neutral-background', 4.5, 'Neutral text on neutral bg'],
  ['--color-success-foreground', '--vd-surface', 4.5, 'Success text on surface'],
  ['--color-warning-foreground', '--vd-surface', 4.5, 'Warning text on surface'],
];

const contrastSummary = [];

if (lightBlockMatch) {
  const vars = parseVars(lightBlockMatch[1]);
  const modeName = 'Light';
  for (const [fgVar, bgVar, minRatio, label] of contrastPairs) {
    const fg = resolveColor(fgVar, vars);
    const bg = resolveColor(bgVar, vars);
    if (!fg || !bg) {
      errors.push(`[CONTRAST:${modeName}] Unresolved token pair ${fgVar} (${fg}) on ${bgVar} (${bg})`);
      continue;
    }
    const ratio = contrastRatio(fg, bg);
    contrastSummary.push({ modeName, label, fg, bg, ratio: Number(ratio.toFixed(2)), minRatio });
    if (ratio < minRatio) {
      errors.push(
        `[CONTRAST:${modeName}] FAIL ${label}: ${fg} on ${bg} = ${ratio.toFixed(2)}:1 (min ${minRatio}:1)`,
      );
    }
  }
}

// ---------------------------------------------------------------------------
// 5. Undefined CSS Custom Property Detection (Components + Stylesheets)
// ---------------------------------------------------------------------------
const allDefinedVars = new Set([
  '--font-public-sans',
  '--font-heading',
  '--font-sans',
  '--fade-start',
  '--fade-end',
  '--visual-viewport-height',
  '--brand-accent',
  '--brand-vivid',
  '--brand-line',
  '--brand-wash',
  '--brand-track',
  '--color-accent-muted',
  '--color-on-accent',
  '--tinted-label',
  '--surface-tint',
  '--surface-tint-foreground',
  '--sidebar-primary',
  '--sidebar-primary-foreground',
  '--sidebar-accent',
  '--sidebar-accent-foreground',
]);

for (const file of cssFiles) {
  const txt = fs.readFileSync(file, 'utf8');
  for (const m of txt.matchAll(/(--[a-z0-9_-]+)\s*:/gi)) {
    allDefinedVars.add(m[1]);
  }
}

const dsComponentFiles = walkFiles(
  path.join(ROOT, 'apps/web/components/design-system'),
  (name) => name.endsWith('.tsx') && !name.includes('.test.'),
);

let undefinedVarCount = 0;
for (const file of [...cssFiles, ...dsComponentFiles]) {
  const txt = fs.readFileSync(file, 'utf8');
  for (const m of txt.matchAll(/var\(\s*(--[a-z0-9_-]+)\s*\)/gi)) {
    if (!allDefinedVars.has(m[1])) {
      undefinedVarCount++;
      errors.push(`[TOKENS] Undefined CSS variable ${m[1]} (no fallback) in ${rel(file)}`);
    }
  }
}

// ---------------------------------------------------------------------------
// 6. Guard Against Deprecated Passport Blue / Legacy Forest Green Drift
// ---------------------------------------------------------------------------
const forbiddenPatterns = [
  { regex: /#007cff\b/i, label: 'Deprecated Passport blue (#007CFF)' },
  { regex: /#0064d2\b/i, label: 'Deprecated Passport blue (#0064D2)' },
  { regex: /#294b38\b/i, label: 'Deprecated legacy forest green (#294B38)' },
];

const guardedFiles = [
  'apps/web/app/tokens.css',
  'apps/web/app/velodrome.css',
  'apps/web/app/velodrome-hig.css',
  'apps/web/app/dashboard.module.css',
  'apps/web/app/pin-login.module.css',
  'apps/web/app/cashier.css',
  'apps/web/app/responsive-mobile.css',
  'apps/web/components/design-system/button.tsx',
  'apps/web/components/design-system/card-kpi.tsx',
  'apps/web/components/design-system/badge-chip.tsx',
  'apps/web/components/design-system/tabs-segmented.tsx',
  'apps/web/components/design-system/overlay-dialog-sheet.tsx',
  'apps/web/components/design-system/states-feedback.tsx',
  'apps/web/components/design-system/app-menus.tsx',
  'apps/web/components/design-system/navigation.tsx',
  'apps/web/app/brand-theme.ts',
  'apps/web/app/app-pages.css',
  'packages/contracts/src/brand.ts',
];

// Frozen illustration art (design-system/ASSETS.md) keeps its original blue palette and must not be
// recoloured. Exempt from the Passport blue rules only, in these two files only; the forest-green rule
// and every other file stay enforced.
const PROTECTED_ILLUSTRATION_FILES = new Set(['apps/web/app/ui-illustration.tsx', 'apps/web/app/mobile-home-icons.tsx']);
const webSourceFiles = [...tsFiles, ...cssFiles].map(rel).filter((f) => !/\.test\.tsx?$/.test(f));
for (const file of new Set([...guardedFiles, ...webSourceFiles])) {
  if (!exists(file)) continue;
  const rules = PROTECTED_ILLUSTRATION_FILES.has(file)
    ? forbiddenPatterns.filter((r) => !r.label.includes('Passport'))
    : forbiddenPatterns;
  const lines = read(file).split('\n');
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('/*') || trimmed.startsWith('*') || trimmed.startsWith('//')) return;
    // Legacy values kept only so stored data can be mapped back to the current accent.
    if (line.includes('audit:legacy-map')) return;
    for (const rule of rules) {
      if (rule.regex.test(line)) {
        errors.push(`[DRIFT] ${file}:${idx + 1} contains ${rule.label}`);
      }
    }
  });
}

// ---------------------------------------------------------------------------
// 7. Anti-Slop R-02 (No Em-Dash in UI TSX/Locale Copy) & Theme Flag Guard
// ---------------------------------------------------------------------------
for (const file of tsFiles) {
  if (file.includes('.test.')) continue;
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) return;
    if (line.includes('—')) {
      errors.push(`[ANTISLOP:R-02] Em-dash found in active UI/code ${rel(file)}:${idx + 1}`);
    }
  });
}

const brandThemeTs = read('apps/web/app/brand-theme.ts');
if (/THEME_MODE_ENABLED|brandThemeForMode/.test(brandThemeTs)) {
  errors.push('[THEME] Retired theme-mode code found in apps/web/app/brand-theme.ts');
}
for (const file of walkFiles(path.join(ROOT, 'apps/web'), (name) => /\.(tsx?|mjs)$/.test(name))) {
  const r = rel(file);
  if (r.includes('node_modules') || r.includes('/.next')) continue;
  if (/\b(ThemeSwitcher|useOptionalTheme|ThemeProvider)\b|lib\/design-system\/theme['"]/.test(fs.readFileSync(file, 'utf8'))) {
    errors.push(`[THEME] Retired theme switcher reference in ${r}`);
  }
}

// ---------------------------------------------------------------------------
// 8. CSS !important Budget Check (Prevents New Override Bloat)
// ---------------------------------------------------------------------------
// Per-file ceiling = real count after the 2026-11-28 cascade/specificity cleanup (inert and
// redundant effective declarations removed). Lower only; files not listed allow zero. Remaining
// entries are justified exceptions: print/receipt ink-on-white, WCAG reduced-motion, [hidden] /
// keyboard-open / fullscreen-modal hides, sr-only native inputs, coarse-pointer touch floor,
// unlayered CSS-module hooks, and Tailwind @layer utilities overrides on shared components.
const IMPORTANT_ALLOWLIST = {
  'apps/web/app/velodrome-hig.css': 48,
  'apps/web/app/date-range-picker.module.css': 7,
  'apps/web/app/select-control.module.css': 7,
  'apps/web/app/styles.css': 7,
  'apps/web/app/responsive-mobile.css': 3,
  'apps/web/app/shared-components.css': 2,
  'apps/web/app/cashier.css': 1,
  'apps/web/app/tokens.css': 1,
  'apps/web/app/velodrome.css': 1,
};
let totalImportant = 0;
for (const file of cssFiles) {
  const count = (fs.readFileSync(file, 'utf8').match(/!important/g) || []).length;
  totalImportant += count;
  const cap = IMPORTANT_ALLOWLIST[rel(file)] ?? 0;
  if (count > cap) errors.push(`[CSS] ${rel(file)} has ${count} !important (allowed ${cap}); fix cascade/specificity instead`);
}
const MAX_IMPORTANT_BUDGET = Object.values(IMPORTANT_ALLOWLIST).reduce((a, b) => a + b, 0);

// ---------------------------------------------------------------------------
// Output Report
// ---------------------------------------------------------------------------
console.log('Posmivo Design System, Token Integrity & Anti-Slop Enforcement Audit');
console.log('====================================================================');
console.log(`- Authoritative files verified : ${requiredFiles.length}`);
console.log(`- Markdown files link-checked  : ${mdFiles.length} (${brokenLinks} broken)`);
console.log(`- Contrast pairs verified      : ${contrastSummary.length} (Light only)`);
console.log(`- Undefined CSS vars checked   : ${cssFiles.length + dsComponentFiles.length} files (${undefinedVarCount} undefined)`);
console.log(`- Guarded core UI files        : ${guardedFiles.length}`);
console.log(`- CSS !important budget        : ${totalImportant}/${MAX_IMPORTANT_BUDGET}`);

if (warnings.length > 0) {
  console.log('\nWarnings:');
  for (const w of warnings) console.log(`  ! ${w}`);
}

if (errors.length > 0) {
  console.error(`\nFAILED with ${errors.length} error(s):`);
  for (const e of errors) console.error(`  x ${e}`);
  process.exit(1);
}

console.log('\nPASS — All design system, token, contrast, legacy naming, Anti-Slop, and doc checks passed.');
