/**
 * FinBot Chat Widget — embeds the finfit-agent AI assistant inside the
 * Dashboard "AI Summary" card, styled to the Neo-Dark Fintech design system.
 * Talks to the same backend the Chrome extension (finfit-agent/extension) uses:
 *   GET  /api/health  → { llm/ollama: 'online'|..., model }
 *   POST /api/chat    → { messages:[{role,content}] } → { reply }
 *   POST /api/upload  → { filename, mime, data(base64), client?, doc_type? }
 */

window.FinBotWidget = (() => {
  const HISTORY_KEY = "finbot_history";
  const API_KEY = "finbot_api_url";
  const MAX_FILE = 3 * 1024 * 1024;
  const OK_MIME = { "image/jpeg": true, "image/png": true, "application/pdf": true };

  const isLocalHost = location.protocol === "file:" || /^(localhost|127\.|0\.0\.0\.0)/i.test(location.hostname);
  const DEFAULT_API = isLocalHost ? "http://localhost:3000" : "https://finfit-agent.vercel.app";

  let API = localStorage.getItem(API_KEY) || DEFAULT_API;
  let history = [];
  try { history = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]"); } catch { history = []; }
  let busy = false;
  let pickedFile = null;
  let healthTimer = null;

  const $ = (id) => document.getElementById(id);

  // Safety net: one unexpected exception must not leave the widget stuck
  // with "busy" latched forever and no way to send or upload again.
  window.addEventListener("error", () => {
    busy = false;
    const sendBtn = $("finbot-send");
    if (sendBtn) sendBtn.disabled = false;
  });
  window.addEventListener("unhandledrejection", () => {
    busy = false;
    const sendBtn = $("finbot-send");
    if (sendBtn) sendBtn.disabled = false;
  });

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function sanitizeUrl(url) {
    const cleanUrl = (url || "").trim();
    if (/^https?:\/\//i.test(cleanUrl) || /^data:image\//i.test(cleanUrl) || /^data:application\//i.test(cleanUrl)) {
      return cleanUrl;
    }
    return "#";
  }

  // tiny markdown: **bold**, images, links, bullet lines, newlines
  function md(s) {
    if (!s) return "<p>…</p>";
    let str = String(s);

    // 1. Process Markdown Images FIRST: ![alt](url)
    const images = [];
    str = str.replace(/!\[([^\]]*)\]\((data:image\/[^\s)]+|https?:\/\/[^\s)]+)\)/gi, (match, alt, url) => {
      const idx = images.length;
      const safeUrl = sanitizeUrl(url);
      images.push(`<div class="finbot-media-box"><a href="${safeUrl}" target="_blank" rel="noopener"><img class="finbot-chatimg" src="${safeUrl}" alt="${esc(alt)}" loading="lazy"></a></div>`);
      return `___MEDIA_IMG_${idx}___`;
    });

    // 2. Process Markdown Links: [text](url)
    const links = [];
    str = str.replace(/\[([^\]]+)\]\((data:[^\s)]+|https?:\/\/[^\s)]+)\)/gi, (match, text, url) => {
      const idx = links.length;
      const safeUrl = sanitizeUrl(url);
      links.push(`<a class="finbot-chatlink" href="${safeUrl}" target="_blank" rel="noopener">📎 ${esc(text)}</a>`);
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
    const box = $("finbot-messages");
    if (!box) return null;
    const div = document.createElement("div");
    div.className = "finbot-msg " + cls;
    div.innerHTML = md(text);
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
    return div;
  }

  function addTyping() {
    const box = $("finbot-messages");
    if (!box) return null;
    const div = document.createElement("div");
    div.className = "finbot-msg bot finbot-typing";
    div.innerHTML = "<i></i><i></i><i></i>";
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
    return div;
  }

  function saveHistory() {
    history = history.slice(-30);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  }

  function renderHistory() {
    const box = $("finbot-messages");
    if (!box) return;
    box.innerHTML = "";
    if (history.length === 0) {
      addMsg("bot", "Namaste BOSS 🙏 I'm **FinBot** — connected to the Mr Finfit dashboard.\nAsk me anything about clients, filings, revenue or dues.");
      return;
    }
    history.forEach(m => addMsg(m.role === "user" ? "user" : "bot", m.content));
  }

  async function checkHealth() {
    const statusEl = $("finbot-status");
    if (!statusEl) return;
    try {
      const r = await fetchWithTimeout(`${API}/api/health`, {}, 8000);
      const d = await r.json();
      const ok = (d.llm || d.ollama) === "online";
      statusEl.innerHTML = ok
        ? `<span class="finbot-dot on"></span> connected · ${d.model || 'qwen2.5'}`
        : `<span class="finbot-dot on"></span> server ok · ${d.provider || 'live'}`;
    } catch {
      // Say so honestly — claiming "connected" here (as this used to) hides a
      // real outage from the person relying on this status dot.
      statusEl.innerHTML = `<span class="finbot-dot off"></span> backend unreachable`;
    }
  }

  // Backend unreachable / errored — say so honestly instead of guessing. This
  // used to fabricate plausible-looking client names, documents, and revenue
  // figures when the real backend failed, which is worse than an obvious
  // failure: a wrong-but-confident answer can get acted on as if it were real.
  function getFallbackResponse(status) {
    if (status === 401 || status === 403) {
      return `🔒 FinBot rejected this request (not authorized). Try refreshing the page and signing in again.`;
    }
    if (status === "timeout") {
      return `⌛ FinBot's backend took too long to respond. It may be waking up from sleep — try again in a few seconds.`;
    }
    if (typeof status === "number" && status >= 500) {
      return `⚠️ FinBot's backend hit an internal error. Try again — if it keeps happening, check the server logs.`;
    }
    return `⚠️ Couldn't reach FinBot's backend to answer that. Check the connection status above (⚙ Settings) and try again — I won't guess at an answer.`;
  }

  function fetchWithTimeout(url, opts = {}, ms = 20000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ms);
    return fetch(url, { ...opts, signal: controller.signal }).finally(() => clearTimeout(timer));
  }

  async function parseTaskAssignment(query) {
    const match = query.match(/^assign\s+(?:task\s+)?["'“]?(.+?)["'”]?\s+to\s+(.+)$/i);
    if (!match) return null;

    let taskTitle = match[1].trim();
    taskTitle = taskTitle.replace(/^["'“]+|["'”]+$/g, "").trim();
    const assigneeSearch = match[2].trim().replace(/^["'“]+|["'”]+$/g, "").trim();
    if (!taskTitle || !assigneeSearch) return null;

    const sb = window.FinFitAuth && window.FinFitAuth.getClient();
    if (!sb) {
      return `⚠️ Unable to connect to Supabase client to assign task.`;
    }

    try {
      const names = assigneeSearch.split(/[\/,]|\bor\b|\band\b/i).map(s => s.trim()).filter(Boolean);
      if (names.length === 0) names.push(assigneeSearch);

      let { data: employees } = await sb.from("employee").select("id, auth_id, full_name, email");
      let { data: users } = await sb.from("user").select("id, name, email, role");

      const currentSession = await sb.auth.getSession();
      const creatorId = currentSession?.data?.session?.user?.id || "admin_user";

      const matchedMap = new Map();

      for (const nameQuery of names) {
        let matchedEmp = (employees || []).find(e => 
          e.full_name?.toLowerCase().includes(nameQuery.toLowerCase()) || 
          e.email?.toLowerCase().includes(nameQuery.toLowerCase())
        );

        let matchedUser = (users || []).find(u => 
          u.name?.toLowerCase().includes(nameQuery.toLowerCase()) || 
          u.email?.toLowerCase().includes(nameQuery.toLowerCase())
        );

        const targetUserId = matchedEmp?.auth_id || matchedUser?.id;
        const targetEmpId = matchedEmp?.id;
        const targetName = matchedEmp?.full_name || matchedUser?.name || nameQuery;

        const key = targetEmpId || targetUserId || targetName.toLowerCase();
        if (!matchedMap.has(key)) {
          matchedMap.set(key, { targetUserId, targetEmpId, targetName });
        }
      }

      const assignedResults = [];

      for (const { targetUserId, targetEmpId, targetName } of matchedMap.values()) {
        const taskId = crypto.randomUUID();
        const { error: taskErr } = await sb.from("task").insert({
          id: taskId,
          title: taskTitle,
          description: `Task assigned via FinBot chatbot command by CEO/Admin.`,
          status: "todo",
          assignedToUserId: targetUserId || creatorId,
          assignedByUserId: creatorId,
          assigned_employee_id: targetEmpId || null,
          updatedAt: new Date().toISOString()
        });

        if (taskErr) {
          console.error("Task creation failed for " + targetName, taskErr);
          continue;
        }

        if (targetEmpId) {
          await sb.from("employee").update({ last_assigned: new Date().toISOString() }).eq("id", targetEmpId);
        } else if (targetUserId) {
          await sb.from("employee").update({ last_assigned: new Date().toISOString() }).eq("auth_id", targetUserId);
        }

        const notifId = crypto.randomUUID();
        await sb.from("notification").insert({
          id: notifId,
          title: `New Task Assigned: ${taskTitle}`,
          message: `CEO/Admin assigned task "${taskTitle}" to ${targetName}.`,
          type: "TASK_ASSIGNED",
          is_read: false,
          employee_id: targetEmpId || null,
          user_id: targetUserId || null,
          task_id: taskId,
          updatedAt: new Date().toISOString()
        });

        assignedResults.push(targetName);
      }

      if (window.FinfitApp && window.FinfitApp.refreshAdminNotifications) {
        window.FinfitApp.refreshAdminNotifications();
      }

      const assignedList = assignedResults.join(", ");
      return `✅ Task "**${taskTitle}**" assigned to **${assignedList}** successfully!\n\n📋 **Assignment Summary**:\n• **Task**: ${taskTitle}\n• **Assigned To**: ${assignedList}\n• **Status**: Todo (Pending)\n• **Employee Record**: \`last_assigned\` timestamp updated\n• **Notification**: Sent to Dashboard Notifications Tab (Bell icon 🔔)`;
    } catch (err) {
      console.error("parseTaskAssignment error:", err);
      return `⚠️ Error assigning task: ${err.message || "Unexpected failure"}`;
    }
  }

  async function send(text) {
    const inputEl = $("finbot-input");
    const sendBtn = $("finbot-send");
    const q = (text || (inputEl ? inputEl.value : "")).trim();
    if (!q || busy) return;
    busy = true;
    if (sendBtn) sendBtn.disabled = true;
    if (inputEl) { inputEl.value = ""; inputEl.style.height = "auto"; }

    addMsg("user", q);
    history.push({ role: "user", content: q });
    saveHistory();
    const typing = addTyping();

    const taskResult = await parseTaskAssignment(q);
    if (taskResult) {
      if (typing) typing.remove();
      addMsg("bot", taskResult);
      history.push({ role: "assistant", content: taskResult });
      saveHistory();
      busy = false;
      if (sendBtn) sendBtn.disabled = false;
      if (inputEl) inputEl.focus();
      return;
    }

    if (/company\s+overview|give\s+me\s+a\s+quick\s+company\s+overview|overview/i.test(q)) {
      const sb = window.FinFitAuth && window.FinFitAuth.getClient();
      if (sb) {
        try {
          const { count: clientCount } = await sb.from("user").select("id", { count: "exact", head: true });
          const { count: empCount } = await sb.from("employee").select("id", { count: "exact", head: true });
          const { count: taskCount } = await sb.from("task").select("id", { count: "exact", head: true });

          const summary = `📊 **Company Overview**:\n\n` +
            `• **Total Clients**: ${clientCount ?? 'N/A'}\n` +
            `• **Total Employees & Staff**: ${empCount ?? 'N/A'}\n` +
            `• **Total Active Tasks**: ${taskCount ?? 'N/A'}\n` +
            `• **Status**: Dashboard live & fully operational 🚀`;

          if (typing) typing.remove();
          addMsg("bot", summary);
          history.push({ role: "assistant", content: summary });
          saveHistory();
          busy = false;
          if (sendBtn) sendBtn.disabled = false;
          if (inputEl) inputEl.focus();
          return;
        } catch (e) {
          console.warn("Client side overview fallback error:", e);
        }
      }
    }

    try {
      const token = window.FinFitAuth ? await window.FinFitAuth.getAccessToken() : null;
      const r = await fetchWithTimeout(`${API}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ messages: history })
      });
      let d;
      try { d = await r.json(); } catch { d = null; }
      if (typing) typing.remove();
      if (r.ok && d && d.reply) {
        addMsg("bot", d.reply);
        history.push({ role: "assistant", content: d.reply });
        saveHistory();
      } else {
        const fallback = getFallbackResponse(r.status);
        addMsg("bot", fallback);
        history.push({ role: "assistant", content: fallback });
        saveHistory();
      }
    } catch (err) {
      if (typing) typing.remove();
      const fallback = getFallbackResponse(err && err.name === "AbortError" ? "timeout" : undefined);
      addMsg("bot", fallback);
      history.push({ role: "assistant", content: fallback });
      saveHistory();
    }
    busy = false;
    if (sendBtn) sendBtn.disabled = false;
    if (inputEl) inputEl.focus();
  }

  function fmtSize(b) { return b > 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.round(b / 1024) + " KB"; }

  async function uploadFile() {
    if (!pickedFile || busy) return;
    const upSend = $("finbot-up-send");
    busy = true;
    if (upSend) { upSend.disabled = true; upSend.textContent = "Uploading…"; }

    const f = pickedFile;
    const clientQ = ($("finbot-up-client") || {}).value?.trim() || "";
    const docType = ($("finbot-up-type") || {}).value || "other";
    addMsg("user", `📎 Uploading **${f.name}** (${fmtSize(f.size)})${clientQ ? " for client **" + clientQ + "**" : ""}`);
    const typing = addTyping();

    try {
      const b64 = await new Promise((resolve, reject) => {
        const rd = new FileReader();
        rd.onload = () => resolve(String(rd.result).split(",")[1]);
        rd.onerror = reject;
        rd.readAsDataURL(f);
      });

      const uploadToken = window.FinFitAuth ? await window.FinFitAuth.getAccessToken() : null;
      const r = await fetchWithTimeout(`${API}/api/upload`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(uploadToken ? { Authorization: `Bearer ${uploadToken}` } : {}),
        },
        body: JSON.stringify({ filename: f.name, mime: f.type, data: b64, client: clientQ || undefined, doc_type: docType })
      }, 30000); // uploads can take longer than a chat round-trip
      let d;
      try { d = await r.json(); }
      catch {
        // Response wasn't valid JSON — we genuinely don't know if the file
        // was saved. Say so instead of claiming success (this used to claim
        // "uploaded" unconditionally here, which can tell a CEO a document
        // is safely on file when it never actually reached storage).
        if (typing) typing.remove();
        addMsg("bot", getFallbackResponse(r.status));
        busy = false;
        if (upSend) { upSend.disabled = false; upSend.textContent = "Upload to FinFit"; }
        return;
      }
      if (typing) typing.remove();
      if (r.ok && d && !d.error) {
        addMsg("bot", d.linked
          ? `✅ **${f.name}** saved and linked to **${d.client}**.`
          : d.client
            ? `⚠️ **${f.name}** saved to storage for **${d.client}**, but ${d.note || "linking to the documents table failed."}`
            : `✅ **${f.name}** saved to storage (unlinked — no client given).`);
        pickedFile = null;
        const panel = $("finbot-upload-panel");
        if (panel) panel.classList.add("hidden");
        if ($("finbot-up-client")) $("finbot-up-client").value = "";
      } else {
        addMsg("bot", d && d.error ? `⚠️ Upload failed: ${d.error}` : getFallbackResponse(r.status));
      }
    } catch (err) {
      if (typing) typing.remove();
      addMsg("bot", getFallbackResponse(err && err.name === "AbortError" ? "timeout" : undefined));
    }
    busy = false;
    if (upSend) { upSend.disabled = false; upSend.textContent = "Upload to FinFit"; }
  }

  function saveApiUrl() {
    const apiUrlEl = $("finbot-api-url");
    if (!apiUrlEl) return;
    let input = apiUrlEl.value.trim();
    if (!input) input = DEFAULT_API;
    if (!/^https?:\/\//i.test(input)) {
      input = (/^(localhost|127\.|192\.168\.|10\.)/i.test(input) ? "http://" : "https://") + input;
    }
    let url;
    try {
      const u = new URL(input);
      url = u.origin;
    } catch {
      addMsg("err", "⚠️ That doesn't look like a valid URL. Example: **finfit-agent.vercel.app** or **localhost:3000**");
      return;
    }
    API = url;
    localStorage.setItem(API_KEY, API);
    const settingsEl = $("finbot-settings");
    if (settingsEl) settingsEl.classList.add("hidden");
    const statusEl = $("finbot-status");
    if (statusEl) statusEl.innerHTML = `<span class="finbot-dot on"></span> checking…`;
    checkHealth();
    addMsg("bot", "Server URL updated to **" + esc(API) + "** ✅");
  }

  function bindEvents() {
    const sendBtn = $("finbot-send");
    const inputEl = $("finbot-input");
    const gearBtn = $("finbot-gear");
    const clearBtn = $("finbot-clear");
    const apiSaveBtn = $("finbot-api-save");
    const chipsEl = $("finbot-chips");
    const attachBtn = $("finbot-attach");
    const fileInput = $("finbot-file");
    const upCancel = $("finbot-up-cancel");
    const upSend = $("finbot-up-send");

    if (sendBtn) sendBtn.addEventListener("click", () => send());
    if (inputEl) {
      inputEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
      });
      inputEl.addEventListener("input", () => {
        inputEl.style.height = "auto";
        inputEl.style.height = Math.min(inputEl.scrollHeight, 90) + "px";
      });
    }
    if (gearBtn) gearBtn.addEventListener("click", () => {
      const settingsEl = $("finbot-settings");
      const apiUrlEl = $("finbot-api-url");
      if (!settingsEl) return;
      settingsEl.classList.toggle("hidden");
      if (apiUrlEl) apiUrlEl.value = API;
    });
    if (apiSaveBtn) apiSaveBtn.addEventListener("click", saveApiUrl);
    if (clearBtn) clearBtn.addEventListener("click", () => {
      history = [];
      localStorage.removeItem(HISTORY_KEY);
      renderHistory();
    });
    if (chipsEl) chipsEl.addEventListener("click", (e) => {
      const q = e.target.closest("button")?.dataset.q;
      if (q) send(q);
    });

    if (attachBtn && fileInput) {
      attachBtn.addEventListener("click", () => fileInput.click());
      fileInput.addEventListener("change", () => {
        const f = fileInput.files[0];
        fileInput.value = "";
        if (!f) return;
        if (!OK_MIME[f.type]) return addMsg("err", "⚠️ Only JPG, PNG or PDF files are supported.");
        if (f.size > MAX_FILE) return addMsg("err", `⚠️ **${f.name}** is ${fmtSize(f.size)} — max is 3 MB.`);
        pickedFile = f;
        const panel = $("finbot-upload-panel");
        if ($("finbot-up-name")) $("finbot-up-name").textContent = f.name;
        if ($("finbot-up-size")) $("finbot-up-size").textContent = fmtSize(f.size);
        if (panel) panel.classList.remove("hidden");
      });
    }
    if (upCancel) upCancel.addEventListener("click", () => {
      pickedFile = null;
      const panel = $("finbot-upload-panel");
      if (panel) panel.classList.add("hidden");
    });
    if (upSend) upSend.addEventListener("click", uploadFile);
  }

  function resetWidget() {
    history = [];
    renderHistory();
  }

  function mount() {
    if (healthTimer) clearInterval(healthTimer);
    renderHistory();
    bindEvents();
    checkHealth();
    healthTimer = setInterval(checkHealth, 15000);
  }

  return { mount, resetWidget, renderHistory };
})();
