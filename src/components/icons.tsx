import type { SVGProps } from "react";

const paths: Record<string, string> = {
  home: "M3 10.5 12 3l9 7.5M5 9.5V21h5v-6h4v6h5V9.5",
  bot: "M12 8V4m0 0a2 2 0 1 1 0-4 2 2 0 0 1 0 4ZM4 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm16 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM4 16v1a4 4 0 0 0 4 4h8a4 4 0 0 0 4-4v-1M7 12h10",
  calendar: "M3 5h18v16H3zM3 9h18M8 3v4M16 3v4",
  library: "M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v16H4zM4 21h16M8 8h6M8 12h6M8 16h4",
  gamepad: "M6 11h4M8 9v4M15 10h.01M17 13h.01M6 5h12a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4Z",
  tag: "M3 3h7l11 11-7 7L3 10V3Zm4 2h.01",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.5-3a7.5 7.5 0 0 0-.1-1.2l2-1.5-2-3.5-2.4 1a7.6 7.6 0 0 0-2-1.2L14.5 3h-5l-.5 2.6a7.6 7.6 0 0 0-2 1.2l-2.4-1-2 3.5 2 1.5a7.5 7.5 0 0 0 0 2.4l-2 1.5 2 3.5 2.4-1a7.6 7.6 0 0 0 2 1.2L9.5 21h5l.5-2.6a7.6 7.6 0 0 0 2-1.2l2.4 1 2-3.5-2-1.5c.06-.4.1-.8.1-1.2Z",
  help: "M12 8a3 3 0 1 1 3 3c-1 1-2 1.5-2 3.5M12 19h.01M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0Z",
  logout: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
  moon: "M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z",
  sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0-13v2m0 14v2M2 12h2m16 0h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19",
  telegram: "M21 4 3 11l5 2 2 6 3-4 5 4 3-15Z",
  send: "M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z",
  copy: "M8 8h12v12H8zM4 16V4h12",
  check: "M20 6 9 17l-5-5",
  x: "M6 6l12 12M18 6 6 18",
  plus: "M12 5v14M5 12h14",
  edit: "M4 20h4L20 8l-4-4L4 16v4ZM13.5 6.5l4 4",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6",
  download: "M12 3v12m0 0 4-4m-4 4-4-4M4 21h16",
  document: "M6 2h8l4 4v16H6V2Zm8 0v4h4M9 9h6M9 13h6M9 17h4",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm10 2-4.5-4.5",
  sparkles: "M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3ZM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z",
  book: "M4 5a2 2 0 0 1 2-2h14v18H6a2 2 0 0 1-2-2V5Zm4 3h8M8 12h6",
  target: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-5a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0-3a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z",
  zap: "M13 2 3 14h8l-1 8 11-12h-8l1-8Z",
  clipboard: "M9 5h6a1 1 0 0 1 1 1v1h3v14H5V7h3V6a1 1 0 0 1 1-1Zm0 5h6m-6 4h4",
  arrowRight: "M5 12h14m-6-6 6 6-6 6",
  external: "M14 4h6v6M20 4l-9 9M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4",
  menu: "M4 6h16M4 12h16M4 18h16",
  mail: "M3 5h18v14H3zM3 7l9 6 9-6",
  lock: "M6 11V8a6 6 0 0 1 12 0v3M5 11h14v10H5zM12 15v3",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  message: "M21 12a8 8 0 0 1-8 8H4l2-3a9 9 0 1 1 15-5Z",
  quote: "M7 7H4v6h6V7H7m0 0 1 3 6-3M7 7l1 3 6 8M7 10h6m0 0 2-3 5 1",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-14v5l3 2",
  checkCircle: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-3-9 2 2 4-4",
  alert: "M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z",
  refresh: "M20 12a8 8 0 1 1-2.34-5.66M20 4v4h-4",
  chevronDown: "m6 9 6 6 6-6",
  chevronUp: "m18 15-6-6-6 6",
  crown: "M3 7l4 3 5-6 5 6 4-3-2 11H5L3 7Zm4 14h10",
  film: "M3 5h18v14H3zM7 5v14M17 5v14M3 9h4m0 6h4m4 0h4m-4-6h4M3 15h4M7 9h4m4 0h4",
  tv: "M3 6h18v12H3zM8 3h8",
  play: "m8 5 12 7-12 7V5Z",
  shield: "M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Zm-3 9 2 2 4-4",
  users: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m8-11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm10 11v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
  chart: "M4 20V4m0 16h16M8 16v-6m4 6V8m4 8v-4",
  upload: "M12 15V3m0 0 4 4m-4-4L8 7M4 21h16",
  creditCard: "M3 6h18v12H3zM3 10h18M7 15h4",
  star: "m12 3 2.7 5.9 6.3.7-4.7 4.3 1.3 6.1L12 17l-5.6 3 1.3-6.1L3 9.6l6.3-.7L12 3Z",
  bell: "M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9ZM10 21a2 2 0 0 0 4 0",
  rocket: "M12 15c-2-1-4-3-5-6 1-2 3-4 6-4 3 0 5 2 6 4-1 3-3 5-5 6l-2 3-2-3Zm1-7h.01M5 21c1-2 3-4 5-4",
  logOut: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
  award: "M12 15a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm-2 5 1-3 1 3-1 1-1-1Zm4-9h1M8 11h1",
  flame: "M12 2c.5 3.5-2 5.5-2 8.5a4 4 0 0 0 8 0c0-3-2.5-5-3-8.5-1.5 1-2.5 2-3 0Zm-4 9a6 6 0 1 0 12 0",
};

export type IconName = keyof typeof paths;

export function Icon({
  name,
  size = 20,
  ...props
}: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d={paths[name]} />
    </svg>
  );
}
