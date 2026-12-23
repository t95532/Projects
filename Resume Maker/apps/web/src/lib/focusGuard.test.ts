import { afterEach, describe, expect, it } from 'vitest';
import { focusNow, movedIntoField } from './focusGuard.ts';

function add(html: string): HTMLElement {
  const box = document.createElement('div');
  box.innerHTML = html;
  document.body.append(box);
  return box;
}

describe('delayed focus moves leave people in the field they chose', () => {
  afterEach(() => document.body.replaceChildren());

  it('reports a move into a text field, a text area or a select since the snapshot', () => {
    const box = add('<button>Add</button><input aria-label="Name"><textarea></textarea><select></select>');
    for (const field of box.querySelectorAll<HTMLElement>('input, textarea, select')) {
      box.querySelector('button')?.focus();
      const before = focusNow();
      field.focus();
      expect(movedIntoField(before)).toBe(true);
    }
  });

  it('does not report staying put, moving to a button or checkbox, or a field that left the page', () => {
    const box = add('<input aria-label="Name"><button>Go</button><input type="checkbox" aria-label="On">');
    const input = box.querySelector('input');
    input?.focus();
    const before = focusNow();
    expect(movedIntoField(before)).toBe(false);
    box.querySelector('button')?.focus();
    expect(movedIntoField(before)).toBe(false);
    box.querySelector<HTMLElement>('[type="checkbox"]')?.focus();
    expect(movedIntoField(before)).toBe(false);
    const other = add('<input aria-label="Other">').querySelector('input');
    other?.focus();
    expect(movedIntoField(before)).toBe(true);
    other?.remove();
    expect(movedIntoField(before)).toBe(false);
  });
});
