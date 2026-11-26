// draw.js — small inline-SVG chart builders for Ledger & Larder.
// Each function returns an SVG string; pages drop the string into the
// page and the browser renders it. No libraries, no canvas, no images.

const PALETTE = ['#2e6e4e', '#c98a2d', '#4a6fa5', '#a34a5e', '#6b8e5a', '#7a5ea3', '#3d8a8a', '#b0562f'];

// A donut of parts that sum to a whole. `parts` is [{label, value}].
// The centre carries the total, formatted by the caller.
export function donut(parts, centreText, size = 190) {
  const total = parts.reduce((t, p) => t + p.value, 0) || 1;
  const r = size / 2 - 6;
  const cx = size / 2;
  const cy = size / 2;
  const inner = r * 0.62;
  let angle = -Math.PI / 2;
  let paths = '';
  parts.forEach((part, i) => {
    const sweep = (part.value / total) * Math.PI * 2;
    const a0 = angle;
    const a1 = angle + sweep;
    angle = a1;
    if (part.value <= 0) return;
    const large = sweep > Math.PI ? 1 : 0;
    const x0 = cx + r * Math.cos(a0);
    const y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1);
    const y1 = cy + r * Math.sin(a1);
    const xi1 = cx + inner * Math.cos(a1);
    const yi1 = cy + inner * Math.sin(a1);
    const xi0 = cx + inner * Math.cos(a0);
    const yi0 = cy + inner * Math.sin(a0);
    const colour = PALETTE[i % PALETTE.length];
    paths += `<path d="M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)} ` +
      `L ${xi1.toFixed(1)} ${yi1.toFixed(1)} A ${inner} ${inner} 0 ${large} 0 ${xi0.toFixed(1)} ${yi0.toFixed(1)} Z" ` +
      `fill="${colour}"><title>${part.label}: ${part.value}</title></path>`;
  });
  return `<svg viewBox="0 0 ${size} ${size}" class="chart donut" role="img" aria-label="Donut chart">${paths}` +
    `<text x="${cx}" y="${cy - 4}" class="donut-total">${centreText}</text>` +
    `<text x="${cx}" y="${cy + 16}" class="donut-sub">per month</text></svg>`;
}

// Horizontal bars: [{label, value, display}] — display is the text at
// the end of the bar (already formatted by the caller).
export function hbars(rows, maxValue) {
  const max = maxValue || Math.max(...rows.map((r) => r.value), 1);
  const body = rows.map((row, i) => {
    const pct = Math.max(2, Math.round((row.value / max) * 100));
    const colour = PALETTE[i % PALETTE.length];
    return `<div class="hbar-row"><span class="hbar-label">${row.label}</span>` +
      `<span class="hbar-track"><span class="hbar-fill" style="width:${pct}%;background:${colour}"></span></span>` +
      `<span class="hbar-value">${row.display}</span></div>`;
  }).join('');
  return `<div class="hbars">${body}</div>`;
}

// A target gauge: a bar showing where a share sits against its target,
// e.g. needs at 53% against a 50% goal. Marker line at the target.
export function gauge(label, pct, target, display) {
  const width = Math.min(100, Math.max(0, pct));
  const over = pct > target + 2;
  const under = pct < target - 2;
  const state = over ? 'over' : under ? 'under' : 'on';
  return `<div class="gauge-row">
    <div class="gauge-head"><span class="gauge-label">${label}</span>
    <span class="gauge-value ${state}">${display} <em>· goal ${target}%</em></span></div>
    <div class="gauge-track">
      <div class="gauge-fill ${state}" style="width:${width.toFixed(1)}%"></div>
      <div class="gauge-marker" style="left:${target}%"></div>
    </div></div>`;
}

// A simple progress bar for a savings goal.
export function progress(saved, target) {
  const pct = Math.min(100, Math.round((saved / target) * 100));
  return `<div class="progress"><div class="progress-fill" style="width:${pct}%"></div></div>` +
    `<div class="progress-note">${pct}% saved</div>`;
}
