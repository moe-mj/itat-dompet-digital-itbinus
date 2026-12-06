import type { ReactNode } from "react";

const paths: Record<string, ReactNode> = {
  grid: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.75" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.75" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.75" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.75" />
    </>
  ),
  arrows: (
    <>
      <path d="M5 8.5h14l-3.2-3.2" />
      <path d="M19 15.5H5l3.2 3.2" />
    </>
  ),
  users: (
    <>
      <circle cx="9.5" cy="8" r="3.2" />
      <path d="M3.8 19.2c0-2.8 2.5-4.7 5.7-4.7s5.7 1.9 5.7 4.7" />
      <path d="M16.2 5.4a2.8 2.8 0 0 1 0 5.3" />
      <path d="M17.2 14.8c2 .4 3.4 1.8 3.4 4.2" />
    </>
  ),
  receipt: (
    <>
      <path d="M6 3.5h12a1.5 1.5 0 0 1 1.5 1.5v15.5l-2.5-1.6-2.5 1.6-2.5-1.6-2.5 1.6-2.5-1.6-2.5 1.6V5A1.5 1.5 0 0 1 6 3.5Z" />
      <path d="M9 8.5h6M9 12h6M9 15.5h3.5" />
    </>
  ),
  search: (
    <>
      <circle cx="10.8" cy="10.8" r="6.3" />
      <path d="m15.6 15.6 4.4 4.4" />
    </>
  ),
  bell: (
    <>
      <path d="M17.5 9.5a5.5 5.5 0 1 0-11 0c0 5-2 6.3-2 7.5h15c0-1.2-2-2.5-2-7.5Z" />
      <path d="M10.2 20a2 2 0 0 0 3.6 0" />
    </>
  ),
  chevron: <path d="m9.5 6.5 5.5 5.5-5.5 5.5" />,
  down: <path d="m6.5 9.5 5.5 5.5 5.5-5.5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  download: (
    <>
      <path d="M12 4.2v10.3m0 0 3.6-3.6M12 14.5l-3.6-3.6" />
      <path d="M4.8 16.5v2a1.8 1.8 0 0 0 1.8 1.8h10.8a1.8 1.8 0 0 0 1.8-1.8v-2" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12s3.5-5.5 9.5-5.5 9.5 5.5 9.5 5.5-3.5 5.5-9.5 5.5S2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.4" />
    </>
  ),
  eyeOff: (
    <>
      <path d="M3.5 3.5 20.5 20.5" />
      <path d="M10.4 6.7a9.7 9.7 0 0 1 1.6-.2c6 0 9.5 5.5 9.5 5.5a14.5 14.5 0 0 1-3.1 3.5" />
      <path d="M6.4 6.6A14.2 14.2 0 0 0 2.5 12s3.5 5.5 9.5 5.5c1.5 0 2.8-.3 4-.8" />
    </>
  ),
  arrowUp: (
    <>
      <path d="M7.5 16.5 16.5 7.5" />
      <path d="M9.5 7.5h7v7" />
    </>
  ),
  arrowDown: (
    <>
      <path d="M16.5 7.5 7.5 16.5" />
      <path d="M14.5 16.5h-7v-7" />
    </>
  ),
  check: <path d="m5.5 12.5 4.2 4.2 8.8-9.2" />,
  close: <path d="m17.5 6.5-11 11m0-11 11 11" />,
  copy: (
    <>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
      <path d="M15.5 8.5V6.7A2.2 2.2 0 0 0 13.3 4.5H6.7A2.2 2.2 0 0 0 4.5 6.7v6.6a2.2 2.2 0 0 0 2.2 2.2h1.8" />
    </>
  ),
  lock: (
    <>
      <rect x="4.8" y="10.2" width="14.4" height="9.8" rx="2.2" />
      <path d="M8.5 10.2V7.8a3.5 3.5 0 0 1 7 0v2.4" />
    </>
  ),
  wallet: (
    <>
      <rect x="3.5" y="6" width="17" height="13.5" rx="2.2" />
      <path d="M3.5 10h17M15.5 14.5h1.5" />
      <path d="M6.5 6V4.5A1.5 1.5 0 0 1 8 3h8a1.5 1.5 0 0 1 1.5 1.5V6" />
    </>
  ),
  logout: (
    <>
      <path d="M13.5 16.5 18 12l-4.5-4.5M18 12H8.5" />
      <path d="M10.5 4.5H6.8A2.3 2.3 0 0 0 4.5 6.8v10.4a2.3 2.3 0 0 0 2.3 2.3h3.7" />
    </>
  ),
  filter: <path d="M4.5 6.5h15M7.5 12h9M10.2 17.5h3.6" />,
  shield: (
    <>
      <path d="M12 21s7.2-3.5 7.2-9.8V6.2L12 3.5 4.8 6.2v5C4.8 17.5 12 21 12 21Z" />
      <path d="m9.2 12 2 2 3.8-4" />
    </>
  ),
};

export type IconName = keyof typeof paths;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}
