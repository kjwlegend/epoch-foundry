const INTERACTIVE_SHORTCUT_SELECTOR = [
  "button",
  "input",
  "select",
  "textarea",
  "a",
  "summary",
  "audio[controls]",
  "video[controls]",
  "[contenteditable]:not([contenteditable='false'])",
  "[role='button']",
  "[role='link']",
  "[role='checkbox']",
  "[role='radio']",
  "[role='slider']",
  "[role='spinbutton']",
  "[role='switch']",
  "[role='textbox']"
].join(",");

export function isInteractiveShortcutTarget(
  target: EventTarget | null
): boolean {
  if (!target) return false;
  const closest = (
    target as EventTarget & {
      closest?: (selectors: string) => Element | null;
    }
  ).closest;
  return (
    typeof closest === "function" &&
    closest.call(target, INTERACTIVE_SHORTCUT_SELECTOR) !== null
  );
}
