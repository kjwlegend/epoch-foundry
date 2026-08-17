export type SocialIconKind = "discord" | "qq" | "wechat";

export interface SocialIconProps {
  readonly kind: SocialIconKind;
}

/** Lightweight inline geometry keeps pending community affordances dependency-free. */
export function SocialIcon({ kind }: SocialIconProps) {
  if (kind === "discord") {
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
        <path d="M10.2 8.1a19.4 19.4 0 0 1 4.1-1l.5 1.2a17.7 17.7 0 0 1 2.4 0l.5-1.2a19.3 19.3 0 0 1 4.1 1c2.6 3.7 3.3 7.4 3 11a16.8 16.8 0 0 1-5 2.5l-1.2-1.7c.8-.3 1.6-.7 2.3-1.2l-.6-.5a10.8 10.8 0 0 1-8.6 0l-.6.5c.7.5 1.5.9 2.3 1.2l-1.2 1.7a16.8 16.8 0 0 1-5-2.5c-.4-4.1.4-7.7 3-11Zm2.2 7.7c0 1.1.7 2 1.6 2s1.6-.9 1.6-2-.7-2-1.6-2-1.6.9-1.6 2Zm4 0c0 1.1.7 2 1.6 2s1.6-.9 1.6-2-.7-2-1.6-2-1.6.9-1.6 2Z" />
      </svg>
    );
  }

  if (kind === "qq") {
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
        <path d="M16 5.4c-4 0-6.8 3.4-6.8 8.2 0 1 .1 2 .4 2.8l-2.3 4c-.4.7.2 1.4 1 1.2l2.3-.7c1.2 2.2 3.1 3.7 5.4 3.7s4.2-1.5 5.4-3.7l2.3.7c.8.2 1.4-.5 1-1.2l-2.3-4c.3-.9.4-1.8.4-2.8 0-4.8-2.8-8.2-6.8-8.2Zm-2.4 7.4c-.7 0-1.2-.7-1.2-1.5s.5-1.5 1.2-1.5 1.2.7 1.2 1.5-.5 1.5-1.2 1.5Zm4.8 0c-.7 0-1.2-.7-1.2-1.5s.5-1.5 1.2-1.5 1.2.7 1.2 1.5-.5 1.5-1.2 1.5ZM12 17h8c-.7 2.2-2.1 3.4-4 3.4S12.7 19.2 12 17Z" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path d="M13.3 7C7.6 7 3 10.6 3 15c0 2.3 1.3 4.4 3.4 5.9l-.9 3 3.5-1.7c1.3.5 2.7.8 4.3.8h.5a8.3 8.3 0 0 1-.8-3.5c0-4.4 3.8-8 8.7-8h.7C20.7 8.8 17.3 7 13.3 7Zm-3.5 6.1a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6Zm7 0a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6Z" />
      <path d="M29 19.5c0-3.5-3.3-6.4-7.3-6.4s-7.3 2.9-7.3 6.4 3.3 6.4 7.3 6.4c1.1 0 2.2-.2 3.1-.6l2.7 1.3-.7-2.4a5.8 5.8 0 0 0 2.2-4.7Zm-9.8-1a1 1 0 1 1 0-2 1 1 0 0 1 0 2Zm5 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z" />
    </svg>
  );
}
