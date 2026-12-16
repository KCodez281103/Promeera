(() => {
  const $ = (id) => document.getElementById(id);
  const grid = $("grid"), meta = $("meta");
  const q = $("q"), cat = $("cat"), shop = $("shop"), sort = $("sort");
  let deals = [], updatedAt = null;

  const gbp = (n) => "£" + n.toLocaleString("en-GB", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ago = (iso) => {
    if (!iso) return "";
    const m = Math.round((Date.now() - new Date(iso)) / 60000);
    if (m < 1) return "just now";
    if (m < 60) return m + " min ago";
    const h = Math.round(m / 60);
    return h < 24 ? h + " hr ago" : Math.round(h / 24) + " days ago";
  };

  function fill(select, values) {
    const keep = select.value;
    select.length = 1;
    for (const v of values) select.add(new Option(v, v));
    select.value = keep;
  }

  function card(d) {
    const price = d.price != null ? `<span class="price">${gbp(d.price)}</span>` : `<span class="price" style="font-size:16px">See offer</span>`;
    const was = d.wasPrice ? `<span class="was">${gbp(d.wasPrice)}</span>` : "";
    const off = d.discount ? `<span class="off">${d.discount}% off</span>` : "";
    const img = d.image ? `<img src="${esc(d.image)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : "";
    return `<article class="deal">
      <div class="img">${img}</div>
      <div class="body">
        <h2>${esc(d.title)}</h2>
        <div class="row">${price}${was}${off}</div>
        <div class="retailer">${esc(d.retailer || "Various retailers")}</div>
        <div class="tags">${esc(d.category)} · ${ago(d.postedAt)}${d.heat != null ? ` · ${d.heat}° community rating` : ""}</div>
        <a class="cta" href="${esc(d.url)}" target="_blank" rel="noopener nofollow sponsored">View deal</a>
      </div>
    </article>`;
  }

  function render() {
    const term = q.value.trim().toLowerCase();
    let list = deals.filter((d) =>
      (!cat.value || d.category === cat.value) &&
      (!shop.value || d.retailer === shop.value) &&
      (!term || `${d.title} ${d.retailer} ${d.category}`.toLowerCase().includes(term)));
    const by = {
      new: (a, b) => (b.postedAt || "").localeCompare(a.postedAt || ""),
      popular: (a, b) => (b.heat ?? -1e9) - (a.heat ?? -1e9),
      discount: (a, b) => (b.discount ?? -1) - (a.discount ?? -1),
      low: (a, b) => (a.price ?? 1e9) - (b.price ?? 1e9),
    }[sort.value];
    list = list.slice().sort(by);
    grid.innerHTML = list.length ? list.map(card).join("") : `<p class="notice">No deals match that search right now. Try another word or category.</p>`;
    meta.textContent = `${list.length} live deal${list.length === 1 ? "" : "s"} · updated ${ago(updatedAt)} · source: HotUKDeals community`;
  }

  async function load() {
    try {
      const r = await fetch("/api/deals");
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Deals unavailable");
      deals = data.deals; updatedAt = data.updatedAt;
      fill(cat, [...new Set(deals.map((d) => d.category))].sort());
      fill(shop, [...new Set(deals.map((d) => d.retailer).filter(Boolean))].sort((a, b) => a.localeCompare(b)));
      render();
    } catch (e) {
      grid.innerHTML = "";
      meta.textContent = "We couldn't load deals just now. Please refresh in a minute.";
    }
  }

  for (const el of [q, cat, shop, sort]) el.addEventListener("input", render);
  load();
  setInterval(load, 10 * 60 * 1000);
})();
