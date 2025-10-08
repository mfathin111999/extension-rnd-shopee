// popup.js
const listEl = document.getElementById('list');
const countEl = document.getElementById('count');
const filterEl = document.getElementById('filter');
const clearBtn = document.getElementById('clear');
const refreshBtn = document.getElementById('refresh');
const exportBtn = document.getElementById('export');
const injectStatusEl = document.getElementById('inject-status');

async function fetchCaptures() {
  return new Promise((res) => {
    chrome.runtime.sendMessage({ type: 'GET_CAPTURES' }, (resp) => {
      res(resp && resp.captures ? resp.captures : []);
    });
  });
}

function render(list) {
  listEl.innerHTML = '';
  for (const item of list) {
    const li = document.createElement('li');
    const meta = document.createElement('div');
    meta.className = 'meta';
    meta.textContent = `${item.timestamp || ''} • ${item.method || ''} ${item.url || ''} • ${item.status || ''}`;
    li.appendChild(meta);
    const body = document.createElement('div');
    body.className = 'body';
    body.textContent = item.body || (item.error ? `Error: ${item.error}` : '<no body>');
    li.appendChild(body);
    listEl.appendChild(li);
  }
  countEl.textContent = `${list.length} captures`;
}

async function loadAndRender() {
  const captures = await fetchCaptures();
  const q = filterEl.value.trim().toLowerCase();
  const filtered = q ? captures.filter(i => (i.url||'').toLowerCase().includes(q) || (''+i.status).includes(q)) : captures;
  render(filtered);
}

filterEl.addEventListener('input', () => loadAndRender());

function setInjectStatusText(text, cls) {
  injectStatusEl.textContent = text;
  injectStatusEl.className = cls || '';
}

function queryInjectionStatusForActiveTab() {
  try {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs && tabs[0];
      if (!tab) { setInjectStatusText('no tab', 'no'); return; }
      chrome.runtime.sendMessage({ type: 'GET_INJECTION_STATUS', payload: { tabId: tab.id } }, (resp) => {
        if (resp && resp.status) {
          setInjectStatusText('ready @ ' + (resp.status.readyAt || ''), 'ok');
        } else {
          setInjectStatusText('not injected', 'no');
        }
      });
    });
  } catch (e) { setInjectStatusText('error', 'no'); }
}

clearBtn.addEventListener('click', () => {
  if (!confirm('Clear all captured items?')) return;
  chrome.runtime.sendMessage({ type: 'CLEAR_CAPTURES' }, (resp) => {
    loadAndRender();
  });
});
refreshBtn.addEventListener('click', () => loadAndRender());

exportBtn.addEventListener('click', async () => {
  const captures = await fetchCaptures();
  const blob = new Blob([JSON.stringify(captures, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `shopee-captures-${new Date().toISOString()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
});

// initial load and status
queryInjectionStatusForActiveTab();
setTimeout(queryInjectionStatusForActiveTab, 1000);
loadAndRender();
