import desktopBackgroundUrl from "../site-assets/epoch-foundry-homepage-h2-centered-v1/world-background-desktop.webp";
import narrowBackgroundUrl from "../site-assets/epoch-foundry-homepage-h2-centered-v1/world-background-narrow.webp";
import { BrandLogo } from "./BrandLogo";
import { HomepageBackgroundMusicControl } from "./HomepageBackgroundMusicControl";
import {
  HomepageFinalCallToAction,
  HomepageLongform
} from "./HomepageLongform";
import { SocialIcon, type SocialIconKind } from "./SocialIcon";
import {
  createPlayIntentHref,
  createProductShellModel,
  type PlayIntentLocation,
  type ProductShellAction,
  type ProductShellInput
} from "./product-shell-model";

export interface ProductShellProps extends ProductShellInput {
  readonly location?: PlayIntentLocation;
  readonly onAction?: (action: ProductShellAction) => void;
}

const COMMUNITY_ICONS: readonly SocialIconKind[] = [
  "discord",
  "qq",
  "wechat"
];

export function ProductShell({
  location,
  onAction,
  ...input
}: ProductShellProps) {
  const model = createProductShellModel(input);

  return (
    <main
      class="minimal-product-shell"
      data-product-shell="public-homepage"
      data-homepage-save-access="none"
      aria-labelledby="minimal-product-shell-title"
    >
      <picture
        class="minimal-product-shell__world"
        data-homepage-background="h2-centered"
        aria-hidden="true"
      >
        <source media="(max-width: 719px)" srcSet={narrowBackgroundUrl} />
        <img src={desktopBackgroundUrl} alt="" />
      </picture>
      <div class="minimal-product-shell__world-shade" aria-hidden="true" />

      <div class="minimal-product-shell__first-screen" data-homepage-first-screen>
        <article
          class="minimal-product-shell__panel"
          data-homepage-centered-panel="true"
        >
          <header class="minimal-product-shell__hero">
            <BrandLogo
              headingId="minimal-product-shell-title"
              name={model.brand.name}
              secondaryName={model.brand.secondaryName}
            />
            <p class="minimal-product-shell__tagline">{model.brand.tagline}</p>
            <p class="minimal-product-shell__intro">{model.brand.description}</p>
          </header>

          <div class="minimal-product-shell__actions" aria-label="首页主要操作">
            <a
              class="minimal-product-shell__action minimal-product-shell__action--primary"
              data-product-shell-action={model.entry.play.kind}
              href={createPlayIntentHref(model.entry.play.kind, location)}
              onClick={() => onAction?.(model.entry.play)}
            >
              {model.entry.play.label}
            </a>
            <a
              class="minimal-product-shell__action minimal-product-shell__action--secondary"
              data-homepage-action="community"
              href={model.entry.communityHref}
            >
              {model.entry.communityLabel}
            </a>
          </div>

          <section
            class="minimal-product-shell__community"
            id="game-community"
            aria-label="游戏社区"
          >
            <div class="minimal-product-shell__social-links">
              {model.communityChannels.map((channel, index) => (
                <a
                  class="minimal-product-shell__social-link"
                  data-community-channel={COMMUNITY_ICONS[index]}
                  data-state="link-pending"
                  href="#game-community"
                  aria-disabled="true"
                  onClick={(event) => event.preventDefault()}
                  key={channel}
                >
                  <SocialIcon kind={COMMUNITY_ICONS[index]!} />
                  <span>{channel}</span>
                </a>
              ))}
            </div>
          </section>

          <footer class="minimal-product-shell__release">
            <span data-homepage-version>{model.version}</span>
            <HomepageBackgroundMusicControl
              playLabel={model.music.playLabel}
              pauseLabel={model.music.pauseLabel}
            />
          </footer>
        </article>
      </div>

      <HomepageLongform locale={model.locale} />

      <section
        id="changelog"
        class="minimal-product-shell__release-screen"
        data-homepage-release-section={model.version}
        aria-labelledby="changelog-title"
      >
        <div class="minimal-product-shell__release-panel">
          <header class="minimal-product-shell__release-header">
            <p class="minimal-product-shell__release-eyebrow">
              EPOCH FOUNDRY / {model.version}
            </p>
            <h2 id="changelog-title" tabIndex={-1}>{model.release.heading}</h2>
            <p class="minimal-product-shell__release-introduction">
              {model.release.introduction}
            </p>
          </header>

          <div
            class="minimal-product-shell__update-block"
            data-homepage-changelog
          >
            <h3>{model.release.changelogHeading}</h3>
            <div class="minimal-product-shell__changelog">
              {model.release.changelog.map((entry, entryIndex) => (
                <article
                  class="minimal-product-shell__release-entry"
                  data-current={entry.version === model.version ? "true" : "false"}
                  data-homepage-release-entry={entry.version}
                  key={entry.version}
                >
                  <header class="minimal-product-shell__release-entry-header">
                    <div>
                      <span class="minimal-product-shell__release-version">
                        {entry.version}
                      </span>
                      <h4>{entry.title}</h4>
                    </div>
                    <span class="minimal-product-shell__release-status">
                      {entry.status}
                    </span>
                  </header>
                  <p class="minimal-product-shell__release-entry-introduction">
                    {entry.introduction}
                  </p>
                  <ol class="minimal-product-shell__feature-list">
                    {entry.features.map((feature, featureIndex) => (
                      <li
                        key={feature.id}
                        data-homepage-release-feature={feature.id}
                        data-homepage-release-version={entry.version}
                      >
                        <span
                          class="minimal-product-shell__feature-index"
                          aria-hidden="true"
                        >
                          {String(featureIndex + 1).padStart(2, "0")}
                        </span>
                        <strong>{feature.title}</strong>
                        <span>{feature.description}</span>
                      </li>
                    ))}
                  </ol>
                  {entryIndex < model.release.changelog.length - 1 ? (
                    <div
                      class="minimal-product-shell__release-separator"
                      aria-hidden="true"
                    />
                  ) : null}
                </article>
              ))}
            </div>
          </div>

          <footer class="minimal-product-shell__release-footer">
            <p>{model.release.status}</p>
            <a
              class="minimal-product-shell__action minimal-product-shell__action--primary minimal-product-shell__release-cta"
              data-product-shell-action={model.release.cta.kind}
              data-homepage-action="start-version"
              href={createPlayIntentHref(model.release.cta.kind, location)}
              onClick={() => onAction?.(model.release.cta)}
            >
              {model.release.cta.label}
            </a>
          </footer>
        </div>
      </section>

      <HomepageFinalCallToAction
        locale={model.locale}
        href={createPlayIntentHref(model.release.cta.kind, location)}
        action={model.release.cta}
        {...(onAction ? { onAction } : {})}
      />
    </main>
  );
}
