import { describe, expect, it } from "vitest";
import {
  isCandidateAtlasRequest
} from "../local-flow-diagnostic-browser-readiness";

describe("local-flow browser asset request classification", () => {
  it("counts candidate atlas images without mistaking helper chunks for atlases", () => {
    expect(
      isCandidateAtlasRequest(
        "http://127.0.0.1/assets/machine-candidate-atlas-CNlJRNCy.png"
      )
    ).toBe(true);
    expect(
      isCandidateAtlasRequest(
        "http://127.0.0.1/assets/machine-candidate-atlas.png?cache=1"
      )
    ).toBe(true);
    expect(
      isCandidateAtlasRequest(
        "http://127.0.0.1/assets/extractor-turntable-assets-BGp7ayCI.js"
      )
    ).toBe(false);
    expect(
      isCandidateAtlasRequest(
        "http://127.0.0.1/assets/machine-candidate-assets-D_JWTow-.js"
      )
    ).toBe(false);
  });
});
