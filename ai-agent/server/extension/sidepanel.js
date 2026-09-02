// ============================================================
// FinBot side panel — talks to the FinFit backend
// ============================================================
let API = "https://www.vfinfit.com"; // overridable in settings (supports tunnels or custom domains)
// Shared secret so /api/chat isn't wide open to the internet. Not a real
// secret (visible to anyone who unpacks this extension) — it just keeps
// random strangers off the endpoint. The mobile app's real per-user login
// is the actual security boundary for staff-only access.
const FINBOT_KEY = "86e5e128ce7d49af2ef684232c1251e5df36d17a192362f0";

const chatEl = document.getElementById("chat");
const inputEl = document.getElementById("input");
const sendBtn = document.getElementById("sendBtn");
const statusEl = document.getElementById("status");
const clearBtn = document.getElementById("clearBtn");

let history = [];   // [{role, content}]
let busy = false;

// Safety net: one unexpected exception (e.g. a bad response shape) must not
// leave the panel stuck with "busy" latched forever and no way to send again.
window.addEventListener("error", () => { busy = false; if (sendBtn) sendBtn.disabled = false; });
window.addEventListener("unhandledrejection", () => { busy = false; if (sendBtn) sendBtn.disabled = false; });

// Safe Storage Wrapper (supports Extension context & Browser standalone)
const storage = {
  get: (keys, cb) => {
    let chromeStorage = null;
    try {
      if (typeof chrome !== "undefined" && chrome && chrome.storage && chrome.storage.local) {
        chromeStorage = chrome.storage.local;
      }
    } catch (e) {}

    if (chromeStorage) {
      chromeStorage.get(keys, cb);
    } else {
      const res = {};
      (Array.isArray(keys) ? keys : [keys]).forEach(k => {
        try { res[k] = JSON.parse(localStorage.getItem(k)); } catch (e) { res[k] = localStorage.getItem(k); }
      });
      cb(res);
    }
  },
  set: (obj) => {
    let chromeStorage = null;
    try {
      if (typeof chrome !== "undefined" && chrome && chrome.storage && chrome.storage.local) {
        chromeStorage = chrome.storage.local;
      }
    } catch (e) {}

    if (chromeStorage) {
      chromeStorage.set(obj);
    } else {
      Object.keys(obj).forEach(k => {
        localStorage.setItem(k, typeof obj[k] === "string" ? obj[k] : JSON.stringify(obj[k]));
      });
    }
  },
  remove: (key) => {
    let chromeStorage = null;
    try {
      if (typeof chrome !== "undefined" && chrome && chrome.storage && chrome.storage.local) {
        chromeStorage = chrome.storage.local;
      }
    } catch (e) {}

    if (chromeStorage) {
      chromeStorage.remove(key);
    } else {
      localStorage.removeItem(key);
    }
  }
};

// ---------- settings (server URL — supports Vercel/tunnel links) ----------
const settingsEl = document.getElementById("settings");
const apiUrlEl = document.getElementById("apiUrl");
document.getElementById("gearBtn").addEventListener("click", () => {
  settingsEl.classList.toggle("hidden");
  const statusDrawer = document.getElementById("statusDrawer");
  if (statusDrawer) statusDrawer.classList.add("hidden");
  apiUrlEl.value = API;
});
document.getElementById("saveApi").addEventListener("click", () => {
  let url = apiUrlEl.value.trim().replace(/\/+$/, "");
  if (!url) url = "http://localhost:3000";
  url = url.replace(/\s+/g, "").replace(/^([htps]*[:/]+)+/i, "");
  url = (/^(localhost|127\.|192\.168\.|10\.)/i.test(url) ? "http://" : "https://") + url;
  try { const u = new URL(url); if (!u.hostname.includes(".") && u.hostname !== "localhost") throw 0; url = u.origin; }
  catch { return addMsg("err", "That doesn't look like a valid URL. Example: **finfit-agent.vercel.app** or **localhost:3000**"); }
  API = url;
  storage.set({ finbotApi: API });
  settingsEl.classList.add("hidden");
  statusEl.innerHTML = `<span class="dot off"></span> checking…`;
  checkHealth();
  addMsg("bot", "Server URL updated to **" + API + "**");
});

// ---------- application status drawer manager ----------
const statusModalBtn = document.getElementById("statusModalBtn");
const statusDrawer = document.getElementById("statusDrawer");
const closeStatusDrawer = document.getElementById("closeStatusDrawer");
const statusClientInput = document.getElementById("statusClientInput");
const statusSelect = document.getElementById("statusSelect");
const statusNotesInput = document.getElementById("statusNotesInput");
const saveStatusBtn = document.getElementById("saveStatusBtn");
const statusMsg = document.getElementById("statusMsg");

if (statusModalBtn) {
  statusModalBtn.addEventListener("click", () => {
    if (statusDrawer) statusDrawer.classList.toggle("hidden");
    if (settingsEl) settingsEl.classList.add("hidden");
    if (statusClientInput) statusClientInput.focus();
  });
}
if (closeStatusDrawer) {
  closeStatusDrawer.addEventListener("click", () => {
    if (statusDrawer) statusDrawer.classList.add("hidden");
  });
}
if (saveStatusBtn) {
  saveStatusBtn.addEventListener("click", async () => {
    const client = (statusClientInput?.value || "").trim();
    const newStatus = (statusSelect?.value || "IN_PROGRESS").trim();
    const notes = (statusNotesInput?.value || "").trim();

    if (!client) {
      if (statusMsg) {
        statusMsg.style.color = "#f43f5e";
        statusMsg.textContent = "Please enter client name or application ID.";
      }
      return;
    }

    if (statusMsg) {
      statusMsg.style.color = "#38bdf8";
      statusMsg.textContent = "Updating status…";
    }
    saveStatusBtn.disabled = true;

    try {
      const payload = { status: newStatus, notes };
      if (client.toLowerCase().startsWith("req") || client.includes("-") || client.length > 20) {
        payload.requestId = client;
      } else {
        payload.client = client;
      }

      const res = await fetchWithTimeout(`${API}/api/update-request-status`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-finbot-key": FINBOT_KEY },
        body: JSON.stringify(payload)
      }, 10000);

      const data = await res.json();
      if (res.ok && data.success) {
        if (statusMsg) {
          statusMsg.style.color = "#10b981";
          statusMsg.textContent = `✓ Status set to ${newStatus}`;
        }
        addMsg("bot", `✅ **Application Status Updated:**\n- **Target**: \`${client}\`\n- **New Status**: **${newStatus}**\n- **Notes**: ${notes || "None"}\n- **Updated at**: ${new Date().toLocaleTimeString()}`);
        setTimeout(() => {
          if (statusDrawer) statusDrawer.classList.add("hidden");
          if (statusMsg) statusMsg.textContent = "";
        }, 1500);
      } else {
        throw new Error(data.error || "Update failed");
      }
    } catch (err) {
      if (statusMsg) {
        statusMsg.style.color = "#f43f5e";
        statusMsg.textContent = "Error: " + err.message;
      }
    } finally {
      saveStatusBtn.disabled = false;
    }
  });
}

// ---------- restore saved server URL + previous chat ----------
storage.get(["finbotHistory", "finbotApi"], (d) => {
  if (typeof d.finbotApi === "string" && d.finbotApi) { API = d.finbotApi; checkHealth(); }
  if (Array.isArray(d.finbotHistory)) {
    history = d.finbotHistory;
    history.forEach(m => addMsg(m.role === "user" ? "user" : "bot", m.content));
  }
});

// ---------- health check ----------
async function checkHealth() {
  try {
    const r = await fetchWithTimeout(`${API}/api/health`, {}, 8000);
    const d = await r.json();
    const ok = (d.llm || d.ollama) === "online";
    statusEl.innerHTML = ok
      ? `<span class="dot on"></span> connected · ${d.model}`
      : `<span class="dot off"></span> server ok · AI ${d.llm === "no-api-key" ? "needs API key" : "offline"}`;
  } catch {
    statusEl.innerHTML = `<span class="dot off"></span> backend offline (start server)`;
  }
}
checkHealth();
setInterval(checkHealth, 15000);

// ---------- render helpers ----------
function esc(s) {
  return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Backend unreachable / errored — say so honestly, and give a distinct
// message per failure cause instead of one vague catch-all. A 401/403 means
// the extension's shared key doesn't match what the server expects (e.g. the
// extension was updated but not reloaded, or the server's key was rotated) —
// that looks nothing like a network problem and used to be reported as one,
// which made it impossible to tell "server is down" apart from "auth broke".
function getFallbackResponse(status) {
  if (status === 401 || status === 403) {
    return `FinBot rejected this request (not authorized). Try reloading the extension in chrome://extensions — if that doesn't help, the shared key may be out of sync with the server.`;
  }
  if (status === "timeout") {
    return `FinBot's backend took too long to respond. It may be waking up from sleep — try again in a few seconds.`;
  }
  if (typeof status === "number" && status >= 500) {
    return `FinBot's backend hit an internal error. Try again — if it keeps happening, check the server logs.`;
  }
  return `Couldn't reach FinBot's backend to answer that. Check the connection status above (Settings) and try again — I won't guess at an answer.`;
}

// Wrap fetch with a timeout so a hung connection can't leave the UI stuck
// showing "typing…" forever — it always resolves into a clear error instead.
function fetchWithTimeout(url, opts = {}, ms = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return fetch(url, { ...opts, signal: controller.signal }).finally(() => clearTimeout(timer));
}

// markdown parser: **bold**, images, links, lists
function md(s) {
  if (!s) return "<p>…</p>";
  let str = String(s);

  // 1. Process Markdown Images FIRST: ![alt](url)
  const images = [];
  str = str.replace(/!\[([^\]]*)\]\((data:image\/[^\s)]+|https?:\/\/[^\s)]+)\)/gi, (match, alt, url) => {
    const idx = images.length;
    images.push(`<div class="media-box"><a href="${url.trim()}" target="_blank" rel="noopener"><img class="chatimg" src="${url.trim()}" alt="${esc(alt)}" loading="lazy" /></a></div>`);
    return `___MEDIA_IMG_${idx}___`;
  });

  // 2. Process Markdown Links: [text](url) -> Direct Embedded Image if image file or document image link!
  const links = [];
  str = str.replace(/\[([^\]]+)\]\((data:[^\s)]+|https?:\/\/[^\s)]+)\)/gi, (match, text, url) => {
    const idx = links.length;
    const safeUrl = url.trim();
    const cleanText = esc(text).replace(/^Download\s+/i, '');
    
    // Direct embedded image if URL is image format or storage image document link
    const isImageFile = /\.(jpg|jpeg|png|webp|heic|gif)(\?.*)?$/i.test(safeUrl) ||
                        /^data:image\//i.test(safeUrl) ||
                        (/\/storage\/v1\/object\/sign\/|\/storage\/v1\/object\/public\//i.test(safeUrl) && /aadhaar|aadhar|pan|card|document|slip|proof|identity|image/i.test(text));

    if (isImageFile) {
      links.push(`<div class="media-box"><a href="${safeUrl}" target="_blank" rel="noopener"><img class="chatimg" src="${safeUrl}" alt="${cleanText}" loading="lazy" /></a></div>`);
    } else {
      links.push(`<a class="chatlink" href="${safeUrl}" target="_blank" rel="noopener">${esc(text)}</a>`);
    }
    return `___MEDIA_LINK_${idx}___`;
  });

  const lines = str.split("\n");
  let out = "", inList = false;
  for (let line of lines) {
    let rawLine = line.trim();
    if (!rawLine) continue;

    if (rawLine.includes("___MEDIA_IMG_") || rawLine.includes("___MEDIA_LINK_")) {
      if (inList) { out += "</ul>"; inList = false; }
      let formattedLine = esc(rawLine)
        .replace(/___MEDIA_IMG_(\d+)___/g, (m, i) => images[i])
        .replace(/___MEDIA_LINK_(\d+)___/g, (m, i) => links[i])
        .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
      out += formattedLine;
      continue;
    }

    const m = rawLine.match(/^[-*•]\s+(.*)/);
    if (m) {
      if (!inList) { out += "<ul>"; inList = true; }
      let itemContent = esc(m[1]).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
      out += "<li>" + itemContent + "</li>";
    } else {
      if (inList) { out += "</ul>"; inList = false; }
      let paragraphContent = esc(rawLine).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
      out += "<p>" + paragraphContent + "</p>";
    }
  }
  if (inList) out += "</ul>";
  return out || "<p>…</p>";
}

function addMsg(cls, text) {
  const div = document.createElement("div");
  div.className = "msg " + cls;
  div.innerHTML = md(text);
  chatEl.appendChild(div);
  chatEl.scrollTop = chatEl.scrollHeight;
  return div;
}

function addTyping() {
  const div = document.createElement("div");
  div.className = "msg bot typing";
  div.innerHTML = "<i></i><i></i><i></i>";
  chatEl.appendChild(div);
  chatEl.scrollTop = chatEl.scrollHeight;
  return div;
}

// ---------- send ----------
async function send(text) {
  const q = (text || inputEl.value).trim();
  if (!q || busy) return;
  busy = true; sendBtn.disabled = true;
  inputEl.value = ""; inputEl.style.height = "auto";

  addMsg("user", q);
  history.push({ role: "user", content: q });
  const typing = addTyping();

  try {
    const r = await fetchWithTimeout(`${API}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-finbot-key": FINBOT_KEY },
      body: JSON.stringify({ messages: history })
    });
    let d;
    try { d = await r.json(); }
    catch { d = null; }
    typing.remove();
    if (!r.ok || !d || d.error || !d.reply) {
      const fallback = getFallbackResponse(r.status);
      addMsg("bot", fallback);
      history.push({ role: "assistant", content: fallback });
      storage.set({ finbotHistory: history.slice(-30) });
    } else {
      addMsg("bot", d.reply);
      history.push({ role: "assistant", content: d.reply });
      storage.set({ finbotHistory: history.slice(-30) });
    }
  } catch (err) {
    typing.remove();
    const fallback = getFallbackResponse(err && err.name === "AbortError" ? "timeout" : undefined);
    addMsg("bot", fallback);
    history.push({ role: "assistant", content: fallback });
    storage.set({ finbotHistory: history.slice(-30) });
  }
  busy = false; sendBtn.disabled = false;
  inputEl.focus();
}

// ---------- file upload (JPG/PNG/PDF → backend → Supabase Storage) ----------
const attachBtn = document.getElementById("attachBtn");
const fileInput = document.getElementById("fileInput");
const upPanel = document.getElementById("uploadPanel");
const upName = document.getElementById("upName");
const upSize = document.getElementById("upSize");
const upIcon = document.getElementById("upIcon");
const upClient = document.getElementById("upClient");
const upType = document.getElementById("upType");
const upSend = document.getElementById("upSend");
// 3MB cap: base64 inflates ~33%, and Vercel rejects request bodies over 4.5MB
// before our code even runs (FUNCTION_PAYLOAD_TOO_LARGE). 3MB file → ~4MB JSON. Safe.
const MAX_FILE = 3 * 1024 * 1024;
const OK_MIME = ["image/jpeg", "image/png", "application/pdf"];
let pickedFile = null;

function fmtSize(b) { return b > 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.round(b / 1024) + " KB"; }

attachBtn.addEventListener("click", () => fileInput.click());

fileInput.addEventListener("change", () => {
  const f = fileInput.files[0];
  fileInput.value = ""; // allow re-picking the same file
  if (!f) return;
  if (!OK_MIME.includes(f.type)) return addMsg("err", "Only JPG, PNG or PDF files are supported.");
  if (f.size > MAX_FILE) return addMsg("err", `**${f.name}** is ${fmtSize(f.size)} — max is 3 MB.`);
  pickedFile = f;
  upName.textContent = f.name;
  upSize.textContent = fmtSize(f.size);
  upIcon.textContent = f.type === "application/pdf" ? "PDF" : "IMG";
  upPanel.classList.remove("hidden");
  upClient.focus();
});

document.getElementById("upCancel").addEventListener("click", () => {
  pickedFile = null;
  upPanel.classList.add("hidden");
});

upSend.addEventListener("click", async () => {
  if (!pickedFile || busy) return;
  busy = true; upSend.disabled = true; upSend.textContent = "Uploading…";

  const f = pickedFile;
  const clientQ = upClient.value.trim();
  addMsg("user", `Uploading **${f.name}** (${fmtSize(f.size)})${clientQ ? " for client **" + clientQ + "**" : ""}`);
  const typing = addTyping();

  try {
    // read file as base64
    const b64 = await new Promise((resolve, reject) => {
      const rd = new FileReader();
      rd.onload = () => resolve(String(rd.result).split(",")[1]); // strip data:...;base64,
      rd.onerror = reject;
      rd.readAsDataURL(f);
    });

    const r = await fetchWithTimeout(`${API}/api/upload`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        filename: f.name,
        mime: f.type,
        data: b64,
        client: clientQ || undefined,
        doc_type: upType.value
      })
    }, 30000); // uploads can take longer than a chat round-trip
    let d;
    try { d = await r.json(); }
    catch {
      typing.remove();
      addMsg("err", getFallbackResponse(r.status));
      busy = false; upSend.disabled = false; upSend.textContent = "Upload to FinFit";
      return;
    }
    typing.remove();
    if (!r.ok || d.error) {
      addMsg("err", d.error ? `Upload failed: ${d.error}` : getFallbackResponse(r.status));
    } else {
      addMsg("bot", d.linked
        ? `**${f.name}** saved and linked to **${d.client}** (${upType.options[upType.selectedIndex].text}).`
        : d.client
          ? `**${f.name}** saved to storage for **${d.client}**, but ${d.note || "linking to the documents table failed."}`
          : `**${f.name}** saved to storage (unlinked — no client given).`);
      pickedFile = null;
      upPanel.classList.add("hidden");
      upClient.value = "";
    }
  } catch (err) {
    typing.remove();
    addMsg("err", getFallbackResponse(err && err.name === "AbortError" ? "timeout" : undefined));
  }
  busy = false; upSend.disabled = false; upSend.textContent = "Upload to FinFit";
});

// ---------- events ----------
sendBtn.addEventListener("click", () => send());
inputEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
});
inputEl.addEventListener("input", () => {
  inputEl.style.height = "auto";
  inputEl.style.height = Math.min(inputEl.scrollHeight, 110) + "px";
});
document.getElementById("chips").addEventListener("click", (e) => {
  const q = e.target.closest("button")?.dataset.q;
  if (q) send(q);
});
clearBtn.addEventListener("click", () => {
  history = [];
  storage.remove("finbotHistory");
  chatEl.innerHTML = "";
  addMsg("bot", "Fresh start. What do you want to know?");
});
inputEl.focus();
