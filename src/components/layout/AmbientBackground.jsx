"use client";

import { useEffect, useRef } from "react";
import styles from "./AmbientBackground.module.css";

export default function AmbientBackground({ pathname }) {
  const layer = useRef(null);
  const intensity = ["/", "/welcome", "/home"].includes(pathname) ? "home"
    : pathname === "/learn" ? "tutor"
    : ["/dashboard", "/explore"].includes(pathname) ? "moderate" : "subtle";

  useEffect(() => {
    const el = layer.current;
    const compact = navigator.connection?.saveData || navigator.hardwareConcurrency <= 4;
    if (compact) el.dataset.compact = "true";
    if (compact || intensity === "tutor") return;
    const media = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    let frame = 0, x = 0, y = 0;
    function paint() {
      frame = 0;
      el.style.setProperty("--dx", x + "px");
      el.style.setProperty("--dy", (y - Math.min(scrollY / innerHeight, 2) * 4) + "px");
    }
    function queue() { if (!frame) frame = requestAnimationFrame(paint); }
    function pointer(event) {
      x = (event.clientX / innerWidth - .5) * 16;
      y = (event.clientY / innerHeight - .5) * 12;
      queue();
    }
    function detach() {
      removeEventListener("pointermove", pointer);
      removeEventListener("scroll", queue);
      cancelAnimationFrame(frame);
      frame = x = y = 0;
      el.style.removeProperty("--dx");
      el.style.removeProperty("--dy");
    }
    function sync() {
      detach();
      if (!media.matches) return;
      addEventListener("pointermove", pointer, { passive: true });
      addEventListener("scroll", queue, { passive: true });
      queue();
    }
    sync();
    media.addEventListener("change", sync);
    return () => { detach(); media.removeEventListener("change", sync); };
  }, [intensity]);

  return <div aria-hidden="true" ref={layer} className={styles.backdrop} data-atmosphere={intensity}>
    <div className={styles.field}><i/><i/><i/><i/></div>
  </div>;
}
