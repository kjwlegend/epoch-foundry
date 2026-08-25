import type { EraTechnologySlice } from "../../catalog/era-content-slice";
import {
  TECHNOLOGY_PATH_CATALOG,
  TECHNOLOGY_RESEARCH_CATALOG
} from "../../technologies/technology-path-catalog";

const PATH_NODES = Object.freeze(
  TECHNOLOGY_PATH_CATALOG.nodes.filter(
    ({ eraId }) => eraId === "era.automation"
  )
);

export const AUTOMATION_ERA_TECHNOLOGIES = Object.freeze({
  pathNodes: PATH_NODES,
  researchDefinitions: Object.freeze(
    TECHNOLOGY_RESEARCH_CATALOG.definitions.filter(
      ({ eraId }) => eraId === "era.automation"
    )
  ),
  publicationBoundary: Object.freeze({
    contract: "technology-current-hold-v1",
    currentExecutableTechnologyIds: Object.freeze(
      PATH_NODES.filter(
        ({ authorityTier }) => authorityTier === "CURRENT-EXECUTABLE"
      ).map(({ technologyId }) => technologyId)
    ),
    roadmapVisibleTechnologyIds: Object.freeze(
      PATH_NODES.filter(
        ({ authorityTier }) => authorityTier === "ROADMAP-VISIBLE"
      ).map(({ technologyId }) => technologyId)
    ),
    holdTechnologyIds: Object.freeze(
      PATH_NODES.filter(
        ({ authorityTier }) => authorityTier === "HOLD"
      ).map(({ technologyId }) => technologyId)
    ),
    runtimePublishedTechnologyIds: Object.freeze(
      PATH_NODES.filter(
        ({ runtimePublicationAllowed }) => runtimePublicationAllowed
      ).map(({ technologyId }) => technologyId)
    ),
    runtimeWithheldTechnologyIds: Object.freeze(
      PATH_NODES.filter(
        ({ runtimePublicationAllowed }) => !runtimePublicationAllowed
      ).map(({ technologyId }) => technologyId)
    )
  })
} satisfies EraTechnologySlice);
