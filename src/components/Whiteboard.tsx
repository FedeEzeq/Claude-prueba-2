"use client";
import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";

type Stroke = { id: string; color: string; size: number; points: { x: number; y: number }[] };

const COLORS = ["#111827", "#ef4444", "#2563eb", "#16a34a", "#f59e0b", "#a855f7"];

export default function Whiteboard({
  sessionId,
  role,
  name,
  initialStrokes,
}: {
  sessionId: string;
  role: string;
  name: string;
  initialStrokes: Stroke[];
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const strokesRef = useRef<Stroke[]>([...initialStrokes]);
  const drawingRef = useRef<Stroke | null>(null);
  const [color, setColor] = useState(COLORS[0]);
  const [size, setSize] = useState(3);
  const [presence, setPresence] = useState<{ role: string; name: string }[]>([]);
  const [saving, setSaving] = useState<"idle" | "saving" | "saved">("idle");

  useEffect(() => {
    const socket = io({
      path: "/api/socket",
      query: { sessionId, role, name },
      transports: ["websocket", "polling"],
    });
    socketRef.current = socket;

    socket.on("init", ({ strokes }) => {
      if (Array.isArray(strokes) && strokes.length > 0) {
        strokesRef.current = strokes;
      } else if (strokesRef.current.length > 0) {
        socket.emit("hydrate", strokesRef.current);
      }
      redraw();
    });
    socket.on("stroke", (s: Stroke) => {
      strokesRef.current.push(s);
      drawStroke(s);
    });
    socket.on("clear", () => {
      strokesRef.current = [];
      redraw();
    });
    socket.on("presence", (users: { role: string; name: string }[]) => setPresence(users));

    return () => {
      socket.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  useEffect(() => {
    const handle = () => fitCanvas();
    window.addEventListener("resize", handle);
    fitCanvas();
    return () => window.removeEventListener("resize", handle);
  }, []);

  function fitCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement!;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = parent.clientWidth * ratio;
    canvas.height = 520 * ratio;
    canvas.style.width = parent.clientWidth + "px";
    canvas.style.height = "520px";
    const ctx = canvas.getContext("2d")!;
    ctx.scale(ratio, ratio);
    redraw();
  }

  function ctx2d() {
    return canvasRef.current!.getContext("2d")!;
  }

  function drawStroke(stroke: Stroke) {
    const ctx = ctx2d();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = stroke.size;
    ctx.beginPath();
    const pts = stroke.points;
    if (pts.length === 0) return;
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
  }

  function redraw() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = ctx2d();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    strokesRef.current.forEach(drawStroke);
  }

  function localPos(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
    const p = localPos(e);
    drawingRef.current = {
      id: Math.random().toString(36).slice(2),
      color,
      size,
      points: [p],
    };
  }
  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    const p = localPos(e);
    drawingRef.current.points.push(p);
    drawStroke({ ...drawingRef.current, points: drawingRef.current.points.slice(-2) });
  }
  function onPointerUp() {
    const s = drawingRef.current;
    drawingRef.current = null;
    if (!s || s.points.length < 2) return;
    strokesRef.current.push(s);
    socketRef.current?.emit("stroke", s);
  }

  async function save() {
    setSaving("saving");
    await fetch(`/api/whiteboard/${sessionId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ strokes: strokesRef.current }),
    });
    setSaving("saved");
    setTimeout(() => setSaving("idle"), 1500);
  }
  function clearAll() {
    strokesRef.current = [];
    redraw();
    socketRef.current?.emit("clear");
  }

  return (
    <div className="mt-4">
      <div className="card p-3 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1">
          {COLORS.map((c) => (
            <button key={c} onClick={() => setColor(c)}
              className={`h-7 w-7 rounded-full border ${color === c ? "ring-2 ring-offset-2 ring-brand-600" : ""}`}
              style={{ backgroundColor: c }} aria-label={`Color ${c}`} />
          ))}
        </div>
        <label className="text-sm flex items-center gap-2">
          Grosor
          <input type="range" min={1} max={20} value={size} onChange={(e) => setSize(Number(e.target.value))} />
        </label>
        <div className="flex-1" />
        <div className="text-xs text-slate-500">
          {presence.length} conectado{presence.length === 1 ? "" : "s"}: {presence.map((p) => `${p.name} (${p.role})`).join(", ")}
        </div>
        <button onClick={clearAll} className="btn-secondary">Limpiar</button>
        <button onClick={save} className="btn-primary">
          {saving === "saving" ? "Guardando..." : saving === "saved" ? "Guardado ✓" : "Guardar"}
        </button>
      </div>
      <div className="mt-3 border border-slate-200 rounded-lg overflow-hidden bg-white">
        <canvas
          ref={canvasRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerUp}
          className="block touch-none"
        />
      </div>
    </div>
  );
}
