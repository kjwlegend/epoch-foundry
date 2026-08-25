const COMPACT_RESOURCE_UNITS = [
  { threshold: 1_000_000_000_000, divisor: 1_000_000_000_000, suffix: "T" },
  { threshold: 1_000_000_000, divisor: 1_000_000_000, suffix: "G" },
  { threshold: 1_000_000, divisor: 1_000_000, suffix: "M" },
  { threshold: 10_000, divisor: 1_000, suffix: "K" }
] as const;

const FULL_RESOURCE_NUMBER = new Intl.NumberFormat("en-US", {
  useGrouping: true,
  maximumFractionDigits: 2
});

/**
 * Formats player-facing resource quantities while keeping authoritative values
 * numeric in application state, sorting, calculations and data attributes.
 */
export function formatResourceQuantity(value: number): string {
  if (!Number.isFinite(value)) return "—";

  const normalized = Object.is(value, -0) ? 0 : value;
  const magnitude = Math.abs(normalized);
  const unit = COMPACT_RESOURCE_UNITS.find(
    (candidate) => magnitude >= candidate.threshold
  );

  return unit
    ? `${(normalized / unit.divisor).toFixed(2)}${unit.suffix}`
    : FULL_RESOURCE_NUMBER.format(normalized);
}
