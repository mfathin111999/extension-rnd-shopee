(function () {
  let shopeeData = [];
  let shopeeAll = [];

  let sortState = { key: "name", order: "desc" };

  let lastScrollTop = 0;

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.action === "activate") {
      const interval = setInterval(() => {
        if (waitForContainer()) clearInterval(interval);
      }, 1000);
    }
  });

  const s = document.createElement("script");
  s.src = chrome.runtime.getURL("injected.js");
  s.onload = () => s.remove();
  (document.head || document.documentElement || document.body).appendChild(s);

  window.addEventListener("message", (event) => {
    if (event.data && event.data.__SHOPEE_RESEARCH_CAPTURE__ === true) {
      let item = event.data.payload || [];
      
      if (event.data.type === "target") {
        shopeeData = item;
        shopeeAll = [...new Set([...shopeeAll, ...item])];
        createTableUI();
      } 
      
      if (event.data.type === "target_user" || event.data.type === "recommend_detail" || event.data.type === "recommend_post") {
        shopeeAll = [...new Set([...shopeeAll, ...item])];
        setTimeout(() => { renderAllCards(); }, 2000);
      }
    
    }
  });

  function setupScrollWatcher() {
    window.addEventListener("scroll", () => {
      const scrollTop =
        document.documentElement.scrollTop || document.body.scrollTop;
      const diff = Math.abs(scrollTop - lastScrollTop);

      // Jika scroll jauh > 300px → kemungkinan batch produk baru
      if (diff > 300) {
        lastScrollTop = scrollTop;
        renderAllCards();
        createTableUI();
      }
    });
  }

  function createTableUI() {
    if (document.getElementById("shopee-research-table")) return;

    let parent = document.querySelector(".shopee-search-item-result");

    const thirdChild = parent.children[1]; // This is the original "Third child" paragraph

    const newParagraph = document.createElement("div");
    newParagraph.id = "shopee-research-table";
    parent.insertBefore(newParagraph, thirdChild);

    setTimeout(() => {
      updateTable();
    }, 1000);
  }

  function updateTable() {
    const container = document.getElementById("shopee-research-table");
    if (!container) return;

    const oldTable = container.querySelector("table");
    if (oldTable) oldTable.remove();

    const html = `
    <table style="width:100%; border-collapse:collapse;" id="productTable">
      <thead>
        <tr style="background:#f5f5f5;">
          <th data-key="ctime" style="border:1px solid #ddd;">Upload</th>
          <th data-key="name" style="border:1px solid #ddd;">Nama</th>
          <th data-key="favorite" style="border:1px solid #ddd;">Favorite</th>
          <th data-key="review" style="border:1px solid #ddd;">Review</th>
          <th data-key="sold" style="border:1px solid #ddd;">Terjual</th> 
          <th data-key="store" style="border:1px solid #ddd;">Toko</th> 
          <th data-key="similar" style="border:1px solid #ddd;">Serupa</th> 
        </tr>
      </thead>
      <tbody>
        ${shopeeData
          .map(
            (p) => `
          <tr>
            <td style="border:1px solid #ddd; text-align:center;">${formatCtime(
              p?.ctime
            )}</td>
            <td style="border:1px solid #ddd;"><a href="${
              "https://shopee.co.id/product/" + p.shopid + "/" + p.itemid
            }" target="_blank">${p.name}</a></td>
            <td style="border:1px solid #ddd; text-align:center;">${formatNumber(
              p?.favorite
            )}</td>
            <td style="border:1px solid #ddd; text-align:center;">${formatNumber(
              p?.review
            )}</td>
            <td style="border:1px solid #ddd; text-align:center;">${formatNumber(
              p?.sold
            )}</td>
            <td style="border:1px solid #ddd; text-align:center;"><a href="${
              "https://shopee.co.id/shop/" + p.shopid
            }" target="_blank">${p.store}</a></td>
            <td style="border:1px solid #ddd; text-align:center;"><a href="https://shopee.co.id/find_similar_products?catid=${
              p.catid
            }&itemid=${p.itemid}&shopid=${
              p.shopid
            }" target="_blank">LINK</a></td>
          </tr>
        `
          )
          .join("")}
      </tbody>
    </table>
  `;
    container.innerHTML = html;

    const headers = container.querySelector("table").querySelectorAll("th");
    headers.forEach((th) => {
      const key = th.dataset.key;
      if (sortState.key === key) {
        th.innerText = th.innerText + (sortState.order === "asc" ? " ▲" : " ▼");
      }
    });

    enableSorting();
  }

  function enableSorting() {
    const table = document.getElementById("productTable");
    if (!table) return;

    const headers = table.querySelectorAll("th");
    headers.forEach((th) => {
      th.addEventListener("click", () => {
        const key = th.getAttribute("data-key");

        const table = document.querySelector("#productTable tbody");
        if (!table) return;

        if (table.children.length === 0) {
          setTimeout(() => {
            updateTable();
          }, 1000);
        }

        const rows = Array.from(table.children);

        shopeeData.sort((a, b) => {
          let valA = a[key];
          let valB = b[key];

          if (sortState.key === key && sortState.order === "asc") {
            return valA > valB ? 1 : -1;
          } else {
            return valA < valB ? 1 : -1;
          }
        });

        sortState.key = key;
        sortState.order = sortState.order === "asc" ? "desc" : "asc";

        shopeeData.forEach((p, i) => {
          const row = rows[i];
          if (!row) return;

          row.cells[0].innerHTML = formatCtime(p?.ctime);
          row.cells[1].innerHTML = `<a href="${
            "https://shopee.co.id/product/" + p.shopid + "/" + p.itemid
          }" target="_blank">${p.name}</a>`;
          row.cells[2].innerText = formatNumber(p?.favorite);
          row.cells[3].innerText = formatNumber(p?.review);
          row.cells[4].innerText = formatNumber(p?.sold);
          row.cells[5].innerHTML = `<a href="${
            "https://shopee.co.id/shop/" + p.shopid
          }" target="_blank">${p.store}</a>`;
        });
      });
    });
  }

  function processCard(item) {
    if (item.querySelector(".extra-info")) return;

    
    url = item.querySelector("a.contents")?.attributes?.href?.value;
    if (!url) return;

    let { itemid, shopid } = parseShopeeURL(url);

    let items = shopeeAll.find(
      (p) => p.itemid == itemid && p.shopid == shopid
    );

    if (!items) return;

    let container = item.querySelector("a.contents")?.firstElementChild;

    if (!container) return;

    let info = document.createElement("div");
    info.className = "extra-info";
    info.innerHTML = `
          <div>Upload : ${formatCtime(items.ctime)}</div>
          <div>Favorite : ${formatNumber(items.favorite)}</div>
          <div>Review : ${formatNumber(items.review)}</div>
          <div>Sold : ${formatNumber(items.sold)}</div>
        `;

    container.appendChild(info);
  }

  function parseShopeeURL(url = location.href) {
    const match = url.match(/i\.(\d+)\.(\d+)/);
    if (!match) return null;
    return {
      shopid: match[1],
      itemid: match[2],
    };
  }

  function formatCtime(ctime) {
    const d = new Date(ctime * 1000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
      2,
      "0"
    )}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(
      2,
      "0"
    )}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  function formatNumber(num) {
    if (num === undefined || num === null) return "";
    return num.toLocaleString("de-DE", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
  }

  // 🧩 Render semua produk yang ada
  function renderAllCards() {
    document.querySelectorAll(".shopee_ic").forEach(processCard);
  }

  // 🧠 Pantau perubahan DOM untuk produk baru
  // Tunggu sampai container produk muncul
  function waitForContainer() {
    const container = document.querySelector(
      ".shopee-search-item-result__items"
    );

    if (container) {
      console.log("ShopeeResearch: container ditemukan ✅");
      observeContainer(container);
      renderAllCards();
      createTableUI();
      setupScrollWatcher();

      return true;
    }

    return false;
  }

  function observeContainer(container) {
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (node.nodeType === 1) {
            if (node.matches(".shopee_ic")) {
              processCard(node);
            } else {
              node.querySelectorAll(".shopee_ic").forEach(processCard);
            }
          }
        }
      }
    });

    observer.observe(container, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
    });
    console.log("ShopeeResearch: MutationObserver aktif ✅");
  }

  const interval = setInterval(() => {
    if (waitForContainer()) clearInterval(interval);
  }, 1000);
})();
