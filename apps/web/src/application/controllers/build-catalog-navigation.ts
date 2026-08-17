import type {
  BuildCatalogCategoryId,
  BuildCatalogGroupId
} from "@fluxloom/content";
import type {
  BuildCatalogCategoryView,
  BuildCatalogGroupView,
  BuildCatalogProjection
} from "./build-catalog-projection";

export type BuildCatalogNavigationState =
  | { readonly level: "closed" }
  | { readonly level: "categories" }
  | {
      readonly level: "groups";
      readonly categoryId: BuildCatalogCategoryId;
    }
  | {
      readonly level: "entries";
      readonly categoryId: BuildCatalogCategoryId;
      readonly groupId: BuildCatalogGroupId;
    };

export type BuildCatalogNavigationAction =
  | { readonly type: "open" }
  | { readonly type: "close" }
  | { readonly type: "back" }
  | { readonly type: "escape" }
  | {
      readonly type: "select-category";
      readonly categoryId: BuildCatalogCategoryId;
    }
  | {
      readonly type: "select-group";
      readonly groupId: BuildCatalogGroupId;
    };

/**
 * The first catalog surface is the player's primary gathering workflow. The
 * category rail still permits switching to logistics, production and
 * facilities, but opening B should never spend a step on an "all categories"
 * overview.
 */
export const DEFAULT_BUILD_CATALOG_CATEGORY_ID =
  "build-category.gathering" as BuildCatalogCategoryId;

export const CLOSED_BUILD_CATALOG_STATE:
  BuildCatalogNavigationState = Object.freeze({
    level: "closed"
  });

export function transitionBuildCatalogNavigation(
  state: BuildCatalogNavigationState,
  action: BuildCatalogNavigationAction,
  projection: BuildCatalogProjection
): BuildCatalogNavigationState {
  const current = normalizeBuildCatalogNavigation(
    state,
    projection
  );
  switch (action.type) {
    case "open": {
      if (current.level !== "closed") return current;
      const defaultCategory =
        categoryById(projection, DEFAULT_BUILD_CATALOG_CATEGORY_ID) ??
        projection.categories[0];
      return defaultCategory
        ? directCategoryState(defaultCategory)
        : { level: "categories" };
    }
    case "close":
      return CLOSED_BUILD_CATALOG_STATE;
    case "back":
    case "escape":
      return previousBuildCatalogLevel(current);
    case "select-category": {
      if (current.level === "closed") return current;
      const category = categoryById(
        projection,
        action.categoryId
      );
      return category ? directCategoryState(category) : current;
    }
    case "select-group": {
      if (
        current.level !== "groups" &&
        current.level !== "entries"
      ) {
        return current;
      }
      const categoryId = current.categoryId;
      const group = groupById(
        projection,
        categoryId,
        action.groupId
      );
      return group
        ? {
            level: "entries",
            categoryId,
            groupId: group.id
          }
        : current;
    }
  }
}

/**
 * The catalog's ordinary entry point is the buildable collection for the
 * selected category. Groups remain available through the category's tab rail
 * and the back arrow, but opening B must not first render an all-categories
 * or group-overview surface.
 *
 * Keep locked entries in the projection so the cards can still explain their
 * technology requirements. Prefer the first group with a selectable entry;
 * if a category is fully locked, use its first non-empty group instead.
 */
function directCategoryState(
  category: BuildCatalogCategoryView
): BuildCatalogNavigationState {
  const group =
    category.groups.find((candidate) =>
      candidate.entries.some((entry) => entry.selectable)
    ) ?? category.groups.find((candidate) => candidate.entries.length > 0);
  return group
    ? {
        level: "entries",
        categoryId: category.id,
        groupId: group.id
      }
    : { level: "groups", categoryId: category.id };
}

export function normalizeBuildCatalogNavigation(
  state: BuildCatalogNavigationState,
  projection: BuildCatalogProjection
): BuildCatalogNavigationState {
  if (
    state.level === "closed" ||
    state.level === "categories"
  ) {
    return state;
  }
  const category = categoryById(
    projection,
    state.categoryId
  );
  if (!category) return { level: "categories" };
  if (state.level === "groups") return state;
  return category.groups.some(
    (group) => group.id === state.groupId
  )
    ? state
    : { level: "groups", categoryId: category.id };
}

function previousBuildCatalogLevel(
  state: BuildCatalogNavigationState
): BuildCatalogNavigationState {
  switch (state.level) {
    case "closed":
      return state;
    case "categories":
      return CLOSED_BUILD_CATALOG_STATE;
    case "groups":
      return CLOSED_BUILD_CATALOG_STATE;
    case "entries":
      return {
        level: "groups",
        categoryId: state.categoryId
      };
  }
}

function categoryById(
  projection: BuildCatalogProjection,
  categoryId: BuildCatalogCategoryId
): BuildCatalogCategoryView | null {
  return (
    projection.categories.find(
      (category) => category.id === categoryId
    ) ?? null
  );
}

function groupById(
  projection: BuildCatalogProjection,
  categoryId: BuildCatalogCategoryId,
  groupId: BuildCatalogGroupId
): BuildCatalogGroupView | null {
  return (
    categoryById(projection, categoryId)?.groups.find(
      (group) => group.id === groupId
    ) ?? null
  );
}
