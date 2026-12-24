import {
  classifyGpcSupport,
  disabledByHost,
  isHostDisabled,
  normalizeHost,
} from "./core.js";
import {
  applyTheme,
  errorText,
  localizeDocument,
  msg,
  nextTheme,
  sendMessage,
  themeLabel,
} from "./ui.js";

localizeDocument();

const elements = Object.fromEntries(
  [
    "summary",
    "theme",
    "global-toggle",
    "unsupported",
    "site-content",
    "domain",
    "site-toggle",
    "site-detail",
    "header-status",
    "dom-status",
    "reload",
    "health", "native", "rules", "scripts", "access", "signal-note", "reload-all", "recheck",
    "resource-details",
    "resource-count",
    "resource-list",
    "support-status",
    "support-date",
    "error",
    "options",
  ].map((id) => [id, document.getElementById(id)]),
);

let activeTab;
let state;
let pageSnapshot;

void initialize().catch(showError);

elements["global-toggle"].addEventListener("change", event => {
  void mutate({ type: "set-global", enabled: event.target.checked });
});

elements["site-toggle"].addEventListener("change", event => {
  void mutate({ type: "set-host", host: state.host, enabled: event.target.checked });
});

elements["reload-all"].addEventListener("click", async () => {
  if (!confirm(msg("confirmReload"))) return;
  await sendMessage({ type: "reload", ids: state.pending, incognito: activeTab.incognito });
  window.close();
});

elements.recheck.addEventListener("click", () => void check(true).catch(showError));

elements.theme.addEventListener("click", async () => {
  const theme = nextTheme(state.settings.theme);
  await mutate({ type: "set-theme", theme });
});

elements.reload.addEventListener("click", async () => {
  await sendMessage({ type: "reload", ids: [activeTab.id], incognito: activeTab.incognito });
  window.close();
});

elements.options.addEventListener("click", () => {
  void chrome.runtime.openOptionsPage();
});

elements["resource-details"].addEventListener("toggle", () => {
  if (elements["resource-details"].open) renderResourceList();
});

async function initialize() {
  [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
  await check(false);
}

async function check(force) {
  state = await sendMessage({ type: "get-state", url: activeTab?.url, tabId: activeTab?.id });
  applyTheme(state.settings.theme);
  render();

  if (!state.host || !activeTab?.id) return;

  void inspectSupport(activeTab.url, force).catch(showError);
  const [snapshot, native] = await Promise.all([
    inspectPage(activeTab.id, !activeTab.incognito && state.settings.recordResources),
    chrome.scripting.executeScript({
      target: { tabId: activeTab.id }, world: "ISOLATED",
      func: () => navigator.globalPrivacyControl ?? null,
    }).catch(() => []),
  ]);
  pageSnapshot = { ...snapshot, native: native[0]?.result };
  renderPageSnapshot();
}

async function inspectPage(tabId, recordResources) {
  try {
    const [result] = await chrome.scripting.executeScript({
      target: { tabId },
      world: "MAIN",
      func: () => {
        const hosts = new Set();
        for (const entry of performance.getEntriesByType("resource")) {
          try {
            const url = new URL(entry.name);
            if (url.protocol === "http:" || url.protocol === "https:") {
              hosts.add(url.hostname.toLowerCase());
            }
          } catch {}
        }

        return {
          gpc: navigator.globalPrivacyControl === true,
          gpcType: typeof navigator.globalPrivacyControl,
          hosts: [...hosts],
        };
      },
    });

    const snapshot = result?.result || { gpc: false, gpcType: "undefined", hosts: [] };
    const resourceHosts = snapshot.hosts
      .filter((host) => host !== state.host)
      .sort()
      .slice(0, 512);
    if (recordResources && resourceHosts.length) {
      await sendMessage({ type: "record-hosts", hosts: resourceHosts });
    }
    return { ...snapshot, hosts: resourceHosts };
  } catch {
    return { gpc: false, gpcType: "unavailable", hosts: [] };
  }
}

let requestNumber = 0;
async function inspectSupport(urlValue, force) {
  const request = ++requestNumber;
  const key = "declaration:" + activeTab.id;
  const cache = chrome.storage.session;
  const origin = new URL(urlValue).origin;
  if (!activeTab.incognito && !force) {
    const cached = (await cache.get(key))[key];
    if (cached?.origin === origin && cached.expires > Date.now()) {
      if (request === requestNumber) renderSupport(cached.result);
      return;
    }
  }
  elements["support-status"].textContent = msg("checkingWellKnown");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2500);

  try {
    const response = await fetch(`${origin}/.well-known/gpc.json`, {
      credentials: "omit",
      cache: "no-store",
      headers: { Accept: "application/json" },
      redirect: "error",
      signal: controller.signal,
    });
    let data = null;
    try {
      data = await readSmallJson(response);
    } catch {}

    const result = classifyGpcSupport({
      ok: response.ok,
      contentType: response.headers.get("content-type") || "",
      data,
    });
    if (request !== requestNumber) return;
    renderSupport(result);
    if (!activeTab.incognito) {
      await cache.set({ [key]: { origin, result, expires: Date.now() + 60000 } }).catch(() => {});
    }
  } catch {
    if (request === requestNumber) {
      renderSupport({ kind: "unknown", lastUpdate: null });
      if (!activeTab.incognito) await cache.remove(key);
    }
  } finally {
    clearTimeout(timeout);
  }
}

async function mutate(message) {
  setBusy(true);
  hideError();
  try {
    await sendMessage(message);
    state = await sendMessage({ type: "get-state", url: activeTab?.url, tabId: activeTab?.id });
    applyTheme(state.settings.theme);
    return true;
  } catch (error) {
    showError(error);
    state = await sendMessage({ type: "get-state", url: activeTab?.url, tabId: activeTab?.id });
    return false;
  } finally {
    setBusy(false);
    render();
    renderPageSnapshot();
  }
}

function render() {
  const settings = state.settings;
  const supported = Boolean(state.host);
  const active = state.hostEnabled;

  elements.summary.textContent = settings.enabled
    ? msg("protectionEnabled")
    : msg("protectionPaused");
  elements["global-toggle"].checked = settings.enabled;
  elements.unsupported.hidden = supported;
  elements["site-content"].hidden = !supported;
  elements.theme.title = msg("themeCurrent", themeLabel(settings.theme));

  elements["reload-all"].hidden = !state.pending.some(id => id !== activeTab?.id);
  elements["reload-all"].textContent = msg("reloadAll", String(state.pending.length));
  elements.reload.hidden = !state.pending.includes(activeTab?.id);
  if (!supported) return;

  elements.domain.textContent = state.host;
  elements.domain.title = state.host;
  elements["site-toggle"].checked = active;
  const inherited = state.disabledBy && state.disabledBy !== state.host;
  const exceptionUnavailable = !state.exceptionSupported;
  const missingAccess = !state.hostAccess;
  elements["site-toggle"].disabled = !settings.enabled
    || Boolean(inherited)
    || exceptionUnavailable;
  elements["site-detail"].hidden = !inherited
    && !exceptionUnavailable
    && !missingAccess;
  elements["site-detail"].textContent = exceptionUnavailable
    ? msg("exceptionUnsupportedDetail")
    : inherited
      ? msg("coveredByParentDetail", state.disabledBy)
      : missingAccess
        ? msg("siteAccessMissing")
        : "";
  const headerActive = active && state.hostAccess;
  setPill(
    elements["header-status"],
    headerActive
      ? msg("headerSending")
      : active
        ? msg("headerNoAccess")
        : msg("headerNotAdded"),
    headerActive,
  );
  const status = ok => ok ? msg("pass") : msg("fail");
  elements.rules.textContent = status(state.rulesOk);
  elements.scripts.textContent = status(state.scriptsOk);
  elements.access.textContent = status(state.hostAccess);
}

function renderPageSnapshot() {
  if (!state?.host || !pageSnapshot) return;

  const visible = pageSnapshot.gpc;
  const native = pageSnapshot.native;
  const pending = state.pending.includes(activeTab.id);
  const expected = native === true || (pending ? !state.hostEnabled : state.hostEnabled);
  const ok = state.hostAccess && state.rulesOk && state.scriptsOk
    && pageSnapshot.gpcType === "boolean" && visible === expected;
  elements.native.textContent = typeof native === "boolean" ? String(native) : msg("unknown");
  setPill(elements.health, ok ? msg("pass") : msg("fail"), ok);
  const note = elements["signal-note"];
  note.hidden = ok && !(native === true && !state.hostEnabled) && !pending;
  note.textContent = !ok ? msg("conflict") : native === true && !state.hostEnabled
    ? msg("nativeOn") : msg("pending");

  const label = visible
    ? "true"
    : pageSnapshot.gpcType === "undefined"
      ? msg("domNotExposed")
      : pageSnapshot.gpcType === "unavailable"
        ? msg("domUnavailable")
        : "false";
  setPill(elements["dom-status"], label, visible);

  elements["resource-count"].textContent = String(pageSnapshot.hosts.length);
  if (elements["resource-details"].open) renderResourceList();
}

function renderResourceList() {
  if (!pageSnapshot) return;
  elements["resource-list"].replaceChildren(
    ...pageSnapshot.hosts.map(resourceRow),
  );

  if (!pageSnapshot.hosts.length) {
    const empty = document.createElement("p");
    empty.className = "muted note";
    empty.textContent = msg("noCrossOriginResources");
    elements["resource-list"].append(empty);
  }
}

function resourceRow(host) {
  const row = document.createElement("div");
  row.className = "resource-item";

  const name = document.createElement("code");
  name.textContent = host;
  name.title = host;

  const label = document.createElement("label");
  label.className = "switch";
  label.setAttribute("aria-label", msg("sendGpcTopLevel", host));
  const exceptionSupported = Boolean(normalizeHost(host));
  const inherited = exceptionSupported
    ? disabledByHost(host, state.settings.disabledHosts)
    : null;
  if (!exceptionSupported) label.title = msg("exceptionUnsupportedShort");
  if (inherited && inherited !== host) {
    label.title = msg("coveredByParentShort", inherited);
  }

  const input = document.createElement("input");
  input.type = "checkbox";
  input.checked = state.settings.enabled
    && !isHostDisabled(host, state.settings.disabledHosts);
  input.disabled = !state.settings.enabled
    || !exceptionSupported
    || Boolean(inherited && inherited !== host);
  input.addEventListener("change", async () => {
    await mutate({ type: "set-host", host, enabled: input.checked });
  });

  const track = document.createElement("span");
  label.append(input, track);
  row.append(name, label);
  return row;
}

function renderSupport(result) {
  const labels = {
    supported: msg("supportSupported"),
    unsupported: msg("supportUnsupported"),
    unknown: msg("supportUnknown"),
  };
  elements["support-status"].textContent = labels[result.kind];
  elements["support-date"].textContent = result.lastUpdate
    ? msg("supportUpdated", result.lastUpdate)
    : "";
}

function setPill(element, text, on) {
  element.textContent = text;
  element.classList.toggle("on", on);
}

function setBusy(busy) {
  for (const control of document.querySelectorAll("button, input")) {
    if (busy) {
      control.dataset.disabledBeforeBusy = String(control.disabled);
      control.disabled = true;
    } else if (Object.hasOwn(control.dataset, "disabledBeforeBusy")) {
      control.disabled = control.dataset.disabledBeforeBusy === "true";
      delete control.dataset.disabledBeforeBusy;
    }
  }
}

async function readSmallJson(response) {
  if (!response.ok || !/^application\/json(?:\s*;|$)/i.test(
    response.headers.get("content-type") || "",
  )) {
    await response.body?.cancel();
    return null;
  }

  const reader = response.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let text = "";
  let size = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 65_536) {
      await reader.cancel();
      throw new Error("GPC support resource is too large");
    }
    text += decoder.decode(value, { stream: true });
  }

  text += decoder.decode();
  return JSON.parse(text);
}

function showError(error) {
  elements.error.textContent = errorText(error);
  elements.error.hidden = false;
}

function hideError() {
  elements.error.hidden = true;
}
