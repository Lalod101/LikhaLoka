"use strict";

// Demo accounts (buyer or artisan), cart, order requests, and two-way messages.
// No real login and no server: everything is saved in this browser, like the rest of the prototype.
(function (app) {
  const { main, text } = app.ui;
  const SESSION_KEY = "likhaloka-session-v1";
  const CATEGORIES = ["Textiles", "Pottery", "Woven goods"];
  const ORDER_STATUSES = ["Requested", "Confirmed", "Completed", "Declined"];
  let tab = "";

  // ---------- Session and data helpers ----------
  function session() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY)) || null;
    } catch {
      return null;
    }
  }

  function saveSession(value) {
    try {
      if (value) localStorage.setItem(SESSION_KEY, JSON.stringify(value));
      else localStorage.removeItem(SESSION_KEY);
    } catch {
      app.ui.toast("Your browser could not save your sign-in.");
    }
  }

  // Copy the data, let `edit` change the copy, then save it.
  function change(edit) {
    const next = structuredClone(app.storage.getData());
    edit(next);
    return app.storage.persist(next);
  }

  const date = (iso) => new Date(iso).toLocaleDateString();
  const find = (list, id) => list.find((item) => item.id === id);

  function artisanOf(inquiry, data) {
    return (
      inquiry.artisanId ||
      find(data.products, inquiry.productId)?.artisanId ||
      ""
    );
  }

  function table(headers, rows) {
    return `<div class="table-scroll"><table><thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows
      .map(
        (cells) =>
          `<tr>${cells.map((cell, i) => `<td data-label="${headers[i]}">${cell}</td>`).join("")}</tr>`,
      )
      .join("")}</tbody></table></div>`;
  }

  const empty = (title, note) =>
    `<div class="empty"><h3>${title}</h3><p>${note}</p></div>`;

  // ---------- Sign in (demo) ----------
  function signIn(after) {
    app.ui.showDialog(
      "Sign in to LikhaLoka",
      `<p class="banner">Demo sign-in: no password, saved only in this browser.</p><div class="actions"><button class="secondary" data-role="buyer">I’m a buyer</button><button class="secondary" data-role="artisan">I’m an artisan</button></div><div id="signin-form"></div>`,
    );
    const finish = (value) => {
      saveSession(value);
      app.ui.dialog.close();
      refresh();
      if (after) after();
    };
    const form = document.getElementById("signin-form");
    document.querySelector("[data-role=buyer]").onclick = () => {
      form.innerHTML = `<form><label>Name<input name="name" required maxlength="100" autocomplete="name"></label><label>Email<input name="email" type="email" required maxlength="200" autocomplete="email"></label><button type="submit">Continue as buyer</button></form>`;
      form.firstChild.onsubmit = (event) => {
        event.preventDefault();
        const v = Object.fromEntries(new FormData(event.target));
        if (!v.name.trim()) return app.ui.toast("Please enter your name.");
        finish({ role: "buyer", name: v.name.trim(), email: v.email.trim().toLowerCase() });
      };
    };
    document.querySelector("[data-role=artisan]").onclick = () => {
      const artisans = app.storage.getData().artisans;
      form.innerHTML = `<form><label>Artisan profile<select name="artisanId">${artisans.map((a) => `<option value="${text(a.id)}">${text(a.name)}</option>`).join("")}<option value="new">+ Create a new profile</option></select></label><div id="new-profile"></div><button type="submit">Continue as artisan</button></form>`;
      const select = form.querySelector("select");
      const fields = form.querySelector("#new-profile");
      const toggle = () => {
        fields.innerHTML =
          select.value === "new"
            ? `<label>Maker or studio name<input name="name" required maxlength="100"></label><label>Location<input name="location" required maxlength="200"></label><label>Specialization<input name="specialization" required maxlength="200"></label><label>Short biography<textarea name="biography" required maxlength="3000"></textarea></label>`
            : "";
      };
      select.onchange = toggle;
      toggle();
      form.firstChild.onsubmit = (event) => {
        event.preventDefault();
        const v = Object.fromEntries(new FormData(event.target));
        let artisanId = v.artisanId;
        let name;
        if (artisanId === "new") {
          for (const key in v) v[key] = v[key].trim();
          if (Object.values(v).some((value) => !value))
            return app.ui.toast("Please complete each field.");
          artisanId = crypto.randomUUID();
          name = v.name;
          const profile = { id: artisanId, name, location: v.location, specialization: v.specialization, biography: v.biography };
          if (!change((d) => d.artisans.push(profile))) return;
        } else {
          name = find(artisans, artisanId)?.name || "Artisan";
        }
        finish({ role: "artisan", name, artisanId });
      };
    };
  }

  // ---------- Cart and orders ----------
  function addToCart(productId) {
    const s = session();
    if (!s) return signIn(() => addToCart(productId));
    if (s.role !== "buyer")
      return app.ui.toast("Sign in as a buyer to use the cart.");
    if (!find(app.catalog.published(), productId))
      return app.ui.toast("This craft is no longer available.");
    if ((app.storage.getData().carts[s.email] || []).includes(productId))
      return app.ui.toast("This craft is already in your cart.");
    if (change((d) => (d.carts[s.email] ||= []).push(productId)))
      app.ui.toast("Added to your cart. Find it under My account.");
  }

  function placeOrder(s) {
    const data = app.storage.getData();
    const items = (data.carts[s.email] || [])
      .map((id) => find(app.catalog.published(), id))
      .filter(Boolean)
      .map((p) => ({ productId: p.id, artisanId: p.artisanId, name: p.name, status: "Requested" }));
    if (!items.length) return app.ui.toast("Your cart is empty.");
    const order = { id: crypto.randomUUID(), buyerName: s.name, buyerEmail: s.email, createdAt: new Date().toISOString(), items };
    if (change((d) => { d.orders.unshift(order); d.carts[s.email] = []; })) {
      tab = "Orders";
      renderAccount();
      app.ui.toast("Order request saved. Each artisan can now confirm it.");
    }
  }

  // ---------- Messages ----------
  function messageArtisan(artisanId, productId = "") {
    const s = session();
    if (!s) return signIn(() => messageArtisan(artisanId, productId));
    if (s.role !== "buyer")
      return app.ui.toast("Sign in as a buyer to message an artisan.");
    const data = app.storage.getData();
    const crafts = app.catalog.published().filter((p) => p.artisanId === artisanId);
    app.ui.showDialog(
      `Message ${app.artisans.artisanName(artisanId)}`,
      `<form id="message-form"><label>About<select name="productId"><option value="">General question</option>${crafts.map((p) => `<option value="${text(p.id)}" ${p.id === productId ? "selected" : ""}>${text(p.name)}</option>`).join("")}</select></label><label>Message<textarea name="message" required minlength="10" maxlength="2000" placeholder="Ask about materials, size, or how to order."></textarea></label><div class="actions"><button type="submit">Send message</button><button type="button" class="secondary" data-close>Cancel</button></div></form>`,
    );
    document.getElementById("message-form").onsubmit = (event) => {
      event.preventDefault();
      const v = Object.fromEntries(new FormData(event.target));
      if (v.message.trim().length < 10)
        return app.ui.toast("Please write at least 10 characters.");
      const inquiry = {
        id: crypto.randomUUID(), name: s.name, email: s.email, buyerEmail: s.email,
        message: v.message.trim(), productId: v.productId,
        productName: find(data.products, v.productId)?.name || "General question",
        artisanId, createdAt: new Date().toISOString(), status: "New", replies: [],
      };
      if (change((d) => d.inquiries.unshift(inquiry))) {
        app.ui.dialog.close();
        app.ui.toast("Message sent. Replies appear under My account → Messages.");
      }
    };
  }

  function openThread(id) {
    const s = session();
    const inquiry = find(app.storage.getData().inquiries, id);
    if (!s || !inquiry) return;
    const bubble = (name, message, at) =>
      `<div class="thread-msg"><strong>${text(name)}</strong> <span class="small">${text(new Date(at).toLocaleString())}</span><p style="white-space:pre-wrap;overflow-wrap:anywhere">${text(message)}</p></div>`;
    app.ui.showDialog(
      inquiry.productName || "General question",
      `${bubble(inquiry.name, inquiry.message, inquiry.createdAt)}${(inquiry.replies || []).map((r) => bubble(r.name, r.text, r.at)).join("")}<form id="reply-form"><label>Reply<textarea name="text" required maxlength="2000"></textarea></label><div class="actions"><button type="submit">Send reply</button><button type="button" class="secondary" data-close>Close</button></div></form>`,
    );
    document.getElementById("reply-form").onsubmit = (event) => {
      event.preventDefault();
      const reply = new FormData(event.target).get("text").trim();
      if (!reply) return;
      const ok = change((d) => {
        const target = find(d.inquiries, id);
        (target.replies ||= []).push({ from: s.role, name: s.name, text: reply, at: new Date().toISOString() });
        if (s.role === "artisan" && target.status === "New") target.status = "Read";
      });
      if (ok) {
        openThread(id);
        renderPanel();
      }
    };
  }

  // ---------- Artisan crafts ----------
  function craftDialog(id) {
    const s = session();
    const item = find(app.storage.getData().products, id) || {};
    const input = (label, name, value = "") =>
      `<label>${label}<input name="${name}" value="${text(value)}" required maxlength="200"></label>`;
    const options = (list, current) =>
      list.map((o) => `<option value="${o.value ?? o}" ${(o.value ?? o) === current ? "selected" : ""}>${o.label ?? o}</option>`).join("");
    app.ui.showDialog(
      `${id ? "Edit" : "Add"} craft`,
      `<form id="craft-form">${input("Name", "name", item.name)}<div class="two-col"><label>Category<select name="category">${options(CATEGORIES, item.category)}</select></label>${input("Location", "location", item.location)}</div>${input("Materials", "materials", item.materials)}<label>Description<textarea name="description" required maxlength="3000">${text(item.description)}</textarea></label><label>Image<select name="image">${options(["scarf", "vase", "basket", "hero", "weaving"].map((n) => ({ value: `assets/${n}.webp`, label: n })), item.image)}</select></label><label>Status<select name="status">${options(["Draft", "Published"], item.status || "Published")}</select></label><div class="actions"><button type="submit">Save craft</button><button type="button" class="secondary" data-close>Cancel</button></div></form>`,
    );
    document.getElementById("craft-form").onsubmit = (event) => {
      event.preventDefault();
      const v = Object.fromEntries(new FormData(event.target));
      for (const key in v) v[key] = v[key].trim();
      if (Object.values(v).some((value) => !value))
        return app.ui.toast("Please complete each field.");
      const record = { ...v, id: id || crypto.randomUUID(), artisanId: s.artisanId };
      const saved = change((d) => {
        const i = d.products.findIndex((p) => p.id === id);
        if (i >= 0) d.products[i] = record;
        else d.products.push(record);
      });
      if (saved) {
        app.ui.dialog.close();
        renderPanel();
        app.ui.toast("Craft saved. It appears on your public profile when published.");
      }
    };
  }

  function confirmDeleteCraft(id) {
    const item = find(app.storage.getData().products, id);
    if (!item) return;
    app.ui.showDialog(
      `Delete ${item.name}?`,
      `<p>This removes the craft from your profile. Past orders keep its name.</p><div class="actions"><button class="secondary" data-close>Cancel</button><button class="danger" id="confirm-craft-delete">Delete craft</button></div>`,
    );
    document.getElementById("confirm-craft-delete").onclick = () => {
      if (change((d) => (d.products = d.products.filter((p) => p.id !== id)))) {
        app.ui.dialog.close();
        renderPanel();
      }
    };
  }

  // ---------- Account page ----------
  function panelHtml(s) {
    const data = app.storage.getData();
    const link = (p) => `<a href="product.html?id=${encodeURIComponent(p.productId || p.id)}">${text(p.name)}</a>`;
    if (s.role === "buyer") {
      if (tab === "Cart") {
        const crafts = (data.carts[s.email] || []).map((id) => find(data.products, id)).filter((p) => p && p.status === "Published");
        if (!crafts.length) return empty("Your cart is empty", 'Browse the <a href="products.html">crafts</a> and choose Add to cart.');
        return `${table(["Craft", "Maker", "Actions"], crafts.map((p) => [link(p), text(app.artisans.artisanName(p.artisanId)), `<button class="plain error" data-remove-cart="${text(p.id)}">Remove</button>`]))}<p class="small">Payment and delivery are not part of this demo. Confirm details with the artisan through Messages.</p><button data-place-order>Send order request</button>`;
      }
      if (tab === "Orders") {
        const rows = data.orders.filter((o) => o.buyerEmail === s.email).flatMap((o) => o.items.map((i) => [link(i), text(app.artisans.artisanName(i.artisanId)), text(i.status), date(o.createdAt)]));
        return rows.length ? table(["Craft", "Maker", "Status", "Ordered"], rows) : empty("No orders yet", "Order requests you send appear here with the artisan’s status.");
      }
      const mine = data.inquiries.filter((i) => (i.buyerEmail || i.email || "").toLowerCase() === s.email);
      return mine.length
        ? table(["Maker", "About", "Replies", "Actions"], mine.map((i) => [text(app.artisans.artisanName(artisanOf(i, data))), text(i.productName || "General question"), String((i.replies || []).length), `<button class="secondary" data-open-thread="${text(i.id)}">Open</button>`]))
        : empty("No messages yet", 'Open a maker’s profile and choose Message this maker.');
    }
    if (tab === "My crafts") {
      const mine = data.products.filter((p) => p.artisanId === s.artisanId);
      return `<div class="actions"><button data-add-craft>+ Add craft</button><a href="artisan.html?id=${encodeURIComponent(s.artisanId)}">View public profile</a></div>${mine.length ? table(["Craft", "Status", "Actions"], mine.map((p) => [link(p), text(p.status), `<button class="secondary" data-edit-craft="${text(p.id)}">Edit</button><button class="plain error" data-delete-craft="${text(p.id)}">Delete</button>`])) : empty("No crafts yet", "Add your first craft to show it on your profile.")}`;
    }
    if (tab === "Orders received") {
      const rows = data.orders.flatMap((o) => o.items.filter((i) => i.artisanId === s.artisanId).map((i) => [link(i), `${text(o.buyerName)}<br><span class="small">${text(o.buyerEmail)}</span>`, `<select data-order="${text(o.id)}" data-product="${text(i.productId)}" aria-label="Status for ${text(i.name)}">${ORDER_STATUSES.map((st) => `<option ${st === i.status ? "selected" : ""}>${st}</option>`).join("")}</select>`, date(o.createdAt)]));
      return rows.length ? table(["Craft", "Buyer", "Status", "Ordered"], rows) : empty("No orders yet", "When a buyer orders your craft, it appears here.");
    }
    const mine = data.inquiries.filter((i) => artisanOf(i, data) === s.artisanId);
    return mine.length
      ? table(["From", "About", "Replies", "Actions"], mine.map((i) => [`${text(i.name)}<br><span class="small">${text(i.email)}</span>`, text(i.productName || "General question"), String((i.replies || []).length), `<button class="secondary" data-open-thread="${text(i.id)}">Open</button>`]))
      : empty("No inquiries yet", "Questions from buyers about your crafts appear here.");
  }

  function renderPanel() {
    const s = session();
    const panel = document.getElementById("account-panel");
    if (s && panel) panel.innerHTML = panelHtml(s);
  }

  function renderAccount() {
    const s = session();
    if (!s) {
      main.innerHTML = `<section class="wrap section"><span class="eyebrow">Your account</span><h1 style="font-size:3rem">Sign in to continue</h1><p>Buyers can keep a cart and message makers. Artisans can manage crafts, orders, and inquiries.</p><p class="banner">Demo sign-in only. No password and no server.</p><button id="open-signin">Sign in</button></section>`;
      document.getElementById("open-signin").onclick = () => signIn();
      return;
    }
    const tabs = s.role === "buyer" ? ["Cart", "Orders", "Messages"] : ["My crafts", "Orders received", "Inquiries"];
    if (!tabs.includes(tab)) tab = tabs[0];
    main.innerHTML = `<section class="wrap section"><div class="section-head"><div><span class="eyebrow">${s.role === "buyer" ? "Buyer" : "Artisan"} account</span><h1 style="font-size:3rem">${text(s.name)}</h1></div><button class="secondary" id="sign-out">Sign out</button></div><p class="banner">Browser-local demo · Orders and messages are visible only in this browser. Use fictional information.</p><div class="admin-layout"><aside class="admin-nav" aria-label="Account sections">${tabs.map((t) => `<button data-account-tab="${t}" class="${t === tab ? "active" : ""}" aria-pressed="${t === tab}">${t}</button>`).join("")}</aside><section class="admin-content"><h2>${tab}</h2><div id="account-panel"></div></section></div></section>`;
    renderPanel();
  }

  // ---------- Shared wiring ----------
  function refresh() {
    const link = document.getElementById("account-link");
    const s = session();
    if (link) link.textContent = s ? `${s.name.split(" ")[0]}’s account` : "Sign in";
    if (document.body.dataset.page === "account") renderAccount();
  }

  function init() {
    refresh();
    document.addEventListener("click", (event) => {
      const el = event.target.closest("button, a");
      if (!el) return;
      const d = el.dataset;
      if (el.id === "account-link" && !session()) {
        event.preventDefault();
        signIn(() => (location.href = "account.html"));
      }
      if (el.id === "sign-out") {
        saveSession(null);
        refresh();
      }
      if (d.accountTab) {
        tab = d.accountTab;
        renderAccount();
      }
      if (d.addCart) addToCart(d.addCart);
      if (d.messageArtisan) messageArtisan(d.messageArtisan, d.product);
      if (d.removeCart) {
        const s = session();
        change((x) => (x.carts[s.email] = (x.carts[s.email] || []).filter((id) => id !== d.removeCart)));
        renderPanel();
      }
      if (d.placeOrder !== undefined) placeOrder(session());
      if (d.openThread) openThread(d.openThread);
      if (d.addCraft !== undefined) craftDialog();
      if (d.editCraft) craftDialog(d.editCraft);
      if (d.deleteCraft) confirmDeleteCraft(d.deleteCraft);
    });
    document.addEventListener("change", (event) => {
      const select = event.target.closest("select[data-order]");
      if (!select) return;
      const ok = change((x) => {
        const item = find(x.orders, select.dataset.order)?.items.find((i) => i.productId === select.dataset.product);
        if (item) item.status = select.value;
      });
      if (ok) app.ui.toast("Order status updated.");
    });
  }

  app.account = { session, signIn, renderAccount, init };
})(window.LikhaLoka);
