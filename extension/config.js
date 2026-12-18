// BriefCase sidecar config, shared by the service worker (via importScripts)
// and the options page (via <script>).
//
// The extension only ever talks to a sidecar on the local machine. The URL is
// user-editable (to allow a non-default port), but anything that isn't a
// loopback address is rejected here, so the extension can't be pointed at a
// remote host.
//
// The auth token lives in chrome.storage.local (this device only), not
// chrome.storage.sync, so it never leaves the machine.

const DEFAULT_SIDECAR_URL = "http://127.0.0.1:8989";

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]"]);

function isLoopbackSidecarUrl(value) {
  try {
    const { protocol, hostname } = new URL(value);
    return protocol === "http:" && LOOPBACK_HOSTS.has(hostname);
  } catch (_e) {
    return false;
  }
}

// One-time move of settings from chrome.storage.sync (older versions) into
// chrome.storage.local, then clear them from sync.
async function migrateSidecarConfigFromSync() {
  const local = await chrome.storage.local.get(["sidecarUrl", "authToken"]);
  if (local.authToken) return;
  const synced = await chrome.storage.sync.get(["sidecarUrl", "authToken"]);
  if (!synced.authToken) return;
  await chrome.storage.local.set({
    sidecarUrl: synced.sidecarUrl || DEFAULT_SIDECAR_URL,
    authToken: synced.authToken,
  });
  await chrome.storage.sync.remove(["sidecarUrl", "authToken"]);
}

async function getSidecarConfig() {
  await migrateSidecarConfigFromSync();
  const { sidecarUrl, authToken } = await chrome.storage.local.get([
    "sidecarUrl",
    "authToken",
  ]);
  const url = isLoopbackSidecarUrl(sidecarUrl) ? sidecarUrl : DEFAULT_SIDECAR_URL;
  return { url, token: authToken || "" };
}

async function saveSidecarConfig({ sidecarUrl, authToken }) {
  if (!isLoopbackSidecarUrl(sidecarUrl)) {
    throw new Error("Sidecar URL must be http://127.0.0.1, http://localhost, or http://[::1].");
  }
  await chrome.storage.local.set({ sidecarUrl, authToken });
}
