import { describe, expect, it } from 'vitest';
import {
  buildSnippet,
  createEngineFromDocs,
  extractQueryTerms,
  findBestHeadingAnchor,
  normalizeQuery,
  type SearchDoc,
} from './searchService';

const SAMPLE_DOCS: SearchDoc[] = [
  {
    id: 'BCA60117/m3',
    subjectCode: 'BCA60117',
    subjectName: 'Cyber Security',
    moduleNumber: 3,
    title: 'Cryptography',
    headingAnchors: [
      { id: '21-symmetric-encryption', text: '2.1 Symmetric Encryption' },
      { id: '22-rsa-cryptosystem', text: '2.2 RSA Cryptosystem' },
    ],
    topics: ['RSA', 'Diffie-Hellman', 'Hashing'],
    text: 'Cryptography protects confidentiality and integrity. The RSA algorithm uses public and private exponents modulo n = p times q.',
  },
  {
    id: 'BCA60119/m2',
    subjectCode: 'BCA60119',
    subjectName: 'Cloud Computing',
    moduleNumber: 2,
    title: 'Cloud Computing Architecture',
    headingAnchors: [{ id: '41-sla-availability', text: '4.1 SLA and Availability' }],
    topics: ['SLA', 'IaaS', 'PaaS', 'SaaS'],
    text: 'Service level agreements define uptime percentages like 99.9% and cloud bursting strategies.',
  },
];

describe('searchService', () => {
  it('normalizes whitespace and extracts unique terms', () => {
    expect(normalizeQuery('  RSA   encryption \n  ')).toBe('RSA encryption');
    expect(extractQueryTerms('RSA & rsa-key a')).toEqual(['rsa', 'key']);
  });

  it('finds best matching heading anchor and builds highlighted snippet window', () => {
    const anchor = findBestHeadingAnchor(SAMPLE_DOCS[0]!, ['rsa']);
    expect(anchor?.id).toBe('22-rsa-cryptosystem');

    const snippet = buildSnippet(SAMPLE_DOCS[0]!.text, ['rsa'], 60);
    expect(snippet.toLowerCase()).toContain('rsa');
  });

  it('supports boosted, prefix, and fuzzy MiniSearch queries', async () => {
    const { engine } = await createEngineFromDocs(SAMPLE_DOCS);
    const exact = engine.search('RSA');
    expect(exact[0]?.id).toBe('BCA60117/m3');

    const prefix = engine.search('crypt');
    expect(prefix[0]?.id).toBe('BCA60117/m3');

    const fuzzy = engine.search('crytpography');
    expect(fuzzy[0]?.id).toBe('BCA60117/m3');
  });
});
