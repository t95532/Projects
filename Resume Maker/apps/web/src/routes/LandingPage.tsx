import { Button as Trigger, DialogTrigger } from 'react-aria-components';
import { Dialog } from '../components/ui/Dialog.tsx';
import './studio.css';
import { lazy, Suspense, useState } from 'react';
import { APP_NAME } from '@applymate/resume-schema/brand';
import { buttonClass, ButtonLink } from '../components/ui/Button.tsx';
import { Page } from '../components/Page.tsx';
import { IntroDialog } from '../features/intro/IntroDialog.tsx';
import { ResumeExamples } from '../features/library/ResumeExamples.tsx';

const ResumeActions = lazy(async () => ({
  default: (await import('../features/library/ResumeActions.tsx')).ResumeActions,
}));

const templates = [
  ['modern', 'Modern'],
  ['creative', 'Creative'],
  ['ats-classic', 'ATS Classic'],
  ['elegant', 'Elegant'],
  ['corporate', 'Corporate'],
  ['professional-two-column', 'Professional Two-Column'],
] as const;
type Template = (typeof templates)[number];
const image = (template: Template) => `${import.meta.env.BASE_URL}templates/${template[0]}.png`;
function Preview({ template, mode }: { template: Template; mode: 'hero' | 'gallery' | 'example' }) {
  return (
    <DialogTrigger>
      <Trigger
        className={mode === 'hero' ? 'paper' : ''}
        {...(mode === 'hero' ? { 'aria-label': 'Open full resume preview' } : {})}
      >
        {mode === 'example' ? (
          'View sample resume ↗'
        ) : mode === 'hero' ? (
          <>
            <img
              alt=""
              fetchPriority="high"
              src={
                template[0] === 'modern' ? import.meta.env.BASE_URL + 'templates/modern-preview.webp' : image(template)
              }
            />
            <span className="zoom">⤢</span>
          </>
        ) : (
          <>
            <span className="thumb">
              <span>
                <img alt="" loading="lazy" src={image(template)} />
              </span>
            </span>
            {template[1]} ↗
          </>
        )}
      </Trigger>
      <Dialog wide title={template[1]}>
        {({ close }) => (
          <>
            <div className="flex items-center justify-between gap-3">
              <p>Choose this layout in the resume editor.</p>
              <Trigger className="min-h-11 px-3 font-semibold" onPress={close}>
                Close
              </Trigger>
            </div>
            <img
              className="w-full"
              src={image(template)}
              alt={`Aarav Mehta’s software development resume in the ${template[1]} layout`}
            />
          </>
        )}
      </Dialog>
    </DialogTrigger>
  );
}
const samples = [
  [
    'Backend developer',
    'Build services with Java, Spring Boot and SQL. Deploy with Docker and Kubernetes.',
    ['Java', 'Spring Boot', 'SQL', 'Docker'],
    'Kubernetes',
  ],
  [
    'Frontend developer',
    'Build interfaces with React, JavaScript and TypeScript. Track changes in Git.',
    ['React', 'JavaScript', 'Git'],
    'TypeScript',
  ],
  ['Data analyst', 'Use SQL and Python to analyse data and build Power BI dashboards.', ['SQL', 'Python'], 'Power BI'],
] as const;
function SampleMatch() {
  const [role, setRole] = useState(0);
  const [, description, found, missing] = samples[role] ?? samples[0];
  return (
    <div className="demo">
      <label htmlFor="role">Sample job description</label>
      <select id="role" value={role} onChange={(e) => setRole(e.target.selectedIndex)}>
        {samples.map(([name], i) => (
          <option key={name} value={i}>
            {name}
          </option>
        ))}
      </select>
      <div aria-live="polite">
        <p>{description}</p>
        <strong>Found in Aarav’s resume</strong>
        {found.map((skill) => (
          <span key={skill}>{skill}</span>
        ))}
        <strong>Not mentioned</strong>
        <span className="missing">{missing}</span>
      </div>
    </div>
  );
}
export function LandingPage() {
  const [index, setIndex] = useState(0);
  const current = templates[index] ?? templates[0];
  return (
    <div className="studio">
      <Page
        title="Your story, on paper."
        documentTitle={`${APP_NAME} — private resume maker`}
        headingContent={
          <>
            Your story, <br />
            <em>on paper.</em>
          </>
        }
        renderHeader={(heading) => (
          <section className="hero">
            <div>
              <div className="kicker">Resume studio</div>
              {heading}
              <p className="lead">
                Build your resume, compare it with a job description and see which skills you’ve already covered.
              </p>
              <Suspense
                fallback={
                  <>
                    {/* Invisible copies of the buttons take the same space, however they wrap (same in index.html). */}
                    <div className="actions relative">
                      <div className="invisible flex flex-wrap items-center gap-3" aria-hidden="true">
                        <span className={buttonClass()}>Create resume</span>
                        <span className={buttonClass('secondary')}>Import a resume…</span>
                      </div>
                      <output className="absolute inset-0 flex items-center">Loading resume tools…</output>
                    </div>
                    <div className="h-11" />
                  </>
                }
              >
                <div className="actions">
                  <ResumeActions />
                </div>
                <IntroDialog />
              </Suspense>
            </div>
            <div className="stage">
              <Preview template={current} mode="hero" />
              <div className="tools">
                <button
                  className="arrow"
                  aria-label="Previous template"
                  onClick={() => setIndex((index + templates.length - 1) % templates.length)}
                >
                  ‹
                </button>
                <span aria-live="polite">{current[1]}</span>
                <button
                  className="arrow"
                  aria-label="Next template"
                  onClick={() => setIndex((index + 1) % templates.length)}
                >
                  ›
                </button>
              </div>
            </div>
          </section>
        )}
      >
        <div className="row trust">
          <span>Job description matching</span>
          <span>Employer career links</span>
          <span>Live PDF preview</span>
          <span>Editable Word files</span>
        </div>
        <section className="match">
          <div>
            <div className="kicker">Job match</div>
            <h2>What does the role ask for?</h2>
            <p>
              Paste a job description into the editor to compare it with your resume. If a skill is missing, add an
              example only when it reflects your experience.
            </p>
            <Preview template={current} mode="example" />
          </div>
          <SampleMatch />
        </section>
        <section id="gallery" tabIndex={-1}>
          <div className="heading">
            <h2>Choose a template</h2>
            <p>Compare six layouts using the same sample resume.</p>
          </div>
          <div className="grid">
            {templates.map((t) => (
              <Preview key={t[0]} template={t} mode="gallery" />
            ))}
          </div>
        </section>
        <ResumeExamples />
        <section className="careers">
          <div>
            <h2>Ready to apply?</h2>
            <p>Explore employer career pages and check current openings directly.</p>
          </div>
          <ButtonLink href="/jobs">Explore Careers ↗</ButtonLink>
        </section>
        <section className="faq">
          <h2>Before you start</h2>
          <details>
            <summary>Which template should I choose?</summary>
            <p>
              For an online application, start with ATS Classic. Its single column keeps the reading order simple.
              Always follow the employer’s file instructions.
            </p>
          </details>
          <details>
            <summary>Where is my work saved?</summary>
            <p>
              Your resumes stay in this browser on this device. Download a backup before clearing browser data or
              switching devices.
            </p>
          </details>
          <details>
            <summary>Can I edit my download?</summary>
            <p>Choose Word for an editable document. Choose PDF to preserve the layout you see in the preview.</p>
          </details>
          <div className="mt-6">
            <ButtonLink href="/privacy#your-data" variant="secondary">
              Backup and restore
            </ButtonLink>
          </div>
        </section>
      </Page>
    </div>
  );
}
