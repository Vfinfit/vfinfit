/**
 * Agentation — Visual Feedback & Element Annotation Tool for Finfit Dashboard
 * Enables interactive clicking on any DOM element, note-taking, and copying structured output for AI agents.
 */
(function () {
  if (window.AgentationWidget) return;

  const state = {
    active: false,
    hoveredElement: null,
    annotations: JSON.parse(localStorage.getItem('finfit_agentation_notes') || '[]'),
    activePinModal: null,
  };

  // Helper to compute a clean, unique CSS selector
  function getElementSelector(el) {
    if (!el || el === document.body || el === document.documentElement) return 'body';
    if (el.id) return `#${el.id}`;
    
    let path = [];
    let current = el;
    while (current && current !== document.body && current !== document.documentElement) {
      let selector = current.tagName.toLowerCase();
      if (current.id) {
        selector += `#${current.id}`;
        path.unshift(selector);
        break;
      } else if (current.classList && current.classList.length > 0) {
        const validClasses = Array.from(current.classList).filter(c => !c.startsWith('agentation-') && !c.includes(':'));
        if (validClasses.length > 0) {
          selector += `.${validClasses.slice(0, 2).join('.')}`;
        }
      }
      path.unshift(selector);
      current = current.parentElement;
    }
    return path.join(' > ');
  }

  // Inject Styles
  const style = document.createElement('style');
  style.id = 'agentation-styles';
  style.textContent = `
    .agentation-btn {
      position: fixed;
      bottom: 24px;
      right: 84px;
      z-index: 999998;
      display: flex;
      align-items: center;
      gap: 8px;
      background: #1D24AB;
      color: #ffffff;
      padding: 10px 16px;
      border-radius: 9999px;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 12px;
      font-weight: 700;
      box-shadow: 0 10px 25px -5px rgba(29, 36, 171, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.2);
      border: none;
      cursor: pointer;
      transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
      user-select: none;
    }
    .agentation-btn:hover {
      background: #151a82;
      transform: translateY(-2px);
      box-shadow: 0 14px 30px -5px rgba(29, 36, 171, 0.5);
    }
    .agentation-btn.active {
      background: #dc2626;
      box-shadow: 0 10px 25px -5px rgba(220, 38, 38, 0.4);
    }
    .agentation-badge {
      background: #ffffff;
      color: #1D24AB;
      font-size: 10px;
      font-weight: 800;
      padding: 1px 6px;
      border-radius: 999px;
    }
    .agentation-btn.active .agentation-badge {
      color: #dc2626;
    }

    .agentation-toolbar {
      position: fixed;
      bottom: 76px;
      right: 84px;
      z-index: 999998;
      background: #0f172a;
      color: #ffffff;
      padding: 8px 14px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      gap: 10px;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 11px;
      font-weight: 600;
      box-shadow: 0 12px 35px rgba(0,0,0,0.35);
      border: 1px solid rgba(255,255,255,0.1);
      animation: agentationPop 0.2s ease;
    }
    .agentation-toolbar button {
      background: rgba(255,255,255,0.12);
      color: #ffffff;
      border: none;
      padding: 5px 10px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
      transition: background 0.15s;
    }
    .agentation-toolbar button:hover {
      background: rgba(255,255,255,0.22);
    }
    .agentation-toolbar button.btn-copy {
      background: #1D24AB;
    }
    .agentation-toolbar button.btn-copy:hover {
      background: #2563eb;
    }

    .agentation-highlight {
      position: fixed;
      pointer-events: none;
      z-index: 999990;
      border: 2px dashed #1D24AB;
      background: rgba(29, 36, 171, 0.12);
      border-radius: 4px;
      transition: all 0.08s ease-out;
      display: none;
    }
    .agentation-tooltip {
      position: absolute;
      top: -26px;
      left: 0;
      background: #0f172a;
      color: #fff;
      font-family: monospace;
      font-size: 10px;
      padding: 2px 6px;
      border-radius: 4px;
      white-space: nowrap;
      pointer-events: none;
      box-shadow: 0 4px 10px rgba(0,0,0,0.25);
    }

    .agentation-pin {
      position: absolute;
      z-index: 999995;
      width: 24px;
      height: 24px;
      background: #1D24AB;
      color: #fff;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 800;
      box-shadow: 0 4px 12px rgba(29,36,171,0.5), 0 0 0 2px #fff;
      cursor: pointer;
      transform: translate(-50%, -50%);
      transition: transform 0.15s;
    }
    .agentation-pin:hover {
      transform: translate(-50%, -50%) scale(1.15);
    }

    .agentation-modal {
      position: fixed;
      z-index: 999999;
      background: #ffffff;
      color: #0f172a;
      width: 320px;
      border-radius: 14px;
      box-shadow: 0 20px 50px rgba(0,0,0,0.25), 0 0 0 1px rgba(0,0,0,0.08);
      padding: 16px;
      font-family: system-ui, -apple-system, sans-serif;
    }
    .agentation-modal h4 {
      margin: 0 0 4px;
      font-size: 13px;
      font-weight: 700;
      color: #1D24AB;
    }
    .agentation-modal .selector-code {
      font-family: monospace;
      font-size: 10px;
      background: #f1f5f9;
      padding: 4px 6px;
      border-radius: 6px;
      color: #475569;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      margin-bottom: 10px;
    }
    .agentation-modal textarea {
      width: 100%;
      box-sizing: border-box;
      height: 70px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 8px;
      font-size: 12px;
      font-family: inherit;
      resize: none;
      outline: none;
    }
    .agentation-modal textarea:focus {
      border-color: #1D24AB;
      box-shadow: 0 0 0 2px rgba(29,36,171,0.15);
    }
    .agentation-modal .modal-actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 10px;
    }
    .agentation-modal button {
      padding: 6px 12px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 700;
      border: none;
      cursor: pointer;
    }
    .agentation-modal .btn-cancel { background: #f1f5f9; color: #475569; }
    .agentation-modal .btn-save { background: #1D24AB; color: #fff; }
    .agentation-modal .btn-delete { background: #fee2e2; color: #dc2626; margin-right: auto; }

    @keyframes agentationPop {
      0% { opacity: 0; transform: translateY(6px); }
      100% { opacity: 1; transform: translateY(0); }
    }
  `;
  document.head.appendChild(style);

  // Create UI Elements
  const btn = document.createElement('button');
  btn.className = 'agentation-btn';
  btn.title = 'Toggle Agentation Visual Feedback Mode';
  btn.innerHTML = `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 20h9"></path>
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
    </svg>
    <span>Agentation</span>
    <span class="agentation-badge">${state.annotations.length}</span>
  `;
  document.body.appendChild(btn);

  const toolbar = document.createElement('div');
  toolbar.className = 'agentation-toolbar';
  toolbar.style.display = 'none';
  toolbar.innerHTML = `
    <span style="color:#94a3b8">Annotation Mode ON</span>
    <button class="btn-copy">📋 Copy Feedback</button>
    <button class="btn-clear" style="color:#f87171">Clear All</button>
  `;
  document.body.appendChild(toolbar);

  const highlight = document.createElement('div');
  highlight.className = 'agentation-highlight';
  const tooltip = document.createElement('div');
  tooltip.className = 'agentation-tooltip';
  highlight.appendChild(tooltip);
  document.body.appendChild(highlight);

  const pinContainer = document.createElement('div');
  pinContainer.id = 'agentation-pin-container';
  document.body.appendChild(pinContainer);

  // Render Pins
  function renderPins() {
    pinContainer.innerHTML = '';
    state.annotations.forEach((item, index) => {
      const pin = document.createElement('div');
      pin.className = 'agentation-pin';
      pin.innerText = index + 1;
      pin.style.left = `${item.x}px`;
      pin.style.top = `${item.y}px`;
      pin.title = item.note || 'Annotation';
      pin.addEventListener('click', (e) => {
        e.stopPropagation();
        openPinModal(item, index, item.x, item.y);
      });
      pinContainer.appendChild(pin);
    });
    btn.querySelector('.agentation-badge').innerText = state.annotations.length;
    localStorage.setItem('finfit_agentation_notes', JSON.stringify(state.annotations));
  }

  // Toggle Mode
  btn.addEventListener('click', () => {
    state.active = !state.active;
    btn.classList.toggle('active', state.active);
    toolbar.style.display = state.active ? 'flex' : 'none';
    if (!state.active) {
      highlight.style.display = 'none';
      closePinModal();
    }
  });

  // Track hover in active mode
  document.addEventListener('mousemove', (e) => {
    if (!state.active) return;
    if (e.target.closest('.agentation-btn, .agentation-toolbar, .agentation-modal, .agentation-pin')) {
      highlight.style.display = 'none';
      return;
    }
    state.hoveredElement = e.target;
    const rect = e.target.getBoundingClientRect();
    highlight.style.display = 'block';
    highlight.style.top = `${rect.top}px`;
    highlight.style.left = `${rect.left}px`;
    highlight.style.width = `${rect.width}px`;
    highlight.style.height = `${rect.height}px`;
    tooltip.innerText = getElementSelector(e.target);
  });

  // Click to annotate
  document.addEventListener('click', (e) => {
    if (!state.active) return;
    if (e.target.closest('.agentation-btn, .agentation-toolbar, .agentation-modal, .agentation-pin')) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();

    const selector = getElementSelector(e.target);
    const textSnippet = (e.target.innerText || e.target.textContent || '').slice(0, 80).trim();
    const pageX = e.pageX;
    const pageY = e.pageY;

    openPinModal({
      selector,
      textSnippet,
      note: '',
      x: pageX,
      y: pageY,
      time: new Date().toLocaleTimeString(),
    }, null, pageX, pageY);
  }, true);

  // Pin Modal Logic
  function openPinModal(data, index, pageX, pageY) {
    closePinModal();
    const modal = document.createElement('div');
    modal.className = 'agentation-modal';
    
    // Position modal safely on screen
    const clientX = Math.min(Math.max(20, pageX - window.scrollX), window.innerWidth - 340);
    const clientY = Math.min(Math.max(20, pageY - window.scrollY + 15), window.innerHeight - 220);
    modal.style.left = `${clientX}px`;
    modal.style.top = `${clientY}px`;

    modal.innerHTML = `
      <h4>${index !== null ? `Annotation #${index + 1}` : 'New Element Note'}</h4>
      <div class="selector-code" title="${data.selector}">${data.selector}</div>
      <textarea placeholder="Describe the change, styling update, or instruction for the AI agent...">${data.note || ''}</textarea>
      <div class="modal-actions">
        ${index !== null ? `<button type="button" class="btn-delete">Delete</button>` : ''}
        <button type="button" class="btn-cancel">Cancel</button>
        <button type="button" class="btn-save">Save Note</button>
      </div>
    `;

    document.body.appendChild(modal);
    state.activePinModal = modal;
    const textarea = modal.querySelector('textarea');
    textarea.focus();

    modal.querySelector('.btn-cancel').addEventListener('click', closePinModal);
    modal.querySelector('.btn-save').addEventListener('click', () => {
      const note = textarea.value.trim();
      if (!note && index === null) {
        closePinModal();
        return;
      }
      if (index !== null) {
        state.annotations[index].note = note;
      } else {
        state.annotations.push({ ...data, note });
      }
      renderPins();
      closePinModal();
    });

    if (index !== null) {
      modal.querySelector('.btn-delete').addEventListener('click', () => {
        state.annotations.splice(index, 1);
        renderPins();
        closePinModal();
      });
    }
  }

  function closePinModal() {
    if (state.activePinModal) {
      state.activePinModal.remove();
      state.activePinModal = null;
    }
  }

  // Copy Feedback formatted for AI Coding Agents
  toolbar.querySelector('.btn-copy').addEventListener('click', () => {
    if (state.annotations.length === 0) {
      alert('No annotations recorded yet. Click any element on the dashboard to add a note.');
      return;
    }

    let output = `# Agentation Visual Feedback Report\n`;
    output += `**URL:** ${window.location.href}\n`;
    output += `**Timestamp:** ${new Date().toISOString()}\n\n`;
    output += `## Element Customization Requests:\n\n`;

    state.annotations.forEach((item, idx) => {
      output += `### ${idx + 1}. Element: \`${item.selector}\`\n`;
      if (item.textSnippet) output += `- **Text / Content:** "${item.textSnippet}"\n`;
      output += `- **Requested Change / Note:** ${item.note || 'No specific note provided.'}\n\n`;
    });

    output += `---\nPlease implement the requested modifications precisely targeted at the above DOM selectors and components.`;

    navigator.clipboard.writeText(output).then(() => {
      const copyBtn = toolbar.querySelector('.btn-copy');
      copyBtn.innerText = '✅ Copied to Clipboard!';
      setTimeout(() => {
        copyBtn.innerText = '📋 Copy Feedback';
      }, 2000);
    }).catch(() => {
      prompt('Copy the Agentation output below:', output);
    });
  });

  // Clear Annotations
  toolbar.querySelector('.btn-clear').addEventListener('click', () => {
    if (confirm('Clear all Agentation annotations on this page?')) {
      state.annotations = [];
      renderPins();
    }
  });

  // Initial render
  renderPins();
  window.AgentationWidget = { state, renderPins };
})();
