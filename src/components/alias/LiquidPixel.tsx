import { ArrowUpRight } from "lucide-react";
import { ALIAS_ASSET_BASE, aliasLiquid } from "../../data/alias";

export function LiquidStudio() {
  const editor = aliasLiquid.liveHref + "en/";
  return (
    <div id="studio" tabIndex={-1} className="mt-16 scroll-mt-[6vh]">
      <p className="alias-body text-[var(--dark-ink)]/80">
        {aliasLiquid.studioBefore}
        <span className="alias-ai-mark">{aliasLiquid.studioEmphasis}</span>
        {aliasLiquid.studioAfter}
      </p>
      <div className="alias-mono mt-6 mb-4 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-white">
        <a href={editor} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-1 hover:underline">
          Open original editor <ArrowUpRight size={16} aria-hidden="true" />
        </a>
        <a href={editor + "Ink.html"} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-1 hover:underline">
          Ink Lab <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
      <iframe
        title="Liquid Pixel Studio — interactive animation editor"
        src={`${ALIAS_ASSET_BASE}/studio/index.html`}
        loading="lazy"
        allowFullScreen
        className="block h-[min(86svh,960px)] min-h-[680px] w-full border-0 bg-[#090d13]"
      />
    </div>
  );
}
