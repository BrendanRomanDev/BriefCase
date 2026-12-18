// BriefCase options page logic.

const $url = document.getElementById("sidecarUrl");
const $token = document.getElementById("authToken");
const $save = document.getElementById("save");
const $test = document.getElementById("test");
const $status = document.getElementById("status");
const $themeSelect = document.getElementById("themeSelect");
const $themeSwatches = document.getElementById("themeSwatches");

function setStatus(text, kind) {
  $status.textContent = text;
  $status.className = `status ${kind || "info"}`;
}

async function load() {
  const { url, token } = await getSidecarConfig();
  $url.value = url;
  $token.value = token;

  await initThemeSelector();
}

async function save() {
  const sidecarUrl = $url.value.trim() || DEFAULT_SIDECAR_URL;
  const authToken = $token.value.trim();
  if (!authToken) {
    setStatus("Auth token is required.", "err");
    return;
  }
  try {
    await saveSidecarConfig({ sidecarUrl, authToken });
  } catch (err) {
    setStatus(err.message, "err");
    return;
  }
  setStatus("Saved.", "ok");
}

async function testConnection() {
  setStatus("Testing...", "info");
  const sidecarUrl = $url.value.trim() || DEFAULT_SIDECAR_URL;
  if (!isLoopbackSidecarUrl(sidecarUrl)) {
    setStatus("Sidecar URL must be a loopback address (127.0.0.1 / localhost).", "err");
    return;
  }
  try {
    const r = await fetch(`${sidecarUrl}/health`);
    if (!r.ok) {
      setStatus(`Health check HTTP ${r.status}`, "err");
      return;
    }
    const data = await r.json();
    setStatus(
      `Sidecar ${data.version} — ${data.pending_count} pending in queue.`,
      "ok"
    );
  } catch (err) {
    setStatus(
      `Can't reach sidecar at ${sidecarUrl}: ${err.message || err}`,
      "err"
    );
  }
}

// ---- Theme selector ----

async function initThemeSelector() {
  const api = window.BriefCaseTheme;
  if (!api) return;

  // Populate the dropdown.
  $themeSelect.innerHTML = "";
  for (const t of api.THEMES) {
    const opt = document.createElement("option");
    opt.value = t.id;
    opt.textContent = t.label;
    $themeSelect.appendChild(opt);
  }

  // Set initial value to whichever theme is currently active.
  const current = await api.getCurrentTheme();
  $themeSelect.value = current;
  refreshSwatches();

  // Live preview on change.
  $themeSelect.addEventListener("change", async (e) => {
    await api.setTheme(e.target.value);
    refreshSwatches();
  });
}

function refreshSwatches() {
  // Read the current computed values so swatches reflect the active theme.
  const cs = getComputedStyle(document.documentElement);
  const colors = ["--bg", "--pane", "--ink", "--accent"].map((v) =>
    cs.getPropertyValue(v).trim()
  );
  $themeSwatches.innerHTML = "";
  for (const c of colors) {
    const s = document.createElement("div");
    s.className = "swatch";
    s.style.background = c;
    $themeSwatches.appendChild(s);
  }
}

$save.addEventListener("click", save);
$test.addEventListener("click", testConnection);
load();
