/**
 * Logika utama aplikasi, manajemen sesi, modal, toast, dan antrean master.
 * Catatan penyimpanan:
 * - Token Kasir (kasir1/kasir2) disimpan di sessionStorage saja.
 * - Token Admin disimpan hanya di variabel memori (hilang saat refresh).
 * - Tidak menggunakan localStorage sama sekali.
 */

const KASIR_TOKEN_STORAGE_KEY = "md_kasir_token";
const rupiahFormatter = new Intl.NumberFormat("id-ID");

let adminMemoryToken = "";
let currentUserRole = "";

function kasirLabel(role) {
  if (role === "kasir1") return "Kasir 1";
  if (role === "kasir2") return "Kasir 2";
  if (role === "admin") return "Admin";
  return role ? String(role) : "-";
}

function isKasirRole(role) {
  return role === "kasir1" || role === "kasir2";
}

function formatRupiah(angka) {
  const num = Math.round(Number(angka) || 0);
  if (num < 0) {
    return "-Rp " + rupiahFormatter.format(Math.abs(num));
  }
  return "Rp " + rupiahFormatter.format(num);
}

function formatRibuan(angka) {
  return rupiahFormatter.format(Math.max(0, Math.round(Number(angka) || 0)));
}

function parseCurrencyDigits(raw) {
  const cleanDigits = String(raw == null ? "" : raw)
    .replace(/\D/g, "")
    .slice(0, 9);
  return {
    cleanDigits,
    amount: cleanDigits ? parseInt(cleanDigits, 10) : 0,
    hasTyped: cleanDigits.length > 0
  };
}

// Format input angka Rupiah dengan pemisah ribuan sambil menjaga posisi kursor.
function formatCurrencyTextInput(input, clearBtn) {
  if (!input) return { amount: 0, hasTyped: false, cleanDigits: "" };
  const raw = input.value;
  const caret = typeof input.selectionStart === "number" ? input.selectionStart : raw.length;

  let digitsBeforeCaret = 0;
  for (let i = 0; i < caret; i++) {
    if (/\d/.test(raw.charAt(i))) digitsBeforeCaret++;
  }

  const parsed = parseCurrencyDigits(raw);
  const formatted = parsed.hasTyped ? formatRibuan(parsed.amount) : "";

  if (input.value !== formatted) {
    input.value = formatted;
    if (typeof input.setSelectionRange === "function") {
      let newCaret = 0;
      let seenDigits = 0;
      while (newCaret < formatted.length && seenDigits < digitsBeforeCaret) {
        if (/\d/.test(formatted.charAt(newCaret))) seenDigits++;
        newCaret++;
      }
      try {
        input.setSelectionRange(newCaret, newCaret);
      } catch (ignore) {}
    }
  }

  if (clearBtn) clearBtn.classList.toggle("hidden", !parsed.hasTyped);
  return parsed;
}

function escapeHtml(str) {
  return String(str === null || str === undefined ? "" : str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// ============================================================================
// TOAST (kartu terang dengan garis warna di kiri, maks 3 tumpukan)
// ============================================================================

const TOAST_DEFAULT_DURATION = {
  success: 2000,
  info: 3000,
  warning: 3500,
  error: 5000
};

const TOAST_ICONS = {
  success:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m20 6-11 11-5-5"/></svg>',
  error:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v5"/><path d="M12 16h.01"/></svg>',
  warning:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 2.8 20h18.4L12 3Z"/><path d="M12 9v5"/><path d="M12 17h.01"/></svg>',
  info:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/></svg>'
};

function showToast(message, type = "info", optionsOrDuration = {}) {
  const container = document.getElementById("toast-container");
  if (!container) return null;

  const opts =
    typeof optionsOrDuration === "number"
      ? { duration: optionsOrDuration }
      : optionsOrDuration || {};
  const duration = opts.duration || TOAST_DEFAULT_DURATION[type] || 3000;
  const actionLabel = opts.actionLabel || "";
  const onAction = typeof opts.onAction === "function" ? opts.onAction : null;
  const dedupeKey = `${type}::${message}::${actionLabel}`;

  container.setAttribute("aria-live", type === "error" ? "assertive" : "polite");

  const lastToast = container.lastElementChild;
  if (lastToast && lastToast.dataset.dedupeKey === dedupeKey && !onAction) {
    if (typeof lastToast._resetTimer === "function") {
      lastToast._resetTimer(duration);
    }
    return lastToast;
  }

  while (container.children.length >= 3) {
    const oldest = container.firstElementChild;
    if (oldest && typeof oldest._dismiss === "function") {
      oldest._dismiss(true);
    } else if (oldest) {
      oldest.remove();
    }
  }

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.dataset.dedupeKey = dedupeKey;
  toast.setAttribute("role", type === "error" ? "alert" : "status");

  const iconEl = document.createElement("span");
  iconEl.className = `toast-icon toast-icon-${type}`;
  iconEl.setAttribute("aria-hidden", "true");
  iconEl.innerHTML = TOAST_ICONS[type] || TOAST_ICONS.info;
  toast.appendChild(iconEl);

  const msgEl = document.createElement("span");
  msgEl.className = "toast-msg";
  msgEl.textContent = message;
  toast.appendChild(msgEl);

  if (actionLabel && onAction) {
    const actBtn = document.createElement("button");
    actBtn.type = "button";
    actBtn.className = "toast-action-btn";
    actBtn.textContent = actionLabel;
    actBtn.addEventListener("click", () => {
      onAction();
      dismiss(false);
    });
    toast.appendChild(actBtn);
  }

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "toast-close-btn";
  closeBtn.setAttribute("aria-label", "Tutup notifikasi");
  closeBtn.innerHTML = "&times;";
  closeBtn.addEventListener("click", () => dismiss(false));
  toast.appendChild(closeBtn);

  let timerId = null;
  let remaining = duration;
  let startedAt = Date.now();
  let dismissed = false;

  function startTimer(ms) {
    remaining = ms;
    startedAt = Date.now();
    clearTimeout(timerId);
    timerId = setTimeout(() => dismiss(false), ms);
  }

  function pauseTimer() {
    if (dismissed) return;
    clearTimeout(timerId);
    remaining = Math.max(0, remaining - (Date.now() - startedAt));
  }

  function resumeTimer() {
    if (dismissed) return;
    startTimer(Math.max(250, remaining));
  }

  function dismiss(immediate) {
    if (dismissed) return;
    dismissed = true;
    clearTimeout(timerId);
    if (immediate) {
      toast.remove();
      return;
    }
    toast.classList.remove("toast-visible");
    toast.classList.add("toast-leaving");
    setTimeout(() => toast.remove(), 180);
  }

  toast._dismiss = dismiss;
  toast._resetTimer = (newDur) => startTimer(newDur || duration);

  toast.addEventListener("mouseenter", pauseTimer);
  toast.addEventListener("mouseleave", resumeTimer);
  toast.addEventListener("pointerdown", pauseTimer);
  toast.addEventListener("pointerup", resumeTimer);

  container.appendChild(toast);
  requestAnimationFrame(() => {
    toast.classList.add("toast-visible");
    startTimer(duration);
  });

  return toast;
}

// ============================================================================
// TOMBOL LOADING (pertahankan lebar tombol)
// ============================================================================

function setButtonLoading(btn, isLoading, loadingText = "") {
  if (!btn) return;
  const spinner = btn.querySelector(".spinner");
  const textEl = btn.querySelector(".btn-text");
  if (isLoading) {
    if (!btn.dataset.origText && textEl) {
      btn.dataset.origText = textEl.textContent;
    }
    const width = btn.offsetWidth;
    if (width > 0) btn.style.minWidth = `${width}px`;
    btn.classList.add("is-loading");
    btn.disabled = true;
    if (spinner) spinner.classList.remove("hidden");
    if (textEl && loadingText) textEl.textContent = loadingText;
  } else {
    btn.disabled = false;
    btn.classList.remove("is-loading");
    btn.style.minWidth = "";
    if (spinner) spinner.classList.add("hidden");
    if (textEl && btn.dataset.origText) {
      textEl.textContent = btn.dataset.origText;
    }
  }
}

// ============================================================================
// MODAL UNIVERSAL (ESC, KLIK LUAR, FOKUS OTOMATIS, ENTER KIRIM FORM)
// ============================================================================

let modalTriggerEl = null;
let modalBusy = false;
let modalCloseTimer = null;

function setModalBusy(isBusy) {
  modalBusy = Boolean(isBusy);
}

function getModalFocusableElements(modalCard) {
  if (!modalCard) return [];
  const selectors =
    'button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  return Array.from(modalCard.querySelectorAll(selectors)).filter(
    (el) => el.offsetParent !== null
  );
}

// Kunci scroll halaman tanpa menghilangkan scrollbar.
// Scrollbar tetap terlihat (tidak memakai overflow: hidden), tetapi roda mouse,
// sentuhan, keyboard, dan posisi scroll dijaga agar halaman di belakang modal diam.
let scrollLockActive = false;
let scrollLockY = 0;

function getScrollableModalBody(target) {
  if (!target || typeof target.closest !== "function") return null;
  const modalBody = target.closest(".modal-body");
  if (!modalBody) return null;
  return modalBody.scrollHeight > modalBody.clientHeight + 1 ? modalBody : null;
}

function enforceScrollLock() {
  if (!scrollLockActive) return;
  const y = window.scrollY || window.pageYOffset || 0;
  if (Math.abs(y - scrollLockY) > 0.5) {
    window.scrollTo(0, scrollLockY);
  }
}

function handleLockedWheel(e) {
  if (!scrollLockActive || e.ctrlKey) return;
  if (getScrollableModalBody(e.target)) return;
  e.preventDefault();
}

function handleLockedTouchMove(e) {
  if (!scrollLockActive) return;
  if (getScrollableModalBody(e.target)) return;
  e.preventDefault();
}

function handleLockedScrollKey(e) {
  if (!scrollLockActive) return;
  const target = e.target;
  if (target && typeof target.closest === "function" && target.closest(".modal-card")) return;
  const tag = target && target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  const scrollKeys = [
    " ",
    "Spacebar",
    "PageUp",
    "PageDown",
    "Home",
    "End",
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight"
  ];
  if (scrollKeys.includes(e.key)) {
    e.preventDefault();
  }
}

function lockPageScroll() {
  if (!scrollLockActive) {
    scrollLockY = window.scrollY || window.pageYOffset || 0;
    scrollLockActive = true;
    document.documentElement.classList.add("scroll-locked");
  }
}

function unlockPageScroll() {
  if (!scrollLockActive) return;
  scrollLockActive = false;
  document.documentElement.classList.remove("scroll-locked");
  const currentY = window.scrollY || window.pageYOffset || 0;
  if (Math.abs(currentY - scrollLockY) > 0.5) {
    window.scrollTo(0, scrollLockY);
  }
}

function openModal({ title, bodyHtml, footerButtons = [], cardClass = "" }) {
  const backdrop = document.getElementById("modal-backdrop");
  const cardEl = backdrop ? backdrop.querySelector(".modal-card") : null;
  const titleEl = document.getElementById("modal-title");
  const bodyEl = document.getElementById("modal-body");
  const footerEl = document.getElementById("modal-footer");
  if (!backdrop) return;

  clearTimeout(modalCloseTimer);
  modalBusy = false;
  if (!backdrop.classList.contains("open")) {
    modalTriggerEl = document.activeElement;
  }

  if (cardEl) {
    cardEl.className = cardClass ? `modal-card ${cardClass}` : "modal-card";
  }

  titleEl.textContent = title || "";
  bodyEl.innerHTML = bodyHtml || "";
  footerEl.innerHTML = "";

  let primaryBtn = null;
  footerButtons.forEach((btnCfg) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = btnCfg.className || "btn btn-outline";
    btn.textContent = btnCfg.label || "Tutup";
    btn.addEventListener("click", () => {
      if (typeof btnCfg.onClick === "function") {
        btnCfg.onClick(btn);
      } else {
        closeModal();
      }
    });
    if (btnCfg.isPrimary || (!primaryBtn && /btn-(primary|danger|bayar)/.test(btn.className))) {
      primaryBtn = btn;
    }
    footerEl.appendChild(btn);
  });

  bodyEl.querySelectorAll("input").forEach((inp) => {
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && primaryBtn && !primaryBtn.disabled) {
        e.preventDefault();
        primaryBtn.click();
      }
    });
  });

  lockPageScroll();
  backdrop.setAttribute("aria-hidden", "false");
  // Pastikan keadaan awal (opacity: 0 / tergeser) tercatat sebelum .open agar transisi selalu halus.
  void backdrop.offsetWidth;

  requestAnimationFrame(() => {
    backdrop.classList.add("open");
    const firstInput = bodyEl.querySelector(
      "input:not([disabled]), select:not([disabled]), textarea:not([disabled])"
    );
    const focusOpts = { preventScroll: true };
    if (firstInput) {
      try {
        firstInput.focus(focusOpts);
      } catch (ignore) {
        firstInput.focus();
      }
    } else if (primaryBtn) {
      try {
        primaryBtn.focus(focusOpts);
      } catch (ignore) {
        primaryBtn.focus();
      }
    } else {
      const closeBtn = document.getElementById("modal-close-btn");
      if (closeBtn) {
        try {
          closeBtn.focus(focusOpts);
        } catch (ignore) {
          closeBtn.focus();
        }
      }
    }
  });
}

function closeModal(force = false) {
  if (modalBusy && !force) return;
  const backdrop = document.getElementById("modal-backdrop");
  if (!backdrop || !backdrop.classList.contains("open")) return;

  modalBusy = false;
  backdrop.classList.remove("open");
  backdrop.setAttribute("aria-hidden", "true");
  unlockPageScroll();

  const restoreFocus = () => {
    if (modalTriggerEl && typeof modalTriggerEl.focus === "function") {
      try {
        modalTriggerEl.focus();
      } catch (ignore) {}
    }
    modalTriggerEl = null;
  };

  let finished = false;
  const onEnd = (e) => {
    if (e.target !== backdrop || finished) return;
    finished = true;
    backdrop.removeEventListener("transitionend", onEnd);
    clearTimeout(modalCloseTimer);
    restoreFocus();
  };

  backdrop.addEventListener("transitionend", onEnd);
  modalCloseTimer = setTimeout(() => {
    if (finished) return;
    finished = true;
    backdrop.removeEventListener("transitionend", onEnd);
    restoreFocus();
  }, 280);
}

// ============================================================================
// ROUTER TAMPILAN & INDIKATOR TAB
// ============================================================================

function setStationTheme(role) {
  const stasiun = isKasirRole(role) ? role : "admin";
  document.documentElement.setAttribute("data-stasiun", stasiun);
  document.body.setAttribute("data-stasiun", stasiun);
}

function showView(viewId) {
  const views = ["view-login", "view-skeleton", "view-kasir", "view-admin"];
  views.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle("hidden", id !== viewId);
  });
}

function updateTabIndicator(tabBarEl) {
  if (!tabBarEl) return;
  const activeBtn = tabBarEl.querySelector(".tab-btn.active");
  const indicator = tabBarEl.querySelector(".tab-indicator");
  if (!activeBtn || !indicator) return;

  const width = activeBtn.offsetWidth;
  const left = activeBtn.offsetLeft;
  indicator.style.width = `${width}px`;
  indicator.style.transform = `translateX(${left}px)`;
}

// ============================================================================
// ANTREAN OPTIMISTIC MASTER DATA & UNDO HAPUS 5 DETIK
// ============================================================================

const MasterSync = (() => {
  const queue = [];
  let isProcessing = false;
  const tempIdMap = new Map();
  const pendingUndoDeletes = new Map();

  function resolveId(id) {
    let cur = String(id || "");
    const seen = new Set();
    while (cur && tempIdMap.has(cur) && !seen.has(cur)) {
      seen.add(cur);
      cur = tempIdMap.get(cur);
    }
    return cur;
  }

  function hasPending() {
    return queue.length > 0 || isProcessing || pendingUndoDeletes.size > 0;
  }

  function reset() {
    queue.length = 0;
    isProcessing = false;
    tempIdMap.clear();
    pendingUndoDeletes.forEach((entry) => clearTimeout(entry.timerId));
    pendingUndoDeletes.clear();
  }

  function scheduleUndoDelete({ key, message, onOptimisticRemove, onUndo, onCommit }) {
    if (typeof onOptimisticRemove === "function") {
      onOptimisticRemove();
    }

    const existing = pendingUndoDeletes.get(key);
    if (existing) clearTimeout(existing.timerId);

    const timerId = setTimeout(() => {
      pendingUndoDeletes.delete(key);
      if (typeof onCommit === "function") onCommit();
    }, 5000);

    pendingUndoDeletes.set(key, { timerId, onUndo });

    showToast(message || "Dihapus", "info", {
      duration: 5000,
      actionLabel: "Urungkan",
      onAction: () => {
        const entry = pendingUndoDeletes.get(key);
        if (!entry) return;
        clearTimeout(entry.timerId);
        pendingUndoDeletes.delete(key);
        if (typeof entry.onUndo === "function") entry.onUndo();
        showToast("Penghapusan dibatalkan", "info", { duration: 2000 });
      }
    });
  }

  function enqueue(job) {
    queue.push(job);
    processNext();
  }

  async function processNext() {
    if (isProcessing || queue.length === 0) return;
    isProcessing = true;

    while (queue.length > 0) {
      const job = queue.shift();
      const payload = Object.assign({}, job.payload || {});

      if (payload.id && payload.id.indexOf("tmp_") === 0) {
        payload.id = resolveId(payload.id);
      }
      if (payload.id_tenant && payload.id_tenant.indexOf("tmp_") === 0) {
        payload.id_tenant = resolveId(payload.id_tenant);
      }

      try {
        const res = await api(job.action, payload);
        if (job.tempId) {
          const realId =
            (res && res.tenant && res.tenant.id) ||
            (res && res.product && res.product.id) ||
            "";
          if (realId) tempIdMap.set(job.tempId, realId);
        }
        if (typeof job.onSuccess === "function") job.onSuccess(res, job.tempId);
      } catch (err) {
        if (typeof job.onRollback === "function") job.onRollback();
        showToast(
          err.message || job.errorMessage || "Gagal menyimpan. Periksa koneksi lalu coba lagi.",
          "error",
          {
            duration: 5000,
            actionLabel: "Coba lagi",
            onAction: () => {
              if (typeof job.onReapply === "function") job.onReapply();
              queue.unshift(job);
              processNext();
            }
          }
        );
      }
    }

    isProcessing = false;
  }

  return { enqueue, scheduleUndoDelete, resolveId, hasPending, reset };
})();

/**
 * Penjadwal polling master data setiap 20 detik (jeda otomatis saat tab/layar tidak aktif).
 */
function createMasterPoller({ onPoll, intervalMs = 20000 }) {
  let active = false;
  let inFlight = false;
  let timerId = null;
  let lastPollAt = 0;
  let visibilityBound = false;

  function scheduleNext(delayMs) {
    clearTimeout(timerId);
    timerId = null;
    if (!active) return;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
    timerId = setTimeout(runTick, Math.max(500, delayMs));
  }

  async function runTick() {
    if (!active || inFlight) return;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
    clearTimeout(timerId);
    timerId = null;
    inFlight = true;
    try {
      if (typeof onPoll === "function") {
        await onPoll();
      }
    } catch (ignore) {
    } finally {
      inFlight = false;
      lastPollAt = Date.now();
      if (active && (typeof document === "undefined" || document.visibilityState !== "hidden")) {
        scheduleNext(intervalMs);
      }
    }
  }

  function handleVisibilityChange() {
    if (!active) return;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") {
      clearTimeout(timerId);
      timerId = null;
      return;
    }
    const elapsed = Date.now() - lastPollAt;
    if (elapsed >= intervalMs) {
      runTick();
    } else {
      scheduleNext(intervalMs - elapsed);
    }
  }

  function start() {
    active = true;
    lastPollAt = Date.now();
    if (!visibilityBound && typeof document !== "undefined" && typeof document.addEventListener === "function") {
      document.addEventListener("visibilitychange", handleVisibilityChange);
      visibilityBound = true;
    }
    scheduleNext(intervalMs);
  }

  function stop() {
    active = false;
    inFlight = false;
    clearTimeout(timerId);
    timerId = null;
    if (visibilityBound && typeof document !== "undefined" && typeof document.removeEventListener === "function") {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      visibilityBound = false;
    }
  }

  function noteSync() {
    lastPollAt = Date.now();
    if (active) scheduleNext(intervalMs);
  }

  return { start, stop, noteSync, runNow: runTick };
}

// ============================================================================
// PEMBARUAN BERKUNCI DAFTAR TENANT & PRODUK (TANPA TULIS ULANG INNERHTML)
// ============================================================================

function createManageListController({
  container,
  prefix,
  topAddBtnId,
  emptyAddBtnId,
  emptyMessage,
  showAreaFilter = false,
  getSubText
}) {
  const editTenantKey = `${prefix}EditTenant`;
  const delTenantKey = `${prefix}DelTenant`;
  const addProdKey = `${prefix}AddProd`;
  const toggleProdKey = `${prefix}ToggleProd`;
  const editProdKey = `${prefix}EditProd`;
  const delProdKey = `${prefix}DelProd`;
  const addTenantKey = `${prefix}AddTenant`;
  const areaFilterKey = `${prefix}ManageFilter`;

  let shellInitialized = false;
  let subEl = null;
  let filterWrapEl = null;
  let filterEmptyEl = null;
  let emptyEl = null;
  let listEl = null;
  const filterBtns = new Map();
  const tenantRefs = new Map();
  const productRefs = new Map();

  function getDoc() {
    return (container && container.ownerDocument) || document;
  }

  function makeEl(tag, className, text) {
    const el = getDoc().createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function ensureShell() {
    if (shellInitialized || !container) return;
    shellInitialized = true;

    const panel = makeEl("div", "panel manage-panel");
    const headerBar = makeEl("div", "manage-header-bar");
    const copy = makeEl("div", "manage-header-copy");
    const title = makeEl("h2", "manage-header-title", "Tenant dan produk");
    subEl = makeEl("p", "manage-header-sub", "");
    copy.appendChild(title);
    copy.appendChild(subEl);

    const topAddBtn = makeEl("button", "btn btn-primary btn-sm", "+ Tambah tenant");
    topAddBtn.type = "button";
    topAddBtn.id = topAddBtnId;
    topAddBtn.dataset[addTenantKey] = "1";

    headerBar.appendChild(copy);
    headerBar.appendChild(topAddBtn);
    panel.appendChild(headerBar);

    if (showAreaFilter) {
      filterWrapEl = makeEl("div", "manage-filter-bar hidden");
      filterWrapEl.setAttribute("role", "group");
      filterWrapEl.setAttribute("aria-label", "Filter area tenant");
      [
        { key: "semua", label: "Semua" },
        { key: "ikhwan", label: "Ikhwan" },
        { key: "akhwat", label: "Akhwat" }
      ].forEach((opt) => {
        const fBtn = makeEl(
          "button",
          `btn btn-sm ${opt.key === "semua" ? "btn-primary" : "btn-outline"}`,
          opt.label
        );
        fBtn.type = "button";
        fBtn.dataset[areaFilterKey] = opt.key;
        filterWrapEl.appendChild(fBtn);
        filterBtns.set(opt.key, fBtn);
      });
      panel.appendChild(filterWrapEl);
    }

    emptyEl = makeEl("div", "empty-state-cta hidden");
    const emptyP = makeEl("p", "", emptyMessage);
    emptyP.style.margin = "0";
    const emptyAddBtn = makeEl("button", "btn btn-primary", "+ Tambah tenant");
    emptyAddBtn.type = "button";
    emptyAddBtn.id = emptyAddBtnId;
    emptyAddBtn.dataset[addTenantKey] = "1";
    emptyEl.appendChild(emptyP);
    emptyEl.appendChild(emptyAddBtn);

    filterEmptyEl = makeEl(
      "p",
      "empty-state hidden",
      "Belum ada tenant di area ini."
    );

    listEl = makeEl("div", "manage-tenant-list");

    panel.appendChild(emptyEl);
    panel.appendChild(filterEmptyEl);
    panel.appendChild(listEl);

    container.textContent = "";
    container.appendChild(panel);
  }

  function createTenantBlock(tenant) {
    const blockEl = makeEl("div", "manage-tenant-block");
    blockEl.dataset.tenantId = tenant.id;

    const rowEl = makeEl("div", "manage-tenant-row");
    const nameWrap = makeEl("div", "manage-tenant-name-wrap");
    const nameEl = makeEl("span", "manage-tenant-name", tenant.nama);
    const savingEl = makeEl("span", "saving-tag", "(Menyimpan...)");
    savingEl.classList.toggle("hidden", !tenant.id.startsWith("tmp_"));

    const areaEl = makeEl(
      "span",
      `manage-area-tag area-${tenant.area}`,
      tenant.area === "ikhwan" ? "Ikhwan" : "Akhwat"
    );
    const metaEl = makeEl("span", "manage-tenant-meta", "0 produk");

    nameWrap.appendChild(nameEl);
    nameWrap.appendChild(savingEl);
    nameWrap.appendChild(areaEl);
    nameWrap.appendChild(metaEl);

    const actions = makeEl("div", "manage-row-actions");
    const editBtn = makeEl("button", "btn-text-action", "Edit");
    editBtn.type = "button";
    editBtn.dataset[editTenantKey] = tenant.id;
    const delBtn = makeEl("button", "btn-text-action text-danger", "Hapus");
    delBtn.type = "button";
    delBtn.dataset[delTenantKey] = tenant.id;
    actions.appendChild(editBtn);
    actions.appendChild(delBtn);

    rowEl.appendChild(nameWrap);
    rowEl.appendChild(actions);

    const prodListEl = makeEl("div", "manage-prod-list");
    const prodEmptyEl = makeEl(
      "p",
      "manage-empty",
      "Belum ada produk. Tambahkan produk pertama."
    );
    const addProdRow = makeEl("div", "manage-add-prod-row");
    const addProdBtn = makeEl(
      "button",
      "btn-text-action text-aksen",
      "+ Tambah produk"
    );
    addProdBtn.type = "button";
    addProdBtn.dataset[addProdKey] = tenant.id;
    addProdRow.appendChild(addProdBtn);

    prodListEl.appendChild(prodEmptyEl);
    prodListEl.appendChild(addProdRow);

    blockEl.appendChild(rowEl);
    blockEl.appendChild(prodListEl);

    return {
      blockEl,
      nameEl,
      savingEl,
      areaEl,
      metaEl,
      editBtn,
      delBtn,
      prodListEl,
      emptyEl: prodEmptyEl,
      addProdRowEl: addProdRow,
      addProdBtn
    };
  }

  function updateTenantBlock(ref, tenant, prodCount) {
    if (ref.blockEl.dataset.tenantId !== tenant.id) {
      ref.blockEl.dataset.tenantId = tenant.id;
    }
    if (ref.nameEl.textContent !== tenant.nama) {
      ref.nameEl.textContent = tenant.nama;
    }
    ref.savingEl.classList.toggle("hidden", !tenant.id.startsWith("tmp_"));

    const expectedAreaClass = `manage-area-tag area-${tenant.area}`;
    const expectedAreaLabel = tenant.area === "ikhwan" ? "Ikhwan" : "Akhwat";
    if (ref.areaEl.className !== expectedAreaClass) {
      ref.areaEl.className = expectedAreaClass;
    }
    if (ref.areaEl.textContent !== expectedAreaLabel) {
      ref.areaEl.textContent = expectedAreaLabel;
    }

    const expectedMeta = `${prodCount} produk`;
    if (ref.metaEl.textContent !== expectedMeta) {
      ref.metaEl.textContent = expectedMeta;
    }

    if (ref.editBtn.dataset[editTenantKey] !== tenant.id) {
      ref.editBtn.dataset[editTenantKey] = tenant.id;
    }
    if (ref.delBtn.dataset[delTenantKey] !== tenant.id) {
      ref.delBtn.dataset[delTenantKey] = tenant.id;
    }
    if (ref.addProdBtn.dataset[addProdKey] !== tenant.id) {
      ref.addProdBtn.dataset[addProdKey] = tenant.id;
    }
  }

  function createProductRow(prod) {
    const isHabis = prod.ketersediaan === "habis";
    const rowEl = makeEl("div", `manage-prod-row${isHabis ? " is-habis" : ""}`);
    rowEl.dataset.prodId = prod.id;

    const mainEl = makeEl("div", "manage-prod-main");
    const nameWrap = makeEl("div", "manage-prod-name-wrap");
    const nameEl = makeEl("span", "manage-prod-name", prod.nama);
    const habisEl = makeEl("span", "habis-tag", "Habis");
    habisEl.classList.toggle("hidden", !isHabis);
    const savingEl = makeEl("span", "saving-tag", "(Menyimpan...)");
    savingEl.classList.toggle("hidden", !prod.id.startsWith("tmp_"));
    nameWrap.appendChild(nameEl);
    nameWrap.appendChild(habisEl);
    nameWrap.appendChild(savingEl);

    const priceEl = makeEl("span", "manage-prod-price", formatRupiah(prod.harga));
    mainEl.appendChild(nameWrap);
    mainEl.appendChild(priceEl);

    const actions = makeEl("div", "manage-row-actions");
    const toggleBtn = makeEl(
      "button",
      `btn-text-action manage-stock-btn${isHabis ? " text-aksen" : ""}`,
      isHabis ? "Tersedia" : "Habis"
    );
    toggleBtn.type = "button";
    toggleBtn.dataset[toggleProdKey] = prod.id;
    toggleBtn.setAttribute("aria-pressed", isHabis ? "true" : "false");
    toggleBtn.title = isHabis ? "Tandai produk tersedia lagi" : "Tandai produk habis";

    const editBtn = makeEl("button", "btn-text-action", "Edit");
    editBtn.type = "button";
    editBtn.dataset[editProdKey] = prod.id;
    const delBtn = makeEl("button", "btn-text-action text-danger", "Hapus");
    delBtn.type = "button";
    delBtn.dataset[delProdKey] = prod.id;
    actions.appendChild(toggleBtn);
    actions.appendChild(editBtn);
    actions.appendChild(delBtn);

    rowEl.appendChild(mainEl);
    rowEl.appendChild(actions);

    return {
      rowEl,
      nameEl,
      habisEl,
      savingEl,
      priceEl,
      toggleBtn,
      editBtn,
      delBtn,
      tenantId: prod.id_tenant
    };
  }

  function updateProductRow(ref, prod) {
    const isHabis = prod.ketersediaan === "habis";
    ref.tenantId = prod.id_tenant;
    if (ref.rowEl.dataset.prodId !== prod.id) {
      ref.rowEl.dataset.prodId = prod.id;
    }
    ref.rowEl.classList.toggle("is-habis", isHabis);
    if (ref.nameEl.textContent !== prod.nama) {
      ref.nameEl.textContent = prod.nama;
    }
    ref.habisEl.classList.toggle("hidden", !isHabis);
    ref.savingEl.classList.toggle("hidden", !prod.id.startsWith("tmp_"));
    const priceText = formatRupiah(prod.harga);
    if (ref.priceEl.textContent !== priceText) {
      ref.priceEl.textContent = priceText;
    }
    if (ref.toggleBtn.dataset[toggleProdKey] !== prod.id) {
      ref.toggleBtn.dataset[toggleProdKey] = prod.id;
    }
    const nextToggleLabel = isHabis ? "Tersedia" : "Habis";
    if (ref.toggleBtn.textContent !== nextToggleLabel) {
      ref.toggleBtn.textContent = nextToggleLabel;
    }
    ref.toggleBtn.classList.toggle("text-aksen", isHabis);
    ref.toggleBtn.setAttribute("aria-pressed", isHabis ? "true" : "false");
    ref.toggleBtn.title = isHabis ? "Tandai produk tersedia lagi" : "Tandai produk habis";
    if (ref.editBtn.dataset[editProdKey] !== prod.id) {
      ref.editBtn.dataset[editProdKey] = prod.id;
    }
    if (ref.delBtn.dataset[delProdKey] !== prod.id) {
      ref.delBtn.dataset[delProdKey] = prod.id;
    }
  }

  function sync(tenants, products, opts = {}) {
    if (!container) return;
    ensureShell();

    const safeTenants = Array.isArray(tenants) ? tenants : [];
    const safeProducts = Array.isArray(products) ? products : [];
    const areaFilter =
      showAreaFilter && (opts.areaFilter === "ikhwan" || opts.areaFilter === "akhwat")
        ? opts.areaFilter
        : "semua";

    if (filterWrapEl) {
      filterWrapEl.classList.toggle("hidden", safeTenants.length === 0);
      filterBtns.forEach((btn, key) => {
        const isActive = key === areaFilter;
        btn.classList.toggle("btn-primary", isActive);
        btn.classList.toggle("btn-outline", !isActive);
      });
    }

    const visibleTenants =
      areaFilter === "semua"
        ? safeTenants
        : safeTenants.filter((t) => t.area === areaFilter);
    const tenantIdSet = new Set(visibleTenants.map((t) => t.id));

    const productsByTenant = new Map();
    const visibleProdIdSet = new Set();
    let visibleProductCount = 0;

    for (let i = 0; i < safeProducts.length; i++) {
      const prod = safeProducts[i];
      if (!tenantIdSet.has(prod.id_tenant)) continue;
      visibleProdIdSet.add(prod.id);
      visibleProductCount++;
      let arr = productsByTenant.get(prod.id_tenant);
      if (!arr) {
        arr = [];
        productsByTenant.set(prod.id_tenant, arr);
      }
      arr.push(prod);
    }

    const nextSubText = getSubText(
      visibleTenants.length,
      visibleProductCount,
      areaFilter,
      safeTenants.length,
      safeProducts.length
    );
    if (subEl && subEl.textContent !== nextSubText) {
      subEl.textContent = nextSubText;
    }

    // Hapus baris produk & blok tenant yang sudah tidak ada sebelum menyusun posisi.
    productRefs.forEach((pRef, pid) => {
      if (!visibleProdIdSet.has(pid)) {
        pRef.rowEl.remove();
        productRefs.delete(pid);
      }
    });
    tenantRefs.forEach((tRef, tid) => {
      if (!tenantIdSet.has(tid)) {
        tRef.blockEl.remove();
        tenantRefs.delete(tid);
      }
    });

    if (safeTenants.length === 0) {
      emptyEl.classList.remove("hidden");
      if (filterEmptyEl) filterEmptyEl.classList.add("hidden");
      listEl.classList.add("hidden");
      return;
    }

    emptyEl.classList.add("hidden");
    if (visibleTenants.length === 0) {
      if (filterEmptyEl) filterEmptyEl.classList.remove("hidden");
      listEl.classList.add("hidden");
      return;
    }

    if (filterEmptyEl) filterEmptyEl.classList.add("hidden");
    listEl.classList.remove("hidden");

    for (let i = 0; i < visibleTenants.length; i++) {
      const tenant = visibleTenants[i];
      const tProds = productsByTenant.get(tenant.id) || [];

      let tRef = tenantRefs.get(tenant.id);
      if (!tRef) {
        tRef = createTenantBlock(tenant);
        tenantRefs.set(tenant.id, tRef);
      }
      updateTenantBlock(tRef, tenant, tProds.length);

      const expectedBlock = listEl.children[i] || null;
      if (expectedBlock !== tRef.blockEl) {
        listEl.insertBefore(tRef.blockEl, expectedBlock);
      }

      tRef.emptyEl.classList.toggle("hidden", tProds.length > 0);

      for (let j = 0; j < tProds.length; j++) {
        const prod = tProds[j];
        let pRef = productRefs.get(prod.id);
        if (!pRef) {
          pRef = createProductRow(prod);
          productRefs.set(prod.id, pRef);
        }
        updateProductRow(pRef, prod);

        // Anak indeks 0 adalah emptyEl, anak terakhir adalah addProdRowEl.
        const anchor = tRef.prodListEl.children[1 + j] || tRef.addProdRowEl;
        if (anchor !== pRef.rowEl) {
          tRef.prodListEl.insertBefore(pRef.rowEl, anchor);
        }
      }
    }
  }

  function confirmTempId(kind, tmpId, realRecord) {
    if (!shellInitialized || !tmpId || !realRecord || !realRecord.id) return false;

    if (kind === "tenant") {
      const tRef = tenantRefs.get(tmpId);
      if (!tRef) return false;
      tenantRefs.delete(tmpId);
      tenantRefs.set(realRecord.id, tRef);

      tRef.blockEl.dataset.tenantId = realRecord.id;
      tRef.editBtn.dataset[editTenantKey] = realRecord.id;
      tRef.delBtn.dataset[delTenantKey] = realRecord.id;
      tRef.addProdBtn.dataset[addProdKey] = realRecord.id;
      if (tRef.nameEl.textContent !== realRecord.nama) {
        tRef.nameEl.textContent = realRecord.nama;
      }
      const areaClass = `manage-area-tag area-${realRecord.area}`;
      const areaLabel = realRecord.area === "ikhwan" ? "Ikhwan" : "Akhwat";
      if (tRef.areaEl.className !== areaClass) tRef.areaEl.className = areaClass;
      if (tRef.areaEl.textContent !== areaLabel) tRef.areaEl.textContent = areaLabel;
      tRef.savingEl.classList.add("hidden");

      productRefs.forEach((pRef) => {
        if (pRef.tenantId === tmpId) pRef.tenantId = realRecord.id;
      });
      return true;
    }

    if (kind === "product") {
      const pRef = productRefs.get(tmpId);
      if (!pRef) return false;
      productRefs.delete(tmpId);
      productRefs.set(realRecord.id, pRef);

      updateProductRow(pRef, realRecord);
      return true;
    }

    return false;
  }

  function reset() {
    tenantRefs.clear();
    productRefs.clear();
    filterBtns.clear();
    shellInitialized = false;
    subEl = null;
    filterWrapEl = null;
    filterEmptyEl = null;
    emptyEl = null;
    listEl = null;
    if (container) container.textContent = "";
  }

  return {
    sync,
    confirmTempId,
    isInitialized: () => shellInitialized,
    reset
  };
}

// ============================================================================
// KONFIRMASI HAPUS BERSAMA (KASIR & ADMIN)
// ============================================================================

function openDeleteProductConfirm({ product, onConfirm }) {
  openModal({
    title: `Hapus ${product.nama}?`,
    bodyHtml:
      "<p>Produk hilang dari menu. Riwayat transaksi tetap tersimpan.</p>",
    footerButtons: [
      { label: "Batal", className: "btn btn-outline", onClick: () => closeModal() },
      {
        label: "Hapus",
        className: "btn btn-danger",
        isPrimary: true,
        onClick: () => {
          closeModal();
          if (typeof onConfirm === "function") onConfirm();
        }
      }
    ]
  });
}

function openDeleteTenantChoiceModal({ tenant, productCount, onChooseMode }) {
  openModal({
    title: `Hapus ${tenant.nama}?`,
    bodyHtml: `
      <p>Ada <strong>${productCount} produk</strong> di dalam tenant ini yang terdampak.</p>
      <div class="modal-choice-list">
        <button type="button" id="del-mode-all-btn" class="btn btn-danger btn-block btn-choice">
          Hapus tenant beserta semua produknya (${productCount} produk)
        </button>
        <button type="button" id="del-mode-prods-btn" class="btn btn-outline btn-block btn-choice btn-choice-danger" ${
          productCount === 0 ? "disabled" : ""
        }>
          Hapus semua produknya saja (tenant tetap ada)
        </button>
      </div>
    `,
    footerButtons: [{ label: "Batal", className: "btn btn-outline", onClick: () => closeModal() }]
  });

  const btnAll = document.getElementById("del-mode-all-btn");
  const btnProds = document.getElementById("del-mode-prods-btn");
  if (btnAll) {
    btnAll.addEventListener("click", () => {
      closeModal();
      if (typeof onChooseMode === "function") onChooseMode("semua");
    });
  }
  if (btnProds) {
    btnProds.addEventListener("click", () => {
      closeModal();
      if (typeof onChooseMode === "function") onChooseMode("produk_saja");
    });
  }
}

// ============================================================================
// PING SERVER, LANJUTKAN SESI, & LOGIN/LOGOUT
// ============================================================================

async function triggerBackgroundPing() {
  const pingEl = document.getElementById("ping-status");
  const setPing = (text, state) => {
    if (!pingEl) return;
    pingEl.textContent = text;
    pingEl.classList.remove("is-pending", "is-ok", "is-warn", "is-error");
    if (state) pingEl.classList.add(`is-${state}`);
  };

  if (!isApiConfigured()) {
    setPing("Menunggu konfigurasi API_URL di js/config.js", "warn");
    return;
  }
  setPing("Menghubungkan ke server...", "pending");
  const res = await pingServer();
  if (res && res.ok) {
    setPing("Server siap", "ok");
  } else {
    setPing("Server belum merespons, tetap dapat mencoba masuk", "warn");
  }
}

async function restoreSessionIfAny() {
  const savedKasirToken = sessionStorage.getItem(KASIR_TOKEN_STORAGE_KEY);
  if (!savedKasirToken) {
    setStationTheme("admin");
    showView("view-login");
    triggerBackgroundPing();
    return;
  }

  showView("view-skeleton");
  setAuthTokenProvider(() => sessionStorage.getItem(KASIR_TOKEN_STORAGE_KEY) || "");

  try {
    const data = await api("bootstrap");
    if (data && isKasirRole(data.role)) {
      currentUserRole = data.role;
      setStationTheme(data.role);
      KasirView.init(data);
      showView("view-kasir");
      requestAnimationFrame(() => updateTabIndicator(document.getElementById("kasir-tab-bar")));
    } else {
      throw new Error("Sesi berakhir. Silakan masuk kembali.");
    }
  } catch (err) {
    sessionStorage.removeItem(KASIR_TOKEN_STORAGE_KEY);
    setAuthTokenProvider(() => "");
    setStationTheme("admin");
    showView("view-login");
    showToast(err.message || "Sesi berakhir. Silakan masuk kembali.", "warning");
    triggerBackgroundPing();
  }
}

async function performLogout(skipQueueCheck = false) {
  const hasTxPending =
    isKasirRole(currentUserRole) &&
    KasirView.hasPendingOrFailedQueue();
  const hasMasterPending = MasterSync.hasPending();

  if (!skipQueueCheck && (hasTxPending || hasMasterPending)) {
    openModal({
      title: "Perubahan belum terkirim",
      bodyHtml:
        "<p>Masih ada pesanan atau perubahan tenant dan produk yang sedang dikirim atau menunggu waktu urungkan.</p>",
      footerButtons: [
        { label: "Kembali", className: "btn btn-primary", isPrimary: true, onClick: () => closeModal() },
        {
          label: "Tetap keluar",
          className: "btn btn-danger",
          onClick: () => {
            closeModal(true);
            performLogout(true);
          }
        }
      ]
    });
    return;
  }

  try {
    await api("logout");
  } catch (ignore) {}

  sessionStorage.removeItem(KASIR_TOKEN_STORAGE_KEY);
  adminMemoryToken = "";
  currentUserRole = "";
  setAuthTokenProvider(() => "");

  MasterSync.reset();
  KasirView.reset();
  AdminView.reset();
  setStationTheme("admin");

  const passInput = document.getElementById("login-password");
  if (passInput) passInput.value = "";
  const errBox = document.getElementById("login-error");
  if (errBox) errBox.classList.add("hidden");

  showView("view-login");
  showToast("Keluar dari sesi", "info");
  triggerBackgroundPing();
}

document.addEventListener("DOMContentLoaded", () => {
  const cfgWarn = document.getElementById("login-config-warning");
  if (cfgWarn && !isApiConfigured()) {
    cfgWarn.classList.remove("hidden");
  }

  const toggleBtn = document.getElementById("toggle-password-btn");
  const passInput = document.getElementById("login-password");
  if (toggleBtn && passInput) {
    const syncPasswordToggle = () => {
      const isVisible = passInput.type === "text";
      const iconShow = toggleBtn.querySelector(".pass-icon-show");
      const iconHide = toggleBtn.querySelector(".pass-icon-hide");
      if (iconShow) iconShow.classList.toggle("hidden", isVisible);
      if (iconHide) iconHide.classList.toggle("hidden", !isVisible);
      const label = isVisible ? "Sembunyikan password" : "Tampilkan password";
      toggleBtn.setAttribute("aria-label", label);
      toggleBtn.setAttribute("title", label);
      toggleBtn.setAttribute("aria-pressed", isVisible ? "true" : "false");
    };
    toggleBtn.addEventListener("click", () => {
      passInput.type = passInput.type === "password" ? "text" : "password";
      syncPasswordToggle();
      passInput.focus();
    });
    syncPasswordToggle();
  }

  const loginForm = document.getElementById("login-form");
  const loginErr = document.getElementById("login-error");
  const loginBtn = document.getElementById("login-submit-btn");

  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      loginErr.classList.add("hidden");

      const password = passInput ? passInput.value : "";
      if (!password) {
        loginErr.textContent = "Masukkan password terlebih dahulu.";
        loginErr.classList.remove("hidden");
        return;
      }

      setButtonLoading(loginBtn, true, "Memeriksa...");
      try {
        const data = await api("login", { password });
        currentUserRole = data.role;
        setStationTheme(data.role);

        if (data.role === "admin") {
          sessionStorage.removeItem(KASIR_TOKEN_STORAGE_KEY);
          adminMemoryToken = data.token;
          setAuthTokenProvider(() => adminMemoryToken);
          AdminView.init(data);
          showView("view-admin");
          requestAnimationFrame(() => updateTabIndicator(document.getElementById("admin-tab-bar")));
        } else {
          adminMemoryToken = "";
          sessionStorage.setItem(KASIR_TOKEN_STORAGE_KEY, data.token);
          setAuthTokenProvider(() => sessionStorage.getItem(KASIR_TOKEN_STORAGE_KEY) || "");
          KasirView.init(data);
          showView("view-kasir");
          requestAnimationFrame(() => updateTabIndicator(document.getElementById("kasir-tab-bar")));
        }
      } catch (err) {
        loginErr.textContent = err.message || "Password tidak cocok. Periksa lalu coba lagi.";
        loginErr.classList.remove("hidden");
      } finally {
        setButtonLoading(loginBtn, false);
      }
    });
  }

  const modalCloseBtn = document.getElementById("modal-close-btn");
  const modalBackdrop = document.getElementById("modal-backdrop");
  if (modalCloseBtn) modalCloseBtn.addEventListener("click", () => closeModal());
  if (modalBackdrop) {
    modalBackdrop.addEventListener("click", (e) => {
      if (e.target === modalBackdrop) closeModal();
    });
  }

  // Penjaga scroll saat modal terbuka (scrollbar tetap tampil)
  window.addEventListener("wheel", handleLockedWheel, { passive: false });
  window.addEventListener("touchmove", handleLockedTouchMove, { passive: false });
  window.addEventListener("keydown", handleLockedScrollKey);
  window.addEventListener("scroll", enforceScrollLock, { passive: true });

  document.addEventListener("keydown", (e) => {
    if (!modalBackdrop || !modalBackdrop.classList.contains("open")) return;

    if (e.key === "Escape") {
      e.preventDefault();
      closeModal();
      return;
    }

    if (e.key === "Tab") {
      const card = modalBackdrop.querySelector(".modal-card");
      const focusables = getModalFocusableElements(card);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  window.addEventListener("resize", () => {
    updateTabIndicator(document.getElementById("kasir-tab-bar"));
    updateTabIndicator(document.getElementById("admin-tab-bar"));
  });

  const kasirLogout = document.getElementById("kasir-logout-btn");
  const adminLogout = document.getElementById("admin-logout-btn");
  if (kasirLogout) kasirLogout.addEventListener("click", () => performLogout(false));
  if (adminLogout) adminLogout.addEventListener("click", () => performLogout(false));

  window.addEventListener("beforeunload", (e) => {
    const txPending =
      isKasirRole(currentUserRole) &&
      KasirView.hasPendingOrFailedQueue();
    if (txPending || MasterSync.hasPending()) {
      e.preventDefault();
      e.returnValue = "";
    }
  });

  restoreSessionIfAny();
});
