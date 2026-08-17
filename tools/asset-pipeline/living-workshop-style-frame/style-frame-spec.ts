export const STYLE_FRAME_ID =
  "candidate.fluxloom.living-material-workshop-style-frame-r1";

export const STYLE_FRAME_WIDTH = 3840;
export const STYLE_FRAME_HEIGHT = 2160;
export const CONTACT_SHEET_WIDTH = 4096;
export const CONTACT_SHEET_HEIGHT = 3072;

export const PALETTE = {
  loamDark: "#565345",
  loam: "#77715c",
  loamLight: "#968d70",
  forestDark: "#314536",
  forest: "#496348",
  forestLight: "#718064",
  ironDark: "#414b50",
  iron: "#647076",
  ironLight: "#929b98",
  machineVoid: "#172326",
  machineBody: "#29393c",
  machineMid: "#425155",
  machineEdge: "#718084",
  copperDark: "#754526",
  copper: "#b76d3e",
  copperLight: "#e5a66d",
  brassDark: "#7d5a25",
  brass: "#c79a45",
  brassLight: "#f0cd77",
  flowDark: "#246f72",
  flow: "#66d4d0",
  flowLight: "#c0f4e8",
  action: "#f1c85f",
  success: "#8bc66b",
  danger: "#e66f5b",
  paper: "#ddd2ae",
  ink: "#28302d",
  shadow: "#17201d"
} as const;

export const STYLE_FRAME_LAYERS = [
  {
    id: "world-surface",
    z: 10,
    purpose: "Two seamless material patterns plus organic blended boundaries"
  },
  {
    id: "environment",
    z: 20,
    purpose: "Scale-setting roots, grasses, stones, stumps and trackside debris"
  },
  {
    id: "deposits",
    z: 30,
    purpose: "Non-color silhouettes for timber and iron deposits"
  },
  {
    id: "transport",
    z: 40,
    purpose: "Continuous straight and curved belt bodies with one shared rhythm"
  },
  {
    id: "machines",
    z: 50,
    purpose: "Extractor, processor and delivery core in one projection and light"
  },
  {
    id: "flow-and-feedback",
    z: 60,
    purpose: "Two carried items, active flow, blockage, selection and placement"
  },
  {
    id: "minimal-interface",
    z: 70,
    purpose: "Objective tag, contextual action plaque and compact physical tool rack"
  }
] as const;

export const REQUIRED_SCENE_ROLES = [
  "terrain-neutral",
  "terrain-forest",
  "terrain-iron",
  "boundary-forest-loam",
  "boundary-iron-loam",
  "deposit-timber",
  "deposit-iron",
  "environment-props",
  "machine-extractor",
  "machine-processor",
  "machine-delivery-core",
  "belt-straight",
  "belt-turn",
  "resource-timber",
  "resource-iron",
  "state-active",
  "state-blocked",
  "state-selected",
  "state-placement",
  "hud-minimal"
] as const;

export type RequiredSceneRole = (typeof REQUIRED_SCENE_ROLES)[number];

export const PRODUCTION_BOUNDARY = {
  role: "style-frame-candidate",
  runtimeApproved: false,
  productionApproved: false,
  atlasApproved: false,
  humanApproved: false,
  aaaCertified: false,
  gameplayAuthority: false,
  externalAssetInputs: [] as readonly string[],
  statement:
    "Deterministic vector style evidence only. It is not a runtime asset pack, motion proof, or release approval."
} as const;

export const ART_BIBLE = {
  thesis:
    "A tactile living-material workshop where resources are visibly woven into infrastructure; grounded natural industry, continuous flow, and local fault recovery replace exchange-terminal presentation.",
  projection:
    "Orthographic oblique top-down; square grid remains square; shallow south/east machine faces only.",
  logicalGrid: "56 x 56 world units",
  light: "Fixed upper-left key at 315 degrees; short lower-right contact shadows.",
  outline: "6-14 px world outlines at 3840x2160; internal lines remain lighter.",
  texture:
    "Low-contrast 224/448 px repeating beds with non-periodic-looking regional silhouettes; no baked gameplay symbols.",
  ui:
    "Physical objective tag and tool rack organized by verbs; no persistent resource ledger or dark card wall.",
  motionIntent:
    "Track shuttles and carried items share one route phase in future runtime; this still shows cadence only and proves no motion."
} as const;
