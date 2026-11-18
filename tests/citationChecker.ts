import * as fs from 'fs';

export interface CitationCheckResult {
  file: string;
  lineNum: number;
  target: string;
  citedStartLine: number;
  citedEndLine: number;
  tokens: string[];
  matches: boolean;
  citedSnippet: string;
  codeSnippet: string;
}

export interface BareValueReport {
  file: string;
  lineNum: number;
  line: string;
  table: string;
}

export function checkCitationFidelity(
  filePath: string,
  researchPath = 'docs/RESEARCH.md',
  contentOverride?: string,
): { passed: CitationCheckResult[]; failed: CitationCheckResult[] } {
  const research = fs.readFileSync(researchPath, 'utf-8').split('\n');
  const content = contentOverride ?? fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');

  const passed: CitationCheckResult[] = [];
  const failed: CitationCheckResult[] = [];

  const splitWords = (str: string) => {
    const spaced = str
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/([a-zA-Z])([0-9])/g, '$1 $2')
      .replace(/([0-9])([a-zA-Z])/g, '$1 $2')
      .toLowerCase();
    return spaced.split(/[^a-z0-9]+/).filter((w) => w.length > 1);
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;

    // Skip file-level top comments (lines 1-3) and JSDoc lines
    if (i < 3 && line.trim().startsWith('//')) continue;
    if (line.trim().startsWith('*') || line.trim().startsWith('/**') || line.trim().startsWith('*/')) continue;
    if (!line.includes('//')) continue;

    // Skip unknown and tuned values where RESEARCH has no numbers
    if (line.includes('unknown: RESEARCH has no data') || line.includes('tuned: RESEARCH line')) {
      continue;
    }

    const commentPart = line.slice(line.indexOf('//') + 2);
    // Treat "line N", "lines N-M", and "docs/RESEARCH.md line N" the same way in // comments
    const citationRegex = /\b(?:(?:docs\/RESEARCH\.md\s+|RESEARCH\.md\s+)?lines?\s+(\d+)(?:\s*(?:-|to|& (?:line\s*)?)\s*(\d+))?)/i;
    const match = commentPart.match(citationRegex);
    if (!match) continue;

    const startLine = parseInt(match[1]!, 10);
    const endLine = match[2] ? parseInt(match[2]!, 10) : startLine;

    // Normalize cited lines from docs/RESEARCH.md:
    const citedLines = research.slice(startLine - 1, endLine).join(' ');
    const citedText = citedLines.toLowerCase();
    const normalizedCited = citedText
      .replace(/\$(\d+),(\d+)/g, '$1$2')
      .replace(/(\d+),(\d+)/g, '$1$2');
    const citedTextClean = ' ' + normalizedCited.replace(/[\*,\$\'\"\(\)\[\]\{\}_:\/\\=><;?.\-]/g, ' ') + ' ';

    // Identify code statements governed by this citation
    const codeStatements: string[] = [];
    const sameLineCode = line.replace(/\/\/.*$/, '').trim();
    if (sameLineCode.length > 0) {
      codeStatements.push(sameLineCode);
    } else {
      // Look at the following lines
      let blockDepth = 0;
      let currentStmt = '';
      for (let j = i + 1; j < Math.min(lines.length, i + 15); j++) {
        const raw = lines[j]!;
        if (/docs\/RESEARCH\.md/i.test(raw)) break;
        if (raw.trim().length === 0) continue;
        const codeOnly = raw.replace(/\/\/.*$/, '').trim();

        if (codeOnly.includes('{')) blockDepth += (codeOnly.match(/\{/g) || []).length;
        if (codeOnly.includes('}')) blockDepth -= (codeOnly.match(/\}/g) || []).length;

        // Skip plain block opening like `if (cars[...]) {`
        if (/^if\s*\(.*\{\s*$/.test(codeOnly)) continue;

        currentStmt += ' ' + codeOnly;
        if (codeOnly.includes(';') || (blockDepth === 0 && codeOnly.includes('},'))) {
          if (currentStmt.trim().length > 0) {
            codeStatements.push(currentStmt.trim());
          }
          currentStmt = '';
          // If we found a skills or upgrades statement or we are not in a block, break
          if (blockDepth <= 0 || /Skills|Upgrades/.test(codeOnly)) {
            // keep collecting if there's another statement in the block
          }
        }
        if (blockDepth <= 0 && codeStatements.length > 0) break;
      }
      if (currentStmt.trim().length > 0) {
        codeStatements.push(currentStmt.trim());
      }
    }

    // Check each code statement
    for (const codeStr of codeStatements) {
      // Skip unknown and tuned values where RESEARCH has no numbers
      if (
        codeStr.includes('unknown: RESEARCH has no data') ||
        line.includes('unknown: RESEARCH has no data') ||
        line.includes('tuned: RESEARCH line') ||
        codeStr.includes('tuned: RESEARCH line')
      ) {
        continue;
      }
      // Skip plain lookup references like `bossDef = PLANET_BOSSES[...]` where no car stat is defined
      if (/bossDef\s*=\s*PLANET_BOSSES/.test(codeStr)) {
        continue;
      }

      // Extract value tokens
      const tokens = new Set<string>();

      // 1. Quoted strings in code
      for (const m of codeStr.matchAll(/['"]([^'"]+)['"]/g)) {
        for (const w of splitWords(m[1]!)) tokens.add(w);
      }

      // 2. Multi-digit numbers and hex colors
      for (const m of codeStr.matchAll(/\b\d{2,}\b|0x[0-9a-fA-F]+/g)) {
        tokens.add(m[0]!.toLowerCase());
      }

      // 3. Identifiers on value side of : or =
      const parts = codeStr.split(/[:=]/);
      for (let p = 1; p < parts.length; p++) {
        const valSide = parts[p]!;
        for (const m of valSide.matchAll(/\b[a-zA-Z_][a-zA-Z0-9_]*\b/g)) {
          for (const w of splitWords(m[0]!)) {
            if (
              !['const', 'let', 'var', 'as', 'true', 'false', 'null', 'undefined', 'champ', 'division', 'upgrades', 'return', 'math', 'min', 'max'].includes(w)
            ) {
              tokens.add(w);
            }
          }
        }
      }

      // Function declarations
      const fnMatch = codeStr.match(/function\s+([a-zA-Z0-9_]+)\s*\(([^)]*)\)/);
      if (fnMatch) {
        for (const w of splitWords(fnMatch[1]!)) tokens.add(w);
        for (const w of splitWords(fnMatch[2]!)) tokens.add(w);
      }

      // 4. Single-digit numbers (1-9) only if no identifiers exist
      if (tokens.size === 0) {
        for (const m of codeStr.matchAll(/\b\d\b/g)) {
          tokens.add(m[0]!);
        }
      }

      const tokenList = Array.from(tokens);
      if (tokenList.length === 0) continue;

      const matches = tokenList.some((t) => {
        if (t.length <= 1) {
          return citedTextClean.includes(' ' + t + ' ');
        }
        return citedTextClean.includes(' ' + t + ' ') || (t.length > 2 && citedTextClean.includes(t));
      });

      let target = 'value';
      if (/ripSkills/i.test(codeStr)) target = 'Rip';
      else if (/shredSkills/i.test(codeStr)) target = 'Shred';
      else if (/bossSkills|bossUpgrades/i.test(codeStr)) target = 'boss';

      const item: CitationCheckResult = {
        file: filePath,
        lineNum: i + 1,
        target,
        citedStartLine: startLine,
        citedEndLine: endLine,
        tokens: tokenList,
        matches,
        citedSnippet: citedLines.slice(0, 80),
        codeSnippet: codeStr.slice(0, 80),
      };

      if (matches) passed.push(item);
      else failed.push(item);
    }
  }

  return { passed, failed };
}

export function findBareValuesInFile(filePath: string, contentOverride?: string): BareValueReport[] {
  const content = contentOverride ?? fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');

  const citationOrUnknown = /\/\/\s*(?:.*?\b)?(?:(?:docs\/RESEARCH\.md\s+|RESEARCH\.md\s+)?lines?\s+\d+|unknown:\s*RESEARCH has no data|tuned:\s*RESEARCH line \d+)/i;
  const results: BareValueReport[] = [];

  let inDataTable = false;
  let currentTable = '';
  let tableBraceDepth = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;

    const tableMatch = line.match(/(?:export\s+const\s+|const\s+)([A-Z0-9_]+|ripSkills|shredSkills|bossSkills)\b/);
    if (tableMatch) {
      inDataTable = true;
      currentTable = tableMatch[1]!;
    } else if (filePath.endsWith('carStats.ts') && /computeCarPhysics\s*\(/.test(line)) {
      inDataTable = true;
      currentTable = 'computeCarPhysics';
    }

    if (!inDataTable) continue;

    const openBraces = (line.match(/\{/g) || []).length + (line.match(/\[/g) || []).length;
    const closeBraces = (line.match(/\}/g) || []).length + (line.match(/\]/g) || []).length;
    tableBraceDepth += openBraces - closeBraces;

    const codePart = line.replace(/\/\/.*$/, '').trim();
    if (codePart.length > 0) {
      const hasPropValue = /:\s*(?:'[^']*'|"[^"]*"|\b\d+\b|0x[0-9a-fA-F]+)/.test(codePart);
      const hasArrayVal = /^\s*(?:'[^']*'|"[^"]*"|\b\d+\b|0x[0-9a-fA-F]+)\s*,?$/.test(codePart);
      const hasConstVal = /=\s*(?:'[^']*'|"[^"]*"|\b\d+\b|0x[0-9a-fA-F]+)\s*;?$/.test(codePart);

      if (hasPropValue || hasArrayVal || hasConstVal) {
        let covered = citationOrUnknown.test(line);
        if (!covered) {
          for (let j = i - 1; j >= Math.max(0, i - 15); j--) {
            const prevLine = lines[j]!;
            if (citationOrUnknown.test(prevLine)) {
              covered = true;
              break;
            }
            if (/^\s*(?:export\s+)?(?:const|function|interface|type)\s+/.test(prevLine) && !prevLine.includes(currentTable)) {
              break;
            }
          }
        }
        if (!covered) {
          results.push({
            file: filePath,
            lineNum: i + 1,
            line: line.trim(),
            table: currentTable,
          });
        }
      }
    }

    if (tableBraceDepth <= 0 && (line.includes(';') || line.includes('} as const;') || line.includes('];'))) {
      inDataTable = false;
      currentTable = '';
      tableBraceDepth = 0;
    }
  }

  return results;
}
