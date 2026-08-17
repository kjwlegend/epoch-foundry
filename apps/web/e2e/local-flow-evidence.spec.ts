import { expect, test } from "@playwright/test";
import {
  openLocalFlowFixture
} from "./local-flow-diagnostic.fixture";

test.use({ viewport: { width: 1440, height: 900 } });

test("未知边沿在桌面接收格上明确标为待验证而非畅通", async ({
  page
}) => {
  await openLocalFlowFixture(page, "extractor-regrowing");
  const diagnostic = page.getByRole("region", {
    name: "局部输出线路诊断"
  });
  await expect(diagnostic).toBeVisible();
  await expect(diagnostic).toHaveAttribute(
    "data-first-failure-index",
    "none"
  );
  await expect(
    diagnostic.locator('[aria-current="true"]')
  ).toHaveCount(0);

  for (const slotIndex of [1, 2]) {
    const slot = diagnostic.locator(
      `[data-flow-slot-index="${slotIndex}"]`
    );
    const evidence = slot.locator(
      '[data-flow-evidence="unknown"]'
    );
    await expect(slot).toHaveAttribute(
      "data-incoming-evidence",
      "unknown"
    );
    await expect(slot).toHaveAttribute(
      "aria-describedby",
      `local-flow-unknown-evidence-${slotIndex}`
    );
    await expect(evidence).toContainText("待验证");
    await expect(evidence).toContainText("材料到达后确认");
  }

  const unknownConnections = diagnostic.locator(
    '[data-connection-status="unknown"]'
  );
  await expect(unknownConnections).toHaveCount(2);
  await expect(unknownConnections.first()).toContainText("待验证");
});

test("处理器缺料落在 A 且不猜测上游坐标", async ({
  page
}) => {
  await openLocalFlowFixture(page, "processor-waiting-input");
  const diagnostic = page.getByRole("region", {
    name: "局部输出线路诊断"
  });
  const currentMachine = diagnostic.locator(
    '[data-flow-slot-index="0"]'
  );

  await expect(diagnostic).toHaveAttribute(
    "data-first-failure-index",
    "0"
  );
  await expect(currentMachine).toHaveAttribute(
    "data-failure-reason",
    "missing-input"
  );
  await expect(currentMachine).toContainText(
    "当前机器没有输入材料"
  );
  await expect(currentMachine).toContainText(
    "从机器背面接入配方需要的材料"
  );
  await expect(currentMachine).not.toContainText("关联格位");
  await expect(
    diagnostic.locator('[aria-current="true"]')
  ).toHaveCount(1);
});
