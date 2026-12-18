import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Pause, Play, RotateCcw } from "lucide-react";
import { aliasLiquid } from "../../data/alias";
import { paintFlower, paintInk, studies } from "./studioMotion";
import "./studio.css";

function LiveStudy({ mode }: { mode: number }) {
  const study = studies[mode];
  const [values, setValues] = useState<number[]>([...study.presets[0][1]]);
  const [playing, setPlaying] = useState(false);
  const [held, setHeld] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pointer = useRef([0, 0]);
  const pulse = useRef(0);
  const direction = useRef(1);
  const motion = useRef({time: 0, breath: 0, pulse: 0, air: 0, x: 0, y: 0});
  const progress = useRef(values[0]);
  const params = useRef(values);
  const inhale = useRef(false);

  function apply(next: number[]) {
    params.current = next;
    progress.current = next[0];
    setValues(next);
  }
  function adjust(index: number, value: number) {
    const next = [...params.current];
    if (!mode) next[0] = progress.current;
    next[index] = value;
    apply(next);
    if (!mode && !index) setPlaying(false);
    if (mode) setPlaying(true);
  }
  function preset(v: readonly number[], play: boolean) {
    direction.current = 1;
    pulse.current = 0;
    motion.current = {time: 0, breath: 0, pulse: 0, air: 0, x: 0, y: 0};
    pointer.current = [0, 0];
    apply([...v]);
    setPlaying(play);
  }
  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d")!;
    let frame = 0;
    let last = performance.now();
    function draw(now: number) {
      const dt = Math.min(.05, (now - last) / 1000);
      last = now;
      ctx.resetTransform();
      ctx.clearRect(0, 0, el.width, el.height);
      const scale = Math.min(el.width / 530, el.height / 450);
      ctx.setTransform(scale, 0, 0, scale, el.width / 2, el.height / 2);
      if (mode) {
        paintInk(ctx, motion.current, params.current, dt, pointer.current, inhale.current);
      } else {
        if (playing) {
          const p = Math.min(100, Math.max(0, progress.current + direction.current * dt * 30));
          if (p === 100 || p === 0) direction.current *= -1;
          if (Math.round(p) !== Math.round(progress.current)) {
            setValues([Math.round(p), ...params.current.slice(1)]);
          }
          progress.current = p;
        }
        paintFlower(ctx, params.current, progress.current / 100);
      }
      if (playing) frame = requestAnimationFrame(draw);
    }
    const resize = new ResizeObserver(() => {
      const density = Math.min(devicePixelRatio, 2);
      el.width = Math.round(el.clientWidth * density);
      el.height = Math.round(el.clientHeight * density);
      cancelAnimationFrame(frame);
      draw(performance.now());
    });
    resize.observe(el);
    const visibility = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) cancelAnimationFrame(frame);
      else {
        cancelAnimationFrame(frame);
        draw(performance.now());
      }
    });
    visibility.observe(el);
    draw(last);
    return () => { resize.disconnect(); visibility.disconnect(); cancelAnimationFrame(frame); };
  }, [mode, playing, playing ? null : values]);

  function hold(active: boolean) {
    setHeld(active);
    inhale.current = active;
    if (active) setPlaying(true);
  }
  return <div className="studio-grid">
    <div className="studio-stage">
      <canvas ref={canvas} aria-label={mode ? "Ink responding to simulated body signals" : "Flower dissolving into ink particles"}
        onPointerMove={e => {
          const box = e.currentTarget.getBoundingClientRect();
          pointer.current = [(e.clientX - box.left) / box.width * 2 - 1, (e.clientY - box.top) / box.height * 2 - 1];
        }} onPointerLeave={() => {pointer.current = [0, 0];}}/>
      <div className="studio-transport">
        <button type="button" onClick={()=>setPlaying(!playing)}>
          {playing ? <Pause size={14}/> : <Play size={14}/>} {playing ? "Pause" : "Play"}
        </button>
        <button type="button" onClick={()=>preset(study.presets[0][1], false)}><RotateCcw size={14}/> Reset</button>
      </div>
    </div>
    <div className="studio-controls">
      <h3>{mode ? "Body and Ink" : "Flower to particles"}</h3>
      <p>{mode ? "Adjust a signal, then move your pointer over the ink." : "Drag Progress to dissolve the petals. Adjust the motion as it plays."}</p>
      <div className="studio-presets">
        {study.presets.map(([label, presetValues])=><button key={label} type="button"
          aria-pressed={presetValues.every((n,i)=> (!mode && i===0) || values[i]===n)}
          onClick={()=>preset(presetValues, mode===1)}>{label}</button>)}
      </div>
      {study.controls.map(([name,min,max,unit],i)=><div key={name} className="studio-control">
        <label htmlFor={"studio-"+i}>{name}</label><output htmlFor={"studio-"+i}>{Math.round(values[i])}{unit}</output>
        <input id={"studio-"+i} type="range" min={min} max={max} value={Math.round(values[i])}
          onChange={e=>adjust(i, e.currentTarget.valueAsNumber)}/>
      </div>)}
      {mode===1 && <div className="studio-presets">
        <button type="button" aria-pressed={held} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);hold(true);}}
          onLostPointerCapture={()=>hold(false)} onKeyDown={e=>{if(e.key===" "||e.key==="Enter") hold(true);}}
          onKeyUp={()=>hold(false)} onBlur={()=>hold(false)}>Hold to inhale</button>
        <button type="button" onClick={()=>{
          const now = performance.now();
          const gap = now - pulse.current;
          if (pulse.current && gap>=400 && gap<=1200) adjust(1,Math.round(60000 / gap));
          pulse.current=now;
          motion.current.pulse=0;
          setPlaying(true);
        }}>Tap your pulse</button>
      </div>}
    </div>
  </div>;
}

export function LiquidStudio() {
  const [mode, setMode] = useState(0);
  const editor = aliasLiquid.liveHref + "en/";
  return (
    <div id="studio" tabIndex={-1} className="mt-6" style={{scrollMarginTop:"6vh"}}>
      <p className="alias-body text-[var(--dark-ink)]/80">
        {aliasLiquid.studioBefore}
        <span className="alias-ai-mark">{aliasLiquid.studioEmphasis}</span>
        {aliasLiquid.studioAfter}
      </p>
      <div className="studio-live">
        <div className="studio-bar">
          <strong>Liquid Studio</strong>
          <div role="group" aria-label="Interactive studies">
            {studies.map((study,i)=><button type="button" key={study.name} aria-pressed={i===mode}
              onClick={()=>setMode(i)}>{study.name}</button>)}
          </div>
        </div>
        <LiveStudy key={mode} mode={mode}/>
        <div className="studio-foot">
          <a href={editor+"Ink.html"} target="_blank" rel="noopener noreferrer">Open Ink Lab <ArrowUpRight size={15}/></a>
          <a href={editor} target="_blank" rel="noopener noreferrer">Full editor <ArrowUpRight size={15}/></a>
        </div>
      </div>
    </div>
  );
}
