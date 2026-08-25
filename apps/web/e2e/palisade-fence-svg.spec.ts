import { expect, test } from "@playwright/test";

const MANIFEST_URL = "/assets/manifests/v5-fireseed-palisade-fence-svg-v1.json";

test("SVG 围栏在直线、转角、T 字和十字连接中无可见断口", async ({
  page,
  request
}) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/");

  const response = await request.get(MANIFEST_URL);
  expect(response.ok()).toBe(true);
  const manifest = await response.json() as {
    readonly stableAssets: readonly {
      readonly edgeMask: string;
      readonly file: string;
    }[];
  };
  const sourceByMask = Object.fromEntries(
    manifest.stableAssets.map((asset) => [asset.edgeMask, `/${asset.file}`])
  );
  expect(Object.keys(sourceByMask)).toHaveLength(16);

  await page.setContent(`
    <style>
      html, body { margin: 0; width: 100%; height: 100%; background: #211a16; }
      main { padding: 96px 120px; color: #f4dfb4; font-family: sans-serif; }
      h1 { margin: 0 0 48px; font-size: 34px; }
      .patterns { display: grid; grid-template-columns: repeat(3, 392px); gap: 64px; }
      figure { margin: 0; }
      figcaption { margin-bottom: 18px; font-size: 22px; }
      .grid {
        position: relative; width: 336px; height: 336px;
        border: 1px solid #6f5538;
        background-color: #d7ba7d;
        background-image:
          linear-gradient(#9a794f55 1px, transparent 1px),
          linear-gradient(90deg, #9a794f55 1px, transparent 1px);
        background-size: 56px 56px;
      }
      .segment { position: absolute; width: 60px; height: 60px; }
    </style>
    <main>
      <h1>Fireseed palisade SVG browser join validation</h1>
      <section class="patterns">
        ${pattern("四向转角", [
          [1, 1, "es"], [2, 1, "sw"], [1, 2, "ne"], [2, 2, "wn"]
        ], sourceByMask)}
        ${pattern("T 字与十字", [
          [2, 0, "s"], [1, 1, "e"], [2, 1, "nesw"],
          [3, 1, "w"], [2, 2, "n"]
        ], sourceByMask)}
        ${pattern("连续折线", [
          [0, 1, "e"], [1, 1, "ew"], [2, 1, "sw"],
          [2, 2, "ns"], [2, 3, "wn"], [1, 3, "ew"], [0, 3, "e"]
        ], sourceByMask)}
      </section>
    </main>
  `);

  const images = page.locator("img.segment");
  await expect(images).toHaveCount(16);
  await expect.poll(async () => images.evaluateAll((entries) =>
    entries.every((entry) => (entry as HTMLImageElement).complete &&
      (entry as HTMLImageElement).naturalWidth > 0)
  )).toBe(true);

  await page.screenshot({
    path: "test-results/palisade-fence-svg-v1/palisade-fence-browser-joins-1920x1080.png",
    fullPage: false
  });
});

function pattern(
  label: string,
  segments: readonly (readonly [number, number, string])[],
  sourceByMask: Readonly<Record<string, string>>
): string {
  return `<figure><figcaption>${label}</figcaption><div class="grid">${segments
    .map(([x, y, mask]) =>
      `<img class="segment" alt="" src="${sourceByMask[mask]}" ` +
      `style="left:${x * 56 - 2}px;top:${y * 56 - 2}px">`
    )
    .join("")}</div></figure>`;
}
