/**
 * Boyle-Mariotte Simulator
 * p * V = const  (isothermal process for an ideal gas)
 */

(function () {
  'use strict';

  // ── State ──────────────────────────────────────────────────────────────────
  let pv = 5.0;   // p · V constant (bar·L), initial: p=1 bar, V=5 L
  let V  = 5.0;   // current volume  (L)

  const V_MIN = 1.0;
  const V_MAX = 10.0;

  // Derived
  const p = () => pv / V;

  // ── DOM refs ───────────────────────────────────────────────────────────────
  const volumeSlider    = document.getElementById('volumeSlider');
  const volumeValue     = document.getElementById('volumeValue');
  const volDisplay      = document.getElementById('volDisplay');
  const pressDisplay    = document.getElementById('pressDisplay');
  const pvDisplay       = document.getElementById('pvDisplay');
  const cylinderLabel   = document.getElementById('cylinderLabel');
  const pressureLabel   = document.getElementById('pressureLabel');
  const gasVolume       = document.getElementById('gasVolume');
  const pistonEl        = document.getElementById('piston');
  const pressureArrows  = document.getElementById('pressureArrows');
  const p1Input         = document.getElementById('p1Input');
  const v1Input         = document.getElementById('v1Input');
  const setStateBtn     = document.getElementById('setStateBtn');
  const canvas          = document.getElementById('pvCanvas');
  const ctx             = canvas.getContext('2d');

  // ── Update UI ──────────────────────────────────────────────────────────────
  function updateUI() {
    const pressure = p();

    // Text displays
    volumeValue.textContent   = V.toFixed(1) + ' L';
    volDisplay.textContent    = V.toFixed(2) + ' L';
    pressDisplay.textContent  = pressure.toFixed(3) + ' bar';
    pvDisplay.textContent     = pv.toFixed(3) + ' bar·L';
    cylinderLabel.textContent = 'V = ' + V.toFixed(1) + ' L';
    pressureLabel.textContent = 'p = ' + pressure.toFixed(2) + ' bar';

    updateCylinder(V, V_MIN, V_MAX);
    updateArrows(pressure);
    drawDiagram();
  }

  function updateCylinder(vol, vMin, vMax) {
    const cylHeight = 120; // px (matches CSS)
    const pistonH   = 16;  // px
    const fraction  = (vol - vMin) / (vMax - vMin);   // 0 (min) → 1 (max)
    const gasH      = Math.round(fraction * (cylHeight - pistonH));
    const pistonBot = gasH;

    gasVolume.style.height = gasH + 'px';
    pistonEl.style.bottom  = gasH + 'px';
  }

  function updateArrows(pressure) {
    // Show 1–8 arrows proportional to pressure relative to the pv constant
    const refPressure = pv / ((V_MAX + V_MIN) / 2);  // pressure at mid-volume
    const count = Math.max(1, Math.min(8, Math.round((pressure / refPressure) * 3)));

    pressureArrows.innerHTML = '';
    for (let i = 0; i < count; i++) {
      const span = document.createElement('span');
      span.className = 'arrow';
      span.textContent = '↑';
      span.style.color = pressureColor(pressure);
      span.style.opacity = String(0.5 + (i / count) * 0.5);
      pressureArrows.appendChild(span);
    }
  }

  function pressureColor(press) {
    const low  = pv / V_MAX;
    const high = pv / V_MIN;
    const t    = Math.min(1, (press - low) / (high - low));
    // Interpolate accent → accent2 (blue → red)
    const r = Math.round(79  + t * (232 - 79));
    const g = Math.round(142 + t * (93  - 142));
    const b = Math.round(247 + t * (117 - 247));
    return `rgb(${r},${g},${b})`;
  }

  // ── PV Diagram ─────────────────────────────────────────────────────────────
  function drawDiagram() {
    const W = canvas.width;
    const H = canvas.height;
    const pad = { top: 30, right: 30, bottom: 50, left: 55 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top  - pad.bottom;

    ctx.clearRect(0, 0, W, H);

    // Background
    ctx.fillStyle = '#0a0c14';
    ctx.fillRect(0, 0, W, H);

    // Grid
    ctx.strokeStyle = '#1e2236';
    ctx.lineWidth = 1;
    const vStep = 1;
    for (let v = V_MIN; v <= V_MAX; v += vStep) {
      const x = pad.left + ((v - V_MIN) / (V_MAX - V_MIN)) * plotW;
      ctx.beginPath();
      ctx.moveTo(x, pad.top);
      ctx.lineTo(x, pad.top + plotH);
      ctx.stroke();
    }

    const pMax = pv / V_MIN;
    const pMin = pv / V_MAX;
    const pStep = (pMax - pMin) / 5;
    for (let pr = pMin; pr <= pMax + 0.01; pr += pStep) {
      const y = pad.top + plotH - ((pr - pMin) / (pMax - pMin)) * plotH;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + plotW, y);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#3a3e55';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + plotH);
    ctx.lineTo(pad.left + plotW, pad.top + plotH);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#8892a4';
    ctx.font = '13px Courier New';
    ctx.textAlign = 'center';
    ctx.fillText('Volumen V (L)', pad.left + plotW / 2, H - 8);

    ctx.save();
    ctx.translate(14, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Druck p (bar)', 0, 0);
    ctx.restore();

    // Tick labels – V axis
    ctx.textAlign = 'center';
    ctx.font = '11px Courier New';
    for (let v = V_MIN; v <= V_MAX; v += 2) {
      const x = pad.left + ((v - V_MIN) / (V_MAX - V_MIN)) * plotW;
      ctx.fillStyle = '#8892a4';
      ctx.fillText(v, x, pad.top + plotH + 18);
    }

    // Tick labels – p axis
    ctx.textAlign = 'right';
    const nTicks = 5;
    for (let i = 0; i <= nTicks; i++) {
      const pr = pMin + i * (pMax - pMin) / nTicks;
      const y  = pad.top + plotH - (i / nTicks) * plotH;
      ctx.fillStyle = '#8892a4';
      ctx.fillText(pr.toFixed(2), pad.left - 6, y + 4);
    }

    // Isotherme curve (pV = pv)
    ctx.beginPath();
    ctx.strokeStyle = '#4f8ef7';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([]);
    let first = true;
    const steps = 200;
    for (let i = 0; i <= steps; i++) {
      const v  = V_MIN + (i / steps) * (V_MAX - V_MIN);
      const pr = pv / v;
      const x  = pad.left + ((v  - V_MIN) / (V_MAX - V_MIN)) * plotW;
      const y  = pad.top  + plotH - ((pr - pMin) / (pMax - pMin)) * plotH;
      if (first) { ctx.moveTo(x, y); first = false; }
      else        ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Current state dot
    const cx = pad.left + ((V  - V_MIN) / (V_MAX - V_MIN)) * plotW;
    const cy = pad.top  + plotH - ((p() - pMin) / (pMax - pMin)) * plotH;

    // Dashed guide lines to axes
    ctx.strokeStyle = 'rgba(232,93,117,0.35)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, pad.top + plotH);
    ctx.moveTo(cx, cy);
    ctx.lineTo(pad.left, cy);
    ctx.stroke();
    ctx.setLineDash([]);

    // Dot
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#e85d75';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Dot label
    ctx.fillStyle = '#e85d75';
    ctx.font = 'bold 11px Courier New';
    ctx.textAlign = 'left';
    const lblX = cx + 10;
    const lblY = cy - 8;
    ctx.fillText(`(${V.toFixed(1)} L, ${p().toFixed(2)} bar)`, lblX, lblY);

    // "p·V = ..." label
    ctx.fillStyle = '#50c878';
    ctx.font = 'bold 12px Courier New';
    ctx.textAlign = 'right';
    ctx.fillText(`p·V = ${pv.toFixed(2)} bar·L`, W - pad.right, pad.top + 14);
  }

  // ── Event handlers ─────────────────────────────────────────────────────────
  volumeSlider.addEventListener('input', () => {
    V = parseFloat(volumeSlider.value);
    updateUI();
  });

  setStateBtn.addEventListener('click', () => {
    const p1 = parseFloat(p1Input.value);
    const v1 = parseFloat(v1Input.value);
    if (!isFinite(p1) || !isFinite(v1) || p1 <= 0 || v1 <= 0) {
      alert('Bitte gültige positive Werte eingeben.');
      return;
    }
    pv = p1 * v1;
    V  = Math.max(V_MIN, Math.min(V_MAX, v1));
    volumeSlider.value = String(V);
    updateUI();
  });

  // ── Init ───────────────────────────────────────────────────────────────────
  updateUI();
})();
