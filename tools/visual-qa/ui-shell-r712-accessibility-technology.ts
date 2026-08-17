import type { CDPSession, Page } from "@playwright/test";

const EXPECTED_TECHNOLOGY_AX_NAME = "材料科技路线";

export interface UiShellR712Rect {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly width: number;
  readonly height: number;
}

export interface UiShellR712TechnologySnapshot {
  readonly display: string;
  readonly visibility: string;
  readonly text: string;
  readonly bounds: UiShellR712Rect;
  readonly axRoot: string;
  readonly axSignature: readonly string[];
  readonly axListItemCount: number;
}

export interface UiShellR712HiddenTechnology {
  readonly display: "none";
  readonly width: 0;
  readonly height: 0;
  readonly exposedAxRootCount: 0;
}

export async function readUiShellR712TechnologySnapshot(
  page: Page,
  cdp: CDPSession
): Promise<UiShellR712TechnologySnapshot> {
  const dom = await page.locator(".technology-track").evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      display: style.display,
      visibility: style.visibility,
      text: element.textContent?.replace(/\s+/gu, " ").trim() ?? "",
      bounds: {
        left: bounds.left,
        top: bounds.top,
        right: bounds.right,
        bottom: bounds.bottom,
        width: bounds.width,
        height: bounds.height
      }
    };
  });
  const tree = await readTechnologyAxTree(cdp);
  invariant(tree.roots.length === 1, "technology AX root is not unique");
  return {
    ...dom,
    axRoot: tree.roots[0]!.root,
    axSignature: tree.roots[0]!.signature,
    axListItemCount: tree.roots[0]!.listItemCount
  };
}

export async function readUiShellR712HiddenTechnology(
  page: Page,
  cdp: CDPSession
): Promise<UiShellR712HiddenTechnology> {
  const dom = await page.locator(".technology-track").evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    return {
      display: getComputedStyle(element).display,
      width: bounds.width,
      height: bounds.height
    };
  });
  const tree = await readTechnologyAxTree(cdp);
  invariant(
    dom.display === "none" && dom.width === 0 && dom.height === 0,
    "open catalog did not remove technology geometry"
  );
  invariant(tree.roots.length === 0, "technology remains exposed in AX tree");
  return {
    display: "none",
    width: 0,
    height: 0,
    exposedAxRootCount: 0
  };
}

export function exactUiShellR712TechnologySnapshot(
  first: UiShellR712TechnologySnapshot,
  second: UiShellR712TechnologySnapshot
): boolean {
  return JSON.stringify(first) === JSON.stringify(second);
}

export function assertUiShellR712TechnologyContract(
  snapshot: UiShellR712TechnologySnapshot
): void {
  invariant(
    snapshot.axRoot === `complementary:${EXPECTED_TECHNOLOGY_AX_NAME}` &&
      snapshot.axListItemCount === 5,
    "closed technology accessibility subtree differs"
  );
}

async function readTechnologyAxTree(cdp: CDPSession) {
  const response = await cdp.send("Accessibility.getFullAXTree") as {
    readonly nodes: readonly AxNode[];
  };
  const byId = new Map(response.nodes.map((node) => [node.nodeId, node]));
  const roots = response.nodes.filter((node) =>
    !node.ignored && value(node.role) === "complementary" &&
    value(node.name) === EXPECTED_TECHNOLOGY_AX_NAME
  ).map((root) => {
    const signature: string[] = [];
    const visit = (node: AxNode) => {
      if (!node.ignored) signature.push(`${value(node.role)}:${value(node.name)}`);
      for (const childId of node.childIds ?? []) {
        const child = byId.get(childId);
        if (child) visit(child);
      }
    };
    visit(root);
    return {
      root: `complementary:${EXPECTED_TECHNOLOGY_AX_NAME}`,
      signature,
      listItemCount: signature.filter((entry) =>
        entry.startsWith("listitem:")
      ).length
    };
  });
  return { roots };
}

interface AxNode {
  readonly nodeId: string;
  readonly ignored: boolean;
  readonly role?: { readonly value?: unknown };
  readonly name?: { readonly value?: unknown };
  readonly childIds?: readonly string[];
}

function value(property: { readonly value?: unknown } | undefined): string {
  return typeof property?.value === "string" ? property.value : "";
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
