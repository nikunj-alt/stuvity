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
    sm: "h-9 w-9",
    md: "h-11 w-11",
    lg: "h-14 w-14",
  };

  return (
    <div className={cx("flex items-center gap-2.5 select-none", className)}>
      <div
        className={cx(
          "relative aspect-square shrink-0 overflow-hidden rounded-full bg-white ring-2 ring-leaf-deep/25 shadow-soft",
          boxSizes[size]
        )}
      >
        <Image
          src="/logo.png"
          alt="StuVity Logo"
          fill
          sizes="64px"
          priority
          className="object-cover object-center scale-[1.08]"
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
