import type { JSX } from "preact";
import { useState } from "preact/hooks";
import type { GridPosition } from "@fluxloom/sim";
import type {
  RuntimeMinimapView
} from "../../application/runtime-view";
import {
  CHRONICLE_MINIMAP_VIEWBOX,
  minimapEraAccent,
  minimapPointToWorld,
  minimapResourceCategory,
  minimapTransportSegments,
  moveMinimapViewportCenter,
  projectMinimapBounds,
  projectMinimapPoint,
  projectMinimapViewport
} from "./civilization-chronicle-minimap-model";

interface CivilizationChronicleMinimapProps {
  readonly view: RuntimeMinimapView;
  readonly locale: "zh-CN" | "en";
  readonly civilizationVisibility: "compact" | "expanded" | "hidden";
  readonly reducedMotion: boolean;
  readonly onNavigate: (position: GridPosition) => void;
}

export function CivilizationChronicleMinimap({
  view,
  locale,
  civilizationVisibility,
  reducedMotion,
  onNavigate
}: CivilizationChronicleMinimapProps) {
  const copy = locale === "en" ? EN_COPY : ZH_COPY;
  const [collapsed, setCollapsed] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [hovered, setHovered] = useState(false);
  const activeEraId = view.activeEraId ?? "era.fireseed";

  return (
    <aside
      class={`civilization-chronicle-minimap${collapsed ? " is-collapsed" : ""}`}
      aria-label={copy.title}
      data-testid="civilization-chronicle-minimap"
      data-state={collapsed ? "collapsed" : hovered ? "hover" : "normal"}
      data-civilization-visibility={civilizationVisibility}
      data-reduced-motion={String(reducedMotion)}
      data-minimap-status={view.status}
      data-active-era-id={activeEraId}
      style={{
        "--chronicle-minimap-era-accent": minimapEraAccent(activeEraId)
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <header class="civilization-chronicle-minimap__header">
        <span class="civilization-chronicle-minimap__compass" aria-hidden="true">
          ✥
        </span>
        <div>
          <strong>{copy.title}</strong>
          {!collapsed ? <small>{copy.subtitle}</small> : null}
        </div>
        <button
          type="button"
          class="civilization-chronicle-minimap__toggle"
          aria-expanded={!collapsed}
          aria-controls="civilization-chronicle-minimap-content"
          aria-label={collapsed ? copy.expand : copy.collapse}
          onClick={() => setCollapsed((current) => !current)}
          data-testid="civilization-chronicle-minimap-toggle"
        >
          <span aria-hidden="true">{collapsed ? "⌄" : "⌃"}</span>
        </button>
      </header>

      {!collapsed ? (
        <div
          id="civilization-chronicle-minimap-content"
          class="civilization-chronicle-minimap__content"
        >
          {view.status === "available" ? (
            <ChronicleMap
              view={view}
              copy={copy}
              dragging={dragging}
              onDraggingChange={setDragging}
              onNavigate={onNavigate}
            />
          ) : (
            <p class="civilization-chronicle-minimap__unavailable" role="status">
              {copy.unavailable}
            </p>
          )}
          <ChronicleLegend copy={copy} />
        </div>
      ) : null}
    </aside>
  );
}

function ChronicleMap({
  view,
  copy,
  dragging,
  onDraggingChange,
  onNavigate
}: {
  readonly view: Extract<RuntimeMinimapView, { status: "available" }>;
  readonly copy: ChronicleMinimapCopy;
  readonly dragging: boolean;
  readonly onDraggingChange: (dragging: boolean) => void;
  readonly onNavigate: (position: GridPosition) => void;
}) {
  const viewport = projectMinimapViewport(
    view.viewportBounds,
    view.worldBounds
  );
  const segments = minimapTransportSegments(view.structures);
  const navigateFromPointer = (
    event: JSX.TargetedPointerEvent<HTMLButtonElement>
  ) => {
    const rect = event.currentTarget.getBoundingClientRect();
    onNavigate(minimapPointToWorld(
      event.clientX - rect.left,
      event.clientY - rect.top,
      rect.width,
      rect.height,
      view.worldBounds
    ));
  };
  const stopDragging = (
    event: JSX.TargetedPointerEvent<HTMLButtonElement>
  ) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    onDraggingChange(false);
  };

  return (
    <button
      type="button"
      class="civilization-chronicle-minimap__map"
      aria-label={copy.navigate}
      aria-describedby="civilization-chronicle-minimap-instructions"
      data-testid="civilization-chronicle-minimap-map"
      data-dragging={String(dragging)}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        onDraggingChange(true);
        navigateFromPointer(event);
      }}
      onPointerMove={(event) => {
        if (dragging && event.buttons > 0) navigateFromPointer(event);
      }}
      onPointerUp={stopDragging}
      onPointerCancel={stopDragging}
      onKeyDown={(event) => {
        const amount = event.shiftKey ? 5 : 1;
        const delta = keyboardDelta(event.key, amount);
        if (delta) {
          event.preventDefault();
          onNavigate(moveMinimapViewportCenter(
            view.viewportBounds,
            delta,
            view.worldBounds
          ));
        } else if (event.key === "Home") {
          event.preventDefault();
          onNavigate(view.headquarters);
        } else if (event.key === "End" && view.outpost) {
          event.preventDefault();
          onNavigate(view.outpost);
        }
      }}
    >
      <span id="civilization-chronicle-minimap-instructions" class="sr-only">
        {copy.instructions}
      </span>
      <svg
        viewBox={`0 0 ${CHRONICLE_MINIMAP_VIEWBOX.width} ${CHRONICLE_MINIMAP_VIEWBOX.height}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <pattern id="chronicle-minimap-hatch" width="6" height="6" patternUnits="userSpaceOnUse">
            <path d="M-1 1 1-1M0 6 6 0M5 7 7 5" />
          </pattern>
          <clipPath id="chronicle-minimap-world-clip">
            <rect x="7" y="7" width="236" height="102" rx="2" />
          </clipPath>
          <filter
            id="chronicle-minimap-fog-feather"
            x="3"
            y="3"
            width="244"
            height="110"
            filterUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur stdDeviation="2.4" />
          </filter>
          <mask id="chronicle-minimap-fog-mask">
            <rect x="7" y="7" width="236" height="102" fill="white" />
            <g filter="url(#chronicle-minimap-fog-feather)">
              {view.revealedAreas.map((bounds, index) => {
                const revealed = projectMinimapBounds(bounds, view.worldBounds);
                return (
                  <rect
                    key={`${bounds.minX},${bounds.minY}:${index}`}
                    x={revealed.x}
                    y={revealed.y}
                    width={revealed.width}
                    height={revealed.height}
                    rx="1.5"
                    fill="black"
                  />
                );
              })}
            </g>
          </mask>
        </defs>
        <rect class="civilization-chronicle-minimap__overflow" width="250" height="116" />
        <rect class="civilization-chronicle-minimap__hatch" width="250" height="116" />
        <rect
          class="civilization-chronicle-minimap__world"
          x="7"
          y="7"
          width="236"
          height="102"
          rx="2"
        />
        <g class="civilization-chronicle-minimap__ticks" aria-hidden="true">
          {CHRONICLE_TICKS.map((tick) => (
            <path key={tick} d={tick} />
          ))}
        </g>
        <g clipPath="url(#chronicle-minimap-world-clip)">
          {view.resources.map((resource) => {
            const point = projectMinimapPoint(
              resource.position,
              view.worldBounds
            );
            return (
              <circle
                key={`${resource.resourceNodeId}:${resource.position.x},${resource.position.y}`}
                class={`civilization-chronicle-minimap__resource is-${minimapResourceCategory(resource.resourceNodeId)}`}
                cx={point.x}
                cy={point.y}
                r="1.05"
              />
            );
          })}
          <g class="civilization-chronicle-minimap__transport">
            {segments.map((segment) => {
              const start = projectMinimapPoint(segment.start, view.worldBounds);
              const end = projectMinimapPoint(segment.end, view.worldBounds);
              return (
                <line
                  key={segment.key}
                  x1={start.x}
                  y1={start.y}
                  x2={end.x}
                  y2={end.y}
                />
              );
            })}
          </g>
          <g class="civilization-chronicle-minimap__buildings">
            {view.structures
              .filter(({ kind }) => kind === "building")
              .map((structure) => {
                const point = projectMinimapPoint(
                  structure.position,
                  view.worldBounds
                );
                return (
                  <rect
                    key={`${structure.buildingId}:${structure.position.x},${structure.position.y}`}
                    x={point.x - 1.35}
                    y={point.y - 1.35}
                    width="2.7"
                    height="2.7"
                    rx="0.4"
                  />
                );
              })}
          </g>
          <ChronicleLandmark
            kind="headquarters"
            position={projectMinimapPoint(view.headquarters, view.worldBounds)}
          />
          {view.outpost ? (
            <ChronicleLandmark
              kind="outpost"
              position={projectMinimapPoint(view.outpost, view.worldBounds)}
            />
          ) : null}
          <rect
            class="civilization-chronicle-minimap__fog"
            x="7"
            y="7"
            width="236"
            height="102"
            mask="url(#chronicle-minimap-fog-mask)"
          />
          <rect
            class="civilization-chronicle-minimap__viewport"
            x={viewport.x}
            y={viewport.y}
            width={viewport.width}
            height={viewport.height}
            rx="1"
          />
        </g>
      </svg>
    </button>
  );
}

function ChronicleLandmark({
  kind,
  position
}: {
  readonly kind: "headquarters" | "outpost";
  readonly position: { readonly x: number; readonly y: number };
}) {
  return kind === "headquarters" ? (
    <path
      class="civilization-chronicle-minimap__headquarters"
      d={`M${position.x} ${position.y - 3.4}l3.4 3.4-3.4 3.4-3.4-3.4z`}
    />
  ) : (
    <circle
      class="civilization-chronicle-minimap__outpost"
      cx={position.x}
      cy={position.y}
      r="2.7"
    />
  );
}

function ChronicleLegend({ copy }: { readonly copy: ChronicleMinimapCopy }) {
  return (
    <ul class="civilization-chronicle-minimap__legend" aria-label={copy.legend}>
      <li><span class="is-headquarters" aria-hidden="true" />{copy.headquarters}</li>
      <li><span class="is-outpost" aria-hidden="true" />{copy.outpost}</li>
      <li><span class="is-resource" aria-hidden="true" />{copy.resource}</li>
      <li><span class="is-transport" aria-hidden="true" />{copy.transport}</li>
    </ul>
  );
}

function keyboardDelta(key: string, amount: number): GridPosition | null {
  if (key === "ArrowUp") return { x: 0, y: -amount };
  if (key === "ArrowRight") return { x: amount, y: 0 };
  if (key === "ArrowDown") return { x: 0, y: amount };
  if (key === "ArrowLeft") return { x: -amount, y: 0 };
  return null;
}

const CHRONICLE_TICKS = [
  "M36 7v3M65 7v2M95 7v3M124 7v2M154 7v3M184 7v2M214 7v3",
  "M36 106v3M65 107v2M95 106v3M124 107v2M154 106v3M184 107v2M214 106v3"
] as const;

interface ChronicleMinimapCopy {
  readonly title: string;
  readonly subtitle: string;
  readonly collapse: string;
  readonly expand: string;
  readonly navigate: string;
  readonly instructions: string;
  readonly unavailable: string;
  readonly legend: string;
  readonly headquarters: string;
  readonly outpost: string;
  readonly resource: string;
  readonly transport: string;
}

const ZH_COPY: ChronicleMinimapCopy = {
  title: "区域图",
  subtitle: "HQ · 前哨 · 资源网络",
  collapse: "收起区域图",
  expand: "展开区域图",
  navigate: "区域图导航",
  instructions: "点击或拖动移动视角；方向键逐格移动，按住 Shift 每次移动五格；Home 返回 HQ，End 前往前哨。",
  unavailable: "世界数据尚未就绪",
  legend: "区域图图例",
  headquarters: "HQ",
  outpost: "前哨",
  resource: "资源",
  transport: "运输"
};

const EN_COPY: ChronicleMinimapCopy = {
  title: "Region map",
  subtitle: "HQ · outpost · resource network",
  collapse: "Collapse region map",
  expand: "Expand region map",
  navigate: "Navigate the region map",
  instructions: "Click or drag to move the camera. Use arrow keys for one cell, Shift plus arrows for five, Home for HQ, and End for the outpost.",
  unavailable: "World data is not ready",
  legend: "Region map legend",
  headquarters: "HQ",
  outpost: "Outpost",
  resource: "Resource",
  transport: "Transport"
};
