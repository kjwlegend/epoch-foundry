import { useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";

const ROW_HEIGHT = 44;
const OVERSCAN = 6;

export function AssetVirtualResultList<T>({
  records,
  rowKey,
  selectedKey,
  scrollAnchorKey,
  density = "list",
  label,
  renderRow,
  onSelect,
  onScrollAnchorChange,
  onWindowChange
}: {
  readonly records: readonly T[];
  readonly rowKey: (record: T) => string;
  readonly selectedKey: string | null;
  readonly scrollAnchorKey: string | null;
  readonly density?: "list" | "grid";
  readonly label: string;
  readonly renderRow: (record: T) => preact.ComponentChildren;
  readonly onSelect: (record: T) => void;
  readonly onScrollAnchorChange: (key: string | null) => void;
  readonly onWindowChange?: (window: {
    readonly first: number;
    readonly last: number;
    readonly total: number;
  }) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const restored = useRef(false);
  const lastAnchorKey = useRef<string | null>(scrollAnchorKey);
  const [scrollTop, setScrollTop] = useState(0);
  const grid = density === "grid";
  const columns = grid ? 5 : 1;
  const rowHeight = grid ? 124 : ROW_HEIGHT;
  const totalRows = Math.ceil(records.length / columns);
  const startRow = Math.max(0, Math.floor(scrollTop / rowHeight) - OVERSCAN);
  const endRow = Math.min(totalRows, startRow + (grid ? 5 : 14) + OVERSCAN * 2);
  const start = startRow * columns;
  const end = Math.min(records.length, endRow * columns);
  const visible = useMemo(() => records.slice(start, end), [records, start, end]);
  useLayoutEffect(() => {
    if (restored.current || records.length === 0 || !scroller.current) return;
    const index = scrollAnchorKey === null ? 0 : records.findIndex((record) =>
      rowKey(record) === scrollAnchorKey);
    const next = Math.max(0, Math.floor(Math.max(index, 0) / columns) * rowHeight);
    scroller.current.scrollTop = next;
    setScrollTop(next);
    restored.current = true;
  }, [columns, records, rowHeight, rowKey, scrollAnchorKey]);
  useLayoutEffect(() => {
    onWindowChange?.({
      first: records.length === 0 ? 0 : start + 1,
      last: end,
      total: records.length
    });
  }, [end, onWindowChange, records.length, start]);
  return (
    <div
      ref={scroller}
      id="asset-result-list"
      class={`asset-result-scroll is-${density}`}
      role="grid"
      aria-label={label}
      aria-rowcount={records.length}
      tabindex={0}
      onScroll={(event) => {
        const nextScrollTop = event.currentTarget.scrollTop;
        setScrollTop(nextScrollTop);
        const firstIndex = Math.floor(nextScrollTop / rowHeight) * columns;
        const first = records[firstIndex];
        const nextAnchorKey = first ? rowKey(first) : null;
        if (nextAnchorKey !== lastAnchorKey.current) {
          lastAnchorKey.current = nextAnchorKey;
          onScrollAnchorChange(nextAnchorKey);
        }
      }}
      onKeyDown={(event) => {
        if (event.code !== "ArrowDown" && event.code !== "ArrowUp") return;
        event.preventDefault();
        const current = records.findIndex((record) => rowKey(record) === selectedKey);
        const next = event.code === "ArrowDown"
          ? Math.min(records.length - 1, current + 1)
          : Math.max(0, current < 0 ? 0 : current - 1);
        const record = records[next];
        if (record) onSelect(record);
      }}
    >
      <div class="asset-result-spacer" style={{ height: `${totalRows * rowHeight}px` }}>
        {visible.map((record, index) => {
          const absolute = start + index;
          const key = rowKey(record);
          return (
            <button
              type="button"
              role="row"
              aria-rowindex={absolute + 1}
              aria-selected={key === selectedKey}
              data-asset-row-key={key}
              class={`asset-result-row${key === selectedKey ? " is-selected" : ""}`}
              style={grid ? {
                transform: `translate(${absolute % columns * 100}%, ${Math.floor(absolute / columns) * rowHeight}px)`,
                width: `${100 / columns}%`,
                height: `${rowHeight}px`
              } : { transform: `translateY(${absolute * rowHeight}px)` }}
              key={key}
              onClick={() => onSelect(record)}
            >
              {renderRow(record)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
