type PassMarkProps = {
  className?: string;
  label?: string;
};

export function PassMark({ className = "", label = "Passmarke" }: PassMarkProps) {
  return (
    <svg className={className} viewBox="0 0 76 76" role="img" aria-label={label}>
      <path d="M9 29V9h20M47 9h20v20M67 47v20H47M29 67H9V47" fill="none" stroke="currentColor" strokeWidth="3" />
      <circle cx="38" cy="38" r="5" fill="currentColor" />
      <path d="M38 19v11M38 46v11M19 38h11M46 38h11" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}
