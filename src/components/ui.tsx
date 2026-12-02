"use client";

import {
  forwardRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { Icon, type IconName } from "./icons";

type Variant = "primary" | "positive" | "accent" | "gradient" | "ghost" | "outline" | "danger";
type Size = "sm" | "md" | "lg";

const variantClasses: Record<Variant, string> = {
  // Modern tactile pills with subtle glow & depth.
  primary:
    "sv-shimmer-hover bg-brand text-white hover:bg-brand-strong shadow-[0_4px_0_var(--sv-primary-strong),0_10px_24px_-6px_var(--sv-primary)]",
  positive:
    "sv-shimmer-hover bg-positive text-white hover:bg-positive-strong shadow-[0_4px_0_var(--sv-green-strong),0_10px_24px_-6px_var(--sv-green)]",
  accent:
    "sv-shimmer-hover bg-accent text-white hover:brightness-105 shadow-[0_4px_0_rgb(194_65_12)]",
  // Editorial gradient: animated brand→emerald flagship button.
  gradient:
    "sv-shimmer-hover sv-gradient-flow bg-gradient-to-r from-brand via-brand-soft to-positive text-white hover:brightness-110 shadow-[0_4px_0_var(--sv-green-strong),0_12px_28px_-6px_var(--sv-primary)]",
  outline:
    "border border-line bg-surface/75 backdrop-blur-md shadow-[0_2px_0_var(--sv-line)] hover:bg-surface2 hover:border-brand/40 text-ink",
  ghost: "text-ink hover:bg-surface2/80",
  danger: "bg-red-600 text-white hover:bg-red-700 shadow-[0_4px_0_rgb(153_27_27)]",
};

const sizeClasses: Record<Size, string> = {
  sm: "h-9 px-3 text-sm gap-1.5",
  md: "h-11 px-4 text-sm gap-2",
  lg: "h-12 px-6 text-base gap-2",
};

import { cx } from "@/lib/cx";
export { cx };

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", icon, loading, className, children, disabled, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      className={cx(
        "inline-flex cursor-pointer items-center justify-center rounded-[var(--radius-btn)] font-semibold transition-all duration-200 select-none",
        "active:translate-y-[3px] active:shadow-[0_1px_0_transparent] disabled:opacity-50 disabled:pointer-events-none",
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
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-inksoft">
            <Icon name={icon} size={18} />
          </span>
        ) : null}
        <input
          ref={ref}
          id={inputId}
          className={cx(
            "w-full h-11 rounded-xl border-2 border-line bg-surface px-4 text-sm text-ink transition-colors",
            "placeholder:text-inksoft focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20",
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

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, error, className, id, ...props },
  ref
) {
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
          "w-full rounded-xl border-2 border-line bg-surface px-4 py-3 text-sm text-ink transition-colors",
          "placeholder:text-inksoft focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20",
          error && "border-red-500",
          className
        )}
        {...props}
      />
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
});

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
            "w-full h-11 appearance-none rounded-xl border-2 border-line bg-surface px-4 pr-10 text-sm text-ink transition-colors",
            "focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20",
            className
          )}
          {...props}
        >
          {children}
        </select>
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-inksoft">
          <Icon name="chevronDown" size={18} />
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
  style?: React.CSSProperties;
}) {
  return (
    <div
      style={style}
      className={cx(
        "rounded-2xl border transition-all duration-300",
        glass
          ? "glass-card shadow-clay"
          : "border-line bg-surface/85 backdrop-blur-xl shadow-clay clay-inset",
        glow &&
          "hover:shadow-clay-lg hover:-translate-y-1 hover:border-brand/45",
        className
      )}
    >
      {children}
    </div>
  );
}

const badgeTones = {
  brand: "bg-brand-faint text-brand dark:text-brand-soft border border-brand/20",
  positive: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25",
  accent: "bg-accent-soft text-orange-700 dark:text-orange-300 border border-accent/25",
  yellow: "bg-yellow-500/15 text-yellow-800 dark:text-yellow-300 border border-yellow-500/25",
  neutral: "bg-surface2 text-inksoft border border-line",
  danger: "bg-red-500/15 text-red-700 dark:text-red-300 border border-red-500/25",
  dark: "bg-brand text-white",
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
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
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
      className={cx(
        "h-5 w-5 animate-spin rounded-full border-2 border-brand border-t-transparent",
        className
      )}
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cx(
        "animate-pulse rounded-xl bg-surface2/90 ring-1 ring-line/60",
        className
      )}
    />
  );
}

const alertTones = {
  info: "bg-brand-faint text-brand dark:text-brand-soft border-brand/25",
  success: "bg-emerald-500/12 text-emerald-800 dark:text-emerald-200 border-emerald-500/30",
  warning: "bg-amber-500/12 text-amber-800 dark:text-amber-200 border-amber-500/30",
  error: "bg-red-500/12 text-red-800 dark:text-red-200 border-red-500/30",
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
  return (
    <div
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
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line bg-surface px-6 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-faint text-brand">
        <Icon name={icon} size={24} />
      </span>
      <p className="text-base font-semibold text-ink">{title}</p>
      {subtitle ? <p className="max-w-sm text-sm text-inksoft">{subtitle}</p> : null}
      {action}
    </div>
  );
}

export function SectionTitle({
  title,
  subtitle,
  action,
  serif,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  serif?: boolean;
}) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <div>
        <h2 className={cx("text-xl font-bold text-ink", serif && "font-display")}>{title}</h2>
        {subtitle ? <p className="text-sm text-inksoft">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

/**
 * Dual-CTA helper — pairs a primary (gradient) action with a secondary
 * outline/ghost action, stacked on mobile and inline on larger screens.
 */
export function DualCta({
  primary,
  secondary,
  className,
}: {
  primary: ReactNode;
  secondary: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("flex flex-col gap-3 sm:flex-row sm:items-center", className)}>
      {primary}
      {secondary}
    </div>
  );
}
