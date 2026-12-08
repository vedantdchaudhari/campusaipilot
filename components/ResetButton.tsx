"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";

interface ResetButtonProps {
  onReset: () => void;
  label?: string;
  className?: string;
}

export function ResetButton({
  onReset,
  label = "Reset",
  className = "",
}: ResetButtonProps) {
  const [animating, setAnimating] = useState(false);

  const handleClick = () => {
    setAnimating(true);
    onReset();
    setTimeout(() => setAnimating(false), 600);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#C5CDE6] dark:border-[#292E47] bg-[#FFFFFF] dark:bg-[#1A1E32] px-3 py-1.5 text-xs font-semibold text-[#1E243B] dark:text-[#C0CAF5] hover:border-[#3B5BDB] dark:hover:border-[#7AA2F7] transition-colors cursor-pointer ${className}`}
    >
      <RotateCcw
        className={`h-3.5 w-3.5 transition-transform duration-500 ${
          animating ? "-rotate-360 text-[#3B5BDB] dark:text-[#7AA2F7]" : ""
        }`}
      />
      <span>{animating ? "Reset ✓" : label}</span>
    </button>
  );
}
