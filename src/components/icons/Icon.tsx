import styles from './Icon.module.css';
/** Local, dependency-free icon registry. Icons are decorative when a visible label
 * is adjacent; use `label` only for standalone meaningful icon controls. */
interface Props {
  name:
    | 'github'
    | 'linkedin'
    | 'leetcode'
    | 'devto'
    | 'mail'
    | 'phone'
    | 'resume'
    | 'location'
    | 'external'
    | 'repository'
    | 'case-study'
    | 'sun'
    | 'moon'
    | 'system'
    | 'sparkles'
    | 'writing'
    | 'learning';
  size?: number;
  strokeWidth?: number;
}

export default function Icon(props: Props) {
  const { name, size = 18, strokeWidth = 1.8 } = props;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {name === 'github' && (
        <path d="M15 22v-3.9c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6.2 0-1.4-.5-2.5-1.3-3.4.1-.3.6-1.7-.1-3.4 0 0-1.1-.4-3.5 1.3a12.2 12.2 0 0 0-6.3 0C6.4 2.7 5.3 3.1 5.3 3.1c-.7 1.7-.2 3.1-.1 3.4A4.8 4.8 0 0 0 3.9 10c0 4.8 2.7 5.9 5.5 6.2-.4.4-.6.9-.6 1.8V22M9 19c-2.5.8-3-1.2-4-1.5" />
      )}
      {name === 'linkedin' && (
        <>
          <path d="M6.5 9.5V18" />
          <path d="M6.5 6.5v.01" />
          <path d="M10.5 18v-5c0-2 1.2-3.5 3.2-3.5s3.3 1.5 3.3 3.5v5" />
          <path d="M10.5 12.3V9.5" />
        </>
      )}
      {name === 'leetcode' && (
        <path
          d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0zm-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z"
          fill="currentColor"
          stroke="none"
        />
      )}
      {name === 'devto' && (
        <path
          d="M7.42 10.05c-.18-.16-.46-.23-.84-.23H6l.02 2.44.04 2.45.56-.02c.41 0 .63-.07.83-.26.24-.24.26-.36.26-2.2 0-1.91-.02-1.96-.29-2.18zM0 4.94v14.12h24V4.94H0zM8.56 15.3c-.44.58-1.06.77-2.53.77H4.71V8.53h1.4c1.67 0 2.16.18 2.6.9.27.43.29.6.32 2.57.05 2.23-.02 2.73-.47 3.3zm5.09-5.47h-2.47v1.77h1.52v1.28l-.72.04-.75.03v1.77l1.22.03 1.2.04v1.28h-1.6c-1.53 0-1.6-.01-1.87-.3l-.3-.28v-3.16c0-3.02.01-3.18.25-3.48.23-.31.25-.31 1.88-.31h1.64v1.3zm4.68 5.45c-.17.43-.64.79-1 .79-.18 0-.45-.15-.67-.39-.32-.32-.45-.63-.82-2.08l-.9-3.39-.45-1.67h.76c.4 0 .75.02.75.05 0 .06 1.16 4.54 1.26 4.83.04.15.32-.7.73-2.3l.66-2.52.74-.04c.4-.02.73 0 .73.04 0 .14-1.67 6.38-1.8 6.68z"
          fill="currentColor"
          stroke="none"
        />
      )}
      {name === 'mail' && (
        <>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 7 9 6 9-6" />
        </>
      )}
      {name === 'phone' && (
        <path d="M5 4.5 8 4l1.6 4-1.9 1.5a14 14 0 0 0 6.8 6.8l1.5-1.9 4 1.6-.5 3c-.2 1.2-1.3 2-2.5 1.8C9.5 19.5 4.5 14.5 3.2 7c-.2-1.2.6-2.3 1.8-2.5Z" />
      )}
      {name === 'resume' && (
        <>
          <path d="M7 3.5h7l3 3V20.5H7z" />
          <path d="M14 3.5v3h3" />
          <path d="M10 11h4" />
          <path d="M10 14.5h4" />
        </>
      )}
      {name === 'location' && (
        <>
          <path d="M20 10.5c0 5-8 10-8 10s-8-5-8-10a8 8 0 1 1 16 0Z" />
          <circle cx="12" cy="10.5" r="2.5" />
        </>
      )}
      {name === 'external' && (
        <>
          <path d="M14 4h6v6" />
          <path d="m20 4-9 9" />
          <path d="M18 13v6.5H4.5V6H11" />
        </>
      )}
      {name === 'repository' && (
        <>
          <path d="M4 5.5h6l1.5 2H20v11H4z" />
          <path d="M4 9.5h16" />
        </>
      )}
      {name === 'case-study' && (
        <>
          <path d="M7 3.5h7l3 3V20.5H7z" />
          <path d="M14 3.5v3h3" />
          <path d="M9.5 8.5h2.5" />
          <path d="M9.5 12h5.5" />
          <path d="M9.5 15.5h5.5" />
        </>
      )}
      {name === 'sun' && (
        <>
          <circle cx="12" cy="12" r="3.5" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </>
      )}
      {name === 'moon' && <path d="M20.5 15.3A8.5 8.5 0 0 1 8.7 3.5 8.5 8.5 0 1 0 20.5 15.3Z" />}
      {name === 'system' && (
        <>
          {/* Device-aware "system" glyph: shows monitor / tablet / phone by viewport */}
          <g className={styles['sys-desktop']}>
            <rect x="3" y="4" width="18" height="13" rx="2" />
            <path d="M8 21h8M12 17v4" />
          </g>
          <g className={styles['sys-tablet']}>
            <rect x="5" y="3.5" width="14" height="17" rx="2" />
            <path d="M9.5 6h5" />
            <path d="M12 16.6v.1" />
          </g>
          <g className={styles['sys-phone']}>
            <rect x="7" y="3.5" width="10" height="17" rx="2.5" />
            <path d="M10.5 6h3" />
            <path d="M12 16.5v.1" />
          </g>
        </>
      )}
      {name === 'sparkles' && (
        <>
          <path d="m12 3 1.2 4.8L18 9l-4.8 1.2L12 15l-1.2-4.8L6 9l4.8-1.2Z" />
          <path d="m19 15 .6 2.4L22 18l-2.4.6L19 21l-.6-2.4L16 18l2.4-.6Z" />
        </>
      )}
      {name === 'writing' && (
        <>
          <path d="m4 20 4.2-1 10-10a2.1 2.1 0 0 0-3-3l-10 10z" />
          <path d="m13.8 7.2 3 3" />
          <path d="M4 20h6" />
        </>
      )}
      {name === 'learning' && (
        <>
          <path d="M4 5.5h6.5A2.5 2.5 0 0 1 13 8v11H6a2 2 0 0 0-2 2z" />
          <path d="M20 5.5h-6.5A2.5 2.5 0 0 0 11 8v11h7a2 2 0 0 1 2 2z" />
        </>
      )}
    </svg>
  );
}
