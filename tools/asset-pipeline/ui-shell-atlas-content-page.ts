import type { Page } from "@playwright/test";

export interface UiShellContentSurface {
  readonly caseId: string;
  readonly assetId: string;
  readonly width: number;
  readonly height: number;
  readonly padding: { top: number; right: number; bottom: number; left: number };
  readonly dataUrl: string;
  readonly ornaments?: readonly {
    readonly assetId: string;
    readonly dataUrl: string;
  }[];
}

export type UiShellContentMode =
  | "normal"
  | "grayscale"
  | "protanopia"
  | "deuteranopia"
  | "tritanopia"
  | "high-contrast";

export async function renderUiShellContentPage(
  page: Page,
  surfaces: readonly UiShellContentSurface[],
  mode: UiShellContentMode,
  zoom: number
) {
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>
    :root{font-family:"PingFang SC","Microsoft YaHei",system-ui;color:#f2eee3;background:#09110d}
    *{box-sizing:border-box}body{margin:0;padding:28px;zoom:${zoom}}h1{margin:0 0 20px;color:#e1b95a;font-size:22px}
    main{display:flex;flex-wrap:wrap;align-items:flex-start;gap:22px}.surface-card{break-inside:avoid}.label{margin:0 0 7px;color:#a8b5ad;font:11px ui-monospace}
    .surface{position:relative;overflow:hidden;background:#101814;filter:${modeFilter(mode)}}
    .surface>img{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.safe{position:absolute;display:flex;flex-direction:column;justify-content:center;gap:8px;outline:1px dashed rgba(113,180,212,.34);outline-offset:-1px}
    h2,p{margin:0}.eyebrow{color:#e1b95a;font:700 10px ui-monospace;letter-spacing:.12em}.title{font-size:20px}.copy{color:#f2eee3;font-size:13px;line-height:1.45}.muted{color:#a8b5ad}.status{display:flex;flex-wrap:wrap;gap:8px;font:11px ui-monospace}.status span{padding:3px 7px;border:1px solid #53675c}.focus{align-self:flex-start;min-height:34px;padding:6px 12px;border:1px solid #e1b95a;background:#17221d;color:#f2eee3;outline:3px solid #ffda78;outline-offset:2px;font-weight:700}
    [data-compact="true"] .safe{flex-direction:row;align-items:center;justify-content:flex-start;gap:7px}.compact-text{font-size:12px;font-weight:700;white-space:nowrap}
    .loom-copy{display:grid;width:100%;grid-template-columns:150px 1fr 220px 210px;align-items:center;gap:14px;font:11px ui-monospace}.loom-copy strong{font-size:15px}.loom-metrics{display:flex;justify-content:space-between;gap:10px}.loom-actions{display:flex;justify-content:flex-end;gap:6px}.loom-actions span{display:grid;width:36px;height:36px;place-items:center;border:1px solid #53675c}
    .state-matrix{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.state-matrix button{min-height:44px;border:1px solid #53675c;background:#17221d;color:#f2eee3;font-size:11px}.state-matrix .is-hover{background:#26342e}.state-matrix .is-pressed{transform:translateY(1px);box-shadow:inset 0 2px #101814}.state-matrix .is-selected{border-color:#e1b95a;box-shadow:inset 3px 0 #e1b95a}.state-matrix .is-disabled{opacity:.58}.state-matrix .is-danger{border-color:#ef705c}.icon-matrix{display:flex;align-items:center;gap:12px}.icon{display:grid;place-items:center;border:1px solid #71b4d4;color:#71b4d4;font:9px ui-monospace;transform:rotate(45deg)}.icon span{transform:rotate(-45deg)}
    .loom-ornament{z-index:1!important;width:auto!important;height:auto!important}.loom-tensioner{top:8px!important;right:auto!important;bottom:auto!important;left:8px!important;width:56px!important;height:48px!important}.loom-shuttle{top:16px!important;right:8px!important;bottom:auto!important;left:auto!important;width:64px!important;height:32px!important}
    [data-mode="high-contrast"] .surface{border:2px solid #fff;background:#050a07;filter:none}[data-mode="high-contrast"] .surface>img{display:none}[data-mode="high-contrast"] .safe{outline-color:#fff}[data-mode="high-contrast"] .copy,[data-mode="high-contrast"] .muted{color:#fff}
  </style><svg width="0" height="0" aria-hidden="true"><filter id="protanopia"><feColorMatrix values=".567 .433 0 0 0 .558 .442 0 0 0 0 .242 .758 0 0 0 0 0 1 0"/></filter><filter id="deuteranopia"><feColorMatrix values=".625 .375 0 0 0 .7 .3 0 0 0 0 .3 .7 0 0 0 0 0 1 0"/></filter><filter id="tritanopia"><feColorMatrix values=".95 .05 0 0 0 0 .433 .567 0 0 0 .475 .525 0 0 0 0 0 1 0"/></filter></svg><h1>Fluxloom UI atlas — content safety</h1><main></main>`);
  const entries = surfaces.map((surface) => ({
    ...surface,
    contentMarkup: contentMarkup(
      surface.caseId,
      surface.assetId,
      surface.height <= 90
    )
  }));
  return page.evaluate(({ entries, presentationMode }) => {
    document.documentElement.dataset.mode = presentationMode;
    const main = document.querySelector("main");
    if (!main) throw new Error("Content safety root missing");
    for (const entry of entries) {
      const card = document.createElement("article");
      card.className = "surface-card";
      card.dataset.assetId = entry.assetId;
      card.dataset.caseId = entry.caseId;
      const label = document.createElement("p");
      label.className = "label";
      label.textContent = `${entry.assetId} · ${entry.width}×${entry.height}`;
      const surface = document.createElement("section");
      surface.className = "surface";
      surface.style.width = `${entry.width}px`;
      surface.style.height = `${entry.height}px`;
      const image = new Image();
      image.src = entry.dataUrl;
      const safe = document.createElement("div");
      safe.className = "safe";
      safe.style.inset = `${entry.padding.top}px ${entry.padding.right}px ${entry.padding.bottom}px ${entry.padding.left}px`;
      const compact = entry.height <= 90;
      surface.dataset.compact = compact ? "true" : "false";
      safe.innerHTML = entry.contentMarkup;
      surface.append(image);
      for (const ornament of entry.ornaments ?? []) {
        const ornamentImage = new Image();
        ornamentImage.src = ornament.dataUrl;
        ornamentImage.className = `loom-ornament ${ornament.assetId.includes("tensioner") ? "loom-tensioner" : "loom-shuttle"}`;
        surface.append(ornamentImage);
      }
      surface.append(safe);
      card.append(label, surface);
      main.append(card);
    }
    return Promise.all(Array.from(document.images).map((image) => image.decode())).then(() =>
      Array.from(document.querySelectorAll<HTMLElement>(".surface-card")).map((card) => {
        const safe = card.querySelector<HTMLElement>(".safe");
        if (!safe) throw new Error("Safe region missing");
        const safeBounds = safe.getBoundingClientRect();
        const contentFitsSafeArea = Array.from(
          safe.querySelectorAll<HTMLElement>("[data-content]")
        ).every((element) => {
          const bounds = element.getBoundingClientRect();
          return bounds.left >= safeBounds.left - 0.5 && bounds.right <= safeBounds.right + 0.5 && bounds.top >= safeBounds.top - 0.5 && bounds.bottom <= safeBounds.bottom + 0.5;
        });
        return { assetId: card.dataset.assetId, caseId: card.dataset.caseId, contentFitsSafeArea };
      })
    );
  }, { entries, presentationMode: mode });
}

function contentMarkup(caseId: string, assetId: string, compact: boolean): string {
  if (caseId === "loom-content") {
    return `<div class="loom-copy" data-content="true"><strong>FLUXLOOM</strong><div class="loom-metrics"><span>木 128</span><span>铁 064</span><span>铜 032</span><span>金 008</span></div><span>目标 12.4 / min</span><div class="loom-actions"><span>Ⅱ</span><span>2×</span><span>⚙</span></div></div>`;
  }
  if (caseId === "floating-minimum-copy") {
    return `<span class="compact-text" data-content="true">下一步 · 连接运输带<br>输出 → 仓储 [B]</span>`;
  }
  if (compact) {
    const text = assetId.includes("toast")
      ? "! 输出受阻 · 查看原因"
      : assetId.includes("tooltip")
        ? "[R] 旋转设备"
        : "建造 [B]";
    return `<span class="compact-text" data-content="true">${text}</span>`;
  }
  if (assetId.includes("panel-floating")) {
    return `<p class="eyebrow" data-content="true">NEXT ACTION // 03</p><h2 class="title" data-content="true">连接运输带</h2><p class="copy" data-content="true">从采集器输出端拖到仓储入口<br><span class="muted">[B] 打开建造目录</span></p>`;
  }
  return `<p class="eyebrow" data-content="true">FLOW ORDER // 03</p><h2 class="title" data-content="true">建造队列 · BUILD QUEUE</h2><p class="copy" data-content="true">输入 木材 ×2 → 转换 铜线 ×1<br><span class="muted">Throughput 12.4 / min · [B] 建造</span></p><div class="status" data-content="true"><span>✓ 正常</span><span>! 阻塞</span><span>× 无效</span></div><div class="icon-matrix" data-content="true">${[16, 20, 24, 32].map((size) => `<i class="icon" style="width:${size}px;height:${size}px"><span>${size}</span></i>`).join("")}</div><div class="state-matrix" data-content="true"><button>○ 普通</button><button class="is-hover">↗ 悬停</button><button class="is-pressed">↓ 按下</button><button class="is-selected">✓ 选中</button><button class="is-disabled" aria-disabled="true">— 禁用</button><button class="is-danger">! 危险</button></div><button class="focus" data-content="true">研究科技 [R]</button>`;
}

function modeFilter(mode: UiShellContentMode): string {
  if (mode === "grayscale") return "grayscale(1)";
  if (mode === "protanopia" || mode === "deuteranopia" || mode === "tritanopia") {
    return `url(#${mode})`;
  }
  return "none";
}
