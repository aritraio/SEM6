import { describe, expect, it } from 'vitest';
import { getModule } from '../src/data/curriculum.ts';
import {
  findUnescapedCurrencyDollars,
  keywordCovered,
  validateManifest,
  validateModuleMarkdown,
} from './validator-core';

function buildValidFixture(): string {
  const filler =
    'Mobile commerce enables wireless applications over cellular networks using regulated wireless spectrum. ' +
    'Students study technologies for mobile commerce, modern wireless technologies, and the evolution across ' +
    'generations in wireless communication from 1G to 5G. Security issues about cellular technology include ' +
    'eavesdropping, SIM cloning, and rogue base stations. ';
  const repeated = filler.repeat(32);

  return `# Module 4: Mobile Commerce

## 0. Syllabus Map
- [ ] Mobile commerce

## 1. Simple Overview
${repeated}

## 2. Core Concepts
${filler}

## 3. Diagrams
\`\`\`mermaid
---
accTitle: M-commerce flow
accDescr: Device to merchant over cellular network
---
flowchart TD
  A["Mobile Device"] --> B["Cellular Network"]
  B --> C["Gateway"]
\`\`\`
**Figure 1. M-commerce architecture flow.**

## 4. Formulas & Worked Examples
Inline math $E = mc^2$ and display math:

$$
R = B \\log_2(1 + \\text{SNR})
$$

## 5. Exam Focus
Compare 1G through 5G carefully for 5 marks.

## 6. Quick Revision
- Mobile commerce uses wireless spectrum and cellular networks.

## 7. Practice Questions
::::exercise{title="Q1 · 2 marks"}
Define mobile commerce.
:::answer
Mobile commerce (m-commerce) is the buying and selling of goods and services using wireless handheld devices connected over cellular or Wi-Fi networks.
:::
::::

::::exercise{title="Q2 · 2 marks"}
Name two cellular security risks.
:::answer
Two cellular security risks are rogue base stations (IMSI catchers) and wireless eavesdropping over poorly encrypted radio links.
:::
::::

::::exercise{title="Q3 · 5 marks"}
Explain wireless generations.
:::answer
1G introduced analog voice, 2G added digital voice and SMS, 3G introduced packet data, 4G delivered all-IP LTE broadband, and 5G supports high-bandwidth low-latency applications.
:::
::::
`;
}

describe('validator-core', () => {
  const mod = getModule('BCA60116', 4)!;

  it('validates canonical curriculum manifest with zero issues', () => {
    expect(validateManifest()).toEqual([]);
  });

  it('passes a well-formed fixture module', () => {
    const result = validateModuleMarkdown(mod, buildValidFixture(), { checkRelativeLinks: false });
    expect(result.errors).toEqual([]);
    expect(result.diagrams).toBe(1);
    expect(result.exercises).toBe(3);
  });

  it('catches missing keywords outside section 0', () => {
    const bad = buildValidFixture().replace(/wireless spectrum/gi, 'radio band');
    const result = validateModuleMarkdown(mod, bad, { checkRelativeLinks: false });
    expect(result.errors.some((e) => e.code === 'MISSING_KEYWORDS')).toBe(true);
  });

  it('catches invalid KaTeX math', () => {
    const bad = buildValidFixture().replace('E = mc^2', '\\frac{1}{');
    const result = validateModuleMarkdown(mod, bad, { checkRelativeLinks: false });
    const mathErr = result.errors.find((e) => e.code === 'MATH_COMPILE');
    expect(mathErr).toBeDefined();
    expect(mathErr?.message).toMatch(/ParseError|Expected/i);
  });

  it('flags unescaped currency dollars', () => {
    expect(findUnescapedCurrencyDollars('The phone costs $500 today.')).toHaveLength(1);
    expect(findUnescapedCurrencyDollars('The phone costs \\$500 or ₹500 today.')).toHaveLength(0);
    const bad = buildValidFixture().replace('Compare 1G', 'Costs $500 to $900. Compare 1G');
    const result = validateModuleMarkdown(mod, bad, { checkRelativeLinks: false });
    expect(result.errors.some((e) => e.code === 'UNESCAPED_CURRENCY')).toBe(true);
  });

  it('catches exercise missing answer block and raw HTML and Mermaid click', () => {
    const bad = buildValidFixture()
      .replace(/:::answer\nDefine[\s\S]*?:::/, '')
      .replace('Define mobile commerce.', '<div>Define</div>')
      .replace('B --> C["Gateway"]', 'B --> C["Gateway"]\n  click C "https://example.com"');
    const result = validateModuleMarkdown(mod, bad, { checkRelativeLinks: false });
    const codes = new Set(result.errors.map((e) => e.code));
    expect(codes.has('RAW_HTML')).toBe(true);
    expect(codes.has('MERMAID_CLICK')).toBe(true);
    expect(codes.has('MERMAID_EXTERNAL_URL')).toBe(true);
  });

  it('matches keywords with approved synonyms', () => {
    expect(keywordCovered('We use the IT Act 2000 for cyber law.', 'Information Technology Act 2000')).toBe(
      true,
    );
  });
});
