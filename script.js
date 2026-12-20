/* =========================================================
   AZLAN'S JUNCTION — SCRIPT.JS
   Menu rendering, cart, WhatsApp ordering, forms, UI polish
   ========================================================= */

(function () {
  "use strict";

  /* ---------------------------------------------------------
     0. BUSINESS SETTINGS — EDIT THESE
     --------------------------------------------------------- */

  // International format for the wa.me API: no "+", no spaces, no leading zero.
  const WHATSAPP_NUMBER = "923165289944";
  const BUSINESS_EMAIL = "azlansjunction@gmail.com";
  const BUSINESS_NAME = "AZLAN'S JUNCTION";
  const MAX_QTY = 99;
  const PLACEHOLDER_IMG = "assets/food/placeholder.svg";

  /* ---------------------------------------------------------
     1. HELPERS
     --------------------------------------------------------- */

  // Everything that comes from data files, the admin panel or the customer is
  // escaped before it is placed into HTML.
  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Single-line customer text for WhatsApp: collapse line breaks.
  function oneLine(value) {
    return String(value == null ? "" : value).replace(/\s+/g, " ").trim();
  }

  function currency(n) {
    return "Rs. " + Number(n).toLocaleString("en-US");
  }

  function slug(value) {
    return String(value).toLowerCase().replace(/[^a-z0-9_-]+/g, "-");
  }

  function waLink(message) {
    return `https://wa.me/${WHATSAPP_NUMBER}` + (message ? `?text=${encodeURIComponent(message)}` : "");
  }

  /* ---------------------------------------------------------
     2. MENU DATA  (data/categories.js + data/menu.js)
     --------------------------------------------------------- */

  // The live menu is NOT hardcoded here. It is stored in /data/*.js and edited
  // through the admin panel at /admin (see README). There is deliberately no
  // second copy of the prices in this file, so an old price can never reappear.
  let CATEGORIES = [];
  let MENU_ITEMS = [];
  const ALL_ITEMS = {}; // id -> item

  function normalizeItem(raw) {
    if (!raw || typeof raw !== "object") return null;
    const price = Number(raw.price);
    if (!raw.id || !raw.name || !isFinite(price) || price < 0) return null;
    let image = String(raw.image || "").trim();
    // Local photo paths are made relative to the page, so they work at a domain
    // root, under a GitHub Pages /repo/ path, and when opened from a folder.
    if (image && !/^(https?:)?\/\//.test(image)) image = image.replace(/^\/+/, "");
    return {
      id: slug(raw.id),
      category: String(raw.category || ""),
      name: String(raw.name).trim(),
      description: String(raw.description || "").trim(),
      price: Math.round(price),
      unit: String(raw.unit || "").trim(),
      image: image || PLACEHOLDER_IMG,
      available: raw.available !== false,
      visible: raw.visible !== false
    };
  }

  // The menu data lives in data/categories.js and data/menu.js. They are plain
  // script files loaded by index.html (no network request is made by this code),
  // so the menu works on any host and even when index.html is opened from a folder.
  function loadMenu() {
    try {
      const data = window.AZLAN_DATA;
      if (!data) throw new Error("data/menu.js and data/categories.js did not load (window.AZLAN_DATA is missing)");
      const cats = data.categories;
      const items = data.items;
      if (!Array.isArray(cats) || !Array.isArray(items)) throw new Error("Menu data has an unexpected format");

      CATEGORIES = cats
        .filter((c) => c && c.id && c.visible !== false)
        .map((c) => ({
          id: slug(c.id),
          title: String(c.title || c.id).trim(),
          heading: String(c.heading || "").trim(),
          subtitle: String(c.subtitle || "").trim(),
          note: String(c.note || "").trim()
        }));

      MENU_ITEMS = items.map(normalizeItem).filter((i) => i && i.visible);
      const seen = {};
      MENU_ITEMS = MENU_ITEMS.filter((i) => {
        if (seen[i.id]) {
          console.warn("Duplicate product id ignored:", i.id);
          return false;
        }
        seen[i.id] = true;
        return true;
      });
      MENU_ITEMS.forEach((item) => (ALL_ITEMS[item.id] = item));
      return true;
    } catch (err) {
      console.error("Could not load the menu:", err);
      return false;
    }
  }

  /* ---------------------------------------------------------
     3. RENDER MENU
     --------------------------------------------------------- */

  function cardHtml(item, num) {
    const soldOut = !item.available;
    return `
      <article class="food-card${soldOut ? " is-sold-out" : ""}">
        <div class="thumb">
          <span class="num">${num}</span>
          ${soldOut ? '<span class="sold-out-badge">Sold Out</span>' : ""}
          <img src="${esc(item.image)}" alt="${esc(item.name)} — Azlan's Junction" loading="lazy" width="600" height="450" data-fallback="1" />
        </div>
        <div class="body">
          <h3>${esc(item.name)}</h3>
          <p class="desc">${esc(item.description)}</p>
          <div class="meta">
            <span class="price">${currency(item.price)}</span>
            <span class="unit">${esc(item.unit)}</span>
          </div>
          <button type="button" class="add-btn" data-id="${esc(item.id)}" ${soldOut ? "disabled" : ""}>${soldOut ? "Sold Out" : "Add to Order"}</button>
        </div>
      </article>`;
  }

  function renderMenu(loaded) {
    const root = document.getElementById("menuCategories");
    const chips = document.getElementById("menuCats");
    const footerLinks = document.getElementById("footerMenuLinks");

    if (!loaded || MENU_ITEMS.length === 0) {
      root.innerHTML = `<p class="menu-load-error">We couldn't load the menu right now — please refresh the page, or <a href="${waLink("")}" target="_blank" rel="noopener">message us on WhatsApp</a> to order.</p>`;
      chips.hidden = true;
      return;
    }

    // Products whose category was deleted/renamed in the admin still show up
    // (in a catch-all group) instead of silently disappearing.
    const known = {};
    CATEGORIES.forEach((c) => (known[c.id] = true));
    const orphans = MENU_ITEMS.filter((i) => !known[i.category]);
    const groups = CATEGORIES.map((c) => ({ cat: c, items: MENU_ITEMS.filter((i) => i.category === c.id) }));
    if (orphans.length) groups.push({ cat: { id: "more", title: "More from the Junction", heading: "", subtitle: "", note: "" }, items: orphans });
    const visibleGroups = groups.filter((g) => g.items.length > 0);

    let counter = 0;
    root.innerHTML = visibleGroups
      .map((g, idx) => {
        const code = `${String(idx + 1).padStart(2, "0")} / ${esc(g.cat.title.toUpperCase())}`;
        const cards = g.items
          .map((item) => {
            counter += 1;
            return cardHtml(item, String(counter).padStart(2, "0"));
          })
          .join("");
        return `
        <div class="menu-group" id="cat-${esc(g.cat.id)}"${idx === 0 ? ' style="border-top:none;padding-top:0;"' : ""}>
          <div class="menu-group-head">
            <div>
              <span class="code">${code}</span>
              <h2>${esc(g.cat.heading || g.cat.title)}</h2>
              ${g.cat.subtitle ? `<p class="sub">${esc(g.cat.subtitle)}</p>` : ""}
            </div>
          </div>
          <div class="menu-grid">${cards}</div>
          ${g.cat.note ? `<p class="menu-fine-print">${esc(g.cat.note)}</p>` : ""}
        </div>`;
      })
      .join("");

    chips.hidden = false;
    chips.innerHTML = visibleGroups.map((g) => `<a href="#cat-${esc(g.cat.id)}">${esc(g.cat.title)}</a>`).join("");
    if (footerLinks) footerLinks.innerHTML = visibleGroups.map((g) => `<li><a href="#cat-${esc(g.cat.id)}">${esc(g.cat.title)}</a></li>`).join("");

    const stat = document.getElementById("statProducts");
    if (stat) stat.textContent = String(MENU_ITEMS.length);

    // A broken image path (e.g. a bad upload) falls back to the branded placeholder.
    root.querySelectorAll("img[data-fallback]").forEach((img) => {
      img.addEventListener("error", function onErr() {
        img.removeEventListener("error", onErr);
        img.src = PLACEHOLDER_IMG;
      });
    });
  }

  /* ---------------------------------------------------------
     4. CART
     --------------------------------------------------------- */

  const cart = {}; // { itemId: quantity }

  function getCartEntries() {
    return Object.keys(cart)
      .filter((id) => cart[id] > 0 && ALL_ITEMS[id])
      .map((id) => ({ item: ALL_ITEMS[id], qty: cart[id] }));
  }

  function cartSubtotal() {
    return getCartEntries().reduce((sum, e) => sum + e.item.price * e.qty, 0);
  }

  function cartCount() {
    return getCartEntries().reduce((sum, e) => sum + e.qty, 0);
  }

  function addToCart(id, qty) {
    const item = ALL_ITEMS[id];
    if (!item || !item.available) return; // guard against sold-out/unknown items
    cart[id] = Math.min(MAX_QTY, (cart[id] || 0) + (qty || 1));
    renderCart();
  }

  function setQty(id, qty) {
    if (qty <= 0) delete cart[id];
    else cart[id] = Math.min(MAX_QTY, qty);
    renderCart();
  }

  function removeFromCart(id) {
    delete cart[id];
    renderCart();
  }

  function clearCart() {
    Object.keys(cart).forEach((id) => delete cart[id]);
    renderCart();
  }

  function updateCartBadge() {
    const badge = document.getElementById("cartCount");
    const count = cartCount();
    badge.hidden = count === 0;
    badge.textContent = count;
  }

  function renderCart() {
    const container = document.getElementById("cartItems");
    const entries = getCartEntries();

    if (entries.length === 0) {
      container.innerHTML = `<div class="cart-empty">Your cart is empty.<br />Add something delicious from the menu.</div>`;
    } else {
      container.innerHTML = entries
        .map(({ item, qty }) => {
          const unitLabel = item.unit.startsWith("per") ? item.unit.replace("per ", "") : item.unit;
          return `
          <div class="cart-line" data-id="${esc(item.id)}">
            <img src="${esc(item.image)}" alt="${esc(item.name)}" width="58" height="58" />
            <div class="info">
              <h4>${esc(item.name)}</h4>
              <div class="unit-price">${currency(item.price)} / ${esc(unitLabel)}</div>
              <div class="qty-control">
                <button type="button" class="qty-minus" aria-label="Decrease quantity of ${esc(item.name)}">&minus;</button>
                <span aria-live="polite">${qty}</span>
                <button type="button" class="qty-plus" aria-label="Increase quantity of ${esc(item.name)}">+</button>
              </div>
              <button type="button" class="remove-btn">Remove</button>
            </div>
            <div class="line-total">${currency(item.price * qty)}</div>
          </div>`;
        })
        .join("");
    }

    document.getElementById("cartSubtotal").textContent = currency(cartSubtotal());
    document.getElementById("cartTotal").textContent = currency(cartSubtotal());
    document.getElementById("cartClear").hidden = entries.length === 0;
    updateCartBadge();
    renderPreorderSummary();
  }

  function renderPreorderSummary() {
    const box = document.getElementById("poCartSummary");
    if (!box) return;
    const entries = getCartEntries();
    if (entries.length === 0) {
      box.classList.remove("is-visible");
      box.innerHTML = "";
      return;
    }
    const lines = entries.map(({ item, qty }) => `${qty} × ${esc(item.name)} — ${currency(item.price * qty)}`).join("<br />");
    box.innerHTML = `<strong>From your cart:</strong><br />${lines}<br /><strong>Subtotal: ${currency(cartSubtotal())}</strong>`;
    box.classList.add("is-visible");
  }

  document.addEventListener("click", (e) => {
    const addBtn = e.target.closest(".add-btn");
    if (addBtn) {
      const id = addBtn.dataset.id;
      if (!ALL_ITEMS[id]) return;
      addToCart(id, 1);
      addBtn.textContent = "Added ✓";
      addBtn.classList.add("is-added");
      showToast(`${ALL_ITEMS[id].name} added to your order`);
      setTimeout(() => {
        addBtn.textContent = "Add to Order";
        addBtn.classList.remove("is-added");
      }, 1400);
      return;
    }

    const line = e.target.closest(".cart-line");
    if (line) {
      const id = line.dataset.id;
      if (e.target.closest(".qty-plus")) setQty(id, (cart[id] || 0) + 1);
      if (e.target.closest(".qty-minus")) setQty(id, (cart[id] || 0) - 1);
      if (e.target.closest(".remove-btn")) removeFromCart(id);
    }
  });

  document.getElementById("cartClear").addEventListener("click", () => {
    clearCart();
    showToast("Your cart has been cleared.");
  });

  /* ---------------------------------------------------------
     5. CART DRAWER + NAV
     --------------------------------------------------------- */

  const cartDrawer = document.getElementById("cartDrawer");
  const overlay = document.getElementById("overlay");
  const cartToggleBtn = document.getElementById("cartToggle");
  const cartCloseBtn = document.getElementById("cartClose");
  const hamburgerBtn = document.getElementById("hamburgerBtn");
  const mobileMenu = document.getElementById("mobileMenu");

  // Keeps body scroll locked while EITHER the cart drawer OR the mobile menu is open.
  function syncBodyScrollLock() {
    const cartOpen = cartDrawer.classList.contains("is-open");
    const menuOpen = mobileMenu.classList.contains("is-open");
    document.body.style.overflow = cartOpen || menuOpen ? "hidden" : "";
  }

  function openCart() {
    closeMobileMenu();
    cartDrawer.classList.add("is-open");
    overlay.classList.add("is-visible");
    syncBodyScrollLock();
    cartCloseBtn.focus();
  }
  function closeCart() {
    const wasOpen = cartDrawer.classList.contains("is-open");
    cartDrawer.classList.remove("is-open");
    overlay.classList.remove("is-visible");
    syncBodyScrollLock();
    if (wasOpen) cartToggleBtn.focus();
  }

  cartToggleBtn.addEventListener("click", openCart);
  cartCloseBtn.addEventListener("click", closeCart);
  overlay.addEventListener("click", () => {
    closeCart();
    closeMobileMenu();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeCart();
      closeMobileMenu();
    }
  });

  document.getElementById("placeOrderBtn").addEventListener("click", () => {
    if (cartCount() === 0) {
      showToast("Add at least one item to place an order.");
      return;
    }
    closeCart();
    document.getElementById("preorder").scrollIntoView({ behavior: "smooth" });
    showToast("Enter your details below, then press Send in WhatsApp to place your order.");
  });

  function closeMobileMenu() {
    const wasOpen = mobileMenu.classList.contains("is-open");
    mobileMenu.classList.remove("is-open");
    hamburgerBtn.classList.remove("is-active");
    hamburgerBtn.setAttribute("aria-expanded", "false");
    hamburgerBtn.setAttribute("aria-label", "Open menu");
    if (wasOpen) {
      hamburgerBtn.focus();
      syncBodyScrollLock();
    }
  }
  hamburgerBtn.addEventListener("click", () => {
    closeCart();
    const isOpen = mobileMenu.classList.toggle("is-open");
    hamburgerBtn.classList.toggle("is-active", isOpen);
    hamburgerBtn.setAttribute("aria-expanded", String(isOpen));
    hamburgerBtn.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
    syncBodyScrollLock();
    if (isOpen) {
      const firstLink = mobileMenu.querySelector("a");
      if (firstLink) firstLink.focus();
    }
  });
  // A tapped nav link closes the menu without stealing focus back to the hamburger.
  mobileMenu.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => {
      mobileMenu.classList.remove("is-open");
      hamburgerBtn.classList.remove("is-active");
      hamburgerBtn.setAttribute("aria-expanded", "false");
      hamburgerBtn.setAttribute("aria-label", "Open menu");
      syncBodyScrollLock();
    })
  );

  const navbar = document.getElementById("navbar");
  window.addEventListener(
    "scroll",
    () => {
      navbar.classList.toggle("is-scrolled", window.scrollY > 12);
    },
    { passive: true }
  );

  /* ---------------------------------------------------------
     6. WHATSAPP ORDERING
     --------------------------------------------------------- */

  // "Friday, 25 December 2026" from a yyyy-mm-dd value (built by hand so the
  // result never shifts a day because of time zones).
  function formatDateLong(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!m) return iso || "";
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    return `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  }

  // "Friday, 25 December 2026 at 5:00 PM"  or  "... between 5:00 PM and 6:00 PM"
  function describeDelivery(date, time) {
    const when = time ? (time.indexOf(" – ") > -1 ? "between " + time.replace(" – ", " and ") : "at " + time) : "";
    return [date, when].filter(Boolean).join(" ");
  }

  // isFullOrder = true  -> the customer completed the order form
  // isFullOrder = false -> quick inquiry from the cart drawer (no customer details yet)
  function buildWhatsappMessage({ name, phone, address, date, time, notes, items, isFullOrder }) {
    const entries = getCartEntries();
    const lines = [];

    lines.push(isFullOrder ? `*${BUSINESS_NAME} — NEW ORDER*` : `*${BUSINESS_NAME} — ORDER INQUIRY*`);
    lines.push("");

    if (name) lines.push(`*Customer Name:* ${oneLine(name)}`);
    if (phone) lines.push(`*Customer Phone:* ${oneLine(phone)}`);
    if (address) lines.push(`*Delivery Address:* ${oneLine(address)}`);
    if (name || phone || address) lines.push("");

    lines.push("*Order Details:*");
    if (entries.length) {
      entries.forEach(({ item, qty }, i) => {
        const unit = item.unit ? ` [${item.unit}]` : "";
        lines.push(`${i + 1}. ${item.name}${unit}`);
        lines.push(`    ${qty} x ${currency(item.price)} = ${currency(item.price * qty)}`);
      });
      lines.push("");
      lines.push(`*Subtotal:* ${currency(cartSubtotal())}`);
      lines.push("*Delivery Charges:* Separate");
      lines.push(`*Total Food Amount:* ${currency(cartSubtotal())}`);
    }
    if (items) {
      lines.push("");
      lines.push(entries.length ? "*Additional Items Requested (price to be confirmed):*" : "*Items Requested (price to be confirmed):*");
      lines.push(String(items).trim());
      if (!entries.length) {
        lines.push("");
        lines.push("*Delivery Charges:* Separate");
      }
    }

    if (date || time) {
      lines.push("");
      lines.push(`*Preferred Delivery:* ${describeDelivery(date, time)}`);
    }
    if (notes) {
      lines.push("");
      lines.push(`*Customer Notes:* ${String(notes).trim()}`);
    }
    if (!isFullOrder) {
      lines.push("");
      lines.push("(Please share your name, phone number and delivery address to complete this order.)");
    }
    return lines.join("\n");
  }

  // Opens WhatsApp with the message pre-filled. The customer must press Send.
  function openWhatsapp(url) {
    const w = window.open(url, "_blank");
    if (w) {
      try {
        w.opener = null;
      } catch (e) {
        /* ignore */
      }
      return true;
    }
    return false; // popup blocked — the page offers an "Open WhatsApp Again" link
  }

  document.getElementById("cartWhatsappBtn").addEventListener("click", () => {
    if (cartCount() === 0) {
      showToast("Add at least one item before messaging us on WhatsApp.");
      return;
    }
    openWhatsapp(waLink(buildWhatsappMessage({ isFullOrder: false })));
  });

  document.getElementById("contactWhatsapp").addEventListener("click", (e) => {
    e.preventDefault();
    openWhatsapp(waLink(""));
  });

  /* ---------------------------------------------------------
     7. FORMS
     --------------------------------------------------------- */

  function validateField(fieldEl, condition) {
    fieldEl.classList.toggle("error", !condition);
    const control = fieldEl.querySelector("input, textarea, select");
    if (control) control.setAttribute("aria-invalid", String(!condition));
    return condition;
  }

  function isValidPhone(value) {
    const v = value.trim();
    return /^[0-9+\-\s()]+$/.test(v) && v.replace(/\D/g, "").length >= 7;
  }

  // ----- Pre-order form -----
  const preorderForm = document.getElementById("preorderForm");
  const poSuccess = document.getElementById("poSuccess");

  // ----- Preferred Time picker -----
  // Hour / minutes / AM-PM drop-downs (native pickers on phones, plain lists on
  // desktop) so a half-filled time can never reach the order. The chosen value is
  // kept in the hidden "time" input as e.g. "5:00 PM" or "5:00 PM – 6:00 PM".
  const timeField = document.getElementById("po-time-field");
  const timeValueInput = document.getElementById("po-time");
  const timeDisplay = document.getElementById("po-time-display");
  const timeDisplayValue = document.getElementById("po-time-value");
  const timeErr = document.getElementById("po-time-err");
  const dateInputEl = document.getElementById("po-date");
  const timeSel = {
    from: { h: document.getElementById("po-from-h"), m: document.getElementById("po-from-m"), p: document.getElementById("po-from-p") },
    to: { h: document.getElementById("po-to-h"), m: document.getElementById("po-to-m"), p: document.getElementById("po-to-p") },
  };
  const toRow = timeField.querySelector('[data-part="to"]');

  function addOptions(select, values) {
    values.forEach((v) => {
      const o = document.createElement("option");
      o.value = v;
      o.textContent = v;
      select.appendChild(o);
    });
  }
  ["from", "to"].forEach((part) => {
    addOptions(timeSel[part].h, Array.from({ length: 12 }, (_, i) => String(i + 1)));
    addOptions(timeSel[part].m, Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, "0")));
    addOptions(timeSel[part].p, ["AM", "PM"]);
  });

  function timeMode() {
    const checked = timeField.querySelector('input[name="timeMode"]:checked');
    return checked ? checked.value : "exact";
  }

  // Reads one set of drop-downs. complete = hour, minutes and AM/PM all chosen.
  function readTime(part) {
    const h = timeSel[part].h.value;
    const m = timeSel[part].m.value;
    const p = timeSel[part].p.value;
    if (!h || !m || !p) return { complete: false };
    return { complete: true, mins: (Number(h) % 12 + (p === "PM" ? 12 : 0)) * 60 + Number(m), text: `${h}:${m} ${p}` };
  }

  function todayIso() {
    const d = new Date();
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
  }

  // Returns { ok, text, error }. Pass the chosen date to also reject a time that
  // has already passed today.
  function getTimeSelection(dateIso) {
    const range = timeMode() === "range";
    const from = readTime("from");
    if (!from.complete) {
      return { ok: false, error: range ? "Please choose the hour, minutes and AM/PM for your start time." : "Please choose the hour, minutes and AM/PM for your delivery time." };
    }
    let text = from.text;
    let last = from.mins;
    if (range) {
      const to = readTime("to");
      if (!to.complete) return { ok: false, partial: from.text, error: "Please choose the hour, minutes and AM/PM for your end time." };
      if (to.mins <= from.mins) return { ok: false, error: "The end time must be later than the start time." };
      text = `${from.text} – ${to.text}`;
      last = to.mins;
    }
    if (dateIso && dateIso === todayIso()) {
      const now = new Date();
      if (last <= now.getHours() * 60 + now.getMinutes()) {
        return { ok: false, error: "That time has already passed today. Please choose a later time or another date." };
      }
    }
    return { ok: true, text };
  }

  // Shows the selected value, keeps the hidden input in sync and, once an error
  // is on screen, keeps its message up to date while the customer fixes it.
  function refreshTimePicker() {
    const sel = getTimeSelection(dateInputEl.value);
    timeValueInput.value = sel.ok ? sel.text : "";
    if (sel.ok) {
      timeDisplayValue.textContent = sel.text;
    } else if (sel.partial) {
      timeDisplayValue.textContent = `${sel.partial} – choose end time`;
    } else {
      const from = readTime("from");
      timeDisplayValue.textContent = from.complete && timeMode() === "exact" ? from.text : "Not chosen yet";
    }
    timeDisplay.classList.toggle("is-set", sel.ok);
    if (timeField.classList.contains("error")) {
      timeErr.textContent = sel.ok ? "" : sel.error;
      validateField(timeField, sel.ok);
    }
  }

  timeField.addEventListener("change", (e) => {
    if (e.target.name === "timeMode") {
      toRow.hidden = timeMode() !== "range";
      timeField.querySelector('[data-part="from"] .time-row-label').textContent = timeMode() === "range" ? "From" : "Time";
    }
    refreshTimePicker();
  });
  dateInputEl.addEventListener("change", refreshTimePicker);

  preorderForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = new FormData(preorderForm);
    const name = (data.get("name") || "").trim();
    const phone = (data.get("phone") || "").trim();
    const address = (data.get("address") || "").trim();
    const dateIso = data.get("date") || "";
    const items = (data.get("items") || "").trim();
    const notes = (data.get("notes") || "").trim();

    let valid = true;
    valid = validateField(preorderForm.querySelector('[data-field="name"]'), name.length > 1) && valid;
    valid = validateField(preorderForm.querySelector('[data-field="phone"]'), isValidPhone(phone)) && valid;
    valid = validateField(preorderForm.querySelector('[data-field="address"]'), address.length > 4) && valid;
    const dateOk = !!dateIso && dateIso >= todayIso();
    document.getElementById("po-date-err").textContent = dateIso ? "Please choose today or a future date." : "Please choose a delivery date.";
    valid = validateField(preorderForm.querySelector('[data-field="date"]'), dateOk) && valid;
    const timeSelection = getTimeSelection(dateIso);
    timeErr.textContent = timeSelection.ok ? "" : timeSelection.error;
    valid = validateField(timeField, timeSelection.ok) && valid;
    valid = validateField(preorderForm.querySelector('[data-field="items"]'), items.length > 2 || cartCount() > 0) && valid;

    if (!valid) {
      showToast("Please fix the highlighted fields.");
      return;
    }

    const date = formatDateLong(dateIso);
    const time = timeSelection.text;
    const entries = getCartEntries();
    const url = waLink(buildWhatsappMessage({ name, phone, address, date, time, notes, items, isFullOrder: true }));
    const opened = openWhatsapp(url);

    // An honest recap for the customer's own reference — NOT a confirmation that
    // the order was received. It is only sent once the customer presses Send in WhatsApp.
    let recap = `<strong>${esc(name)}</strong><br />${esc(phone)}<br />${esc(address)}<br />Delivery: ${esc(describeDelivery(date, time))}`;
    if (entries.length) {
      recap += "<br /><br />" + entries.map(({ item, qty }) => `${qty} × ${esc(item.name)} — ${currency(item.price * qty)}`).join("<br />");
      recap += `<br /><br />Subtotal: ${currency(cartSubtotal())}`;
      recap += `<br />Delivery: Separate`;
      recap += `<br /><strong>Total (Food): ${currency(cartSubtotal())}</strong>`;
    }
    if (items) recap += `<br /><br />${esc(items).replace(/\n/g, "<br />")}`;
    if (notes) recap += `<br /><br /><em>${esc(notes).replace(/\n/g, "<br />")}</em>`;

    document.getElementById("poRecap").innerHTML = recap;
    document.getElementById("poReopen").href = url;
    preorderForm.hidden = true;
    poSuccess.classList.add("is-visible");
    showToast(
      opened
        ? "Your order details are ready in WhatsApp. Please press Send to complete your order."
        : "Tap “Open WhatsApp Again” to open your order, then press Send."
    );
  });

  document.getElementById("poEdit").addEventListener("click", () => {
    poSuccess.classList.remove("is-visible");
    preorderForm.hidden = false;
    document.getElementById("po-name").focus();
  });

  // ----- Contact form -----
  // A static site has no server to receive messages, so this hands the prepared
  // message to the customer's WhatsApp or email app. Nothing is "sent" until
  // the customer presses Send there, and the page never says otherwise.
  const contactForm = document.getElementById("contactForm");
  const cSuccess = document.getElementById("cSuccess");

  contactForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const channel = (e.submitter && e.submitter.dataset.channel) || "whatsapp";
    const data = new FormData(contactForm);
    const name = (data.get("cname") || "").trim();
    const phone = (data.get("cphone") || "").trim();
    const msg = (data.get("cmsg") || "").trim();

    let valid = true;
    valid = validateField(contactForm.querySelector('[data-field="cname"]'), name.length > 1) && valid;
    valid = validateField(contactForm.querySelector('[data-field="cphone"]'), isValidPhone(phone)) && valid;
    valid = validateField(contactForm.querySelector('[data-field="cmsg"]'), msg.length > 3) && valid;

    if (!valid) {
      showToast("Please fix the highlighted fields.");
      return;
    }

    const title = document.getElementById("cSuccessTitle");
    const text = document.getElementById("cSuccessText");

    if (channel === "email") {
      const subject = `Website message from ${oneLine(name)}`;
      const body = `Name: ${oneLine(name)}\nPhone: ${oneLine(phone)}\n\nMessage:\n${msg}`;
      const mailto = `mailto:${BUSINESS_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\n/g, "\r\n"))}`;
      const a = document.createElement("a");
      a.href = mailto;
      document.body.appendChild(a);
      a.click();
      a.remove();
      title.textContent = "Your email is ready!";
      text.innerHTML = "Your email app should have opened with the message filled in. Please press <strong>Send</strong> there to deliver it. If nothing opened, write to <strong>" + BUSINESS_EMAIL + "</strong> directly.";
      showToast("Your email is ready. Please press Send in your email app.");
    } else {
      const message = [`*${BUSINESS_NAME} — WEBSITE MESSAGE*`, "", `*Name:* ${oneLine(name)}`, `*Phone:* ${oneLine(phone)}`, "", "*Message:*", msg].join("\n");
      const opened = openWhatsapp(waLink(message));
      title.textContent = "Your message is ready in WhatsApp!";
      text.innerHTML = "Please press <strong>Send</strong> inside WhatsApp to deliver it to us. Nothing is sent until you do.";
      showToast(opened ? "Your message is ready in WhatsApp. Please press Send to deliver it." : "Your browser blocked WhatsApp — please allow pop-ups and try again.");
    }

    contactForm.hidden = true;
    cSuccess.classList.add("is-visible");
  });

  document.getElementById("cAgain").addEventListener("click", () => {
    cSuccess.classList.remove("is-visible");
    contactForm.reset();
    contactForm.hidden = false;
    document.getElementById("c-name").focus();
  });

  /* ---------------------------------------------------------
     8. TOAST
     --------------------------------------------------------- */

  let toastTimer;
  function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 3200);
  }

  /* ---------------------------------------------------------
     9. SCROLL REVEAL
     --------------------------------------------------------- */

  function initReveal() {
    const items = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window) || items.length === 0) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    items.forEach((el) => observer.observe(el));
  }

  /* ---------------------------------------------------------
     INIT
     --------------------------------------------------------- */

  function init() {
    initReveal();
    renderCart();
    const loaded = loadMenu();
    renderMenu(loaded);
    renderCart();

    const dateInput = document.getElementById("po-date");
    if (dateInput) {
      const d = new Date();
      dateInput.min = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
    }

    // Deep link to a category (e.g. /#cat-pasta): the sections are created after
    // load, so scroll once they exist.
    if (location.hash && /^#cat-/.test(location.hash)) {
      const target = document.getElementById(location.hash.slice(1));
      if (target) target.scrollIntoView();
    }
  }

  init();
})();
