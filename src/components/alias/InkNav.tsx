import { useRef, useState, useEffect } from "react";
import "./ink-nav.css";

const chapters = [
  ["overview","Overview"], ["mask","The car as a mask"], ["signals","Visual signals"],
  ["research","User research"], ["liquid","Liquid Pixel"], ["studio","Liquid Studio"],
  ["prototype","Prototyping"], ["credits","Credits"]
];

export function InkNav() {
  const [open,setOpen] = useState(false);
  const [active,setActive] = useState("overview");
  const root = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    function outside(e:PointerEvent) {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    }
    function update(){
      const current = chapters.filter(([id]) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= innerHeight*.28);
      setActive(current.at(-1)?.[0] || "overview");
    }
    update();
    document.addEventListener("pointerdown",outside);
    window.addEventListener("scroll",update,{passive:true});
    return () => {
      document.removeEventListener("pointerdown",outside);
      window.removeEventListener("scroll",update);
    };
  },[]);
  return <nav className="inkIndex" ref={root} aria-label="ALIAS chapters" data-open={open}
    onPointerEnter={e=>{if(e.pointerType==="mouse") setOpen(true)}}
    onPointerLeave={e=>{if(e.pointerType==="mouse" && !root.current?.querySelector("a:focus-visible")) setOpen(false)}}
    onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)) setOpen(false)}}
    onKeyDown={e=>{if(e.key==="Escape"){button.current?.focus();setOpen(false)}}}>
    <button ref={button} type="button" aria-controls="inkChapters" aria-expanded={open} aria-label="Chapter index"
      onClick={e=>setOpen(e.detail && (e.nativeEvent as PointerEvent).pointerType==="mouse" ? true : !open)}>
      <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true">
        <defs><filter id="inkJoin" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="1.55"/><feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 22 -10"/>
        </filter></defs>
        <g filter="url(#inkJoin)"><circle cx="24" cy="24" r="10"/><circle cx="24" cy="24" r="10"/></g>
      </svg>
    </button>
    <div id="inkChapters">
      {chapters.map(([id,label],i)=><a key={id} href={"#"+id} aria-current={active===id?"location":undefined}
        onClick={e=>{
          e.preventDefault();
          setOpen(false);
          const target=document.getElementById(id);
          target?.focus({preventScroll:true});
          target?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
        }}><small>0{i+1}</small>{label}</a>)}
    </div>
  </nav>
}
