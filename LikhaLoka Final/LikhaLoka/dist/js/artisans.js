"use strict";

// Artisan cards, maker search, individual stories, and related products.

(function (app) {
  const { main, text } = app.ui;
  function artisanName(id) {
    const data = app.storage.getData();
    return (
      data.artisans.find((artisan) => artisan.id === id)?.name ||
      "Artisan unavailable"
    );
  }

  // Links to the public report a profile is based on (https links only).
  function sourceLine(artisan) {
    try {
      const url = new URL(artisan.source);
      if (url.protocol !== "https:") return "";
      return `<p class="small">Source: <a href="${text(url.href)}" target="_blank" rel="noopener noreferrer">${text(url.hostname.replace(/^www\./, ""))}</a></p>`;
    } catch {
      return "";
    }
  }

  function avatar(artisan) {
    return artisan.photo
      ? `<img class="maker-avatar" src="${text(app.ui.imageUrl(artisan.photo))}" alt="Photo of ${text(artisan.name)}">`
      : `<div class="maker-avatar" aria-hidden="true">${text(artisan.name.slice(0, 1))}</div>`;
  }

  function makerCard(artisan) {
    return `<article class="maker-card">${avatar(artisan)}<h3>${text(artisan.name)}</h3><p class="meta">${text(artisan.location)}</p><p>${text(artisan.specialization)}</p><a href="artisan.html?id=${encodeURIComponent(artisan.id)}">Meet the maker</a></article>`;
  }

  function renderArtisans() {
    const data = app.storage.getData();
    main.innerHTML = app.ui.pageMarkup;
    const update = () => {
      const query = document.getElementById("maker-search").value.toLowerCase();
      const makers = data.artisans.filter((item) =>
        [item.name, item.location, item.specialization]
          .join(" ")
          .toLowerCase()
          .includes(query),
      );
      document.getElementById("maker-grid").innerHTML =
        makers.map(makerCard).join("") ||
        '<p role="status">No matching makers found.</p>';
    };
    document.getElementById("maker-search").oninput = update;
    update();
  }

  function renderArtisan(id) {
    const data = app.storage.getData();
    const artisan = data.artisans.find((item) => item.id === id);
    if (!artisan) return app.ui.notFound();
    main.innerHTML = `<section class="wrap section"><a href="artisans.html">All artisans</a><div class="profile-head">${avatar(artisan)}<div><span class="eyebrow">Artisan profile</span><h1>${text(artisan.name)}</h1><p>${text(artisan.location)} · ${text(artisan.specialization)}</p><button data-message-artisan="${text(artisan.id)}">Message this maker</button></div></div><p class="intro">${text(artisan.biography)}</p>${sourceLine(artisan)}<hr class="divider"><h2>From this maker</h2><div class="grid">${
      app.catalog
        .published()
        .filter((item) => item.artisanId === id)
        .map(app.catalog.productCard)
        .join("") || "<p>No published crafts yet.</p>"
    }</div></section>`;
  }
  app.artisans = { artisanName, avatar, makerCard, renderArtisans, renderArtisan };
})(window.LikhaLoka);
