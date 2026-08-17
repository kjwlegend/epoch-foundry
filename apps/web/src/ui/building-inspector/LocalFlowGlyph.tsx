import type { BuildingRuntimeKind } from "@fluxloom/sim";

export function LocalFlowGlyph({
  kind,
  runtimeKind = null
}: {
  readonly kind:
    | "building"
    | "hub"
    | "empty"
    | "unknown"
    | "terminal";
  readonly runtimeKind?: BuildingRuntimeKind | null;
}) {
  return (
    <svg
      class={`local-flow-glyph is-${kind}${
        runtimeKind ? ` is-${runtimeKind}` : ""
      }`}
      viewBox="0 0 44 44"
      aria-hidden="true"
    >
      {glyphShape(kind, runtimeKind)}
    </svg>
  );
}

function glyphShape(
  kind: "building" | "hub" | "empty" | "unknown" | "terminal",
  runtimeKind: BuildingRuntimeKind | null
) {
  if (kind === "hub") {
    return (
      <>
        <circle cx="22" cy="22" r="15" />
        <circle cx="22" cy="22" r="7" />
        <path d="M22 3v7m0 24v7M3 22h7m24 0h7" />
      </>
    );
  }
  if (kind === "empty") {
    return (
      <>
        <rect x="7" y="7" width="30" height="30" />
        <path d="M7 17h30M7 27h30M17 7v30M27 7v30" />
      </>
    );
  }
  if (kind === "unknown") {
    return (
      <>
        <circle cx="22" cy="22" r="15" strokeDasharray="3 4" />
        <path d="M16.5 17c.6-4 3-6 6.5-6 4 0 6.5 2.3 6.5 5.5 0 5-6.5 5-6.5 9" />
        <circle class="local-flow-glyph-fill" cx="23" cy="33" r="1.8" />
      </>
    );
  }
  if (kind === "terminal") {
    return (
      <>
        <path d="M11 9h22v26H11z" />
        <path d="M17 14v16m10-16v16" />
      </>
    );
  }
  if (runtimeKind === "extractor") {
    return (
      <>
        <path d="m22 5 14 8v18l-14 8-14-8V13l14-8Z" />
        <path d="m22 13 7 9-7 9-7-9 7-9Z" />
        <path d="M29 22h10" />
      </>
    );
  }
  if (runtimeKind === "belt") {
    return (
      <>
        <rect x="5" y="11" width="34" height="22" rx="5" />
        <circle cx="12" cy="22" r="3" />
        <circle cx="32" cy="22" r="3" />
        <path d="M16 22h11m-4-4 4 4-4 4" />
      </>
    );
  }
  return (
    <>
      <path d="M7 9h30v26H7z" />
      <circle cx="17" cy="22" r="5" />
      <path d="M22 22h13m-5-5 5 5-5 5" />
    </>
  );
}
