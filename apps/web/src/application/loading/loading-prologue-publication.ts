import {
  LOCALIZED_MESSAGES,
  type Locale
} from "../../localization/messages";

export const LOADING_PROLOGUE_MANIFEST_URL =
  "/assets/manifests/v5-loading-prologue-severance-comic-v1.json";
export const LOADING_PROLOGUE_FAMILY_ID =
  "v5-loading-prologue-severance-comic-v1";
export const LOADING_PROLOGUE_CARD_COUNT = 8;

export interface LoadingPrologueCard {
  readonly cardId: string;
  readonly order: number;
  readonly imageAssetId: string;
  readonly imageUrl: string;
  readonly imageSha256: string;
  readonly titleKey: string;
  readonly altTextKey: string;
  readonly narrationKey: string;
}

export interface LoadingProloguePublication {
  readonly familyId: string;
  readonly cards: readonly LoadingPrologueCard[];
}

export interface LoadingPrologueAssetProgress {
  readonly taskId: string;
  readonly completed: number;
  readonly total: number;
}

interface PublishedCardJson {
  readonly cardId?: unknown;
  readonly order?: unknown;
  readonly cleanAssetId?: unknown;
  readonly cleanPath?: unknown;
  readonly cleanSha256?: unknown;
  readonly zhAssetId?: unknown;
  readonly zhPath?: unknown;
  readonly zhSha256?: unknown;
  readonly altTextKey?: unknown;
  readonly narrationKey?: unknown;
}

interface PublishedManifestJson {
  readonly familyId?: unknown;
  readonly manifestId?: unknown;
  readonly manifestVersion?: unknown;
  readonly status?: unknown;
  readonly runtimePublication?: unknown;
  readonly ag05Consumable?: unknown;
  readonly reviewOnly?: unknown;
  readonly failClosed?: unknown;
  readonly cards?: unknown;
}

type Fetcher = typeof fetch;
type ImageLoader = (
  url: string,
  signal: AbortSignal
) => Promise<void>;

export async function loadLoadingProloguePublication({
  locale,
  signal,
  onProgress,
  fetcher = fetch,
  imageLoader = loadImage
}: {
  readonly locale: Locale;
  readonly signal: AbortSignal;
  readonly onProgress?: (progress: LoadingPrologueAssetProgress) => void;
  readonly fetcher?: Fetcher;
  readonly imageLoader?: ImageLoader;
}): Promise<LoadingProloguePublication> {
  const publication = await fetchLoadingProloguePublication({
    locale,
    signal,
    fetcher
  });
  await preloadLoadingPrologueImages({
    publication,
    signal,
    ...(onProgress ? { onProgress } : {}),
    imageLoader
  });
  return publication;
}

export async function fetchLoadingProloguePublication({
  locale,
  signal,
  fetcher = fetch
}: {
  readonly locale: Locale;
  readonly signal: AbortSignal;
  readonly fetcher?: Fetcher;
}): Promise<LoadingProloguePublication> {
  const response = await fetcher(LOADING_PROLOGUE_MANIFEST_URL, {
    cache: "force-cache",
    signal
  });
  if (!response.ok) {
    throw new Error(`prologue manifest unavailable (${response.status})`);
  }
  const manifest = validateManifest(await response.json());
  const cards = manifest.cards.map((card) => projectCard(card, locale));
  validateLocalizedCopy(cards);
  return Object.freeze({
    familyId: LOADING_PROLOGUE_FAMILY_ID,
    cards: Object.freeze(cards)
  });
}

export async function preloadLoadingPrologueImages({
  publication,
  signal,
  onProgress,
  imageLoader = loadImage
}: {
  readonly publication: LoadingProloguePublication;
  readonly signal: AbortSignal;
  readonly onProgress?: (progress: LoadingPrologueAssetProgress) => void;
  readonly imageLoader?: ImageLoader;
}): Promise<void> {
  let completed = 0;
  onProgress?.({
    taskId: "images",
    completed,
    total: publication.cards.length
  });
  const cards = publication.cards;
  await Promise.all(cards.map(async (card) => {
    try {
      await imageLoader(card.imageUrl, signal);
    } catch (error) {
      if (signal.aborted) throw error;
      throw new Error(`prologue asset unavailable: ${card.cardId}`, {
        cause: error
      });
    }
    completed += 1;
    onProgress?.({
      taskId: card.cardId,
      completed,
      total: cards.length
    });
  }));
}

function validateManifest(value: unknown): {
  readonly cards: readonly PublishedCardJson[];
} {
  const manifest = value as PublishedManifestJson;
  if (!manifest || typeof manifest !== "object" ||
    manifest.familyId !== LOADING_PROLOGUE_FAMILY_ID ||
    manifest.manifestId !== LOADING_PROLOGUE_FAMILY_ID ||
    manifest.manifestVersion !== 1 ||
    manifest.status !== "runtime-integrated-same-revision-qa-pass" ||
    manifest.runtimePublication !== true ||
    manifest.ag05Consumable !== true ||
    manifest.reviewOnly !== false ||
    manifest.failClosed !== true ||
    !Array.isArray(manifest.cards) ||
    manifest.cards.length !== LOADING_PROLOGUE_CARD_COUNT) {
    throw new Error("prologue manifest publication contract mismatch");
  }

  const cards = [...manifest.cards] as PublishedCardJson[];
  cards.sort((left, right) => Number(left.order) - Number(right.order));
  cards.forEach((card, index) => validateCard(card, index + 1));
  return Object.freeze({ cards: Object.freeze(cards) });
}

function validateCard(card: PublishedCardJson, order: number): void {
  const number = String(order).padStart(2, "0");
  const cardId = `P${number}`;
  const assetPrefix = `asset.ui.loading-prologue.severance-comic.p${number}`;
  if (card.cardId !== cardId || card.order !== order ||
    card.cleanAssetId !== `${assetPrefix}.clean` ||
    card.zhAssetId !== `${assetPrefix}.zh-cn` ||
    typeof card.cleanPath !== "string" ||
    typeof card.zhPath !== "string" ||
    !isSha256(card.cleanSha256) || !isSha256(card.zhSha256) ||
    card.altTextKey !== `ui.loadingPrologue.severance.p${number}.alt` ||
    card.narrationKey !==
      `ui.loadingPrologue.severance.p${number}.narration`) {
    throw new Error(`prologue manifest card contract mismatch: ${cardId}`);
  }
}

function projectCard(
  card: PublishedCardJson,
  _locale: Locale
): LoadingPrologueCard {
  // Runtime always uses the clean plate. Localized narration remains a DOM
  // layer so it is readable, accessible, scalable, and never duplicated by
  // baked pixels. The published zh composite stays review evidence only.
  const path = String(card.cleanPath);
  return Object.freeze({
    cardId: String(card.cardId),
    order: Number(card.order),
    imageAssetId: String(card.cleanAssetId),
    imageUrl: path.startsWith("/") ? path : `/${path}`,
    imageSha256: String(card.cleanSha256),
    titleKey: `ui.loadingPrologue.severance.p${String(card.order).padStart(2, "0")}.title`,
    altTextKey: String(card.altTextKey),
    narrationKey: String(card.narrationKey)
  });
}

function validateLocalizedCopy(
  cards: readonly LoadingPrologueCard[]
): void {
  for (const locale of ["zh-CN", "en"] as const) {
    const messages = LOCALIZED_MESSAGES[locale];
    for (const card of cards) {
      for (const key of [
        card.titleKey,
        card.narrationKey,
        card.altTextKey
      ]) {
        const value = messages[key];
        if (typeof value !== "string" || value.trim() === "" ||
          value === key) {
          throw new Error(
            `prologue copy unavailable for ${locale}: ${card.cardId}`
          );
        }
      }
    }
  }
}

function isSha256(value: unknown): boolean {
  return typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
}

function loadImage(url: string, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason ?? new DOMException("Aborted", "AbortError"));
      return;
    }
    const image = new Image();
    const cleanup = () => {
      image.onload = null;
      image.onerror = null;
      signal.removeEventListener("abort", onAbort);
    };
    const onAbort = () => {
      cleanup();
      image.src = "";
      reject(signal.reason ?? new DOMException("Aborted", "AbortError"));
    };
    image.onload = () => {
      cleanup();
      resolve();
    };
    image.onerror = () => {
      cleanup();
      reject(new Error(`failed to decode ${url}`));
    };
    signal.addEventListener("abort", onAbort, { once: true });
    image.decoding = "async";
    image.src = url;
  });
}
