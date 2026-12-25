import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { MenuItem, TextField, type TextFieldProps } from "@mui/material";

export interface FormTextFieldProps<TFieldValues extends FieldValues> extends Omit<
  TextFieldProps,
  "name" | "value" | "onChange" | "onBlur" | "error"
> {
  name: FieldPath<TFieldValues>;
  control: Control<TFieldValues>;
}

/**
 * React Hook Form + MUI TextField wrapper.
 * Validation remains client-side UX only; Rails validates independently.
 */
export function FormTextField<TFieldValues extends FieldValues>({
  name,
  control,
  helperText,
  ...rest
}: FormTextFieldProps<TFieldValues>) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <TextField
          {...rest}
          {...field}
          value={field.value ?? ""}
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message ?? helperText}
          fullWidth={rest.fullWidth ?? true}
        />
      )}
    />
  );
}

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface FormSelectFieldProps<TFieldValues extends FieldValues> extends Omit<
  TextFieldProps,
  "name" | "value" | "onChange" | "onBlur" | "error" | "select"
> {
  name: FieldPath<TFieldValues>;
  control: Control<TFieldValues>;
  options: readonly SelectOption[];
}

/**
 * React Hook Form + MUI Select TextField wrapper.
 */
export function FormSelectField<TFieldValues extends FieldValues>({
  name,
  control,
  options,
  helperText,
  ...rest
}: FormSelectFieldProps<TFieldValues>) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <TextField
          {...rest}
          {...field}
          select
          value={field.value ?? ""}
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message ?? helperText}
          fullWidth={rest.fullWidth ?? true}
        >
          {options.map((option) => (
            <MenuItem key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      )}
    />
  );
}
