// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { fileKind, MAX_IMPORT_BYTES, readResumeFile, readJobFile } from './readResumeFile.ts';

const file = (bytes: BlobPart, name: string) => new File([bytes], name);

describe('reading an import file', () => {
  it('detects the format from the first bytes, not the name', () => {
    expect(fileKind(new TextEncoder().encode('%PDF-1.7'))).toBe('pdf');
    expect(fileKind(new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0]))).toBe('docx');
    expect(fileKind(new TextEncoder().encode('hello'))).toBeUndefined();
  });

  it('refuses other formats, explaining what to do with an old .doc file', async () => {
    await expect(readResumeFile(file('plain text', 'resume.txt'))).rejects.toThrow(
      'Only PDF and Word (.docx) files can be imported.',
    );
    await expect(readResumeFile(file(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0]), 'old.doc'))).rejects.toThrow(
      /save it as \.docx or PDF/,
    );
  });

  it('refuses files over 10 MB before reading them', async () => {
    const big = file(new Uint8Array(MAX_IMPORT_BYTES + 1), 'huge.pdf');
    await expect(readResumeFile(big)).rejects.toThrow(/larger than 10 MB/);
  });

  it('a file that only looks like a Word document is reported as damaged, not crashed on', async () => {
    await expect(readResumeFile(file(new Uint8Array([0x50, 0x4b, 0x03, 0x04, 1, 2, 3]), 'x.docx'))).rejects.toThrow(
      /damaged|not a Word document/,
    );
  });
});

it('reads UTF-8 job text and rejects unsupported, empty or oversized files', async () => {
  expect(await readJobFile(file('  SQL and Python  ', 'position.TXT'))).toBe('SQL and Python');
  await expect(readJobFile(file('', 'empty.txt'))).rejects.toThrow(/No readable text/);
  await expect(readJobFile(file('hello', 'role.rtf'))).rejects.toThrow(/PDF, DOCX or TXT/);
  await expect(readJobFile(file(new Uint8Array(MAX_IMPORT_BYTES + 1), 'large.pdf'))).rejects.toThrow(/10 MB/);
  await expect(readJobFile(file(new Uint8Array([255]), 'binary.txt'))).rejects.toThrow(/UTF-8/);
});
