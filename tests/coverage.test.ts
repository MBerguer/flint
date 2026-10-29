// tests/coverage.test.ts - Verifies reference coverage map in docs/COVERAGE.md
import * as fs from 'fs';
import * as path from 'path';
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

  it('every done row names a test that exists on disk', () => {
    const rows = parseCoverageMap();
    const doneRows = rows.filter((r) => r.status === 'done');
    expect(doneRows.length).toBeGreaterThan(0);

    for (const r of doneRows) {
      const testPath = r.provingTest.split(' ')[0]!;
      expect(fs.existsSync(testPath), `Test file "${testPath}" cited for "${r.subsection}" does not exist`).toBe(true);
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
    // Simulate omitting 1.1 Core loop
    const truncatedRows = originalRows.filter((r) => !r.subsection.startsWith('1.1'));
    const researchSubs = parseResearchSubsections();

    const missingSub = researchSubs.find((sub) => !truncatedRows.some((r) => r.subsection === sub.title));
    expect(missingSub).toBeDefined();
    expect(missingSub!.title).toContain('1.1');
  });
});
