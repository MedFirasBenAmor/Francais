import Link from "next/link";
import type { ComponentProps } from "react";

export function ButtonLink({ className = "", ...props }: ComponentProps<typeof Link>) {
  return <Link className={`button ${className}`} {...props} />;
}

export function DisabledButton({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <button className={`button ${className}`} type="button" disabled aria-disabled="true">{children}</button>;
}
