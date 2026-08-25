import { describe, expect, it } from "vitest";
import { ProductShell } from "../src/product-shell/ProductShell";
import type { ProductShellAction } from "../src/product-shell/product-shell-model";

describe("public ProductShell component", () => {
  it("keeps the concise centered first screen and adds the release second screen", () => {
    const vnode = ProductShell({
      location: { search: "?ref=home", hash: "#entry" },
      onAction: () => undefined
    });
    const elements = collectElements(vnode);
    const text = collectText(vnode);

    expect(vnode.props["data-product-shell"]).toBe("public-homepage");
    expect(vnode.props["data-homepage-save-access"]).toBe("none");
    expect(
      elements.find(
        (element) => element.props["data-homepage-centered-panel"] === "true"
      )
    ).toBeDefined();
    expect(text).toContain("建造工厂。推动纪元。延续文明。");
    expect(text).toContain("从文明火种核心出发，建立一条真正运转的生产线。");
    expect(text).toContain("试玩 Demo");
    expect(text).toContain("加入游戏群");
    expect(text).toContain("Discord");
    expect(text).toContain("QQ 群");
    expect(text).toContain("微信群");
    expect(text).toContain("v0.1.2");
    expect(text).toContain("播放 BGM");
    expect(text).toContain("从一簇火种开始，建造属于你的文明");
    expect(text).toContain("版本更新日志");
    expect(text).toContain("工厂更顺滑，世界更清晰");
    expect(text).toContain("经营越久，依然流畅");
    expect(text).toContain("地图边界一目了然");
    expect(text).toContain("文明成长有了新的方向");
    expect(text).toContain("更丰富的科技方向");
    expect(text).toContain("火种时代专注建设");
    expect(text).toContain("第一簇文明之火");
    expect(text).toContain("开始 v0.1.2");
    expect(
      elements.filter((element) => "data-homepage-release-feature" in element.props)
    ).toHaveLength(12);
    expect(
      elements.filter((element) => "data-homepage-release-entry" in element.props)
    ).toHaveLength(3);
    expect(elements.some((element) => element.type === "h2")).toBe(true);
    expect(elements.some((element) => element.type === "h3")).toBe(true);
    const firstScreenPanel = elements.find(
      (element) => element.props["data-homepage-centered-panel"] === "true"
    );
    expect(collectText(firstScreenPanel)).not.toMatch(
      /当前试玩|V5\s*目标|V5\s*概念画面|加入玩家社区|群链接整理中/i
    );
    const brandLogo = elements.find(
      (element) =>
        element.props["data-homepage-brand-logo"] === "node-wordmark-png"
    );
    expect(brandLogo?.type).toBe("img");
    expect(brandLogo?.props.alt).toBe("纪元工厂 EPOCH FOUNDRY");
    expect(brandLogo?.props.width).toBe("1425");
    expect(brandLogo?.props.height).toBe("375");
  });

  it("renders three continue-latest CTAs plus a local community jump", () => {
    const actions: ProductShellAction[] = [];
    const vnode = ProductShell({
      location: { search: "?ref=campaign&lang=zh", hash: "#cta" },
      onAction: (action) => actions.push(action)
    });
    const elements = collectElements(vnode);
    const playLinks = elements.filter(
      (element) => "data-product-shell-action" in element.props
    );
    const communityLink = elements.find(
      (element) => element.props["data-homepage-action"] === "community"
    );

    expect(playLinks).toHaveLength(3);
    expect(
      playLinks.map((link) => link.props["data-product-shell-action"])
    ).toEqual(["continue", "continue", "continue"]);
    expect(playLinks.map((link) => link.props.href)).toEqual([
      "/play?ref=campaign&lang=zh&intent=continue#cta",
      "/play?ref=campaign&lang=zh&intent=continue#cta",
      "/play?ref=campaign&lang=zh&intent=continue#cta"
    ]);
    expect(communityLink?.props.href).toBe("#game-community");

    const demo = playLinks[0];
    const release = playLinks[1];
    const final = playLinks[2];
    if (!demo || !release || !final) throw new Error("Expected all play CTAs");
    (demo.props.onClick as () => void)();
    (release.props.onClick as () => void)();
    (final.props.onClick as () => void)();
    expect(actions).toEqual([
      { kind: "continue", label: "试玩 Demo" },
      { kind: "continue", label: "开始 v0.1.2" },
      { kind: "continue", label: "开始 v0.1.2" }
    ]);
  });

  it("keeps all community channels labeled, focusable, and link-pending", () => {
    const vnode = ProductShell({});
    const elements = collectElements(vnode);
    const channels = elements.filter(
      (element) => element.props["data-state"] === "link-pending"
    );

    expect(channels.map((channel) => channel.type)).toEqual(["a", "a", "a"]);
    expect(channels.map((channel) => collectText(channel))).toEqual([
      "Discord",
      "QQ 群",
      "微信群"
    ]);
    expect(channels.every((channel) => channel.props["aria-disabled"] === "true"))
      .toBe(true);
    expect(channels.every((channel) => channel.props.href === "#game-community"))
      .toBe(true);
  });

  it("keeps the Chinese h1 and bilingual lockup in English copy", () => {
    const vnode = ProductShell({ locale: "en" });
    const headings = collectElements(vnode).filter(
      (element) => element.type === "h1"
    );
    const text = collectText(vnode);

    const logo = collectElements(headings[0]).find(
      (element) => element.props["data-homepage-brand-logo"]
    );
    expect(logo?.props.alt).toBe("纪元工厂 EPOCH FOUNDRY");
    expect(text).toContain("Build the factory. Advance the eras.");
    expect(text).toContain("Play BGM");
    expect(text).toContain("Version changelog");
    expect(text).toContain("A smoother factory and a clearer world");
    expect(text).toContain("New paths for civilization");
    expect(text).toContain("Start v0.1.2");
    const firstScreenPanel = collectElements(vnode).find(
      (element) => element.props["data-homepage-centered-panel"] === "true"
    );
    expect(collectText(firstScreenPanel)).not.toMatch(
      /Current demo|V5 target|V5 concept frame/i
    );
  });
});

interface ElementLike {
  readonly type: unknown;
  readonly props: Record<string, unknown>;
}

function collectElements(node: unknown): ElementLike[] {
  if (!node || typeof node !== "object") return [];
  if (Array.isArray(node)) return node.flatMap(collectElements);

  const candidate = node as {
    readonly type?: unknown;
    readonly props?: Record<string, unknown>;
  };
  if (candidate.props === undefined) return [];

  if (typeof candidate.type === "function") {
    if (candidate.type.name === "HomepageBackgroundMusicControl") {
      return [];
    }
    return collectElements(
      (candidate.type as (props: Record<string, unknown>) => unknown)(
        candidate.props
      )
    );
  }

  return [
    { type: candidate.type, props: candidate.props },
    ...collectElements(candidate.props.children)
  ];
}

function collectText(node: unknown): string {
  if (node === null || node === undefined || typeof node === "boolean") {
    return "";
  }
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(collectText).join("");
  if (typeof node !== "object") return "";

  const candidate = node as {
    readonly type?: unknown;
    readonly props?: {
      readonly children?: unknown;
      readonly playLabel?: unknown;
    };
  };
  if (candidate.props && typeof candidate.type === "function") {
    if (candidate.type.name === "HomepageBackgroundMusicControl") {
      return String(candidate.props.playLabel ?? "");
    }
    return collectText(
      (candidate.type as (props: Record<string, unknown>) => unknown)(
        candidate.props as Record<string, unknown>
      )
    );
  }
  return candidate.props ? collectText(candidate.props.children) : "";
}
