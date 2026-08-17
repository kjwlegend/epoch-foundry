import type { ComponentChildren } from "preact";
import { materialSymbolDescriptor } from "./material-symbol-registry";

export function MaterialSymbol({
  assetId,
  className,
  fallback = null
}: {
  readonly assetId: string | null;
  readonly className?: string;
  readonly fallback?: ComponentChildren;
}) {
  const descriptor = assetId
    ? materialSymbolDescriptor(assetId)
    : null;
  if (!descriptor) return <>{fallback}</>;
  const maskUrl = `url("${descriptor.url.replaceAll('"', "%22")}")`;
  return (
    <span
      class={`generated-material-symbol ${className ?? ""}`}
      aria-hidden="true"
      data-material-symbol-id={descriptor.stableId}
      data-material-symbol-role={descriptor.role}
      style={{
        maskImage: maskUrl,
        WebkitMaskImage: maskUrl
      }}
    />
  );
}
