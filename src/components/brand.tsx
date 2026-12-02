import { APP_TAGLINE } from "@/lib/constants";
import { cx } from "@/lib/cx";

export function Brand({ size = "md", className }: { size?: "sm" | "md" | "lg"; className?: string }) {
  const sizes = {
    sm: "text-lg",
    md: "text-2xl",
    lg: "text-3xl",
  };

  // Import the logo
  const logoSrc = "/logo.png";

  return (
    <div className={cx("flex items-center gap-2.5 select-none", className)}>
      <span
        className={cx(
          "grid place-items-center rounded-xl bg-gradient-to-br from-brand to-brand-strong text-white font-black shadow-clay clay-inset ring-1 ring-white/20",
          "drop-shadow-[0_2px_6px_rgba(75,47,143,0.35)]",
          size === "sm" && "h-8 w-8 text-sm",
          size === "md" && "h-10 w-10 text-lg",
          size === "lg" && "h-12 w-12 text-xl"
        )}
      >
        <img
          src={logoSrc}
          alt="StuVity Logo"
          className={cx(
            "h-8 w-8 sm:h-6 sm:w-6 md:h-8 md:w-8 lg:h-10 lg:w-10",
            "object-contain",
            "rounded-full"
          )}
        />
      </span>
      <div className="leading-tight">
        <p className={cx("font-extrabold tracking-tight text-ink", sizes[size])}>
          Stu
          <span className="bg-gradient-to-r from-brand via-brand-soft to-positive bg-clip-text text-transparent drop-shadow-[0_1px_8px_rgba(16,185,129,0.25)]">
            Vity
          </span>
        </p>
        <p
          className={cx(
            "font-medium uppercase tracking-[0.18em] text-inksoft",
            size === "sm" ? "text-[9px]" : "text-[10px]"
          )}
        >
          {APP_TAGLINE}
        </p>
      </div>
    </div>
  );
}
