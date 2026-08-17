import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";

interface SettingsWorkbenchProps {
  readonly id: string;
  readonly labelledBy: string;
  readonly contentKey: string;
  readonly moreLabel: string;
  readonly children: ComponentChildren;
}

export function SettingsWorkbench({
  id,
  labelledBy,
  contentKey,
  moreLabel,
  children
}: SettingsWorkbenchProps) {
  const scroller = useRef<HTMLElement>(null);
  const [scrollState, setScrollState] = useState({
    overflowing: false,
    atEnd: true
  });

  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    element.scrollTop = 0;
    let frame = 0;
    const update = (): void => {
      const overflowing = element.scrollHeight > element.clientHeight + 1;
      const atEnd =
        !overflowing ||
        element.scrollTop + element.clientHeight >= element.scrollHeight - 2;
      setScrollState((current) =>
        current.overflowing === overflowing && current.atEnd === atEnd
          ? current
          : { overflowing, atEnd }
      );
    };
    const schedule = (): void => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(element);
    if (element.firstElementChild) observer.observe(element.firstElementChild);
    schedule();
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [contentKey]);

  return (
    <div
      class="settings-workbench-frame"
      data-scrollable={scrollState.overflowing ? "true" : "false"}
      data-scroll-end={scrollState.atEnd ? "true" : "false"}
    >
      <section
        ref={scroller}
        id={id}
        class="settings-workbench"
        role="tabpanel"
        aria-labelledby={labelledBy}
        tabIndex={0}
        onScroll={(event) => {
          const element = event.currentTarget;
          setScrollState({
            overflowing: element.scrollHeight > element.clientHeight + 1,
            atEnd:
              element.scrollTop + element.clientHeight >=
              element.scrollHeight - 2
          });
        }}
      >
        {children}
      </section>
      {scrollState.overflowing && !scrollState.atEnd && (
        <div class="settings-scroll-cue" role="status" aria-live="polite">
          <span>↓</span>
          {moreLabel}
        </div>
      )}
    </div>
  );
}
