/**
 * Декоративная ёлочка зимнего оформления.
 */
function ChristmasTree({ size = 52, className }) {
  return (
    <svg
      className={className}
      width={size}
      height={Math.round(size * 1.3)}
      viewBox="0 0 64 84"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect x="28" y="70" width="8" height="10" rx="2" fill="#6b4226" />

      <path d="M32 12 14 36h36L32 12Z" fill="#1f7a3d" />
      <path d="M32 28 8 54h48L32 28Z" fill="#1f7a3d" />
      <path d="M32 44 2 72h60L32 44Z" fill="#1f7a3d" />

      <path
        d="M32 2 35 9l7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1 1-7Z"
        fill="#ffd34d"
        stroke="#e0a800"
        strokeWidth="1"
      />

      <g fill="#ffffff" opacity="0.9">
        <circle cx="24" cy="28" r="1.8" />
        <circle cx="40" cy="34" r="1.8" />
        <circle cx="28" cy="48" r="1.8" />
        <circle cx="18" cy="60" r="1.8" />
        <circle cx="46" cy="58" r="1.8" />
        <circle cx="36" cy="68" r="1.8" />
      </g>

      <g fill="#ff4d4d">
        <circle cx="30" cy="40" r="2" />
        <circle cx="22" cy="52" r="2" />
        <circle cx="42" cy="50" r="2" />
      </g>
    </svg>
  );
}

export default ChristmasTree;
