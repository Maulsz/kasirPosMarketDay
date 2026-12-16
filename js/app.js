/**
 * Logika utama aplikasi, manajemen sesi, router tampilan, modal, toast, dan antrean master.
 * Catatan penyimpanan:
 * - Token Kasir (ikhwan/akhwat) disimpan di sessionStorage saja.
 * - Token Admin disimpan hanya di variabel memori (hilang saat refresh).
 * - Tidak menggunakan localStorage sama sekali.
 */

const KASIR_TOKEN_STORAGE_KEY = "md_kasir_token";
const rupiahFormatter = new Intl.NumberFormat("id-ID");

let adminMemoryToken = "";
let currentUserRole = "";

/**
 * Format bilangan bulat menjadi format Rupiah Indonesia.
 */
function formatRupiah(angka) {
  const num = Math.round(Number(angka) || 0);
  if (num < 0) {
    return "-Rp " + rupiahFormatter.format(Math.abs(num));
  }
  return "Rp " + rupiahFormatter.format(num);
}

/**
 * Mencegah XSS dengan meng-escape karakter HTML khusus.
 */
function escapeHtml(str) {
  return String(str === null || str === undefined ? "" : str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// ============================================================================
// TOAST KARTU TERANG + PROGRESS BAR + PAUSE ON HOVER + TOMBOL AKSI
// ============================================================================

const TOAST_ICONS = {
  success: "&#10003;",
  error: "&#10005;",
  warning: "!",
  info: "i"
};

const TOAST_DEFAULT_DURATION = {
  success: 2200,
  info: 3000,
  warning: 3500,
  error: 5000
};

/**
 * Menampilkan toast kartu terang.
 * @param {string} message
 * @param {"info"|"success"|"warning"|"error"} type
 * @param {number|object} optionsOrDuration
 */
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

  // Gabungkan pesan yang sama persis jika berurutan dan tidak punya callback khusus yang berbeda
  const lastToast = container.lastElementChild;
  if (lastToast && lastToast.dataset.dedupeKey === dedupeKey && !onAction) {
    if (typeof lastToast._resetTimer === "function") {
      lastToast._resetTimer(duration);
    }
    return lastToast;
  }

  // Batas maksimal 3 toast tertumpuk: hapus yang paling lama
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
  iconEl.className = "toast-icon";
  iconEl.setAttribute("aria-hidden", "true");
  iconEl.innerHTML = TOAST_ICONS[type] || TOAST_ICONS.info;

  const msgEl = document.createElement("span");
  msgEl.className = "toast-msg";
  msgEl.textContent = message;

  toast.appendChild(iconEl);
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

  const progressEl = document.createElement("div");
  progressEl.className = "toast-progress";
  toast.appendChild(progressEl);

  let timerId = null;
  let remaining = duration;
  let startedAt = Date.now();
  let dismissed = false;

  function startProgress(ms) {
    remaining = ms;
    startedAt = Date.now();
    clearTimeout(timerId);
    progressEl.style.transition = "none";
    progressEl.style.transform = `scaleX(${Math.max(0, Math.min(1, ms / duration))})`;
    // Paksa reflow agar transisi berikutnya berjalan mulus
    void progressEl.offsetWidth;
    progressEl.style.transition = `transform ${ms}ms linear`;
    progressEl.style.transform = "scaleX(0)";
    timerId = setTimeout(() => dismiss(false), ms);
  }

  function pauseProgress() {
    if (dismissed) return;
    clearTimeout(timerId);
    const elapsed = Date.now() - startedAt;
    remaining = Math.max(0, remaining - elapsed);
    const ratio = Math.max(0, Math.min(1, remaining / duration));
    progressEl.style.transition = "none";
    progressEl.style.transform = `scaleX(${ratio})`;
  }

  function resumeProgress() {
    if (dismissed) return;
    startProgress(Math.max(200, remaining));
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
    setTimeout(() => {
      toast.remove();
    }, 180);
  }

  toast._dismiss = dismiss;
  toast._resetTimer = (newDur) => startProgress(newDur || duration);

  toast.addEventListener("mouseenter", pauseProgress);
  toast.addEventListener("mouseleave", resumeProgress);
  toast.addEventListener("pointerdown", pauseProgress);
  toast.addEventListener("pointerup", resumeProgress);

  container.appendChild(toast);
  requestAnimationFrame(() => {
    toast.classList.add("toast-visible");
    startProgress(duration);
  });

  return toast;
}

// ============================================================================
// TOMBOL LOADING (PERTAHANKAN LEBAR)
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
    if (width > 0) {
      btn.style.minWidth = `${width}px`;
    }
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
// MODAL UNIVERSAL (.open, BOTTOM SHEET HP, FOCUS TRAP, ESC, ENTER SUBMIT)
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

function openModal({ title, bodyHtml, footerButtons = [] }) {
  const backdrop = document.getElementById("modal-backdrop");
  const titleEl = document.getElementById("modal-title");
  const bodyEl = document.getElementById("modal-body");
  const footerEl = document.getElementById("modal-footer");
  if (!backdrop) return;

  clearTimeout(modalCloseTimer);
  modalBusy = false;
  if (!backdrop.classList.contains("open")) {
    modalTriggerEl = document.activeElement;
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
    if (btnCfg.isPrimary || (!primaryBtn && /btn-(primary|danger|success)/.test(btn.className))) {
      primaryBtn = btn;
    }
    footerEl.appendChild(btn);
  });

  // Tekan Enter di input satu baris untuk submit tombol aksi utama
  bodyEl.querySelectorAll("input").forEach((inp) => {
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && primaryBtn && !primaryBtn.disabled) {
        e.preventDefault();
        primaryBtn.click();
      }
    });
  });

  document.body.style.overflow = "hidden";
  backdrop.setAttribute("aria-hidden", "false");

  requestAnimationFrame(() => {
    backdrop.classList.add("open");
    const firstInput = bodyEl.querySelector("input:not([disabled]), select:not([disabled]), textarea:not([disabled])");
    if (firstInput) {
      firstInput.focus();
    } else if (primaryBtn) {
      primaryBtn.focus();
    } else {
      const closeBtn = document.getElementById("modal-close-btn");
      if (closeBtn) closeBtn.focus();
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
  document.body.style.overflow = "";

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
    if (e.target !== backdrop) return;
    if (finished) return;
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
  }, 240);
}

// ============================================================================
// ROUTER TAMPILAN & INDIKATOR TAB GESER
// ============================================================================

function showView(viewId) {
  const views = ["view-login", "view-skeleton", "view-kasir", "view-admin"];
  views.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (id === viewId) {
      el.classList.remove("hidden");
      el.classList.remove("view-enter");
      void el.offsetWidth;
      el.classList.add("view-enter");
    } else {
      el.classList.add("hidden");
      el.classList.remove("view-enter");
    }
  });
}

/**
 * Menggeser garis bawah tab menggunakan transform secara halus.
 */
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
  const tempIdMap = new Map(); // tmp_xxx -> real ID dari server
  const pendingUndoDeletes = new Map(); // deleteKey -> { timerId, onUndo }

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

  /**
   * Menjadwalkan penghapusan dengan jendela Urungkan 5 detik.
   */
  function scheduleUndoDelete({ key, message, onOptimisticRemove, onUndo, onCommit }) {
    if (typeof onOptimisticRemove === "function") {
      onOptimisticRemove();
    }

    const existing = pendingUndoDeletes.get(key);
    if (existing) {
      clearTimeout(existing.timerId);
    }

    const timerId = setTimeout(() => {
      pendingUndoDeletes.delete(key);
      if (typeof onCommit === "function") {
        onCommit();
      }
    }, 5000);

    pendingUndoDeletes.set(key, { timerId, onUndo });

    showToast(message, "info", {
      duration: 5000,
      actionLabel: "Urungkan",
      onAction: () => {
        const entry = pendingUndoDeletes.get(key);
        if (!entry) return;
        clearTimeout(entry.timerId);
        pendingUndoDeletes.delete(key);
        if (typeof entry.onUndo === "function") {
          entry.onUndo();
        }
        showToast("Penghapusan dibatalkan.", "info", { duration: 2200 });
      }
    });
  }

  /**
   * Memasukkan mutasi master ke antrean berurutan di latar belakang.
   */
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

      // Ganti ID sementara jika item/parent baru saja mendapatkan ID asli dari antrean sebelumnya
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
          if (realId) {
            tempIdMap.set(job.tempId, realId);
          }
        }
        if (typeof job.onSuccess === "function") {
          job.onSuccess(res, job.tempId);
        }
      } catch (err) {
        if (typeof job.onRollback === "function") {
          job.onRollback();
        }
        showToast(err.message || job.errorMessage || "Gagal menyinkronkan perubahan ke server.", "error", {
          duration: 5000,
          actionLabel: "Coba lagi",
          onAction: () => {
            if (typeof job.onReapply === "function") {
              job.onReapply();
            }
            enqueue(job);
          }
        });
      }
    }

    isProcessing = false;
  }

  return {
    enqueue,
    scheduleUndoDelete,
    resolveId,
    hasPending,
    reset
  };
})();

const ICON_TRASH =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>';

const ICON_EDIT =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>';

/**
 * Modal konfirmasi hapus satu produk (berlaku untuk Kasir dan Admin).
 */
function openDeleteProductConfirm({ product, onConfirm }) {
  openModal({
    title: "Hapus Produk?",
    bodyHtml: `
      <p>Apakah Anda yakin ingin menghapus produk <strong>${escapeHtml(product.nama)}</strong>?</p>
      <p class="text-muted" style="font-size:0.86rem;">Jika produk belum pernah dipesan, baris akan dihapus permanen. Jika sudah pernah ada transaksi, statusnya diubah menjadi <em>dihapus</em> agar data penjualan lama tetap utuh.</p>
    `,
    footerButtons: [
      { label: "Batal", className: "btn btn-outline", onClick: () => closeModal() },
      {
        label: "Hapus Produk",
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

/**
 * Modal pilihan hapus tenant (semua beserta produknya vs produknya saja).
 */
function openDeleteTenantChoiceModal({ tenant, productCount, onChooseMode }) {
  openModal({
    title: `Hapus Tenant "${tenant.nama}"?`,
    bodyHtml: `
      <p>Tenant ini memiliki <strong>${productCount} produk</strong> aktif/nonaktif yang akan terdampak.</p>
      <p class="text-muted" style="font-size:0.86rem;">Item yang belum pernah masuk transaksi akan dihapus permanen, sedangkan yang sudah pernah dipesan akan berstatus <em>dihapus</em>.</p>
      <div style="display:flex; flex-direction:column; gap:10px; margin-top:12px;">
        <button type="button" id="del-mode-all-btn" class="btn btn-danger btn-block" style="justify-content:flex-start; text-align:left;">
          Hapus tenant beserta semua produknya (${productCount} produk)
        </button>
        <button type="button" id="del-mode-prods-btn" class="btn btn-danger-soft btn-block" style="justify-content:flex-start; text-align:left;" ${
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
// PING SERVER, PULIHKAN SESI, & LOGIN/LOGOUT
// ============================================================================

async function triggerBackgroundPing() {
  const pingEl = document.getElementById("ping-status");
  if (!isApiConfigured()) {
    if (pingEl) pingEl.textContent = "Menunggu konfigurasi API_URL di js/config.js";
    return;
  }
  if (pingEl) pingEl.textContent = "Membangunkan server Apps Script...";
  const res = await pingServer();
  if (pingEl) {
    pingEl.textContent = res && res.ok
      ? "Koneksi server siap ✓"
      : "Server belum merespons (tetap bisa mencoba login)";
  }
}

async function restoreSessionIfAny() {
  const savedKasirToken = sessionStorage.getItem(KASIR_TOKEN_STORAGE_KEY);
  if (!savedKasirToken) {
    showView("view-login");
    triggerBackgroundPing();
    return;
  }

  showView("view-skeleton");
  setAuthTokenProvider(() => sessionStorage.getItem(KASIR_TOKEN_STORAGE_KEY) || "");

  try {
    const data = await api("bootstrap");
    if (data && (data.role === "ikhwan" || data.role === "akhwat")) {
      currentUserRole = data.role;
      KasirView.init(data);
      showView("view-kasir");
      requestAnimationFrame(() => updateTabIndicator(document.getElementById("kasir-tab-bar")));
    } else {
      throw new Error("Peran sesi tidak valid untuk pemulihan otomatis.");
    }
  } catch (err) {
    sessionStorage.removeItem(KASIR_TOKEN_STORAGE_KEY);
    setAuthTokenProvider(() => "");
    showView("view-login");
    showToast(err.message || "Sesi berakhir. Silakan login kembali.", "warning");
    triggerBackgroundPing();
  }
}

async function performLogout(skipQueueCheck = false) {
  const hasTxPending =
    (currentUserRole === "ikhwan" || currentUserRole === "akhwat") &&
    KasirView.hasPendingOrFailedQueue();
  const hasMasterPending = MasterSync.hasPending();

  if (!skipQueueCheck && (hasTxPending || hasMasterPending)) {
    openModal({
      title: "Masih Ada Perubahan Belum Terkirim",
      bodyHtml:
        "<p>Masih ada transaksi atau perubahan data tenant/produk yang sedang dikirim, gagal, atau menunggu konfirmasi hapus di latar belakang.</p><p>Disarankan menunggu pengiriman selesai terlebih dahulu.</p>",
      footerButtons: [
        { label: "Batal & Cek", className: "btn btn-primary", isPrimary: true, onClick: () => closeModal() },
        {
          label: "Tetap Logout",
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

  const passInput = document.getElementById("login-password");
  if (passInput) passInput.value = "";
  const errBox = document.getElementById("login-error");
  if (errBox) errBox.classList.add("hidden");

  showView("view-login");
  showToast("Berhasil logout.", "info");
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
    toggleBtn.addEventListener("click", () => {
      const isHidden = passInput.type === "password";
      passInput.type = isHidden ? "text" : "password";
      toggleBtn.textContent = isHidden ? "Sembunyi" : "Lihat";
    });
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
        loginErr.textContent = "Masukkan password.";
        loginErr.classList.remove("hidden");
        return;
      }

      setButtonLoading(loginBtn, true, "Masuk...");
      try {
        const data = await api("login", { password });
        currentUserRole = data.role;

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
        showToast("Login berhasil.", "success");
      } catch (err) {
        loginErr.textContent = err.message || "Gagal masuk. Periksa password Anda.";
        loginErr.classList.remove("hidden");
      } finally {
        setButtonLoading(loginBtn, false);
      }
    });
  }

  // Modal close, ESC, backdrop click, dan focus trap
  const modalCloseBtn = document.getElementById("modal-close-btn");
  const modalBackdrop = document.getElementById("modal-backdrop");
  if (modalCloseBtn) modalCloseBtn.addEventListener("click", () => closeModal());
  if (modalBackdrop) {
    modalBackdrop.addEventListener("click", (e) => {
      if (e.target === modalBackdrop) closeModal();
    });
  }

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

  // Update indikator tab saat ukuran layar berubah
  window.addEventListener("resize", () => {
    updateTabIndicator(document.getElementById("kasir-tab-bar"));
    updateTabIndicator(document.getElementById("admin-tab-bar"));
  });

  const kasirLogout = document.getElementById("kasir-logout-btn");
  const adminLogout = document.getElementById("admin-logout-btn");
  if (kasirLogout) kasirLogout.addEventListener("click", () => performLogout(false));
  if (adminLogout) adminLogout.addEventListener("click", () => performLogout(false));

  // Peringatan beforeunload jika masih ada transaksi atau perubahan master belum terkirim / masa Urungkan
  window.addEventListener("beforeunload", (e) => {
    const txPending =
      (currentUserRole === "ikhwan" || currentUserRole === "akhwat") &&
      KasirView.hasPendingOrFailedQueue();
    if (txPending || MasterSync.hasPending()) {
      e.preventDefault();
      e.returnValue = "";
    }
  });

  restoreSessionIfAny();
});
