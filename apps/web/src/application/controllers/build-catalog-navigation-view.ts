import type {
  BuildCatalogCategoryId,
  BuildCatalogGroupId,
  LocalizationKey
} from "@fluxloom/content";
import {
  normalizeBuildCatalogNavigation,
  type BuildCatalogNavigationState
} from "./build-catalog-navigation";
import type {
  BuildCatalogCategoryView,
  BuildCatalogEntryView,
  BuildCatalogGroupView,
  BuildCatalogProjection
} from "./build-catalog-projection";

export type BuildCatalogBreadcrumb =
  | {
      readonly level: "categories";
      readonly nameKey: null;
      readonly current: boolean;
    }
  | {
      readonly level: "groups";
      readonly categoryId: BuildCatalogCategoryId;
      readonly nameKey: LocalizationKey;
      readonly current: boolean;
    }
  | {
      readonly level: "entries";
      readonly categoryId: BuildCatalogCategoryId;
      readonly groupId: BuildCatalogGroupId;
      readonly nameKey: LocalizationKey;
      readonly current: true;
    };

export type BuildCatalogNavigationView =
  | {
      readonly level: "closed";
      readonly breadcrumbs: readonly [];
    }
  | {
      readonly level: "categories";
      readonly breadcrumbs: readonly BuildCatalogBreadcrumb[];
      readonly categories: readonly BuildCatalogCategoryView[];
    }
  | {
      readonly level: "groups";
      readonly breadcrumbs: readonly BuildCatalogBreadcrumb[];
      readonly category: BuildCatalogCategoryView;
      readonly groups: readonly BuildCatalogGroupView[];
    }
  | {
      readonly level: "entries";
      readonly breadcrumbs: readonly BuildCatalogBreadcrumb[];
      readonly category: BuildCatalogCategoryView;
      readonly group: BuildCatalogGroupView;
      readonly entries: readonly BuildCatalogEntryView[];
    };

export function projectBuildCatalogNavigation(
  state: BuildCatalogNavigationState,
  projection: BuildCatalogProjection
): BuildCatalogNavigationView {
  const current = normalizeBuildCatalogNavigation(
    state,
    projection
  );
  if (current.level === "closed") {
    return { level: "closed", breadcrumbs: [] };
  }
  if (current.level === "categories") {
    return {
      level: "categories",
      breadcrumbs: [categoriesBreadcrumb(true)],
      categories: projection.categories
    };
  }

  const category = projection.categories.find(
    (candidate) => candidate.id === current.categoryId
  );
  if (!category) {
    return {
      level: "categories",
      breadcrumbs: [categoriesBreadcrumb(true)],
      categories: projection.categories
    };
  }
  if (current.level === "groups") {
    return {
      level: "groups",
      breadcrumbs: [categoryBreadcrumb(category, true)],
      category,
      groups: category.groups
    };
  }

  const group = category.groups.find(
    (candidate) => candidate.id === current.groupId
  );
  if (!group) {
    return {
      level: "groups",
      breadcrumbs: [categoryBreadcrumb(category, true)],
      category,
      groups: category.groups
    };
  }
  return {
    level: "entries",
    breadcrumbs: [
      categoryBreadcrumb(category, false),
      {
        level: "entries",
        categoryId: category.id,
        groupId: group.id,
        nameKey: group.nameKey,
        current: true
      }
    ],
    category,
    group,
    entries: group.entries
  };
}

function categoriesBreadcrumb(
  current: boolean
): BuildCatalogBreadcrumb {
  return {
    level: "categories",
    nameKey: null,
    current
  };
}

function categoryBreadcrumb(
  category: BuildCatalogCategoryView,
  current: boolean
): BuildCatalogBreadcrumb {
  return {
    level: "groups",
    categoryId: category.id,
    nameKey: category.nameKey,
    current
  };
}
