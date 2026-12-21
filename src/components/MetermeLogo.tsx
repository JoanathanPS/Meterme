interface MetermeLogoProps {
  size?: number;
  inverted?: boolean;
  showSub?: boolean;
}

/**
 * Geometric precision utility-meter mark (calibrated gauge arc + indicator needle).
 */
export function MetermeLogo({
  size = 24,
  inverted = false,
  showSub = true,
}: MetermeLogoProps) {
  const ink = inverted ? "#F6F5F1" : "#141413";
  const accent = inverted ? "#4ADE80" : "#166534";
  const muted = inverted ? "#A8A29E" : "#57534E";

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Outer calibrated bezel */}
        <rect
          x="1"
          y="1"
          width="26"
          height="26"
          rx="6"
          stroke={ink}
          strokeWidth="1.75"
        />
        {/* Gauge arc */}
        <path
          d="M7 18.5A7.5 7.5 0 0 1 21 18.5"
          stroke={ink}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {/* Calibrated ticks */}
        <line
          x1="8.2"
          y1="13.2"
          x2="9.6"
          y2="14.3"
          stroke={muted}
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <line
          x1="14"
          y1="10.2"
          x2="14"
          y2="12"
          stroke={muted}
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <line
          x1="19.8"
          y1="13.2"
          x2="18.4"
          y2="14.3"
          stroke={muted}
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        {/* Needle pointing down toward lower cost */}
        <line
          x1="14"
          y1="18.5"
          x2="10.2"
          y2="13.6"
          stroke={accent}
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Pivot */}
        <circle cx="14" cy="18.5" r="1.75" fill={ink} />
      </svg>

      <span className="inline-flex items-baseline gap-1.5">
        <span
          className={`text-[15px] font-semibold tracking-[-0.02em] ${
            inverted ? "text-[#F6F5F1]" : "text-[#141413]"
          }`}
        >
          Meterme
        </span>
        {showSub && (
          <span
            className={`text-xs font-normal ${
              inverted ? "text-[#A8A29E]" : "text-[#57534E]"
            }`}
          >
            by Meterline
          </span>
        )}
      </span>
    </span>
  );
}
