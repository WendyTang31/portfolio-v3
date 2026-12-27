import interUrl from "../assets/goose-inter.woff2?url";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import indexUrl from "../assets/goose.index.bin?url";
import payloadUrl from "../assets/goose.payload.bin?url";
import filmUrl from "../assets/goose.film.bin?url";
import trioUrl from "../assets/goose.trio.bin?url";
import homeUrl from "../assets/goose.home.bin?url";

import phoneUrl from "../assets/goose.phone.bin?url";
import { gunzipSync } from "fflate";
const bundles = import.meta.glob<string>("../assets/goose.*.bin", { query: "?url", import: "default", eager: true });
type Entry = [name: string, mime: string, length: number, group: string];
type Story = {
  mount: (node: HTMLElement, files: Record<string, string>, film: () => AsyncGenerator<ArrayBuffer>, render: (name: string) => Promise<string>) => () => void;
};

async function* streamFilm(signal: AbortSignal) {
  const network = (navigator as Navigator & {connection?: {saveData?: boolean; effectiveType?: string; downlink?: number}}).connection;
  const light = matchMedia("(max-width: 800px), (pointer: coarse)").matches ||
    network?.saveData || (network?.downlink ?? 10) < 3 || /2g|3g/.test(network?.effectiveType ?? "");
  const response = await fetch(light ? phoneUrl : filmUrl, { signal });
  if (!response.ok || !response.body) throw new Error("Film unavailable");
  const reader = response.body.getReader();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      yield value.slice().buffer;
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
}

async function download(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error("Download failed");
  return new Uint8Array(await response.arrayBuffer());
}

async function loadStory(signal: AbortSignal) {
  const entries: Entry[] = JSON.parse(new TextDecoder().decode(await download(indexUrl, signal)));
  const files: Record<string, string> = {};
  signal.addEventListener("abort", () => {
    Object.values(files).forEach(url => URL.revokeObjectURL(url));
  }, { once: true });
  const pending = new Map<string, Promise<string>>();
  async function unpack(group: string) {
    const url = group === "payload" ? payloadUrl : bundles["../assets/goose." + group + ".bin"];
    const zipped = (await download(url, signal)).buffer;
    const data = typeof DecompressionStream !== "undefined"
      ? new Uint8Array(await new Response(new Blob([zipped]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer())
      : gunzipSync(new Uint8Array(zipped));
    signal.throwIfAborted();
    let offset = 0;
    for (const [name, type, length, id] of entries) {
      if (group !== id) continue;
      files[name] = URL.createObjectURL(new Blob([data.slice(offset, offset + length)], { type }));
      offset += length;
    }
    return group;
  }
  await unpack("payload");
  const story: Story = await import(/* @vite-ignore */ files.page);
  signal.throwIfAborted();
  async function loadRender(name: string) {
    if (name !== "home" && name !== "trio") {
      if (!pending.has(name)) pending.set(name, unpack(name).catch(error => {
        pending.delete(name);
        throw error;
      }));
      return pending.get(name)!;
    }
    const path = name + ".png";
    if (files[path]) return files[path];
    const png = (await download(name === "home" ? homeUrl : trioUrl, signal)).buffer;
    signal.throwIfAborted();
    return files[path] ??= URL.createObjectURL(new Blob([png], { type: "image/png" }));
  }
  return { story, files, loadRender };
}

export function GooseGate() {
  const target = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "open" | "error">("loading");
  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "preload";
    link.href = interUrl;
    link.as = "font";
    link.type = "font/woff2";
    link.crossOrigin = "anonymous";
    document.head.append(link);
    const previousTitle = document.title;
    document.title = "Goose | Fangzhuo (Wendy) Tang";

    const controller = new AbortController();
    const { signal } = controller;
    loadStory(signal).then(({ story, files, loadRender }) => {
      if (!target.current || signal.aborted) return;
      const unmount = story.mount(target.current, files, () => streamFilm(signal), loadRender);
      signal.addEventListener("abort", () => queueMicrotask(unmount), { once: true });
      setStatus("open");
    }).catch(() => {
      if (signal.aborted) return;
      controller.abort();
      setStatus("error");
    });
    return () => {
      controller.abort();
      document.title = previousTitle;
      link.remove();
    };
  }, []);

  return (
    <>
      <style>{`@font-face{font-family:GooseInter;src:url("${interUrl}") format("woff2");font-weight:100 900;font-display:swap}`}</style>
      {status !== "open" && (
        <main className="grid min-h-[100svh] place-items-center bg-[#faf9f7] text-stone-700">
          {status === "loading" ? <p role="status">Loading Goose…</p> : (
            <div role="alert">
              <p>Couldn’t load Goose.</p>
              <button className="mr-6 underline" onClick={() => window.location.reload()}>Try again</button>
              <Link to="/#work">Back to Work</Link>
            </div>
          )}
        </main>
      )}
      <div ref={target} />
    </>
  );
}
