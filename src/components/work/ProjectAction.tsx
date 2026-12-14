import type { ReactNode } from 'react';

export default function ProjectAction({
  href, internal, enabledClass, disabledClass, children, disabledLabel,
}: {
  href?: string;
  internal?: boolean;
  enabledClass: string;
  disabledClass: string;
  children: ReactNode;
  disabledLabel?: ReactNode;
}) {
  if (!href) {
    return (
      <span className={disabledClass} aria-disabled="true" title="Not deployed yet">
        {disabledLabel ?? children}
      </span>
    );
  }

  return (
    <a href={href} className={enabledClass} target={internal ? undefined : '_blank'} rel={internal ? undefined : 'noopener noreferrer'}>
      {children}
    </a>
  );
}
