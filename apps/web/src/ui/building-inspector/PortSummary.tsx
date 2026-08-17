import type { BuildingDefinition } from "@fluxloom/content";
import type { Direction } from "@fluxloom/sim";
import { useTranslation } from "../../localization/localization-context";
import { MaterialSymbol } from "../material-symbols/MaterialSymbol";
import { directionLabel } from "./DiagnosticSummary";

export function PortSummary({
  definition,
  direction
}: {
  readonly definition: BuildingDefinition;
  readonly direction: Direction | null;
}) {
  const t = useTranslation();
  const input = definition.ports.find(
    (port) => port.kind === "input"
  );
  const output = definition.ports.find(
    (port) => port.kind === "output"
  );
  if (!input && !output) return null;
  return (
    <div class="port-summary">
      {input && (
        <span>
          <MaterialSymbol
            assetId="asset.port.input"
            className="port-generated-symbol"
            fallback={<i class="port-glyph is-input" aria-hidden="true" />}
          />
          {t("ui.inspector.input", {
            side:
              input.side === "all"
                ? t("ui.inspector.side.all")
                : t("ui.inspector.side.back")
          })}
          {direction === null
            ? ""
            : ` (${directionLabel(opposite(direction), t)})`}
        </span>
      )}
      {output && (
        <span>
          <MaterialSymbol
            assetId="asset.port.output"
            className="port-generated-symbol"
            fallback={<i class="port-glyph is-output" aria-hidden="true" />}
          />
          {t("ui.inspector.output")}
          {direction === null
            ? ""
            : ` (${directionLabel(direction, t)})`}
        </span>
      )}
    </div>
  );
}

function opposite(direction: Direction): Direction {
  return ((direction + 2) % 4) as Direction;
}
