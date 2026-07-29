// FinBot Background Service Worker
// Supports both Chrome (chrome.sidePanel) and Opera (opr.sidebarAction)

const isOpera = typeof opr !== "undefined" && opr && typeof opr.sidebarAction !== "undefined";
const hasChromeSidePanel = typeof chrome !== "undefined" && chrome.sidePanel;

// Chrome: Enable side panel on toolbar icon click
if (hasChromeSidePanel) {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(console.error);
}

// Toolbar icon click — opens side panel (Chrome) or sidebar (Opera)
chrome.action.onClicked.addListener(async (tab) => {
  if (isOpera) {
    // Opera uses opr.sidebarAction to open the sidebar
    try {
      opr.sidebarAction.open();
    } catch (e) {
      console.warn("Opera sidebarAction.open() failed:", e);
    }
  } else if (hasChromeSidePanel) {
    try {
      const win = await chrome.windows.getCurrent();
      await chrome.sidePanel.open({ windowId: win.id });
    } catch (e) {
      console.warn("chrome.sidePanel.open() failed:", e);
    }
  }
});

// Keyboard shortcut (Ctrl+Shift+F) — works on Chrome & Opera
chrome.commands.onCommand.addListener(async (command) => {
  if (command === "open-finbot") {
    if (isOpera) {
      try {
        opr.sidebarAction.open();
      } catch (e) {
        console.warn("Opera sidebarAction.open() failed:", e);
      }
    } else if (hasChromeSidePanel) {
      try {
        const win = await chrome.windows.getCurrent();
        await chrome.sidePanel.open({ windowId: win.id });
      } catch (e) {
        console.warn("chrome.sidePanel.open() failed:", e);
      }
    }
  }
});
