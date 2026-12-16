import { AlertCircle, PackageSearch } from "lucide-react";
import type { ReactNode } from "react";

export function CatalogFeedback({ title, children, error = false }: { title: string; children?: ReactNode; error?: boolean }) {
  return <div className={`catalog-feedback${error ? " catalog-feedback-error" : ""}`} role={error ? "alert" : "status"}>
    {error ? <AlertCircle size={28} aria-hidden="true" /> : <PackageSearch size={30} aria-hidden="true" />}
    <h2>{title}</h2>{children}
  </div>;
}
