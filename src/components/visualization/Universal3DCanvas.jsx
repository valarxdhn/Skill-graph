"use client";

import { useEffect, useRef, useState } from "react";

function projectPoint(x, y, z, yaw, pitch, width, height, zoom) {
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);

  const rx = x * cosY - z * sinY;
  const rz1 = x * sinY + z * cosY;
  const ry = y * cosP - rz1 * sinP;
  const rz = y * sinP + rz1 * cosP;

  const perspective = 260 / Math.max(80, 260 + rz);
  return {
    sx: width / 2 + rx * perspective * zoom,
    sy: height / 2 + ry * perspective * zoom,
    depth: rz,
    scale: perspective * zoom,
  };
}

export default function Universal3DCanvas({
  objects = [],
  relationships = [],
  activeIds = [],
  selectedObjectId = null,
  onSelectObject,
  onFallback2D,
}) {
  const canvasRef = useRef(null);
  const [yaw, setYaw] = useState(0.55);
  const [pitch, setPitch] = useState(0.35);
  const [zoom, setZoom] = useState(1.1);
  const [webglFailed, setWebglFailed] = useState(false);
  const dragRef = useRef(null);
  const projectedRef = useRef([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx = null;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      ctx = null;
    }
    if (!ctx) {
      setWebglFailed(true);
      return;
    }

    const theme = getComputedStyle(canvas);
    const color = name => theme.getPropertyValue(name).trim();
    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    const activeSet = new Set(activeIds);
    const coords = new Map();
    const total = Math.max(1, objects.length);

    objects.forEach((obj, idx) => {
      const px = obj.position ? (obj.position.x - 50) * 2.4 : (idx - (total - 1) / 2) * 65;
      const py = obj.position ? (obj.position.y - 50) * 1.8 : 0;
      const pz = obj.position?.z !== undefined ? obj.position.z * 2.2 : (idx % 2 === 0 ? -25 : 25);
      coords.set(obj.id, {
        obj,
        proj: projectPoint(px, py, pz, yaw, pitch, width, height, zoom),
      });
    });

    // Draw subtle 3D grid floor
    ctx.strokeStyle = color("--line");
    ctx.lineWidth = 1;
    for (let g = -120; g <= 120; g += 40) {
      const a = projectPoint(g, 80, -120, yaw, pitch, width, height, zoom);
      const b = projectPoint(g, 80, 120, yaw, pitch, width, height, zoom);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();

      const c = projectPoint(-120, 80, g, yaw, pitch, width, height, zoom);
      const d = projectPoint(120, 80, g, yaw, pitch, width, height, zoom);
      ctx.beginPath();
      ctx.moveTo(c.sx, c.sy);
      ctx.lineTo(d.sx, d.sy);
      ctx.stroke();
    }

    // Draw 3D relationships
    relationships.forEach((rel) => {
      const from = coords.get(rel.from)?.proj;
      const to = coords.get(rel.to)?.proj;
      if (!from || !to) return;
      ctx.strokeStyle = color("--muted");
      ctx.lineWidth = 1.5;
      ctx.setLineDash(rel.style === "dashed" ? [5, 4] : []);
      ctx.beginPath();
      ctx.moveTo(from.sx, from.sy);
      ctx.lineTo(to.sx, to.sy);
      ctx.stroke();
      ctx.setLineDash([]);
    });

    // Painter's algorithm depth sort
    const sorted = Array.from(coords.values()).sort((a, b) => b.proj.depth - a.proj.depth);
    projectedRef.current = sorted;

    sorted.forEach(({ obj, proj }) => {
      const isSelected = obj.id === selectedObjectId;
      const isActive = activeSet.has(obj.id);
      const radius = Math.max(14, Math.min(34, 22 * proj.scale));

      ctx.save();
      ctx.fillStyle = isSelected
        ? color("--primary-active")
        : isActive
          ? color("--action")
          : color("--tint");
      ctx.strokeStyle = isSelected || isActive ? color("--surface") : color("--muted");
      ctx.lineWidth = isSelected ? 2.5 : 1.5;

      if (obj.kind === "sphere" || obj.kind === "circle") {
        ctx.beginPath();
        ctx.arc(proj.sx, proj.sy, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        const w = radius * 2.1;
        const h = radius * 1.4;
        ctx.beginPath();
        ctx.roundRect(proj.sx - w / 2, proj.sy - h / 2, w, h, 6);
        ctx.fill();
        ctx.stroke();
      }

      ctx.fillStyle = isSelected || isActive ? color("--on-primary") : color("--ink");
      ctx.font = "11px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(obj.label).slice(0, 14), proj.sx, proj.sy - (obj.value !== undefined ? 6 : 0));
      if (obj.value !== undefined) {
        ctx.font = "bold 10px ui-monospace, monospace";
        ctx.fillText(String(obj.value).slice(0, 12), proj.sx, proj.sy + 8);
      }
      ctx.restore();
    });
  }, [objects, relationships, activeIds, selectedObjectId, yaw, pitch, zoom]);

  if (webglFailed) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-xs dark:border-zinc-800 dark:bg-zinc-900">
        <p className="font-medium">3D canvas rendering is unavailable in this browser environment.</p>
        {onFallback2D ? (
          <button
            type="button"
            onClick={onFallback2D}
            className="mt-2 rounded border border-zinc-300 px-2.5 py-1 font-medium dark:border-zinc-700"
          >
            Switch to 2D Diagram View
          </button>
        ) : null}
      </div>
    );
  }

  function handleCanvasClick(event) {
    if (!onSelectObject || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const cx = ((event.clientX - rect.left) / rect.width) * canvasRef.current.width;
    const cy = ((event.clientY - rect.top) / rect.height) * canvasRef.current.height;
    for (let i = projectedRef.current.length - 1; i >= 0; i -= 1) {
      const { obj, proj } = projectedRef.current[i];
      const dist = Math.hypot(cx - proj.sx, cy - proj.sy);
      if (dist <= 32) {
        onSelectObject(obj.id);
        return;
      }
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
        <span>Drag to rotate 3D scene · Click an object to inspect</span>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1.5">
            <span>Zoom</span>
            <input
              type="range"
              min={0.6}
              max={1.8}
              step={0.1}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              aria-label="3D scene zoom"
            />
          </label>
          {onFallback2D ? (
            <button
              type="button"
              onClick={onFallback2D}
              className="rounded border border-zinc-300 px-2 py-1 font-medium text-zinc-700 dark:border-zinc-700 dark:text-zinc-200"
            >
              2D View
            </button>
          ) : null}
        </div>
      </div>
      <canvas
        ref={canvasRef}
        width={640}
        height={320}
        onClick={handleCanvasClick}
        onPointerDown={(e) => {
          dragRef.current = { x: e.clientX, y: e.clientY, yaw, pitch };
        }}
        onPointerMove={(e) => {
          if (!dragRef.current) return;
          const dx = e.clientX - dragRef.current.x;
          const dy = e.clientY - dragRef.current.y;
          setYaw(dragRef.current.yaw + dx * 0.01);
          setPitch(Math.max(-1.2, Math.min(1.2, dragRef.current.pitch + dy * 0.01)));
        }}
        onPointerUp={() => {
          dragRef.current = null;
        }}
        onPointerLeave={() => {
          dragRef.current = null;
        }}
        className="w-full cursor-grab rounded-xl border border-zinc-200 bg-white active:cursor-grabbing dark:border-zinc-800 dark:bg-zinc-950"
        aria-label="Interactive 3D scene"
      />
    </div>
  );
}
