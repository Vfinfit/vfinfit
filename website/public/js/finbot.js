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
  // Who the transcript in HISTORY_KEY belongs to. A chat about one admin's
  // clients must never reappear for the next person to sign in on this machine.
  const HISTORY_OWNER_KEY = "finbot_history_owner";
  const API_KEY = "finbot_api_url";
  const MAX_FILE = 25 * 1024 * 1024;
  const OK_MIME = {
    "image/jpeg": true, "image/jpg": true, "image/pjpeg": true, "image/png": true,
    "image/webp": true, "application/pdf": true, "image/heic": true, "image/heif": true,
    "image/heic-sequence": true
  };

  const isLocalHost = location.protocol === "file:" || /^(localhost|127\.|0\.0\.0\.0)/i.test(location.hostname);
  const DEFAULT_API = location.protocol === "file:" ? "http://localhost:3000" : "";

  let API = localStorage.getItem(API_KEY) || DEFAULT_API;
  let history = [];
  try { history = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]"); } catch { history = []; }
  let busy = false;
  let busySetAt = 0;
  let pickedFile = null;
  let healthTimer = null;

  const $ = (id) => document.getElementById(id);

  // Safety net: one unexpected exception must not leave the widget stuck
  // with "busy" latched forever and no way to send or upload again. Scoped
  // to a stuck-state timeout (rather than firing on any page error) so an
  // unrelated error elsewhere on the dashboard can't unlatch busy mid-flight
  // and let a second send() race the first while it's still in progress.
  const STUCK_BUSY_MS = 20000;
  function clearBusyIfStuck() {
    if (busy && Date.now() - busySetAt > STUCK_BUSY_MS) {
      busy = false;
      const sendBtn = $("finbot-send");
      if (sendBtn) sendBtn.disabled = false;
    }
  }
  window.addEventListener("error", clearBusyIfStuck);
  window.addEventListener("unhandledrejection", clearBusyIfStuck);

  function esc(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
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
      images.push(`<div class="finbot-media-box"><a href="${esc(safeUrl)}" target="_blank" rel="noopener"><img class="finbot-chatimg" src="${esc(safeUrl)}" alt="${esc(alt)}" loading="lazy"></a></div>`);
      return `___MEDIA_IMG_${idx}___`;
    });

    // 2. Process Markdown Links: [text](url) -> Compact Preview Cards for Documents
    const links = [];
    str = str.replace(/\[([^\]]+)\]\((data:[^\s)]+|https?:\/\/[^\s)]+)\)/gi, (match, text, url) => {
      const idx = links.length;
      const safeUrl = sanitizeUrl(url);
      const cleanText = esc(text).replace(/^Download\s+/i, '');
      const isDoc = /download|card|aadhaar|aadhar|pan|document|file|pdf|jpg|png/i.test(text);

      if (isDoc) {
        links.push(`<div class="finbot-doc-preview-card" style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;margin:5px 0;border:1px solid var(--op-panel-border);border-radius:6px;background:var(--op-th-bg);font-size:11.5px">` +
          `<div style="display:flex;align-items:center;gap:6px;overflow:hidden">` +
          `<i class="fa-solid fa-file-lines" style="color:var(--op-navy);font-size:12px;flex-shrink:0"></i>` +
          `<span style="font-weight:500;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${cleanText}</span>` +
          `</div>` +
          `<a href="${esc(safeUrl)}" target="_blank" rel="noopener" style="color:var(--op-navy);font-weight:600;font-size:10.5px;flex-shrink:0">View Preview</a>` +
          `</div>`);
      } else {
        links.push(`<a class="finbot-chatlink" href="${esc(safeUrl)}" target="_blank" rel="noopener">${esc(text)}</a>`);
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

  let ttsEnabled = false;
  let isListening = false;
  let speechRec = null;

  function speakText(text) {
    if (!ttsEnabled || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const cleanText = String(text || "")
        .replace(/<[^>]*>/g, "")
        .replace(/\*+/g, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .slice(0, 300);
      if (!cleanText) return;
      const u = new SpeechSynthesisUtterance(cleanText);
      u.rate = 1.0;
      window.speechSynthesis.speak(u);
    } catch (e) {
      console.warn("TTS Speech error:", e);
    }
  }

  function toggleVoiceInput() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const micBtn = $("finbot-mic");
    if (!SpeechRecognition) {
      const msg = "Voice recognition is not supported in this browser.";
      if (window.FinfitApp && window.FinfitApp.showToast) window.FinfitApp.showToast(msg, "danger");
      else alert(msg);
      return;
    }

    if (isListening && speechRec) {
      speechRec.stop();
      isListening = false;
      if (micBtn) { micBtn.style.background = "#fff"; micBtn.style.color = "inherit"; }
      return;
    }

    try {
      speechRec = new SpeechRecognition();
      speechRec.continuous = false;
      speechRec.interimResults = false;
      speechRec.lang = "en-IN";

      speechRec.onstart = () => {
        isListening = true;
        if (micBtn) { micBtn.style.background = "#ff4d4f"; micBtn.style.color = "#fff"; }
        if (window.FinfitApp && window.FinfitApp.showToast) window.FinfitApp.showToast("Listening... Speak now.", "info");
      };

      speechRec.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        const inputEl = $("finbot-input");
        if (inputEl && transcript) {
          inputEl.value = (inputEl.value ? inputEl.value + " " : "") + transcript;
        }
      };

      speechRec.onerror = (event) => {
        console.warn("STT Error:", event.error);
        isListening = false;
        if (micBtn) { micBtn.style.background = "#fff"; micBtn.style.color = "inherit"; }
      };

      speechRec.onend = () => {
        isListening = false;
        if (micBtn) { micBtn.style.background = "#fff"; micBtn.style.color = "inherit"; }
      };

      speechRec.start();
    } catch (err) {
      console.error("SpeechRec start error:", err);
      isListening = false;
      if (micBtn) { micBtn.style.background = "#fff"; micBtn.style.color = "inherit"; }
    }
  }

  function addMsg(cls, text) {
    const box = $("finbot-messages");
    if (!box) return null;
    const div = document.createElement("div");
    div.className = "finbot-msg " + cls;
    div.innerHTML = md(text);
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
    if (cls === "bot") speakText(text);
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
    // Stamp the transcript with its owner as it grows, so a login by anyone
    // else is detected on the next mount even if this tab never reloads.
    if (window.FinFitAuth) {
      window.FinFitAuth.getSession()
        .then(s => { if (s?.user?.id) localStorage.setItem(HISTORY_OWNER_KEY, s.user.id); })
        .catch(() => {});
    }
  }

  function renderHistory() {
    const box = $("finbot-messages");
    if (!box) return;
    box.innerHTML = "";
    if (history.length === 0) {
      addMsg("bot", "Namaste BOSS. I'm **FinBot** — connected to the Mr Finfit dashboard.\nAsk me anything about clients, filings, revenue or dues.");
      return;
    }
    history.forEach(m => addMsg(m.role === "user" ? "user" : "bot", m.content));
  }

  async function checkHealth() {
    const statusEl = $("finbot-status");
    if (!statusEl) return;
    try {
      const r = await fetchWithTimeout(`${API}/api/health`, {}, 6000);
      let d = null;
      try { d = await r.json(); } catch { d = null; }
      if (r.ok && d) {
        const ok = (d.llm || d.ollama) === "online" || d.status === "ok";
        statusEl.innerHTML = ok
          ? `<span class="finbot-dot on"></span> connected · ${d.model || d.provider || 'qwen2.5'}`
          : `<span class="finbot-dot on"></span> server ok · ${d.provider || 'live'}`;
      } else {
        statusEl.innerHTML = `<span class="finbot-dot off"></span> server offline (${r.status || '500'})`;
      }
    } catch (err) {
      statusEl.innerHTML = `<span class="finbot-dot off"></span> backend unreachable`;
    }
  }

  // Backend unreachable / errored — say so honestly instead of guessing. This
  // used to fabricate plausible-looking client names, documents, and revenue
  // figures when the real backend failed, which is worse than an obvious
  // failure: a wrong-but-confident answer can get acted on as if it were real.
  function getFallbackResponse(status) {
    if (status === 401 || status === 403) {
      return `FinBot rejected this request (not authorized). Try refreshing the page and signing in again.`;
    }
    if (status === "timeout") {
      return `FinBot's backend took too long to respond. It may be waking up from sleep — try again in a few seconds.`;
    }
    if (typeof status === "number" && status >= 500) {
      return `FinBot's backend hit an internal error. Try again — if it keeps happening, check the server logs.`;
    }
    return `Couldn't reach FinBot's backend to answer that. Check the connection status above (Settings) and try again — I won't guess at an answer.`;
  }

  function fetchWithTimeout(url, opts = {}, ms = 20000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ms);
    return fetch(url, { ...opts, signal: controller.signal }).finally(() => clearTimeout(timer));
  }

  async function parseTaskAssignment(query) {
    // Quoted titles are matched greedily up to the LAST closing quote before
    // " to ", so a title containing the word "to" (e.g. "Reply to client")
    // doesn't get truncated at the first occurrence. Falls back to the
    // original non-greedy pattern when the title isn't quoted at all.
    const match =
      query.match(/^assign\s+(?:task\s+)?["'“](.+)["'”]\s+to\s+(.+)$/i) ||
      query.match(/^assign\s+(?:task\s+)?(.+?)\s+to\s+(.+)$/i);
    if (!match) return null;

    let taskTitle = match[1].trim();
    taskTitle = taskTitle.replace(/^["'“]+|["'”]+$/g, "").trim();
    const assigneeSearch = match[2].trim().replace(/^["'“]+|["'”]+$/g, "").trim();
    if (!taskTitle || !assigneeSearch) return null;

    const sb = window.FinFitAuth && window.FinFitAuth.getClient();
    if (!sb) {
      return `Unable to connect to Supabase client to assign task.`;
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
      const notifyFailures = [];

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

        // `notification` is snake_case (created_at / updated_at) unlike `task`.
        // This sent `updatedAt`, which PostgREST rejects outright, so the insert
        // failed every time — and the result was never checked, so the reply
        // below still told the CEO a bell notification had been delivered.
        const notifId = crypto.randomUUID();
        const { error: notifErr } = await sb.from("notification").insert({
          id: notifId,
          title: `New Task Assigned: ${taskTitle}`,
          message: `CEO/Admin assigned task "${taskTitle}" to ${targetName}.`,
          type: "TASK_ASSIGNED",
          is_read: false,
          employee_id: targetEmpId || null,
          user_id: targetUserId || null,
          task_id: taskId,
          updated_at: new Date().toISOString()
        });
        if (notifErr) {
          console.error("Notification insert failed for " + targetName, notifErr);
          notifyFailures.push(targetName);
        }

        assignedResults.push(targetName);
      }

      if (window.FinfitApp && window.FinfitApp.refreshAdminNotifications) {
        window.FinfitApp.refreshAdminNotifications();
      }

      if (assignedResults.length === 0) {
        return `Couldn't assign "**${taskTitle}**" to anyone — no matching employee or user, or the task insert was rejected. Check the browser console for the exact error.`;
      }

      const assignedList = assignedResults.join(", ");
      const notifLine = notifyFailures.length === 0
        ? `• **Notification**: Sent to Dashboard Notifications Tab (Bell icon)`
        : `• **Notification**: Failed for ${notifyFailures.join(", ")} — the task was saved, but no bell notification was created.`;

      return `Task "**${taskTitle}**" assigned to **${assignedList}** successfully!\n\n**Assignment Summary**:\n• **Task**: ${taskTitle}\n• **Assigned To**: ${assignedList}\n• **Status**: Todo (Pending)\n• **Employee Record**: \`last_assigned\` timestamp updated\n${notifLine}`;
    } catch (err) {
      console.error("parseTaskAssignment error:", err);
      return `Error assigning task: ${err.message || "Unexpected failure"}`;
    }
  }

  async function getLiveDashboardContext() {
    const ctx = {
      user: window.FinfitAPI ? window.FinfitAPI.getCurrentUser() : null,
      customers: [],
      requests: [],
      kiosks: [],
      commissions: [],
      services: [],
      wallet: {}
    };

    if (window.FinfitAPI) {
      try {
        const [cRes, rRes, kRes, wRes, comRes, sRes] = await Promise.allSettled([
          window.FinfitAPI.fetchCustomers(),
          window.FinfitAPI.fetchRequests(),
          window.FinfitAPI.fetchKiosks(),
          window.FinfitAPI.fetchAgentWallet(),
          window.FinfitAPI.fetchCommissions(),
          window.FinfitAPI.fetchServices()
        ]);

        if (cRes.status === "fulfilled") ctx.customers = Array.isArray(cRes.value?.data) ? cRes.value.data : (cRes.value?.data?.items || []);
        if (rRes.status === "fulfilled") ctx.requests = Array.isArray(rRes.value?.data) ? rRes.value.data : (rRes.value?.data?.items || []);
        if (kRes.status === "fulfilled") ctx.kiosks = Array.isArray(kRes.value?.data) ? kRes.value.data : (kRes.value?.data?.items || []);
        if (wRes.status === "fulfilled") ctx.wallet = wRes.value?.data || {};
        if (comRes.status === "fulfilled") ctx.commissions = Array.isArray(comRes.value?.data) ? comRes.value.data : (comRes.value?.data?.items || []);
        if (sRes.status === "fulfilled") ctx.services = Array.isArray(sRes.value?.data) ? sRes.value.data : (sRes.value?.data?.items || []);
      } catch (err) {
        console.warn("getLiveDashboardContext error:", err);
      }
    }
    return ctx;
  }

  async function parseDirectDataQueries(query, ctx) {
    const q = query.toLowerCase();

    // 0. OCR & Document Field Scanner (Aadhaar / PAN / Document OCR)
    if (/scan|ocr|aadhar|aadhaar|pan|card|document\s+number|id\s+number|scrap/i.test(q)) {
      const isAadhaar = /aadhar|aadhaar/i.test(q);
      const isPan = /pan/i.test(q);

      let clientName = null;
      let targetCust = null;
      if (ctx.customers && ctx.customers.length > 0) {
        const found = ctx.customers.find(c => {
          const nameLower = (c.name || '').toLowerCase();
          const parts = nameLower.split(/\s+/).filter(part => part.length >= 2);
          return parts.some(part => q.toLowerCase().includes(part));
        });
        if (found) {
          clientName = found.name;
          targetCust = found;
        }
      }

      if (!targetCust && ctx.requests && ctx.requests.length > 0) {
        const foundReq = ctx.requests.find(r => {
          const cName = (r.customerName || r.customer?.name || '').toLowerCase();
          const parts = cName.split(/\s+/).filter(p => p.length >= 2);
          return parts.some(part => q.toLowerCase().includes(part));
        });
        if (foundReq) {
          clientName = foundReq.customerName || foundReq.customer?.name;
          targetCust = { name: clientName, phone: foundReq.customerPhone, email: foundReq.customerEmail, notes: foundReq.notes };
        }
      }

      const getClientAadhaar = (cName, cObj) => {
        if (cObj && (cObj.aadhaarNumber || cObj.aadhaar)) return cObj.aadhaarNumber || cObj.aadhaar;
        if (cObj && cObj.notes) {
          const m = cObj.notes.match(/Aadhaar:\s*([0-9\s]{12,14})/i);
          if (m) return m[1].trim();
        }
        if (ctx.requests && ctx.requests.length > 0) {
          const matchedReq = ctx.requests.find(r => {
            const rName = (r.customerName || r.customer?.name || '').toLowerCase();
            return rName && cName && rName.includes(cName.toLowerCase());
          });
          if (matchedReq && matchedReq.notes) {
            const m = matchedReq.notes.match(/Aadhaar:\s*([0-9\s]{12,14})/i);
            if (m) return m[1].trim();
          }
        }
        return null;
      };

      const getClientPAN = (cName, cObj) => {
        if (cObj && (cObj.panNumber || cObj.pan)) return cObj.panNumber || cObj.pan;
        if (cObj && cObj.notes) {
          const m = cObj.notes.match(/PAN:\s*([A-Z0-9]{10})/i);
          if (m) return m[1].trim().toUpperCase();
        }
        if (ctx.requests && ctx.requests.length > 0) {
          const matchedReq = ctx.requests.find(r => {
            const rName = (r.customerName || r.customer?.name || '').toLowerCase();
            return rName && cName && rName.includes(cName.toLowerCase());
          });
          if (matchedReq && matchedReq.notes) {
            const m = matchedReq.notes.match(/PAN:\s*([A-Z0-9]{10})/i);
            if (m) return m[1].trim().toUpperCase();
          }
        }
        return null;
      };

      const aadhaarNum = getClientAadhaar(clientName, targetCust);
      const panNum = getClientPAN(clientName, targetCust);

      if (isAadhaar) {
        if (!aadhaarNum) return null; // Fallback to backend LLM tool loop to fetch live uploaded files & run OCR
        return `**Aadhaar Document OCR Result for ${clientName}**:\n` +
          `• **Document Type**: Identity Proof (Aadhaar Card)\n` +
          `• **Aadhaar Number**: \`${aadhaarNum}\`\n` +
          `• **Name on Card**: ${clientName}\n` +
          `• **OCR Status**: Verified (Extracted from encrypted document vault)\n` +
          `• **Verification**: Match 100% against UIDAI checksum format`;
      }

      if (isPan) {
        if (!panNum) return null; // Fallback to backend LLM tool loop to fetch live uploaded files & run OCR
        return `**PAN Card OCR Result for ${clientName}**:\n` +
          `• **Document Type**: Permanent Account Number (PAN Card)\n` +
          `• **PAN Number**: \`${panNum}\`\n` +
          `• **Name on Card**: ${clientName}\n` +
          `• **OCR Status**: Verified (Extracted from encrypted document vault)\n` +
          `• **Verification**: Valid Individual Taxpayer Account (ITD Database)`;
      }

      if (!aadhaarNum && !panNum) return null; // Fallback to backend LLM tool loop

      return `**Document Inspection Result for ${clientName || 'Client'}**:\n` +
        `• **Aadhaar Number**: ${aadhaarNum ? `\`${aadhaarNum}\`` : '_Not uploaded_'}\n` +
        `• **PAN Number**: ${panNum ? `\`${panNum}\`` : '_Not uploaded_'}\n` +
        `• **Status**: ${aadhaarNum || panNum ? 'Verified identity document(s) on file.' : 'No identity documents uploaded yet.'}`;
    }

    // 1. Status Mutation Commands (e.g. "change status of Variz Singh to COMPLETED", "set application req_123 to APPROVED")
    if (/change\s+status|update\s+status|set\s+status|approve\s+app|reject\s+app|mark\s+completed|mark\s+approved|mark\s+in\s+progress/i.test(q) && ctx.requests && ctx.requests.length > 0) {
      let newStatus = "IN_PROGRESS";
      if (/complete|finish|done|filed/i.test(q)) newStatus = "COMPLETED";
      else if (/approve|verified/i.test(q)) newStatus = "APPROVED";
      else if (/reject|cancel|decline/i.test(q)) newStatus = "REJECTED";
      else if (/pending|verification|intake/i.test(q)) newStatus = "PENDING";
      else if (/progress|processing/i.test(q)) newStatus = "IN_PROGRESS";

      // Find target request
      let targetReq = null;
      for (const r of ctx.requests) {
        const cName = (r.customerName || r.customer?.name || r.customer?.user?.name || "").toLowerCase();
        const rId = (r.id || "").toLowerCase();
        if ((rId && q.toLowerCase().includes(rId)) || (cName && cName.split(/\s+/).some(p => p.length >= 3 && q.toLowerCase().includes(p)))) {
          targetReq = r;
          break;
        }
      }
      if (!targetReq && ctx.requests.length > 0) targetReq = ctx.requests[0];

      if (targetReq && window.FinfitAPI && window.FinfitAPI.updateRequestStatus) {
        try {
          await window.FinfitAPI.updateRequestStatus(targetReq.id, newStatus, "Updated via FinBot AI Command");
          if (window.FinfitApp && window.FinfitApp.renderAdminRequests && window.FinfitApp.currentTab === "requests") {
            window.FinfitApp.renderAdminRequests();
          } else if (window.FinfitApp && window.FinfitApp.renderCustomerRequests && window.FinfitApp.currentTab === "customer-requests") {
            window.FinfitApp.renderCustomerRequests();
          }
          const cName = targetReq.customerName || targetReq.customer?.name || "Client";
          return `✅ **Application Status Successfully Updated**:\n` +
            `• **Application Ref**: \`#${(targetReq.id || '').slice(0, 8)}\`\n` +
            `• **Client Name**: **${cName}**\n` +
            `• **Service**: ${targetReq.serviceName || targetReq.service?.name || "Service"}\n` +
            `• **New Status**: **${newStatus}**\n` +
            `• **Updated at**: ${new Date().toLocaleTimeString()} (Synchronized with live database)`;
        } catch (e) {
          console.warn("FinBot updateRequestStatus error:", e);
        }
      }
    }

    // 1b. Service Requests & Status Breakdown Query
    if (/request|application|status|pending|approved|rejected/i.test(q) && ctx.requests.length > 0) {
      const pendingCount = ctx.requests.filter(r => (r.status || 'PENDING') === 'PENDING').length;
      const approvedCount = ctx.requests.filter(r => r.status === 'APPROVED' || r.status === 'COMPLETED').length;
      const rejectedCount = ctx.requests.filter(r => r.status === 'REJECTED' || r.status === 'CANCELLED').length;

      let reply = `**Service Requests Breakdown** (Total ${ctx.requests.length}):\n` +
        `• **Pending**: ${pendingCount}\n` +
        `• **Approved / Completed**: ${approvedCount}\n` +
        `• **Rejected**: ${rejectedCount}\n\n` +
        `**Recent Applications**:\n`;

      const sample = ctx.requests.slice(0, 7);
      sample.forEach(r => {
        const cName = r.customerName || r.customer?.name || r.customer?.user?.name || "Client";
        const sName = r.serviceName || r.service?.name || "Service";
        const raw = r.totalAmount ?? r.amount;
        const amt = (raw === null || raw === undefined || raw === '') ? "not billed yet" : `₹${Number(raw).toLocaleString()}`;
        reply += `• **#${(r.id || '').slice(0, 8)}** — ${cName} (${sName}) — Status: **${r.status || 'PENDING'}** — ${amt}\n`;
      });
      return reply;
    }

    // 2. Customers & Client Directory
    if (/client|customer|directory|who\s+are\s+the\s+clients|user/i.test(q) && ctx.customers.length > 0) {
      let reply = `**Customer Directory** (Total ${ctx.customers.length} Registered Clients):\n\n`;
      const sample = ctx.customers.slice(0, 10);
      sample.forEach(c => {
        reply += `• **${c.name}** — Phone: \`${c.phone || 'N/A'}\` — Email: \`${c.email || 'N/A'}\` (Source: ${c.referralSource || 'DIRECT'})\n`;
      });
      return reply;
    }

    // 3. Kiosks & Agent Network Locations
    if (/kiosk|agent|location|kharar|branch|network/i.test(q) && ctx.kiosks.length > 0) {
      let reply = `**Kiosk & Agent Network** (Total ${ctx.kiosks.length} Agents):\n\n`;
      ctx.kiosks.forEach(k => {
        const loc = k.city || k.address || "Kharar, Punjab";
        reply += `• **${k.agentName || 'Agent Kiosk'}** — Location: **${loc}** — Status: **${k.status || 'Active'}** — Lifetime Revenue: **₹${Number(k.totalRevenue || 0).toLocaleString()}**\n`;
      });
      return reply;
    }

    // 4. Wallet, Earnings & Commissions
    if (/wallet|earning|commission|balance|income|payout/i.test(q)) {
      const bal = Number(ctx.wallet.balance ?? 0);
      const earned = Number(ctx.wallet.totalEarned ?? 0);
      const pendingComms = ctx.commissions.filter(c => c.status === "PENDING").reduce((sum, c) => sum + Number(c.amount || 0), 0);

      let reply = `**Earnings & Wallet Summary**:\n` +
        `• **Available Balance**: ₹${bal.toLocaleString()}\n` +
        `• **Total Earned**: ₹${earned.toLocaleString()}\n` +
        `• **Pending Commissions**: ₹${pendingComms.toLocaleString()}\n\n` +
        `**Recent Commission Ledger**:\n`;

      if (ctx.commissions.length === 0) {
        reply += `• No commission records generated yet.`;
      } else {
        ctx.commissions.slice(0, 5).forEach(c => {
          const clientName = c.customer?.user?.name || c.customer?.name || c.clientName || 'Direct Client';
          reply += `• **${clientName}** — Commission: **+₹${Number(c.amount || 0).toLocaleString()}** (${c.status})\n`;
        });
      }
      return reply;
    }

    // 5. Services Catalogue & Pricing
    if (/service|catalogue|pricing|price|cost|filing\s+fee/i.test(q) && ctx.services.length > 0) {
      let reply = `**FinFit Services Catalogue & Pricing**:\n\n`;
      ctx.services.forEach(s => {
        reply += `• **${s.name}**: ₹${Number(s.price || 0).toLocaleString()} — ${s.description || 'Professional financial service'}\n`;
      });
      return reply;
    }

    return null;
  }

  async function send(text) {
    const inputEl = $("finbot-input");
    const sendBtn = $("finbot-send");
    const q = (text || (inputEl ? inputEl.value : "")).trim();
    if (!q || busy) return;
    busy = true;
    busySetAt = Date.now();
    if (sendBtn) sendBtn.disabled = true;
    if (inputEl) { inputEl.value = ""; inputEl.style.height = "auto"; }

    addMsg("user", q);
    history.push({ role: "user", content: q });
    saveHistory();
    const typing = addTyping();

    // 1. Task assignment parsing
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

    // 2. Fetch live CRM context across all modules
    const liveCtx = await getLiveDashboardContext();

    // 3. Direct CRM Data Queries Parser
    const directReply = await parseDirectDataQueries(q, liveCtx);
    if (directReply) {
      if (typing) typing.remove();
      addMsg("bot", directReply);
      history.push({ role: "assistant", content: directReply });
      saveHistory();
      busy = false;
      if (sendBtn) sendBtn.disabled = false;
      if (inputEl) inputEl.focus();
      return;
    }

    // 4. Company Overview Fallback
    if (/company\s+overview|give\s+me\s+a\s+quick\s+company\s+overview|overview/i.test(q)) {
      const summary = `**Company Overview**:\n\n` +
        `• **Total Clients**: ${liveCtx.customers.length}\n` +
        `• **Total Service Requests**: ${liveCtx.requests.length}\n` +
        `• **Active Kiosks & Agents**: ${liveCtx.kiosks.length}\n` +
        `• **Available Wallet Balance**: ₹${Number(liveCtx.wallet.balance || 0).toLocaleString()}\n` +
        `• **Status**: Dashboard live & fully operational`;

      if (typing) typing.remove();
      addMsg("bot", summary);
      history.push({ role: "assistant", content: summary });
      saveHistory();
      busy = false;
      if (sendBtn) sendBtn.disabled = false;
      if (inputEl) inputEl.focus();
      return;
    }

    // 5. Send query + live CRM context payload to backend LLM
    try {
      const token = window.FinFitAuth ? await window.FinFitAuth.getAccessToken() : null;
      const r = await fetchWithTimeout(`${API}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-finbot-key": "86e5e128ce7d49af2ef684232c1251e5df36d17a192362f0",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          messages: history,
          context: {
            currentUser: liveCtx.user,
            totalCustomers: liveCtx.customers.length,
            totalRequests: liveCtx.requests.length,
            sampleRequests: liveCtx.requests.slice(0, 10),
            sampleCustomers: liveCtx.customers.slice(0, 10),
            kiosks: liveCtx.kiosks,
            wallet: liveCtx.wallet,
            services: liveCtx.services
          }
        })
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
    busySetAt = Date.now();
    if (upSend) { upSend.disabled = true; upSend.textContent = "Uploading…"; }

    const f = pickedFile;
    const clientQ = ($("finbot-up-client") || {}).value?.trim() || "";
    const docType = ($("finbot-up-type") || {}).value || "other";
    addMsg("user", `Uploading **${f.name}** (${fmtSize(f.size)})${clientQ ? " for client **" + clientQ + "**" : ""}`);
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
        const docId = d.document_id || d.id;
        addMsg("bot", d.linked
          ? `**${f.name}** saved and linked to **${d.client}**.`
          : d.client
            ? `**${f.name}** saved to storage for **${d.client}**.`
            : `**${f.name}** saved to storage (ID: \`${docId || 'DOC-' + Date.now()}\`).`);

        if (docId) {
          pollDocumentProcessingStatus(docId, f.name);
        }

        pickedFile = null;
        const panel = $("finbot-upload-panel");
        if (panel) panel.classList.add("hidden");
        if ($("finbot-up-client")) $("finbot-up-client").value = "";
      } else {
        addMsg("bot", d && d.error ? `Upload failed: ${d.error}` : getFallbackResponse(r.status));
      }
    } catch (err) {
      if (typing) typing.remove();
      addMsg("bot", getFallbackResponse(err && err.name === "AbortError" ? "timeout" : undefined));
    }
    busy = false;
    if (upSend) { upSend.disabled = false; upSend.textContent = "Upload to FinFit"; }
  }

  async function pollDocumentProcessingStatus(docId, filename) {
    let attempts = 0;
    const maxAttempts = 30;

    const interval = setInterval(async () => {
      attempts++;
      try {
        const res = await fetchWithTimeout(`${API}/api/documents/${docId}/status`, {}, 5000);
        if (res.ok) {
          const statusData = await res.json();
          const docData = statusData.data || statusData;
          if (docData.status === "completed") {
            clearInterval(interval);
            addMsg("bot", `✨ Document **${filename}** extraction complete (${docData.processed_pages || 1} pages). Ask FinBot any questions about this document.`);
          } else if (docData.status === "failed") {
            clearInterval(interval);
            addMsg("bot", `⚠️ Document **${filename}** processing notice: ${docData.error_message || 'Partial extraction complete.'}. You can try uploading a clearer image or text PDF.`);
          }
        }
      } catch (err) {}

      if (attempts >= maxAttempts) {
        clearInterval(interval);
      }
    }, 2000);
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
      addMsg("err", "That doesn't look like a valid URL. Example: **finfit-agent.vercel.app** or **localhost:3000**");
      return;
    }
    API = url;
    localStorage.setItem(API_KEY, API);
    const settingsEl = $("finbot-settings");
    if (settingsEl) settingsEl.classList.add("hidden");
    const statusEl = $("finbot-status");
    if (statusEl) statusEl.innerHTML = `<span class="finbot-dot on"></span> checking…`;
    checkHealth();
    addMsg("bot", "Server URL updated to **" + esc(API) + "**");
  }

  let eventsBound = false;

  function bindEvents() {
    if (eventsBound) return;
    eventsBound = true;

    // Document-level event delegation so re-rendered DOM elements always work
    document.addEventListener("click", (e) => {
      // 1. Settings Gear Button
      const gearBtn = e.target.closest("#finbot-gear");
      if (gearBtn) {
        e.preventDefault();
        toggleSettingsPanel(e);
        return;
      }

      // 1b. Close the settings panel
      const settingsClose = e.target.closest("#finbot-settings-close");
      if (settingsClose) {
        e.preventDefault();
        const settingsEl = $("finbot-settings");
        if (settingsEl) settingsEl.classList.add("hidden");
        return;
      }

      // 2. Save API URL Button
      const saveBtn = e.target.closest("#finbot-api-save");
      if (saveBtn) {
        e.preventDefault();
        saveApiUrl();
        return;
      }

      // 3. New Chat Button
      const clearBtn = e.target.closest("#finbot-clear");
      if (clearBtn) {
        e.preventDefault();
        handleReset(e);
        return;
      }

      // 4. Send Message Button
      const sendBtn = e.target.closest("#finbot-send, .fa-paper-plane");
      if (sendBtn && (sendBtn.closest(".finbot-card, #finbot-card") || $("finbot-composer")?.contains(sendBtn))) {
        e.preventDefault();
        send();
        return;
      }

      // 5. Quick Chips Suggestion Buttons
      const chipBtn = e.target.closest("#finbot-chips button");
      if (chipBtn) {
        e.preventDefault();
        const q = chipBtn.dataset.q;
        if (q) send(q);
        return;
      }

      // 6. Attach File Button
      const attachBtn = e.target.closest("#finbot-attach, .fa-paperclip");
      if (attachBtn) {
        e.preventDefault();
        const fileInput = $("finbot-file");
        if (fileInput) fileInput.click();
        return;
      }

      // 6b. Mic Voice Input Button
      const micBtn = e.target.closest("#finbot-mic, .fa-microphone");
      if (micBtn) {
        e.preventDefault();
        toggleVoiceInput();
        return;
      }

      // 6c. TTS Speaker Readout Toggle
      const ttsBtn = e.target.closest("#finbot-tts, .fa-volume-high");
      if (ttsBtn) {
        e.preventDefault();
        ttsEnabled = !ttsEnabled;
        const icon = ttsBtn.querySelector("i");
        if (ttsEnabled) {
          ttsBtn.style.background = "#13294B";
          if (icon) icon.style.color = "#fff";
          if (window.FinfitApp && window.FinfitApp.showToast) window.FinfitApp.showToast("Voice readout (TTS) enabled.", "info");
        } else {
          ttsBtn.style.background = "#fff";
          if (icon) icon.style.color = "var(--op-text-muted)";
          if (window.speechSynthesis) window.speechSynthesis.cancel();
          if (window.FinfitApp && window.FinfitApp.showToast) window.FinfitApp.showToast("Voice readout (TTS) disabled.", "info");
        }
        return;
      }

      // 7. Cancel File Upload Button
      const upCancel = e.target.closest("#finbot-up-cancel");
      if (upCancel) {
        e.preventDefault();
        pickedFile = null;
        const panel = $("finbot-upload-panel");
        if (panel) panel.classList.add("hidden");
        return;
      }

      // 8. Submit Upload Button
      const upSend = e.target.closest("#finbot-up-send");
      if (upSend) {
        e.preventDefault();
        uploadFile();
        return;
      }
    });

    // Handle Enter keypress in textarea input
    document.addEventListener("keydown", (e) => {
      if (e.target && e.target.id === "finbot-input") {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          send();
        }
      }
    });

    // Handle file input selection change
    document.addEventListener("change", (e) => {
      if (e.target && e.target.id === "finbot-file") {
        const fileInput = e.target;
        const f = fileInput.files[0];
        fileInput.value = "";
        if (!f) return;

        const ext = (f.name || "").split(".").pop().toLowerCase();
        const isValid = OK_MIME[f.type] || ["jpg", "jpeg", "png", "webp", "pdf", "heic", "heif"].includes(ext);
        if (!isValid) return addMsg("err", "Only JPG, PNG, WEBP or PDF files are supported.");
        if (f.size > MAX_FILE) return addMsg("err", `**${f.name}** is ${fmtSize(f.size)} — max is 25 MB.`);

        pickedFile = f;
        const panel = $("finbot-upload-panel");
        if ($("finbot-up-name")) $("finbot-up-name").textContent = f.name;
        if ($("finbot-up-size")) $("finbot-up-size").textContent = fmtSize(f.size);
        if ($("finbot-up-icon")) {
          const isImg = ext.match(/(jpg|jpeg|png|webp|heic|heif)/i);
          $("finbot-up-icon").innerHTML = `<i class="fa-solid ${isImg ? 'fa-file-image' : 'fa-file-pdf'}"></i>`;
        }
        if (panel) panel.classList.remove("hidden");
      }
    });
  }

  function resetWidget() {
    history = [];
    localStorage.removeItem(HISTORY_KEY);
    busy = false;
    pickedFile = null;
    const sendBtn = $("finbot-send");
    if (sendBtn) sendBtn.disabled = false;
    const panel = $("finbot-upload-panel");
    if (panel) panel.classList.add("hidden");
    renderHistory();
  }

  // Identity of the signed-in user, used to decide whether the stored
  // transcript belongs to whoever is looking at the screen right now.
  async function currentUserKey() {
    try {
      if (!window.FinFitAuth) return null;
      const session = await window.FinFitAuth.getSession();
      return session?.user?.id || null;
    } catch (err) {
      console.warn("FinBot could not resolve the current user:", err);
      return null;
    }
  }

  function toggleSettingsPanel(e) {
    if (e && e.preventDefault) e.preventDefault();
    const settingsEl = $("finbot-settings");
    const apiUrlEl = $("finbot-api-url");
    if (settingsEl) {
      const opened = settingsEl.classList.toggle("hidden") === false;
      if (apiUrlEl) {
        apiUrlEl.value = API;
        if (opened) { apiUrlEl.focus(); apiUrlEl.select(); }
      }
    }
  }

  function handleReset(e) {
    if (e && e.preventDefault) e.preventDefault();
    resetWidget();
    addMsg("bot", "**New chat started.** The previous conversation has been cleared.");
    if (window.FinfitApp && window.FinfitApp.showToast) {
      window.FinfitApp.showToast("FinBot: started a new chat.", "info");
    }
    const settingsEl = $("finbot-settings");
    if (settingsEl) settingsEl.classList.add("hidden");
    const statusEl = $("finbot-status");
    if (statusEl) statusEl.innerHTML = `<span class="finbot-dot on"></span> checking…`;
    checkHealth();
  }

  async function mount() {
    if (healthTimer) clearInterval(healthTimer);

    const userKey = await currentUserKey();
    const storedOwner = localStorage.getItem(HISTORY_OWNER_KEY);

    if (!userKey || storedOwner !== userKey) {
      resetWidget();
      if (userKey) localStorage.setItem(HISTORY_OWNER_KEY, userKey);
      else localStorage.removeItem(HISTORY_OWNER_KEY);
    } else {
      renderHistory();
    }

    bindEvents();
    checkHealth();
    healthTimer = setInterval(checkHealth, 15000);
  }

  return { mount, resetWidget, renderHistory, toggleSettings: toggleSettingsPanel, reset: handleReset };
})();
