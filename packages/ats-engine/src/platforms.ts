/**
 * ATS platform notes (Phase 6 M3). ONLY facts stated in the vendor's own documentation, each with its source and
 * the date it was checked (research log: docs/ATS_PLATFORM_SOURCES.md). Platforms without vendor documentation are
 * listed as not verified, with no facts: nothing here is guessed or taken from third-party blogs.
 * Employers can change these settings, so every fact is "by default, per the vendor".
 */

export type FileFormat = 'pdf' | 'docx';

export type PlatformSource = { title: string; url: string };

export type PlatformProfile = {
  id: string;
  name: string;
  /** Last date the sources were read. */
  verifiedOn: string;
  /** false: no vendor documentation was found; `facts` is empty. */
  verified: boolean;
  /** Formats the vendor says it accepts for candidate resumes; undefined if not stated. */
  accepts?: FileFormat[];
  /** The vendor's stated size limit for resumes, in bytes, and what it applies to. */
  sizeLimit?: { bytes: number; appliesTo: string };
  /** Plain-language facts, each as the vendor states it. */
  facts: string[];
  sources: PlatformSource[];
};

const MB = 1024 * 1024;
const CHECKED = '2026-11-26';

export const PLATFORMS: PlatformProfile[] = [
  {
    id: 'greenhouse',
    name: 'Greenhouse',
    verifiedOn: CHECKED,
    verified: true,
    accepts: ['pdf', 'docx'],
    sizeLimit: { bytes: 2.5 * MB, appliesTo: 'Resumes larger than this cannot be parsed' },
    facts: [
      'Accepts .doc, .docx, .pdf, .rtf and .txt files.',
      'Resumes larger than 2.5 MB cannot be parsed.',
      'Candidates are advised to upload a PDF for best results.',
    ],
    sources: [
      {
        title: 'Greenhouse Support: Supported formats for resumes, cover letters and other candidate uploads',
        url: 'https://support.greenhouse.io/hc/en-us/articles/360052218132',
      },
      {
        title: 'Greenhouse Support: Why didn’t the candidate’s resume import correctly?',
        url: 'https://support.greenhouse.io/hc/en-us/articles/200721684-Why-didn-t-the-candidate-s-resume-import-correctly',
      },
      {
        title: 'Greenhouse Support: MyGreenhouse FAQ for Candidates',
        url: 'https://support.greenhouse.io/hc/en-us/articles/43418495049499-MyGreenhouse-FAQ-for-Candidates',
      },
    ],
  },
  {
    id: 'lever',
    name: 'Lever',
    verifiedOn: CHECKED,
    verified: true,
    accepts: ['pdf', 'docx'],
    facts: [
      'Parses Microsoft Word (including .docx), PDF, RTF, WordPerfect, HTML and OpenDocument files.',
      'Scanned documents should be converted to a text format first.',
    ],
    sources: [
      {
        title: 'Lever Help Center: Understanding Resume Parsing',
        url: 'https://help.lever.co/hc/en-us/articles/20087345054749',
      },
      {
        title: 'Lever (legacy help): Understanding resume parsing',
        url: 'https://lever-old.zendesk.com/hc/en-us/articles/360056337151',
      },
    ],
  },
  {
    id: 'workable',
    name: 'Workable',
    verifiedOn: CHECKED,
    verified: true,
    accepts: ['pdf', 'docx'],
    sizeLimit: { bytes: 5 * MB, appliesTo: 'Resume upload limit' },
    facts: ['Accepts .pdf, .doc, .docx, .rtf, .html and .odt resumes.', 'The file size limit for resumes is 5 MB.'],
    sources: [
      {
        title: 'Workable Help: What types of files can be uploaded on the application form?',
        url: 'https://help.workable.com/hc/en-us/articles/115012238108',
      },
    ],
  },
  {
    id: 'successfactors',
    name: 'SAP SuccessFactors',
    verifiedOn: CHECKED,
    verified: true,
    accepts: ['pdf', 'docx'],
    facts: [
      'In the Reimagined Candidate Experience, supported resume formats are .pdf, .doc, .docx, .txt and .rtf.',
      'Image files (.jpg, .jpeg) are not accepted as a resume.',
      'Older SAP articles about other candidate experiences list different formats.',
    ],
    sources: [
      {
        title: 'SAP Knowledge Base Article 3777956',
        url: 'https://userapps.support.sap.com/sap/support/knowledge/en/3777956',
      },
    ],
  },
  {
    id: 'breezy',
    name: 'Breezy HR',
    verifiedOn: CHECKED,
    verified: true,
    accepts: ['pdf', 'docx'],
    facts: ['Accepts doc, docx, pages, pdf, rtf and txt resumes (the vendor says the list may change).'],
    sources: [
      {
        title: 'Breezy HR Help: Supported File Types',
        url: 'https://help.breezy.hr/en/articles/5596777-supported-file-types',
      },
    ],
  },
  {
    id: 'recruitee',
    name: 'Recruitee (Tellent)',
    verifiedOn: CHECKED,
    verified: true,
    accepts: ['pdf', 'docx'],
    facts: ['Accepts PDF, DOC, DOCX, ODT, RTF and TXT files, and JPG or PNG images of a CV.'],
    sources: [
      {
        title: 'Recruitee Help: Upload and parse CVs',
        url: 'https://support.recruitee.com/en/articles/1109254-upload-and-parse-cvs',
      },
    ],
  },
  {
    id: 'zoho',
    name: 'Zoho Recruit',
    verifiedOn: CHECKED,
    verified: true,
    accepts: ['pdf', 'docx'],
    facts: ['The resume parser reads PDF, DOC, DOCX and TXT (from Zoho’s product page, not a help article).'],
    sources: [
      { title: 'Zoho Recruit: Automated Resume Parser', url: 'https://www.zoho.com/recruit/parse-resumes.html' },
    ],
  },
  {
    id: 'taleo',
    name: 'Oracle Taleo',
    verifiedOn: CHECKED,
    verified: true,
    facts: [
      'Each employer’s administrator chooses which attachment formats candidates may use.',
      'Oracle’s documentation does not say which formats the resume parser reads.',
    ],
    sources: [
      {
        title: 'Oracle Taleo Enterprise 22D: Attachment',
        url: 'https://docs.oracle.com/en/cloud/saas/taleo-enterprise/22d/otrcg/c-attachment.html',
      },
    ],
  },
  {
    id: 'ashby',
    name: 'Ashby',
    verifiedOn: CHECKED,
    verified: true,
    facts: [
      'When recruiters import resumes by email, the file must be a PDF; images cannot be parsed.',
      'Ashby’s documentation does not say which formats are parsed when you apply through a job form.',
    ],
    sources: [
      { title: 'Ashby Docs: Bulk Import: Email Import', url: 'https://docs.ashbyhq.com/bulk-import-email-import' },
    ],
  },
  ...(['iCIMS', 'Workday', 'SmartRecruiters', 'BambooHR', 'Teamtailor'] as const).map((name): PlatformProfile => ({
    id: name.toLowerCase(),
    name,
    verifiedOn: CHECKED,
    verified: false,
    facts: [],
    sources: [],
  })),
];

export type PlatformFit = {
  status: 'ok' | 'risk' | 'unknown';
  message: string;
};

/** Does a file of this format and size fit what the vendor documents? Never guesses for unverified platforms. */
export function platformFit(p: PlatformProfile, format: FileFormat, bytes: number): PlatformFit {
  if (!p.verified) {
    return { status: 'unknown', message: `No vendor documentation found for ${p.name}, so nothing can be checked.` };
  }
  const label = format.toUpperCase();
  if (p.sizeLimit && bytes > p.sizeLimit.bytes) {
    return {
      status: 'risk',
      message: `Your ${label} is ${formatBytes(bytes)}; ${p.name}’s limit is ${formatBytes(p.sizeLimit.bytes)} (${p.sizeLimit.appliesTo.toLowerCase()}).`,
    };
  }
  if (!p.accepts) {
    return { status: 'unknown', message: `${p.name}’s documentation does not list accepted formats.` };
  }
  if (!p.accepts.includes(format)) {
    return { status: 'risk', message: `${p.name} does not list ${label} as an accepted format.` };
  }
  return {
    status: 'ok',
    message: p.sizeLimit
      ? `${label} is accepted, and your file (${formatBytes(bytes)}) is under the ${formatBytes(p.sizeLimit.bytes)} limit.`
      : `${label} is accepted.`,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} bytes`;
  if (bytes < MB) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / MB).toFixed(1).replace(/\.0$/, '')} MB`;
}
