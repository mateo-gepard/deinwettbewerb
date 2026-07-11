interface BrandMarkProps {
  compact?: boolean;
  className?: string;
}

export function BrandMark({ compact = false, className = "" }: BrandMarkProps) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <svg
        aria-hidden="true"
        className="h-10 w-10 shrink-0"
        viewBox="0 0 48 48"
        fill="none"
      >
        <path
          d="M8 14.5h27.5L41 20v20H8z"
          fill="#FFFFFF"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M13 8h20l5 5v22H13z"
          fill="#E7EB83"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M33 8v5h5M20 17.5h5.5a5.5 5.5 0 0 1 0 11H20z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M8 20h5"
          stroke="#CF6C5E"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>

      {compact ? (
        <span className="sr-only">DeinWettbewerb</span>
      ) : (
        <span className="flex flex-col leading-none">
          <span className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-[#656D86]">
            Dein
          </span>
          <span className="mt-1 text-[1.08rem] font-black tracking-[-0.035em] text-[#19213F]">
            Wettbewerb
          </span>
        </span>
      )}
    </span>
  );
}
