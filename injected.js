// injected.js
(function () {
  let all = [
    { name: "target", url: "/api/v4/search/search_items" },
    { name: "target_user", url: "/api/v4/search/search_user" },
    { name: "recommend_detail", url: "/api/v4/recommend/product_detail_page" },
    { name: "recommend_post", url: "/api/v4/recommend/recommend_post" },
  ];

  function sendProducts(data, type) {
    try {
      if (!data) return;
      let items = [];

      if (type == "target") {
        items = data.items || [];
      } else if (type == "target_user") {
        items = data.data.users[0].items || [];
      } else if (type == "recommend_detail") {
        items = data.data.sections[0].units || [];
      } else if (type == "recommend_post") {
        items = data.data.sections[0]?.data.item || [];
      } else {
        return;
      }

      window.postMessage(
        {
          __SHOPEE_RESEARCH_CAPTURE__: true,
          payload: mapIntoDetail(items),
          type: type,
        },
        "*"
      );
    } catch (e) {
      // ignore parsing errors
    }
  }

  function mapIntoDetail(data) {

    if (!data) return;

    return data.map((p) => ({
      itemid: p?.item_basic?.itemid || p.itemid,
      shopid: p?.item_basic?.shopid || p.shopid,
      name: p.item_basic?.name || p.name || "",
      sold: p.item_basic?.sold || p.sold || 0,
      favorite: p.item_basic?.liked_count || p.liked_count || 0,
      store: p.item_basic?.shop_name || p.shop_name || "",
      ctime: p.item_basic?.ctime || p.ctime || 0,
      rating:
        p.item_basic?.item_rating?.rating_star ||
        p.item_rating?.rating_star ||
        null,
      review:
        p.item_basic?.item_rating?.rating_count[0] ||
        p.item_rating?.rating_count[0] ||
        0,
      catid: p.item_basic?.catid || p.catid || null,
    }));
  }

  const origFetch = window.fetch;
  window.fetch = async function () {
    const resp = await origFetch.apply(this, arguments);
    const url = arguments[0];

    all.map((item) => {
      try {
        if (typeof url === "string" && url.includes(item.url)) {
          resp
            .clone()
            .text()
            .then((txt) => {
              try {
                sendProducts(JSON.parse(txt), item.name);
              } catch (e) {}
            })
            .catch(() => {});
        }
      } catch (e) {}
    });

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
        all.map((item) => {
          try {
            if (this._url && this._url.includes(item.url)) {
              const text = this.responseText;
              try {
                const json = JSON.parse(text);
                sendProducts(json, item.name);
              } catch (e) {}
            }
          } catch (e) {}
        });
      });
      return send.apply(this, arguments);
    };
  }
})();
