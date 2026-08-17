import {
  describe,
  expect,
  it
} from "vitest";
import {
  previewBeltTopologySegment
} from "../src/presentation/renderer/layers/preview-layer";

describe("continuous belt placement preview topology", () => {
  it("keeps a real machine output seam in the preview", () => {
    const position = { x: 3, y: 2 };
    const segment = previewBeltTopologySegment(
      [],
      position,
      2,
      [
        {
          targetPosition: position,
          incomingSide: 3
        }
      ]
    );

    expect(segment).toMatchObject({
      incomingSides: [3],
      outputDirection: 2,
      pathKind: "corner"
    });
  });

  it("caps the preview input when no real emitter reaches it", () => {
    const segment = previewBeltTopologySegment(
      [],
      { x: 3, y: 2 },
      2
    );

    expect(segment).toMatchObject({
      incomingSides: [],
      pathKind: "straight"
    });
  });
});
