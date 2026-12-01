// A schematic route map drawn from the stops' coordinates. No map tiles or API keys needed.
export interface MapStop {
  id: number;
  name: string;
  lat: number;
  lng: number;
  done: boolean;
}

export function RouteMap({ stops, className = "" }: { stops: MapStop[]; className?: string }) {
  if (!stops.length) return null;
  const W = 600, H = 420, PAD = 48;
  const midLat = stops.reduce((s, p) => s + p.lat, 0) / stops.length;
  const kx = Math.cos((midLat * Math.PI) / 180);
  const xs = stops.map((p) => p.lng * kx), ys = stops.map((p) => -p.lat);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = Math.min((W - 2 * PAD) / (maxX - minX || 1), (H - 2 * PAD) / (maxY - minY || 1));
  const offX = (W - (maxX - minX) * scale) / 2, offY = (H - (maxY - minY) * scale) / 2;
  const pts = stops.map((p, i) => ({ ...p, n: i + 1, x: offX + (xs[i] - minX) * scale, y: offY + (ys[i] - minY) * scale }));

  // Gentle curves between stops so it reads as a road, not a chart.
  const d = pts.reduce((acc, p, i) => {
    if (i === 0) return `M${p.x},${p.y}`;
    const q = pts[i - 1];
    const mx = (q.x + p.x) / 2 + (p.y - q.y) * 0.18, my = (q.y + p.y) / 2 - (p.x - q.x) * 0.18;
    return `${acc} Q${mx},${my} ${p.x},${p.y}`;
  }, "");
  const lastDone = pts.reduce((k, p, i) => (p.done ? i : k), -1);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={`bg-night w-full rounded-3xl ${className}`} role="img" aria-label={`Route map: ${stops.map((s) => s.name).join(", ")}`}>
      <defs>
        <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse">
          <path d="M30 0H0V30" fill="none" stroke="#fff" strokeOpacity="0.05" />
        </pattern>
        <linearGradient id="route" x1="0" x2="1">
          <stop offset="0" stopColor="#ffb347" />
          <stop offset="1" stopColor="#ff4f81" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#grid)" />
      <path d={d} fill="none" stroke="#fff" strokeOpacity="0.18" strokeWidth="10" strokeLinecap="round" />
      <path d={d} fill="none" stroke="url(#route)" strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" />
      {pts.map((p) => (
        <g key={p.id}>
          <title>{`${p.n}. ${p.name}${p.done ? " (visited)" : ""}`}</title>
          {p.done && <circle cx={p.x} cy={p.y} r="20" fill="#14b8a6" opacity="0.25" />}
          <circle cx={p.x} cy={p.y} r="13" fill={p.done ? "#14b8a6" : "#1d1833"} stroke={p.done ? "#ccfbf1" : "#ff8547"} strokeWidth="2.5" />
          <text x={p.x} y={p.y + 4.5} textAnchor="middle" fontSize="12" fontWeight="800" fill="#fff" fontFamily="system-ui, sans-serif">
            {p.done ? "✓" : p.n}
          </text>
        </g>
      ))}
      {[pts[0], pts[pts.length - 1]].map((p, i) => (
        <text key={i} x={p.x} y={p.y + (i === 0 ? -22 : 32)} textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff" opacity="0.9" fontFamily="system-ui, sans-serif">
          {i === 0 ? "Start · " : "Finish · "}{p.name.split(",")[0]}
        </text>
      ))}
      {lastDone >= 0 && lastDone < pts.length - 1 && (
        <text x={W - 16} y={H - 16} textAnchor="end" fontSize="12" fill="#fff" opacity="0.6" fontFamily="system-ui, sans-serif">
          {pts.filter((p) => p.done).length} of {pts.length} visited
        </text>
      )}
    </svg>
  );
}
