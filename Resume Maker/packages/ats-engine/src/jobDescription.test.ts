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

  it('handles an empty ad', () => {
    expect(analyzeJobDescription('', resume)).toEqual({
      skills: [],
      experienceRequirements: [],
      counts: { matched: 0, missingRequired: 0, missingOther: 0 },
    });
  });
});
