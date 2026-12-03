"use client";

import {
  forwardRef,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { Icon, type IconName } from "./icons";
import { cx } from "@/lib/cx";
export { cx };

type Variant =
  | "primary"
  | "positive"
  | "accent"
  | "gradient"
  | "ghost"
  | "outline"
  | "danger";
type Size = "sm" | "md" | "lg";

const variantClasses: Record<Variant, string> = {
  primary:
    "bg-leaf-deep text-white hover:bg-sprout-dark border border-transparent hover:-translate-y-0.5 hover:shadow-natural",
  positive:
    "bg-sprout text-white hover:bg-sprout-dark border border-transparent hover:-translate-y-0.5 hover:shadow-soft",
  accent:
    "bg-tea text-[#101D17] hover:bg-tea-light border border-transparent hover:-translate-y-0.5 hover:shadow-soft",
  gradient:
    "bg-leaf-deep text-white hover:bg-sprout-dark border border-transparent hover:-translate-y-0.5 hover:shadow-natural",
  outline:
    "border border-leaf-deep/30 bg-white/50 dark:bg-white/5 text-leaf-deep dark:text-ink hover:border-tea-ink hover:text-tea-ink hover:bg-white/80 dark:hover:bg-white/10",
  ghost:
    "text-moss hover:bg-white/60 dark:hover:bg-white/5 hover:text-leaf-deep dark:hover:text-ink",
  danger:
    "bg-red-700 text-white hover:bg-red-800 border border-transparent hover:-translate-y-0.5",
};

const sizeClasses: Record<Size, string> = {
  sm: "h-10 px-4 text-sm gap-1.5",
  md: "h-11 px-6 text-sm font-medium gap-2",
  lg: "h-12 px-7 text-base font-medium gap-2",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "primary",
    size = "md",
    icon,
    loading,
    className,
    children,
    disabled,
    ...props
  },
  ref
) {
  return (
    <button
      ref={ref}
      className={cx(
        "inline-flex cursor-pointer items-center justify-center rounded-full font-medium transition-all duration-300 select-none",
        "active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50",
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : icon ? (
        <Icon name={icon} size={16} />
      ) : null}
      {children}
    </button>
  );
});

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  icon?: IconName;
  label?: string;
  hint?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { icon, label, hint, error, className, id, ...props },
  ref
) {
  const inputId = id || props.name || label?.toLowerCase().replace(/\s+/g, "-");
  return (
    <div className="w-full">
      {label ? (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-ink">
          {label}
        </label>
      ) : null}
      <div className="relative">
        {icon ? (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-inksoft">
            <Icon name={icon} size={17} />
          </span>
        ) : null}
        <input
          ref={ref}
          id={inputId}
          className={cx(
            "h-11 w-full rounded-xl border border-kraft-dark bg-white/80 dark:bg-kraft px-4 text-sm text-ink transition-colors",
            "placeholder:text-inksoft/70 focus:border-leaf-deep focus:outline-none focus:ring-2 focus:ring-leaf-deep/15",
            icon && "pl-10",
            error && "border-red-500 focus:ring-red-500/20",
            className
          )}
          {...props}
        />
      </div>
      {error ? (
        <p className="mt-1 text-xs text-red-600">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-inksoft">{hint}</p>
      ) : null}
    </div>
  );
});

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea({ label, error, className, id, ...props }, ref) {
    const inputId = id || props.name;
    return (
      <div className="w-full">
        {label ? (
          <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-ink">
            {label}
          </label>
        ) : null}
        <textarea
          ref={ref}
          id={inputId}
          className={cx(
            "w-full rounded-xl border border-kraft-dark bg-white/80 dark:bg-kraft px-4 py-3 text-sm text-ink transition-colors",
            "placeholder:text-inksoft/70 focus:border-leaf-deep focus:outline-none focus:ring-2 focus:ring-leaf-deep/15",
            error && "border-red-500",
            className
          )}
          {...props}
        />
        {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
      </div>
    );
  }
);

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, error, className, children, ...props },
  ref
) {
  return (
    <div className="w-full">
      {label ? (
        <label className="mb-1.5 block text-sm font-medium text-ink">{label}</label>
      ) : null}
      <div className="relative">
        <select
          ref={ref}
          className={cx(
            "h-11 w-full appearance-none rounded-xl border border-kraft-dark bg-white/80 dark:bg-kraft px-4 pr-10 text-sm text-ink transition-colors",
            "focus:border-leaf-deep focus:outline-none focus:ring-2 focus:ring-leaf-deep/15",
            className
          )}
          {...props}
        >
          {children}
        </select>
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-inksoft">
          <Icon name="chevronDown" size={17} />
        </span>
      </div>
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
});

export function Card({
  children,
  className,
  glow,
  glass,
  style,
}: {
  children: ReactNode;
  className?: string;
  glow?: boolean;
  glass?: boolean;
  style?: CSSProperties;
}) {
  return (
    <div
      style={style}
      className={cx(
        "rounded-2xl transition-all duration-300",
        glass ? "glass-strong" : "glass shadow-soft",
        glow && "hover:-translate-y-0.5 hover:shadow-natural hover:border-tea/40",
        className
      )}
    >
      {children}
    </div>
  );
}

const badgeTones = {
  brand: "bg-leaf-deep/12 text-leaf-deep dark:text-sprout border border-leaf-deep/20",
  positive: "bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border border-emerald-500/20",
  accent: "bg-tea/15 text-amber-800 dark:text-tea-light border border-tea/30",
  yellow: "bg-amber-500/15 text-amber-800 dark:text-amber-200 border border-amber-500/25",
  neutral: "bg-kraft dark:bg-kraft-dark text-inksoft border border-line",
  danger: "bg-red-500/12 text-red-700 dark:text-red-300 border border-red-500/25",
  dark: "bg-leaf-deep text-white",
};

export function Badge({
  children,
  tone = "brand",
  className,
}: {
  children: ReactNode;
  tone?: keyof typeof badgeTones;
  className?: string;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-semibold",
        badgeTones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={cx("relative inline-grid h-6 w-6 place-items-center", className)}
    >
      <span className="sv-orbit-cw absolute inset-0 rounded-full border-2 border-leaf-deep/20 border-t-leaf-deep" />
      <span className="sv-orbit-ccw absolute inset-1 rounded-full border-2 border-transparent border-b-tea" />
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cx(
        "sv-skeleton rounded-2xl bg-kraft-dark/70 dark:bg-kraft-dark/60",
        className
      )}
    />
  );
}

const alertTones = {
  info: "bg-leaf-deep/10 text-leaf-deep dark:text-sprout border-leaf-deep/25",
  success: "bg-emerald-500/10 text-emerald-900 dark:text-emerald-200 border-emerald-500/25",
  warning: "bg-tea/12 text-amber-900 dark:text-amber-200 border-tea/30",
  error: "bg-red-500/10 text-red-800 dark:text-red-200 border-red-500/25",
};

export function Alert({
  tone = "info",
  children,
  className,
}: {
  tone?: keyof typeof alertTones;
  children: ReactNode;
  className?: string;
}) {
  const isUrgent = tone === "error" || tone === "warning";
  return (
    <div
      role={isUrgent ? "alert" : "status"}
      aria-live={isUrgent ? "assertive" : "polite"}
      className={cx(
        "flex items-start gap-3 rounded-xl border px-4 py-3 text-sm",
        alertTones[tone],
        className
      )}
    >
      {children}
    </div>
  );
}

export function EmptyState({
  icon = "search",
  title,
  subtitle,
  action,
}: {
  icon?: IconName;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="glass flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-leaf-deep/25 px-6 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-leaf-deep/10 text-leaf-deep">
        <Icon name={icon} size={22} />
      </span>
      <p className="font-display text-lg font-medium text-ink">{title}</p>
      {subtitle ? <p className="max-w-sm text-sm text-inksoft">{subtitle}</p> : null}
      {action}
    </div>
  );
}

export function SectionTitle({
  title,
  subtitle,
  eyebrow,
  action,
  serif,
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  action?: ReactNode;
  serif?: boolean;
}) {
  return (
    <div className="mb-5 flex items-end justify-between gap-3">
      <div>
        {eyebrow && (
          <p className="mb-2 flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-tea-ink">
            <span className="h-px w-8 bg-tea-ink/55" />
            {eyebrow}
          </p>
        )}
        <h2
          className={cx(
            "font-display text-2xl font-medium text-leaf-deep dark:text-ink sm:text-3xl",
            serif && "font-serif italic"
          )}
        >
          {title}
        </h2>
        {subtitle ? <p className="mt-1 text-sm text-moss">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function DualCta({
  primary,
  secondary,
  className,
}: {
  primary: ReactNode;
  secondary?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("flex flex-col gap-3 sm:flex-row sm:items-center", className)}>
      {primary}
      {secondary}
    </div>
  );
}
