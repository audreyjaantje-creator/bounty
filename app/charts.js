/* HearthLedger charts — small SVG builders, no library, no network. */
function hearthEsc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* Horizontal budget-vs-actual bars. rows: [{name, budget, actual}] */
function hearthBudgetBars(rows) {
  var html = "";
  rows.forEach(function (r) {
    var pct = r.budget > 0 ? Math.min(100, Math.round((r.actual / r.budget) * 100)) : 0;
    var cls = r.actual > r.budget ? "bar-fill over" : (pct >= 90 && r.actual < r.budget ? "bar-fill warn" : "bar-fill");
    html += '<div class="bar-row"><span class="bar-name">' + hearthEsc(r.name) + '</span>' +
      '<span class="bar-track"><span class="' + cls + '" style="display:block;width:' + pct + '%"></span></span>' +
      '<span class="bar-amt"><strong>$' + Math.round(r.actual).toLocaleString("en-US") + '</strong> / $' +
      Math.round(r.budget).toLocaleString("en-US") + '</span></div>';
  });
  return html;
}

/* Donut of spending by group. slices: [{label, value, color}] */
function hearthDonut(slices) {
  var total = slices.reduce(function (a, s) { return a + s.value; }, 0);
  if (total <= 0) return '<p class="muted">No spending recorded yet.</p>';
  var r = 62, cx = 80, cy = 80, circ = 2 * Math.PI * r, offset = 0;
  var parts = "";
  slices.forEach(function (s) {
    var frac = s.value / total;
    var len = frac * circ;
    parts += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + s.color +
      '" stroke-width="26" stroke-dasharray="' + len.toFixed(1) + " " + (circ - len).toFixed(1) +
      '" stroke-dashoffset="' + (-offset).toFixed(1) + '" transform="rotate(-90 ' + cx + " " + cy + ')"></circle>';
    offset += len;
  });
  var legend = slices.map(function (s) {
    var pct = Math.round((s.value / total) * 100);
    return '<span><span class="swatch" style="background:' + s.color + '"></span>' +
      hearthEsc(s.label) + " — $" + Math.round(s.value).toLocaleString("en-US") + " (" + pct + "%)</span>";
  }).join("");
  return '<div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap">' +
    '<svg viewBox="0 0 160 160" width="160" height="160" role="img" aria-label="Spending by group">' + parts +
    '<text x="80" y="76" text-anchor="middle" font-size="15" font-weight="700" fill="#0a3636">$' +
    Math.round(total).toLocaleString("en-US") + '</text>' +
    '<text x="80" y="94" text-anchor="middle" font-size="10" fill="#63736e">spent</text></svg>' +
    '<div class="legend" style="flex-direction:column;gap:7px;margin-top:0">' + legend + "</div></div>";
}

/* Grouped bars: income vs spending per month. rows: [{month, income, spent}] */
function hearthMonthBars(rows) {
  var w = 640, h = 240, padL = 46, padB = 30, padT = 14;
  var max = 0;
  rows.forEach(function (r) { max = Math.max(max, r.income, r.spent); });
  max = Math.ceil(max / 1000) * 1000;
  var plotW = w - padL - 10, plotH = h - padB - padT;
  var slot = plotW / rows.length, bw = Math.min(26, slot / 3);
  var out = '<svg viewBox="0 0 ' + w + " " + h + '" width="100%" role="img" aria-label="Income versus spending by month" style="min-width:520px">';
  for (var g = 0; g <= 4; g++) {
    var val = (max / 4) * g;
    var y = padT + plotH - (val / max) * plotH;
    out += '<line x1="' + padL + '" y1="' + y + '" x2="' + (w - 10) + '" y2="' + y + '" stroke="#e6ddd0" stroke-width="1"></line>' +
      '<text x="' + (padL - 6) + '" y="' + (y + 4) + '" text-anchor="end" font-size="10" fill="#63736e">$' +
      (val / 1000).toFixed(val % 1000 === 0 ? 0 : 1) + "k</text>";
  }
  rows.forEach(function (r, i) {
    var cx = padL + slot * i + slot / 2;
    var hi = (r.income / max) * plotH, hs = (r.spent / max) * plotH;
    out += '<rect x="' + (cx - bw - 2) + '" y="' + (padT + plotH - hi) + '" width="' + bw + '" height="' + hi + '" rx="3" fill="#0f4c4c"></rect>' +
      '<rect x="' + (cx + 2) + '" y="' + (padT + plotH - hs) + '" width="' + bw + '" height="' + hs + '" rx="3" fill="#f4a259"></rect>' +
      '<text x="' + cx + '" y="' + (h - 10) + '" text-anchor="middle" font-size="10.5" fill="#63736e">' + hearthEsc(r.month) + "</text>";
  });
  out += "</svg>";
  out += '<div class="legend"><span><span class="swatch" style="background:#0f4c4c"></span>Income</span>' +
    '<span><span class="swatch" style="background:#f4a259"></span>Spending</span></div>';
  return out;
}
