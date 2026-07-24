// Open the side panel when the toolbar icon is clicked
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(console.error);

// Keyboard shortcut (Ctrl+Shift+F) opens the panel too
chrome.commands.onCommand.addListener(async (command) => {
  if (command === "open-finbot") {
    const win = await chrome.windows.getCurrent();
    chrome.sidePanel.open({ windowId: win.id }).catch(console.error);
  }
});
