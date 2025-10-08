// injected.js
(function () {
  const TARGET = "/api/v4/search/search_items";

  function sendProducts(data, url) {
    try {
      if (!data) return;
      const items = data.items || (data.data && data.data.items);
      console.log(items);

      // if (!items || !Array.isArray(items)) return;
      // for (const it of items) {
      //   const item = it.item_basic || it;
      //   if (!item) continue;
      //   const payload = {
      //     itemid: item.itemid ?? item.item_id ?? null,
      //     shopid: item.shopid ?? null,
      //     name: item.name ?? "",
      //     price: Math.round((item.price_min ?? item.price ?? 0) / 100000),
      //     sold: item.historical_sold ?? item.sold ?? 0,
      //     rating: item.item_rating ? item.item_rating.rating_star : null,
      //     url,
      //   };
      //   // only post minimal, non-sensitive data
      //   window.postMessage({ __SHOPEE_RESEARCH__: true, payload }, "*");
      // }

      window.postMessage(
        { __SHOPEE_RESEARCH_CAPTURE__: true, payload: items },
        "*"
      );
    } catch (e) {
      // ignore parsing errors
    }
  }

  const origFetch = window.fetch;
  window.fetch = async function () {
    const resp = await origFetch.apply(this, arguments);
    const url = arguments[0];
    try {
      if (typeof url === "string" && url.includes(TARGET)) {
        resp
          .clone()
          .text()
          .then((txt) => {
            try {
              sendProducts(JSON.parse(txt), url);
            } catch (e) {}
          })
          .catch(() => {});
      }
    } catch (e) {}
    return resp;
  };

  const X = window.XMLHttpRequest;
  if (X) {
    const open = X.prototype.open;
    const send = X.prototype.send;
    X.prototype.open = function (method, url) {
      this._url = url;
      return open.apply(this, arguments);
    };
    X.prototype.send = function () {
      this.addEventListener("load", function () {
        try {
          if (this._url && this._url.includes(TARGET)) {
            const text = this.responseText;
            try {
              const json = JSON.parse(text);
              sendProducts(json, this._url);
            } catch (e) {}
          }
        } catch (e) {}
      });
      return send.apply(this, arguments);
    };
  }
})();
