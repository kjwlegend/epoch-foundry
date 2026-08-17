import brandLogoUrl from "../site-assets/epoch-foundry-homepage-h2-centered-v1/brand-logo-node-wordmark.png";

export interface BrandLogoProps {
  readonly headingId: string;
  readonly name: "纪元工厂";
  readonly secondaryName: "EPOCH FOUNDRY";
}

/** User-selected bilingual node wordmark, consumed as one complete PNG logo. */
export function BrandLogo({
  headingId,
  name,
  secondaryName
}: BrandLogoProps) {
  return (
    <div class="minimal-product-shell__brand-lockup">
      <h1 id={headingId} class="minimal-product-shell__brand-heading">
        <img
          class="minimal-product-shell__brand-logo"
          data-homepage-brand-logo="node-wordmark-png"
          src={brandLogoUrl}
          width="1425"
          height="375"
          alt={`${name} ${secondaryName}`}
        />
      </h1>
    </div>
  );
}
