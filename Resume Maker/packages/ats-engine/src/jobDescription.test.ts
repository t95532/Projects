// @vitest-environment node
import { allFixtures } from '@applymate/resume-schema/fixtures';
import { describe, expect, it } from 'vitest';
import { analyzeJobDescription } from './jobDescription.ts';

/** Synthetic job ad (invented company). */
const AD = `Backend Engineer – Example Retail Pvt Ltd

About the role
You will build APIs that power our stores. Please go through the steps below to apply.

Requirements:
- 2+ years of experience in backend development
- Strong Java and Spring Boot skills
- Strong SQL skills required
- Experience with REST APIs and Git

Nice to have
- Docker or Kubernetes (k8s)
- Experience with AWS is a plus

Benefits
- Swift onboarding, spring offsites and a chance to express ideas.`;

const resume = structuredClone(allFixtures.shortFresher);
/** Each skill found in the ad, with its importance. */
const levels = (ad: string) =>
  Object.fromEntries(analyzeJobDescription(ad, resume).skills.map((s) => [s.skill, s.importance]));
const find = (skill: string) => analyzeJobDescription(AD, resume).skills.find((s) => s.skill === skill);

describe('job description analyzer', () => {
  it('classifies skills as required or preferred from the ad’s headings and inline cues', () => {
    expect(find('Java')?.importance).toBe('required');
    expect(find('Spring Boot')?.importance).toBe('required');
    expect(find('REST APIs')?.importance).toBe('required');
    expect(find('Git')?.importance).toBe('required');
    expect(find('Docker')?.importance).toBe('preferred');
    expect(find('Kubernetes')?.importance).toBe('preferred');
    expect(find('AWS')?.importance).toBe('preferred');
  });

  it('a line naming a skill is never mistaken for a heading ("Strong SQL skills required")', () => {
    expect(find('SQL')).toMatchObject({ importance: 'required' });
  });

  it('does not match ordinary words or longer names', () => {
    const names = analyzeJobDescription(AD, resume).skills.map((s) => s.skill);
    expect(names).not.toContain('Go'); // "go through"
    expect(names).not.toContain('Swift'); // "Swift onboarding": under Benefits, which is not a requirement
    expect(names).not.toContain('JavaScript'); // only "Java" is in the ad
    expect(analyzeJobDescription('Experience with JavaScript', resume).skills.map((s) => s.skill)).toEqual([
      'JavaScript',
    ]);
    expect(
      analyzeJobDescription('We use Node.js and C++ and C#', resume)
        .skills.map((s) => s.skill)
        .toSorted(),
    ).toEqual(['C#', 'C++', 'Node.js']);
  });

  it('says where the resume shows each skill, and reports gaps without suggesting to claim them', () => {
    const a = analyzeJobDescription(AD, resume);
    expect(find('Java')?.foundIn).toContain('Technical Skills');
    expect(find('Spring Boot')?.foundIn.length).toBeGreaterThan(0);
    expect(find('Kubernetes')?.foundIn).toEqual([]);
    expect(a.counts.matched).toBeGreaterThanOrEqual(4);
    expect(a.counts.missingRequired + a.counts.missingOther).toBe(
      a.skills.filter((s) => s.foundIn.length === 0).length,
    );
  });

  it('extracts stated experience requirements as written', () => {
    expect(analyzeJobDescription(AD, resume).experienceRequirements).toEqual(['2+ years of experience']);
    expect(analyzeJobDescription('3-5 years relevant experience in sales', resume).experienceRequirements).toEqual([
      '3-5 years relevant experience',
    ]);
  });

  it('lists required skills first, then by how often the ad mentions them', () => {
    const order = analyzeJobDescription(AD, resume).skills.map((s) => s.importance);
    expect(order).toEqual(
      order.toSorted(
        (x, y) => ['required', 'preferred', 'mentioned'].indexOf(x) - ['required', 'preferred', 'mentioned'].indexOf(y),
      ),
    );
  });

  describe('importance within one line (Phase 9 M3)', () => {
    it('"Required:" and "Preferred:" on the same line each apply to their own part', () => {
      expect(levels('Required: Java, SQL. Preferred: AWS')).toEqual({
        Java: 'required',
        SQL: 'required',
        AWS: 'preferred',
      });
      expect(levels('Required: Java, SQL; Nice to have: Docker')).toEqual({
        Java: 'required',
        SQL: 'required',
        Docker: 'preferred',
      });
    });

    it('a bracketed aside with its own cue applies only to itself; a bracket that is only a cue applies to its line', () => {
      expect(levels('Required Skills: Python, Excel (Tableau is a plus)')).toEqual({
        Python: 'required',
        Excel: 'required',
        Tableau: 'preferred',
      });
      expect(levels('Nice to have\n- B.Ed (mandatory)')).toEqual({ 'B.Ed': 'required' });
    });

    it('", ideally …" is an aside: the rest of the line keeps its level', () => {
      expect(levels('Requirements\n- 4 years in content marketing, ideally with SEO')).toEqual({
        'Content Marketing': 'required',
        SEO: 'preferred',
      });
    });

    it('reads common wordings for "preferred" and requirement headings', () => {
      expect(levels('Knowledge of Tally will be an added advantage')).toEqual({ Tally: 'preferred' });
      expect(levels('Desired Skills\n- Java')).toEqual({ Java: 'preferred' });
      expect(levels('Additional Requirements\n- Java')).toEqual({ Java: 'required' });
      expect(levels('Eligibility\n- Java')).toEqual({ Java: 'required' });
      expect(levels('Desired Candidate Profile\n- Java')).toEqual({ Java: 'required' }); // Naukri's requirements heading
      expect(levels('Essential Functions\n- Uses Java daily')).toEqual({ Java: 'mentioned' }); // US: the duties
    });

    it('a bullet point is never a heading ("- CTET qualified preferred" does not turn later lines preferred)', () => {
      expect(levels('Requirements\n- Some exam preferred\n- Java')).toEqual({ Java: 'required' });
    });
  });

  it('counts overlapping names once ("communication skills" is one mention of Communication)', () => {
    expect(analyzeJobDescription('Good communication skills', resume).skills[0]).toMatchObject({
      skill: 'Communication',
      mentions: 1,
    });
  });

  it('does not take ordinary words for tools', () => {
    const names = analyzeJobDescription(
      'Our people excel at service. We keep a positive outlook and take advantage of every chance.',
      resume,
    ).skills.map((s) => s.skill);
    expect(names).toEqual([]);
  });

  it('finds experience written in other common ways', () => {
    expect(analyzeJobDescription("Minimum 3 years' experience in retail", resume).experienceRequirements).toEqual([
      "3 years' experience",
    ]);
    expect(analyzeJobDescription('- 3+ years in procurement or purchasing', resume).experienceRequirements).toEqual([
      '3+ years in procurement or purchasing',
    ]);
  });

  describe('coverage: requirement lines the skills list does not cover', () => {
    it('lists them as written, without bullets, and leaves out experience-only lines', () => {
      const a = analyzeJobDescription(
        'Requirements\n- Java\n- Valid work permit\n- 2+ years of experience\n\nResponsibilities\n- Talk to customers',
        resume,
      );
      expect(a.coverage).toEqual({ lines: 2, recognised: 1, unrecognised: ['Valid work permit'] });
    });

    it('counts every line when the ad has no requirement headings', () => {
      const a = analyzeJobDescription('We need someone with Java.\nYou should be friendly.', resume);
      expect(a.coverage).toMatchObject({ lines: 2, recognised: 1, unrecognised: ['You should be friendly.'] });
    });
  });

  it('handles an empty ad', () => {
    expect(analyzeJobDescription('', resume)).toEqual({
      skills: [],
      experienceRequirements: [],
      counts: { matched: 0, missingRequired: 0, missingOther: 0 },
      coverage: { lines: 0, recognised: 0, unrecognised: [] },
    });
  });
});
