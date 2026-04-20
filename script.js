/* ══════════════════════════════════════════
   BANKER'S ALGORITHM SIMULATOR — script.js
   Implements: Need, Available, safety check,
   all safe sequences via backtracking
══════════════════════════════════════════ */

/* ── STATE ── */
let P = 0,
  R = 0;
let total = [],
  alloc = [],
  maxMat = [],
  need = [],
  avail = [];

/* ── HELPERS ── */
const el = (id) => document.getElementById(id);
const clamp = (v, mn, mx) => Math.min(mx, Math.max(mn, v));

function showErr(id, msg) {
  const e = el(id);
  e.textContent = msg;
  e.classList.add("show");
  setTimeout(() => e.classList.remove("show"), 4000);
}

/* ══════════════════════════════════════════
   STEP 1 — BUILD TOTAL RESOURCE ROW
══════════════════════════════════════════ */
function buildTotalRow() {
  const r = clamp(parseInt(el("numR").value) || 3, 1, 6);
  const div = el("totalRow");
  const defaults = [10, 5, 7, 8, 6, 4];
  div.innerHTML = "";

  for (let j = 0; j < r; j++) {
    const d = document.createElement("div");
    d.className = "resource-field";
    d.innerHTML = `
      <div class="field-label">R${j + 1}</div>
      <input type="number" id="tot${j}" min="1" max="99" value="${defaults[j] || 8}">`;
    div.appendChild(d);
  }
}

/* ══════════════════════════════════════════
   STEP 1 — BUILD MATRIX INPUT TABLES
══════════════════════════════════════════ */
function buildMatrixInput(prefix, p, r) {
  let html = `<table class="mat"><thead><tr><th>Process</th>`;
  for (let j = 0; j < r; j++) html += `<th>R${j + 1}</th>`;
  html += `</tr></thead><tbody>`;

  for (let i = 0; i < p; i++) {
    html += `<tr><td>P${i + 1}</td>`;
    for (let j = 0; j < r; j++)
      html += `<td><input type="number" id="${prefix}${i}_${j}" min="0" max="99" value="0"></td>`;
    html += `</tr>`;
  }
  return html + "</tbody></table>";
}

function buildMatrices() {
  P = clamp(parseInt(el("numP").value) || 5, 1, 8);
  R = clamp(parseInt(el("numR").value) || 3, 1, 6);
  total = [];

  for (let j = 0; j < R; j++) total.push(parseInt(el("tot" + j).value) || 10);

  el("allocTable").innerHTML = buildMatrixInput("a", P, R);
  el("maxTable").innerHTML = buildMatrixInput("m", P, R);
  el("step2Wrap").style.display = "block";
  el("step3Wrap").style.display = "none";

  // Live stat strip — partial update
  el("s-procs").textContent = P;
  el("s-res").textContent = R;
  el("s-seqs").textContent = "—";
  el("s-state").textContent = "—";

  setTimeout(
    () =>
      el("step2Wrap").scrollIntoView({ behavior: "smooth", block: "nearest" }),
    100,
  );
}

/* ══════════════════════════════════════════
   STEP 2 — READ MATRICES FROM DOM
══════════════════════════════════════════ */
function readMatrix(prefix) {
  const m = [];
  for (let i = 0; i < P; i++) {
    m.push([]);
    for (let j = 0; j < R; j++)
      m[i].push(parseInt(el(prefix + i + "_" + j).value) || 0);
  }
  return m;
}

/* ══════════════════════════════════════════
   COMPUTE — NEED MATRIX
   Need[i][j] = Max[i][j] - Allocation[i][j]
══════════════════════════════════════════ */
function computeNeed() {
  need = [];
  for (let i = 0; i < P; i++) {
    need.push([]);
    for (let j = 0; j < R; j++) need[i].push(maxMat[i][j] - alloc[i][j]);
  }
}

/* ══════════════════════════════════════════
   COMPUTE — AVAILABLE VECTOR
   Available[j] = Total[j] - Σ Allocation[i][j]
══════════════════════════════════════════ */
function computeAvail() {
  avail = [];
  for (let j = 0; j < R; j++) {
    let s = 0;
    for (let i = 0; i < P; i++) s += alloc[i][j];
    avail.push(total[j] - s);
  }
}

/* ══════════════════════════════════════════
   FIND ALL SAFE SEQUENCES — backtracking
   Tries every eligible process at each step,
   backtracks on dead ends, records every
   complete permutation that finishes all P.
══════════════════════════════════════════ */
function findAllSafe(work, finished, current, results) {
  if (current.length === P) {
    results.push([...current]);
    return;
  }

  for (let i = 0; i < P; i++) {
    if (!finished[i]) {
      // Check if Need[i] <= Work (available)
      let ok = true;
      for (let j = 0; j < R; j++)
        if (need[i][j] > work[j]) {
          ok = false;
          break;
        }

      if (ok) {
        // Tentatively allocate: process i runs and releases
        const prevWork = [...work];
        for (let j = 0; j < R; j++) work[j] += alloc[i][j];
        finished[i] = true;
        current.push(i + 1);

        findAllSafe(work, finished, current, results);

        // Backtrack
        for (let j = 0; j < R; j++) work[j] = prevWork[j];
        finished[i] = false;
        current.pop();
      }
    }
  }
}

/* ══════════════════════════════════════════
   RENDER — READ-ONLY MATRIX TABLE
══════════════════════════════════════════ */
function renderReadonlyMatrix(mat, highlightNeg = false) {
  let html = `<table class="mat"><thead><tr><th>Process</th>`;
  for (let j = 0; j < R; j++) html += `<th>R${j + 1}</th>`;
  html += `</tr></thead><tbody>`;

  for (let i = 0; i < mat.length; i++) {
    html += `<tr><td>P${i + 1}</td>`;
    for (let j = 0; j < R; j++) {
      const v = mat[i][j];
      const style =
        highlightNeg && v < 0 ? "color:var(--red);font-weight:600" : "";
      html += `<td style="${style}">${v}</td>`;
    }
    html += `</tr>`;
  }
  return html + "</tbody></table>";
}

/* ══════════════════════════════════════════
   RENDER — AVAILABLE RESOURCE CHIPS
══════════════════════════════════════════ */
function availChips(av, small = false) {
  return av
    .map(
      (v, j) => `
    <div class="avail-chip" style="${small ? "padding:5px 10px" : ""}">
      <div class="avail-chip-label">R${j + 1}</div>
      <div class="avail-chip-val ${v < 0 ? "neg" : ""}" style="${small ? "font-size:14px" : ""}">${v}</div>
    </div>`,
    )
    .join("");
}

/* ══════════════════════════════════════════
   SIMULATE — STEP-BY-STEP FOR ONE SEQUENCE
══════════════════════════════════════════ */
function simulateSeq(seq) {
  const steps = [];
  const work = [...avail];

  for (let s = 0; s < seq.length; s++) {
    const pi = seq[s] - 1;
    const before = [...work];
    for (let j = 0; j < R; j++) work[j] += alloc[pi][j];
    steps.push({ p: seq[s], need: [...need[pi]], before, after: [...work] });
  }
  return steps;
}

/* ══════════════════════════════════════════
   RENDER — ONE COLLAPSIBLE SEQUENCE CARD
══════════════════════════════════════════ */
function renderSeqCard(seq, idx) {
  const steps = simulateSeq(seq);
  const pathHTML = seq
    .map((p) => `<span class="p-pill">P${p}</span>`)
    .join(
      `<span style="color:var(--text3);font-size:11px;padding:0 2px">→</span>`,
    );

  const stepRows = steps
    .map(
      (st, si) => `
    <tr>
      <td style="color:var(--text3)">${si + 1}</td>
      <td><span class="p-pill">P${st.p}</span></td>
      <td class="vec">(${st.need.join(", ")})</td>
      <td class="vec">(${st.before.join(", ")})</td>
      <td class="check">✓</td>
      <td class="vec-hi">(${st.after.join(", ")})</td>
    </tr>`,
    )
    .join("");

  const finalAv = steps[steps.length - 1].after;

  return `
  <div class="seq-card slide-down" style="animation-delay:${idx * 0.04}s">
    <div class="seq-header" onclick="toggleSeq(this)">
      <div class="seq-idx">${idx + 1}</div>
      <div class="seq-path">${pathHTML}</div>
      <span class="seq-tag safe">safe</span>
      <div class="seq-arrow ${idx === 0 ? "open" : ""}">▼</div>
    </div>
    <div class="seq-body ${idx === 0 ? "open" : ""}">
      <div style="margin-bottom:1rem;display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <span style="font-size:11px;font-family:var(--mono);color:var(--text3)">SEQUENCE:</span>
        ${pathHTML}
      </div>
      <div class="matrix-scroll">
        <table class="step-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Process</th>
              <th>Need</th>
              <th>Available (before)</th>
              <th></th>
              <th>Available (after)</th>
            </tr>
          </thead>
          <tbody>${stepRows}</tbody>
        </table>
      </div>
      <div style="margin-top:1rem;padding-top:1rem;border-top:1px solid var(--border)">
        <div style="font-size:11px;color:var(--text3);font-family:var(--mono);margin-bottom:8px">
          FINAL AVAILABLE AFTER ALL PROCESSES COMPLETE:
        </div>
        <div class="avail-strip">${availChips(finalAv, true)}</div>
      </div>
    </div>
  </div>`;
}

/* ── Toggle collapse/expand for sequence cards ── */
function toggleSeq(header) {
  const body = header.nextElementSibling;
  const arrow = header.querySelector(".seq-arrow");
  const open = body.classList.toggle("open");
  arrow.classList.toggle("open", open);
}

/* ══════════════════════════════════════════
   MAIN — RUN ALGORITHM
══════════════════════════════════════════ */
function runAlgorithm() {
  alloc = readMatrix("a");
  maxMat = readMatrix("m");

  // Validate: allocation must not exceed maximum
  for (let i = 0; i < P; i++)
    for (let j = 0; j < R; j++)
      if (alloc[i][j] > maxMat[i][j]) {
        showErr(
          "matErr",
          `Error: P${i + 1} R${j + 1} — allocation (${alloc[i][j]}) exceeds maximum (${maxMat[i][j]})`,
        );
        return;
      }

  computeNeed();
  computeAvail();

  const negAvail = avail.some((v) => v < 0);
  const results = [];
  if (!negAvail) findAllSafe([...avail], new Array(P).fill(false), [], results);

  /* ── Update live stat strip ── */
  el("s-procs").textContent = P;
  el("s-res").textContent = R;
  el("s-seqs").textContent = results.length;
  el("s-state").innerHTML =
    results.length > 0
      ? `<span style="color:var(--green)">SAFE</span>`
      : `<span style="color:var(--red)">UNSAFE</span>`;

  /* ── Metric cards ── */
  const totalAvailUnits = avail.reduce((a, v) => a + Math.max(0, v), 0);
  el("metricRow").innerHTML = `
    <div class="metric">
      <div class="metric-val" style="color:var(--purple)">${P}</div>
      <div class="metric-lbl">Processes</div>
    </div>
    <div class="metric">
      <div class="metric-val" style="color:var(--blue)">${R}</div>
      <div class="metric-lbl">Resource Types</div>
    </div>
    <div class="metric">
      <div class="metric-val" style="color:var(--green)">${totalAvailUnits}</div>
      <div class="metric-lbl">Available Units</div>
    </div>
    <div class="metric">
      <div class="metric-val" style="color:${results.length > 0 ? "var(--green)" : "var(--red)"}">${results.length}</div>
      <div class="metric-lbl">Safe Sequences</div>
    </div>`;

  /* ── Status banner ── */
  el("statusBanner").innerHTML =
    results.length > 0
      ? `<div class="status-banner safe fade-in">
        <div class="status-icon">✓</div>
        <div>
          <div class="status-text" style="color:var(--green)">System is in a SAFE state</div>
          <div class="status-sub">Found ${results.length} valid safe sequence${results.length > 1 ? "s" : ""}
            — expand any card below to view step-by-step simulation</div>
        </div>
      </div>`
      : `<div class="status-banner danger fade-in">
        <div class="status-icon" style="color:var(--red)">✕</div>
        <div>
          <div class="status-text" style="color:var(--red)">DEADLOCK — System is NOT in a safe state</div>
          <div class="status-sub">${
            negAvail
              ? "Total allocation exceeds total resources for one or more resource types."
              : "No process sequence can satisfy all resource requirements."
          }</div>
        </div>
      </div>`;

  /* ── Computed matrices grid ── */
  el("computedGrid").innerHTML = `
    <div class="card fade-in">
      <div class="mat-card-title">Need Matrix</div>
      <div class="matrix-scroll">${renderReadonlyMatrix(need, true)}</div>
    </div>
    <div class="card fade-in" style="animation-delay:0.05s">
      <div class="mat-card-title">Allocation</div>
      <div class="matrix-scroll">${renderReadonlyMatrix(alloc)}</div>
    </div>
    <div class="card fade-in" style="animation-delay:0.1s">
      <div class="mat-card-title">Available</div>
      <div style="margin-top:8px"><div class="avail-strip">${availChips(avail)}</div></div>
      ${
        negAvail
          ? `<div style="margin-top:10px;font-size:12px;color:var(--red);font-family:var(--mono)">
             ⚠ Negative available — check allocations</div>`
          : ""
      }
      <div style="margin-top:1.25rem;padding-top:1rem;border-top:1px solid var(--border)">
        <div style="font-size:10px;color:var(--text3);font-family:var(--mono);margin-bottom:6px">
          FORMULA: Available[j] = Total[j] − Σ Allocation[i][j]
        </div>
        ${total
          .map((t, j) => {
            const sum = alloc.reduce((a, r) => a + r[j], 0);
            return `<div style="font-size:11px;font-family:var(--mono);color:var(--text2);margin-top:3px">
            R${j + 1}: ${t} − ${sum} =
            <span style="color:${avail[j] < 0 ? "var(--red)" : "var(--green)"}">${avail[j]}</span>
          </div>`;
          })
          .join("")}
      </div>
    </div>`;

  /* ── All safe sequences ── */
  if (results.length > 0) {
    el("seqWrap").innerHTML = `
      <div class="section-head" style="margin-top:2rem">
        <div class="section-num">04</div>
        <div class="section-title-txt">// all_safe_sequences (${results.length} found)</div>
        <div class="section-sep"></div>
      </div>
      <div id="seqList">
        ${results.map((seq, i) => renderSeqCard(seq, i)).join("")}
      </div>`;
  } else {
    el("seqWrap").innerHTML = "";
  }

  el("step3Wrap").style.display = "block";
  setTimeout(
    () =>
      el("step3Wrap").scrollIntoView({ behavior: "smooth", block: "nearest" }),
    100,
  );
}

/* ══════════════════════════════════════════
   LOAD CLASSIC TEXTBOOK EXAMPLE
   5 processes, 3 resources: A=10, B=5, C=7
══════════════════════════════════════════ */
function loadExample() {
  el("numP").value = 5;
  el("numR").value = 3;
  buildTotalRow();

  setTimeout(() => {
    [10, 5, 7].forEach((v, j) => {
      const t = el("tot" + j);
      if (t) t.value = v;
    });
    buildMatrices();

    setTimeout(() => {
      const al = [
        [0, 1, 0],
        [2, 0, 0],
        [3, 0, 2],
        [2, 1, 1],
        [0, 0, 2],
      ];
      const mx = [
        [7, 5, 3],
        [3, 2, 2],
        [9, 0, 2],
        [2, 2, 2],
        [4, 3, 3],
      ];

      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 3; j++) {
          const ea = el("a" + i + "_" + j);
          if (ea) ea.value = al[i][j];
          const em = el("m" + i + "_" + j);
          if (em) em.value = mx[i][j];
        }
    }, 80);
  }, 30);
}

/* ══════════════════════════════════════════
   RESET — clear results and go to top
══════════════════════════════════════════ */
function resetAll() {
  el("step2Wrap").style.display = "none";
  el("step3Wrap").style.display = "none";
  el("s-procs").textContent = "—";
  el("s-res").textContent = "—";
  el("s-seqs").textContent = "—";
  el("s-state").textContent = "—";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ══════════════════════════════════════════
   INIT
══════════════════════════════════════════ */
document.addEventListener("DOMContentLoaded", buildTotalRow);
