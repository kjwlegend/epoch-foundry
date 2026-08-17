import type { ComponentChildren } from "preact";
import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState
} from "preact/hooks";

interface CatalogScrollRegionProps {
  readonly enabled: boolean;
  readonly className: string;
  readonly ariaLabel: string;
  readonly navigationKey: string;
  readonly onStatusChange?: (status: CatalogScrollStatus) => void;
  readonly children: ComponentChildren;
}

interface CatalogScrollState {
  readonly navigationKey: string;
  readonly scrollable: boolean;
  readonly atEnd: boolean;
}

export interface CatalogScrollStatus {
  readonly navigationKey: string;
  readonly scrollable: boolean;
  readonly atEnd: boolean;
}

/**
 * Projects real scroll geometry into presentation-only attributes. The
 * catalog remains the single keyboard, wheel and pointer scroll owner.
 */
export function CatalogScrollRegion({
  enabled,
  className,
  ariaLabel,
  navigationKey,
  onStatusChange,
  children
}: CatalogScrollRegionProps) {
  const scrollport = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<CatalogScrollState>({
    navigationKey,
    scrollable: false,
    atEnd: true
  });

  const measure = useCallback(() => {
    const element = scrollport.current;
    if (!element) return;
    const scrollable = element.scrollHeight > element.clientHeight + 1;
    const atEnd =
      !scrollable ||
      element.scrollTop + element.clientHeight >=
        element.scrollHeight - 1;
    setState((current) =>
      current.navigationKey === navigationKey &&
      current.scrollable === scrollable &&
      current.atEnd === atEnd
        ? current
        : { navigationKey, scrollable, atEnd }
    );
  }, [navigationKey]);

  useLayoutEffect(() => {
    const element = scrollport.current;
    if (!element) return;
    element.scrollTop = 0;
    measure();

    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(element);
    const mutationObserver = new MutationObserver(measure);
    mutationObserver.observe(element, {
      childList: true,
      subtree: true,
      characterData: true
    });
    const frame = requestAnimationFrame(measure);
    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, [measure, navigationKey]);

  const currentState =
    state.navigationKey === navigationKey
      ? state
      : { navigationKey, scrollable: false, atEnd: true };

  useLayoutEffect(() => {
    if (!enabled) return;
    onStatusChange?.(currentState);
  }, [
    currentState.atEnd,
    currentState.navigationKey,
    currentState.scrollable,
    enabled,
    onStatusChange
  ]);

  if (!enabled) {
    return (
      <div class={className} aria-label={ariaLabel}>
        {children}
      </div>
    );
  }

  return (
    <div
      class="build-catalog-scroll-shell"
      data-scrollable={currentState.scrollable ? "true" : "false"}
      data-scroll-end={currentState.atEnd ? "true" : "false"}
    >
      <div
        ref={scrollport}
        class={className}
        aria-label={ariaLabel}
        tabIndex={0}
        data-scrollable={currentState.scrollable ? "true" : "false"}
        data-scroll-end={currentState.atEnd ? "true" : "false"}
        onScroll={measure}
      >
        {children}
      </div>
    </div>
  );
}
