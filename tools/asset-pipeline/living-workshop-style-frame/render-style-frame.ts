import { renderBeltsSvg } from "./style-frame-belts";
import { wrapStyleFrameSvg } from "./style-frame-foundation";
import { renderInterfaceSvg } from "./style-frame-interface";
import { renderMachinesSvg } from "./style-frame-machines";
import { renderWorldSvg } from "./style-frame-world";

export function renderStyleFrameBody(): string {
  return `<g id="living-material-workshop-scene">
    ${renderWorldSvg()}
    ${renderBeltsSvg()}
    ${renderMachinesSvg()}
    ${renderInterfaceSvg()}
  </g>`;
}

export function renderStyleFrameSvg(): string {
  return wrapStyleFrameSvg(renderStyleFrameBody());
}
