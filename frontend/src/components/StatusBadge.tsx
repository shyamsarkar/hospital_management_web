import { Chip, type ChipProps } from "@mui/material";

export type StatusTone = "success" | "warning" | "error" | "info" | "neutral";

export interface StatusBadgeProps {
  label: string;
  tone?: StatusTone;
  size?: ChipProps["size"];
  variant?: ChipProps["variant"];
}

const TONE_TO_COLOR: Record<StatusTone, ChipProps["color"]> = {
  success: "success",
  warning: "warning",
  error: "error",
  info: "info",
  neutral: "default",
};

/**
 * Reusable semantic status chip for tables, detail views, and module states.
 */
export function StatusBadge({
  label,
  tone = "neutral",
  size = "small",
  variant = "outlined",
}: StatusBadgeProps) {
  return <Chip label={label} color={TONE_TO_COLOR[tone]} size={size} variant={variant} />;
}
