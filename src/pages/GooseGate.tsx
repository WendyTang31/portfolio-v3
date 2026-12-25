import interUrl from "../assets/goose-inter.woff2?url";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Lock } from "lucide-react";
import { Link } from "react-router-dom";
import preview from "../assets/goose-preview.png";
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

async function* streamFilm(key: CryptoKey, signal: AbortSignal) {
  const network = (navigator as Navigator & {connection?: {saveData?: boolean; effectiveType?: string; downlink?: number}}).connection;
  const light = matchMedia("(max-width: 800px), (pointer: coarse)").matches ||
    network?.saveData || (network?.downlink ?? 10) < 3 || /2g|3g/.test(network?.effectiveType ?? "");
  const response = await fetch(light ? phoneUrl : filmUrl, { signal });
  if (!response.ok || !response.body) throw new Error("Film unavailable");
  const reader = response.body.getReader();
  // 128 KiB of MP4 data plus the IV and authentication tag.
  const block = new Uint8Array(131072 + 28);
  let used = 0;
  const decrypt = () => crypto.subtle.decrypt(
    { name: "AES-GCM", iv: block.slice(0, 12) }, key, block.subarray(12, used),
  );
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      for (let start = 0; start < value.length;) {
        const size = Math.min(block.length - used, value.length - start);
        block.set(value.subarray(start, start + size), used);
        start += size;
        used += size;
        if (used === block.length) {
          yield await decrypt();
          used = 0;
        }
      }
    }
    if (used) yield await decrypt();
  } finally {
    await reader.cancel().catch(() => {});
  }
}

async function download(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error("Download failed");
  return new Uint8Array(await response.arrayBuffer());
}

// The package is sealed offline. Its index starts with the 16-byte KDF salt.
// Each encrypted block carries its own 12-byte IV and GCM authentication tag.
async function openIndex(password: string, signal: AbortSignal) {
  const bytes = await download(indexUrl, signal);
  const material = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"],
  );
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", iterations: 600000, salt: bytes.slice(0, 16) },
    material, { name: "AES-GCM", length: 256 }, false, ["decrypt"],
  );
  try {
    const data = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: bytes.slice(16, 28) }, key, bytes.subarray(28),
    );
    const entries: Entry[] = JSON.parse(new TextDecoder().decode(data));
    return { entries, key };
  } catch (error) {
    if (error instanceof DOMException && error.name === "OperationError") return null;
    throw error;
  }
}

async function loadStory(entries: Entry[], key: CryptoKey, signal: AbortSignal) {
  const files: Record<string, string> = {};
  signal.addEventListener("abort", () => {
    Object.values(files).forEach(url => URL.revokeObjectURL(url));
  }, { once: true });
  const pending = new Map<string, Promise<string>>();
  async function unpack(group: string) {
    const url = group === "payload" ? payloadUrl : bundles["../assets/goose." + group + ".bin"];
    const bytes = await download(url, signal);
    const zipped = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: bytes.slice(0, 12) }, key, bytes.subarray(12),
    );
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
    const image = await download(name === "home" ? homeUrl : trioUrl, signal);
    const png = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: image.slice(0, 12) }, key, image.subarray(12),
    );
    signal.throwIfAborted();
    return files[path] ??= URL.createObjectURL(new Blob([png], { type: "image/png" }));
  }
  return { story, files, loadRender };
}

const mono = "inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.17em]";

export function GooseGate() {
  const target = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const attempt = useRef<AbortController | null>(null);
  const [status, setStatus] = useState<"locked" | "checking" | "loading" | "open">("locked");
  const [error, setError] = useState("");
  const busy = status === "checking" || status === "loading";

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
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex, nofollow";
    document.head.append(robots);
    function close() {
      attempt.current?.abort();
      if (field.current) field.current.value = "";
    }
    function restore(event: PageTransitionEvent) {
      if (event.persisted) setStatus("locked");
    }
    window.addEventListener("pagehide", close);
    window.addEventListener("pageshow", restore);
    return () => {
      close();
      document.title = previousTitle;
      link.remove();
      robots.remove();
      window.removeEventListener("pagehide", close);
      window.removeEventListener("pageshow", restore);
    };
  }, []);

  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !field.current) return;
    attempt.current?.abort();
    const controller = new AbortController();
    attempt.current = controller;
    const { signal } = controller;
    setError("");
    setStatus("checking");
    try {
      const index = await openIndex(field.current.value, signal);
      if (signal.aborted) return;
      if (!index) {
        setStatus("locked");
        setError("Incorrect password. Please try again.");
        field.current?.select();
        return;
      }
      if (field.current) field.current.value = "";
      setStatus("loading");
      const { story, files, loadRender } = await loadStory(index.entries, index.key, signal);
      if (!target.current || signal.aborted) return;
      const unmount = story.mount(target.current, files, () => streamFilm(index.key, signal), loadRender);
      signal.addEventListener("abort", () => queueMicrotask(unmount), { once: true });
      setStatus("open");
      window.scrollTo(0, 0);
    } catch {
      if (signal.aborted) return;
      controller.abort();
      setStatus("locked");
      setError("Couldn’t load the project. Please reload and try again.");
    }
  }

  return (
    <>
      <style>{`@font-face{font-family:GooseInter;src:url("${interUrl}") format("woff2");font-weight:100 900;font-display:swap} #project-password,main:has(#project-password){font-family:GooseInter,sans-serif}`}</style>
      {status !== "open" && (
        <main className="relative grid min-h-[100svh] place-items-center bg-[#faf9f7] px-6 py-20">
          <Link to="/#work" className={mono + " absolute left-6 top-6 py-2 hover:underline sm:left-10 sm:top-8"}>
            <ArrowLeft size={14} /> Back to Work
          </Link>
          <div className="grid w-full max-w-sm items-center gap-8 sm:max-w-4xl sm:grid-cols-2 sm:gap-12 lg:gap-20">
            <div className="relative grid aspect-[2/1] place-items-center overflow-hidden rounded-lg bg-[#b8b3ac] sm:aspect-[4/5]">
              <img src={preview} alt="" className="absolute inset-0 h-full w-full scale-110 object-contain opacity-70 blur-[8px]" />
              <span className="relative rounded-full bg-[#171717]/85 p-4 text-white">
                <Lock size={22} strokeWidth={1.5} aria-hidden />
              </span>
            </div>
            <div className="sm:max-w-[21rem]">
              <p className={mono + " text-stone-600"}>Private project</p>
              <h1 className="mt-3 text-5xl font-medium tracking-tight sm:text-6xl">Goose</h1>
              <p className="mt-4 text-sm leading-relaxed text-stone-600">Industrial design for a home robot.</p>
              <form onSubmit={unlock} className="mt-8" aria-busy={busy}>
                <label htmlFor="project-password" className="sr-only">Password</label>
                <input id="project-password" type="password" ref={field} placeholder="Password"
                  autoComplete="off" autoCapitalize="none" spellCheck={false} required readOnly={busy}
                  aria-invalid={!!error} aria-describedby="access-error" onInput={() => setError("")}
                  className="w-full rounded-md border border-black/20 bg-white px-4 py-3 outline-offset-2 focus:outline-black" />
                <button type="submit" disabled={busy}
                  className="mt-3 flex w-full items-center justify-between rounded-md bg-[#191919] px-4 py-3.5 text-sm font-medium text-white hover:bg-black disabled:opacity-70">
                  <span aria-live="polite">{busy ? status === "checking" ? "Checking…" : "Loading project…" : "Unlock project"}</span>
                  <ArrowRight size={16} />
                </button>
                <p id="access-error" role="alert" className="mt-3 min-h-5 text-sm text-red-800">{error}</p>
              </form>
            </div>
          </div>
        </main>
      )}
      <div ref={target} />
    </>
  );
}
