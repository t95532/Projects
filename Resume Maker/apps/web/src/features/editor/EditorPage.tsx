import { CompletenessPanel } from './CompletenessPanel.tsx';
import type { GuidanceTarget } from '../../lib/completeness.ts';
import {
  checkResume,
  cloneWithNewIds,
  createSection,
  DEFAULT_SECTION_TITLES,
  newId,
  SECTION_KINDS,
  type CheckIssue,
  type ResumeDocument,
} from '@applymate/resume-schema';
import { memo, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { focusNow, movedIntoField } from '../../lib/focusGuard.ts';
import { useNavigate, useParams } from 'react-router';
import { Loading, StorageNotice } from '../../app/StorageNotice.tsx';
import { useStoreState } from '../../app/StoreProvider.tsx';
import { APP_NAME, Page } from '../../components/Page.tsx';
import { Button, ButtonLink } from '../../components/ui/Button.tsx';
import { icons } from '../../components/ui/IconButton.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { MenuButton } from '../../components/ui/Overlay.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { notify } from '../../components/ui/Toast.tsx';
import { downloadBlob, formatDateTime } from '../../lib/download.ts';
import { NewerDataError, RecordQuarantinedError } from '../../repositories/errors.ts';
import type { LocalStore } from '../../repositories/local/store.ts';
import { BasicsForm } from './BasicsForm.tsx';
import { destinations, SectionRail, SectionTabs, type Destination } from './SectionNavigation.tsx';
import { GuidanceContext, RoleGuidance, SkillDocument, SkillPicker } from './Guidance.tsx';
import { guideFor, type Stage } from './roleGuidance.ts';
import { EditorContext, type Edit, type EditorServices } from './context.ts';
import { moveById, removeById, replaceById, sectionTitle } from './docOps.ts';
import { EditorTextField } from './fields.tsx';
import { createIssueTracker, describeLocation, displayKey, fieldDomId, NO_CONTACT_FIELD } from './issues.ts';
import { SectionPanel, sectionToggleId, type SectionCommands } from './SectionPanel.tsx';
import { useResumeEditor, type EditorRepository, type SaveStatus } from './useResumeEditor.ts';
import { ProfileCard } from '../profile/ProfileCard.tsx';
import { docToProfile, PROFILE_TITLE } from '../profile/profileDocument.ts';
import { PreviewDialog } from '../preview/PreviewDialog.tsx';
import { PreviewPanel } from '../preview/PreviewPanel.tsx';
import { createWorkerRenderer } from '../preview/renderClient.ts';
import { useMediaQuery } from '../../lib/useMediaQuery.ts';
import { DesignPanel } from './DesignPanel.tsx';
import { AtsPanel } from '../ats/AtsPanel.tsx';
import { JobMatchPanel } from '../ats/JobMatchPanel.tsx';

// Retain local form state (including pasted job descriptions) when switching tabs.
// Reconcile the latest document on entry, not on every keystroke in another tab.
const StudioTab = memo(
  function StudioTab({ children }: { active: boolean; children: ReactNode }) {
    return <>{children}</>;
  },
  (previous, next) => !previous.active && !next.active,
);
const PersonalDetails = memo(BasicsForm);

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const SECTIONS_MAX = 30;
const ADD_SECTION_ID = 'add-section';

// ── Route ───────────────────────────────────────────────────────────
type Handoff = { id: string; ad: string };
type Transfer = (value: Handoff | undefined) => void;
export function EditorPage() {
  // Pass the job text to a new draft in memory only. Nothing goes in history, the URL or storage.
  const [handoff, setHandoff] = useState<Handoff>();
  const { id = '' } = useParams();
  const storeState = useStoreState();
  if (storeState.status === 'ready')
    return (
      <EditorLoader
        key={id}
        store={storeState.store}
        id={id}
        initialAd={handoff?.id === id ? (handoff?.ad ?? '') : ''}
        transfer={setHandoff}
      />
    );
  return (
    <Page title="Edit resume">
      <StorageNotice state={storeState} />
    </Page>
  );
}

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; doc: ResumeDocument }
  | { status: 'missing' }
  | { status: 'failed'; title: string; message: string };

function EditorLoader({
  store,
  id,
  initialAd,
  transfer,
}: {
  store: LocalStore;
  id: string;
  initialAd: string;
  transfer: Transfer;
}) {
  const [ad] = useState(initialAd);
  useEffect(() => {
    if (ad) transfer(undefined);
  }, [ad, transfer]);
  const validId = ID_PATTERN.test(id);
  const [loaded, setState] = useState<LoadState>({ status: 'loading' });
  const state: LoadState = validId ? loaded : { status: 'missing' };
  useEffect(() => {
    let cancelled = false;
    if (!validId) return;
    store.resumes.get(id).then(
      (doc) => {
        if (!cancelled) setState(doc ? { status: 'ready', doc } : { status: 'missing' });
      },
      (e: unknown) => {
        if (cancelled) return;
        const title =
          e instanceof RecordQuarantinedError
            ? 'This resume could not be opened'
            : e instanceof NewerDataError
              ? `This resume was saved by a newer version of ${APP_NAME}`
              : 'This resume could not be loaded';
        setState({ status: 'failed', title, message: e instanceof Error ? e.message : 'Please try again.' });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [store, id, validId]);

  if (state.status === 'ready')
    return <Editor store={store} repo={store.resumes} initial={state.doc} initialAd={ad} transfer={transfer} />;
  return (
    <Page title="Edit resume">
      {state.status === 'loading' ? <Loading label="Loading your resume" /> : null}
      {state.status === 'missing' ? (
        <div className="flex flex-col items-start gap-4">
          <Notice tone="warning" title="Resume not found">
            It may have been deleted, or the link is incomplete.
          </Notice>
          <ButtonLink href="/resumes">Go to My resumes</ButtonLink>
        </div>
      ) : null}
      {state.status === 'failed' ? (
        <div className="flex flex-col items-start gap-4">
          <Notice tone="danger" title={state.title}>
            {state.message}
          </Notice>
          <ButtonLink href="/resumes">Go to My resumes</ButtonLink>
        </div>
      ) : null}
    </Page>
  );
}

// ── Editor ──────────────────────────────────────────────────────────
function focusElement(el: HTMLElement) {
  const focusable = el.matches('input, select, textarea, button, [tabindex]')
    ? el
    : el.querySelector<HTMLElement>('input, select, textarea, button');
  focusable?.focus();
}

/**
 * The editor. With variant="profile" it edits the master profile through an adapter (features/profile): same
 * forms, autosave, undo and checks; no resume name, and profile wording.
 */
export function Editor({
  store,
  repo,
  initial,
  variant = 'resume',
  initialAd = '',
  transfer,
}: {
  store: LocalStore;
  repo: EditorRepository;
  initial: ResumeDocument;
  variant?: 'resume' | 'profile';
  initialAd?: string;
  transfer?: Transfer;
}) {
  const navigate = useNavigate();
  const isProfile = variant === 'profile';
  const [mode, setMode] = useState<Mode>(initialAd ? 'Review' : 'Content');
  const toolbarScope = useRef<HTMLDivElement>(null);
  const switchMode = useCallback((next: Mode) => {
    setMode(next);
    const scope = toolbarScope.current;
    if (scope && scope.getBoundingClientRect().top < 0) scope.scrollIntoView({ block: 'start' });
  }, []);
  const panelProps = (name: Mode) =>
    isProfile
      ? {}
      : { role: 'tabpanel', id: 'studio-' + name, 'aria-labelledby': 'tab-' + name, hidden: mode !== name };
  const subject = isProfile ? 'Your profile' : 'This resume';
  const ed = useResumeEditor(repo, initial, { emergencyCopies: !store.temporary });
  // Preview: side by side on large screens, in a dialog otherwise. One render worker per editor.
  const wide = useMediaQuery('(min-width: 1024px)');
  const [renderer] = useState(createWorkerRenderer);
  useEffect(() => () => renderer.dispose(), [renderer]);
  const { doc, change } = ed;
  const editDoc = useCallback<Edit<ResumeDocument>>((meta, fn) => change(meta.label, fn, meta.key), [change]);
  const [stage, setStage] = useState<Stage>('General');
  const guide = guideFor(doc.targetRole);
  const guidance = useMemo(() => ({ stage, guide }), [stage, guide]);
  const docRef = useRef(doc);
  useLayoutEffect(() => {
    docRef.current = doc;
  });

  // Content checks. Returning resumes show existing problems straight away; new ones only after a field is left.
  const [trackIssues] = useState(createIssueTracker);
  const checks = trackIssues(doc);
  const blockingProblems = checks.issues.filter((i) => i.severity === 'error').length;
  const [touched, setTouched] = useState<ReadonlySet<string>>(() =>
    initial.revision > 1 ? new Set(checkResume(initial).map(displayKey)) : new Set(),
  );
  const touch = useCallback((key: string) => setTouched((t) => (t.has(key) ? t : new Set(t).add(key))), []);

  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  // The section list sits beside the form wherever the preview does (1024 px and up); below that, sideways tabs.
  const rail = wide;
  const inContent = !isProfile && mode === 'Content';
  const items = useMemo(() => destinations(doc.sections), [doc.sections]);
  const jump = useCallback((item: Destination) => {
    const id = item.sectionId;
    if (id)
      setCollapsed((old) => {
        const next = new Set(old);
        next.delete(id);
        return next;
      });
    const before = focusNow();
    requestAnimationFrame(() => {
      const el = document.getElementById(item.target);
      if (!el || movedIntoField(before)) return;
      el.focus({ preventScroll: true });
      el.scrollIntoView({ block: 'start' });
    });
  }, []);
  const [message, setMessage] = useState({ text: '', n: 0 });
  const announce = useCallback((text: string) => setMessage((m) => ({ text, n: m.n + 1 })), []);
  const focusLater = useCallback((ids: readonly string[]) => {
    const before = focusNow();
    requestAnimationFrame(() => {
      // Someone who already moved into another field (slow devices) keeps typing there (lib/focusGuard.ts).
      if (movedIntoField(before)) return;
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && !el.matches(':disabled') && !el.closest('[hidden]')) {
          focusElement(el);
          return;
        }
      }
    });
  }, []);

  useEffect(() => {
    if (initialAd) focusLater(['job-comparison']);
  }, [initialAd, focusLater]);
  const services = useMemo<EditorServices>(
    () => ({ issues: checks.index, touched, touch, focusLater, announce }),
    [checks.index, touched, touch, focusLater, announce],
  );

  const commands = useMemo<SectionCommands>(
    () => ({
      editSection: (id, meta, fn) =>
        change(meta.label, (d) => ({ ...d, sections: replaceById(d.sections, id, fn) }), meta.key),
      move: (id, delta) => {
        const sections = docRef.current.sections;
        const from = sections.findIndex((s) => s.id === id);
        const section = sections[from];
        const to = from + delta;
        if (!section || to < 0 || to >= sections.length) return;
        const title = sectionTitle(section);
        change(`Move ${title}`, (d) => ({ ...d, sections: moveById(d.sections, id, delta) }));
        announce(`Moved ${title} to position ${to + 1} of ${sections.length}.`);
        const base = fieldDomId(['sections', id]);
        focusLater(delta < 0 ? [`${base}-up`, `${base}-down`] : [`${base}-down`, `${base}-up`]);
      },
      remove: (id) => {
        const sections = docRef.current.sections;
        const index = sections.findIndex((s) => s.id === id);
        const section = sections[index];
        if (!section) return;
        const title = sectionTitle(section);
        change(`Remove ${title}`, (d) => ({ ...d, sections: removeById(d.sections, id) }));
        notify({ tone: 'info', title: `Removed “${title}”`, description: 'Use Undo (Ctrl+Z) to bring it back.' });
        const neighbour = sections[index + 1] ?? sections[index - 1];
        focusLater(neighbour ? [sectionToggleId(neighbour.id)] : [ADD_SECTION_ID]);
      },
      toggleCollapsed: (id) =>
        setCollapsed((c) => {
          const next = new Set(c);
          if (!next.delete(id)) next.add(id);
          return next;
        }),
    }),
    [change, announce, focusLater],
  );

  const addSection = useCallback(
    (kind: (typeof SECTION_KINDS)[number]) => {
      const section = createSection(kind);
      change(`Add ${DEFAULT_SECTION_TITLES[kind]}`, (d) => ({ ...d, sections: [...d.sections, section] }));
      focusLater([sectionToggleId(section.id)]);
    },
    [change, focusLater],
  );

  const { undoLabel, redoLabel, undo: undoChange, redo: redoChange } = ed;
  const undo = useCallback(() => {
    if (!undoLabel) return;
    announce(`Undone: ${undoLabel}.`);
    undoChange();
  }, [undoLabel, undoChange, announce]);
  const redo = useCallback(() => {
    if (!redoLabel) return;
    announce(`Redone: ${redoLabel}.`);
    redoChange();
  }, [redoLabel, redoChange, announce]);

  // Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z and Ctrl+Y act on the whole resume (also inside text fields).
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const k = e.key.toLowerCase();
      const isUndo = k === 'z' && !e.shiftKey;
      const isRedo = (k === 'z' && e.shiftKey) || (k === 'y' && !e.shiftKey);
      if (!isUndo && !isRedo) return;
      if (e.target instanceof Element && e.target.closest('[role="dialog"], [role="alertdialog"]')) return;
      e.preventDefault();
      if (isUndo) undo();
      else redo();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo]);

  useEffect(() => {
    if (ed.externalUpdates > 0) {
      notify({ tone: 'info', title: 'Updated with changes made in another tab' });
    }
  }, [ed.externalUpdates]);

  useEffect(() => {
    if (ed.restoredDraft) {
      notify({
        tone: 'info',
        title: 'Restored changes that were not saved when the page closed',
        description: 'Use Undo (Ctrl+Z) to remove them.',
      });
    }
  }, [ed.restoredDraft]);

  const goToGuidance = (target: GuidanceTarget) => {
    setMode('Content');
    if (target.kind === 'basic') {
      focusLater([fieldDomId(['basics', target.field])]);
      return;
    }
    if (target.kind === 'add') {
      focusLater([ADD_SECTION_ID]);
      return;
    }
    const { id, hidden, field } = target;
    const base = ['sections', id];
    if (!hidden)
      setCollapsed((old) => {
        const next = new Set(old);
        next.delete(id);
        return next;
      });
    const control = hidden
      ? fieldDomId(base) + '-visible'
      : field
        ? fieldDomId([...base, ...field])
        : fieldDomId([...base, 'items']) + '-add';
    focusLater([control, sectionToggleId(id)]);
  };
  const goToIssue = (issue: CheckIssue) => {
    setMode('Content');
    const path = issue.code === 'no-contact' ? NO_CONTACT_FIELD : issue.path;
    if (path[0] === 'sections' && path[1] !== undefined) {
      const sectionId = path[1];
      setCollapsed((c) => {
        if (!c.has(sectionId)) return c;
        const next = new Set(c);
        next.delete(sectionId);
        return next;
      });
    }
    touch(displayKey(issue));
    focusLater([fieldDomId(path)]);
  };

  /** A backup file containing just this resume (restorable with "Restore from a backup"). */
  const downloadCopy = useCallback(async () => {
    const current = docRef.current;
    const [{ buildBackup }, { backupFileName }] = await Promise.all([
      import('../../repositories/local/dataAdmin.ts'),
      import('../../repositories/backup.ts'),
    ]);
    const now = new Date();
    const file = isProfile
      ? buildBackup({ resumes: [], profile: docToProfile(current), now })
      : buildBackup({ resumes: [current], now });
    downloadBlob(new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }), backupFileName(now));
  }, [isProfile]);

  const saveAsNew = async () => {
    const copy: ResumeDocument = { ...doc, id: newId() };
    const created = await store.resumes.create(copy);
    notify({ tone: 'success', title: 'Saved as a new resume' });
    void navigate(`/resumes/${created.id}`);
  };

  const title = isProfile ? PROFILE_TITLE : doc.title.trim() || 'Untitled resume';
  const compactPicker = useMemo(() => <SkillPicker compact edit={editDoc} guide={guide} />, [editDoc, guide]);
  const about = useMemo(
    () => (
      <Panel
        title="About this resume"
        description="Target role guides skill ideas. Career stage adjusts writing tips for this session."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <EditorTextField
            path={['title']}
            label="Resume name"
            value={doc.title}
            max={120}
            onChange={(v, m) => change(m.label, (d) => ({ ...d, title: v }), m.key)}
          />
          <EditorTextField
            path={['targetRole']}
            label="Target role (optional)"
            value={doc.targetRole}
            max={120}
            onChange={(v, m) => change(m.label, (d) => ({ ...d, targetRole: v.trim() === '' ? undefined : v }), m.key)}
          />
        </div>
        <RoleGuidance guide={guide} stage={stage} onStage={setStage} edit={editDoc} />
      </Panel>
    ),
    [doc.title, doc.targetRole, change, stage, guide, editDoc],
  );
  const navigation = useMemo(
    () => (isProfile ? null : <StudioTabs mode={mode} onSelect={switchMode} />),
    [isProfile, mode, switchMode],
  );
  const addable = SECTION_KINDS.filter((k) => k === 'custom' || !doc.sections.some((s) => s.kind === k));

  return (
    <SkillDocument.Provider value={doc}>
      <EditorContext.Provider value={services}>
        <Page
          width={isProfile ? 'normal' : 'wide'}
          title={title}
          documentTitle={isProfile ? `My profile · ${APP_NAME}` : `Editing ${title} · ${APP_NAME}`}
          intro={
            isProfile ? (
              <p>
                Save contact details and professional links for future resumes. Changes are saved automatically in this
                browser.
              </p>
            ) : (
              <p>Changes are saved automatically in this browser.</p>
            )
          }
        >
          <div ref={toolbarScope} data-sticky-toolbar-scope className="flex flex-col gap-6">
            <Toolbar
              sections={inContent && !rail ? <SectionTabs items={items} onJump={jump} /> : null}
              navigation={navigation}
              status={ed.status}
              onRetry={ed.flush}
              undoLabel={ed.undoLabel}
              redoLabel={ed.redoLabel}
              onUndo={undo}
              onRedo={redo}
              onDownloadCopy={downloadCopy}
            />

            {ed.status.kind === 'conflict' ? (
              <div role="alert">
                <Notice tone="warning" title={`${subject} was changed in another tab`}>
                  <p>Autosave is paused so neither version is lost. Choose which version to keep.</p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    <Button onPress={() => void ed.keepMine()}>Keep my version</Button>
                    <Button variant="secondary" onPress={() => void ed.loadTheirs()}>
                      Load the other version
                    </Button>
                  </div>
                </Notice>
              </div>
            ) : null}
            {ed.status.kind === 'deleted' ? (
              <div role="alert">
                <Notice tone="danger" title={`${subject} was deleted in another tab`}>
                  <p>Your changes on this page are not saved.</p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    {isProfile ? null : <Button onPress={() => void saveAsNew()}>Save as a new resume</Button>}
                    <ButtonLink variant="secondary" href="/resumes">
                      Go to My resumes
                    </ButtonLink>
                  </div>
                </Notice>
              </div>
            ) : null}

            <div
              className={
                isProfile
                  ? 'grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]'
                  : inContent && rail
                    ? 'grid gap-5 lg:grid-cols-[9.5rem_minmax(0,1fr)_minmax(0,22rem)] xl:grid-cols-[11rem_minmax(0,1fr)_27rem]'
                    : 'grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]'
              }
            >
              {inContent && rail ? <SectionRail items={items} onJump={jump} /> : null}
              {/* On smaller screens the preview button floats at the bottom: leave room so it never covers the last field. */}
              <div className={`flex min-w-0 flex-col gap-6 ${!isProfile && !wide ? 'pb-20' : ''}`}>
                {!isProfile && !wide ? (
                  <PreviewDialog doc={doc} renderer={renderer} blockingProblems={blockingProblems} />
                ) : null}
                <ChecksSummary
                  doc={doc}
                  issues={isProfile ? checks.issues.filter((issue) => issue.path[0] === 'basics') : checks.issues}
                  onGo={goToIssue}
                />

                <div {...panelProps('Content')}>
                  <div className="flex flex-col gap-6">
                    {isProfile ? null : about}

                    <Panel title="Personal details">
                      <PersonalDetails basics={doc.basics} edit={editDoc} personalOnly={isProfile} />
                    </Panel>

                    {isProfile ? (
                      <p className="text-sm text-ink-muted">
                        Add education, work history and skills in each resume. Previously saved profile sections are
                        still available when you copy your profile.
                      </p>
                    ) : (
                      <>
                        <GuidanceContext.Provider value={guidance}>
                          {doc.sections.map((s, i) => (
                            <SectionPanel
                              key={s.id}
                              skillPicker={s.kind === 'technicalSkills' ? compactPicker : null}
                              section={s}
                              index={i}
                              count={doc.sections.length}
                              collapsed={collapsed.has(s.id)}
                              commands={commands}
                            />
                          ))}
                        </GuidanceContext.Provider>

                        <div className="flex flex-wrap items-center gap-3">
                          {doc.sections.length < SECTIONS_MAX ? (
                            <div id={ADD_SECTION_ID} className="contents">
                              <AddSectionMenu addable={addable} onAdd={addSection} />
                            </div>
                          ) : (
                            <p id={ADD_SECTION_ID} tabIndex={-1} className="text-ink-muted">
                              A resume can have up to {SECTIONS_MAX} sections.
                            </p>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </div>
                {!isProfile && (
                  <div {...panelProps('Design')}>
                    <StudioTab active={mode === 'Design'}>
                      <Panel
                        title="Design"
                        description="Template, page size and style. The preview updates as you change them."
                      >
                        <DesignPanel doc={doc} renderer={renderer} change={editDoc} />
                      </Panel>
                    </StudioTab>
                  </div>
                )}
                {!isProfile && (
                  <div {...panelProps('Review')}>
                    <StudioTab active={mode === 'Review'}>
                      <div className="flex flex-col gap-6">
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-primary-subtle p-4">
                          <p className="text-sm font-medium">Have a job description?</p>
                          <Button variant="secondary" onPress={() => focusLater(['job-comparison'])}>
                            Jump to Job match
                          </Button>
                        </div>

                        {mode === 'Review' && <CompletenessPanel doc={doc} onGo={goToGuidance} />}
                        <Panel
                          title="ATS check"
                          description="How applicant tracking systems are likely to read this resume. Explained checks, no invented score."
                        >
                          <AtsPanel doc={doc} renderer={renderer} />
                        </Panel>

                        <Panel
                          title="Job match"
                          description="Compare a job description with this resume. Review each change before adding it."
                        >
                          <div id="job-comparison">
                            <JobMatchPanel
                              doc={doc}
                              initialAd={initialAd}
                              actions={{
                                edit: editDoc,
                                canCopy: ed.status.kind === 'saved',
                                onCopy: async (copyName, ad) => {
                                  const created = await store.resumes.create(cloneWithNewIds(doc, copyName));
                                  transfer?.({ id: created.id, ad });
                                  void navigate('/resumes/' + created.id);
                                },
                                onGo: (kind) => {
                                  const section = doc.sections.find((s) => s.kind === kind);
                                  setMode('Content');
                                  if (!section) {
                                    if (doc.sections.length < SECTIONS_MAX) addSection(kind);
                                    return;
                                  }
                                  const base = ['sections', section.id];
                                  if (!section.visible) {
                                    focusLater([fieldDomId(base) + '-visible']);
                                    return;
                                  }
                                  setCollapsed((old) => {
                                    const next = new Set(old);
                                    next.delete(section.id);
                                    return next;
                                  });
                                  const target =
                                    section.kind === 'summary'
                                      ? fieldDomId([...base, 'content'])
                                      : 'items' in section && section.items.length
                                        ? sectionToggleId(section.id)
                                        : fieldDomId([...base, 'items']) + '-add';
                                  focusLater([target, sectionToggleId(section.id)]);
                                },
                              }}
                            />
                          </div>
                        </Panel>
                      </div>
                    </StudioTab>
                  </div>
                )}
              </div>
              {isProfile && <ProfileCard basics={doc.basics} />}
              {!isProfile && wide ? (
                <aside aria-label="Preview and download" className="min-w-0">
                  <div className="sticky top-24 flex h-[calc(100dvh-7rem)] flex-col overflow-auto pr-1">
                    <PreviewPanel doc={doc} renderer={renderer} blockingProblems={blockingProblems} />
                  </div>
                </aside>
              ) : null}
            </div>
          </div>
        </Page>
        <div aria-live="polite" className="sr-only">
          <span key={message.n}>{message.text}</span>
        </div>
      </EditorContext.Provider>
    </SkillDocument.Provider>
  );
}

/** A titled panel. Named by its heading, so it is a region landmark screen-reader users can jump to. */
function Panel({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-4 rounded-2xl border border-line-subtle bg-surface p-4 sm:p-5"
    >
      <div>
        <h2 id={headingId} className="text-xl font-semibold text-ink">
          {title}
        </h2>
        {description ? <p className="text-sm text-ink-muted">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

// ── Toolbar ─────────────────────────────────────────────────────────
const modes = ['Content', 'Design', 'Review'] as const;
type Mode = (typeof modes)[number];
function StudioTabs({ mode, onSelect }: { mode: Mode; onSelect: (mode: Mode) => void }) {
  return (
    <div
      role="tablist"
      aria-label="Resume studio"
      className="grid w-full max-w-sm grid-cols-3 gap-1 rounded-xl bg-surface-sunken p-1"
    >
      {modes.map((name, i) => (
        <button
          type="button"
          key={name}
          role="tab"
          id={'tab-' + name}
          aria-controls={'studio-' + name}
          aria-selected={mode === name}
          tabIndex={mode === name ? 0 : -1}
          className="min-h-11 cursor-pointer rounded-control text-sm font-semibold text-ink hover:bg-primary-subtle aria-selected:bg-primary aria-selected:text-on-primary"
          onClick={() => onSelect(name)}
          onKeyDown={(event) => {
            const next =
              event.key === 'Home'
                ? 0
                : event.key === 'End'
                  ? modes.length - 1
                  : event.key === 'ArrowLeft'
                    ? (i + modes.length - 1) % modes.length
                    : event.key === 'ArrowRight'
                      ? (i + 1) % modes.length
                      : undefined;
            if (next === undefined) return;
            event.preventDefault();
            const target = modes[next];
            if (target) {
              onSelect(target);
              document.getElementById('tab-' + target)?.focus({ preventScroll: true });
            }
          }}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
const Toolbar = memo(function Toolbar({
  sections,
  navigation,
  status,
  onRetry,
  undoLabel,
  redoLabel,
  onUndo,
  onRedo,
  onDownloadCopy,
}: {
  sections: ReactNode;
  navigation: ReactNode;
  status: SaveStatus;
  onRetry: () => Promise<void>;
  onDownloadCopy: () => Promise<void>;
  undoLabel: string | undefined;
  redoLabel: string | undefined;
  onUndo: () => void;
  onRedo: () => void;
}) {
  // Fields scrolled into view stay clear of this toolbar, whatever its height (index.css, --toolbar-height).
  const bar = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = bar.current;
    const scope = el?.closest<HTMLElement>('[data-sticky-toolbar-scope]');
    if (!el || !scope || typeof ResizeObserver === 'undefined') return;
    const measure = () => scope.style.setProperty('--toolbar-height', `${Math.ceil(el.offsetHeight)}px`);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      ref={bar}
      className="[@media(min-height:540px)]:sticky top-0 z-30 -mx-4 flex flex-col gap-2 border-b border-line-subtle bg-canvas px-4 py-2 sm:-mx-6 sm:px-6 lg:flex-row lg:items-center lg:justify-between"
    >
      {navigation}
      {/* The status text changes length as autosave runs ("Unsaved changes" / "Saved"). On small screens it gets
          its own row, so the toolbar's height never changes and nothing below it jumps under the user's finger. */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between lg:grow">
        <div className="flex min-w-0 items-center justify-between gap-2">
          <SaveIndicator status={status} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            isDisabled={!undoLabel}
            onPress={onUndo}
            aria-label={undoLabel ? `Undo: ${undoLabel}` : 'Undo'}
          >
            {icons.undo}
            Undo
          </Button>
          <Button
            variant="secondary"
            isDisabled={!redoLabel}
            onPress={onRedo}
            aria-label={redoLabel ? `Redo: ${redoLabel}` : 'Redo'}
          >
            {icons.redo}
            Redo
          </Button>
          <ButtonLink variant="ghost" href="/resumes">
            My resumes
          </ButtonLink>
        </div>
      </div>
      {sections}
      {status.kind === 'error' ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-control bg-danger-subtle p-3 text-sm">
          <span className="font-medium text-danger">
            <span aria-hidden="true">× </span>
            <span className="sr-only">Error: </span>
            Your latest changes are not saved. {status.message}
          </span>
          <Button variant="secondary" onPress={() => void onRetry()}>
            Try again
          </Button>
          {/* Keeps the unsaved work safe even when storage is full or failing. */}
          <Button variant="secondary" onPress={() => void onDownloadCopy()}>
            Download this resume
          </Button>
        </div>
      ) : null}
    </div>
  );
});

/**
 * Save status as plain text, deliberately not a live region: it changes on almost every keystroke and
 * would interrupt screen-reader users. Failures are announced through role="alert" instead.
 */
function SaveIndicator({ status }: { status: SaveStatus }) {
  const text: Record<SaveStatus['kind'], string> = {
    saved: 'Saved',
    unsaved: 'Unsaved changes',
    saving: 'Saving…',
    error: 'Not saved',
    conflict: 'Autosave paused',
    deleted: 'Not saved',
  };
  return (
    <p className="flex items-center gap-2 text-sm font-medium text-ink-muted" data-testid="save-status">
      {status.kind === 'saving' ? <Spinner label="Saving" size="sm" /> : null}
      <span>{text[status.kind]}</span>
      {status.kind === 'saved' ? (
        <span className="hidden xl:inline">
          · <time dateTime={status.at}>{formatDateTime(status.at)}</time>
        </span>
      ) : null}
    </p>
  );
}

// ── Checks ──────────────────────────────────────────────────────────
function ChecksSummary({
  doc,
  issues,
  onGo,
}: {
  doc: ResumeDocument;
  issues: readonly CheckIssue[];
  onGo: (issue: CheckIssue) => void;
}) {
  const errors = issues.filter((i) => i.severity === 'error').length;
  const warnings = issues.length - errors;
  if (issues.length === 0) {
    return (
      <p className="flex items-center gap-2 text-sm text-success">
        <span aria-hidden="true">✓</span> No problems found by the checks.
      </p>
    );
  }
  const parts = [
    errors ? `${errors} ${errors === 1 ? 'problem' : 'problems'} to fix` : null,
    warnings ? `${warnings} ${warnings === 1 ? 'suggestion' : 'suggestions'}` : null,
  ].filter(Boolean);
  return (
    <details className="rounded-card border border-line-strong bg-canvas">
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-4 font-semibold text-ink">
        Checks: {parts.join(', ')}
      </summary>
      <ul className="flex flex-col gap-2 border-t border-line-subtle p-4">
        {issues.map((issue) => {
          const where = describeLocation(doc, issue.path);
          const severity = issue.severity === 'error' ? 'Problem' : 'Suggestion';
          return (
            <li key={`${issue.code}-${issue.path.join('.')}`} className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className={`text-sm ${issue.severity === 'error' ? 'text-danger' : 'text-warning'}`}>
                <span className="font-semibold">{severity}:</span> {where}: {issue.message}
              </span>
              <Button
                variant="ghost"
                onPress={() => onGo(issue)}
                aria-label={`Go to field: ${where}, ${issue.message}`}
              >
                Go to field
              </Button>
            </li>
          );
        })}
      </ul>
    </details>
  );
}

// Editing a section's text does not change the available section types.
type SectionKind = (typeof SECTION_KINDS)[number];
const AddSectionMenu = memo(
  function AddSectionMenu({ addable, onAdd }: { addable: SectionKind[]; onAdd: (kind: SectionKind) => void }) {
    return (
      <MenuButton
        label="Add section"
        actions={addable.map((k) => ({
          id: k,
          label: k === 'custom' ? 'Custom section' : DEFAULT_SECTION_TITLES[k],
          onAction: () => onAdd(k),
        }))}
      >
        {icons.plus}
        Add section
      </MenuButton>
    );
  },
  (a, b) =>
    a.onAdd === b.onAdd && a.addable.length === b.addable.length && a.addable.every((k, i) => k === b.addable[i]),
);
