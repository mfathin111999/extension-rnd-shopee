(function () {
  let shopeeData = [];
  let shopeeFormated = [];
  let sortState = { key: 'name', order: 'desc' }

  const s = document.createElement("script");
  s.src = chrome.runtime.getURL("injected.js");
  s.onload = () => s.remove();
  (document.head || document.documentElement || document.body).appendChild(s);

  window.addEventListener("message", (event) => {
    if (!event.data || event.data.__SHOPEE_RESEARCH_CAPTURE__ !== true) return;
    shopeeData = event.data.payload;
    shopeeFormated = shopeeData.map((p) => ({
      itemid: p.itemid,
      shopid: p.shopid,
      name: p.item_basic?.name || "",
      price: Math.round((p.item_basic?.price_min || 0) / 100000),
      sold: p.item_basic?.sold || 0,
      favorite: p.item_basic?.liked_count || 0,
      store: p.item_basic?.shop_name || "",
      ctime: p.item_basic?.ctime || 0,
      rating: p.item_basic?.item_rating?.rating_star || null,
      review: p.item_basic?.item_rating?.rating_count[0] || 0,
    }));
  });

  function createTableUI() {
    if (document.getElementById("shopee-research-table")) return;

    const container = document.createElement("div");
    container.id = "shopee-research-table";

    const toggleBtn = document.createElement("button");
    toggleBtn.id = "shopee-research-toggle";
    toggleBtn.textContent = "📊 Lihat Data Produk";

    toggleBtn.onclick = () => {
      container.style.display =
        container.style.display === "none" ? "block" : "none";
      updateTable();
    };

    document.body.appendChild(toggleBtn);
    document.body.appendChild(container);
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
        </tr>
      </thead>
      <tbody>
        ${shopeeFormated
          .map(
            (p) => `
          <tr>
            <td style="border:1px solid #ddd; text-align:right;">${formatCtime(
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
            <td style="border:1px solid #ddd; text-align:right;">${formatNumber(
              p?.sold
            )}</td>
            <td style="border:1px solid #ddd;"><a href="${
              "https://shopee.co.id/shop/" + p.shopid
            }" target="_blank">${p.store}</a></td>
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

        // Sorting logic
        shopeeFormated.sort((a, b) => {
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

        updateTable();
      });
    });
  }

  function processCard(item) {
    if (item.querySelector(".extra-info")) return;

    let urlParams = new URLSearchParams(
      item.querySelector("a.bg-shopee-primary")?.attributes?.href?.value
    );
    let { itemid, shopid } = Object.fromEntries(urlParams.entries());

    let index = shopeeData.findIndex(
      (p) => p.itemid == itemid && p.shopid == shopid
    );

    let items = shopeeData[index] || {};

    let container = item.querySelector("a.contents")?.firstElementChild;

    if (!container) return;

    let info = document.createElement("div");
    info.className = "extra-info";
    info.innerHTML = `
          <div>Upload : ${formatCtime(items?.item_basic?.ctime)}</div>
          <div>Favorite : ${formatNumber(items?.item_basic?.liked_count)}</div>
          <div>Review : ${formatNumber(
            items?.item_basic?.item_rating?.rating_count[0]
          )}</div>
          <div>Sold : ${formatNumber(items?.item_basic?.sold)}</div>
        `;

    container.appendChild(info);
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

    observer.observe(container, { childList: true, subtree: true });
    console.log("ShopeeResearch: MutationObserver aktif ✅");
  }

  const interval = setInterval(() => {
    if (waitForContainer()) clearInterval(interval);
  }, 1000);
})();
