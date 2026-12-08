"use strict";

// Demo accounts (visitor or artisan), artisan craft showcase, and two-way messages.
// The site only features local artisans and their culture; nothing is bought or sold here.
// No real login and no server: everything is saved in this browser, like the rest of the prototype.
(function (app) {
  const { main, text } = app.ui;
  const SESSION_KEY = "likhaloka-session-v1";
  const CATEGORIES = ["Textiles", "Pottery", "Woven goods"];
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

  const field = (label, name, value = "") =>
    `<label>${label}<input name="${name}" value="${text(value)}" required maxlength="200"></label>`;
  const options = (list, current) =>
    list.map((o) => `<option value="${o.value ?? o}" ${(o.value ?? o) === current ? "selected" : ""}>${o.label ?? o}</option>`).join("");

  // Lets the person choose a picture; calls onPick with the resized image.
  function wirePhotoInput(maxSize, onPick) {
    document.getElementById("photo-input").onchange = async (event) => {
      try {
        onPick(await app.ui.readImage(event.target.files[0], maxSize));
      } catch (error) {
        event.target.value = "";
        app.ui.toast(error.message);
      }
    };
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
      `<p class="banner">Demo sign-in: no password, saved only in this browser.</p><div class="actions"><button class="secondary" data-role="visitor">I’m a visitor</button><button class="secondary" data-role="artisan">I’m an artisan</button></div><div id="signin-form"></div>`,
    );
    const finish = (value) => {
      saveSession(value);
      app.ui.dialog.close();
      refresh();
      if (after) after();
    };
    const form = document.getElementById("signin-form");
    document.querySelector("[data-role=visitor]").onclick = () => {
      form.innerHTML = `<form><label>Name<input name="name" required maxlength="100" autocomplete="name"></label><label>Email<input name="email" type="email" required maxlength="200" autocomplete="email"></label><button type="submit">Continue as visitor</button></form>`;
      form.firstChild.onsubmit = (event) => {
        event.preventDefault();
        const v = Object.fromEntries(new FormData(event.target));
        if (!v.name.trim()) return app.ui.toast("Please enter your name.");
        finish({ role: "visitor", name: v.name.trim(), email: v.email.trim().toLowerCase() });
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

  // ---------- Messages ----------
  function messageArtisan(artisanId, productId = "") {
    const s = session();
    if (!s) return signIn(() => messageArtisan(artisanId, productId));
    if (s.role === "artisan")
      return app.ui.toast("Sign in as a visitor to message an artisan.");
    const data = app.storage.getData();
    const crafts = app.catalog.published().filter((p) => p.artisanId === artisanId);
    app.ui.showDialog(
      `Message ${app.artisans.artisanName(artisanId)}`,
      `<form id="message-form"><label>About<select name="productId"><option value="">General question</option>${crafts.map((p) => `<option value="${text(p.id)}" ${p.id === productId ? "selected" : ""}>${text(p.name)}</option>`).join("")}</select></label><label>Message<textarea name="message" required minlength="10" maxlength="2000" placeholder="Ask about the craft, its materials, or the story behind it."></textarea></label><div class="actions"><button type="submit">Send message</button><button type="button" class="secondary" data-close>Cancel</button></div></form>`,
    );
    document.getElementById("message-form").onsubmit = (event) => {
      event.preventDefault();
      const v = Object.fromEntries(new FormData(event.target));
      if (v.message.trim().length < 10)
        return app.ui.toast("Please write at least 10 characters.");
      const inquiry = {
        id: crypto.randomUUID(), name: s.name, email: s.email, senderEmail: s.email,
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
    const uploadedBefore = item.image?.startsWith("data:");
    let uploaded = "";
    const samples = ["scarf", "vase", "basket", "hero", "weaving"].map((n) => ({ value: `assets/${n}.webp`, label: n }));
    app.ui.showDialog(
      `${id ? "Edit" : "Add"} craft`,
      `<form id="craft-form">${field("Name", "name", item.name)}<div class="two-col"><label>Category<select name="category">${options(CATEGORIES, item.category)}</select></label>${field("Location", "location", item.location)}</div>${field("Materials", "materials", item.materials)}<label>Description<textarea name="description" required maxlength="3000">${text(item.description)}</textarea></label><label>Craft photo<input type="file" id="photo-input" accept="image/*"></label><img id="photo-preview" class="photo-preview" alt="Craft photo preview" ${item.image ? `src="${text(app.ui.imageUrl(item.image))}"` : "hidden"}><label>Sample image (used when no photo is uploaded)<select name="image">${uploadedBefore ? '<option value="__keep" selected>Keep current uploaded photo</option>' : ""}${options(samples, uploadedBefore ? "" : item.image)}</select></label><label>Status<select name="status">${options(["Draft", "Published"], item.status || "Published")}</select></label><div class="actions"><button type="submit">Save craft</button><button type="button" class="secondary" data-close>Cancel</button></div></form>`,
    );
    const preview = document.getElementById("photo-preview");
    wirePhotoInput(900, (photo) => {
      uploaded = photo;
      preview.src = photo;
      preview.hidden = false;
    });
    document.getElementById("craft-form").onsubmit = (event) => {
      event.preventDefault();
      const v = Object.fromEntries(new FormData(event.target));
      for (const key in v) v[key] = v[key].trim();
      if (Object.values(v).some((value) => !value))
        return app.ui.toast("Please complete each field.");
      v.image = uploaded || (v.image === "__keep" ? item.image : v.image);
      const record = { ...item, ...v, id: id || crypto.randomUUID(), artisanId: s.artisanId };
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

  function profileHtml(s) {
    const a = find(app.storage.getData().artisans, s.artisanId) || {};
    return `<form id="profile-form"><div class="photo-row"><div id="avatar-slot">${app.artisans.avatar(a)}</div><div><label>Profile picture<input type="file" id="photo-input" accept="image/*"></label>${a.photo ? '<label class="small"><input type="checkbox" name="removePhoto"> Remove current picture</label>' : ""}</div></div>${field("Maker or studio name", "name", a.name)}${field("Location", "location", a.location)}${field("Specialization", "specialization", a.specialization)}<label>Short biography<textarea name="biography" required maxlength="3000">${text(a.biography)}</textarea></label><button type="submit">Save profile</button></form>`;
  }

  function wireProfile(s) {
    const form = document.getElementById("profile-form");
    if (!form) return;
    let uploaded = "";
    wirePhotoInput(400, (photo) => {
      uploaded = photo;
      document.getElementById("avatar-slot").innerHTML = `<img class="maker-avatar" src="${photo}" alt="New profile picture preview">`;
    });
    form.onsubmit = (event) => {
      event.preventDefault();
      const v = Object.fromEntries(new FormData(form));
      const profile = {};
      for (const key of ["name", "location", "specialization", "biography"]) profile[key] = (v[key] || "").trim();
      if (Object.values(profile).some((value) => !value))
        return app.ui.toast("Please complete each field.");
      const saved = change((d) => {
        const target = find(d.artisans, s.artisanId);
        Object.assign(target, profile);
        if (uploaded) target.photo = uploaded;
        else if (v.removePhoto) delete target.photo;
      });
      if (saved) {
        saveSession({ ...s, name: profile.name });
        refresh();
        app.ui.toast("Profile saved. It is now shown on your public profile.");
      }
    };
  }

  function confirmDeleteCraft(id) {
    const item = find(app.storage.getData().products, id);
    if (!item) return;
    app.ui.showDialog(
      `Delete ${item.name}?`,
      `<p>This removes the craft from your profile.</p><div class="actions"><button class="secondary" data-close>Cancel</button><button class="danger" id="confirm-craft-delete">Delete craft</button></div>`,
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
    const link = (p) => `<a href="product.html?id=${encodeURIComponent(p.id)}">${text(p.name)}</a>`;
    if (s.role !== "artisan") {
      const mine = data.inquiries.filter((i) => (i.senderEmail || i.buyerEmail || i.email || "").toLowerCase() === s.email);
      return mine.length
        ? table(["Maker", "About", "Replies", "Actions"], mine.map((i) => [text(app.artisans.artisanName(artisanOf(i, data))), text(i.productName || "General question"), String((i.replies || []).length), `<button class="secondary" data-open-thread="${text(i.id)}">Open</button>`]))
        : empty("No messages yet", 'Open a maker’s profile and choose Message this maker.');
    }
    if (tab === "My profile") return profileHtml(s);
    if (tab === "My crafts") {
      const mine = data.products.filter((p) => p.artisanId === s.artisanId);
      return `<div class="actions"><button data-add-craft>+ Add craft</button><a href="artisan.html?id=${encodeURIComponent(s.artisanId)}">View public profile</a></div>${mine.length ? table(["Craft", "Status", "Actions"], mine.map((p) => [`<img class="thumb" src="${text(app.ui.imageUrl(p.image))}" alt="">${link(p)}`, text(p.status), `<button class="secondary" data-edit-craft="${text(p.id)}">Edit</button><button class="plain error" data-delete-craft="${text(p.id)}">Delete</button>`])) : empty("No crafts yet", "Add your first craft to feature it on your profile.")}`;
    }
    const mine = data.inquiries.filter((i) => artisanOf(i, data) === s.artisanId);
    return mine.length
      ? table(["From", "About", "Replies", "Actions"], mine.map((i) => [`${text(i.name)}<br><span class="small">${text(i.email)}</span>`, text(i.productName || "General question"), String((i.replies || []).length), `<button class="secondary" data-open-thread="${text(i.id)}">Open</button>`]))
      : empty("No messages yet", "Questions from visitors about your crafts appear here.");
  }

  function renderPanel() {
    const s = session();
    const panel = document.getElementById("account-panel");
    if (s && panel) {
      panel.innerHTML = panelHtml(s);
      if (s.role === "artisan" && tab === "My profile") wireProfile(s);
    }
  }

  function renderAccount() {
    const s = session();
    if (!s) {
      main.innerHTML = `<section class="wrap section"><span class="eyebrow">Your account</span><h1 style="font-size:3rem">Sign in to continue</h1><p>Visitors can message makers. Artisans can feature their crafts and reply to messages.</p><p class="banner">Demo sign-in only. No password and no server.</p><button id="open-signin">Sign in</button></section>`;
      document.getElementById("open-signin").onclick = () => signIn();
      return;
    }
    const tabs = s.role !== "artisan" ? ["Messages"] : ["My crafts", "My profile", "Messages"];
    if (!tabs.includes(tab)) tab = tabs[0];
    main.innerHTML = `<section class="wrap section"><div class="section-head"><div><span class="eyebrow">${s.role === "artisan" ? "Artisan" : "Visitor"} account</span><h1 style="font-size:3rem">${text(s.name)}</h1></div><button class="secondary" id="sign-out">Sign out</button></div><p class="banner">Browser-local demo · Messages and crafts are saved only in this browser. Use fictional information.</p><div class="admin-layout"><aside class="admin-nav" aria-label="Account sections">${tabs.map((t) => `<button data-account-tab="${t}" class="${t === tab ? "active" : ""}" aria-pressed="${t === tab}">${t}</button>`).join("")}</aside><section class="admin-content"><h2>${tab}</h2><div id="account-panel"></div></section></div></section>`;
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
      if (d.messageArtisan) messageArtisan(d.messageArtisan, d.product);
      if (d.openThread) openThread(d.openThread);
      if (d.addCraft !== undefined) craftDialog();
      if (d.editCraft) craftDialog(d.editCraft);
      if (d.deleteCraft) confirmDeleteCraft(d.deleteCraft);
    });
  }

  app.account = { session, signIn, renderAccount, init };
})(window.LikhaLoka);
