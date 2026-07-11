"use client";

import { useSyncExternalStore } from "react";
import {
  isCompetitionSaved,
  subscribeToSaved,
  toggleCompetitionSaved,
} from "@/lib/saved";

interface SaveButtonProps {
  competitionId: string;
  competitionName?: string;
  variant?: "default" | "icon";
  className?: string;
  onChange?: (saved: boolean) => void;
}

export function SaveButton({
  competitionId,
  competitionName,
  variant = "default",
  className = "",
  onChange,
}: SaveButtonProps) {
  const saved = useSyncExternalStore(
    subscribeToSaved,
    () => isCompetitionSaved(competitionId),
    () => false,
  );
  const accessibleName = saved
    ? `${competitionName ?? "Wettbewerb"} aus der Ablage nehmen`
    : `${competitionName ?? "Wettbewerb"} in die Ablage legen`;

  const handleClick = () => {
    const nextSaved = toggleCompetitionSaved(competitionId);
    onChange?.(nextSaved);
  };

  return (
    <button
      type="button"
      aria-label={accessibleName}
      aria-pressed={saved}
      title={variant === "icon" ? accessibleName : undefined}
      onClick={handleClick}
      className={`group inline-flex min-h-11 items-center justify-center rounded-xl border border-[#9AA2BA] font-bold text-[#19213F] transition-[transform,background-color,color] duration-150 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#4D58C7] active:translate-y-px ${
        saved
          ? "border-[#4D58C7] bg-[#EEF0FF] text-[#374198]"
          : "bg-white hover:bg-[#F7F7FB]"
      } ${variant === "icon" ? "w-11 px-0" : "gap-2 px-3.5"} ${className}`}
    >
      <svg
        aria-hidden="true"
        className="h-[1.15rem] w-[1.15rem] shrink-0"
        viewBox="0 0 20 20"
        fill="none"
      >
        <path
          d="M4.25 2.75h11.5v14.5L10 13.6l-5.75 3.65z"
          fill={saved ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        {!saved && (
          <path
            d="M10 6v4M8 8h4"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        )}
      </svg>
      {variant === "default" && (
        <span>{saved ? "Abgelegt" : "Ablegen"}</span>
      )}
    </button>
  );
}
