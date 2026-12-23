import { initHero3D } from "./hero-3d.js";

const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ==================== CORNER MENU ====================
function initCornerMenu() {
  const trigger = document.getElementById("nav-trigger");
  const popover = document.getElementById("nav-popover");
  if (!trigger || !popover) return;

  function setOpen(open) {
    trigger.setAttribute("aria-expanded", String(open));
    popover.dataset.open = String(open);
  }

  trigger.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = popover.dataset.open === "true";
    setOpen(!isOpen);
  });

  popover.querySelectorAll("a").forEach((a) => {
    a.addEventListener("click", () => setOpen(false));
  });

  document.addEventListener("click", (e) => {
    if (!popover.contains(e.target) && e.target !== trigger) {
      setOpen(false);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setOpen(false);
  });
}

// ==================== COPY BUTTONS & HERO INSTALL TABS ====================
const INSTALL_SNIPPETS = {
  build: {
    plain: "git clone https://github.com/wired-layer-co-labs/uv-blood && cd uv-blood && blood build --release uv.main -o bin/uv",
    html: `<span class="hl-dim">$</span> git clone <span class="hl-red">https://github.com/wired-layer-co-labs/uv-blood</span> &amp;&amp; cd uv-blood &amp;&amp; blood build --release uv.main -o bin/uv`,
  },
  test: {
    plain: "blood check src/ && blood test src/resolver_tests.blood && ./bin/uv --version",
    html: `<span class="hl-dim">$</span> blood check src/ &amp;&amp; blood test src/resolver_tests.blood &amp;&amp; <span class="hl-red">./bin/uv --version</span>`,
  },
  agent: {
    plain: "Clone https://github.com/wired-layer-co-labs/uv-blood, build bin/uv with Blood 0.0.20, and run uv init + uv add requests.",
    html: `Clone <span class="hl-red">https://github.com/wired-layer-co-labs/uv-blood</span>, build <span class="hl-red">bin/uv</span> with Blood 0.0.20, and run uv init + uv add requests.`,
  },
};

function bindCopyButton(btn, getText) {
  let timer = 0;
  btn.addEventListener("click", async () => {
    const text = typeof getText === "function" ? getText() : getText;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    btn.dataset.copied = "true";
    const lbl = btn.querySelector(".bs-copy-label");
    if (lbl) lbl.textContent = "copied";
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      delete btn.dataset.copied;
      if (lbl) lbl.textContent = "copy";
    }, 1500);
  });
}

function initInstallBox() {
  const tabs = document.querySelectorAll("[data-install-tab]");
  const codeEl = document.getElementById("hero-cmd-code");
  const copyBtn = document.getElementById("hero-cmd-copy");
  if (!codeEl || !copyBtn) return;

  let activeKey = "build";

  function selectTab(key) {
    activeKey = key;
    const item = INSTALL_SNIPPETS[key];
    if (!item) return;
    codeEl.innerHTML = item.html;
    tabs.forEach((t) => {
      t.setAttribute("aria-selected", String(t.dataset.installTab === key));
    });
  }

  tabs.forEach((t) => {
    t.addEventListener("click", () => selectTab(t.dataset.installTab));
  });

  bindCopyButton(copyBtn, () => INSTALL_SNIPPETS[activeKey].plain);
  selectTab("build");

  document.querySelectorAll("[data-copy-text]").forEach((btn) => {
    bindCopyButton(btn, btn.dataset.copyText);
  });
}

// ==================== EXPRESSIVE BENCHMARKS ====================
const FALLBACK_BENCH = {
  generated_at: "2026-12-23T18:04:38Z",
  commit: "0030cbf",
  environment: {
    cpu: "AMD Ryzen 7 3700U with Radeon Vega Mobile Gfx",
    cores: 8,
    os: "Linux 7.3.9-arch1-1 (x86_64)",
    python: "Python 3.14.10",
    blood_compiler: "blood 0.0.20 (#46d1449e)",
    real_uv: "uv 0.13.6 (x86_64-unknown-linux-gnu)",
    build_flags: "blood build --release uv.main",
  },
  binary_size: { blood_bytes: 4089446, real_bytes: 37780000, blood_mb: 3.9, real_mb: 36.03, ratio: 9.24 },
  self_build: { blood_check_ms: 58230, blood_build_release_ms: 195000 },
  codebase: { prod_files: 25, test_files: 20, total_files: 45, prod_loc: 8200, test_loc: 5600, total_loc: 13800, test_cases: 240, unsafe_blocks: 0 },
  memory_rss: [],
  benchmarks: [],
  methodology: "Measured locally in isolated scratch directories.",
};

function formatMs(ms) {
  if (ms >= 1000) return `${(ms / 1000).toFixed(2)} s`;
  if (ms >= 100) return `${ms.toFixed(1)} ms`;
  return `${ms.toFixed(2)} ms`;
}

function formatMb(mb) {
  return `${mb.toFixed(2)} MB`;
}

function animateCounter(el, target, suffix, decimals = 1) {
  if (REDUCED_MOTION) {
    el.textContent = `${target.toFixed(decimals)}${suffix}`;
    return;
  }
  const dur = 850;
  const start = performance.now();
  function step(now) {
    const t = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = `${(target * eased).toFixed(decimals)}${suffix}`;
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

async function initBenchmarks() {
  let data = FALLBACK_BENCH;
  try {
    const res = await fetch("./assets/benchmarks.json");
    if (res.ok) data = await res.json();
  } catch {
    // Fallback when opened via file://
  }

  const tabs = document.querySelectorAll("[data-bench-tab]");
  const scaleBtns = document.querySelectorAll("[data-scale]");
  const viewBtns = document.querySelectorAll("[data-view]");
  const controlsWrap = document.getElementById("bm-controls");
  const legendWrap = document.getElementById("bm-legend");
  const kpiStrip = document.getElementById("bm-kpi-strip");
  const rowsWrap = document.getElementById("bm-rows");
  const chartWrap = document.getElementById("bm-chart-wrap");
  const rawTableWrap = document.getElementById("bm-raw-table-wrap");
  const inspectorEl = document.getElementById("bm-inspector");
  const footprintWrap = document.getElementById("bm-footprint-wrap");
  const railNote = document.getElementById("bm-rail-note");
  const envBar = document.getElementById("bm-env-bar");
  const methEl = document.getElementById("bm-methodology");

  let activeCat = "startup";
  let activeScale = "linear";
  let activeView = "chart";

  // 1. Populate dynamic Headline KPI strip directly from measured JSON
  if (kpiStrip && data.benchmarks.length > 0) {
    const bestBench = [...data.benchmarks].sort((a, b) => b.ratio - a.ratio)[0];
    const helpBench = data.benchmarks.find((b) => b.id === "help-flag") || bestBench;
    const bestRss = data.memory_rss && data.memory_rss.length > 0
      ? [...data.memory_rss].sort((a, b) => b.ratio - a.ratio)[0]
      : null;
    const binRatio = data.binary_size ? data.binary_size.ratio : 9.2;

    const kpis = [
      {
        val: bestBench.ratio,
        suffix: "×",
        dec: 1,
        label: "peak cli speedup",
        sub: `${bestBench.label}: ${formatMs(bestBench.blood_ms)} vs ${formatMs(bestBench.real_ms)}`,
      },
      {
        val: helpBench.ratio,
        suffix: "×",
        dec: 1,
        label: "faster cold help",
        sub: `uv --help: ${formatMs(helpBench.blood_ms)} vs ${formatMs(helpBench.real_ms)}`,
      },
      {
        val: binRatio,
        suffix: "×",
        dec: 1,
        label: "smaller binary",
        sub: `${data.binary_size.blood_mb.toFixed(2)} MB vs ${data.binary_size.real_mb.toFixed(2)} MB`,
      },
      bestRss
        ? {
            val: bestRss.ratio,
            suffix: "×",
            dec: 1,
            label: "lower peak rss",
            sub: `${bestRss.label}: ${bestRss.blood_mb.toFixed(1)} MB vs ${bestRss.real_mb.toFixed(1)} MB`,
          }
        : {
            val: 0,
            suffix: "",
            dec: 0,
            label: "unsafe blocks",
            sub: `${data.codebase?.total_loc?.toLocaleString() || ""} LOC pure Blood`,
          },
    ];

    kpiStrip.innerHTML = kpis
      .map(
        (k, i) => `
      <div class="bm-kpi">
        <div class="bm-kpi-val" data-kpi-idx="${i}">${k.val.toFixed(k.dec)}${k.suffix}</div>
        <div class="bm-kpi-label">${k.label}</div>
        <div class="bm-kpi-sub">${k.sub}</div>
      </div>`
      )
      .join("");

    let kpiAnimated = false;
    const kpiIo = new IntersectionObserver(
      (entries) => {
        if (!kpiAnimated && entries[0]?.isIntersecting) {
          kpiAnimated = true;
          kpis.forEach((k, i) => {
            const el = kpiStrip.querySelector(`[data-kpi-idx="${i}"]`);
            if (el) animateCounter(el, k.val, k.suffix, k.dec);
          });
          kpiIo.disconnect();
        }
      },
      { threshold: 0.01, rootMargin: "0px 0px 80px 0px" }
    );
    kpiIo.observe(kpiStrip);
  }

  // 2. Environment & Methodology bar
  if (envBar && data.environment) {
    const e = data.environment;
    const bloodVer = e.blood_compiler.replace(/^blood\s+/i, "").split(" ")[0] || "0.0.20";
    const realVer = e.real_uv.split(" (")[0];
    const pyVer = e.python.replace(/^Python\s+/i, "");
    envBar.innerHTML = `
      <span><strong>CPU</strong> ${e.cpu}</span>
      <span><strong>OS</strong> ${e.os}</span>
      <span><strong>Blood</strong> ${bloodVer}</span>
      <span><strong>Commit</strong> ${data.commit || "main"}</span>
      <span><strong>Baseline</strong> ${realVer}</span>
      <span><strong>Python</strong> ${pyVer}</span>
      <span><strong>Measured</strong> ${data.generated_at.slice(0, 10)}</span>
    `;
  }
  if (methEl && data.methodology) {
    methEl.textContent = data.methodology;
  }

  // 3. Footprint & Codebase Panel
  if (footprintWrap && data.binary_size) {
    const s = data.binary_size;
    const cb = data.codebase || {};
    const sb = data.self_build || {};
    const checkSec = sb.blood_check_ms ? `${(sb.blood_check_ms / 1000).toFixed(1)}s` : "n/a";
    const buildSec = sb.blood_build_release_ms ? `${(sb.blood_build_release_ms / 1000).toFixed(1)}s` : "n/a";
    footprintWrap.innerHTML = `
      <div class="bm-footprint">
        <div class="bm-size-card accent">
          <div class="bm-size-kicker">uv-blood (--release)</div>
          <div class="bm-size-val">${s.blood_mb.toFixed(2)} MB</div>
          <div class="bm-size-meta">${s.blood_bytes.toLocaleString()} bytes · ${s.ratio.toFixed(1)}× smaller · Blood 0.0.20 native x86_64</div>
        </div>
        <div class="bm-size-card">
          <div class="bm-size-kicker">uv 0.13.6 (upstream Rust)</div>
          <div class="bm-size-val">${s.real_mb.toFixed(2)} MB</div>
          <div class="bm-size-meta">${s.real_bytes.toLocaleString()} bytes · x86_64-unknown-linux-gnu</div>
        </div>
      </div>
      <div class="bm-codebase-grid">
        <div class="bm-cb-card">
          <div class="bm-cb-val">${(cb.total_loc || 0).toLocaleString()}</div>
          <div class="bm-cb-label">pure Blood LOC (${cb.prod_files || 0} src + ${cb.test_files || 0} test files)</div>
        </div>
        <div class="bm-cb-card">
          <div class="bm-cb-val">${cb.test_cases || 0}</div>
          <div class="bm-cb-label">unit &amp; E2E tests in src/*_tests.blood</div>
        </div>
        <div class="bm-cb-card">
          <div class="bm-cb-val">${cb.unsafe_blocks ?? 0}</div>
          <div class="bm-cb-label">unsafe blocks across src/</div>
        </div>
        <div class="bm-cb-card">
          <div class="bm-cb-val">${checkSec}</div>
          <div class="bm-cb-label">blood check src/ · release build ${buildSec}</div>
        </div>
      </div>
    `;
  }

  function scalePct(val, maxVal) {
    if (maxVal <= 0) return 5;
    if (activeScale === "log") {
      const lv = Math.log10(Math.max(0.5, val) + 1);
      const lm = Math.log10(Math.max(0.5, maxVal) + 1);
      return Math.max(5, Math.min(100, (lv / lm) * 100));
    }
    return Math.max(3, Math.min(100, (val / maxVal) * 100));
  }

  function showInspector(item, isRss = false) {
    if (!inspectorEl) return;
    if (isRss) {
      const delta = item.blood_kb <= item.real_kb
        ? `${item.ratio.toFixed(2)}× less RAM than uv 0.13.6`
        : `${(item.blood_kb / item.real_kb).toFixed(2)}× more RAM than uv 0.13.6`;
      inspectorEl.innerHTML = `
        <span class="bm-insp-kicker">peak rss</span>
        <span class="bm-insp-cmd">${item.label}</span>
        <span>uv-blood: <strong>${item.blood_mb.toFixed(2)} MB</strong> (${item.blood_kb.toLocaleString()} KB)</span>
        <span>uv 0.13.6: <strong>${item.real_mb.toFixed(2)} MB</strong> (${item.real_kb.toLocaleString()} KB)</span>
        <span>${delta} · ${item.runs} runs via /usr/bin/time -v</span>
      `;
      return;
    }
    inspectorEl.innerHTML = `
      <span class="bm-insp-kicker">cmd</span>
      <span class="bm-insp-cmd">$ ${item.command}</span>
      <span>uv-blood: <strong>${formatMs(item.blood_ms)}</strong> (p95 ${formatMs(item.blood_p95_ms)}, min ${formatMs(item.blood_min_ms)}, max ${formatMs(item.blood_max_ms)})</span>
      <span>uv 0.13.6: <strong>${formatMs(item.real_ms)}</strong> (p95 ${formatMs(item.real_p95_ms)})</span>
      <span>${item.runs} runs</span>
      ${item.note ? `<span class="bm-insp-note">${item.note}</span>` : ""}
    `;
  }

  function updateRailNote(cat) {
    if (!railNote) return;
    const byCat = data.benchmarks.filter((b) => b.category === cat);
    if (cat === "startup" && byCat.length) {
      const top = [...byCat].sort((a, b) => b.ratio - a.ratio)[0];
      railNote.innerHTML = `<span class="bs-stamp">${top.ratio.toFixed(1)}×</span> faster on <code>${top.label}</code> (${formatMs(top.blood_ms)} vs ${formatMs(top.real_ms)}) with zero GC or interpreter warmup.`;
    } else if (cat === "project" && byCat.length) {
      const top = [...byCat].sort((a, b) => b.ratio - a.ratio)[0];
      railNote.innerHTML = `<span class="bs-stamp">${top.ratio.toFixed(1)}×</span> faster on <code>${top.label}</code> across real lockfiles, TOML manifests, and <code>.venv</code> metadata scans.`;
    } else if (cat === "resolve" && byCat.length) {
      const audit = byCat.find((b) => b.id === "sync-audit") || byCat[0];
      railNote.innerHTML = `<span class="bs-stamp">${audit.ratio.toFixed(1)}×</span> faster on synced <code>uv sync --offline</code> audits. Upstream Rust <code>uv</code> still leads on cold resolution and native venv creation (captioned per row).`;
    } else if (cat === "memory" && data.memory_rss?.length) {
      const top = [...data.memory_rss].sort((a, b) => b.ratio - a.ratio)[0];
      railNote.innerHTML = `<span class="bs-stamp">${top.ratio.toFixed(1)}×</span> lower peak resident memory on <code>${top.label}</code> (${top.blood_mb.toFixed(1)} MB vs ${top.real_mb.toFixed(1)} MB) measured via <code>/usr/bin/time -v</code>.`;
    } else if (cat === "footprint" && data.binary_size) {
      railNote.innerHTML = `<span class="bs-stamp">${data.binary_size.ratio.toFixed(1)}×</span> smaller release executable: <code>${data.binary_size.blood_mb.toFixed(2)} MB</code> native Blood binary vs <code>${data.binary_size.real_mb.toFixed(2)} MB</code> for upstream Rust uv.`;
    }
  }

  function render() {
    tabs.forEach((t) => t.setAttribute("aria-selected", String(t.dataset.benchTab === activeCat)));
    scaleBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.scale === activeScale)));
    viewBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === activeView)));
    updateRailNote(activeCat);

    const isFootprint = activeCat === "footprint";
    controlsWrap.hidden = isFootprint;
    legendWrap.hidden = isFootprint || activeView === "table";
    footprintWrap.hidden = !isFootprint;
    inspectorEl.hidden = isFootprint;

    if (isFootprint) {
      chartWrap.hidden = true;
      rawTableWrap.hidden = true;
      return;
    }

    const isRss = activeCat === "memory";
    const items = isRss
      ? (data.memory_rss || [])
      : data.benchmarks.filter((b) => b.category === activeCat);

    if (activeView === "table") {
      chartWrap.hidden = true;
      rawTableWrap.hidden = false;
      if (isRss) {
        rawTableWrap.innerHTML = `
          <table class="bm-raw-table">
            <thead>
              <tr><th>command</th><th>runs</th><th>uv-blood RSS</th><th>uv 0.13.6 RSS</th><th>delta</th></tr>
            </thead>
            <tbody>
              ${items
                .map((it) => {
                  const win = it.blood_kb <= it.real_kb;
                  const d = win ? `${it.ratio.toFixed(2)}× less` : `${(it.blood_kb / it.real_kb).toFixed(2)}× more`;
                  return `<tr>
                    <td>${it.label}</td>
                    <td>${it.runs}</td>
                    <td class="col-blood">${formatMb(it.blood_mb)}</td>
                    <td>${formatMb(it.real_mb)}</td>
                    <td class="${win ? "col-win" : ""}">${d}</td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>`;
      } else {
        rawTableWrap.innerHTML = `
          <table class="bm-raw-table">
            <thead>
              <tr><th>command</th><th>runs</th><th>uv-blood med</th><th>uv-blood p95</th><th>uv 0.13.6 med</th><th>uv 0.13.6 p95</th><th>delta</th></tr>
            </thead>
            <tbody>
              ${items
                .map((it) => {
                  const win = it.blood_ms <= it.real_ms;
                  const d = win ? `${it.ratio.toFixed(2)}× faster` : `${(it.blood_ms / it.real_ms).toFixed(1)}× slower`;
                  return `<tr>
                    <td>${it.label}</td>
                    <td>${it.runs}</td>
                    <td class="col-blood">${formatMs(it.blood_ms)}</td>
                    <td>${formatMs(it.blood_p95_ms)}</td>
                    <td>${formatMs(it.real_ms)}</td>
                    <td>${formatMs(it.real_p95_ms)}</td>
                    <td class="${win ? "col-win" : ""}">${d}</td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>`;
      }
      if (items[0]) showInspector(items[0], isRss);
      return;
    }

    chartWrap.hidden = false;
    rawTableWrap.hidden = true;
    rowsWrap.innerHTML = "";

    const maxVal = items.reduce(
      (acc, it) => Math.max(acc, isRss ? Math.max(it.blood_mb, it.real_mb) : Math.max(it.blood_ms, it.real_ms)),
      1
    );

    items.forEach((item, idx) => {
      const bVal = isRss ? item.blood_mb : item.blood_ms;
      const rVal = isRss ? item.real_mb : item.real_ms;
      const win = bVal <= rVal;
      const bPct = scalePct(bVal, maxVal);
      const rPct = scalePct(rVal, maxVal);
      const badgeText = isRss
        ? (win ? `${item.ratio.toFixed(2)}× less RAM` : `${(bVal / rVal).toFixed(2)}× more`)
        : (win ? `${item.ratio.toFixed(2)}× faster` : `${(bVal / rVal).toFixed(1)}× slower`);
      const subText = isRss
        ? `${item.runs} runs · /usr/bin/time -v`
        : `${item.detail} · ${item.runs} runs`;
      const miniRight = isRss
        ? `${item.blood_kb.toLocaleString()} KB`
        : `p95 ${formatMs(item.blood_p95_ms)}`;

      const row = document.createElement("div");
      row.className = "bm-row";
      row.tabIndex = 0;
      row.setAttribute("role", "button");
      row.setAttribute("aria-label", `${item.label}: uv-blood ${isRss ? formatMb(bVal) : formatMs(bVal)} vs uv 0.13.6 ${isRss ? formatMb(rVal) : formatMs(rVal)}`);
      row.innerHTML = `
        <div class="bm-label-wrap">
          <span class="bm-label">${item.label}</span>
          <span class="bm-sub">${subText}</span>
        </div>
        <div class="bm-pair" aria-hidden="true">
          <div class="bm-lane">
            <div class="bm-lane-track">
              <div class="bm-lane-fill bm-lane-fill-blood" style="width:${bPct.toFixed(1)}%" data-slower="${!win}"></div>
            </div>
            <span class="bm-lane-val bm-lane-val-blood">${isRss ? formatMb(bVal) : formatMs(bVal)}</span>
          </div>
          <div class="bm-lane">
            <div class="bm-lane-track">
              <div class="bm-lane-fill bm-lane-fill-real" style="width:${rPct.toFixed(1)}%"></div>
            </div>
            <span class="bm-lane-val bm-lane-val-real">${isRss ? formatMb(rVal) : formatMs(rVal)}</span>
          </div>
        </div>
        <div class="bm-delta-col">
          <span class="bm-badge" data-win="${win}">${badgeText}</span>
          <span class="bm-p95-mini">${miniRight}</span>
        </div>
      `;

      const activate = () => {
        rowsWrap.querySelectorAll(".bm-row").forEach((r) => delete r.dataset.active);
        row.dataset.active = "true";
        showInspector(item, isRss);
      };
      row.addEventListener("mouseenter", activate);
      row.addEventListener("focus", activate);
      row.addEventListener("click", activate);

      rowsWrap.appendChild(row);
      if (idx === 0) activate();

      if (REDUCED_MOTION) {
        row.dataset.drawn = "true";
      } else {
        window.setTimeout(() => {
          row.dataset.drawn = "true";
        }, 40 + idx * 45);
      }
    });
  }

  tabs.forEach((t) => t.addEventListener("click", () => { activeCat = t.dataset.benchTab; render(); }));
  scaleBtns.forEach((b) => b.addEventListener("click", () => { activeScale = b.dataset.scale; render(); }));
  viewBtns.forEach((b) => b.addEventListener("click", () => { activeView = b.dataset.view; render(); }));

  render();
}

// ==================== INTERACTIVE TERMINAL DEMO ====================
const TERMINAL_SCENES = {
  workflow: {
    title: "uv-blood: init + add + run (real PyPI)",
    copy: "uv init demo && cd demo && uv add requests six && uv run python -c 'import requests; print(requests.__version__)'",
    lines: [
      { kind: "cmd", text: "uv init demo && cd demo" },
      { kind: "dim", text: "Initialized project `demo` at `/workspace/demo`" },
      { kind: "cmd", text: "uv add requests six" },
      { kind: "dim", text: "Updated `/workspace/demo/pyproject.toml` (+2 dependencies)" },
      { kind: "dim", text: "Resolved 6 packages" },
      { kind: "dim", text: "Using CPython 3.14.10" },
      { kind: "dim", text: "Creating virtual environment at: /workspace/demo/.venv" },
      { kind: "ok", text: "Synced environment (+6 installed, -0 removed)" },
      { kind: "cmd", text: "uv run python -c \"import requests, six; print(requests.__version__, six.__version__)\"" },
      { kind: "accent", text: "2.34.2 1.17.0" },
    ],
  },
  pep723: {
    title: "uv-blood: PEP 723 inline script metadata",
    copy: "uv run report.py",
    lines: [
      { kind: "cmd", text: "cat report.py" },
      { kind: "dim", text: "# /// script" },
      { kind: "dim", text: "# requires-python = \">=3.10\"" },
      { kind: "dim", text: "# dependencies = [\"six>=1.16\", \"idna>=3.0\"]" },
      { kind: "dim", text: "# ///" },
      { kind: "ok", text: "import six, idna; print(\"pep723-ok:\", six.__version__, idna.__version__)" },
      { kind: "cmd", text: "uv run report.py" },
      { kind: "accent", text: "pep723-ok: 1.17.0 3.22" },
    ],
  },
  tree: {
    title: "uv-blood: dependency tree & hashed export",
    copy: "uv tree && uv export --format requirements-txt",
    lines: [
      { kind: "cmd", text: "uv tree" },
      { kind: "ok", text: "demo v0.1.0" },
      { kind: "ok", text: "├── six v1.17.0" },
      { kind: "ok", text: "└── requests v2.34.2" },
      { kind: "dim", text: "    ├── certifi v2026.11.20" },
      { kind: "dim", text: "    ├── charset-normalizer v3.5.3" },
      { kind: "dim", text: "    ├── idna v3.22" },
      { kind: "dim", text: "    └── urllib3 v2.8.1" },
      { kind: "cmd", text: "uv export --format requirements-txt | head -n 6" },
      { kind: "dim", text: "# This file was autogenerated by uv via the following command:" },
      { kind: "dim", text: "#    uv export" },
      { kind: "ok", text: "-e ." },
      { kind: "ok", text: "certifi==2026.11.20 \\" },
      { kind: "dim", text: "    --hash=sha256:7422df25243767b9877031a2248cb14d09ddac9beee846f4cef3d5c9191d488f" },
    ],
  },
  offline: {
    title: "uv-blood: offline lock & version bump",
    copy: "uv version --bump minor && uv lock --offline --check && uv sync --offline",
    lines: [
      { kind: "cmd", text: "uv version --bump minor" },
      { kind: "accent", text: "demo 0.1.0 => 0.2.0" },
      { kind: "cmd", text: "uv lock --offline" },
      { kind: "dim", text: "Resolved 6 packages" },
      { kind: "cmd", text: "uv sync --offline" },
      { kind: "ok", text: "Audited 6 package(s)" },
      { kind: "cmd", text: "uv --version" },
      { kind: "ok", text: "uv 0.13.6 (x86_64-unknown-linux-gnu)" },
    ],
  },
};

function initTerminalDemo() {
  const tabs = document.querySelectorAll("[data-term-tab]");
  const body = document.getElementById("term-body");
  const title = document.getElementById("term-title");
  const replayBtn = document.getElementById("term-replay");
  const copyBtn = document.getElementById("term-copy");
  if (!body) return;

  let activeKey = "workflow";
  let runToken = 0;

  function renderInstant(scene) {
    body.innerHTML = "";
    for (const line of scene.lines) {
      const div = document.createElement("div");
      if (line.kind === "cmd") {
        div.innerHTML = `<span class="t-prompt">$ </span><span class="t-cmd"></span>`;
        div.querySelector(".t-cmd").textContent = line.text;
      } else {
        const cls = line.kind === "dim" ? "t-dim" : line.kind === "accent" ? "t-accent" : "t-ok";
        div.innerHTML = `<span class="${cls}"></span>`;
        div.firstElementChild.textContent = line.text;
      }
      body.appendChild(div);
    }
    const prompt = document.createElement("div");
    prompt.innerHTML = `<span class="t-prompt">$ </span><span class="t-cursor" aria-hidden="true"></span>`;
    body.appendChild(prompt);
  }

  async function playScene(key) {
    activeKey = key;
    const token = ++runToken;
    const scene = TERMINAL_SCENES[key];
    if (!scene) return;

    tabs.forEach((t) => {
      t.setAttribute("aria-selected", String(t.dataset.termTab === key));
    });
    if (title) title.textContent = scene.title;

    if (REDUCED_MOTION) {
      renderInstant(scene);
      return;
    }

    body.innerHTML = "";
    const sleep = (ms) => new Promise((r) => window.setTimeout(r, ms));

    for (const line of scene.lines) {
      if (token !== runToken) return;
      const div = document.createElement("div");
      if (line.kind === "cmd") {
        div.innerHTML = `<span class="t-prompt">$ </span><span class="t-cmd"></span><span class="t-cursor" aria-hidden="true"></span>`;
        const cmdSpan = div.querySelector(".t-cmd");
        const cursor = div.querySelector(".t-cursor");
        body.appendChild(div);
        for (let i = 0; i < line.text.length; i++) {
          if (token !== runToken) return;
          cmdSpan.textContent += line.text[i];
          await sleep(16);
        }
        await sleep(110);
        cursor.remove();
      } else {
        const cls = line.kind === "dim" ? "t-dim" : line.kind === "accent" ? "t-accent" : "t-ok";
        div.innerHTML = `<span class="${cls}"></span>`;
        div.firstElementChild.textContent = line.text;
        body.appendChild(div);
        await sleep(55);
      }
      body.scrollTop = body.scrollHeight;
    }

    if (token !== runToken) return;
    const endLine = document.createElement("div");
    endLine.innerHTML = `<span class="t-prompt">$ </span><span class="t-cursor" aria-hidden="true"></span>`;
    body.appendChild(endLine);
  }

  tabs.forEach((t) => {
    t.addEventListener("click", () => playScene(t.dataset.termTab));
  });

  if (replayBtn) {
    replayBtn.addEventListener("click", () => playScene(activeKey));
  }

  if (copyBtn) {
    bindCopyButton(copyBtn, () => TERMINAL_SCENES[activeKey].copy);
  }

  // Start playback when terminal enters viewport
  let started = false;
  const io = new IntersectionObserver(
    (entries) => {
      if (!started && entries[0]?.isIntersecting) {
        started = true;
        playScene("workflow");
        io.disconnect();
      }
    },
    { threshold: 0.25 }
  );
  io.observe(body);
}

// ==================== ARCHITECTURE STACK INSPECTOR ====================
const ARCH_MODULES = {
  resolver: {
    file: "src/resolver.blood",
    ns: "uv.resolver",
    title: "Backtracking Dependency Resolver",
    desc: "DFS solver with MRV package selection, forward checking, PEP 658 metadata fetch with wheel fallback, prerelease policy, late extra expansion, mutual cycle breaking, and deterministic deps-first topological ordering.",
    effects: ["needs { http.Client, std.sys.Fs }", "fails { uv.Error }", "zero unsafe"],
    code: `<span class="kw">pub fn</span> resolve(
    reqs: Vec&lt;<span class="ty">uv.pep508.Requirement</span>&gt;,
    opts: <span class="ty">ResolveOptions</span>,
) -&gt; <span class="ty">Resolution</span>
    <span class="kw">needs</span> { <span class="ty">http.Client</span>, <span class="ty">std.sys.Fs</span> }
    <span class="kw">fails</span> { <span class="ty">uv.Error</span> }
{
    <span class="kw">let</span> v = opts.python_full_version
    <span class="kw">let</span> py = uv.pep440.Version.parse(v)?
    <span class="kw">let</span> env = uv.markers.linux_x86_64(v)
    <span class="kw">let</span> tags = uv.tags.supported_tags_host(v)
    <span class="cm">// Deterministic DFS over PEP 691 index</span>
    <span class="kw">match</span> solve(<span class="kw">move</span> state, <span class="kw">mut</span> cache, env, tags, py, opts)? {
        .Solved(s) =&gt; build_resolution(s),
        .Conflict(c) =&gt; <span class="kw">fail</span> uv.Error { message: c.message },
    }
}`,
  },
  index: {
    file: "src/index.blood",
    ns: "uv.index",
    title: "PEP 691 Simple Index & SHA-256 Cache",
    desc: "Native Blood HTTP/TLS client talking PEP 691 JSON (application/vnd.pypi.simple.v1+json) with PEP 658 .metadata fetches, atomic cache writes, offline cache replay, and SHA-256 wheel verification.",
    effects: ["needs { http.Client, std.sys.Fs }", "fails { uv.Error }", "std.crypto.sha256"],
    code: `<span class="kw">pub fn</span> fetch_package(
    index_url: str, name: str, cache_root: str, offline: bool,
) -&gt; <span class="ty">PackageIndex</span>
    <span class="kw">needs</span> { <span class="ty">http.Client</span>, <span class="ty">std.sys.Fs</span> }
    <span class="kw">fails</span> { <span class="ty">uv.Error</span> }

<span class="kw">pub fn</span> download_file(
    entry: <span class="ty">FileEntry</span>, cache_root: str, offline: bool,
) -&gt; str
    <span class="kw">needs</span> { <span class="ty">http.Client</span>, <span class="ty">std.sys.Fs</span> }
    <span class="kw">fails</span> { <span class="ty">uv.Error</span> }`,
  },
  install: {
    file: "src/install.blood",
    ns: "uv.install",
    title: "Safe Wheel Installer & RECORD Uninstaller",
    desc: "Extracts .whl ZIP archives directly into site-packages using Blood's bounded pkg/zip reader. Rejects path traversal, maps .data/{purelib,platlib,scripts,headers}, writes INSTALLER/REQUESTED/RECORD, and uninstalls cleanly.",
    effects: ["needs { std.sys.Fs }", "fails { uv.Error }", "pkg/zip bounded"],
    code: `<span class="kw">pub fn</span> install_wheel(
    venv: <span class="ty">uv.venv.Venv</span>, wheel_path: str, direct: bool,
) <span class="kw">needs</span> { <span class="ty">std.sys.Fs</span> } <span class="kw">fails</span> { <span class="ty">uv.Error</span> }

<span class="kw">pub fn</span> uninstall_dist(
    venv: <span class="ty">uv.venv.Venv</span>, name: str,
) <span class="kw">needs</span> { <span class="ty">std.sys.Fs</span> } <span class="kw">fails</span> { <span class="ty">uv.Error</span> }`,
  },
  pep440: {
    file: "src/pep440.blood",
    ns: "uv.pep440",
    title: "PEP 440 Versions & Specifiers",
    desc: "Complete epoch, release, prerelease (a/b/rc), post, dev, and local version parser with total std.Ord ordering, wildcard matching (==1.2.*), compatible release (~=), and resolver prerelease policy.",
    effects: ["pure (zero I/O)", "fails { uv.Error }", "impl std.Ord"],
    code: `<span class="kw">pub fn</span> Version.parse(text: str) -&gt; <span class="ty">Version</span> <span class="kw">fails</span> { <span class="ty">uv.Error</span> }
<span class="kw">pub fn</span> Specifiers.parse(text: str) -&gt; <span class="ty">Specifiers</span> <span class="kw">fails</span> { <span class="ty">uv.Error</span> }
<span class="kw">pub fn</span> Specifiers.contains_with_prereleases(
    specs: <span class="ty">Specifiers</span>, v: <span class="ty">Version</span>, allow: bool,
) -&gt; bool`,
  },
  project: {
    file: "src/project.blood",
    ns: "uv.project",
    title: "Comment-Preserving pyproject.toml & uv.lock",
    desc: "Discovers pyproject.toml up the directory tree, edits [project].dependencies and [dependency-groups].dev while preserving comments and formatting via pkg/toml, and renders uv-compatible lockfiles.",
    effects: ["needs { std.sys.Fs }", "fails { uv.Error }", "pkg/toml"],
    code: `<span class="kw">pub fn</span> find_project(start: str) -&gt; Option&lt;<span class="ty">Project</span>&gt;
    <span class="kw">needs</span> { <span class="ty">std.sys.Fs</span> } <span class="kw">fails</span> { <span class="ty">uv.Error</span> }

<span class="kw">pub fn</span> add_dependency_text(
    text: str, requirement: str,
) -&gt; str <span class="kw">fails</span> { <span class="ty">uv.Error</span> }

<span class="kw">pub fn</span> render_lockfile(l: <span class="ty">uv.lockfile.Lockfile</span>) -&gt; str`,
  },
  dispatch: {
    file: "src/main.blood",
    ns: "uv",
    title: "Effect-Injected CLI Entrypoint",
    desc: "Wires std.sys.Host and http.Client.Host once at the root; every command handler declares exact capabilities so the entire CLI can be tested deterministically under in-memory MemFs and Stub HTTP layers.",
    effects: ["provide { http.Client.Host }", "std.sys.Stdio / Env / Fs / Process"],
    code: `<span class="kw">pub fn</span> main() -&gt; u8 <span class="kw">needs</span> { <span class="ty">std.sys.Host</span> } {
    <span class="kw">provide</span> { <span class="ty">http.Client.Host</span> } {
        uv.dispatch(std.os.args())
    }
}`,
  },
};

function initArchInspector() {
  const buttons = document.querySelectorAll("[data-arch-key]");
  const titleEl = document.getElementById("arch-title");
  const nsEl = document.getElementById("arch-ns");
  const descEl = document.getElementById("arch-desc");
  const effectsEl = document.getElementById("arch-effects");
  const codeEl = document.getElementById("arch-code");
  if (!titleEl) return;

  function show(key) {
    const mod = ARCH_MODULES[key];
    if (!mod) return;
    buttons.forEach((b) => b.setAttribute("aria-selected", String(b.dataset.archKey === key)));
    titleEl.textContent = mod.title;
    nsEl.textContent = `${mod.ns} · ${mod.file}`;
    descEl.textContent = mod.desc;
    effectsEl.innerHTML = mod.effects.map((e) => `<span class="arch-effect-chip">${e}</span>`).join("");
    codeEl.innerHTML = mod.code;
  }

  buttons.forEach((b) => {
    b.addEventListener("click", () => show(b.dataset.archKey));
  });
  show("resolver");
}

// ==================== COMPATIBILITY MATRIX ====================
const COMPAT_ROWS = [
  { group: "project", cmd: "uv init [PATH]", status: "live", notes: "New directory, in-place, --bare, --lib, --name, --vcs none|git, --script (PEP 723), .python-version & pyproject.toml" },
  { group: "project", cmd: "uv add / remove", status: "live", notes: "Live PyPI wheels & PEP 517 sdists, --optional, --group, --editable local paths, transactional rollback, syncs .venv" },
  { group: "project", cmd: "uv lock", status: "live", notes: "PEP 691 + PEP 658 + PEP 517 sdist backtracking lockfile, rev-5 writer (passes real uv lock --locked), --check, --offline" },
  { group: "project", cmd: "uv sync", status: "live", notes: "Installs wheels & builds PEP 517 sdists into .venv, audits state, --offline, --frozen" },
  { group: "project", cmd: "uv run", status: "live", notes: "Project commands, --with ephemeral overlay (even outside projects), PEP 723 inline scripts, exit code passthrough" },
  { group: "project", cmd: "uv version", status: "live", notes: "Get, --short, set (strict PEP 440 validation), --bump major/minor/patch, --dry-run, --output-format json" },
  { group: "project", cmd: "uv tree", status: "live", notes: "ASCII & --format json dependency tree from uv.lock with --invert, --outdated, --prune, -d/--depth" },
  { group: "project", cmd: "uv export", status: "live", notes: "requirements-txt (with SHA-256 hashes), PEP 751 pylock.toml, and CycloneDX 1.5 JSON (--format)" },
  { group: "env", cmd: "uv venv [PATH]", status: "live", notes: "-p/--python, -c/--clear, --allow-existing, --prompt, --seed, --system-site-packages, --relocatable, --no-project, CACHEDIR.TAG" },
  { group: "system", cmd: "uv --version / self version / self update", status: "live", notes: "Matches uv 0.13.6 output format + real GitHub release update checker (--check)" },
  { group: "system", cmd: "uv generate-shell-completion", status: "live", notes: "bash, zsh, and fish completion script generation" },
  { group: "system", cmd: "uv.toml / --config-file / globals", status: "live", notes: "[[index]], find-links, no-index, --no-config, --directory, -q, --no-cache, --verbose, --color with CLI > env > config precedence" },
  { group: "pip", cmd: "uv pip compile / install / sync / list / freeze / show / tree / check / uninstall", status: "live", notes: "PEP 517 sdist builds, --find-links/--no-index, --generate-hashes, JSON list & pip tree, specifier-aware pip check" },
  { group: "pip", cmd: "uv python install / upgrade / uninstall / list / find / pin / dir / update-shell", status: "live", notes: "Managed CPython installs + system discovery with merged-/usr symlink deduplication, .python-version" },
  { group: "pip", cmd: "uv tool run / install / list / upgrade / uninstall / audit / dir + uvx", status: "live", notes: "Isolated tool venvs, OSV tool audit, entry_points.txt wrappers, uvx symlink & copy argv[0] dispatch" },
  { group: "pip", cmd: "uv cache dir / size / clean / prune", status: "live", notes: "Raw byte size default + -H human format, targeted package clean, wheel/sdist pruning" },
  { group: "system", cmd: "uv format / uv check / uv audit", status: "live", notes: "Auto-bootstraps ruff (format) and ty (check) on clean PATH; live OSV vulnerability audit + --offline exit 2" },
  { group: "system", cmd: "uv build / publish / auth / workspace", status: "live", notes: "Native pure-Python + custom PEP 517 backend fallback, publish reading dist metadata internals, auth, multi-member workspace" },
];

function initCompatMatrix() {
  const tabs = document.querySelectorAll("[data-compat-tab]");
  const tbody = document.getElementById("compat-tbody");
  if (!tbody) return;

  function render(filter) {
    tabs.forEach((t) => t.setAttribute("aria-selected", String(t.dataset.compatTab === filter)));
    const rows = filter === "all" ? COMPAT_ROWS : COMPAT_ROWS.filter((r) => r.group === filter);
    tbody.innerHTML = rows
      .map(
        (r) => `
      <tr>
        <td class="matrix-cmd">${r.cmd}</td>
        <td><span class="status-pill ${r.status === "live" ? "status-live" : "status-wip"}">${r.status === "live" ? "live" : "in progress"}</span></td>
        <td class="matrix-notes">${r.notes}</td>
      </tr>`
      )
      .join("");
  }

  tabs.forEach((t) => {
    t.addEventListener("click", () => render(t.dataset.compatTab));
  });
  render("all");
}

// ==================== SCROLL REVEALS ====================
function initReveals() {
  const els = document.querySelectorAll(".reveal");
  if (REDUCED_MOTION) {
    els.forEach((el) => (el.dataset.visible = "true"));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.dataset.visible = "true";
          io.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.01, rootMargin: "0px 0px 80px 0px" }
  );

  els.forEach((el) => io.observe(el));
}

// ==================== BOOT ====================
initHero3D(
  document.getElementById("hero-canvas"),
  document.getElementById("motion-toggle")
);
initCornerMenu();
initInstallBox();
initBenchmarks();
initTerminalDemo();
initArchInspector();
initCompatMatrix();
initReveals();
