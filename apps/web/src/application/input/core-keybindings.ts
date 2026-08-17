/**
 * Player-facing keyboard actions are owned by this module.  World input,
 * catalog navigation and the Settings workbench all consume the same
 * normalized map; no surface is allowed to invent a second key table.
 */
export const CORE_KEY_ACTIONS = [
  "catalog.toggle",
  "build.1",
  "build.2",
  "build.3",
  "tool.inspect",
  "tool.demolish",
  "tool.pan",
  "panel.technology",
  "panel.assets",
  "panel.chronicle",
  "selection.rotate",
  "simulation.pause",
  "simulation.speed",
  "camera.reset",
  "cursor.left",
  "cursor.right",
  "cursor.up",
  "cursor.down",
  "tool.confirm"
] as const;

export type CoreKeyAction = (typeof CORE_KEY_ACTIONS)[number];

export type CoreKeyBindings = Readonly<
  Record<CoreKeyAction, string>
>;

export const DEFAULT_CORE_KEYBINDINGS: CoreKeyBindings = Object.freeze(
  {
    "catalog.toggle": "KeyB",
    "build.1": "Digit1",
    "build.2": "Digit2",
    "build.3": "Digit3",
    "tool.inspect": "KeyC",
    "tool.demolish": "KeyX",
    "tool.pan": "KeyV",
    "panel.technology": "KeyT",
    "panel.assets": "KeyA",
    "panel.chronicle": "KeyJ",
    "selection.rotate": "KeyR",
    "simulation.pause": "KeyP",
    "simulation.speed": "KeyF",
    "camera.reset": "Home",
    "cursor.left": "ArrowLeft",
    "cursor.right": "ArrowRight",
    "cursor.up": "ArrowUp",
    "cursor.down": "ArrowDown",
    "tool.confirm": "Enter"
  } satisfies CoreKeyBindings
);

/** Established aliases remain accepted while the primary binding is edited. */
const CORE_KEY_ALIASES: Readonly<
  Partial<Record<CoreKeyAction, readonly string[]>>
> = Object.freeze({
  "tool.inspect": ["Escape"],
  "tool.demolish": ["Delete"]
});

export interface CoreKeyBindingConflict {
  readonly code: string;
  readonly actions: readonly CoreKeyAction[];
}

export function coreKeyBindingConflicts(
  bindings: Partial<Record<CoreKeyAction, string>>
): readonly CoreKeyBindingConflict[] {
  const byCode = new Map<string, CoreKeyAction[]>();
  for (const action of CORE_KEY_ACTIONS) {
    const code = normalizeKeyCode(bindings[action]);
    if (!code) continue;
    const actions = byCode.get(code) ?? [];
    actions.push(action);
    byCode.set(code, actions);
  }
  return [...byCode.entries()]
    .filter(([, actions]) => actions.length > 1)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([code, actions]) => ({
      code,
      actions: Object.freeze([...actions])
    }));
}

/** Alias kept explicit for callers that read the contract wording. */
export const conflicts = coreKeyBindingConflicts;

export function normalizeCoreKeyBindings(
  candidate: unknown
): CoreKeyBindings {
  const source =
    candidate && typeof candidate === "object"
      ? (candidate as Partial<Record<CoreKeyAction, unknown>>)
      : {};
  const next = {} as Record<CoreKeyAction, string>;
  for (const action of CORE_KEY_ACTIONS) {
    next[action] =
      normalizeKeyCode(source[action]) ?? DEFAULT_CORE_KEYBINDINGS[action];
  }
  const bindingConflicts = coreKeyBindingConflicts(next);
  if (bindingConflicts.length > 0) {
    return DEFAULT_CORE_KEYBINDINGS;
  }
  return Object.freeze(next);
}

export function resolveCoreKeyAction(
  code: string,
  bindings: CoreKeyBindings = DEFAULT_CORE_KEYBINDINGS
): CoreKeyAction | null {
  const normalized = normalizeKeyCode(code);
  if (!normalized) return null;
  for (const action of CORE_KEY_ACTIONS) {
    if (bindings[action] === normalized) return action;
    if (CORE_KEY_ALIASES[action]?.includes(normalized)) {
      return action;
    }
  }
  return null;
}

export function keyCodeLabel(code: string): string {
  switch (code) {
    case "ArrowLeft":
      return "←";
    case "ArrowRight":
      return "→";
    case "ArrowUp":
      return "↑";
    case "ArrowDown":
      return "↓";
    case "Space":
      return "Space";
    case "Enter":
      return "Enter";
    case "Escape":
      return "Esc";
    case "Delete":
      return "Delete";
    case "Home":
      return "Home";
    default:
      return code.replace(/^(?:Key|Digit)/, "");
  }
}

export function coreKeybindingAriaShortcuts(
  bindings: CoreKeyBindings = DEFAULT_CORE_KEYBINDINGS
): string {
  return CORE_KEY_ACTIONS.map((action) => keyCodeLabel(bindings[action])).join(
    " "
  );
}

function normalizeKeyCode(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  if (!normalized || normalized.length > 32) return null;
  return normalized;
}
