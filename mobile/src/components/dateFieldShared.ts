export type DateTimeFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  minimum: string;
};
