// background.js - service worker
const STORAGE_KEY = 'shopee_captures_v1';
const MAX_ITEMS = 500;
const INJECTION_STATUS_KEY = 'shopee_injection_status_v1';

async function getStored() {
  return new Promise((res) => {
    chrome.storage.local.get([STORAGE_KEY], (obj) => {
      res(obj[STORAGE_KEY] || []);
    });
  });
}

async function setStored(arr) {
  const o = {};
  o[STORAGE_KEY] = arr;
  return new Promise((res) => chrome.storage.local.set(o, res));
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message && message.type === 'CAPTURE' && message.payload) {
    // store capture
    (async () => {
      try {
        const list = await getStored();
        list.unshift(message.payload);
        if (list.length > MAX_ITEMS) list.length = MAX_ITEMS;
        await setStored(list);
      } catch (e) { console.error('store error', e); }
    })();
    // no response
  } else if (message && message.type === 'INJECTION_READY') {
    // record which tab reported ready
    try {
      const tabId = sender && sender.tab && sender.tab.id;
      if (typeof tabId !== 'undefined') {
        chrome.storage.local.get([INJECTION_STATUS_KEY], (obj) => {
          const status = obj[INJECTION_STATUS_KEY] || {};
          status[tabId] = { readyAt: message.payload && message.payload.timestamp || new Date().toISOString() };
          const o = {};
          o[INJECTION_STATUS_KEY] = status;
          chrome.storage.local.set(o, () => {});
        });
      }
    } catch (e) { console.error('injection ready store error', e); }
  } else if (message && message.type === 'GET_INJECTION_STATUS') {
    // reply with stored status for a tabId passed in payload.tabId
    (async () => {
      const tabId = message.payload && message.payload.tabId;
      chrome.storage.local.get([INJECTION_STATUS_KEY], (obj) => {
        const status = obj[INJECTION_STATUS_KEY] || {};
        sendResponse({ ok: true, status: status[tabId] || null });
      });
    })();
    return true;
  } else if (message && message.type === 'GET_CAPTURES') {
    (async () => {
      const list = await getStored();
      sendResponse({ ok: true, captures: list });
    })();
    // indicate we'll respond asynchronously
    return true;
  } else if (message && message.type === 'CLEAR_CAPTURES') {
    (async () => {
      await setStored([]);
      sendResponse({ ok: true });
    })();
    return true;
  }
});
