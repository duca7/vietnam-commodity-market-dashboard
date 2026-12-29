import type { ReactNode } from 'react';

export function PageHeading({ title, children }: { title: string; children?: ReactNode }) {
  return <header className="page-head">
    <h1 data-enter>{title}</h1>
    {children}
  </header>;
}
