import { useMemo } from 'react';

// Dependency-free proportional-ish Venn diagram (SVG) for 2, 3 or 4 gene sets.
// Region counts come straight from the sets passed in (no network call), so it
// composes on top of data already fetched over the secure R-service flow.
//
// Geometry per set count is verified to produce the full number of Venn regions
// (2 sets -> 3 regions, 3 -> 7, 4 -> 15). Region-count and set-label positions are
// derived by sampling the geometry once, so they stay correct for any layout.

const toSet = (values) => (values instanceof Set ? values : new Set(values || []));

const CONFIGS = {
  2: {
    viewBox: '0 0 360 236',
    maxWidth: 360,
    ellipses: [
      { cx: 138, cy: 118, rx: 96, ry: 96, rot: 0 },
      { cx: 222, cy: 118, rx: 96, ry: 96, rot: 0 },
    ],
  },
  3: {
    viewBox: '0 0 340 330',
    maxWidth: 360,
    ellipses: [
      { cx: 132, cy: 128, rx: 90, ry: 90, rot: 0 },
      { cx: 208, cy: 128, rx: 90, ry: 90, rot: 0 },
      { cx: 170, cy: 200, rx: 90, ry: 90, rot: 0 },
    ],
  },
  4: {
    viewBox: '0 0 400 348',
    maxWidth: 460,
    ellipses: [
      { cx: 146, cy: 154, rx: 130, ry: 81, rot: 140 },
      { cx: 182, cy: 190, rx: 130, ry: 81, rot: 140 },
      { cx: 216, cy: 190, rx: 130, ry: 81, rot: 40 },
      { cx: 252, cy: 154, rx: 130, ry: 81, rot: 40 },
    ],
  },
};

const toRad = (deg) => (deg * Math.PI) / 180;

const pointInEllipse = (px, py, e) => {
  const dx = px - e.cx;
  const dy = py - e.cy;
  const c = Math.cos(toRad(-e.rot));
  const s = Math.sin(toRad(-e.rot));
  const rx = dx * c - dy * s;
  const ry = dx * s + dy * c;
  return (rx * rx) / (e.rx * e.rx) + (ry * ry) / (e.ry * e.ry) <= 1;
};

// Sample the geometry on a grid to get a representative point for every region
// (keyed by membership bitmask) plus an outward anchor for each set's label.
const sampleGeometry = (config) => {
  const { ellipses } = config;
  const [, , width, height] = config.viewBox.split(' ').map(Number);
  const step = 2;
  const acc = new Map();
  let gx = 0;
  let gy = 0;
  let gn = 0;

  for (let x = 0; x <= width; x += step) {
    for (let y = 0; y <= height; y += step) {
      let mask = 0;
      for (let i = 0; i < ellipses.length; i += 1) {
        if (pointInEllipse(x, y, ellipses[i])) mask |= (1 << i);
      }
      if (!mask) continue;
      const region = acc.get(mask) || { n: 0, sx: 0, sy: 0 };
      region.n += 1;
      region.sx += x;
      region.sy += y;
      acc.set(mask, region);
      gx += x;
      gy += y;
      gn += 1;
    }
  }

  const center = { x: gx / gn, y: gy / gn };
  const regions = [...acc.entries()]
    .map(([mask, r]) => ({ mask, x: r.sx / r.n, y: r.sy / r.n }))
    .sort((a, b) => a.mask - b.mask);

  const setAnchors = ellipses.map((ellipse, i) => {
    const only = acc.get(1 << i);
    const base = only
      ? { x: only.sx / only.n, y: only.sy / only.n }
      : { x: ellipse.cx, y: ellipse.cy };
    const dx = base.x - center.x;
    const dy = base.y - center.y;
    const len = Math.hypot(dx, dy) || 1;
    return { x: base.x + (dx / len) * 30, y: base.y + (dy / len) * 30 };
  });

  return { regions, setAnchors };
};

export default function VennDiagram({ sets, maxSharedChips = 16 }) {
  const prepared = useMemo(
    () => (Array.isArray(sets) ? sets : [])
      .map((set) => ({ label: set.label, color: set.color, values: toSet(set.values) }))
      .filter((set) => set.values.size > 0)
      .slice(0, 4),
    [sets],
  );

  const n = prepared.length;
  const config = n >= 2 ? CONFIGS[n] : null;

  const geometry = useMemo(() => (config ? sampleGeometry(config) : null), [config]);

  const dataCounts = useMemo(() => {
    if (n < 2) return new Map();
    const universe = new Set();
    prepared.forEach((set) => set.values.forEach((gene) => universe.add(gene)));
    const counts = new Map();
    universe.forEach((gene) => {
      let mask = 0;
      prepared.forEach((set, i) => {
        if (set.values.has(gene)) mask |= (1 << i);
      });
      counts.set(mask, (counts.get(mask) || 0) + 1);
    });
    return counts;
  }, [prepared, n]);

  const sharedGenes = useMemo(() => {
    if (n < 2) return [];
    const out = [];
    prepared[0].values.forEach((gene) => {
      if (prepared.every((set) => set.values.has(gene))) out.push(gene);
    });
    return out.sort();
  }, [prepared, n]);

  if (n < 2 || !config || !geometry) {
    return (
      <div className="flex min-h-[220px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
        <p className="text-sm font-medium text-slate-600">
          Cần ít nhất 2 nhóm gene có dữ liệu để dựng biểu đồ Venn.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <svg
        viewBox={config.viewBox}
        className="mx-auto block h-auto w-full"
        style={{ maxWidth: config.maxWidth }}
        role="img"
        aria-label={`Venn diagram of ${prepared.map((s) => s.label).join(', ')}`}
      >
        {config.ellipses.map((ellipse, i) => (
          <ellipse
            key={`ellipse-${prepared[i].label}`}
            cx={ellipse.cx}
            cy={ellipse.cy}
            rx={ellipse.rx}
            ry={ellipse.ry}
            transform={`rotate(${ellipse.rot} ${ellipse.cx} ${ellipse.cy})`}
            fill={prepared[i].color}
            fillOpacity="0.3"
            stroke={prepared[i].color}
            strokeWidth="2"
          />
        ))}

        {geometry.regions.map((region) => {
          const value = dataCounts.get(region.mask) || 0;
          if (value === 0) return null;
          return (
            <text
              key={`region-${region.mask}`}
              x={region.x}
              y={region.y}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="13"
              fontWeight="700"
              fontFamily="Inter, sans-serif"
              fill="#0f172a"
            >
              {value}
            </text>
          );
        })}

        {geometry.setAnchors.map((pos, i) => (
          <text
            key={`label-${prepared[i].label}`}
            x={pos.x}
            y={pos.y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="13"
            fontWeight="700"
            fontFamily="Inter, sans-serif"
            fill={prepared[i].color}
          >
            {prepared[i].label}
          </text>
        ))}
      </svg>

      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
        {prepared.map((set) => (
          <div key={set.label} className="flex items-center gap-2 text-xs">
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: set.color }} />
            <span className="font-semibold text-slate-700">{set.label}</span>
            <span className="font-mono text-slate-500">{set.values.size}</span>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
        <p className="text-xs font-semibold text-slate-700">
          Gene xuất hiện ở cả {n} nhóm ({sharedGenes.length})
        </p>
        {sharedGenes.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {sharedGenes.slice(0, maxSharedChips).map((gene) => (
              <span
                key={gene}
                className="rounded-full border border-slate-300 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700"
              >
                {gene}
              </span>
            ))}
            {sharedGenes.length > maxSharedChips && (
              <span className="px-1 text-[11px] text-slate-500">
                +{sharedGenes.length - maxSharedChips} gene khác
              </span>
            )}
          </div>
        ) : (
          <p className="mt-1 text-[11px] text-slate-500">Không có gene chung giữa tất cả các nhóm.</p>
        )}
      </div>
    </div>
  );
}
