/**
 * Шапка Деда Мороза для логотипа в шапке сайта.
 */
function SantaHat({ size = 26, className }) {
  return (
    <svg
      className={className}
      width={size}
      height={Math.round(size * 0.78)}
      viewBox="0 0 44 34"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M5 26C5 12 16 2 28 2c7 0 12 5 12 11 0 4-3 7-7 7-2 0-4-1-5-3L5 26Z"
        fill="#d62027"
      />
      <path
        d="M5 26C5 12 16 2 28 2c3.5 0 6.6 1.3 8.7 3.5"
        stroke="#b0161c"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.6"
      />
      <rect x="2" y="24" width="30" height="8" rx="4" fill="#ffffff" />
      <circle cx="39" cy="13" r="4.5" fill="#ffffff" />
    </svg>
  );
}

export default SantaHat;
