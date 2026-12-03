import Image from "next/image";
import { APP_TAGLINE } from "@/lib/constants";
import { cx } from "@/lib/cx";

export function Brand({
  size = "md",
  showTagline = false,
  className,
}: {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  className?: string;
}) {
  const sizes = {
    sm: "text-lg",
    md: "text-2xl",
    lg: "text-3xl",
  };

  const boxSizes = {
    sm: "h-9 w-9 rounded-xl",
    md: "h-11 w-11 rounded-xl",
    lg: "h-14 w-14 rounded-2xl",
  };

  return (
    <div className={cx("flex items-center gap-2.5 select-none", className)}>
      <div
        className={cx(
          "relative aspect-square shrink-0 overflow-hidden border border-white/65 dark:border-white/25 bg-white/85 shadow-[0_6px_16px_-4px_rgba(16,29,23,0.22),inset_0_1px_1px_rgba(255,255,255,0.9)]",
          boxSizes[size]
        )}
      >
        <Image
          src="/logo.png"
          alt="StuVity Logo"
          fill
          sizes="64px"
          priority
          className="object-cover object-center"
        />
      </div>
      <div className="leading-tight">
        <div className="flex items-center gap-1.5">
          <p className={cx("font-display font-bold tracking-tight text-ink", sizes[size])}>
            StuVity
          </p>
          <span
            className="h-2 w-2 rounded-full bg-leaf-deep animate-pulse"
            title="Online"
          />
        </div>
        {showTagline && (
          <p
            className={cx(
              "font-medium uppercase tracking-[0.2em] text-tea-ink",
              size === "sm" ? "text-[9px]" : "text-[10px]"
            )}
          >
            {APP_TAGLINE}
          </p>
        )}
      </div>
    </div>
  );
}
