// tests/coverage.test.ts - Verifies reference coverage map in docs/COVERAGE.md
import * as fs from 'fs';
import { describe, expect, it } from 'vitest';

export interface CoverageRow {
  subsection: string;
  status: 'done' | 'partial' | 'missing' | 'out of scope';
  missing: string;
  provingTest: string;
}

export function parseCoverageMap(filePath = 'docs/COVERAGE.md'): CoverageRow[] {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');
  const rows: CoverageRow[] = [];

  for (const line of lines) {
    if (!line.startsWith('|')) continue;
    const cols = line
      .split('|')
      .map((c) => c.trim())
      .slice(1, -1);
    if (cols.length < 4) continue;
    if (cols[0] === 'Subsection' || cols[0]?.startsWith('---')) continue;

    rows.push({
      subsection: cols[0]!,
      status: cols[1] as CoverageRow['status'],
      missing: cols[2]!,
      provingTest: cols[3]!,
    });
  }

  return rows;
}

export function parseResearchSubsections(researchPath = 'docs/RESEARCH.md'): { title: string; secNum: number }[] {
  const content = fs.readFileSync(researchPath, 'utf-8');
  const lines = content.split('\n');
  const subs: { title: string; secNum: number }[] = [];
  let currentSec = 0;

  for (const line of lines) {
    const secMatch = line.match(/^##\s+([0-9]+)\./);
    if (secMatch) {
      currentSec = parseInt(secMatch[1]!, 10);
    } else if (line.startsWith('### ')) {
      if (currentSec >= 1 && currentSec <= 8) {
        subs.push({
          title: line.replace(/^###\s+/, '').trim(),
          secNum: currentSec,
        });
      }
    }
  }

  return subs;
}

export function validateTestCase(provingTest: string): { valid: boolean; error?: string } {
  if (!provingTest || provingTest === '-') return { valid: true };
  const cases = provingTest.split(';').map((s) => s.trim()).filter(Boolean);
  if (cases.length === 0) return { valid: false, error: 'Empty proving test' };

  for (const c of cases) {
    const parts = c.split(' > ').map((s) => s.trim());
    if (parts.length < 2 || !parts[0] || !parts[1]) {
      return { valid: false, error: `Invalid format "${c}", expected "file > test title"` };
    }
    const [file, title] = parts;
    if (!fs.existsSync(file!)) {
      return { valid: false, error: `Test file "${file}" does not exist` };
    }
    const fileContent = fs.readFileSync(file!, 'utf-8');
    if (!fileContent.includes(title!)) {
      return { valid: false, error: `Test case "${title}" not found in "${file}"` };
    }
  }
  return { valid: true };
}

describe('Reference Coverage Map (docs/COVERAGE.md)', () => {
  it('every ### heading in RESEARCH.md sections 1 to 8 has a row in docs/COVERAGE.md', () => {
    const researchSubs = parseResearchSubsections();
    const rows = parseCoverageMap();

    expect(researchSubs.length).toBeGreaterThan(0);
    for (const sub of researchSubs) {
      const match = rows.find((r) => r.subsection === sub.title);
      expect(match, `Missing row in docs/COVERAGE.md for subsection "${sub.title}"`).toBeDefined();
    }
  });

  it('every done or partial row names a test case (file > it title) that exists in that file', () => {
    const rows = parseCoverageMap();
    const activeRows = rows.filter((r) => r.status === 'done' || r.status === 'partial');
    expect(activeRows.length).toBeGreaterThan(0);

    for (const r of activeRows) {
      const result = validateTestCase(r.provingTest);
      expect(result.valid, `Subsection "${r.subsection}": ${result.error}`).toBe(true);
    }
  });

  it('every partial or missing row cites the RESEARCH.md lines describing the missing part', () => {
    const rows = parseCoverageMap();
    const partialOrMissing = rows.filter((r) => r.status === 'partial' || r.status === 'missing');
    expect(partialOrMissing.length).toBeGreaterThan(0);

    for (const r of partialOrMissing) {
      expect(r.missing).toMatch(/RESEARCH lines?\s+\d+/i);
    }
  });

  it('negative test: fails when a ### heading of RESEARCH.md has no row', () => {
    const originalRows = parseCoverageMap();
    const truncatedRows = originalRows.filter((r) => !r.subsection.startsWith('1.1'));
    const researchSubs = parseResearchSubsections();

    const missingSub = researchSubs.find((sub) => !truncatedRows.some((r) => r.subsection === sub.title));
    expect(missingSub).toBeDefined();
    expect(missingSub!.title).toContain('1.1');
  });

  it('negative test: fails when a row names a test case that does not exist in that file', () => {
    const bogusTest = 'tests/fidelity.test.ts > Non-existent test case for negative check';
    const result = validateTestCase(bogusTest);
    expect(result.valid).toBe(false);
    expect(result.error).toContain('not found in "tests/fidelity.test.ts"');
  });
});
