"use strict";

// Shared display helpers. This module does not own product or artisan records.
(function (app) {
  const main = document.getElementById("main");
  const pageMarkup = main.innerHTML;
  const dialog = document.getElementById("dialog");
  const content = document.getElementById("dialog-content");
  const text = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (char) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[char],
    );
  function toast(message) {
    const notice = document.getElementById("notice");
    notice.textContent = message;
    notice.style.display = "block";
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => {
      notice.style.display = "none";
    }, 5000);
  }

  function imageUrl(value) {
    if (/^assets\/[a-z-]+\.(webp|svg)$/.test(value)) return value;
    // Photos uploaded by artisans are resized to JPEG and saved in the browser.
    if (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(value)) return value;
    try {
      const url = new URL(value);
      if (url.protocol === "https:") return url.href;
    } catch {
      /* Use a local fallback. */
    }
    return "assets/placeholder.svg";
  }

  // Shrinks an uploaded picture so it fits comfortably in browser storage.
  function readImage(file, maxSize) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\/(jpeg|png|webp|gif)$/.test(file.type))
        return reject(new Error("Please choose a JPG, PNG, WebP, or GIF image."));
      if (file.size > 10 * 1024 * 1024)
        return reject(new Error("That image is over 10 MB. Please choose a smaller one."));
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("That file could not be read as an image."));
      };
      img.src = url;
    });
  }

  function showDialog(title, html) {
    document.getElementById("dialog-title").textContent = title;
    content.innerHTML = html;
    dialog.showModal();
  }

  function notFound() {
    main.innerHTML =
      '<section class="wrap section"><h1>That page is unavailable.</h1><p>The craft or maker may have been removed.</p><a class="button" href="products.html">Discover crafts</a></section>';
  }
  function init() {
    document.getElementById("close-dialog").onclick = () => dialog.close();
    document.querySelector(".skip").onclick = (event) => {
      event.preventDefault();
      main.focus();
      main.scrollIntoView();
    };
    document.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (button && button.hasAttribute("data-close")) dialog.close();
    });
  }
  app.ui = {
    pageMarkup,
    main,
    dialog,
    text,
    toast,
    imageUrl,
    readImage,
    showDialog,
    notFound,
    init,
  };
})(window.LikhaLoka);
