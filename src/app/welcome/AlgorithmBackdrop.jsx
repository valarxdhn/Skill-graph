"use client";

import { useEffect, useRef } from "react";
import styles from "./AlgorithmBackdrop.module.css";

function Tree() {
  return <svg viewBox="0 0 80 76" focusable="false">
    <path d="M40 12 18 38 8 64 M18 38 30 64 M40 12 63 38"/>
    {[[40,12,8],[18,38,4],[63,38,12],[8,64,2],[30,64,6]].map(([x,y,n])=><g key={n}><circle cx={x} cy={y} r="8"/><text x={x} y={y+3}>{n}</text></g>)}
  </svg>;
}
function Blocks() {
  return <svg viewBox="0 0 68 72" focusable="false">{[30,17,4].map(y=><g key={y} transform={`translate(0 ${y})`}>
    <path d="m6 17 27-13 28 13-28 13z" fill="var(--cream)"/><path d="m6 17 27 13v9L6 26z" fill="var(--apricot)"/><path d="m33 30 28-13v9L33 39z" fill="var(--terracotta)"/>
  </g>)}</svg>;
}
function Sorting() {
  return <svg viewBox="0 0 64 44" focusable="false">{[9,17,24,34].map((h,i)=><rect key={h} x={4+i*15} y={40-h} width="10" height={h} rx="2"/>)}</svg>;
}

const lanes=[
  ["1010",<Tree key="tree"/>,"∑","O(n²)","for()"],
  ["λ","O(log n)",<Blocks key="stack"/>,"[4, 8, 2, 9, 1]",<Sorting key="sort"/>]
];

export default function AlgorithmBackdrop() {
  const ref=useRef(null);
  useEffect(()=>{
    const root=ref.current;
    const media=matchMedia("(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)");
    function move(e){
      root.style.setProperty("--pointer-x", ((e.clientX/innerWidth-.5)*8)+"px");
      root.style.setProperty("--pointer-y", ((e.clientY/innerHeight-.5)*10)+"px");
    }
    function sync(){
      window.removeEventListener("pointermove",move);
      if(media.matches) window.addEventListener("pointermove",move,{passive:true});
    }
    sync();
    media.addEventListener("change",sync);
    return ()=>{media.removeEventListener("change",sync);window.removeEventListener("pointermove",move)};
  },[]);
  return <div ref={ref} className={styles.backdrop} aria-hidden="true" inert>
    {lanes.map((items,side)=><div className={styles.lane} key={side}><div className={styles.depth}>
      {items.map((item,i)=><span key={i} className={styles.mark} style={{top:(10+i*18+side*6)+"%", "--period":(26+i*3+side*5)+"s","--phase":(-i*7-side*11)+"s"}}>{item}</span>)}
    </div></div>)}
  </div>;
}
