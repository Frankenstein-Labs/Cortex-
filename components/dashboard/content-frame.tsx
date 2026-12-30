"use client";

import { usePathname } from "next/navigation";

const FULL_BLEED_PREFIXES = ["/dashboard/cloud/agent"];

export default function ContentFrame({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const fullBleed = FULL_BLEED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (fullBleed) {
    return <main className="flex-1 overflow-hidden">{children}</main>;
  }

  return (
    <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto w-full max-w-6xl">{children}</div>
    </main>
  );
}
