import { useEffect, useRef, useState, type VideoHTMLAttributes } from "react";

/** Attach the media source near the viewport and pause loops outside it. */
export function ViewportVideo({
  src, poster, autoPlay, preload, ...props
}: VideoHTMLAttributes<HTMLVideoElement>) {
  const ref = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (!("IntersectionObserver" in window)) {
      setReady(true);
      setVisible(true);
      return;
    }
    const prepare = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setReady(true);
        prepare.disconnect();
      }
    }, { rootMargin: "320px" });
    const playback = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
    });
    prepare.observe(video);
    playback.observe(video);
    return () => { prepare.disconnect(); playback.disconnect(); };
  }, []);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (ready && visible && autoPlay) {
      void video.play().catch(() => { /* The browser can require a user gesture. */ });
    } else if (!visible) {
      video.pause();
    }
  }, [ready, visible, autoPlay, src]);

  return <video {...props} ref={ref} src={ready ? src : undefined}
    poster={ready ? poster : undefined} preload={ready ? (preload ?? "metadata") : "none"}
    autoPlay={Boolean(autoPlay && visible)} />;
}
