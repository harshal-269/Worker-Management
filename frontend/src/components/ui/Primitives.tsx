import type { ButtonHTMLAttributes, ReactNode } from "react";
import { CheckCircle2, LoaderCircle, X } from "lucide-react";

type ButtonVariant = "primary" | "secondary" | "quiet";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  fullWidth = false,
  className = "",
  type = "button",
  disabled,
  children,
  ...props
}: ButtonProps) {
  const classes = [
    "lw-ui-button",
    `lw-ui-${variant}`,
    `lw-ui-button-${size}`,
    fullWidth ? "lw-ui-button-full" : "",
    loading ? "lw-ui-button-loading" : "",
    className,
  ].filter(Boolean).join(" ");

  return (
    <button
      {...props}
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {loading && <LoaderCircle className="lw-ui-button-spinner" size={16} aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Skeleton({
  message = "Loading content…",
  grid = false,
}: {
  message?: string;
  grid?: boolean;
}) {
  return (
    <div role="status" aria-live="polite" className="lw-ui-loading">
      <span className="sr-only">{message}</span>
      <div
        aria-hidden="true"
        className={grid ? "lw-ui-skeleton-grid" : "lw-ui-skeleton-list"}
      >
        {[1, 2, 3].map((item) => (
          <div className="lw-ui-skeleton-card" key={item}>
            <span />
            <span />
            <span />
          </div>
        ))}
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="lw-ui-empty" aria-labelledby="lw-ui-empty-title">
      <div className="lw-ui-empty-icon" aria-hidden="true">
        {icon}
      </div>
      <h3 id="lw-ui-empty-title">{title}</h3>
      <p>{children}</p>
      {action && <div className="lw-ui-empty-action">{action}</div>}
    </section>
  );
}

export function SuccessNotice({
  children,
  onDismiss,
}: {
  children: ReactNode;
  onDismiss: () => void;
}) {
  return (
    <div className="lw-ui-toast" role="status">
      <div className="lw-ui-toast-message">
        <CheckCircle2 size={20} aria-hidden="true" />
        <span>{children}</span>
      </div>
      <button
        type="button"
        className="lw-ui-toast-dismiss"
        aria-label="Dismiss notification"
        onClick={onDismiss}
      >
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
