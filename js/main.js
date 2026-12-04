"use strict";

/* ======================== Data ======================== */

const TAX_PERCENT = 10; // درصد حق سرویس
const STORAGE_KEY = "order-menu:v1";

const CATEGORIES = [
  { id: "burgers", title: "همبرگر" },
  { id: "sides", title: "سیب‌زمینی" },
  { id: "drinks", title: "نوشیدنی" },
  { id: "salads", title: "سالاد" },
];

const ITEMS = [
  { id: 1, category: "burgers", name: "همبرگر معمولی", price: 8000, image: "hamburger" },
  { id: 2, category: "burgers", name: "همبرگر مخصوص", price: 10000, image: "hamburger" },
  { id: 3, category: "burgers", name: "همبرگر معمولی با قارچ و پنیر", price: 10000, image: "hamburger" },
  { id: 4, category: "burgers", name: "همبرگر مخصوص با قارچ و پنیر", price: 20000, image: "hamburger" },
  { id: 5, category: "sides", name: "سیب‌زمینی سرخ‌کرده ویژه", price: 25000, image: "french_fries" },
  { id: 6, category: "sides", name: "سیب‌زمینی سرخ‌کرده", price: 10000, image: "french_fries" },
  { id: 7, category: "drinks", name: "نوشابه رژیمی", price: 6000, image: "soda" },
  { id: 8, category: "drinks", name: "نوشابه", price: 5000, image: "soda" },
  { id: 9, category: "salads", name: "سالاد فصل", price: 2000, image: "salad" },
  { id: 10, category: "salads", name: "سالاد سزار", price: 25000, image: "ceasar" },
];

const DISCOUNT_CODES = {
  mehdi: 5,
  ali: 10,
};

const ITEMS_BY_ID = new Map(ITEMS.map((item) => [item.id, item]));

/* ======================== State ======================== */

/** @type {Map<number, number>} شناسه محصول ← تعداد */
let cart = new Map();
/** @type {{code: string, percent: number} | null} */
let discount = null;

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved) return;
    cart = new Map(
      (saved.cart || []).filter(([id, qty]) => ITEMS_BY_ID.has(id) && qty > 0),
    );
    if (saved.discount && saved.discount.code in DISCOUNT_CODES) {
      discount = {
        code: saved.discount.code,
        percent: DISCOUNT_CODES[saved.discount.code],
      };
    }
  } catch {
    /* حافظه در دسترس نیست یا داده خراب است؛ از سبد خالی شروع می‌کنیم */
  }
}

function saveState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ cart: [...cart], discount }),
    );
  } catch {
    /* ذخیره‌سازی اختیاری است */
  }
}

/* ======================== Helpers ======================== */

const $ = (selector) => document.querySelector(selector);

const formatNumber = (n) => n.toLocaleString("fa-IR");
const formatPrice = (n) => `${formatNumber(n)} تومان`;

function calculateTotals() {
  let subtotal = 0;
  let count = 0;
  for (const [id, qty] of cart) {
    subtotal += ITEMS_BY_ID.get(id).price * qty;
    count += qty;
  }
  const tax = Math.round((subtotal * TAX_PERCENT) / 100);
  const discountAmount = discount
    ? Math.round((subtotal * discount.percent) / 100)
    : 0;
  return {
    count,
    subtotal,
    tax,
    discountAmount,
    total: subtotal + tax - discountAmount,
  };
}

/* ======================== DOM refs ======================== */

const els = {
  tabs: $("#tabs"),
  menu: $("#menu"),
  cart: $("#cart"),
  cartItems: $("#cart-items"),
  cartCount: $("#cart-count"),
  cartClose: $("#cart-close"),
  subtotal: $("#subtotal"),
  tax: $("#tax"),
  taxPercent: $("#tax-percent"),
  discountRow: $("#discount-row"),
  discount: $("#discount"),
  discountChip: $("#discount-chip"),
  total: $("#total"),
  couponForm: $("#coupon-form"),
  couponInput: $("#coupon-input"),
  couponMsg: $("#coupon-msg"),
  submit: $("#submit-order"),
  checkbar: $("#checkbar"),
  checkbarCount: $("#checkbar-count"),
  checkbarTotal: $("#checkbar-total"),
  openCart: $("#open-cart"),
  backdrop: $("#backdrop"),
  dialog: $("#confirm-dialog"),
  confirmList: $("#confirm-list"),
  confirmTotal: $("#confirm-total"),
  confirmClose: $("#confirm-close"),
  toasts: $("#toasts"),
};

/* ======================== Rendering ======================== */

function actionMarkup(item) {
  const qty = cart.get(item.id) || 0;
  if (qty === 0) {
    return `<button class="add-btn" type="button" data-action="inc" data-id="${item.id}" aria-label="افزودن ${item.name}">
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>
    </button>`;
  }
  return stepperMarkup(item, qty);
}

function stepperMarkup(item, qty) {
  return `<div class="stepper" role="group" aria-label="تعداد ${item.name}">
    <button type="button" data-action="dec" data-id="${item.id}" aria-label="کاهش تعداد">−</button>
    <output>${formatNumber(qty)}</output>
    <button type="button" data-action="inc" data-id="${item.id}" aria-label="افزایش تعداد">+</button>
  </div>`;
}

function renderMenu() {
  els.menu.innerHTML = CATEGORIES.map((cat) => {
    const cards = ITEMS.filter((item) => item.category === cat.id)
      .map(
        (item) => `
      <li class="card" data-card="${item.id}">
        <div class="card__media">
          <img src="img/${item.image}.webp" alt="${item.name}" loading="lazy" decoding="async" />
        </div>
        <div class="card__body">
          <h3 class="card__name">${item.name}</h3>
          <div class="card__row">
            <p class="card__price">${formatPrice(item.price)}</p>
            <div class="card__action" data-action-slot="${item.id}">${actionMarkup(item)}</div>
          </div>
        </div>
      </li>`,
      )
      .join("");
    return `
      <section class="category" id="cat-${cat.id}" aria-labelledby="title-${cat.id}">
        <h2 class="category__title" id="title-${cat.id}">${cat.title}</h2>
        <ul class="grid">${cards}</ul>
      </section>`;
  }).join("");

  els.tabs.innerHTML = CATEGORIES.map(
    (cat, i) =>
      `<li><a class="tab${i === 0 ? " is-active" : ""}" href="#cat-${cat.id}" data-tab="${cat.id}">${cat.title}</a></li>`,
  ).join("");
}

function renderCartItems() {
  if (cart.size === 0) {
    els.cartItems.innerHTML = `
      <div class="empty">
        <svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true"><path d="M6 7h12l-1 12H7L6 7zM9 7a3 3 0 016 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <p class="empty__title">سبد سفارش خالی است</p>
        <p class="empty__text">از منو چیزی انتخاب کنید تا اینجا نمایش داده شود.</p>
      </div>`;
    return;
  }

  els.cartItems.innerHTML = `<ul class="lines">${[...cart]
    .map(([id, qty]) => {
      const item = ITEMS_BY_ID.get(id);
      return `
      <li class="line">
        <img class="line__img" src="img/${item.image}.webp" alt="" width="52" height="52" />
        <div class="line__info">
          <p class="line__name">${item.name}</p>
          <p class="line__unit">${formatPrice(item.price)}</p>
        </div>
        <div class="line__side">
          ${stepperMarkup(item, qty)}
          <p class="line__total">${formatPrice(item.price * qty)}</p>
        </div>
      </li>`;
    })
    .join("")}</ul>`;
}

function renderTotals() {
  const t = calculateTotals();

  els.taxPercent.textContent = formatNumber(TAX_PERCENT);
  els.subtotal.textContent = formatPrice(t.subtotal);
  els.tax.textContent = formatPrice(t.tax);
  els.total.textContent = formatPrice(t.total);

  els.discountRow.hidden = !discount;
  if (discount) {
    els.discount.textContent = `− ${formatPrice(t.discountAmount)}`;
    els.discountChip.textContent = `${discount.code} · ${formatNumber(discount.percent)}٪ ✕`;
  }

  const hasItems = t.count > 0;
  els.cartCount.hidden = !hasItems;
  els.cartCount.textContent = formatNumber(t.count);
  els.submit.disabled = !hasItems;

  els.checkbar.hidden = !hasItems;
  els.checkbarCount.textContent = formatNumber(t.count);
  els.checkbarTotal.textContent = formatPrice(t.total);
  document.body.classList.toggle("has-checkbar", hasItems);

  if (!hasItems) closeCart();
}

function updateItem(id) {
  const slot = document.querySelector(`[data-action-slot="${id}"]`);
  if (slot) slot.innerHTML = actionMarkup(ITEMS_BY_ID.get(id));
  renderCartItems();
  renderTotals();
  saveState();
}

/* ======================== Cart actions ======================== */

function changeQuantity(id, delta) {
  const next = (cart.get(id) || 0) + delta;
  if (next <= 0) cart.delete(id);
  else cart.set(id, next);
  updateItem(id);
}

/* ======================== Coupon ======================== */

function showCouponMessage(text, type) {
  els.couponMsg.hidden = !text;
  els.couponMsg.textContent = text;
  els.couponMsg.dataset.type = type || "";
}

function applyCoupon(raw) {
  const code = raw.trim().toLowerCase();

  if (!code) {
    showCouponMessage("کد تخفیف را وارد کنید.", "error");
    return;
  }
  if (!Object.hasOwn(DISCOUNT_CODES, code)) {
    // کد قبلی (در صورت وجود) دست‌نخورده می‌ماند
    showCouponMessage("این کد تخفیف معتبر نیست.", "error");
    return;
  }

  discount = { code, percent: DISCOUNT_CODES[code] };
  els.couponInput.value = "";
  showCouponMessage(`کد تخفیف ${formatNumber(discount.percent)}٪ اعمال شد.`, "success");
  renderTotals();
  saveState();
}

function removeCoupon() {
  discount = null;
  showCouponMessage("", "");
  renderTotals();
  saveState();
}

/* ======================== Order submission ======================== */

function submitOrder() {
  if (cart.size === 0) {
    toast("ابتدا حداقل یک مورد از منو انتخاب کنید.");
    return;
  }

  const t = calculateTotals();
  els.confirmList.innerHTML = [...cart]
    .map(([id, qty]) => {
      const item = ITEMS_BY_ID.get(id);
      return `<li><span>${item.name}</span><span>${formatNumber(qty)}×</span></li>`;
    })
    .join("");
  els.confirmTotal.textContent = formatPrice(t.total);

  closeCart();
  els.dialog.showModal();
}

function finishOrder() {
  els.dialog.close();
  const ids = [...cart.keys()];
  cart.clear();
  discount = null;
  showCouponMessage("", "");
  ids.forEach(updateItem);
  renderCartItems();
  renderTotals();
  saveState();
}

/* ======================== Mobile cart sheet ======================== */

function openCart() {
  els.cart.classList.add("is-open");
  els.backdrop.hidden = false;
  els.openCart.setAttribute("aria-expanded", "true");
  document.body.classList.add("no-scroll");
}

function closeCart() {
  els.cart.classList.remove("is-open");
  els.backdrop.hidden = true;
  els.openCart.setAttribute("aria-expanded", "false");
  document.body.classList.remove("no-scroll");
}

/* ======================== Toast ======================== */

function toast(message) {
  const node = document.createElement("div");
  node.className = "toast";
  node.textContent = message;
  els.toasts.append(node);
  setTimeout(() => node.classList.add("is-leaving"), 2600);
  setTimeout(() => node.remove(), 3000);
}

/* ======================== Scroll-spy for category tabs ======================== */

function setupScrollSpy() {
  const sections = document.querySelectorAll(".category");
  const tabs = new Map(
    [...document.querySelectorAll(".tab")].map((tab) => [tab.dataset.tab, tab]),
  );

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const id = entry.target.id.replace("cat-", "");
        tabs.forEach((tab, key) => {
          const active = key === id;
          tab.classList.toggle("is-active", active);
          if (active) tab.setAttribute("aria-current", "true");
          else tab.removeAttribute("aria-current");
          if (active) {
            tab.scrollIntoView({ block: "nearest", inline: "center" });
          }
        });
      }
    },
    { rootMargin: "-35% 0px -55% 0px" },
  );

  sections.forEach((section) => observer.observe(section));
}

/* ======================== Events ======================== */

function bindEvents() {
  // افزایش و کاهش تعداد (منو و سبد)
  document.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-action]");
    if (!btn) return;
    const id = Number(btn.dataset.id);
    if (btn.dataset.action === "inc") changeQuantity(id, 1);
    if (btn.dataset.action === "dec") changeQuantity(id, -1);
  });

  els.couponForm.addEventListener("submit", (event) => {
    event.preventDefault();
    applyCoupon(els.couponInput.value);
  });
  els.discountChip.addEventListener("click", removeCoupon);

  els.submit.addEventListener("click", submitOrder);
  els.confirmClose.addEventListener("click", finishOrder);
  els.dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    finishOrder();
  });

  els.openCart.addEventListener("click", openCart);
  els.cartClose.addEventListener("click", closeCart);
  els.backdrop.addEventListener("click", closeCart);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && els.cart.classList.contains("is-open")) {
      closeCart();
      els.openCart.focus();
    }
  });

  // با بزرگ شدن صفحه، حالت شیت موبایل بسته شود
  window
    .matchMedia("(min-width: 960px)")
    .addEventListener("change", (e) => e.matches && closeCart());
}

/* ======================== Init ======================== */

function init() {
  loadState();
  renderMenu();
  renderCartItems();
  renderTotals();
  setupScrollSpy();
  bindEvents();
}

init();
