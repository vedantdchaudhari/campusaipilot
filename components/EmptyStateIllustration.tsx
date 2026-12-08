"use client";

export function EmptyStateIllustration({
  variant = "radar",
}: {
  variant?: "radar" | "search" | "calendar" | "bookmark" | "history";
}) {
  const accent =
    variant === "calendar"
      ? "#E0AF68"
      : variant === "bookmark"
        ? "#73DACA"
        : variant === "history"
          ? "#BB9AF7"
          : "#7AA2F7";

  return (
    <svg
      viewBox="0 0 120 72"
      className="mx-auto h-16 w-28"
      fill="none"
      aria-hidden="true"
    >
      {/* Subtle compliance wave / card outline */}
      <rect
        x="14"
        y="10"
        width="92"
        height="52"
        rx="10"
        className="fill-[#E6EAF5] dark:fill-[#131624] stroke-[#C5CDE6] dark:stroke-[#292E47]"
        strokeWidth="1.5"
      />
      <circle
        cx="60"
        cy="36"
        r="18"
        stroke={accent}
        strokeOpacity="0.25"
        strokeWidth="1.25"
        strokeDasharray="4 4"
      />
      <circle
        cx="60"
        cy="36"
        r="10"
        stroke={accent}
        strokeOpacity="0.45"
        strokeWidth="1.25"
      />
      <path
        d="M22 48 Q40 24 60 36 T98 24"
        stroke={accent}
        strokeOpacity="0.6"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle cx="60" cy="36" r="3" fill={accent} />
    </svg>
  );
}
