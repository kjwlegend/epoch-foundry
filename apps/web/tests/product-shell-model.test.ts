import { describe, expect, it } from "vitest";
import rootPackage from "../../../package.json";
import contentPackage from "../../../packages/content/package.json";
import simPackage from "../../../packages/sim/package.json";
import webPackage from "../package.json";
import {
  createPlayIntentHref,
  createProductShellModel,
  PRODUCT_VERSION,
  SITE_PLAY_INTENTS
} from "../src/product-shell/product-shell-model";

describe("public product shell model", () => {
  it("preserves the concise first-screen homepage content contract", () => {
    const model = createProductShellModel();

    expect(model.brand).toEqual({
      name: "纪元工厂",
      secondaryName: "EPOCH FOUNDRY",
      tagline: "建造工厂。推动纪元。延续文明。",
      description: "从文明火种核心出发，建立一条真正运转的生产线。"
    });
    expect(model.entry).toEqual({
      play: { kind: "new", label: "试玩 Demo" },
      communityLabel: "加入游戏群",
      communityHref: "#game-community"
    });
    expect(model.communityChannels).toEqual(["Discord", "QQ 群", "微信群"]);
    expect(model.music).toEqual({
      playLabel: "播放 BGM",
      pauseLabel: "暂停 BGM"
    });
  });

  it("keeps an append-only v0.1.1 and v0.1.0 changelog with truthful status", () => {
    const model = createProductShellModel();

    expect(model.release.heading).toBe(
      "从一簇火种，铺开一条文明生产线"
    );
    expect(model.release.introduction).toBe(
      "《纪元工厂》是一款以自动化生产、科技演进与文明建设为核心的俯视角工厂模拟游戏。在一座确定性的 100×100 实验世界中，你将辨识资源、布置采集器与传送带，把材料送回大本营，并通过加工、研究与建设，让一座工坊逐步成长为文明网络。"
    );
    expect(model.release.changelogHeading).toBe("版本更新日志");
    expect(model.release.changelog.map((entry) => entry.version)).toEqual([
      "v0.1.1",
      "v0.1.0"
    ]);
    expect(model.release.changelog[0]).toMatchObject({
      version: "v0.1.1",
      title: "科技树结构升级",
      status: "目标结构已冻结 · Runtime 迁移中"
    });
    expect(model.release.changelog[0]?.features.map((feature) => feature.id)).toEqual([
      "technology-six-branches",
      "fireseed-five-branches",
      "technology-migration-boundary"
    ]);
    expect(model.release.changelog[1]).toMatchObject({
      version: "v0.1.0",
      title: "文明工厂基础",
      status: "已实现基线"
    });
    expect(model.release.changelog[1]?.features).toHaveLength(5);
    expect(model.release.status).toBe(
      "这是仍在持续开发的早期版本。v0.1.1 记录了已经冻结的科技树目标结构，但不把尚未完成的 Runtime 迁移或后续时代写成已上线能力。"
    );
    expect(model.release.cta).toEqual({ kind: "new", label: "开始 v0.1.1" });
  });

  it("has one homepage version source consistent with both package versions", () => {
    const model = createProductShellModel();

    expect([
      rootPackage.version,
      webPackage.version,
      contentPackage.version,
      simPackage.version
    ]).toEqual(["0.1.1", "0.1.1", "0.1.1", "0.1.1"]);
    expect(PRODUCT_VERSION).toBe(`v${rootPackage.version}`);
    expect(model.version).toBe(PRODUCT_VERSION);
  });

  it("contains none of the removed target or concept copy", () => {
    const chinese = JSON.stringify(createProductShellModel());
    const english = JSON.stringify(createProductShellModel({ locale: "en" }));
    const copy = `${chinese}${english}`;

    expect(copy).not.toMatch(
      /当前试玩|当前可玩|V5\s*目标|V5\s*概念画面|Current demo|Playable now|V5 target|V5 concept frame|加入玩家社区|群链接整理中|Join the player community|Community links in preparation/i
    );
  });

  it("keeps the registered SITE-002 values while exposing only new from the homepage", () => {
    const model = createProductShellModel();

    expect(SITE_PLAY_INTENTS).toEqual([
      "new",
      "continue",
      "import",
      "export",
      "recovery",
      "manage"
    ]);
    expect(model.entry.play.kind).toBe("new");
    expect(JSON.stringify(model)).not.toContain("saveProjection");
  });

  it("preserves unrelated query parameters and the hash while replacing intent", () => {
    expect(
      createPlayIntentHref("new", {
        search: "?ref=campaign&intent=old&focus=world",
        hash: "#save"
      })
    ).toBe("/play?ref=campaign&intent=new&focus=world#save");
  });

  it("keeps the Chinese h1 in English copy", () => {
    const model = createProductShellModel({ locale: "en" });

    expect(model.brand.name).toBe("纪元工厂");
    expect(model.brand.secondaryName).toBe("EPOCH FOUNDRY");
    expect(model.brand.tagline).toBe(
      "Build the factory. Advance the eras. Carry civilization forward."
    );
    expect(model.release.changelog).toHaveLength(2);
    expect(model.release.changelog[0]?.features).toHaveLength(3);
    expect(model.release.cta).toEqual({ kind: "new", label: "Start v0.1.1" });
    expect(model.music).toEqual({
      playLabel: "Play BGM",
      pauseLabel: "Pause BGM"
    });
  });
});
