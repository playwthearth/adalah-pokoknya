/** Drawn in currentColor so a text-* class tints it; only the blossom remains. */

interface MarkProps {
  className?: string;
}

/** The small blossom that signs the page. */
export function Blossom({ className = "" }: MarkProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 40 40"
      fill="none"
      className={className}
      preserveAspectRatio="xMidYMid meet"
    >
      <g fill="currentColor" opacity="0.9">
        {[0, 72, 144, 216, 288].map((angle) => (
          <ellipse
            key={angle}
            cx="20"
            cy="11.5"
            rx="5.1"
            ry="7.4"
            transform={`rotate(${angle} 20 20)`}
            opacity="0.72"
          />
        ))}
      </g>
      <circle cx="20" cy="20" r="2.6" fill="currentColor" opacity="0.95" />
    </svg>
  );
}
