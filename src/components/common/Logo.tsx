import { cn } from "@/lib/utils";

export function Logo({ className, size = "default" }: { className?: string; size?: "default" | "navbar" | "hero" | "footer" | "auth" }) {
  const sizeClasses = {
    default: "w-20 sm:w-24",
    navbar: "w-28 sm:w-32",
    hero: "w-40 sm:w-48 md:w-56",
    footer: "w-24 sm:w-28",
    auth: "w-36 sm:w-40",
  };

  return (
    <span className={cn("inline-flex shrink-0 items-center justify-center overflow-hidden bg-transparent", sizeClasses[size], className)}>
      <img
        src="/New%20Logo.png"
        alt="BLACK WOLF"
        className="h-auto w-full max-w-full object-contain"
        style={{ aspectRatio: "1.5 / 1" }}
      />
    </span>
  );
}
