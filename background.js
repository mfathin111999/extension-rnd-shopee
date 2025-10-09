chrome.runtime.onMessage.addListener((msg, sender) => {
  // forward pesan ke popup
  chrome.runtime.sendMessage(msg);
});