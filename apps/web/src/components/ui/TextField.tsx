import { Input, TextArea, TextField as AriaTextField } from 'react-aria-components';
import type { TextFieldProps as AriaTextFieldProps } from 'react-aria-components';
import { FieldDescription, FieldErrorText, FieldLabel, inputClass } from './field.tsx';
import type { FieldProps } from './field.tsx';

type Props = Omit<AriaTextFieldProps, 'className' | 'children'> &
  FieldProps & {
    /** Render a multi-line textarea instead of a single-line input. */
    multiline?: boolean;
    rows?: number;
    placeholder?: string;
    /** Non-blocking advice shown under the field (never blocks submit). */
    warning?: string | undefined;
  };

/** Labelled text input / textarea with description, warning and validation error. */
export function TextField({
  label,
  description,
  errorMessage,
  warning,
  multiline = false,
  rows = 4,
  placeholder,
  ...rest
}: Props) {
  return (
    <AriaTextField {...rest} className="flex flex-col gap-1.5">
      <FieldLabel isRequired={rest.isRequired}>{label}</FieldLabel>
      <FieldDescription warning={warning}>{description}</FieldDescription>
      {multiline ? (
        <TextArea rows={rows} {...(placeholder ? { placeholder } : {})} className={`${inputClass} resize-y`} />
      ) : (
        <Input {...(placeholder ? { placeholder } : {})} className={inputClass} />
      )}
      <FieldErrorText>{errorMessage}</FieldErrorText>
    </AriaTextField>
  );
}
