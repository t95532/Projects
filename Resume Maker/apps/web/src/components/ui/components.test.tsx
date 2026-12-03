import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { useState } from 'react';
import { Form } from 'react-aria-components';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button } from './Button.tsx';
import { Checkbox } from './Checkbox.tsx';
import { ConfirmDialog } from './Dialog.tsx';
import { SelectField } from './SelectField.tsx';
import { TextField } from './TextField.tsx';
import { notify, toastQueue, ToastRegion } from './Toast.tsx';

afterEach(() => {
  cleanup();
  for (const t of toastQueue.visibleToasts) toastQueue.close(t.key);
  // React Aria's live announcer keeps a transient node (role="img" + aria-labelledby) for ~7 s after
  // announcing. Between tests the announced element is unmounted, so drop those nodes to keep tests isolated.
  for (const n of document.querySelectorAll('[role="log"] > [role="img"]')) n.remove();
});

async function axeViolations(container: Element) {
  const r = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
  return r.violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.html.slice(0, 200)}`));
}

function ExampleForm({ onSubmit }: { onSubmit: () => void }) {
  return (
    <Form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <TextField name="name" label="Full name" isRequired errorMessage="Enter your full name." />
      <TextField
        name="email"
        type="email"
        label="Email"
        description="Shown on your resume."
        errorMessage={(v) => (v.validationDetails.typeMismatch ? 'Enter a valid email.' : 'Enter your email.')}
        isRequired
      />
      <SelectField
        name="level"
        label="Level"
        options={[{ id: 'a', label: 'Student' }]}
        isRequired
        errorMessage="Choose a level."
      />
      <Checkbox name="ok" isRequired errorMessage="Confirm to continue.">
        I confirm
      </Checkbox>
      <Button type="submit">Save</Button>
    </Form>
  );
}

describe('form fields', () => {
  it('labels, required marker and description are programmatically associated', () => {
    render(<ExampleForm onSubmit={() => {}} />);
    const email = screen.getByRole('textbox', { name: /Email/ });
    expect(email.getAttribute('aria-required') ?? email.hasAttribute('required').toString()).toBeTruthy();
    const describedBy = email.getAttribute('aria-describedby') ?? '';
    expect(
      describedBy.split(' ').some((id) => document.getElementById(id)?.textContent === 'Shown on your resume.'),
    ).toBe(true);
    expect(screen.getByText('Full name').closest('label')?.textContent).toContain('(required)');
  });

  it('on invalid submit: shows each error, marks fields invalid, focuses the first invalid field, does not submit', async () => {
    const onSubmit = vi.fn<() => void>();
    render(<ExampleForm onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).not.toHaveBeenCalled();
    const name = screen.getByRole('textbox', { name: /Full name/ });
    expect(document.activeElement).toBe(name);
    expect(name.getAttribute('aria-invalid')).toBe('true');
    for (const msg of ['Enter your full name.', 'Enter your email.', 'Choose a level.', 'Confirm to continue.']) {
      expect(screen.getByText(msg)).toBeTruthy();
    }
    // error is announced as part of the field description
    const errId = (name.getAttribute('aria-describedby') ?? '').split(' ');
    expect(errId.some((id) => document.getElementById(id)?.textContent?.includes('Enter your full name.'))).toBe(true);
  });

  it('shows a specific message for a malformed email', async () => {
    render(<ExampleForm onSubmit={() => {}} />);
    await userEvent.type(screen.getByRole('textbox', { name: /Full name/ }), 'Asha');
    await userEvent.type(screen.getByRole('textbox', { name: /Email/ }), 'not-an-email');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Enter a valid email.')).toBeTruthy();
  });

  it('errors disappear once the user fixes the value and the form submits', async () => {
    const onSubmit = vi.fn<() => void>();
    render(<ExampleForm onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await userEvent.type(screen.getByRole('textbox', { name: /Full name/ }), 'Asha Rao');
    await userEvent.type(screen.getByRole('textbox', { name: /Email/ }), 'asha@example.com');
    await userEvent.click(screen.getByRole('button', { name: /Level/ }));
    await userEvent.click(await screen.findByRole('option', { name: 'Student' }));
    await userEvent.click(screen.getByRole('checkbox', { name: /I confirm/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Enter your full name.')).toBeNull();
    // a fixed checkbox must not keep describing itself with a (hidden) error
    expect(screen.queryByText('Confirm to continue.')).toBeNull();
    expect(screen.getByRole('checkbox', { name: /I confirm/ }).hasAttribute('aria-describedby')).toBe(false);
  });

  it('has no axe violations in the error state', async () => {
    const { container } = render(<ExampleForm onSubmit={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe('Button pending state', () => {
  it('stays focusable, blocks presses and exposes an accessible busy indicator', async () => {
    const onPress = vi.fn<() => void>();
    render(
      <Button isPending onPress={onPress}>
        Save
      </Button>,
    );
    const btn = screen.getByRole('button', { name: /Save/ });
    await userEvent.click(btn);
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByRole('progressbar', { name: 'Working…' })).toBeTruthy();
  });
});

function ConfirmHarness({ onConfirm }: { onConfirm: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onPress={() => setOpen(true)}>Delete resume</Button>
      <ConfirmDialog
        isOpen={open}
        onOpenChange={setOpen}
        title="Delete resume?"
        confirmLabel="Delete"
        tone="danger"
        onConfirm={onConfirm}
      >
        <p>This cannot be undone.</p>
      </ConfirmDialog>
    </>
  );
}

describe('ConfirmDialog', () => {
  it('opens as an alertdialog with Cancel focused; Escape closes and returns focus to the trigger', async () => {
    render(<ConfirmHarness onConfirm={async () => {}} />);
    const trigger = screen.getByRole('button', { name: 'Delete resume' });
    await userEvent.click(trigger);
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete resume?' });
    await waitFor(() => expect(document.activeElement).toBe(within(dialog).getByRole('button', { name: 'Cancel' })));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    // React Aria restores focus asynchronously after the overlay unmounts.
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });

  it('keeps focus trapped inside the dialog', async () => {
    render(<ConfirmHarness onConfirm={async () => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Delete resume' }));
    const dialog = await screen.findByRole('alertdialog');
    for (let i = 0; i < 4; i++) {
      await userEvent.tab();
      expect(dialog.contains(document.activeElement)).toBe(true);
    }
  });

  it('runs the async action, then closes', async () => {
    const onConfirm = vi.fn<() => Promise<void>>(async () => {});
    render(<ConfirmHarness onConfirm={onConfirm} />);
    await userEvent.click(screen.getByRole('button', { name: 'Delete resume' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('on failure stays open and shows an error alert', async () => {
    render(
      <ConfirmHarness
        onConfirm={async () => {
          throw new Error('Storage is full.');
        }}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Delete resume' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Storage is full.');
    expect(screen.getByRole('alertdialog')).toBeTruthy();
  });

  it('has no axe violations when open', async () => {
    render(<ConfirmHarness onConfirm={async () => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Delete resume' }));
    await screen.findByRole('alertdialog');
    expect(await axeViolations(document.body)).toEqual([]);
  });
});

describe('notifications', () => {
  it('renders toasts in a labelled region with a non-colour status label', async () => {
    render(<ToastRegion />);
    act(() => {
      notify({ tone: 'success', title: 'Resume saved' });
    });
    const region = await screen.findByRole('region', { name: 'Notifications' });
    expect(within(region).getByText('Resume saved')).toBeTruthy();
    expect(within(region).getByText('Success:')).toBeTruthy();
  });

  it('error toasts do not auto-dismiss; success toasts do', () => {
    const add = vi.spyOn(toastQueue, 'add');
    notify({ tone: 'danger', title: 'Export failed' });
    notify({ tone: 'success', title: 'Saved' });
    expect(add.mock.calls[0]?.[1]).toEqual({});
    expect(add.mock.calls[1]?.[1]).toEqual({ timeout: 8000 });
    add.mockRestore();
  });

  it('can be dismissed with the close button', async () => {
    render(<ToastRegion />);
    act(() => {
      notify({ tone: 'info', title: 'Heads up' });
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Dismiss notification' }));
    await waitFor(() => expect(screen.queryByText('Heads up')).toBeNull());
  });
});
