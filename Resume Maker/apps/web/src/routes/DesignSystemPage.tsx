/**
 * Component showcase (development and E2E builds only — excluded from production, see routes.tsx).
 * Every component here is the real implementation; the example data is local and never saved.
 */
import { APP_NAME } from '@applymate/resume-schema/brand';
import { useState, type FormEvent } from 'react';
import { DialogTrigger, Form } from 'react-aria-components';
import { Page } from '../components/Page.tsx';
import { Button } from '../components/ui/Button.tsx';
import { Checkbox, Switch } from '../components/ui/Checkbox.tsx';
import { ConfirmDialog, Dialog } from '../components/ui/Dialog.tsx';
import { Notice } from '../components/ui/Notice.tsx';
import { MenuButton, Tabs, Tooltip } from '../components/ui/Overlay.tsx';
import { ComboBoxField, SelectField, type Option } from '../components/ui/SelectField.tsx';
import { Skeleton, Spinner } from '../components/ui/Spinner.tsx';
import { TextField } from '../components/ui/TextField.tsx';
import { notify } from '../components/ui/Toast.tsx';

const LEVELS: Option[] = [
  { id: 'student', label: 'Student' },
  { id: 'fresher', label: 'Fresh graduate' },
  { id: 'mid', label: 'Experienced professional' },
  { id: 'senior', label: 'Senior / executive' },
];
const COUNTRIES: Option[] = [
  'India',
  'United States',
  'United Kingdom',
  'Germany',
  'Singapore',
  'Canada',
  'Australia',
].map((c) => ({ id: c.toLowerCase().replace(/\s+/g, '-'), label: c }));

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="border-t border-line-subtle py-8">
      <h2 id={id} className="text-xl font-semibold text-ink">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function ExampleForm() {
  const [saving, setSaving] = useState(false);
  const [simulateFailure, setSimulateFailure] = useState(false);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); // only reached when native validation passes
    setSaving(true);
    // Long enough for the pending state to be observed reliably, also by tests on a busy machine.
    await wait(2000);
    setSaving(false);
    if (simulateFailure) {
      notify({ tone: 'danger', title: 'Could not save the example', description: 'This failure was simulated.' });
    } else {
      notify({ tone: 'success', title: 'Example saved', description: 'Nothing was stored — this is a demonstration.' });
    }
  };

  return (
    <Form onSubmit={(e) => void onSubmit(e)} className="grid max-w-xl gap-5" aria-describedby="example-form-note">
      <p id="example-form-note" className="text-sm text-ink-muted">
        Example form. Nothing you type here is stored.
      </p>
      <TextField
        name="fullName"
        label="Full name"
        isRequired
        autoComplete="name"
        errorMessage="Enter your full name."
      />
      <TextField
        name="email"
        type="email"
        label="Email"
        isRequired
        autoComplete="email"
        description="Shown on your resume header."
        errorMessage={(v) =>
          v.validationDetails.typeMismatch ? 'Enter an email like name@example.com.' : 'Enter your email.'
        }
      />
      <TextField
        name="summary"
        label="Professional summary"
        multiline
        maxLength={400}
        description="2–4 sentences. Maximum 400 characters."
      />
      <SelectField
        name="level"
        label="Experience level"
        options={LEVELS}
        isRequired
        errorMessage="Choose an experience level."
      />
      <ComboBoxField name="country" label="Country" options={COUNTRIES} description="Start typing to filter." />
      <Checkbox name="consent" isRequired errorMessage="Confirm to continue.">
        I confirm these details are accurate
      </Checkbox>
      <Switch isSelected={simulateFailure} onChange={setSimulateFailure}>
        Simulate a save failure
      </Switch>
      <div>
        <Button type="submit" isPending={saving}>
          Save example
        </Button>
      </div>
    </Form>
  );
}

function ConfirmExample() {
  const [items, setItems] = useState([
    'Data Analyst – Flipkart',
    'Backend Engineer – Infosys',
    'Product Analyst – Zomato',
  ]);
  const [target, setTarget] = useState<string | null>(null);

  return (
    <div className="max-w-xl">
      {items.length === 0 ? (
        <p className="text-ink-muted">All example items deleted.</p>
      ) : (
        <ul className="divide-y divide-line-subtle rounded-card border border-line-subtle" aria-label="Example items">
          {items.map((it) => (
            <li key={it} className="flex items-center justify-between gap-3 p-3">
              <span>{it}</span>
              <MenuButton
                label={`Actions for ${it}`}
                actions={[
                  {
                    id: 'rename',
                    label: 'Rename',
                    onAction: () => notify({ tone: 'info', title: `Rename is an example only` }),
                  },
                  { id: 'delete', label: 'Delete…', tone: 'danger', onAction: () => setTarget(it) },
                ]}
              />
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        isOpen={target !== null}
        onOpenChange={(open) => !open && setTarget(null)}
        title="Delete this example?"
        confirmLabel="Delete"
        tone="danger"
        onConfirm={async () => {
          await wait(300);
          setItems((xs) => xs.filter((x) => x !== target));
          notify({ tone: 'success', title: `Deleted “${target ?? ''}”` });
        }}
      >
        <p>
          “{target}” will be removed from this list. <strong>This cannot be undone.</strong>
        </p>
      </ConfirmDialog>
    </div>
  );
}

export function DesignSystemPage() {
  return (
    <Page title="Design system" intro={<p>{APP_NAME} Studio components and interaction states.</p>}>
      <Section id="ds-palette" title="Studio palette">
        <ul aria-label="Colour roles" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['Primary action', 'bg-primary'],
            ['Selection', 'bg-primary-subtle'],
            ['Panel', 'bg-surface'],
            ['Text', 'bg-ink'],
          ].map(([label, colour]) => (
            <li key={label} className="flex flex-col gap-2 text-sm font-medium">
              <span aria-hidden="true" className={`h-10 rounded-control border border-line-subtle ${colour}`} />
              {label}
            </li>
          ))}
        </ul>
      </Section>

      <Section id="ds-buttons" title="Buttons">
        <div className="flex flex-wrap gap-3">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button isDisabled>Disabled</Button>
          <Button isPending>Pending</Button>
          <Tooltip content="Downloads a PDF of the current resume">
            <Button variant="secondary">With tooltip</Button>
          </Tooltip>
        </div>
      </Section>

      <Section id="ds-form" title="Form fields and validation">
        <ExampleForm />
      </Section>

      <Section id="ds-dialogs" title="Dialogs and menus">
        <div className="flex flex-col gap-6">
          <DialogTrigger>
            <Button variant="secondary">Open information dialog</Button>
            <Dialog title="About templates">
              {({ close }) => (
                <>
                  <p>Switching templates never changes your content. Only the layout and styling change.</p>
                  <div className="mt-6 flex justify-end">
                    <Button onPress={close}>Got it</Button>
                  </div>
                </>
              )}
            </Dialog>
          </DialogTrigger>
          <ConfirmExample />
        </div>
      </Section>

      <Section id="ds-tabs" title="Tabs">
        <Tabs
          label="Example tabs"
          items={[
            { id: 'pdf', label: 'PDF', content: <p>A4 PDF with selectable text and embedded fonts.</p> },
            { id: 'docx', label: 'Word', content: <p>An editable .docx built from the same content.</p> },
            { id: 'json', label: 'Backup', content: <p>A complete JSON backup you can restore anywhere.</p> },
          ]}
        />
      </Section>

      <Section id="ds-feedback" title="Notices, notifications and loading">
        <div className="flex flex-col gap-4">
          <Notice title="Information">Neutral guidance.</Notice>
          <Notice tone="success" title="Saved">
            Everything is up to date.
          </Notice>
          <Notice tone="warning" title="Photo may affect ATS parsing">
            Consider removing it for ATS templates.
          </Notice>
          <Notice tone="danger" title="Export failed">
            Please try again.
          </Notice>
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onPress={() => notify({ tone: 'success', title: 'Resume saved' })}>
              Show success notification
            </Button>
            <Button
              variant="secondary"
              onPress={() =>
                notify({ tone: 'danger', title: 'Export failed', description: 'The PDF could not be generated.' })
              }
            >
              Show error notification
            </Button>
          </div>
          <div aria-busy="true" className="flex max-w-md flex-col gap-2 rounded-card border border-line-subtle p-4">
            <div className="flex items-center gap-2 text-sm text-ink-muted">
              <Spinner label="Loading preview" size="sm" /> Loading preview…
            </div>
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
          </div>
        </div>
      </Section>
    </Page>
  );
}
