/** @jsxImportSource react */

const fileIcons = {
  docs: (
    <>
      <path d="M7 0H23L33 10V32Q33 36 29 36H7Q3 36 3 32V4Q3 0 7 0Z" fill="var(--color-blue-600)" />
      <path d="M23 7L33 10V16Z" fill="var(--color-blue-700)" />
      <path d="M23 0V7Q23 10 26 10H33Z" fill="var(--color-blue-200)" />
      <path d="M10 17H26M10 22H26M10 27H20" stroke="var(--color-white-500)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  excel: (
    <>
      <path d="M13 4H33Q36 4 36 7V29Q36 32 33 32H13Z" fill="var(--color-grey-50)" />
      <path d="M21 11H25M29 11H32M21 16H25M29 16H32M21 21H25M29 21H32M21 26H25M29 26H32" stroke="var(--color-green-700)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M0 7Q0 4.6 2.4 4.1L18 1Q21 0.4 21 3.6V32.4Q21 35.6 18 35L2.4 31.9Q0 31.4 0 29Z" fill="var(--color-green-800)" />
      <path d="M6.3 12L14.7 24M14.7 12L6.3 24" stroke="var(--color-white-500)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  word: (
    <>
      <path d="M13 4H33Q36 4 36 7V29Q36 32 33 32H13Z" fill="var(--color-grey-50)" />
      <path d="M21 11H32M21 16H32M21 21H32M21 26H29" stroke="var(--color-blue-700)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M0 7Q0 4.6 2.4 4.1L18 1Q21 0.4 21 3.6V32.4Q21 35.6 18 35L2.4 31.9Q0 31.4 0 29Z" fill="var(--color-blue-800)" />
      <path d="M4 12L7 24L10.5 15L14 24L17 12" stroke="var(--color-white-500)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  pdf: (
    <>
      <path d="M10 0H24L34 10V32Q34 36 30 36H10Q6 36 6 32V4Q6 0 10 0Z" fill="var(--color-grey-100)" />
      <path d="M24 7L34 10V16Z" fill="var(--color-grey-200)" />
      <path d="M24 0V7Q24 10 27 10H34Z" fill="var(--color-grey-300)" />
      <path d="M6 29H11V33L6 31Z" fill="var(--color-red-800)" />
      <path d="M3 14H28Q31 14 31 17V27Q31 30 28 30H3Q0 30 0 27V17Q0 14 3 14Z" fill="var(--color-red-700)" />
      <path d="M4.5 25.5V18.5H7.7C11.1 18.5 11.1 23 7.7 23H4.5M13.2 25.5V18.5H15.4C20.8 18.5 20.8 25.5 15.4 25.5ZM22.1 25.5V18.5H27M22.1 22H26" stroke="var(--color-white-500)" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  ppt: (
    <>
      <path d="M10 0H24L34 10V32Q34 36 30 36H10Q6 36 6 32V4Q6 0 10 0Z" fill="var(--color-grey-100)" />
      <path d="M24 7L34 10V16Z" fill="var(--color-grey-200)" />
      <path d="M24 0V7Q24 10 27 10H34Z" fill="var(--color-grey-300)" />
      <path d="M6 29H11V33L6 31Z" fill="var(--color-orange-800)" />
      <path d="M3 14H28Q31 14 31 17V27Q31 30 28 30H3Q0 30 0 27V17Q0 14 3 14Z" fill="var(--color-orange-700)" />
      <path d="M4.5 25.5V18.5H7.7C11.1 18.5 11.1 23 7.7 23H4.5M13 25.5V18.5H16.2C19.6 18.5 19.6 23 16.2 23H13M21 18.5H27M24 18.5V25.5" stroke="var(--color-white-500)" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
};

export type FileIconType = keyof typeof fileIcons;

export function FileIcon({ type, className }: { type: FileIconType; className: string }) {
  return (
    <span className={className} data-file-icon={type} aria-hidden="true">
      <svg viewBox="0 0 36 36" fill="none" width="100%" height="100%">
        {fileIcons[type]}
      </svg>
    </span>
  );
}
