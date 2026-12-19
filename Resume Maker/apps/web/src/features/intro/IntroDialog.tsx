/**
 * Optional home page tour. Skip, Escape and clicking outside close it.
 * - The Studio tour uses a sample resume and simulated employer portal.
 * - It has no sound: browsers only start muted videos by themselves, and many people watch with sound off.
 * - The written steps under it say the same, for screen readers, people who skip it, and browsers that cannot play
 *   the file (it is also left out of the offline copy: offline/offlineRules.ts).
 * - It does not start by itself when the system asks for reduced motion.
 */
import { APP_NAME } from '@applymate/resume-schema/brand';
import { useRef, useState } from 'react';
import { DialogTrigger } from 'react-aria-components';
import { Button, ButtonLink } from '../../components/ui/Button.tsx';
import { Dialog } from '../../components/ui/Dialog.tsx';
import { useMediaQuery } from '../../lib/useMediaQuery.ts';

/** Served from public/intro/, excluded from offline storage. */
export const INTRO_VIDEO_PATH = 'intro/intro.webm';

export const INTRO_STEPS = [
  'On Home, create a resume or import a PDF or Word file. Find saved drafts in My resumes.',
  'Add contact details, summary, experience, skills, projects and education. Preview the PDF and compare your skills with the job description in Job Match.',
  'Download your resume as a PDF or Word file.',
  'In Careers, open an employer’s careers page and apply there with the resume you downloaded.',
] as const;

const chapters = [
  ['Start', 0],
  ['Sections', 11],
  ['Preview', 45.4],
  ['Job Match', 56],
  ['Download', 64.7],
  ['Careers', 68],
  ['Apply', 74.1],
] as const;
function IntroVideo() {
  const player = useRef<HTMLVideoElement>(null);
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <p className="rounded-control bg-surface-sunken p-3 text-sm text-ink-muted">
        The video can’t be played here (for example while offline). The steps below explain the same.
      </p>
    );
  }
  return (
    // Muted and without speech: the captions are part of the picture, and the steps below are its text version.
    <>
      {' '}
      <video
        ref={player}
        className="aspect-video w-full rounded-control border border-line-subtle bg-surface-sunken"
        aria-describedby="intro-steps"
        autoPlay={!reduceMotion}
        muted
        playsInline
        controls
        preload="metadata"
      >
        {/* When every source fails, the error event fires on the last <source>, not on the video. */}
        <source src={`${import.meta.env.BASE_URL}intro/intro.mp4`} type="video/mp4" />{' '}
        <source
          src={`${import.meta.env.BASE_URL}${INTRO_VIDEO_PATH}`}
          type="video/webm"
          onError={() => setFailed(true)}
        />
      </video>
      <div className="mt-2 flex flex-wrap gap-2">
        {chapters.map(([name, time]) => (
          <Button
            key={name}
            variant="secondary"
            onPress={() => {
              const v = player.current;
              if (v) {
                v.currentTime = time;
                void v.play().catch(() => undefined);
              }
            }}
          >
            {name}
          </Button>
        ))}
      </div>
    </>
  );
}

export function IntroDialog() {
  const [isOpen, setOpen] = useState(false);
  return (
    <DialogTrigger isOpen={isOpen} onOpenChange={setOpen}>
      <Button variant="secondary">How it works · 1:30</Button>
      <Dialog title={`How ${APP_NAME} works`} wide>
        {({ close }) => (
          <>
            <IntroVideo />
            <p className="mt-3 text-sm">
              The employer portal and “Applied” confirmation are simulated. No application is sent.
            </p>
            <ol id="intro-steps" className="mt-4 list-decimal space-y-1 pl-6 text-sm text-ink">
              {INTRO_STEPS.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <Button variant="secondary" onPress={close}>
                Skip intro
              </Button>
              <ButtonLink href="/resumes">Start my resume</ButtonLink>
            </div>
          </>
        )}
      </Dialog>
    </DialogTrigger>
  );
}
