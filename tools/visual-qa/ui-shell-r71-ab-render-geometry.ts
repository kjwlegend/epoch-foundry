import type { Page } from "@playwright/test";

export interface UiShellR71AbPhysicalEdgeObservation {
  readonly descriptor: string;
  readonly cssEdges: {
    readonly left: number;
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
  };
  readonly physicalEdges: {
    readonly left: number;
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
  };
  readonly integerAligned: {
    readonly left: boolean;
    readonly top: boolean;
    readonly right: boolean;
    readonly bottom: boolean;
  };
}

export interface UiShellR71AbRenderStabilityObservation {
  readonly deviceScaleFactor: number;
  readonly toolDockDescendantHoverCount: 0;
  readonly transforms: {
    readonly catalogToggle: "none";
    readonly rotateButton: "none";
  };
  readonly hardCornerBorderRadii: {
    readonly brandSigil: "0px";
    readonly catalogToggle: "0px";
    readonly toolButton: "0px";
    readonly rotateButton: "0px";
  };
  readonly edges: {
    readonly toolDock: UiShellR71AbPhysicalEdgeObservation;
    readonly firstControl: UiShellR71AbPhysicalEdgeObservation;
    readonly lastControl: UiShellR71AbPhysicalEdgeObservation;
  };
}

export async function readUiShellR71AbRenderStability(
  page: Page
): Promise<UiShellR71AbRenderStabilityObservation> {
  const observed = await page.evaluate(() => {
    const dock = requiredElement<HTMLElement>(".tool-dock");
    const controls = Array.from(
      dock.querySelectorAll<HTMLElement>("button")
    ).filter(isVisible);
    const firstControl = controls[0];
    const lastControl = controls.at(-1);
    if (!firstControl || !lastControl) {
      throw new Error("visible tool dock edge controls missing");
    }
    const catalogToggle = requiredElement<HTMLElement>(
      ".catalog-toggle"
    );
    const rotateButton = requiredElement<HTMLElement>(
      ".rotate-button"
    );
    const toolButton = requiredElement<HTMLElement>(".tool-button");
    const brandSigil = requiredElement<HTMLElement>(".brand-sigil");
    const deviceScaleFactor = window.devicePixelRatio;
    return {
      deviceScaleFactor,
      toolDockDescendantHoverCount:
        document.querySelectorAll(".tool-dock :hover").length,
      transforms: {
        catalogToggle: getComputedStyle(catalogToggle).transform,
        rotateButton: getComputedStyle(rotateButton).transform
      },
      hardCornerBorderRadii: {
        brandSigil: getComputedStyle(brandSigil).borderRadius,
        catalogToggle: getComputedStyle(catalogToggle).borderRadius,
        toolButton: getComputedStyle(toolButton).borderRadius,
        rotateButton: getComputedStyle(rotateButton).borderRadius
      },
      edges: {
        toolDock: edgeObservation(dock, deviceScaleFactor),
        firstControl: edgeObservation(firstControl, deviceScaleFactor),
        lastControl: edgeObservation(lastControl, deviceScaleFactor)
      }
    };

    function requiredElement<T extends HTMLElement>(selector: string): T {
      const element = document.querySelector<T>(selector);
      if (!element) throw new Error(`${selector} missing`);
      return element;
    }

    function isVisible(element: HTMLElement): boolean {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return rect.width > 0 && rect.height > 0 &&
        style.display !== "none" && style.visibility !== "hidden";
    }

    function edgeObservation(
      element: HTMLElement,
      scale: number
    ): UiShellR71AbPhysicalEdgeObservation {
      const rect = element.getBoundingClientRect();
      const cssEdges = {
        left: rect.left,
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom
      };
      const physicalEdges = {
        left: rect.left * scale,
        top: rect.top * scale,
        right: rect.right * scale,
        bottom: rect.bottom * scale
      };
      return {
        descriptor: describeElement(element),
        cssEdges,
        physicalEdges,
        integerAligned: {
          left: Number.isInteger(physicalEdges.left),
          top: Number.isInteger(physicalEdges.top),
          right: Number.isInteger(physicalEdges.right),
          bottom: Number.isInteger(physicalEdges.bottom)
        }
      };
    }

    function describeElement(element: HTMLElement): string {
      return element.id
        ? `#${element.id}`
        : element.getAttribute("aria-label") ??
          element.dataset.buildingId ??
          element.className.split(/\s+/u).filter(Boolean).map(
            (name) => `.${name}`
          ).join("");
    }
  });
  invariant(
    observed.toolDockDescendantHoverCount === 0,
    "tool dock still has hovered descendants after pointer neutralization"
  );
  invariant(
    observed.transforms.catalogToggle === "none" &&
      observed.transforms.rotateButton === "none",
    "tool dock controls retain a computed transform"
  );
  invariant(
    Object.values(observed.hardCornerBorderRadii).every(
      (radius) => radius === "0px"
    ),
    "shared tool dock controls are not production hard corners"
  );
  return observed as UiShellR71AbRenderStabilityObservation;
}

export function assertUiShellR71AbThreeStageRender(
  observations: readonly [
    UiShellR71AbRenderStabilityObservation,
    UiShellR71AbRenderStabilityObservation,
    UiShellR71AbRenderStabilityObservation
  ]
): void {
  invariant(
    observations.every((observation) =>
      JSON.stringify(observation) === JSON.stringify(observations[0])
    ),
    "beforeWarm/afterWarm/afterFinal render stability evidence differs"
  );
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
