import { TEMPLATES } from '@applymate/layout-engine';
import { createResume } from '@applymate/resume-schema';
import { createWorkerRenderer } from '../preview/renderClient.ts';
import { TemplateGallery } from '../preview/TemplateGallery.tsx';
/**
 * Dialog for naming a resume — used for "Create resume" and "Rename".
 * Validation: required, trimmed, ≤ 120 characters (ResumeDocumentSchema.title).
 */
import { useEffect, useState, type FormEvent } from 'react';
import { Dialog as AriaDialog, Form, Heading, Modal, ModalOverlay } from 'react-aria-components';
import { Button } from '../../components/ui/Button.tsx';
import { Checkbox } from '../../components/ui/Checkbox.tsx';
import { TextField } from '../../components/ui/TextField.tsx';

export const TITLE_MAX = 120;

type Props = {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  heading: string;
  submitLabel: string;
  initialTitle: string;
  initialTargetRole?: string;
  /** Show the optional "Target role" field (create only). */
  withTargetRole?: boolean;
  /** Show "Copy my details from My profile" (create only, when a profile exists). Checked by default. */
  withProfileOption?: boolean;
  /** Throw to keep the dialog open and show the message. */
  onSubmit: (values: { title: string; targetRole: string; fromProfile: boolean; templateId: string }) => Promise<void>;
};

export function ResumeTitleDialog(props: Props) {
  return (
    <ModalOverlay
      isOpen={props.isOpen}
      onOpenChange={props.onOpenChange}
      isDismissable
      className="fixed inset-0 z-40 flex items-center justify-center bg-ink/50 p-4"
    >
      <Modal className="w-full max-w-lg rounded-card bg-canvas shadow-xl outline-none">
        <AriaDialog className="max-h-[88dvh] overflow-auto p-5 outline-none">
          {/* Remounts with fresh state each time the dialog opens. */}
          <TitleForm {...props} />
        </AriaDialog>
      </Modal>
    </ModalOverlay>
  );
}

function TitleForm({
  heading,
  submitLabel,
  initialTitle,
  initialTargetRole = '',
  withTargetRole,
  withProfileOption,
  onSubmit,
  onOpenChange,
}: Props) {
  const [title, setTitle] = useState(initialTitle);
  const [targetRole, setTargetRole] = useState(initialTargetRole);
  const [fromProfile, setFromProfile] = useState(true);
  const [templateId, setTemplateId] = useState('ats-standard');
  const [invalidName, setInvalidName] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!title.trim()) {
      setInvalidName(true);
      const field = e.currentTarget.elements.namedItem('resumeName');
      if (field instanceof HTMLInputElement) {
        field.focus();
        requestAnimationFrame(() => {
          if (field.isConnected && !field.value.trim() && document.activeElement === document.body) field.focus();
        });
      }
      return;
    }
    setPending(true);
    setError(null);
    try {
      await onSubmit({
        title: title.trim(),
        targetRole: targetRole.trim(),
        templateId,
        fromProfile: Boolean(withProfileOption) && fromProfile,
      });
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <Heading slot="title" className="text-xl font-semibold text-ink">
        {heading}
      </Heading>
      <Form validationBehavior="aria" onSubmit={(e) => void submit(e)} className="mt-4 flex flex-col gap-5">
        {/* Single-purpose dialog: focus goes straight to its only required field (WAI-ARIA APG dialog pattern). */}
        <TextField
          // oxlint-disable-next-line jsx-a11y/no-autofocus
          autoFocus
          label="Resume name"
          description="Only you see this name. For example: “Data Analyst – Flipkart”."
          value={title}
          name="resumeName"
          onChange={(value) => {
            setTitle(value);
            if (value.trim()) setInvalidName(false);
          }}
          isRequired
          maxLength={TITLE_MAX}
          isInvalid={invalidName}
          errorMessage="Enter a name for this resume."
          autoComplete="off"
        />
        {withTargetRole ? (
          <TextField
            label="Target role (optional)"
            description="The job you are applying for. Helps you tell resumes apart."
            value={targetRole}
            onChange={setTargetRole}
            maxLength={TITLE_MAX}
            autoComplete="off"
          />
        ) : null}
        {withTargetRole && <TemplatePicker templateId={templateId} choose={setTemplateId} />}
        {withProfileOption ? (
          <Checkbox isSelected={fromProfile} onChange={setFromProfile}>
            Copy my details from My profile
          </Checkbox>
        ) : null}
        {error ? (
          <p role="alert" className="flex gap-2 rounded-control bg-danger-subtle p-3 text-sm font-medium text-danger">
            <span aria-hidden="true">×</span>
            <span>
              <span className="sr-only">Error: </span>
              {error}
            </span>
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="secondary" onPress={() => onOpenChange(false)} isDisabled={pending}>
            Cancel
          </Button>
          <Button type="submit" isPending={pending}>
            {submitLabel}
          </Button>
        </div>
      </Form>
    </>
  );
}

function TemplatePicker({ templateId, choose }: { templateId: string; choose: (id: string) => void }) {
  const [renderer] = useState(createWorkerRenderer);
  const [blank] = useState(() => createResume({ title: 'Template preview' }));
  useEffect(() => () => renderer.dispose(), [renderer]);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-surface-sunken p-3">
      <div>
        <p className="text-sm text-ink-muted">Template</p>
        <strong aria-live="polite">{TEMPLATES[templateId]?.name}</strong>
      </div>
      <TemplateGallery creating doc={{ ...blank, templateId }} renderer={renderer} onChoose={(t) => choose(t.id)} />
    </div>
  );
}
