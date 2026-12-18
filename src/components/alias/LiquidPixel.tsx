import { aliasLiquid } from "../../data/alias";

export function LiquidStudio() {
  const editor = aliasLiquid.liveHref + "en/";
  return (
    <div id="studio" tabIndex={-1} className="mt-16" style={{scrollMarginTop:"6vh"}}>
      <p className="alias-body text-[var(--dark-ink)]/80">
        {aliasLiquid.studioBefore}
        <span className="alias-ai-mark">{aliasLiquid.studioEmphasis}</span>
        {aliasLiquid.studioAfter}
      </p>
      <a className="studioDemo" href={editor} target="_blank" rel="noopener noreferrer"
        aria-label="Try Liquid Studio in English (opens in a new tab)">
        <video src={editor+"Tutorial.mp4"} autoPlay muted loop playsInline preload="metadata" aria-hidden="true"/>
        <span>Try Liquid Studio ↗</span>
      </a>
    </div>
  );
}
