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

// ==================== BENCHMARKS ====================
const FALLBACK_BENCH = {
  generated_at: "2026-12-23T18:04:38Z",
  environment: {
    cpu: "AMD Ryzen 7 3700U with Radeon Vega Mobile Gfx",
    cores: 8,
    os: "Linux 7.3.9-arch1-1 (x86_64)",
    python: "Python 3.14.10",
    blood_compiler: "blood 0.0.20 (#46d1449e)",
    real_uv: "uv 0.13.6 (x86_64-unknown-linux-gnu)",
    build_flags: "blood build --release uv.main",
  },
  binary_size: {
    blood_bytes: 3774874,
    real_bytes: 37780000,
    blood_mb: 3.6,
    real_mb: 36.03,
    ratio: 10.0,
  },
  benchmarks: [
    { category: "startup", id: "version-flag", label: "uv --version", detail: "cold process startup & exit", blood_ms: 4.27, real_ms: 15.5, runs: 30, ratio: 3.63 },
    { category: "startup", id: "help-flag", label: "uv --help", detail: "root CLI help render", blood_ms: 2.75, real_ms: 19.56, runs: 30, ratio: 7.11 },
    { category: "startup", id: "self-version", label: "uv self version", detail: "subcommand dispatch + version", blood_ms: 6.25, real_ms: 21.27, runs: 30, ratio: 3.4 },
    { category: "startup", id: "completion", label: "generate-shell-completion", detail: "bash completion script output", blood_ms: 3.44, real_ms: 37.79, runs: 25, ratio: 10.99 },
    { category: "project", id: "version-read", label: "uv version --short", detail: "discover & parse pyproject.toml", blood_ms: 7.48, real_ms: 20.67, runs: 25, ratio: 2.76 },
    { category: "project", id: "version-bump", label: "uv version --bump patch --dry-run", detail: "PEP 440 parse & bump", blood_ms: 7.86, real_ms: 20.79, runs: 25, ratio: 2.65 },
    { category: "project", id: "tree", label: "uv tree", detail: "render 6-package dependency tree", blood_ms: 7.49, real_ms: 25.86, runs: 20, ratio: 3.45 },
    { category: "project", id: "export", label: "uv export --format requirements-txt", detail: "export locked deps + sha256 hashes", blood_ms: 11.55, real_ms: 22.73, runs: 20, ratio: 1.97 },
    { category: "project", id: "init", label: "uv init <dir>", detail: "scaffold new pyproject.toml project", blood_ms: 54.43, real_ms: 33.53, runs: 15, ratio: 0.62 },
    { category: "resolve", id: "sync-noop", label: "uv sync --offline (audit)", detail: "verify synced 6-pkg .venv", blood_ms: 7.01, real_ms: 21.97, runs: 15, ratio: 3.13 },
    { category: "resolve", id: "lock-offline", label: "uv lock --offline (6 pkgs)", detail: "resolve six + requests from warm cache", blood_ms: 123.31, real_ms: 28.26, runs: 15, ratio: 0.23 },
    { category: "resolve", id: "lock-check", label: "uv lock --check", detail: "verify lockfile matches pyproject", blood_ms: 127.56, real_ms: 24.46, runs: 15, ratio: 0.19 },
    { category: "resolve", id: "sync-fresh", label: "uv sync --offline (fresh .venv)", detail: "create .venv + extract 6 wheels (python -m venv)", blood_ms: 4084.24, real_ms: 48.72, runs: 5, ratio: 0.01 },
  ],
  methodology: "Measured locally on idle scratch directories with isolated UV_CACHE_DIR, NO_COLOR=1, UV_NO_PROGRESS=1. Warmup iterations discarded; reported values are medians of repeated subprocess runs via Python time.perf_counter(). Real PyPI packages (six + requests + transitive deps = 6 packages) pre-cached before offline resolve/sync runs.",
};

const BENCH_RAIL_NOTES = {
  startup: {
    stamp: "7.11×",
    text: "faster than uv 0.13.6 on <code>uv --help</code> and <code>3.63×</code> faster on cold startup, with zero GC warmup.",
  },
  project: {
    stamp: "3.45×",
    text: "faster on <code>uv tree</code> and <code>2.76×</code> faster on <code>uv version --short</code> over real lockfiles and TOML manifests.",
  },
  resolve: {
    stamp: "3.13×",
    text: "faster on synced <code>uv sync --offline</code> audits. Fresh <code>.venv</code> creation still shells out to <code>python -m venv</code>; native venv scaffolding is next.",
  },
  footprint: {
    stamp: "10.0×",
    text: "smaller release binary on disk: <code>3.60 MB</code> native Blood binary vs <code>36.03 MB</code> for upstream Rust uv 0.13.6.",
  },
};

function formatMs(ms) {
  if (ms >= 1000) return `${(ms / 1000).toFixed(2)} s`;
  if (ms >= 100) return `${ms.toFixed(1)} ms`;
  return `${ms.toFixed(2)} ms`;
}

async function initBenchmarks() {
  let data = FALLBACK_BENCH;
  try {
    const res = await fetch("./assets/benchmarks.json");
    if (res.ok) data = await res.json();
  } catch {
    // Use inline verified fallback when opened via file://
  }

  const tabs = document.querySelectorAll("[data-bench-tab]");
  const rowsWrap = document.getElementById("bm-rows");
  const tableWrap = document.getElementById("bm-table-wrap");
  const footprintWrap = document.getElementById("bm-footprint-wrap");
  const railNote = document.getElementById("bm-rail-note");
  const envBar = document.getElementById("bm-env-bar");
  const methEl = document.getElementById("bm-methodology");

  if (envBar && data.environment) {
    const e = data.environment;
    const bloodVer = e.blood_compiler.replace(/^blood\s+/i, "").split(" ")[0] || "0.0.20";
    const realVer = e.real_uv.split(" (")[0];
    const pyVer = e.python.replace(/^Python\s+/i, "");
    envBar.innerHTML = `
      <span><strong>CPU</strong> ${e.cpu}</span>
      <span><strong>OS</strong> ${e.os}</span>
      <span><strong>Blood</strong> ${bloodVer}</span>
      <span><strong>Baseline</strong> ${realVer}</span>
      <span><strong>Python</strong> ${pyVer}</span>
      <span><strong>Measured</strong> ${data.generated_at.slice(0, 10)}</span>
    `;
  }

  if (methEl && data.methodology) {
    methEl.textContent = data.methodology;
  }

  if (footprintWrap && data.binary_size) {
    const s = data.binary_size;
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
    `;
  }

  function renderCategory(cat) {
    tabs.forEach((t) => {
      t.setAttribute("aria-selected", String(t.dataset.benchTab === cat));
    });

    if (railNote && BENCH_RAIL_NOTES[cat]) {
      const note = BENCH_RAIL_NOTES[cat];
      railNote.innerHTML = `<span class="bs-stamp">${note.stamp}</span> ${note.text}`;
    }

    if (cat === "footprint") {
      tableWrap.hidden = true;
      footprintWrap.hidden = false;
      return;
    }

    tableWrap.hidden = false;
    footprintWrap.hidden = true;

    const items = data.benchmarks.filter((b) => b.category === cat);
    rowsWrap.innerHTML = "";

    items.forEach((item, idx) => {
      const win = item.blood_ms <= item.real_ms;
      const pct = win
        ? Math.max(4, Math.min(100, (item.blood_ms / item.real_ms) * 100))
        : 100;
      const ratioText = win
        ? `${item.ratio.toFixed(2)}× faster`
        : `${(item.blood_ms / item.real_ms).toFixed(1)}× slower`;

      const row = document.createElement("div");
      row.className = "bm-row";
      row.innerHTML = `
        <div class="bm-label-wrap">
          <span class="bm-label">${item.label}</span>
          <span class="bm-sub">${item.detail} (${item.runs} runs)</span>
        </div>
        <div class="bm-track bm-hide-sm" aria-hidden="true">
          <div class="bm-bar" style="width:${pct.toFixed(1)}%" data-slower="${!win}"></div>
        </div>
        <div class="bm-ratio bm-hide-sm" data-win="${win}">${ratioText}</div>
        <div class="bm-num bm-num-blood">${formatMs(item.blood_ms)}</div>
        <div class="bm-num bm-num-real">${formatMs(item.real_ms)}</div>
      `;
      rowsWrap.appendChild(row);

      if (REDUCED_MOTION) {
        row.dataset.drawn = "true";
      } else {
        window.setTimeout(() => {
          row.dataset.drawn = "true";
        }, 45 + idx * 55);
      }
    });
  }

  tabs.forEach((t) => {
    t.addEventListener("click", () => renderCategory(t.dataset.benchTab));
  });

  renderCategory("startup");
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
  { group: "project", cmd: "uv init [PATH]", status: "live", notes: "New directory, in-place, --bare, --lib, --name, .python-version & pyproject.toml" },
  { group: "project", cmd: "uv add / remove", status: "live", notes: "Resolves live PyPI, updates [project].dependencies & [dependency-groups].dev, syncs .venv" },
  { group: "project", cmd: "uv lock", status: "live", notes: "PEP 691 + PEP 658 backtracking lockfile generation, --check, --offline" },
  { group: "project", cmd: "uv sync", status: "live", notes: "Installs & uninstalls wheels into .venv, audits state, --offline, --frozen" },
  { group: "project", cmd: "uv run", status: "live", notes: "Project commands, --with ephemeral deps, PEP 723 inline script metadata, exit code passthrough" },
  { group: "project", cmd: "uv version", status: "live", notes: "Get, --short, set, --bump major/minor/patch, --dry-run, --output-format json" },
  { group: "project", cmd: "uv tree", status: "live", notes: "Deterministic ASCII dependency tree rendered directly from uv.lock" },
  { group: "project", cmd: "uv export", status: "live", notes: "requirements-txt with SHA-256 hashes, --no-hashes, -o FILE" },
  { group: "env", cmd: "uv venv [PATH]", status: "live", notes: "Creates .venv or custom path, honors -p/--python, --clear, pyvenv.cfg" },
  { group: "system", cmd: "uv --version / self version", status: "live", notes: "Matches uv 0.13.6 output format (x86_64-unknown-linux-gnu)" },
  { group: "system", cmd: "uv generate-shell-completion", status: "live", notes: "bash, zsh, and fish completion script generation" },
  { group: "system", cmd: "uv --directory / --project / --offline", status: "live", notes: "Global flags + UV_CACHE_DIR, UV_OFFLINE, UV_PYTHON environment variables" },
  { group: "pip", cmd: "uv pip compile / install / sync / list / freeze / show / uninstall", status: "wip", notes: "Core resolver, index, and wheel installer ready; CLI handler wiring in progress" },
  { group: "pip", cmd: "uv python list / find / pin / dir", status: "wip", notes: "Python discovery in uv.venv ready; CLI subcommand wiring in progress" },
  { group: "pip", cmd: "uv tool run / install / list / uninstall", status: "wip", notes: "Isolated tool environment runner in progress" },
  { group: "pip", cmd: "uv cache dir / size / clean / prune", status: "wip", notes: "uv.cache engine complete and unit-tested; CLI subcommand wiring in progress" },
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
    { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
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
