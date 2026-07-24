// ============================================================
// FinBot side panel — talks to the FinFit backend
// ============================================================
let API = "http://localhost:3000"; // overridable in ⚙ settings (supports tunnels)

const chatEl = document.getElementById("chat");
const inputEl = document.getElementById("input");
const sendBtn = document.getElementById("sendBtn");
const statusEl = document.getElementById("status");
const clearBtn = document.getElementById("clearBtn");

let history = [];   // [{role, content}]
let busy = false;

// One calm, consistent message for every failure the CEO sees — no HTTP
// codes, no "Groq"/"Ollama"/"Supabase" jargon, no raw JSON. Technical detail
// stays in the browser console (F12) / server logs for whoever's debugging.
const SORRY = "I'm sorry, I'm not able to do that right now. I'll flag this issue with the team.";

// ---------- settings (server URL — supports Vercel/tunnel links) ----------
const settingsEl = document.getElementById("settings");
const apiUrlEl = document.getElementById("apiUrl");
document.getElementById("gearBtn").addEventListener("click", () => {
  settingsEl.classList.toggle("hidden");
  apiUrlEl.value = API;
});
document.getElementById("saveApi").addEventListener("click", () => {
  let url = apiUrlEl.value.trim().replace(/\/+$/, "");
  if (!url) url = "http://localhost:3000";
  // strip spaces + any mangled scheme prefix (http:s//, https:/, http//, https://https://…)
  url = url.replace(/\s+/g, "").replace(/^([htps]*[:/]+)+/i, "");
  // re-add the correct scheme: localhost/IP → http, everything else → https
  url = (/^(localhost|127\.|192\.168\.|10\.)/i.test(url) ? "http://" : "https://") + url;
  // validate it parses as a real URL before saving
  try { const u = new URL(url); if (!u.hostname.includes(".") && u.hostname !== "localhost") throw 0; url = u.origin; }
  catch { return addMsg("err", "⚠️ That doesn't look like a valid URL. Example: **finfit-agent.vercel.app** or **localhost:3000**"); }
  API = url;
  chrome.storage.local.set({ finbotApi: API });
  settingsEl.classList.add("hidden");
  statusEl.innerHTML = `<span class="dot off"></span> checking…`;
  checkHealth();
  addMsg("bot", "Server URL updated to **" + API + "** ✅");
});

// ---------- restore saved server URL + previous chat ----------
chrome.storage.local.get(["finbotHistory", "finbotApi"], (d) => {
  if (typeof d.finbotApi === "string" && d.finbotApi) { API = d.finbotApi; checkHealth(); }
  if (Array.isArray(d.finbotHistory)) {
    history = d.finbotHistory;
    history.forEach(m => addMsg(m.role === "user" ? "user" : "bot", m.content));
  }
});

// ---------- health check ----------
async function checkHealth() {
  try {
    const r = await fetch(`${API}/api/health`);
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
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
// tiny markdown: **bold**, images, links, bullet lines, newlines
function md(s) {
  let h = esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  // images first: ![alt](https://...) → inline preview that opens full-size
  h = h.replace(/!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener"><img class="chatimg" src="$2" alt="$1" loading="lazy"></a>');
  // links: [text](https://...) → clickable, opens in new tab
  h = h.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    '<a class="chatlink" href="$2" target="_blank" rel="noopener">📎 $1</a>');
  const lines = h.split("\n");
  let out = "", inList = false;
  for (const line of lines) {
    const m = line.match(/^\s*[-*•]\s+(.*)/);
    if (m) {
      if (!inList) { out += "<ul>"; inList = true; }
      out += "<li>" + m[1] + "</li>";
    } else {
      if (inList) { out += "</ul>"; inList = false; }
      if (line.trim()) out += "<p>" + line + "</p>";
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
    const r = await fetch(`${API}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: history })
    });
    let d;
    try { d = await r.json(); }
    catch { d = { error: SORRY }; }
    typing.remove();
    if (!r.ok || d.error) {
      addMsg("err", SORRY);
    } else {
      addMsg("bot", d.reply);
      history.push({ role: "assistant", content: d.reply });
      chrome.storage.local.set({ finbotHistory: history.slice(-30) });
    }
  } catch {
    typing.remove();
    addMsg("err", SORRY);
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
  if (!OK_MIME.includes(f.type)) return addMsg("err", "⚠️ Only JPG, PNG or PDF files are supported.");
  if (f.size > MAX_FILE) return addMsg("err", `⚠️ **${f.name}** is ${fmtSize(f.size)} — max is 3 MB.`);
  pickedFile = f;
  upName.textContent = f.name;
  upSize.textContent = fmtSize(f.size);
  upIcon.textContent = f.type === "application/pdf" ? "📄" : "🖼️";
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
  addMsg("user", `📎 Uploading **${f.name}** (${fmtSize(f.size)})${clientQ ? " for client **" + clientQ + "**" : ""}`);
  const typing = addTyping();

  try {
    // read file as base64
    const b64 = await new Promise((resolve, reject) => {
      const rd = new FileReader();
      rd.onload = () => resolve(String(rd.result).split(",")[1]); // strip data:...;base64,
      rd.onerror = reject;
      rd.readAsDataURL(f);
    });

    const r = await fetch(`${API}/api/upload`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        filename: f.name,
        mime: f.type,
        data: b64,
        client: clientQ || undefined,
        doc_type: upType.value
      })
    });
    let d;
    try { d = await r.json(); }
    catch {
      typing.remove();
      addMsg("err", SORRY);
      busy = false; upSend.disabled = false; upSend.textContent = "Upload to FinFit";
      return;
    }
    typing.remove();
    if (!r.ok || d.error) {
      addMsg("err", SORRY);
    } else {
      addMsg("bot", d.linked
        ? `✅ **${f.name}** saved and linked to **${d.client}** (${upType.options[upType.selectedIndex].text}).`
        : d.client
          ? `⚠️ **${f.name}** saved to storage for **${d.client}**, but ${d.note || "linking to the documents table failed."}`
          : `✅ **${f.name}** saved to storage (unlinked — no client given).`);
      pickedFile = null;
      upPanel.classList.add("hidden");
      upClient.value = "";
    }
  } catch {
    typing.remove();
    addMsg("err", SORRY);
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
  chrome.storage.local.remove("finbotHistory");
  chatEl.innerHTML = "";
  addMsg("bot", "Fresh start, BOSS. What do you want to know? 📊");
});
inputEl.focus();
