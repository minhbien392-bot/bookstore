export default function BrandLogo({ inverted = false, compact = false }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`inline-flex items-center justify-center rounded-xl shrink-0 transition-colors ${
          compact ? 'size-8' : 'size-9'
        } ${
          inverted
            ? 'bg-white/15 text-[#FAF7F0] border border-white/20'
            : 'bg-primary text-primary-content shadow-xs'
        }`}
        aria-hidden="true"
      >
        <svg
          width={compact ? 18 : 20}
          height={compact ? 18 : 20}
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M4.5 5.5C4.5 4.39543 5.39543 3.5 6.5 3.5H11C11.5523 3.5 12 3.94772 12 4.5V19.5C11.2 18.85 10.1 18.5 9 18.5H6.5C5.39543 18.5 4.5 17.6046 4.5 16.5V5.5Z"
            stroke="currentColor"
            strokeWidth="1.85"
            strokeLinejoin="round"
          />
          <path
            d="M19.5 5.5C19.5 4.39543 18.6046 3.5 17.5 3.5H13C12.4477 3.5 12 3.94772 12 4.5V19.5C12.8 18.85 13.9 18.5 15 18.5H17.5C18.6046 18.5 19.5 17.6046 19.5 16.5V5.5Z"
            stroke="currentColor"
            strokeWidth="1.85"
            strokeLinejoin="round"
          />
          <path
            d="M15.25 3.5V9.5L16.75 8.2L18.25 9.5V3.5"
            fill="#E09F2D"
          />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`font-display font-bold tracking-tight ${
            compact ? 'text-lg' : 'text-xl'
          } ${inverted ? 'text-[#FAF7F0]' : 'text-base-content'}`}
        >
          HiHI<span className={inverted ? 'text-[#F5C16C]' : 'text-secondary'}>Bookstore</span>
        </span>
      </span>
    </span>
  );
}
