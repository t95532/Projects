import { Button, ComboBox, Input, ListBox, ListBoxItem, Popover, Select, SelectValue } from 'react-aria-components';
import type { ComboBoxProps, Key, SelectProps } from 'react-aria-components';
import { FieldDescription, FieldErrorText, FieldLabel, inputClass } from './field.tsx';
import type { FieldProps } from './field.tsx';

export type Option = { id: string; label: string };

const popoverClass =
  'min-w-(--trigger-width) overflow-auto rounded-control border border-line-strong bg-canvas p-1 shadow-lg ' +
  'max-h-72 outline-none';
const optionClass =
  'flex min-h-11 cursor-pointer items-center rounded-control px-3 text-base text-ink outline-none ' +
  'data-[focused]:bg-primary-subtle data-[selected]:font-semibold ' +
  'data-[focus-visible]:outline-2 data-[focus-visible]:outline-solid data-[focus-visible]:outline-focus';

function Chevron() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 shrink-0 text-ink-muted" fill="currentColor">
      <path d="M5.2 7.2a.75.75 0 0 1 1.06 0L10 10.94l3.74-3.74a.75.75 0 1 1 1.06 1.06l-4.27 4.27a.75.75 0 0 1-1.06 0L5.2 8.26a.75.75 0 0 1 0-1.06z" />
    </svg>
  );
}

function OptionList({ options }: { options: Option[] }) {
  return (
    <ListBox items={options} className="outline-none">
      {(o) => (
        <ListBoxItem id={o.id} textValue={o.label} className={optionClass}>
          {o.label}
        </ListBoxItem>
      )}
    </ListBox>
  );
}

type SelectFieldProps = Omit<SelectProps<Option>, 'className' | 'children'> &
  FieldProps & { options: Option[]; placeholder?: string };

/** Single-choice dropdown (listbox pattern): arrow keys, type-ahead, Escape to close. */
export function SelectField({
  label,
  description,
  errorMessage,
  options,
  placeholder = 'Select…',
  ...rest
}: SelectFieldProps) {
  return (
    <Select {...rest} placeholder={placeholder} className="flex flex-col gap-1.5">
      <FieldLabel isRequired={rest.isRequired}>{label}</FieldLabel>
      <FieldDescription>{description}</FieldDescription>
      <Button className={`${inputClass} flex items-center justify-between gap-2 text-left`}>
        <SelectValue className="truncate data-[placeholder]:text-ink-muted" />
        <Chevron />
      </Button>
      <FieldErrorText>{errorMessage}</FieldErrorText>
      <Popover className={popoverClass}>
        <OptionList options={options} />
      </Popover>
    </Select>
  );
}

type ComboBoxFieldProps = Omit<ComboBoxProps<Option>, 'className' | 'children'> &
  FieldProps & { options: Option[]; placeholder?: string; onSelect?: (key: Key | null) => void };

/** Searchable dropdown (combobox pattern). Filters options as the user types. */
export function ComboBoxField({ label, description, errorMessage, options, placeholder, ...rest }: ComboBoxFieldProps) {
  return (
    <ComboBox {...rest} defaultItems={options} className="flex flex-col gap-1.5">
      <FieldLabel isRequired={rest.isRequired}>{label}</FieldLabel>
      <FieldDescription>{description}</FieldDescription>
      <div className="relative">
        <Input {...(placeholder ? { placeholder } : {})} className={`${inputClass} pr-11`} />
        <Button
          aria-label="Show suggestions"
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-control"
        >
          <Chevron />
        </Button>
      </div>
      <FieldErrorText>{errorMessage}</FieldErrorText>
      <Popover className={popoverClass}>
        <ListBox
          className="outline-none"
          renderEmptyState={() => <p className="px-3 py-2 text-sm text-ink-muted">No matches</p>}
        >
          {(o: Option) => (
            <ListBoxItem id={o.id} textValue={o.label} className={optionClass}>
              {o.label}
            </ListBoxItem>
          )}
        </ListBox>
      </Popover>
    </ComboBox>
  );
}
