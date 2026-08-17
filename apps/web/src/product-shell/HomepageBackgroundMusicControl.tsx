import { useEffect, useRef, useState } from "preact/hooks";
import { HomepageBackgroundMusicController } from "./homepage-background-music";

export interface HomepageBackgroundMusicControlProps {
  readonly playLabel: string;
  readonly pauseLabel: string;
}

export function HomepageBackgroundMusicControl({
  playLabel,
  pauseLabel
}: HomepageBackgroundMusicControlProps) {
  const [playing, setPlaying] = useState(false);
  const controllerRef = useRef<HomepageBackgroundMusicController | null>(null);

  useEffect(
    () => () => {
      controllerRef.current?.destroy();
      controllerRef.current = null;
    },
    []
  );

  const toggle = () => {
    controllerRef.current ??= new HomepageBackgroundMusicController({
      onPlayingChange: setPlaying
    });
    void controllerRef.current.toggle();
  };

  return (
    <button
      type="button"
      class="minimal-product-shell__music-control"
      data-homepage-bgm-control
      data-state={playing ? "playing" : "paused"}
      aria-pressed={playing}
      onClick={toggle}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        {playing ? (
          <path d="M6.5 5h4v14h-4zm7 0h4v14h-4z" />
        ) : (
          <path d="m7 4 12 8-12 8z" />
        )}
      </svg>
      <span>{playing ? pauseLabel : playLabel}</span>
    </button>
  );
}
