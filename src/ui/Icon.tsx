import type { JSX } from 'react';

const PAGE = '#3b5a8c';

const shapes = {
  pointer: <path d="M4 1v19l4.6-4.3L11.7 23l3.3-1.5-3.1-7H18z" fill="#fff" stroke="#000" strokeLinejoin="round" />,
  tip: (
    <>
      <path d="M12 2a9 9 0 0 1 0 18c-1 0-2-.2-3-.5L4 22l1.4-4.4A9 9 0 0 1 12 2z" fill="#fff" stroke="#7f9db9" />
      <path d="M12 9.5v7" stroke="#1c5fd0" strokeWidth="2.6" />
      <circle cx="12" cy="6.4" r="1.5" fill="#1c5fd0" />
    </>
  ),
  wordFile: (
    <>
      <path d="M5 1h10l5 5v17H5z" fill="#fff" stroke="#3b5a8c" />
      <path d="M15 1v5h5" fill="#dbe8ff" stroke="#3b5a8c" />
      <path d="M2 9h12v10H2z" fill="#2458b8" />
      <path d="m4.5 11.5 1.5 5 2-4.5 2 4.5 1.5-5" fill="none" stroke="#fff" strokeWidth="1.4" />
    </>
  ),
  otherFile: (
    <>
      <path d="M5 1h10l5 5v17H5z" fill="#fff" stroke="#8a8a8a" />
      <path d="M15 1v5h5" fill="#e4e4e4" stroke="#8a8a8a" />
    </>
  ),
  github: (
    <path
      fill="#fff"
      d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"
    />
  ),
  play: <path d="M6 3.5v17L20 12z" fill="#4aa83a" stroke="#22641a" />,
  open: (
    <>
      <path d="M2 5h7l2 3h9v12H2z" fill="#e8b84a" stroke="#7a5313" />
      <path d="M6 11h17l-4 9H2z" fill="#ffe08a" stroke="#7a5313" />
    </>
  ),
  save: (
    <>
      <path d="M3 3h16l2 2v16H3z" fill="#3f7fe0" stroke="#1c478c" />
      <path d="M7 3h10v7H7z" fill="#fff" stroke="#1c478c" />
      <path d="M7 14h10v7H7z" fill="#c9ccd3" stroke="#1c478c" />
      <path d="M9 16h3v5H9z" fill="#1c478c" />
    </>
  ),
  paste: (
    <>
      <path d="M3 4h14v17H3z" fill="#d9a24c" stroke="#7a5313" />
      <path d="M7 2h6v4H7z" fill="#c9ccd3" stroke="#5b606b" />
      <path d="M9 9h12v13H9z" fill="#fff" stroke={PAGE} />
      <path d="M12 13h6M12 16h6M12 19h3" stroke="#8aa5cf" />
    </>
  ),
  copy: (
    <>
      <path d="M3 2h9l3 3v12H3z" fill="#fff" stroke={PAGE} />
      <path d="M9 7h9l3 3v12H9z" fill="#dbe8ff" stroke={PAGE} />
      <path d="M12 13h6M12 16h6M12 19h4" stroke="#4a74b8" />
    </>
  ),
  swap: (
    <>
      <path d="M2 8h13V4l7 6H2z" fill="#4aa83a" stroke="#22641a" />
      <path d="M22 16H9v4l-7-6h20z" fill="#3f7fe0" stroke="#1c478c" />
    </>
  ),
  clear: (
    <>
      <path d="M9 20 2 13 13 3l8 7-9 10z" fill="#f7b5bd" stroke="#9c3b49" />
      <path d="M9 20 2 13l5-4.5 8 7.5-3 4z" fill="#fff" stroke="#9c3b49" />
      <path d="M12 21h9" stroke="#6b6b6b" />
    </>
  ),
  book: (
    <>
      <path d="M4 3h13a3 3 0 0 1 3 3v15H7a3 3 0 0 1-3-3z" fill="#3f7fe0" stroke="#1c478c" />
      <path d="M7 18h13v3H7a1.5 1.5 0 0 1 0-3z" fill="#fff" stroke="#1c478c" />
      <path d="M8 8h8M8 11h6" stroke="#fff" strokeWidth="1.5" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="10" fill="#3f7fe0" stroke="#1c478c" />
      <path d="M9 9.5a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.1-1.5 2.4" fill="none" stroke="#fff" strokeWidth="2.2" />
      <circle cx="12" cy="17.5" r="1.4" fill="#fff" />
    </>
  ),
  ok: (
    <>
      <circle cx="12" cy="12" r="10" fill="#4aa83a" stroke="#22641a" />
      <path d="m7 12 3.5 4L17 8" fill="none" stroke="#fff" strokeWidth="2.6" />
    </>
  ),
  close: <path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="3" />,
  app: (
    <>
      <path d="M3 3h12v15H3z" fill="#fff" stroke="#0b3a8f" />
      <path d="M9 8h12v14H9z" fill="#ffe08a" stroke="#8a6a00" />
      <path d="m6 13 3-7 1.5 3.5" fill="none" stroke="#0b57d0" strokeWidth="1.6" />
      <path d="M12 19v-7h3a2 2 0 0 1 0 3.5h-3M16.5 15.5 18 19" fill="none" stroke="#8a3b00" strokeWidth="1.6" />
    </>
  ),
} satisfies Record<string, JSX.Element>;

export type IconName = keyof typeof shapes;

export const Icon = ({ name, size = 24 }: { name: IconName; size?: number }): JSX.Element => (
  <svg className="icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    {shapes[name]}
  </svg>
);
