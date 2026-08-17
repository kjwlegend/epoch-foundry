import { Simulation } from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import { buildM33F5TaskFixtures } from "../m33-f5-task-builders";
import { probeT4CleanWindow } from "../m33-f5-t4-clean-probe";
import { probeT4Recovery } from "../m33-f5-t4-recovery-probe";
import { probeT6Throughput } from "../m33-f5-t6-probe";

describe("M3.3 F5 behavioral fixture authority", () => {
  it("keeps the public T4 start clean over a continued window", () => {
    const probe = probeT4CleanWindow(requiredTask("t4"));

    expect(probe.endTick - probe.startTick).toBe(400);
    expect(probe.ironDelivered).toBeGreaterThan(0);
    expect(probe).toMatchObject({
      routeLength: 5,
      rejectionCount: 0,
      disconnectedRootCount: 0,
      blockedEventCount: 0
    });
  });

  it.each([
    "round-private-seed-alpha",
    "round-private-seed-bravo",
    "round-private-seed-charlie",
    "round-private-seed-delta"
  ])(
    "proves one private T4 fault root and exact recovery cycle for %s",
    (privateSeed) => {
      const source = requiredTask("t4");
      const probe = probeT4Recovery(source, privateSeed);
      const repeated = probeT4Recovery(source, privateSeed);

      expect(repeated).toEqual(probe);
      expect(probe).toMatchObject({
        blockedQueueLength: 3,
        uniqueRootReason: "no-receiver",
        fullCycleDurationTicks: 24,
        blockedEventCount: 1,
        unblockedEventCount: 1
      });
      expect(probe.rootObservedTick).toBeGreaterThanOrEqual(
        probe.injectionTick
      );
      expect(probe.fifoFullTick).toBeGreaterThanOrEqual(
        probe.blockedTick
      );
      expect(probe.recoveryCommandTick).toBeGreaterThanOrEqual(
        probe.blockedTick
      );
      expect(probe.unblockedTick).toBeGreaterThanOrEqual(
        probe.recoveryCommandTick
      );
      expect(probe.firstDeliveryAfterRecoveryTick).toBeGreaterThan(
        probe.recoveryCommandTick
      );
      expect(
        probe.fullCycleOutputTick - probe.fullCycleStartTick
      ).toBe(24);
    }
  );

  it("proves T6 has no honest 20% downstream headroom", () => {
    const probe = probeT6Throughput(requiredTask("t6"));

    expect(probe.windowTicks).toBe(1_200);
    expect(probe.ironDelivered).toBeGreaterThan(0);
    expect(probe.actualPerMinute).toBe(probe.ironDelivered);
    expect(
      probe.actualPerMinute / probe.theoreticalPerMinute
    ).toBeGreaterThanOrEqual(0.99);
    expect(probe.beltCapacityPerMinute).toBeGreaterThan(
      probe.theoreticalPerMinute
    );
    expect(probe.theoreticalHeadroomPercent).toBeLessThan(20);
    expect(probe.blockedEventCount).toBe(0);
  });
});

function requiredTask(fragment: "t4" | "t6"): Simulation {
  const fixture = buildM33F5TaskFixtures().find(({ id }) =>
    id.includes(fragment)
  );
  if (!fixture) throw new Error(`Missing ${fragment} fixture`);
  return fixture.simulation;
}
