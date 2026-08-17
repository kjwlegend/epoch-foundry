export type InterfaceIconName =
  | "pause"
  | "resume"
  | "catalog"
  | "category-gathering"
  | "category-logistics"
  | "category-production"
  | "category-facilities"
  | "category-combat"
  | "build-active"
  | "inspect"
  | "demolish"
  | "pan"
  | "rotate"
  | "center-camera"
  | "settings"
  | "reset"
  | "display"
  | "audio"
  | "controls"
  | "accessibility"
  | "saves";

interface InterfaceIconProps {
  readonly name: InterfaceIconName;
}

/**
 * Small, stroke-only interface controls. These stay legible at compact sizes
 * without borrowing a platform glyph or icon font.
 */
export function InterfaceIcon({ name }: InterfaceIconProps) {
  return (
    <svg
      class="interface-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
      data-interface-icon={name}
    >
      {name === "pause" ? (
        <>
          <path d="M8 6.5v11" />
          <path d="M16 6.5v11" />
        </>
      ) : null}
      {name === "resume" ? (
        <path d="m9 6.5 8 5.5-8 5.5z" fill="currentColor" stroke="none" />
      ) : null}
      {name === "catalog" ? (
        <>
          <rect x="4.5" y="4.5" width="6" height="6" />
          <rect x="13.5" y="4.5" width="6" height="6" />
          <rect x="4.5" y="13.5" width="6" height="6" />
          <rect x="13.5" y="13.5" width="6" height="6" />
        </>
      ) : null}
      {name === "category-gathering" ? (
        <>
          <path d="M4.2 19c2.2-2.3 4.8-3.4 7.8-3.4s5.6 1.1 7.8 3.4" />
          <path d="M12 16V8.3" />
          <path
            d="M11.7 11.2C8.5 11.2 6.4 9.5 6 6.5c3.3-.2 5.4 1.4 5.7 4.7Z"
            fill="currentColor"
            stroke="none"
          />
          <path
            d="M12.3 13.3c.2-3.1 2.2-5 5.4-5.2-.1 3.1-2 5-5.4 5.2Z"
            fill="currentColor"
            stroke="none"
          />
        </>
      ) : null}
      {name === "category-logistics" ? (
        <>
          <path d="M4 7.5h12.8" />
          <path d="m14.2 4.9 2.8 2.6-2.8 2.6" />
          <path d="M5 11h14l-1.6 6H6.6L5 11Z" />
          <circle cx="8" cy="14" r="1.15" />
          <circle cx="12" cy="14" r="1.15" />
          <circle cx="16" cy="14" r="1.15" />
        </>
      ) : null}
      {name === "category-production" ? (
        <>
          <path d="M5 4.5h14v5H5z" />
          <path d="M9.5 9.5v4h5v-4" />
          <path d="m7 19 1.2-5.5h7.6L17 19H7Z" />
          <path d="M4.5 19h15" />
        </>
      ) : null}
      {name === "category-facilities" ? (
        <>
          <path d="M6 20V8.5L12 5l6 3.5V20" />
          <path d="M4.5 20h15" />
          <path d="M9 20v-5h6v5" />
          <path d="M9 10.5h1.5M13.5 10.5H15" />
          <path d="M12 5V2.8" />
        </>
      ) : null}
      {name === "category-combat" ? (
        <>
          <path d="M12 3.2 19 6v5.3c0 4.4-2.7 7.5-7 9.5-4.3-2-7-5.1-7-9.5V6l7-2.8Z" />
          <path d="M8.7 12h6.6M12 8.7v6.6" />
        </>
      ) : null}
      {name === "build-active" ? (
        <>
          <path d="M5 18.5h14" />
          <path d="M7 16V8.5h10V16" />
          <path d="M10 8.5V5.5h4v3" />
        </>
      ) : null}
      {name === "inspect" ? (
        <>
          <circle cx="10.25" cy="10.25" r="4.75" />
          <path d="m14 14 5 5" />
          <path d="M10.25 8v4.5M8 10.25h4.5" />
        </>
      ) : null}
      {name === "demolish" ? (
        <>
          <path d="M5.5 7.5h13" />
          <path d="M9 7.5V5.2h6v2.3M8 9.5l.8 9h6.4l.8-9" />
          <path d="m9 15 6-6" />
        </>
      ) : null}
      {name === "pan" ? (
        <>
          <path d="M12 3.8v16.4M3.8 12h16.4" />
          <path d="m12 3.8-2.4 2.4M12 3.8l2.4 2.4M20.2 12l-2.4-2.4M20.2 12l-2.4 2.4M12 20.2l-2.4-2.4M12 20.2l2.4-2.4M3.8 12l2.4-2.4M3.8 12l2.4 2.4" />
        </>
      ) : null}
      {name === "rotate" ? (
        <>
          <path d="M18.2 9.1A6.8 6.8 0 1 0 18.6 15" />
          <path d="M18.2 4.8v4.3h-4.3" />
        </>
      ) : null}
      {name === "center-camera" ? (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2" />
        </>
      ) : null}
      {name === "settings" ? (
        <>
          <circle cx="12" cy="12" r="2.6" />
          <path d="M12 4.2v2M12 17.8v2M4.2 12h2M17.8 12h2M6.5 6.5l1.4 1.4M16.1 16.1l1.4 1.4M17.5 6.5l-1.4 1.4M7.9 16.1l-1.4 1.4" />
        </>
      ) : null}
      {name === "reset" ? (
        <>
          <path d="M7.2 8.3A6.5 6.5 0 1 1 6 13.4" />
          <path d="M7.2 4.8v3.7H3.5" />
        </>
      ) : null}
      {name === "display" ? (
        <>
          <rect x="3.8" y="4.8" width="16.4" height="11.2" rx="1" />
          <path d="M9 20h6M12 16v4" />
        </>
      ) : null}
      {name === "audio" ? (
        <>
          <path d="M4.5 10h3.2l4.5-3.8v11.6L7.7 14H4.5v-4Z" />
          <path d="M15.2 9a4.2 4.2 0 0 1 0 6M17.6 6.8a7.3 7.3 0 0 1 0 10.4" />
        </>
      ) : null}
      {name === "controls" ? (
        <>
          <path d="M5 6h14M5 12h14M5 18h14" />
          <circle cx="9" cy="6" r="1.7" fill="currentColor" stroke="none" />
          <circle cx="15" cy="12" r="1.7" fill="currentColor" stroke="none" />
          <circle cx="11" cy="18" r="1.7" fill="currentColor" stroke="none" />
        </>
      ) : null}
      {name === "accessibility" ? (
        <>
          <circle cx="12" cy="4.8" r="1.8" />
          <path d="M5.2 8.2h13.6M12 7v5.4M8.4 20l3.6-7.6 3.6 7.6M7.2 8.2l1.5 5M16.8 8.2l-1.5 5" />
        </>
      ) : null}
      {name === "saves" ? (
        <>
          <path d="M5 4.5h12l2 2V19.5H5V4.5Z" />
          <path d="M8 4.5v5h7v-5M8.5 19.5v-6h7v6" />
        </>
      ) : null}
    </svg>
  );
}
