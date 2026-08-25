import { Fragment } from "preact";
import {
  homepageSiteAsset,
  type HomepageSiteAssetSlot
} from "./homepage-longform-assets";
import {
  createHomepageLongformModel,
  type HomepageEraCard,
  type HomepageResourceCard
} from "./homepage-longform-model";
import type {
  ProductShellAction,
  ProductShellLocale
} from "./product-shell-model";

export interface HomepageLongformProps {
  readonly locale: ProductShellLocale;
}

export interface HomepageFinalCallToActionProps extends HomepageLongformProps {
  readonly href: string;
  readonly action: ProductShellAction;
  readonly onAction?: (action: ProductShellAction) => void;
}

export function HomepageLongform({ locale }: HomepageLongformProps) {
  const model = createHomepageLongformModel(locale);

  const moveEraRail = (direction: -1 | 1) => {
    const rail = document.getElementById("homepage-era-rail");
    if (!rail) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    rail.scrollBy({
      left: direction * Math.max(260, rail.clientWidth * 0.82),
      behavior: reducedMotion ? "auto" : "smooth"
    });
  };

  return (
    <>
      <nav class="homepage-longform__navigation" aria-label={locale === "en" ? "Homepage sections" : "首页内容导航"}>
        {model.navigation.map((item) => (
          <a
            href={`#${item.id}`}
            onClick={(event) => navigateToSection(event, item.id)}
            key={item.id}
          >
            {item.label}
          </a>
        ))}
      </nav>

      <section
        id="core-loop"
        class="homepage-longform homepage-longform--paper homepage-longform--core"
        aria-labelledby="core-loop-title"
      >
        <div class="homepage-longform__frame">
          <SectionHeader
            eyebrow={model.core.eyebrow}
            heading={model.core.heading}
            headingId="core-loop-title"
            lede={model.core.lede}
          />
          <div class="homepage-core-flow" aria-label={locale === "en" ? "Explore, produce, and advance civilization" : "探索、生产与文明推进流程"}>
            {model.core.stages.map((stage, index) => (
              <Fragment key={stage.index}>
                <article class="homepage-core-flow__card">
                  <span>{stage.index}</span>
                  {index === 0 ? (
                    <SiteImage
                      slot="core.source-forest"
                      alt={locale === "en" ? "A forest resource node in the Fireseed Era" : "火种时代的森林资源点"}
                    />
                  ) : index === 1 ? (
                    <div class="homepage-core-flow__material" aria-hidden="true" />
                  ) : (
                    <SiteImage
                      slot="era.01-fireseed"
                      alt={locale === "en" ? "The Fireseed Era research core" : "火种时代研究核心"}
                    />
                  )}
                  <h3>{stage.title}</h3>
                  <p>{stage.copy}</p>
                </article>
                {index < model.core.stages.length - 1 ? (
                  <div class="homepage-core-flow__belt" aria-hidden="true">
                    <i /><i /><i />
                  </div>
                ) : null}
              </Fragment>
            ))}
          </div>
          <ol class="homepage-core-verbs">
            {model.core.verbs.map((verb) => (
              <li key={verb.index}>
                <span>{verb.index}</span>
                <strong>{verb.title}</strong>
                <small>{verb.copy}</small>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section
        id="eras"
        class="homepage-longform homepage-longform--dark homepage-longform--eras"
        aria-labelledby="eras-title"
      >
        <div class="homepage-longform__frame">
          <SectionHeader
            eyebrow={model.eras.eyebrow}
            heading={model.eras.heading}
            headingId="eras-title"
            lede={model.eras.lede}
          />
          <div class="homepage-era-toolbar">
            <div class="homepage-era-legend" aria-label={locale === "en" ? "Era availability" : "时代开放状态"}>
              <span data-state="current">{model.eras.currentLabel}</span>
              <span data-state="target">{model.eras.targetLabel}</span>
            </div>
            <div class="homepage-era-controls">
              <button
                type="button"
                aria-label={model.eras.previousLabel}
                onClick={() => moveEraRail(-1)}
              >
                ←
              </button>
              <button
                type="button"
                aria-label={model.eras.nextLabel}
                onClick={() => moveEraRail(1)}
              >
                →
              </button>
            </div>
          </div>
          <div
            id="homepage-era-rail"
            class="homepage-era-rail"
            role="region"
            aria-label={model.eras.listLabel}
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
              event.preventDefault();
              moveEraRail(event.key === "ArrowLeft" ? -1 : 1);
            }}
          >
            {model.eras.cards.map((era) => <EraCard era={era} key={era.id} />)}
          </div>
          <details class="homepage-era-text-list">
            <summary>{model.eras.listLabel}</summary>
            <ol>
              {model.eras.cards.map((era) => (
                <li key={era.id}><strong>{era.name}</strong> — {era.summary}</li>
              ))}
            </ol>
          </details>
        </div>
      </section>

      <section
        id="resources"
        class="homepage-longform homepage-longform--paper homepage-longform--resources"
        aria-labelledby="resources-title"
      >
        <div class="homepage-longform__frame">
          <SectionHeader
            eyebrow={model.resources.eyebrow}
            heading={model.resources.heading}
            headingId="resources-title"
            lede={model.resources.lede}
          />
          <div class="homepage-logistics-proof">
            <div class="homepage-logistics-map" aria-label={model.resources.diagramAria}>
              <span class="homepage-logistics-map__source">{model.resources.diagram.source}</span>
              <i class="homepage-logistics-map__route homepage-logistics-map__route--a" />
              <span class="homepage-logistics-map__machine">{model.resources.diagram.extract}</span>
              <i class="homepage-logistics-map__route homepage-logistics-map__route--b" />
              <span class="homepage-logistics-map__processor">{model.resources.diagram.process}</span>
              <i class="homepage-logistics-map__route homepage-logistics-map__route--c" />
              <span class="homepage-logistics-map__delivery">{model.resources.diagram.deliver}</span>
              <em>{model.resources.diagram.alert.split("\n").map((line, index) => <Fragment key={line}>{index > 0 ? <br /> : null}{line}</Fragment>)}</em>
            </div>
            <aside class="homepage-logistics-rules">
              <p>{model.resources.rulesEyebrow}</p>
              <h3>{model.resources.rulesHeading}</h3>
              {model.resources.rules.map((rule) => (
                <div key={rule.title}><strong>{rule.title}</strong><span>{rule.copy}</span></div>
              ))}
            </aside>
          </div>
          <header class="homepage-resource-header">
            <div><span>{model.resources.atlasEyebrow}</span><h3>{model.resources.atlasHeading}</h3></div>
            <p>{model.resources.atlasNote}</p>
          </header>
          <div class="homepage-resource-grid">
            {model.resources.cards.map((resource) => (
              <ResourceCard resource={resource} key={resource.era} />
            ))}
          </div>
        </div>
      </section>

      <section
        id="world-rhythm"
        class="homepage-longform homepage-longform--night homepage-longform--rhythm"
        aria-labelledby="world-rhythm-title"
      >
        <div class="homepage-longform__frame">
          <SectionHeader
            eyebrow={model.rhythm.eyebrow}
            heading={model.rhythm.heading}
            headingId="world-rhythm-title"
            lede={model.rhythm.lede}
          />
          <div class="homepage-rhythm-comparison">
            <article class="homepage-rhythm-scene homepage-rhythm-scene--day">
              <SiteImage slot="resource.fireseed" alt={locale === "en" ? "River clay in daylight" : "白昼中的河床黏土资源"} />
              <SiteImage slot="era.01-fireseed" alt={locale === "en" ? "Fireseed research core in daylight" : "白昼中的火种时代研究核心"} />
              <footer><span>{locale === "en" ? "UNDER THE SUN" : "日光之下"}</span><strong>{model.rhythm.dayTitle}</strong><p>{model.rhythm.dayCopy}</p></footer>
            </article>
            <article class="homepage-rhythm-scene homepage-rhythm-scene--night">
              <SiteImage slot="resource.fireseed" alt={locale === "en" ? "River clay in firelit night" : "黑夜火光中的河床黏土资源"} />
              <SiteImage slot="era.01-fireseed" alt={locale === "en" ? "Fireseed research core in firelit night" : "黑夜火光中的火种时代研究核心"} />
              <div class="homepage-rhythm-scene__fog" aria-hidden="true" />
              <footer><span>{model.rhythm.fogStatus}</span><strong>{model.rhythm.nightTitle}</strong><p>{model.rhythm.nightCopy}</p></footer>
            </article>
          </div>
          <p class="homepage-rhythm-fog-note">{model.rhythm.fogCopy}</p>
          <ol class="homepage-rhythm-rules">
            {model.rhythm.rules.map((rule) => (
              <li key={rule.index}><span>{rule.index}</span><strong>{rule.title}</strong><p>{rule.copy}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <section
        id="progression"
        class="homepage-longform homepage-longform--paper homepage-longform--progression"
        aria-labelledby="progression-title"
      >
        <div class="homepage-longform__frame">
          <SectionHeader
            eyebrow={model.progression.eyebrow}
            heading={model.progression.heading}
            headingId="progression-title"
            lede={model.progression.lede}
          />
          <div class="homepage-progression-grid">
            <article class="homepage-tech-card">
              <header><span>{model.progression.techStatus}</span><h3>{model.progression.techHeading}</h3></header>
              <div class="homepage-tech-branches">
                {model.progression.techBranches.map((branch) => (
                  <div data-state={branch.state} key={branch.title}>
                    <i aria-hidden="true" />
                    <strong>{branch.title}</strong>
                    <small>{branch.copy}</small>
                  </div>
                ))}
              </div>
            </article>
            <article class="homepage-achievement-card">
              <header><span>{model.progression.achievementEyebrow}</span><h3>{model.progression.achievementHeading}</h3></header>
              <div class="homepage-achievement-toast">
                <i aria-hidden="true">✓</i>
                <div><small>{model.progression.achievementStatus}</small><strong>{model.progression.achievementToast}</strong></div>
              </div>
              <p>{model.progression.achievementCopy}</p>
            </article>
          </div>
        </div>
      </section>
    </>
  );
}

export function HomepageFinalCallToAction({
  locale,
  href,
  action,
  onAction
}: HomepageFinalCallToActionProps) {
  const model = createHomepageLongformModel(locale).final;
  return (
    <section
      id="play"
      class="homepage-final-cta"
      aria-labelledby="play-title"
    >
      <div class="homepage-final-cta__art" aria-hidden="true">
        <SiteImage slot="resource.starseed" alt="" />
        <SiteImage slot="era.07-starseed" alt="" />
      </div>
      <div class="homepage-final-cta__copy">
        <p>{model.eyebrow}</p>
        <h2 id="play-title" tabIndex={-1}>{model.heading}</h2>
        <span>{model.copy}</span>
        <div>
          <a
            class="minimal-product-shell__action minimal-product-shell__action--primary"
            href={href}
            data-product-shell-action={action.kind}
            data-homepage-action="longform-play"
            onClick={() => onAction?.(action)}
          >
            {model.playLabel}
          </a>
          <a href="#changelog" onClick={(event) => navigateToSection(event, "changelog")}>
            {model.changelogLabel}
          </a>
        </div>
        <small>{model.note}</small>
      </div>
    </section>
  );
}

function SiteImage({ slot, alt }: { readonly slot: HomepageSiteAssetSlot; readonly alt: string }) {
  const asset = homepageSiteAsset(slot);
  return (
    <img
      src={asset.src}
      srcSet={asset.srcSet}
      alt={alt}
      width="256"
      height="256"
      loading="lazy"
      decoding="async"
    />
  );
}

function SectionHeader({ eyebrow, heading, headingId, lede }: {
  readonly eyebrow: string;
  readonly heading: string;
  readonly headingId: string;
  readonly lede: string;
}) {
  return (
    <header class="homepage-longform__header">
      <div><p>{eyebrow}</p><h2 id={headingId} tabIndex={-1}>{heading}</h2></div>
      <p>{lede}</p>
    </header>
  );
}

function EraCard({ era }: { readonly era: HomepageEraCard }) {
  return (
    <article class="homepage-era-card" data-era-status={era.status}>
      <span>{era.number}</span>
      <SiteImage slot={era.assetSlot} alt={era.alt} />
      <h3>{era.name}</h3>
      <p>{era.summary}</p>
      <small>{era.focus}</small>
    </article>
  );
}

function ResourceCard({ resource }: { readonly resource: HomepageResourceCard }) {
  return (
    <article class="homepage-resource-card">
      <span>{resource.era}</span>
      <SiteImage slot={resource.resourceSlot} alt={resource.resourceAlt} />
      {resource.materialSlot && resource.materialAlt ? (
        <SiteImage slot={resource.materialSlot} alt={resource.materialAlt} />
      ) : (
                <i class="homepage-resource-card__unavailable" aria-label={resource.material}>—</i>
      )}
      <p><strong>{resource.resource}</strong><small>{resource.material}</small></p>
    </article>
  );
}

function navigateToSection(event: MouseEvent, sectionId: string) {
  event.preventDefault();
  const section = document.getElementById(sectionId);
  const heading = document.getElementById(`${sectionId}-title`);
  if (!section || !heading) return;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  section.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  heading.focus({ preventScroll: true });
  window.history.replaceState(null, "", `#${sectionId}`);
}
