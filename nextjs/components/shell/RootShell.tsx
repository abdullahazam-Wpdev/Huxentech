import type { ReactNode } from "react";

/**
 * <html>/<body> wrapper shared by every root layout. Each route group (see app/(group)/layout.tsx)
 * passes the exact lang/body attributes and head links of the original page family.
 */
export default function RootShell({
  lang,
  className,
  id,
  head,
  children,
}: {
  lang: string;
  className?: string;
  id?: string;
  head?: ReactNode;
  children: ReactNode;
}) {
  return (
    <html lang={lang}>
      <head>{head}</head>
      <body className={className} id={id}>
        {children}
      </body>
    </html>
  );
}
