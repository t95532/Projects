/**
 * First-visit intro (2026-12-17): people opening the app for the first time did not know how to use My resumes and
 * Careers. The home page opens a short, muted video with captions in it once per browser; it can be skipped
 * (button, Escape, click outside) and played again from the home page.
 *
 * - The video is recorded from the real app by scripts/record-intro.mjs, so it can be remade after UI changes.
 * - It has no sound: browsers only start muted videos by themselves, and many people watch with sound off.
 * - The written steps under it say the same, for screen readers, people who skip it, and browsers that cannot play
 *   the file (it is also left out of the offline copy: offline/offlineRules.ts).
 * - It does not start by itself when the system asks for reduced motion.
 */
import { APP_NAME } from '@applymate/resume-schema/brand';
import { useEffect, useState } from 'react';
import { DialogTrigger } from 'react-aria-components';
import { Button, ButtonLink } from '../../components/ui/Button.tsx';
import { Dialog } from '../../components/ui/Dialog.tsx';
import { useMediaQuery } from '../../lib/useMediaQuery.ts';
import { introSeen, markIntroSeen } from '../../repositories/local/introStore.ts';

/** Served from public/intro/, recorded by scripts/record-intro.mjs. */
export const INTRO_VIDEO_PATH = 'intro/intro.webm';

export const INTRO_STEPS = [
  'In My resumes, create a resume, or import a PDF or Word resume you already have.',
  'Fill in each section. The preview shows the real PDF as you type.',
  'Download your resume as a PDF or Word file.',
  'In Careers, open an employer’s careers page and apply there with the resume you downloaded.',
] as const;

function IntroVideo() {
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
    <video
      className="aspect-video w-full rounded-control border border-line-subtle bg-surface-sunken"
      aria-describedby="intro-steps"
      autoPlay={!reduceMotion}
      muted
      playsInline
      controls
      preload="metadata"
    >
      {/* When every source fails, the error event fires on the last <source>, not on the video. */}
      <source
        src={`${import.meta.env.BASE_URL}${INTRO_VIDEO_PATH}`}
        type="video/webm"
        onError={() => setFailed(true)}
      />
    </video>
  );
}

/** "Watch the intro" button for the home page; opens the intro by itself on the first visit in this browser. */
export function IntroDialog() {
  const [isOpen, setOpen] = useState(() => introSeen() === false);
  useEffect(() => {
    // Shown once: from now on it opens only from the button.
    if (isOpen) markIntroSeen();
  }, [isOpen]);

  return (
    <DialogTrigger isOpen={isOpen} onOpenChange={setOpen}>
      <Button variant="secondary">Watch the 30-second intro</Button>
      <Dialog title={`How ${APP_NAME} works`} wide>
        {({ close }) => (
          <>
            <IntroVideo />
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
