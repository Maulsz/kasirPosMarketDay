/**
 * Modul Halaman Kasir (Kasir 1 & Kasir 2).
 * - Kedua kasir dapat melayani pesanan serta mengelola tenant & produk untuk semua area (Ikhwan & Akhwat).
 * - Menu transaksi memakai event delegation + manipulasi DOM langsung (tanpa render ulang daftar saat tap).
 * - Optimistic UI untuk transaksi (Bayar) dan kelola tenant/produk (simpan, edit, hapus + urungkan 5 detik).
 */

const KasirView = (() => {
  const QUICK_STEPS = [5000, 10000, 20000, 50000, 100000];
  const SVG_CHECK_SM =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';

  let state = {
    role: "",
    config: { nama_event: "Market Day" },
    tenants: [],
    products: [],
    tenantMap: new Map(),
    productMap: new Map(),
    productBtnRefs: new Map(),
    cartRowRefs: new Map(),
    cart: {},
    cartTotal: 0,
    lastQuickTotal: -1,
    paymentMethod: "tunai",
    paymentAmount: 0,
    qrisPhotoDataUrl: "",
    qrisPhotoBase64: "",
    qrisPhotoBytes: 0,
    orderCounter: 0,
    summary: { jumlahPesanan: 0, totalUang: 0, totalTunai: 0, totalQris: 0 },
    recentTransactions: [],
    historyLoaded: false,
    historyLoading: false,
    historyTransactions: [],
    historySearch: "",
    historyFilter: "semua",
    queue: [],
    isSendingQueue: false,
    searchQuery: "",
    searchTimer: null,
    activeTab: "transaksi",
    manageAreaFilter: "semua",
    masterVersion: 0,
    masterPoller: null,
    menuDirty: false,
    manageDirty: true,
    masterRefreshRaf: 0,
    pendingMenuRefresh: false,
    pendingManageRefresh: false,
    manageCtrl: null,
    initializedEvents: false
  };

  function init(bootstrapData) {
    state.role = bootstrapData.role || "";
    state.config = bootstrapData.config || { nama_event: "Market Day" };
    state.tenants = Array.isArray(bootstrapData.tenants) ? bootstrapData.tenants : [];
    state.products = Array.isArray(bootstrapData.products) ? bootstrapData.products : [];
    state.masterVersion = Number(bootstrapData.masterVersion) || 0;
    state.orderCounter = Number(bootstrapData.lastOrderNumber) || 0;
    state.summary = bootstrapData.cashierSummary || {
      jumlahPesanan: 0,
      totalUang: 0,
      totalTunai: 0,
      totalQris: 0
    };
    state.cart = {};
    state.cartTotal = 0;
    state.lastQuickTotal = -1;
    state.paymentMethod = "tunai";
    state.paymentAmount = 0;
    state.qrisPhotoDataUrl = "";
    state.qrisPhotoBase64 = "";
    state.qrisPhotoBytes = 0;
    state.queue = [];
    state.isSendingQueue = false;
    state.searchQuery = "";

    const serverRecent = Array.isArray(bootstrapData.recentTransactions)
      ? bootstrapData.recentTransactions
      : [];
    state.recentTransactions = serverRecent.slice(0, 10).map((tx) => ({
      ...tx,
      metode: tx.metode === "qris" ? "qris" : "tunai",
      sendStatus: "terkirim",
      photoBase64: "",
      photoStatus: tx.metode === "qris" && tx.bukti ? "terkirim" : "none",
      errorMsg: ""
    }));
    state.historyLoaded = false;
    state.historyLoading = false;
    state.historyTransactions = [];
    state.historySearch = "";
    state.historyFilter = "semua";
    state.manageAreaFilter = "semua";
    state.menuDirty = false;
    state.manageDirty = true;
    if (state.masterRefreshRaf) {
      cancelAnimationFrame(state.masterRefreshRaf);
      state.masterRefreshRaf = 0;
    }
    state.pendingMenuRefresh = false;
    state.pendingManageRefresh = false;

    rebuildMasterMaps();

    if (!state.initializedEvents) {
      bindEvents();
      state.initializedEvents = true;
    }

    const searchInput = document.getElementById("kasir-search-input");
    if (searchInput) searchInput.value = "";
    resetPaymentInputUI();
    clearQrisPhotoUI();
    applyPaymentMethodUI("tunai");

    switchTab("transaksi");
    renderAll();

    if (!state.masterPoller) {
      state.masterPoller = createMasterPoller({
        intervalMs: 20000,
        onPoll: pollMasterUpdates
      });
    }
    state.masterPoller.start();
  }

  function reset() {
    if (state.masterPoller) state.masterPoller.stop();
    state.masterVersion = 0;
    state.role = "";
    state.tenants = [];
    state.products = [];
    state.tenantMap.clear();
    state.productMap.clear();
    state.productBtnRefs.clear();
    state.cartRowRefs.clear();
    state.cart = {};
    state.cartTotal = 0;
    state.paymentMethod = "tunai";
    state.paymentAmount = 0;
    state.qrisPhotoDataUrl = "";
    state.qrisPhotoBase64 = "";
    state.qrisPhotoBytes = 0;
    state.orderCounter = 0;
    state.summary = { jumlahPesanan: 0, totalUang: 0, totalTunai: 0, totalQris: 0 };
    state.recentTransactions = [];
    state.historyLoaded = false;
    state.historyLoading = false;
    state.historyTransactions = [];
    state.historySearch = "";
    state.historyFilter = "semua";
    state.manageAreaFilter = "semua";
    state.queue = [];
    state.isSendingQueue = false;
    state.menuDirty = false;
    state.manageDirty = true;
    if (state.masterRefreshRaf) {
      cancelAnimationFrame(state.masterRefreshRaf);
      state.masterRefreshRaf = 0;
    }
    state.pendingMenuRefresh = false;
    state.pendingManageRefresh = false;
    if (state.manageCtrl) state.manageCtrl.reset();
    clearTimeout(state.searchTimer);
  }

  function hasPendingOrFailedQueue() {
    if (state.queue.length > 0 || state.isSendingQueue) return true;
    const recentPending = state.recentTransactions.some(
      (tx) =>
        tx.sendStatus === "mengirim" ||
        tx.sendStatus === "gagal" ||
        tx.photoStatus === "menunggu" ||
        tx.photoStatus === "mengunggah" ||
        tx.photoStatus === "gagal" ||
        Boolean(tx.pendingAction)
    );
    if (recentPending) return true;
    return state.historyTransactions.some((tx) => Boolean(tx.pendingAction));
  }

  function rebuildMasterMaps() {
    state.tenantMap = new Map();
    state.tenants.forEach((t) => state.tenantMap.set(t.id, t));
    state.productMap = new Map();
    state.products.forEach((p) => state.productMap.set(p.id, p));
  }

  function resetSearch() {
    const searchInput = document.getElementById("kasir-search-input");
    const searchClear = document.getElementById("kasir-search-clear");
    clearTimeout(state.searchTimer);
    if (searchInput) {
      searchInput.value = "";
      searchInput.focus();
    }
    if (searchClear) searchClear.classList.add("hidden");
    state.searchQuery = "";
    renderProductMenu();
  }

  // Escape teks lalu bungkus bagian yang cocok dengan query pencarian (case-insensitive).
  function highlightMatch(text, query) {
    const source = String(text == null ? "" : text);
    const q = String(query || "").toLowerCase();
    if (!q) return escapeHtml(source);
    const lower = source.toLowerCase();
    let html = "";
    let pos = 0;
    while (pos < source.length) {
      const idx = lower.indexOf(q, pos);
      if (idx === -1) {
        html += escapeHtml(source.slice(pos));
        break;
      }
      html += escapeHtml(source.slice(pos, idx));
      html += `<mark class="match-hl">${escapeHtml(source.slice(idx, idx + q.length))}</mark>`;
      pos = idx + q.length;
    }
    return html;
  }

  function bindEvents() {
    document.querySelectorAll("[data-kasir-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTab(btn.dataset.kasirTab);
      });
    });

    const searchInput = document.getElementById("kasir-search-input");
    const searchClear = document.getElementById("kasir-search-clear");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        const raw = e.target.value;
        const val = raw.trim().toLowerCase();
        if (searchClear) searchClear.classList.toggle("hidden", raw.length === 0);
        clearTimeout(state.searchTimer);
        state.searchTimer = setTimeout(() => {
          state.searchQuery = val;
          renderProductMenu();
        }, 120);
      });
    }
    if (searchClear) {
      searchClear.addEventListener("click", resetSearch);
    }

    const productListEl = document.getElementById("kasir-product-list");
    if (productListEl) {
      productListEl.addEventListener("click", (e) => {
        if (e.target.closest("[data-clear-search]")) {
          resetSearch();
          return;
        }
        if (e.target.closest("[data-go-manage]")) {
          switchTab("kelola");
          return;
        }
        const btn = e.target.closest("[data-add-prod]");
        if (!btn || btn.disabled) return;
        tapProduct(btn.dataset.addProd);
      });
    }

    const cartListEl = document.getElementById("cart-items-list");
    if (cartListEl) {
      cartListEl.addEventListener("click", (e) => {
        const decBtn = e.target.closest("[data-cart-dec]");
        if (decBtn) {
          adjustCartQty(decBtn.dataset.cartDec, -1);
          return;
        }
        const incBtn = e.target.closest("[data-cart-inc]");
        if (incBtn) {
          adjustCartQty(incBtn.dataset.cartInc, 1);
        }
      });
    }

    const clearBtn = document.getElementById("cart-clear-btn");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        if (Object.keys(state.cart).length === 0) return;
        clearCartAndPayment();
      });
    }

    const payInput = document.getElementById("payment-input");
    const payClearBtn = document.getElementById("payment-clear-btn");
    if (payInput) {
      payInput.addEventListener("input", handlePaymentTextInput);
      payInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          const payBtn = document.getElementById("pay-submit-btn");
          if (payBtn && !payBtn.disabled) {
            e.preventDefault();
            handlePayClick();
          }
        }
      });
    }
    if (payClearBtn) {
      payClearBtn.addEventListener("click", () => {
        resetPaymentInputUI();
        updatePaymentFeedback();
        if (payInput) payInput.focus();
      });
    }

    const quickGrid = document.getElementById("quick-cash-grid");
    if (quickGrid) {
      quickGrid.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-cash-val]");
        if (!btn || btn.disabled) return;
        const val = parseInt(btn.dataset.cashVal, 10);
        if (!isFinite(val) || val < 0) return;
        setPaymentAmount(val);
      });
    }

    const payBtn = document.getElementById("pay-submit-btn");
    if (payBtn) {
      payBtn.addEventListener("click", handlePayClick);
    }

    document.querySelectorAll("[data-pay-method]").forEach((btn) => {
      btn.addEventListener("click", () => {
        requestSwitchPaymentMethod(btn.dataset.payMethod);
      });
    });

    const showQrBtn = document.getElementById("qris-show-qr-btn");
    if (showQrBtn) {
      showQrBtn.addEventListener("click", openQrisImageModal);
    }

    const cameraBtn = document.getElementById("qris-camera-btn");
    const galleryBtn = document.getElementById("qris-gallery-btn");
    const changePhotoBtn = document.getElementById("qris-change-photo-btn");
    const deletePhotoBtn = document.getElementById("qris-photo-delete-btn");
    const cameraInput = document.getElementById("qris-photo-camera-input");
    const galleryInput = document.getElementById("qris-photo-gallery-input");
    const sourceRow = document.getElementById("qris-photo-source-row");

    if (cameraBtn && cameraInput) {
      cameraBtn.addEventListener("click", () => cameraInput.click());
    }
    if (galleryBtn && galleryInput) {
      galleryBtn.addEventListener("click", () => galleryInput.click());
    }
    if (changePhotoBtn && sourceRow) {
      changePhotoBtn.addEventListener("click", () => {
        const akanTampil = sourceRow.classList.contains("hidden");
        sourceRow.classList.toggle("hidden", !akanTampil);
        changePhotoBtn.setAttribute("aria-expanded", akanTampil ? "true" : "false");
      });
    }
    if (deletePhotoBtn) {
      deletePhotoBtn.addEventListener("click", () => {
        clearQrisPhotoUI();
        updatePaymentFeedback();
      });
    }

    const onPhotoInputChange = (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) {
        handleQrisPhotoSelected(file);
      }
      e.target.value = "";
    };
    if (cameraInput) {
      cameraInput.addEventListener("change", onPhotoInputChange);
    }
    if (galleryInput) {
      galleryInput.addEventListener("change", onPhotoInputChange);
    }

    const recentList = document.getElementById("recent-orders-list");
    if (recentList) {
      recentList.addEventListener("click", (e) => {
        const summaryBtn = e.target.closest("[data-view-summary]");
        if (summaryBtn) {
          const tx = state.recentTransactions.find((t) => t.no_pesanan === summaryBtn.dataset.viewSummary);
          if (tx) openOrderSummaryModal(tx);
          return;
        }
        const retryBtn = e.target.closest("[data-retry-tx]");
        if (retryBtn) {
          retryTransaction(retryBtn.dataset.retryTx);
          return;
        }
        const retryPhotoBtn = e.target.closest("[data-retry-photo]");
        if (retryPhotoBtn) {
          retryPhotoUpload(retryPhotoBtn.dataset.retryPhoto);
        }
      });
    }

    // Di HP, tombol Bayar pada bilah bawah menggulir ke nota
    const mobileJump = document.getElementById("mobile-jump-cart-btn");
    if (mobileJump) {
      mobileJump.addEventListener("click", () => {
        const cartCol = document.getElementById("kasir-cart-col");
        if (cartCol) cartCol.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }

    // Event delegation tunggal untuk seluruh tab Kelola tenant & produk
    const manageContainer = document.getElementById("kasir-manage-container");
    if (manageContainer) {
      manageContainer.addEventListener("click", (e) => {
        const filterBtn = e.target.closest("[data-k-manage-filter]");
        if (filterBtn) {
          state.manageAreaFilter = filterBtn.dataset.kManageFilter || "semua";
          renderManageTab();
          return;
        }
        if (e.target.closest("[data-k-add-tenant]")) {
          openTenantFormModal(null);
          return;
        }
        const editTenantBtn = e.target.closest("[data-k-edit-tenant]");
        if (editTenantBtn) {
          const tenant = state.tenantMap.get(editTenantBtn.dataset.kEditTenant);
          if (tenant) openTenantFormModal(tenant);
          return;
        }
        const delTenantBtn = e.target.closest("[data-k-del-tenant]");
        if (delTenantBtn) {
          const tenant = state.tenantMap.get(delTenantBtn.dataset.kDelTenant);
          if (tenant) handleDeleteTenantClick(tenant);
          return;
        }
        const addProdBtn = e.target.closest("[data-k-add-prod]");
        if (addProdBtn) {
          const tenant = state.tenantMap.get(addProdBtn.dataset.kAddProd);
          if (tenant) openProductFormModal(null, tenant);
          return;
        }
        const toggleProdBtn = e.target.closest("[data-k-toggle-prod]");
        if (toggleProdBtn) {
          const prod = state.productMap.get(toggleProdBtn.dataset.kToggleProd);
          if (prod) handleToggleProductStock(prod);
          return;
        }
        const editProdBtn = e.target.closest("[data-k-edit-prod]");
        if (editProdBtn) {
          const prod = state.productMap.get(editProdBtn.dataset.kEditProd);
          if (prod) {
            const tenant = state.tenantMap.get(prod.id_tenant);
            openProductFormModal(prod, tenant);
          }
          return;
        }
        const delProdBtn = e.target.closest("[data-k-del-prod]");
        if (delProdBtn) {
          const prod = state.productMap.get(delProdBtn.dataset.kDelProd);
          if (prod) handleDeleteProductClick(prod);
        }
      });
    }
  }

  function switchTab(tabName) {
    state.activeTab = tabName;
    document.querySelectorAll("[data-kasir-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.kasirTab === tabName);
    });
    const txTab = document.getElementById("kasir-tab-transaksi");
    const riwayatTab = document.getElementById("kasir-tab-riwayat");
    const manageTab = document.getElementById("kasir-tab-kelola");
    if (txTab) txTab.classList.toggle("hidden", tabName !== "transaksi");
    if (riwayatTab) riwayatTab.classList.toggle("hidden", tabName !== "riwayat");
    if (manageTab) manageTab.classList.toggle("hidden", tabName !== "kelola");

    const mobileBar = document.getElementById("mobile-cart-bar");
    if (mobileBar) {
      mobileBar.classList.toggle("hidden", tabName !== "transaksi");
    }

    if (tabName === "transaksi") {
      if (state.menuDirty) {
        state.menuDirty = false;
        state.pendingMenuRefresh = false;
        renderProductMenu();
        renderCartFull();
      }
    } else if (tabName === "riwayat") {
      if (!state.historyLoaded && !state.historyLoading) {
        loadHistoryFromServer();
      } else {
        renderHistoryTab();
      }
    } else if (tabName === "kelola") {
      if (state.manageDirty || !ensureManageCtrl().isInitialized()) {
        state.manageDirty = false;
        state.pendingManageRefresh = false;
        renderManageTab();
      }
    }

    requestAnimationFrame(() => updateTabIndicator(document.getElementById("kasir-tab-bar")));
  }

  function getNextOrderCode(num) {
    const prefix = state.role === "kasir1" ? "K1-" : "K2-";
    return prefix + String(num).padStart(3, "0");
  }

  function renderAll() {
    renderHeaderAndStats();
    renderProductMenu();
    renderCartFull();
    renderRecentOrders();
    if (state.activeTab === "riwayat") {
      renderHistoryTab();
    } else if (state.activeTab === "kelola") {
      renderManageTab();
    }
  }

  function renderHeaderAndStats() {
    const roleTitleEl = document.getElementById("kasir-role-title");
    const eventEl = document.getElementById("kasir-event-title");
    const nextOrderEl = document.getElementById("kasir-next-order");
    const totalOrdersEl = document.getElementById("kasir-total-orders");
    const totalCashEl = document.getElementById("kasir-total-cash");
    const totalQrisEl = document.getElementById("kasir-total-qris");

    const roleLabel = kasirLabel(state.role);
    const tunaiTotal =
      state.summary.totalTunai !== undefined ? state.summary.totalTunai : state.summary.totalUang;
    const qrisTotal = state.summary.totalQris || 0;

    if (roleTitleEl) roleTitleEl.textContent = roleLabel;
    if (eventEl) eventEl.textContent = state.config.nama_event || "Market Day";
    if (nextOrderEl) nextOrderEl.textContent = getNextOrderCode(state.orderCounter + 1);
    if (totalOrdersEl) totalOrdersEl.textContent = String(state.summary.jumlahPesanan || 0);
    if (totalCashEl) totalCashEl.textContent = formatRupiah(tunaiTotal || 0);
    if (totalQrisEl) totalQrisEl.textContent = formatRupiah(qrisTotal);
  }

  function compareTenantIdsNumeric(a, b) {
    return String(a.id || "").localeCompare(String(b.id || ""), "en", {
      numeric: true,
      sensitivity: "base"
    });
  }

  function getConfirmedTenantsSorted() {
    return state.tenants
      .filter((t) => !t.id.startsWith("tmp_"))
      .sort(compareTenantIdsNumeric);
  }

  function renderProductMenu() {
    const container = document.getElementById("kasir-product-list");
    if (!container) return;

    state.productBtnRefs.clear();
    const visibleTenants = getConfirmedTenantsSorted();

    if (visibleTenants.length === 0) {
      container.innerHTML = `
        <div class="product-empty">
          <span class="product-empty-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 9h16l-1.2-4.2A2 2 0 0 0 16.9 3H7.1a2 2 0 0 0-1.9 1.8L4 9Z"></path>
              <path d="M5 9v11h14V9"></path>
              <path d="M9 20v-6h6v6"></path>
            </svg>
          </span>
          <p class="product-empty-title">Belum ada tenant</p>
          <p class="product-empty-sub">Tambahkan tenant dan produk lewat tab Kelola tenant &amp; produk.</p>
          <button type="button" class="btn btn-outline btn-sm" data-go-manage>Buka Kelola</button>
        </div>
      `;
      return;
    }

    const q = state.searchQuery;
    let html = "";
    let matchCount = 0;

    visibleTenants.forEach((tenant) => {
      const tenantMatches = q && tenant.nama.toLowerCase().includes(q);
      const activeProducts = state.products.filter((p) => {
        if (p.id_tenant !== tenant.id || p.id.startsWith("tmp_")) {
          return false;
        }
        if (!q || tenantMatches) return true;
        return p.nama.toLowerCase().includes(q);
      });

      if (activeProducts.length === 0) return;
      matchCount += activeProducts.length;

      html += `
        <div class="tenant-group">
          <h2 class="tenant-group-title"><span class="tenant-group-name">${highlightMatch(
            tenant.nama,
            q
          )}</span><span class="tenant-group-area area-${escapeHtml(tenant.area)}">${
            tenant.area === "ikhwan" ? "Ikhwan" : "Akhwat"
          }</span></h2>
          <div class="product-grid">
            ${activeProducts
              .map((prod) => {
                const qty = state.cart[prod.id] || 0;
                const isHabis = prod.ketersediaan === "habis";
                return `
                  <button type="button" class="product-btn ${qty > 0 ? "in-cart" : ""} ${
                  isHabis ? "is-habis" : ""
                }" data-add-prod="${escapeHtml(prod.id)}" title="${escapeHtml(
                  prod.nama
                )}" ${isHabis ? 'disabled aria-disabled="true"' : ""}>
                    <span class="product-qty-badge">${qty > 0 ? qty : ""}</span>
                    <span class="product-name">${highlightMatch(prod.nama, q)}</span>
                    <span class="product-foot">
                      <span class="product-price">${formatRupiah(prod.harga)}</span>
                      ${
                        isHabis
                          ? '<span class="product-habis-tag">HABIS</span>'
                          : `<span class="product-add-cue" aria-hidden="true">
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true">
                                <path d="M12 5v14"></path>
                                <path d="M5 12h14"></path>
                              </svg>
                              <span class="product-add-text">Tambah</span>
                            </span>`
                      }
                    </span>
                  </button>
                `;
              })
              .join("")}
          </div>
        </div>
      `;
    });

    if (matchCount === 0) {
      if (state.searchQuery) {
        container.innerHTML = `
          <div class="product-empty">
            <span class="product-empty-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
                <circle cx="11" cy="11" r="7"></circle>
                <path d="m20 20-3.6-3.6"></path>
              </svg>
            </span>
            <p class="product-empty-title">Produk tidak ditemukan</p>
            <p class="product-empty-sub">Tidak ada produk atau tenant yang cocok dengan “${escapeHtml(
              state.searchQuery
            )}”.</p>
            <button type="button" class="btn btn-outline btn-sm" data-clear-search>Hapus pencarian</button>
          </div>
        `;
      } else {
        container.innerHTML = `
          <div class="product-empty">
            <span class="product-empty-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 9h16l-1.2-4.2A2 2 0 0 0 16.9 3H7.1a2 2 0 0 0-1.9 1.8L4 9Z"></path>
                <path d="M5 9v11h14V9"></path>
                <path d="M9 20v-6h6v6"></path>
              </svg>
            </span>
            <p class="product-empty-title">Belum ada produk</p>
            <p class="product-empty-sub">Tambahkan produk lewat tab Kelola.</p>
            <button type="button" class="btn btn-outline btn-sm" data-go-manage>Buka Kelola</button>
          </div>
        `;
      }
      return;
    }

    container.innerHTML = html;

    container.querySelectorAll("[data-add-prod]").forEach((btn) => {
      const badgeEl = btn.querySelector(".product-qty-badge");
      state.productBtnRefs.set(btn.dataset.addProd, { btn, badgeEl });
    });
  }

  // ==========================================================================
  // MANIPULASI DOM LANGSUNG SAAT TAP PRODUK & STEPPER NOTA
  // ==========================================================================

  function tapProduct(productId) {
    adjustCartQty(productId, 1, true);
  }

  function adjustCartQty(productId, delta, fromProductTap = false) {
    const prod = state.productMap.get(productId);
    if (!prod || prod.id.startsWith("tmp_")) return;
    if (delta > 0 && prod.ketersediaan === "habis") {
      showToast(`Produk "${prod.nama}" sedang habis.`, "warning");
      return;
    }

    const prevQty = state.cart[productId] || 0;
    const nextQty = prevQty + delta;

    if (nextQty <= 0) {
      delete state.cart[productId];
    } else {
      state.cart[productId] = nextQty;
    }

    updateProductButtonDOM(productId, nextQty, fromProductTap || delta > 0);
    updateCartRowDOM(prod, nextQty);
    updateTotalsAndPaymentUI();
  }

  function updateProductButtonDOM(productId, qty, shouldPop) {
    const ref = state.productBtnRefs.get(productId);
    if (!ref) return;
    if (qty > 0) {
      ref.btn.classList.add("in-cart");
      ref.badgeEl.textContent = String(qty);
      if (shouldPop) {
        ref.badgeEl.classList.remove("pop");
        void ref.badgeEl.offsetWidth;
        ref.badgeEl.classList.add("pop");
      }
    } else {
      ref.btn.classList.remove("in-cart");
      ref.badgeEl.textContent = "";
      ref.badgeEl.classList.remove("pop");
    }
  }

  function updateCartRowDOM(prod, nextQty) {
    const listEl = document.getElementById("cart-items-list");
    if (!listEl) return;

    if (nextQty <= 0) {
      const rowRef = state.cartRowRefs.get(prod.id);
      if (rowRef) {
        state.cartRowRefs.delete(prod.id);
        const tenantBlock = rowRef.rowEl.closest(".nota-tenant-block");
        rowRef.rowEl.remove();
        if (tenantBlock) {
          if (tenantBlock.querySelectorAll(".cart-item-line").length === 0) {
            tenantBlock.remove();
          } else {
            updateTenantBlockSubtotalDOM(tenantBlock);
          }
        }
      }
      if (Object.keys(state.cart).length === 0) {
        listEl.innerHTML = '<p class="empty-state">Ketuk produk untuk mengisi nota.</p>';
      }
      return;
    }

    const emptyP = listEl.querySelector(".empty-state");
    if (emptyP) emptyP.remove();

    let tenantBlock = listEl.querySelector(
      `.nota-tenant-block[data-nota-tenant="${CSS.escape(prod.id_tenant)}"]`
    );
    if (!tenantBlock) {
      const tenant = state.tenantMap.get(prod.id_tenant);
      const tName = tenant ? tenant.nama : prod.id_tenant;
      tenantBlock = document.createElement("div");
      tenantBlock.className = "nota-tenant-block";
      tenantBlock.dataset.notaTenant = prod.id_tenant;
      tenantBlock.innerHTML = `
        <div class="nota-tenant-head">
          <span>${escapeHtml(tName)}</span>
          <span class="tenant-subtotal-val">Rp 0</span>
        </div>
      `;
      listEl.appendChild(tenantBlock);
    }

    const isHabis = prod.ketersediaan === "habis";
    let rowRef = state.cartRowRefs.get(prod.id);
    if (!rowRef) {
      const rowEl = document.createElement("div");
      rowEl.className = "cart-item-line";
      rowEl.innerHTML = `
        <div class="cart-stepper">
          <button type="button" class="qty-btn" data-cart-dec="${escapeHtml(prod.id)}" aria-label="Kurangi ${escapeHtml(prod.nama)}">-</button>
          <span class="qty-num"></span>
          <button type="button" class="qty-btn" data-cart-inc="${escapeHtml(prod.id)}" aria-label="Tambah ${escapeHtml(prod.nama)}">+</button>
        </div>
        <span class="cart-line-name" title="${escapeHtml(prod.nama)}">${escapeHtml(prod.nama)} <span class="cart-habis-note hidden">(Habis)</span></span>
        <span class="cart-line-subtotal"></span>
      `;
      tenantBlock.appendChild(rowEl);
      rowRef = {
        rowEl,
        qtyEl: rowEl.querySelector(".qty-num"),
        incBtn: rowEl.querySelector("[data-cart-inc]"),
        habisEl: rowEl.querySelector(".cart-habis-note"),
        subtotalEl: rowEl.querySelector(".cart-line-subtotal"),
        tenantId: prod.id_tenant
      };
      state.cartRowRefs.set(prod.id, rowRef);
    }

    rowRef.rowEl.classList.toggle("is-habis", isHabis);
    if (rowRef.incBtn) rowRef.incBtn.disabled = isHabis;
    if (rowRef.habisEl) rowRef.habisEl.classList.toggle("hidden", !isHabis);
    rowRef.qtyEl.textContent = String(nextQty);
    rowRef.subtotalEl.textContent = formatRupiah((Number(prod.harga) || 0) * nextQty);
    updateTenantBlockSubtotalDOM(tenantBlock);
  }

  function updateTenantBlockSubtotalDOM(tenantBlock) {
    const tid = tenantBlock.dataset.notaTenant;
    let sum = 0;
    Object.keys(state.cart).forEach((pid) => {
      const qty = state.cart[pid];
      const p = state.productMap.get(pid);
      if (p && p.id_tenant === tid && qty > 0) {
        sum += (Number(p.harga) || 0) * qty;
      }
    });
    const subEl = tenantBlock.querySelector(".tenant-subtotal-val");
    if (subEl) subEl.textContent = formatRupiah(sum);
  }

  function renderCartFull() {
    const listEl = document.getElementById("cart-items-list");
    state.cartRowRefs.clear();
    if (!listEl) return;

    const items = getCartItemsDetailed();
    if (items.length === 0) {
      listEl.innerHTML = '<p class="empty-state">Ketuk produk untuk mengisi nota.</p>';
      updateTotalsAndPaymentUI();
      return;
    }

    listEl.innerHTML = "";
    items.forEach((it) => {
      const prod = state.productMap.get(it.id_produk);
      if (prod) updateCartRowDOM(prod, it.qty);
    });
    updateTotalsAndPaymentUI();
  }

  function clearCartAndPayment() {
    Object.keys(state.cart).forEach((pid) => {
      delete state.cart[pid];
      updateProductButtonDOM(pid, 0, false);
    });
    state.cartRowRefs.clear();
    const listEl = document.getElementById("cart-items-list");
    if (listEl) {
      listEl.innerHTML = '<p class="empty-state">Ketuk produk untuk mengisi nota.</p>';
    }
    resetPaymentInputUI();
    clearQrisPhotoUI();
    applyPaymentMethodUI("tunai");
    updateTotalsAndPaymentUI();
  }

  function getCartItemsDetailed() {
    const items = [];
    Object.keys(state.cart).forEach((pid) => {
      const qty = state.cart[pid];
      const prod = state.productMap.get(pid);
      if (prod && qty > 0 && !prod.id.startsWith("tmp_")) {
        items.push({
          id_produk: prod.id,
          id_tenant: prod.id_tenant,
          nama_produk: prod.nama,
          harga: Number(prod.harga) || 0,
          qty: qty,
          subtotal: (Number(prod.harga) || 0) * qty
        });
      }
    });
    return items;
  }

  function updateTotalsAndPaymentUI() {
    let total = 0;
    let totalQty = 0;
    Object.keys(state.cart).forEach((pid) => {
      const qty = state.cart[pid];
      const prod = state.productMap.get(pid);
      if (prod && qty > 0) {
        total += (Number(prod.harga) || 0) * qty;
        totalQty += qty;
      }
    });

    state.cartTotal = total;

    const totalEl = document.getElementById("cart-total-display");
    if (totalEl) totalEl.textContent = formatRupiah(total);

    const mobileCount = document.getElementById("mobile-cart-count");
    const mobileTotal = document.getElementById("mobile-cart-total");
    if (mobileCount) mobileCount.textContent = `${totalQty} item`;
    if (mobileTotal) mobileTotal.textContent = formatRupiah(total);

    const cartCountEl = document.getElementById("cart-item-count");
    if (cartCountEl) {
      cartCountEl.textContent = `${totalQty} item`;
      cartCountEl.classList.toggle("hidden", totalQty === 0);
    }

    const mobileJump = document.getElementById("mobile-jump-cart-btn");
    if (mobileJump) mobileJump.disabled = totalQty === 0;

    if (total !== state.lastQuickTotal) {
      state.lastQuickTotal = total;
      renderQuickCashButtons(total);
    }

    updatePaymentFeedback();
  }

  // ==========================================================================
  // INPUT UANG DITERIMA & TOMBOL CEPAT DINAMIS
  // ==========================================================================

  function handlePaymentTextInput(e) {
    const { amount } = formatCurrencyTextInput(
      e.target,
      document.getElementById("payment-clear-btn")
    );
    state.paymentAmount = amount;
    updatePaymentFeedback();
  }

  function setPaymentAmount(amount) {
    const clean = Math.max(0, Math.min(999999999, Math.floor(Number(amount) || 0)));
    state.paymentAmount = clean;
    const payInput = document.getElementById("payment-input");
    const clearBtn = document.getElementById("payment-clear-btn");
    if (payInput) payInput.value = clean > 0 ? formatRibuan(clean) : "";
    if (clearBtn) clearBtn.classList.toggle("hidden", clean <= 0);
    updatePaymentFeedback();
  }

  function resetPaymentInputUI() {
    state.paymentAmount = 0;
    const payInput = document.getElementById("payment-input");
    const clearBtn = document.getElementById("payment-clear-btn");
    if (payInput) payInput.value = "";
    if (clearBtn) clearBtn.classList.add("hidden");
  }

  function computeQuickCashOptions(total) {
    if (total <= 0) return [];
    const unique = new Set();
    QUICK_STEPS.forEach((step) => {
      const nextMultiple = (Math.floor(total / step) + 1) * step;
      if (nextMultiple > total) {
        unique.add(nextMultiple);
      }
    });
    return Array.from(unique)
      .sort((a, b) => a - b)
      .slice(0, 4);
  }

  function buildQuickCashButtonsHtml(total) {
    if (total <= 0) {
      return `
        <button type="button" class="btn-quick" disabled>Uang pas</button>
        <button type="button" class="btn-quick" disabled>10.000</button>
        <button type="button" class="btn-quick" disabled>20.000</button>
        <button type="button" class="btn-quick" disabled>50.000</button>
      `;
    }
    const suggestions = computeQuickCashOptions(total);
    let html = `<button type="button" class="btn-quick" data-cash-val="${total}">Uang pas</button>`;
    suggestions.forEach((val) => {
      html += `<button type="button" class="btn-quick" data-cash-val="${val}">${formatRibuan(val)}</button>`;
    });
    return html;
  }

  function renderQuickCashButtons(total) {
    const grid = document.getElementById("quick-cash-grid");
    if (!grid) return;
    grid.innerHTML = buildQuickCashButtonsHtml(total);
  }

  // ==========================================================================
  // METODE PEMBAYARAN (TUNAI / QRIS) & FOTO BUKTI
  // ==========================================================================

  function getConfiguredQrisImagePath() {
    if (typeof QRIS_IMAGE === "undefined" || !QRIS_IMAGE) return "";
    if (typeof QRIS_IMAGE === "string") return QRIS_IMAGE.trim();
    return "";
  }

  function isQrisPhotoRequired() {
    return typeof BUKTI_QRIS_WAJIB !== "undefined" ? Boolean(BUKTI_QRIS_WAJIB) : true;
  }

  function requestSwitchPaymentMethod(nextMethod) {
    if (nextMethod !== "tunai" && nextMethod !== "qris") return;
    if (nextMethod === state.paymentMethod) return;

    if (state.paymentMethod === "qris" && state.qrisPhotoBase64) {
      openModal({
        title: "Ganti ke Tunai?",
        bodyHtml: "<p>Foto bukti QRIS yang sudah diambil akan dihapus.</p>",
        footerButtons: [
          { label: "Batal", className: "btn btn-outline", onClick: () => closeModal() },
          {
            label: "Hapus foto & ganti",
            className: "btn btn-danger",
            isPrimary: true,
            onClick: () => {
              closeModal();
              applyPaymentMethodSwitch(nextMethod);
            }
          }
        ]
      });
      return;
    }

    applyPaymentMethodSwitch(nextMethod);
  }

  function applyPaymentMethodSwitch(nextMethod) {
    resetPaymentInputUI();
    clearQrisPhotoUI();
    applyPaymentMethodUI(nextMethod);
    updatePaymentFeedback();
  }

  function applyPaymentMethodUI(method) {
    state.paymentMethod = method === "qris" ? "qris" : "tunai";
    const isQris = state.paymentMethod === "qris";

    document.querySelectorAll("[data-pay-method]").forEach((btn) => {
      const active = btn.dataset.payMethod === state.paymentMethod;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });

    const cashPanel = document.getElementById("cash-payment-panel");
    const qrisPanel = document.getElementById("qris-payment-panel");
    if (cashPanel) cashPanel.classList.toggle("hidden", isQris);
    if (qrisPanel) qrisPanel.classList.toggle("hidden", !isQris);

    const showQrWrap = document.getElementById("qris-show-wrap");
    if (showQrWrap) {
      showQrWrap.classList.toggle("hidden", !getConfiguredQrisImagePath());
    }
  }

  function openQrisImageModal() {
    const imgPath = getConfiguredQrisImagePath();
    if (!imgPath) return;
    const roleLabel = kasirLabel(state.role);
    const isExampleQr = imgPath.toLowerCase().indexOf("contoh") !== -1;
    const modalTotal = state.cartTotal;

    openModal({
      title: `QRIS ${roleLabel}`,
      cardClass: "modal-card-qris",
      bodyHtml: `
        <div class="qris-modal-img-wrap">
          <p class="qris-modal-total">Total ${formatRupiah(modalTotal)}</p>
          <img id="modal-qris-img" src="${escapeHtml(imgPath)}" class="qris-modal-img" alt="Kode QRIS ${escapeHtml(roleLabel)}" />
          <p id="modal-qris-caption" class="text-muted" style="margin:0;font-size:13px;">Arahkan kamera pelanggan untuk memindai kode QRIS.</p>
          ${
            isExampleQr
              ? '<p class="qris-modal-demo-note">Ini QR contoh. Ganti dengan QRIS asli di js/config.js.</p>'
              : ""
          }
        </div>
      `,
      footerButtons: [
        { label: "Tutup", className: "btn btn-primary", isPrimary: true, onClick: () => closeModal() }
      ]
    });

    const imgEl = document.getElementById("modal-qris-img");
    const capEl = document.getElementById("modal-qris-caption");
    if (imgEl && capEl) {
      imgEl.addEventListener("error", () => {
        capEl.textContent = `Gambar QRIS (${imgPath}) tidak dapat dimuat.`;
        capEl.classList.add("text-danger");
      });
    }
  }

  function clearQrisPhotoUI() {
    state.qrisPhotoDataUrl = "";
    state.qrisPhotoBase64 = "";
    state.qrisPhotoBytes = 0;

    const previewBox = document.getElementById("qris-photo-preview-box");
    const previewImg = document.getElementById("qris-photo-preview-img");
    const infoEl = document.getElementById("qris-photo-info");
    const sourceRow = document.getElementById("qris-photo-source-row");
    const changePhotoBtn = document.getElementById("qris-change-photo-btn");

    if (previewBox) previewBox.classList.add("hidden");
    if (previewImg) previewImg.removeAttribute("src");
    if (infoEl) infoEl.textContent = "";
    if (sourceRow) sourceRow.classList.remove("hidden");
    if (changePhotoBtn) changePhotoBtn.setAttribute("aria-expanded", "false");
  }

  function handleQrisPhotoSelected(file) {
    if (!file) return;
    if (file.type && !file.type.startsWith("image/")) {
      showToast("File harus berupa gambar foto.", "error");
      return;
    }

    const objUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const MAX_SIDE = 1280;
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        if (!width || !height) {
          throw new Error("Dimensi gambar tidak valid.");
        }

        if (width > MAX_SIDE || height > MAX_SIDE) {
          if (width >= height) {
            height = Math.max(1, Math.round((height * MAX_SIDE) / width));
            width = MAX_SIDE;
          } else {
            width = Math.max(1, Math.round((width * MAX_SIDE) / height));
            height = MAX_SIDE;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const qualities = [0.7, 0.55, 0.4];
        let chosenDataUrl = "";
        let chosenBase64 = "";
        let chosenBytes = 0;

        for (let i = 0; i < qualities.length; i++) {
          const dataUrl = canvas.toDataURL("image/jpeg", qualities[i]);
          const commaIdx = dataUrl.indexOf("base64,");
          const b64 = commaIdx !== -1 ? dataUrl.slice(commaIdx + 7) : "";
          const pad = b64.endsWith("==") ? 2 : b64.endsWith("=") ? 1 : 0;
          const byteLen = Math.floor((b64.length * 3) / 4) - pad;
          chosenDataUrl = dataUrl;
          chosenBase64 = b64;
          chosenBytes = byteLen;
          if (byteLen <= 980 * 1024) {
            break;
          }
        }

        if (!chosenBase64 || chosenBytes > 1048576) {
          showToast("Ukuran foto masih terlalu besar setelah kompresi. Coba ambil ulang.", "error");
          return;
        }

        state.qrisPhotoDataUrl = chosenDataUrl;
        state.qrisPhotoBase64 = chosenBase64;
        state.qrisPhotoBytes = chosenBytes;

        const previewBox = document.getElementById("qris-photo-preview-box");
        const previewImg = document.getElementById("qris-photo-preview-img");
        const infoEl = document.getElementById("qris-photo-info");
        const sourceRow = document.getElementById("qris-photo-source-row");
        const changePhotoBtn = document.getElementById("qris-change-photo-btn");

        if (previewImg) previewImg.src = chosenDataUrl;
        if (infoEl) infoEl.textContent = `Foto siap dikirim (${Math.max(1, Math.round(chosenBytes / 1024))} KB)`;
        if (previewBox) previewBox.classList.remove("hidden");
        if (sourceRow) sourceRow.classList.add("hidden");
        if (changePhotoBtn) changePhotoBtn.setAttribute("aria-expanded", "false");

        updatePaymentFeedback();
      } catch (err) {
        showToast("Format foto tidak didukung. Pilih foto JPG atau PNG, atau ambil foto langsung.", "error");
      } finally {
        URL.revokeObjectURL(objUrl);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      showToast("Format foto tidak didukung. Pilih foto JPG atau PNG, atau ambil foto langsung.", "error");
    };

    img.src = objUrl;
  }

  function updatePaymentFeedback() {
    const changeBox = document.getElementById("change-display");
    const changeLabel = document.getElementById("change-label");
    const changeAmount = document.getElementById("change-amount");
    const largeWarn = document.getElementById("large-change-warning");
    const payBtn = document.getElementById("pay-submit-btn");
    const payReason = document.getElementById("pay-reason");

    if (!payBtn || !payReason) return;

    const total = state.cartTotal;
    const hasItems = Object.keys(state.cart).length > 0 && total >= 0;
    const habisNamesInCart = [];
    Object.keys(state.cart).forEach((pid) => {
      const qty = state.cart[pid];
      const p = state.productMap.get(pid);
      if (qty > 0 && p && p.ketersediaan === "habis") {
        habisNamesInCart.push(p.nama);
      }
    });

    if (!hasItems) {
      if (changeBox && changeLabel && changeAmount) {
        changeBox.className = "change-box";
        changeLabel.textContent = "Kembalian";
        changeAmount.textContent = "Rp 0";
      }
      if (largeWarn) largeWarn.classList.add("hidden");
      payBtn.disabled = true;
      payBtn.textContent = "Bayar";
      payReason.textContent = "Nota masih kosong";
      return;
    }

    payBtn.textContent = `Bayar ${formatRupiah(total)}`;

    if (state.paymentMethod === "qris") {
      if (largeWarn) largeWarn.classList.add("hidden");
      if (habisNamesInCart.length > 0) {
        payBtn.disabled = true;
        payReason.textContent = `Produk habis di nota (${habisNamesInCart[0]}). Kurangi dulu.`;
        return;
      }
      if (isQrisPhotoRequired() && !state.qrisPhotoBase64) {
        payBtn.disabled = true;
        payReason.textContent = "Tambahkan foto bukti dulu";
        return;
      }
      payBtn.disabled = false;
      payReason.textContent = "";
      return;
    }

    if (!changeBox || !changeLabel || !changeAmount) return;

    const bayar = state.paymentAmount;
    const payInput = document.getElementById("payment-input");
    const hasTyped = payInput ? payInput.value.trim() !== "" : bayar > 0;

    if (!hasTyped) {
      changeBox.className = "change-box kurang";
      changeLabel.textContent = "Kurang";
      changeAmount.textContent = formatRupiah(total);
      if (largeWarn) largeWarn.classList.add("hidden");
      payBtn.disabled = true;
      payReason.textContent =
        habisNamesInCart.length > 0
          ? `Produk habis di nota (${habisNamesInCart[0]}). Kurangi dulu.`
          : "Masukkan nominal uang diterima";
      return;
    }

    const diff = bayar - total;
    if (diff < 0) {
      const kurang = Math.abs(diff);
      changeBox.className = "change-box kurang";
      changeLabel.textContent = "Kurang";
      changeAmount.textContent = formatRupiah(kurang);
      if (largeWarn) largeWarn.classList.add("hidden");
      payBtn.disabled = true;
      payReason.textContent = `Uang diterima masih kurang ${formatRupiah(kurang)}`;
    } else {
      changeBox.className = "change-box";
      changeLabel.textContent = "Kembalian";
      changeAmount.textContent = formatRupiah(diff);
      if (largeWarn) {
        largeWarn.classList.toggle("hidden", diff < 100000);
      }
      if (habisNamesInCart.length > 0) {
        payBtn.disabled = true;
        payReason.textContent = `Produk habis di nota (${habisNamesInCart[0]}). Kurangi dulu.`;
      } else {
        payBtn.disabled = false;
        payReason.textContent = "";
      }
    }
  }

  // ==========================================================================
  // BAYAR (OPTIMISTIC UI + ANTREAN SEKUENSIAL TRANSAKSI & FOTO BUKTI)
  // ==========================================================================

  function handlePayClick() {
    const payBtn = document.getElementById("pay-submit-btn");
    if (!payBtn || payBtn.disabled) return;

    const items = getCartItemsDetailed();
    if (items.length === 0) return;

    const isQris = state.paymentMethod === "qris";
    const total = state.cartTotal;

    if (isQris && isQrisPhotoRequired() && !state.qrisPhotoBase64) return;

    const bayar = isQris ? total : state.paymentAmount;
    if (!isQris && (!isFinite(bayar) || bayar < total)) return;

    const kembalian = isQris ? 0 : bayar - total;
    const capturedPhotoBase64 = isQris ? state.qrisPhotoBase64 : "";

    payBtn.disabled = true;

    state.orderCounter += 1;
    const noPesanan = getNextOrderCode(state.orderCounter);
    const nowTime = new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });

    const localTx = {
      no_pesanan: noPesanan,
      waktu: nowTime,
      kasir: state.role,
      metode: state.paymentMethod,
      total: total,
      bayar: bayar,
      kembalian: kembalian,
      status: "aktif",
      bukti: "",
      items: items,
      sendStatus: "mengirim",
      photoBase64: capturedPhotoBase64,
      photoStatus: capturedPhotoBase64 ? "menunggu" : "none",
      errorMsg: ""
    };

    state.recentTransactions.unshift(localTx);
    if (state.recentTransactions.length > 10) {
      state.recentTransactions = state.recentTransactions.slice(0, 10);
    }

    clearCartAndPayment();
    renderHeaderAndStats();
    renderRecentOrders();

    showToast(`Pesanan ${noPesanan} dibayar`, "success");

    state.queue.push({
      type: "tx",
      no_pesanan: noPesanan,
      metode: localTx.metode,
      bayar: bayar,
      items: items.map((it) => ({
        id_produk: it.id_produk,
        qty: it.qty
      }))
    });
    processQueue();
  }

  async function processQueue() {
    if (state.isSendingQueue || state.queue.length === 0) {
      updateQueueBadge();
      return;
    }

    state.isSendingQueue = true;
    updateQueueBadge();

    while (state.queue.length > 0) {
      const job = state.queue.shift();
      const txRef = state.recentTransactions.find((t) => t.no_pesanan === job.no_pesanan);

      if (job.type === "update") {
        try {
          const res = await api("updateTransaction", job.payload);
          if (res && res.transaksi) {
            syncTransactionRecord(res.transaksi);
          }
          clearTxPendingAction(job.no_pesanan);
          if (res && res.summary) {
            state.summary = res.summary;
            renderHeaderAndStats();
          }
        } catch (err) {
          if (typeof job.onRollback === "function") job.onRollback();
          showToast(
            err.message || "Gagal menyimpan. Periksa koneksi lalu coba lagi.",
            "error",
            {
              duration: 5000,
              actionLabel: "Coba lagi",
              onAction: () => {
                if (typeof job.onReapply === "function") job.onReapply();
                state.queue.push(job);
                processQueue();
              }
            }
          );
        }
        renderRecentOrders();
        if (state.activeTab === "riwayat") renderHistoryTab();
        updateQueueBadge();
        continue;
      }

      if (job.type === "cancel") {
        try {
          const res = await api("cancelTransaction", { no_pesanan: job.no_pesanan });
          const applyServerCancel = (list) => {
            const target = list.find((t) => t.no_pesanan === job.no_pesanan);
            if (target) {
              target.status = "batal";
              target.diubah = (res && res.diubah) || target.diubah;
              target.pendingAction = "";
            }
          };
          applyServerCancel(state.recentTransactions);
          applyServerCancel(state.historyTransactions);
          if (res && res.summary) {
            state.summary = res.summary;
            renderHeaderAndStats();
          }
        } catch (err) {
          if (typeof job.onRollback === "function") job.onRollback();
          showToast(
            err.message || "Gagal menyimpan. Periksa koneksi lalu coba lagi.",
            "error",
            {
              duration: 5000,
              actionLabel: "Coba lagi",
              onAction: () => {
                if (typeof job.onReapply === "function") job.onReapply();
                state.queue.push(job);
                processQueue();
              }
            }
          );
        }
        renderRecentOrders();
        if (state.activeTab === "riwayat") renderHistoryTab();
        updateQueueBadge();
        continue;
      }

      if (job.type === "bukti") {
        if (txRef) {
          txRef.photoStatus = "mengunggah";
          renderRecentOrders();
        }
        try {
          const res = await api("uploadBukti", {
            no_pesanan: job.no_pesanan,
            image_base64: job.image_base64
          });
          if (txRef) {
            txRef.photoStatus = "terkirim";
            txRef.bukti = (res && res.bukti) || true;
            txRef.photoBase64 = "";
          }
          const hRef = state.historyTransactions.find((t) => t.no_pesanan === job.no_pesanan);
          if (hRef) hRef.bukti = true;
        } catch (err) {
          if (txRef) {
            txRef.photoStatus = "gagal";
          }
          showToast(
            err.message || `Foto bukti ${job.no_pesanan} gagal diunggah. Periksa koneksi lalu kirim ulang.`,
            "error"
          );
        }
        renderRecentOrders();
        if (state.activeTab === "riwayat") renderHistoryTab();
        updateQueueBadge();
        continue;
      }

      // Job pengiriman transaksi (selalu dikirim lebih dulu)
      if (txRef) {
        txRef.sendStatus = "mengirim";
        txRef.errorMsg = "";
        renderRecentOrders();
        if (state.activeTab === "riwayat") renderHistoryTab();
      }

      try {
        const res = await api("saveTransaction", {
          no_pesanan: job.no_pesanan,
          metode: job.metode,
          bayar: job.bayar,
          items: job.items
        });
        if (txRef) {
          txRef.sendStatus = "terkirim";
          txRef.errorMsg = "";
          if (res && res.transaksi) {
            txRef.waktu = res.transaksi.waktu || txRef.waktu;
            txRef.metode = res.transaksi.metode || txRef.metode;
            txRef.total = res.transaksi.total;
            txRef.bayar = res.transaksi.bayar;
            txRef.kembalian = res.transaksi.kembalian;
            txRef.diubah = res.transaksi.diubah || "";
            txRef.items = res.transaksi.items || txRef.items;
            if (state.historyLoaded) {
              syncTransactionRecord(res.transaksi);
            }
          }
          if (txRef.photoBase64 && txRef.photoStatus === "menunggu") {
            state.queue.push({
              type: "bukti",
              no_pesanan: txRef.no_pesanan,
              image_base64: txRef.photoBase64
            });
          }
        }
        if (res && res.summary) {
          state.summary = res.summary;
          renderHeaderAndStats();
        }
      } catch (err) {
        if (txRef) {
          txRef.sendStatus = "gagal";
          txRef.errorMsg = err.message || "Gagal mengirim. Periksa koneksi lalu coba lagi.";
        }
        const errMsg = err.message || "";
        if (errMsg.indexOf("Produk sudah dihapus") !== -1 || errMsg.indexOf("sedang habis") !== -1) {
          showToast(errMsg, "error");
          refreshMasterFromServer({ pruneDeleted: errMsg.indexOf("Produk sudah dihapus") !== -1 });
        } else {
          showToast(
            `Pesanan ${job.no_pesanan} gagal dikirim. Periksa koneksi lalu kirim ulang.`,
            "error"
          );
        }
      }

      renderRecentOrders();
      if (state.activeTab === "riwayat") renderHistoryTab();
      updateQueueBadge();
    }

    state.isSendingQueue = false;
    updateQueueBadge();
  }

  function applyServerMasterVersion(serverVersion) {
    const v = Number(serverVersion);
    if (!isFinite(v) || v <= 0) return;
    if (state.masterVersion <= 0 || v === state.masterVersion + 1) {
      state.masterVersion = v;
    }
  }

  function applyIncomingMasterSnapshot(data, { pruneDeleted = false } = {}) {
    if (!data || !Array.isArray(data.tenants) || !Array.isArray(data.products)) return;

    const nextTenantMap = new Map(data.tenants.map((t) => [t.id, t]));
    const prevProdMap = state.productMap;
    const nextProdMap = new Map(data.products.map((p) => [p.id, p]));
    const newlyHabisNames = [];

    Object.keys(state.cart).forEach((pid) => {
      const qty = state.cart[pid];
      if (!qty || qty <= 0) return;
      const prevProd = prevProdMap.get(pid);
      const nextProd = nextProdMap.get(pid);
      if (nextProd && nextTenantMap.has(nextProd.id_tenant)) {
        if (nextProd.ketersediaan === "habis" && (!prevProd || prevProd.ketersediaan !== "habis")) {
          newlyHabisNames.push(nextProd.nama);
        }
      } else {
        delete state.cart[pid];
      }
    });

    if (data.config) state.config = data.config;
    state.tenants = data.tenants;
    state.products = data.products;
    if (data.version || data.masterVersion) {
      state.masterVersion = Number(data.version || data.masterVersion) || state.masterVersion;
    }

    refreshMasterViews();

    if (newlyHabisNames.length > 0) {
      showToast(
        `Menu diperbarui: "${newlyHabisNames.join('", "')}" di nota baru saja habis.`,
        "warning",
        5000
      );
    }
  }

  async function pollMasterUpdates() {
    if (!state.role || MasterSync.hasPending()) return;
    try {
      const res = await fetchMasterData(state.masterVersion);
      if (!state.role || MasterSync.hasPending()) return;
      if (!res) return;
      if (res.version && !res.changed) {
        state.masterVersion = Number(res.version) || state.masterVersion;
        return;
      }
      if (res.changed) {
        applyIncomingMasterSnapshot(res, { pruneDeleted: false });
      }
    } catch (err) {
      if (err && err.isAuthError && state.masterPoller) {
        state.masterPoller.stop();
      }
    }
  }

  async function refreshMasterFromServer({ pruneDeleted = true } = {}) {
    try {
      const data = await fetchMasterData("");
      if (data && data.changed !== false) {
        applyIncomingMasterSnapshot(data, { pruneDeleted });
        if (state.masterPoller) state.masterPoller.noteSync();
      }
    } catch (ignore) {}
  }

  function retryTransaction(noPesanan) {
    const tx = state.recentTransactions.find((t) => t.no_pesanan === noPesanan);
    if (!tx || tx.sendStatus === "mengirim") return;
    if (state.queue.some((q) => q.type === "tx" && q.no_pesanan === noPesanan)) return;

    const preservedPhotoBase64 = tx.photoBase64 || "";
    const preservedPhotoStatus = preservedPhotoBase64
      ? tx.photoStatus && tx.photoStatus !== "none"
        ? tx.photoStatus
        : "menunggu"
      : tx.photoStatus || "none";

    tx.sendStatus = "mengirim";
    tx.errorMsg = "";
    tx.photoBase64 = preservedPhotoBase64;
    tx.photoStatus = preservedPhotoStatus;
    renderRecentOrders();

    state.queue.push({
      type: "tx",
      no_pesanan: tx.no_pesanan,
      metode: tx.metode || "tunai",
      bayar: tx.bayar,
      items: tx.items.map((it) => ({
        id_produk: it.id_produk,
        qty: it.qty
      }))
    });
    processQueue();
  }

  function retryPhotoUpload(noPesanan) {
    const tx = state.recentTransactions.find((t) => t.no_pesanan === noPesanan);
    if (!tx || !tx.photoBase64 || tx.photoStatus === "mengunggah") return;
    if (state.queue.some((q) => q.type === "bukti" && q.no_pesanan === noPesanan)) return;

    tx.photoStatus = "menunggu";
    renderRecentOrders();

    if (tx.sendStatus === "terkirim") {
      state.queue.push({
        type: "bukti",
        no_pesanan: tx.no_pesanan,
        image_base64: tx.photoBase64
      });
      processQueue();
    } else if (tx.sendStatus === "gagal") {
      retryTransaction(tx.no_pesanan);
    }
  }

  function updateQueueBadge() {
    const badge = document.getElementById("queue-pending-badge");
    if (!badge) return;
    const hasSending =
      state.queue.length > 0 ||
      state.isSendingQueue ||
      state.recentTransactions.some(
        (t) =>
          t.sendStatus === "mengirim" ||
          t.photoStatus === "mengunggah" ||
          t.photoStatus === "menunggu" ||
          Boolean(t.pendingAction)
      );
    badge.classList.toggle("hidden", !hasSending);
  }

  function renderRecentOrders() {
    const listEl = document.getElementById("recent-orders-list");
    if (!listEl) return;

    if (state.recentTransactions.length === 0) {
      listEl.innerHTML = '<p class="empty-state-inline">Belum ada pesanan pada sesi ini.</p>';
      return;
    }

    listEl.innerHTML = state.recentTransactions
      .map((tx) => {
        let statusHtml = "";
        if (tx.sendStatus === "mengirim") {
          statusHtml =
            '<span class="tx-send-state"><span class="mini-spin" aria-hidden="true"></span><span>Mengirim</span></span>';
        } else if (tx.sendStatus === "gagal") {
          statusHtml = `<button type="button" class="recent-order-link text-danger" data-retry-tx="${escapeHtml(
            tx.no_pesanan
          )}">Kirim ulang</button>`;
        } else {
          statusHtml = `<span class="tx-send-state ok" title="Terkirim">${SVG_CHECK_SM}</span>`;
        }

        const metodeLabel = tx.metode === "qris" ? "QRIS" : "Tunai";
        const metodeClass = tx.metode === "qris" ? "recent-method-tag is-qris" : "recent-method-tag";

        let photoRowHtml = "";
        if (tx.metode === "qris") {
          if (tx.sendStatus === "gagal" && tx.photoStatus === "menunggu") {
            photoRowHtml =
              '<div class="recent-photo-row"><span>Foto menunggu transaksi terkirim</span></div>';
          } else if (tx.photoStatus === "menunggu" || tx.photoStatus === "mengunggah") {
            photoRowHtml =
              '<div class="recent-photo-row"><span class="mini-spin" aria-hidden="true"></span><span>Mengunggah foto...</span></div>';
          } else if (tx.photoStatus === "terkirim" || tx.bukti) {
            photoRowHtml =
              `<div class="recent-photo-row"><span class="tx-send-state ok">${SVG_CHECK_SM}<span>Foto terkirim</span></span></div>`;
          } else if (tx.photoStatus === "gagal") {
            photoRowHtml = `
              <div class="recent-photo-row">
                <span class="text-danger">Foto belum terkirim</span>
                <button type="button" class="recent-order-link text-danger" data-retry-photo="${escapeHtml(
                  tx.no_pesanan
                )}">Kirim ulang</button>
              </div>
            `;
          }
        }

        const batalBadge =
          tx.status === "batal" ? '<span class="status-badge status-batal">Batal</span>' : "";

        return `
          <div class="recent-order-row">
            <div class="recent-order-main">
              <div class="recent-order-id">
                <strong class="recent-order-no">${escapeHtml(tx.no_pesanan)}</strong>
                <div class="recent-order-submeta">
                  <span class="recent-order-time">${escapeHtml(tx.waktu || "-")}</span>
                  <span class="${metodeClass}">${metodeLabel}</span>
                </div>
                ${photoRowHtml}
              </div>
              ${batalBadge}
              <button type="button" class="recent-order-link" data-view-summary="${escapeHtml(
                tx.no_pesanan
              )}">Ringkasan</button>
            </div>
            <div class="recent-order-right">
              <span class="recent-tx-total">${formatRupiah(tx.total)}</span>
              ${statusHtml}
            </div>
          </div>
        `;
      })
      .join("");
  }

  function syncTransactionRecord(serverTx) {
    if (!serverTx || !serverTx.no_pesanan) return;
    const patchObj = (list, insertFront) => {
      const idx = list.findIndex((t) => t.no_pesanan === serverTx.no_pesanan);
      if (idx !== -1) {
        const current = list[idx];
        const hasPendingLocalPhoto =
          Boolean(current.photoBase64) &&
          (current.photoStatus === "menunggu" ||
            current.photoStatus === "gagal" ||
            current.photoStatus === "mengunggah");
        const preserveLocalPhoto = hasPendingLocalPhoto && !serverTx.bukti;
        list[idx] = {
          ...current,
          ...serverTx,
          bukti: preserveLocalPhoto ? current.bukti : serverTx.bukti,
          photoBase64: preserveLocalPhoto
            ? current.photoBase64
            : serverTx.bukti
            ? ""
            : current.photoBase64 || "",
          photoStatus: preserveLocalPhoto
            ? current.photoStatus
            : serverTx.metode === "qris" && serverTx.bukti
            ? "terkirim"
            : current.photoStatus || "none",
          items: Array.isArray(serverTx.items) ? serverTx.items.map((it) => ({ ...it })) : [],
          pendingAction: ""
        };
      } else if (insertFront) {
        list.unshift({
          ...serverTx,
          items: Array.isArray(serverTx.items) ? serverTx.items.map((it) => ({ ...it })) : [],
          pendingAction: ""
        });
      }
    };
    patchObj(state.recentTransactions, false);
    patchObj(state.historyTransactions, true);
  }

  function clearTxPendingAction(noPesanan) {
    const r = state.recentTransactions.find((t) => t.no_pesanan === noPesanan);
    if (r) r.pendingAction = "";
    const h = state.historyTransactions.find((t) => t.no_pesanan === noPesanan);
    if (h) h.pendingAction = "";
  }

  function buildReceiptSummaryHtml(tx, includePhotoStatus = false) {
    const grouped = {};
    (tx.items || []).forEach((it) => {
      const tid = it.id_tenant || "LAINNYA";
      if (!grouped[tid]) grouped[tid] = [];
      grouped[tid].push(it);
    });

    let groupedHtml = "";
    Object.keys(grouped).forEach((tid) => {
      const t = state.tenantMap.get(tid);
      const firstItem = grouped[tid][0];
      const tName = (firstItem && firstItem.nama_tenant) || (t ? t.nama : tid);
      const itemsHtml = grouped[tid]
        .map(
          (it) => `
          <div class="receipt-line">
            <span><strong>${it.qty}x</strong> ${escapeHtml(it.nama_produk)}</span>
            <span>${formatRupiah(it.subtotal)}</span>
          </div>
        `
        )
        .join("");

      groupedHtml += `
        <div class="receipt-tenant-block">
          <div class="receipt-tenant-title">${escapeHtml(tName)}</div>
          ${itemsHtml}
        </div>
      `;
    });

    const metodeText = tx.metode === "qris" ? "QRIS" : "Tunai";
    const statusLabel = tx.status === "batal" ? "Dibatalkan" : "Aktif";
    return `
      <div class="receipt-meta">
        <div class="receipt-line"><span>Waktu</span><span>${escapeHtml(tx.waktu)}</span></div>
        <div class="receipt-line"><span>Kasir</span><span>${escapeHtml(kasirLabel(tx.kasir))}</span></div>
        <div class="receipt-line"><span>Metode</span><span>${metodeText}</span></div>
        ${
          includePhotoStatus && tx.metode === "qris"
            ? `<div class="receipt-line"><span>Foto bukti</span><span>${
                tx.bukti ? "Tersimpan" : "Belum ada"
              }</span></div>`
            : ""
        }
        <div class="receipt-line"><span>Status</span><span class="status-badge ${
          tx.status === "batal" ? "status-batal" : "status-aktif"
        }">${statusLabel}</span></div>
        ${
          tx.diubah
            ? `<div class="receipt-line"><span>Riwayat ubah</span><span class="text-muted">${escapeHtml(
                tx.diubah
              )}</span></div>`
            : ""
        }
      </div>
      ${groupedHtml || '<p class="empty-state">Tidak ada rincian item.</p>'}
      <div class="receipt-total">
        <div class="receipt-line"><strong>Total</strong><strong>${formatRupiah(tx.total)}</strong></div>
        <div class="receipt-line"><span>Bayar</span><span>${formatRupiah(tx.bayar)}</span></div>
        <div class="receipt-line"><span>Kembalian</span><span>${formatRupiah(tx.kembalian)}</span></div>
      </div>
    `;
  }

  function openOrderSummaryModal(tx) {
    openModal({
      title: `Ringkasan ${tx.no_pesanan}`,
      bodyHtml: buildReceiptSummaryHtml(tx, false),
      footerButtons: [
        { label: "Cetak", className: "btn btn-outline", onClick: () => window.print() },
        { label: "Tutup", className: "btn btn-primary", isPrimary: true, onClick: () => closeModal() }
      ]
    });
  }

  // ==========================================================================
  // TAB RIWAYAT TRANSAKSI KASIR (LIHAT, EDIT, HAPUS/BATAL)
  // ==========================================================================

  function getCombinedHistoryList() {
    const map = new Map();
    const pendingFront = [];

    state.recentTransactions.forEach((r) => {
      if (r.sendStatus === "mengirim" || r.sendStatus === "gagal" || !state.historyLoaded) {
        pendingFront.push(r);
        map.set(r.no_pesanan, r);
      }
    });

    const serverRows = [];
    state.historyTransactions.forEach((h) => {
      if (!map.has(h.no_pesanan)) {
        map.set(h.no_pesanan, h);
        serverRows.push(h);
      }
    });

    state.recentTransactions.forEach((r) => {
      if (!map.has(r.no_pesanan)) {
        map.set(r.no_pesanan, r);
        pendingFront.push(r);
      }
    });

    return [...pendingFront, ...serverRows];
  }

  function renderHistorySkeleton() {
    const container = document.getElementById("kasir-riwayat-container");
    if (!container) return;
    container.innerHTML = `
      <div class="panel manage-panel">
        <div class="manage-header-bar">
          <div class="manage-header-copy">
            <h2 class="manage-header-title">Riwayat transaksi</h2>
            <p class="manage-header-sub">Menyiapkan data pesanan...</p>
          </div>
          <button type="button" class="btn btn-outline btn-sm" disabled>Muat ulang</button>
        </div>
        <div style="padding-top:12px;">
          <div class="skeleton skeleton-line w-100"></div>
          <div class="skeleton skeleton-line w-80"></div>
          <div class="skeleton skeleton-line w-60"></div>
        </div>
      </div>
    `;
  }

  async function loadHistoryFromServer() {
    if (state.historyLoading) return;
    state.historyLoading = true;
    const refreshBtn = document.getElementById("kasir-history-refresh-btn");
    if (!state.historyLoaded) {
      renderHistorySkeleton();
    } else if (refreshBtn) {
      setButtonLoading(refreshBtn, true, "Menyegarkan...");
    }

    try {
      const res = await api("getRiwayat");
      if (res && Array.isArray(res.transactions)) {
        state.historyTransactions = res.transactions.map((tx) => ({
          ...tx,
          kasir: state.role,
          metode: tx.metode === "qris" ? "qris" : "tunai",
          pendingAction: ""
        }));
        state.historyLoaded = true;
      }
      if (res && res.summary) {
        state.summary = res.summary;
        renderHeaderAndStats();
      }
      renderHistoryTab();
    } catch (err) {
      showToast(err.message || "Gagal memuat riwayat. Periksa koneksi lalu coba lagi.", "error");
      renderHistoryTab();
    } finally {
      state.historyLoading = false;
      const freshBtn = document.getElementById("kasir-history-refresh-btn");
      if (freshBtn) setButtonLoading(freshBtn, false);
    }
  }

  function getFilteredHistoryRows() {
    const allRows = getCombinedHistoryList();
    const q = state.historySearch.toLowerCase();
    return allRows.filter((tx) => {
      if (state.historyFilter === "aktif" && tx.status !== "aktif") return false;
      if (state.historyFilter === "batal" && tx.status !== "batal") return false;
      if (q && !String(tx.no_pesanan || "").toLowerCase().includes(q)) return false;
      return true;
    });
  }

  function buildHistoryListHtml(filtered) {
    if (filtered.length === 0) {
      return '<p class="empty-state">Tidak ada transaksi pada filter ini.</p>';
    }

    return filtered
      .map((tx) => {
        const isBatal = tx.status === "batal";
        const isSending = tx.sendStatus === "mengirim";
        const isFailed = tx.sendStatus === "gagal";
        const isSaving = Boolean(tx.pendingAction);
        const metodeLabel = tx.metode === "qris" ? "QRIS" : "Tunai";
        const metodeClass = tx.metode === "qris" ? "recent-method-tag is-qris" : "recent-method-tag";

        let stateBadgeHtml = "";
        if (isSending) {
          stateBadgeHtml =
            '<span class="tx-send-state"><span class="mini-spin" aria-hidden="true"></span><span>Mengirim</span></span>';
        } else if (isFailed) {
          stateBadgeHtml = '<span class="text-danger" style="font-size:11.5px;font-weight:700;">Gagal kirim</span>';
        } else if (isSaving) {
          stateBadgeHtml = `<span class="tx-send-state"><span class="mini-spin" aria-hidden="true"></span><span>${escapeHtml(
            tx.pendingAction
          )}</span></span>`;
        } else if (isBatal) {
          stateBadgeHtml = '<span class="status-badge status-batal">Dibatalkan</span>';
        }

        const editedTagHtml = tx.diubah
          ? `<span class="history-edited-tag" title="${escapeHtml(tx.diubah)}">diubah</span>`
          : "";

        return `
          <button type="button" class="history-row ${isBatal ? "is-batal" : ""}" data-history-detail="${escapeHtml(
          tx.no_pesanan
        )}">
            <div class="history-row-left">
              <div class="history-row-top">
                <span class="history-row-no">${escapeHtml(tx.no_pesanan)}</span>
                <span class="${metodeClass}">${metodeLabel}</span>
                ${editedTagHtml}
                ${stateBadgeHtml}
              </div>
              <div class="history-row-meta">
                <span>${escapeHtml(tx.waktu || "-")}</span>
                <span>${(tx.items || []).length} item</span>
              </div>
            </div>
            <div class="history-row-right">
              <span class="history-row-total">${formatRupiah(tx.total)}</span>
            </div>
          </button>
        `;
      })
      .join("");
  }

  function renderHistoryListBodyOnly() {
    const bodyEl = document.getElementById("kasir-history-list-body");
    const countEl = document.getElementById("kasir-history-count");
    if (!bodyEl) return;
    const filtered = getFilteredHistoryRows();
    const allCount = getCombinedHistoryList().length;
    if (countEl) {
      countEl.textContent = `${filtered.length} dari ${allCount} transaksi`;
    }
    bodyEl.innerHTML = buildHistoryListHtml(filtered);
  }

  function renderHistoryTab() {
    const container = document.getElementById("kasir-riwayat-container");
    if (!container) return;

    const allRows = getCombinedHistoryList();
    const filtered = getFilteredHistoryRows();

    container.innerHTML = `
      <div class="panel manage-panel">
        <div class="manage-header-bar">
          <div class="manage-header-copy">
            <h2 class="manage-header-title">Riwayat transaksi</h2>
            <p id="kasir-history-count" class="manage-header-sub">${escapeHtml(
              kasirLabel(state.role)
            )} · ${filtered.length} dari ${allRows.length} transaksi</p>
          </div>
          <button type="button" id="kasir-history-refresh-btn" class="btn btn-outline btn-sm">
            <span class="btn-text">Muat ulang</span>
            <span class="spinner hidden" aria-hidden="true"></span>
          </button>
        </div>

        <div class="history-controls" style="margin-top:12px;">
          <div class="admin-search">
            <span class="search-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <circle cx="11" cy="11" r="7"></circle>
                <path d="m20 20-3.6-3.6"></path>
              </svg>
            </span>
            <input type="search" id="kasir-history-search" class="form-control" value="${escapeHtml(
              state.historySearch
            )}" placeholder="Cari nomor pesanan" aria-label="Cari nomor pesanan" />
          </div>
          <div class="filter-group" role="group" aria-label="Filter status riwayat">
            <button type="button" class="btn btn-sm ${
              state.historyFilter === "semua" ? "btn-primary" : "btn-outline"
            }" data-history-filter="semua">Semua</button>
            <button type="button" class="btn btn-sm ${
              state.historyFilter === "aktif" ? "btn-primary" : "btn-outline"
            }" data-history-filter="aktif">Aktif</button>
            <button type="button" class="btn btn-sm ${
              state.historyFilter === "batal" ? "btn-primary" : "btn-outline"
            }" data-history-filter="batal">Batal</button>
          </div>
        </div>

        <div id="kasir-history-list-body" class="history-list">
          ${buildHistoryListHtml(filtered)}
        </div>
      </div>
    `;

    const refreshBtn = document.getElementById("kasir-history-refresh-btn");
    if (refreshBtn) {
      refreshBtn.addEventListener("click", loadHistoryFromServer);
    }

    const searchInput = document.getElementById("kasir-history-search");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        state.historySearch = e.target.value.trim();
        renderHistoryListBodyOnly();
      });
    }

    container.querySelectorAll("[data-history-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.historyFilter = btn.dataset.historyFilter;
        container.querySelectorAll("[data-history-filter]").forEach((b) => {
          const active = b.dataset.historyFilter === state.historyFilter;
          b.classList.toggle("btn-primary", active);
          b.classList.toggle("btn-outline", !active);
        });
        renderHistoryListBodyOnly();
      });
    });

    const listBody = document.getElementById("kasir-history-list-body");
    if (listBody) {
      listBody.addEventListener("click", (e) => {
        const rowBtn = e.target.closest("[data-history-detail]");
        if (!rowBtn) return;
        const tx = getCombinedHistoryList().find((t) => t.no_pesanan === rowBtn.dataset.historyDetail);
        if (tx) openHistoryDetailModal(tx);
      });
    }
  }

  function openHistoryDetailModal(tx) {
    const isBatal = tx.status === "batal";
    const isPhotoUploading = tx.photoStatus === "mengunggah";
    const isBlocked =
      tx.sendStatus === "mengirim" ||
      tx.sendStatus === "gagal" ||
      isPhotoUploading ||
      Boolean(tx.pendingAction);

    const footerButtons = [];
    if (!isBatal) {
      if (!isBlocked) {
        footerButtons.push({
          label: "Hapus",
          className: "btn btn-danger",
          onClick: () => {
            closeModal();
            openDeleteTransactionConfirm(tx);
          }
        });
        footerButtons.push({
          label: "Edit",
          className: "btn btn-outline",
          onClick: () => {
            closeModal();
            openEditTransactionModal(tx);
          }
        });
      } else {
        footerButtons.push({
          label:
            tx.sendStatus === "gagal"
              ? "Menunggu kirim ulang"
              : isPhotoUploading
              ? "Mengunggah foto..."
              : "Sedang diproses...",
          className: "btn btn-outline",
          disabled: true
        });
      }
    }
    footerButtons.push({
      label: "Tutup",
      className: "btn btn-primary",
      isPrimary: true,
      onClick: () => closeModal()
    });

    openModal({
      title: `Rincian ${tx.no_pesanan}`,
      bodyHtml:
        buildReceiptSummaryHtml(tx, true) +
        (isBlocked && !isBatal
          ? `<p class="form-hint" style="margin-top:8px;">${
              isPhotoUploading
                ? "Edit dan Hapus nonaktif selama foto bukti sedang diunggah."
                : "Edit dan Hapus nonaktif sampai transaksi selesai dikirim ke server."
            }</p>`
          : ""),
      footerButtons
    });

    // Pastikan tombol disabled pada footer mendapat atribut disabled jika diset
    if (isBlocked && !isBatal) {
      const footerBtns = document.querySelectorAll("#modal-footer button");
      if (footerBtns[0]) footerBtns[0].disabled = true;
    }
  }

  function cloneTxList(list) {
    return list.map((t) => ({
      ...t,
      items: Array.isArray(t.items) ? t.items.map((it) => ({ ...it })) : []
    }));
  }

  function openDeleteTransactionConfirm(tx) {
    openModal({
      title: `Hapus pesanan ${tx.no_pesanan} (${formatRupiah(tx.total)})?`,
      bodyHtml: "<p>Pesanan keluar dari rekap. Datanya tetap tersimpan di Sheet sebagai batal.</p>",
      footerButtons: [
        { label: "Batal", className: "btn btn-outline", onClick: () => closeModal() },
        {
          label: "Hapus",
          className: "btn btn-danger",
          isPrimary: true,
          onClick: () => {
            closeModal();
            const prevHistory = cloneTxList(state.historyTransactions);
            const prevRecent = cloneTxList(state.recentTransactions);
            const prevSummary = { ...state.summary };

            const applyOptimistic = () => {
              const mark = (list) => {
                const target = list.find((x) => x.no_pesanan === tx.no_pesanan);
                if (target) {
                  target.status = "batal";
                  target.pendingAction = "Menyimpan...";
                }
              };
              mark(state.historyTransactions);
              mark(state.recentTransactions);
              if (state.activeTab === "riwayat") renderHistoryTab();
              renderRecentOrders();
              updateQueueBadge();
            };

            const rollbackOptimistic = () => {
              state.historyTransactions = prevHistory;
              state.recentTransactions = prevRecent;
              state.summary = prevSummary;
              renderHeaderAndStats();
              if (state.activeTab === "riwayat") renderHistoryTab();
              renderRecentOrders();
              updateQueueBadge();
            };

            applyOptimistic();
            showToast("Dihapus", "success");

            state.queue.push({
              type: "cancel",
              no_pesanan: tx.no_pesanan,
              onRollback: rollbackOptimistic,
              onReapply: applyOptimistic
            });
            processQueue();
          }
        }
      ]
    });
  }

  function openEditTransactionModal(tx) {
    const isQris = tx.metode === "qris";
    const editItems = (tx.items || []).map((it) => {
      const liveProd = state.productMap.get(it.id_produk);
      const liveTenant = liveProd ? state.tenantMap.get(liveProd.id_tenant) : null;
      const isDeletedProd = !(liveProd && liveTenant);
      const isHabisProd = Boolean(liveProd && liveProd.ketersediaan === "habis");
      return {
        id_produk: it.id_produk,
        id_tenant: it.id_tenant,
        nama_tenant: it.nama_tenant || (liveTenant ? liveTenant.nama : it.id_tenant),
        nama_produk: it.nama_produk,
        harga: Number(it.harga) || 0,
        qty: Number(it.qty) || 1,
        origQty: Number(it.qty) || 1,
        isFromOriginal: true,
        isDeletedProduct: isDeletedProd,
        isHabisProduct: isHabisProd
      };
    });

    let editBayar = isQris ? tx.total : Number(tx.bayar) || 0;
    let hasTypedBayar = true;

    const availableProducts = [];
    getConfirmedTenantsSorted().forEach((tenant) => {
      state.products.forEach((prod) => {
        if (
          prod.id_tenant === tenant.id &&
          !prod.id.startsWith("tmp_") &&
          prod.ketersediaan !== "habis"
        ) {
          availableProducts.push({ prod, tenant });
        }
      });
    });

    const addOptionsHtml =
      availableProducts.length === 0
        ? '<option value="">Belum ada produk tersedia</option>'
        : availableProducts
            .map(
              ({ prod, tenant }) =>
                `<option value="${escapeHtml(prod.id)}">${escapeHtml(tenant.nama)} (${
                  tenant.area === "ikhwan" ? "Ikhwan" : "Akhwat"
                }) — ${escapeHtml(prod.nama)} (${formatRupiah(prod.harga)})</option>`
            )
            .join("");

    openModal({
      title: `Edit pesanan ${tx.no_pesanan}`,
      bodyHtml: `
        <div class="receipt-meta" style="margin-bottom:10px;padding-bottom:8px;">
          <div class="receipt-line"><span>Metode pembayaran</span><strong>${
            isQris ? "QRIS" : "Tunai"
          }</strong></div>
        </div>

        <div id="edit-tx-items-box" class="edit-tx-item-list"></div>

        <div class="edit-tx-add-bar">
          <select id="edit-add-prod-select" class="form-control" aria-label="Pilih produk untuk ditambah">
            ${addOptionsHtml}
          </select>
          <button type="button" id="edit-add-prod-btn" class="btn btn-outline btn-sm" ${
            availableProducts.length === 0 ? "disabled" : ""
          }>Tambah produk</button>
        </div>

        <div class="nota-total-row" style="margin-bottom:10px;padding:9px 0;">
          <span>Total</span>
          <strong id="edit-tx-total" class="total-amount">${formatRupiah(tx.total)}</strong>
        </div>

        ${
          isQris
            ? '<div class="edit-tx-qris-note">Dibayar via QRIS, jumlah mengikuti total</div>'
            : `
          <div class="payment-box">
            <label for="edit-payment-input" class="form-label">Uang diterima</label>
            <div class="currency-input-wrap">
              <span class="currency-prefix" aria-hidden="true">Rp</span>
              <input type="text" id="edit-payment-input" class="currency-input" inputmode="numeric" maxlength="12" placeholder="Ketik nominal uang" autocomplete="off" value="${
                editBayar > 0 ? formatRibuan(editBayar) : ""
              }" />
              <button type="button" id="edit-payment-clear" class="currency-clear ${
                editBayar > 0 ? "" : "hidden"
              }" aria-label="Kosongkan uang diterima">&times;</button>
            </div>
            <div id="edit-quick-cash-grid" class="quick-cash-grid"></div>
            <div id="edit-change-box" class="change-box">
              <span id="edit-change-label" class="change-label">Kembalian</span>
              <strong id="edit-change-amount" class="change-amount">Rp 0</strong>
            </div>
            <div id="edit-large-change-warn" class="large-change-warning hidden">
              Kembalian besar. Cek lagi nominal uang diterima.
            </div>
          </div>
        `
        }
        <div id="edit-save-reason" class="pay-reason"></div>
      `,
      footerButtons: [
        { label: "Batal", className: "btn btn-outline", onClick: () => closeModal() },
        {
          label: "Simpan",
          className: "btn btn-primary",
          isPrimary: true,
          onClick: () => submitEditTransaction()
        }
      ]
    });

    const footerBtns = document.querySelectorAll("#modal-footer button");
    const saveBtn = footerBtns[footerBtns.length - 1];
    let lastQuickEditTotal = -1;

    function computeEditTotal() {
      return editItems.reduce((sum, it) => sum + it.harga * it.qty, 0);
    }

    function renderEditItems() {
      const box = document.getElementById("edit-tx-items-box");
      if (!box) return;
      if (editItems.length === 0) {
        box.innerHTML = '<p class="empty-state-inline">Item kosong. Tambahkan minimal 1 produk.</p>';
        updateEditTotalsAndFeedback();
        return;
      }

      box.innerHTML = editItems
        .map((it, idx) => {
          const isLimited = it.isDeletedProduct || it.isHabisProduct;
          const disableInc = it.isFromOriginal && isLimited && it.qty >= it.origQty;
          const statusNote = it.isDeletedProduct
            ? ' <span class="text-muted" style="font-size:11.5px;font-weight:500;">(produk sudah dihapus)</span>'
            : it.isHabisProduct
            ? ' <span class="text-muted" style="font-size:11.5px;font-weight:500;">(sedang habis)</span>'
            : "";
          return `
            <div class="edit-tx-item-row">
              <div class="edit-tx-item-info">
                <div class="edit-tx-item-name">${escapeHtml(it.nama_produk)}${statusNote}</div>
                <div class="edit-tx-item-sub">${escapeHtml(it.nama_tenant)} · ${formatRupiah(
            it.harga
          )} × ${it.qty} = <strong>${formatRupiah(it.harga * it.qty)}</strong></div>
              </div>
              <div class="edit-tx-item-actions">
                <div class="cart-stepper">
                  <button type="button" class="qty-btn" data-edit-dec="${idx}" aria-label="Kurangi">-</button>
                  <span class="qty-num">${it.qty}</span>
                  <button type="button" class="qty-btn" data-edit-inc="${idx}" aria-label="Tambah" ${
            disableInc ? "disabled" : ""
          }>+</button>
                </div>
                <button type="button" class="btn-text-action text-danger" data-edit-remove="${idx}" aria-label="Hapus item">&times;</button>
              </div>
            </div>
          `;
        })
        .join("");

      updateEditTotalsAndFeedback();
    }

    function updateEditTotalsAndFeedback() {
      const total = computeEditTotal();
      const totalEl = document.getElementById("edit-tx-total");
      const reasonEl = document.getElementById("edit-save-reason");
      if (totalEl) totalEl.textContent = formatRupiah(total);

      if (!isQris && total !== lastQuickEditTotal) {
        lastQuickEditTotal = total;
        const qGrid = document.getElementById("edit-quick-cash-grid");
        if (qGrid) qGrid.innerHTML = buildQuickCashButtonsHtml(total);
      }

      if (editItems.length === 0) {
        if (saveBtn) saveBtn.disabled = true;
        if (reasonEl) reasonEl.textContent = "Minimal harus ada 1 item";
        if (!isQris) {
          const cBox = document.getElementById("edit-change-box");
          const cLbl = document.getElementById("edit-change-label");
          const cAmt = document.getElementById("edit-change-amount");
          const warn = document.getElementById("edit-large-change-warn");
          if (cBox) cBox.className = "change-box";
          if (cLbl) cLbl.textContent = "Kembalian";
          if (cAmt) cAmt.textContent = "Rp 0";
          if (warn) warn.classList.add("hidden");
        }
        return;
      }

      if (isQris) {
        editBayar = total;
        if (saveBtn) saveBtn.disabled = false;
        if (reasonEl) reasonEl.textContent = "";
        return;
      }

      const cBox = document.getElementById("edit-change-box");
      const cLbl = document.getElementById("edit-change-label");
      const cAmt = document.getElementById("edit-change-amount");
      const warn = document.getElementById("edit-large-change-warn");

      if (!hasTypedBayar) {
        if (cBox) cBox.className = "change-box kurang";
        if (cLbl) cLbl.textContent = "Kurang";
        if (cAmt) cAmt.textContent = formatRupiah(total);
        if (warn) warn.classList.add("hidden");
        if (saveBtn) saveBtn.disabled = true;
        if (reasonEl) reasonEl.textContent = "Masukkan nominal uang diterima";
        return;
      }

      const diff = editBayar - total;
      if (diff < 0) {
        const kurang = Math.abs(diff);
        if (cBox) cBox.className = "change-box kurang";
        if (cLbl) cLbl.textContent = "Kurang";
        if (cAmt) cAmt.textContent = formatRupiah(kurang);
        if (warn) warn.classList.add("hidden");
        if (saveBtn) saveBtn.disabled = true;
        if (reasonEl) reasonEl.textContent = `Uang diterima masih kurang ${formatRupiah(kurang)}`;
      } else {
        if (cBox) cBox.className = "change-box";
        if (cLbl) cLbl.textContent = "Kembalian";
        if (cAmt) cAmt.textContent = formatRupiah(diff);
        if (warn) warn.classList.toggle("hidden", diff < 100000);
        if (saveBtn) saveBtn.disabled = false;
        if (reasonEl) reasonEl.textContent = "";
      }
    }

    function submitEditTransaction() {
      if (editItems.length === 0) return;
      const newTotal = computeEditTotal();
      const finalBayar = isQris ? newTotal : editBayar;
      if (!isQris && (!hasTypedBayar || finalBayar < newTotal)) return;
      const finalKembalian = isQris ? 0 : finalBayar - newTotal;

      closeModal();

      const prevHistory = cloneTxList(state.historyTransactions);
      const prevRecent = cloneTxList(state.recentTransactions);
      const prevSummary = { ...state.summary };

      const newItemsSnapshot = editItems.map((it) => ({
        id_tenant: it.id_tenant,
        nama_tenant: it.nama_tenant,
        id_produk: it.id_produk,
        nama_produk: it.nama_produk,
        harga: it.harga,
        qty: it.qty,
        subtotal: it.harga * it.qty
      }));

      const applyOptimistic = () => {
        const patch = (list) => {
          const target = list.find((x) => x.no_pesanan === tx.no_pesanan);
          if (target) {
            target.items = newItemsSnapshot.map((it) => ({ ...it }));
            target.total = newTotal;
            target.bayar = finalBayar;
            target.kembalian = finalKembalian;
            target.pendingAction = "Menyimpan...";
          }
        };
        patch(state.historyTransactions);
        patch(state.recentTransactions);
        if (state.activeTab === "riwayat") renderHistoryTab();
        renderRecentOrders();
        updateQueueBadge();
      };

      const rollbackOptimistic = () => {
        state.historyTransactions = prevHistory;
        state.recentTransactions = prevRecent;
        state.summary = prevSummary;
        renderHeaderAndStats();
        if (state.activeTab === "riwayat") renderHistoryTab();
        renderRecentOrders();
        updateQueueBadge();
      };

      applyOptimistic();
      showToast("Tersimpan", "success");

      state.queue.push({
        type: "update",
        no_pesanan: tx.no_pesanan,
        payload: {
          no_pesanan: tx.no_pesanan,
          bayar: finalBayar,
          items: newItemsSnapshot.map((it) => ({ id_produk: it.id_produk, qty: it.qty }))
        },
        onRollback: rollbackOptimistic,
        onReapply: applyOptimistic
      });
      processQueue();
    }

    const itemsBox = document.getElementById("edit-tx-items-box");
    if (itemsBox) {
      itemsBox.addEventListener("click", (e) => {
        const decBtn = e.target.closest("[data-edit-dec]");
        if (decBtn) {
          const idx = parseInt(decBtn.dataset.editDec, 10);
          if (editItems[idx]) {
            editItems[idx].qty -= 1;
            if (editItems[idx].qty <= 0) editItems.splice(idx, 1);
            renderEditItems();
          }
          return;
        }
        const incBtn = e.target.closest("[data-edit-inc]");
        if (incBtn) {
          const idx = parseInt(incBtn.dataset.editInc, 10);
          const it = editItems[idx];
          if (
            it &&
            !(it.isFromOriginal && (it.isDeletedProduct || it.isHabisProduct) && it.qty >= it.origQty)
          ) {
            it.qty += 1;
            renderEditItems();
          }
          return;
        }
        const remBtn = e.target.closest("[data-edit-remove]");
        if (remBtn) {
          const idx = parseInt(remBtn.dataset.editRemove, 10);
          editItems.splice(idx, 1);
          renderEditItems();
        }
      });
    }

    const addBtn = document.getElementById("edit-add-prod-btn");
    const addSelect = document.getElementById("edit-add-prod-select");
    if (addBtn && addSelect) {
      addBtn.addEventListener("click", () => {
        const pid = addSelect.value;
        if (!pid) return;
        const prod = state.productMap.get(pid);
        if (!prod) return;
        if (prod.ketersediaan === "habis") {
          showToast(`Produk "${prod.nama}" sedang habis.`, "warning");
          return;
        }
        const tenant = state.tenantMap.get(prod.id_tenant);
        if (!tenant) return;

        const existing = editItems.find((x) => x.id_produk === pid);
        if (existing) {
          if (
            !(
              existing.isFromOriginal &&
              (existing.isDeletedProduct || existing.isHabisProduct) &&
              existing.qty >= existing.origQty
            )
          ) {
            existing.qty += 1;
          }
        } else {
          editItems.push({
            id_produk: prod.id,
            id_tenant: prod.id_tenant,
            nama_tenant: tenant.nama,
            nama_produk: prod.nama,
            harga: Number(prod.harga) || 0,
            qty: 1,
            origQty: 0,
            isFromOriginal: false,
            isDeletedProduct: false
          });
        }
        renderEditItems();
      });
    }

    if (!isQris) {
      const eInput = document.getElementById("edit-payment-input");
      const eClear = document.getElementById("edit-payment-clear");
      const eQuick = document.getElementById("edit-quick-cash-grid");

      if (eInput) {
        eInput.addEventListener("input", () => {
          const parsed = formatCurrencyTextInput(eInput, eClear);
          editBayar = parsed.amount;
          hasTypedBayar = parsed.hasTyped;
          updateEditTotalsAndFeedback();
        });
      }
      if (eClear) {
        eClear.addEventListener("click", () => {
          if (eInput) eInput.value = "";
          eClear.classList.add("hidden");
          editBayar = 0;
          hasTypedBayar = false;
          updateEditTotalsAndFeedback();
          if (eInput) eInput.focus();
        });
      }
      if (eQuick) {
        eQuick.addEventListener("click", (e) => {
          const btn = e.target.closest("[data-cash-val]");
          if (!btn || btn.disabled) return;
          const val = parseInt(btn.dataset.cashVal, 10);
          if (!isFinite(val)) return;
          editBayar = val;
          hasTypedBayar = true;
          if (eInput) eInput.value = formatRibuan(val);
          if (eClear) eClear.classList.toggle("hidden", val <= 0);
          updateEditTotalsAndFeedback();
        });
      }
    }

    renderEditItems();
  }

  // ==========================================================================
  // KELOLA TENANT & PRODUK (PEMBARUAN BERKUNCI + EVENT DELEGATION, OPTIMISTIC UI)
  // ==========================================================================

  function ensureManageCtrl() {
    if (!state.manageCtrl) {
      const container = document.getElementById("kasir-manage-container");
      state.manageCtrl = createManageListController({
        container,
        prefix: "k",
        topAddBtnId: "kasir-add-tenant-btn",
        emptyAddBtnId: "kasir-empty-add-tenant-btn",
        emptyMessage: "Tambahkan tenant pertama untuk mulai berjualan.",
        showAreaFilter: true,
        getSubText: (tCount, pCount, areaFilter, totalTenants) => {
          if (totalTenants === 0) return "Belum ada tenant";
          const label =
            areaFilter === "ikhwan"
              ? "Area Ikhwan"
              : areaFilter === "akhwat"
              ? "Area Akhwat"
              : "Semua area";
          return `${label} · ${tCount} tenant · ${pCount} produk`;
        }
      });
    }
    return state.manageCtrl;
  }

  function renderManageTab() {
    const container = document.getElementById("kasir-manage-container");
    if (!container) return;

    ensureManageCtrl().sync(state.tenants, state.products, {
      areaFilter: state.manageAreaFilter
    });
  }

  function scheduleMasterRender() {
    if (state.masterRefreshRaf) return;
    state.masterRefreshRaf = requestAnimationFrame(() => {
      state.masterRefreshRaf = 0;
      if (state.pendingMenuRefresh && state.activeTab === "transaksi") {
        state.pendingMenuRefresh = false;
        renderProductMenu();
        renderCartFull();
      }
      if (state.pendingManageRefresh && state.activeTab === "kelola") {
        state.pendingManageRefresh = false;
        renderManageTab();
      }
    });
  }

  function markMenuDirtyOrSchedule() {
    if (state.activeTab === "transaksi") {
      state.menuDirty = false;
      state.pendingMenuRefresh = true;
      scheduleMasterRender();
    } else {
      state.menuDirty = true;
      state.pendingMenuRefresh = false;
    }
  }

  function refreshMasterViews({ refreshMenu = true, refreshManage = true } = {}) {
    rebuildMasterMaps();
    if (refreshMenu) {
      markMenuDirtyOrSchedule();
    }
    if (refreshManage) {
      if (state.activeTab === "kelola") {
        state.manageDirty = false;
        state.pendingManageRefresh = true;
        scheduleMasterRender();
      } else {
        state.manageDirty = true;
        state.pendingManageRefresh = false;
      }
    }
  }

  function openTenantFormModal(tenant) {
    const isEdit = Boolean(tenant);
    const defaultArea = isEdit
      ? tenant.area
      : state.manageAreaFilter === "akhwat"
      ? "akhwat"
      : "ikhwan";
    openModal({
      title: isEdit ? "Edit tenant" : "Tambah tenant",
      bodyHtml: `
        <div class="form-group">
          <label for="k-tenant-nama" class="form-label">Nama tenant</label>
          <input type="text" id="k-tenant-nama" class="form-control" maxlength="80" value="${escapeHtml(
            isEdit ? tenant.nama : ""
          )}" placeholder="Contoh: Kedai Ikhwan Jaya" />
        </div>
        <div class="form-group">
          <label for="k-tenant-area" class="form-label">Area</label>
          <select id="k-tenant-area" class="form-control">
            <option value="ikhwan" ${defaultArea === "ikhwan" ? "selected" : ""}>Ikhwan</option>
            <option value="akhwat" ${defaultArea === "akhwat" ? "selected" : ""}>Akhwat</option>
          </select>
        </div>
      `,
      footerButtons: [
        { label: "Batal", className: "btn btn-outline", onClick: () => closeModal() },
        {
          label: "Simpan",
          className: "btn btn-primary",
          isPrimary: true,
          onClick: () => {
            const nama = document.getElementById("k-tenant-nama").value.trim();
            const areaEl = document.getElementById("k-tenant-area");
            const area = areaEl && areaEl.value === "akhwat" ? "akhwat" : "ikhwan";
            if (!nama) {
              showToast("Nama tenant wajib diisi.", "error");
              return;
            }
            closeModal();

            const prevSnapshot = state.tenants.map((t) => ({ ...t }));
            if (isEdit) {
              const targetId = tenant.id;
              const applyEdit = () => {
                const t =
                  state.tenantMap.get(MasterSync.resolveId(targetId)) ||
                  state.tenantMap.get(targetId);
                if (t) {
                  t.nama = nama;
                  t.area = area;
                }
                refreshMasterViews();
              };
              applyEdit();
              showToast("Tersimpan", "success");
              MasterSync.enqueue({
                action: "saveTenant",
                payload: { id: targetId, nama, area },
                errorMessage: "Gagal menyimpan tenant. Periksa koneksi lalu coba lagi.",
                onSuccess: (res) => {
                  applyServerMasterVersion(res && res.version);
                  if (res && res.tenant) {
                    const t = state.tenantMap.get(res.tenant.id);
                    const changed =
                      t && (t.nama !== res.tenant.nama || t.area !== res.tenant.area);
                    if (t) Object.assign(t, res.tenant);
                    rebuildMasterMaps();
                    if (changed) {
                      refreshMasterViews();
                    } else {
                      markMenuDirtyOrSchedule();
                    }
                  }
                },
                onRollback: () => {
                  state.tenants = prevSnapshot;
                  refreshMasterViews();
                },
                onReapply: applyEdit
              });
            } else {
              const tmpId = "tmp_t_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
              const newTenant = { id: tmpId, nama, area };
              const applyAdd = () => {
                if (!state.tenants.some((t) => t.id === tmpId)) {
                  state.tenants.push({ ...newTenant });
                }
                refreshMasterViews({ refreshMenu: false, refreshManage: true });
              };
              applyAdd();
              showToast("Tersimpan", "success");
              MasterSync.enqueue({
                action: "saveTenant",
                tempId: tmpId,
                payload: { id: "", nama, area },
                errorMessage: "Gagal menambah tenant. Periksa koneksi lalu coba lagi.",
                onSuccess: (res) => {
                  applyServerMasterVersion(res && res.version);
                  if (res && res.tenant) {
                    const idx = state.tenants.findIndex((t) => t.id === tmpId);
                    if (idx !== -1) state.tenants[idx] = res.tenant;
                    state.products.forEach((p) => {
                      if (p.id_tenant === tmpId) p.id_tenant = res.tenant.id;
                    });
                    rebuildMasterMaps();
                    if (!ensureManageCtrl().confirmTempId("tenant", tmpId, res.tenant)) {
                      state.manageDirty = true;
                    }
                    markMenuDirtyOrSchedule();
                  }
                },
                onRollback: () => {
                  state.tenants = prevSnapshot;
                  refreshMasterViews();
                },
                onReapply: applyAdd
              });
            }
          }
        }
      ]
    });
  }

  function openProductFormModal(prod, tenant) {
    const isEdit = Boolean(prod);
    const idTenant = isEdit ? prod.id_tenant : tenant ? tenant.id : "";
    const tenantName = tenant ? tenant.nama : "";
    const initialPriceValue =
      isEdit && prod.harga !== null && prod.harga !== undefined && prod.harga !== ""
        ? formatRibuan(prod.harga)
        : "";

    openModal({
      title: isEdit ? "Edit produk" : `Tambah produk (${tenantName})`,
      bodyHtml: `
        <div class="form-group">
          <label for="k-prod-nama" class="form-label">Nama produk</label>
          <input type="text" id="k-prod-nama" class="form-control" maxlength="100" value="${escapeHtml(
            isEdit ? prod.nama : ""
          )}" placeholder="Contoh: Es Teh Manis" />
        </div>
        <div class="form-group">
          <label for="k-prod-harga" class="form-label">Harga (Rp)</label>
          <div class="currency-input-wrap is-compact">
            <span class="currency-prefix" aria-hidden="true">Rp</span>
            <input type="text" id="k-prod-harga" class="currency-input" inputmode="numeric" maxlength="12" autocomplete="off" value="${escapeHtml(
              initialPriceValue
            )}" placeholder="Contoh: 5.000" />
          </div>
          <p class="form-hint">Ketik angka bulat saja, pemisah ribuan muncul otomatis.</p>
        </div>
      `,
      footerButtons: [
        { label: "Batal", className: "btn btn-outline", onClick: () => closeModal() },
        {
          label: "Simpan",
          className: "btn btn-primary",
          isPrimary: true,
          onClick: () => {
            const nama = document.getElementById("k-prod-nama").value.trim();
            const priceInput = document.getElementById("k-prod-harga");
            const parsedPrice = parseCurrencyDigits(priceInput ? priceInput.value : "");

            if (!nama) {
              showToast("Nama produk wajib diisi.", "error");
              return;
            }
            if (!parsedPrice.hasTyped || parsedPrice.amount < 0) {
              showToast("Harga harus bilangan bulat Rp >= 0.", "error");
              if (priceInput) priceInput.focus();
              return;
            }
            const harga = parsedPrice.amount;
            closeModal();

            const prevSnapshot = state.products.map((p) => ({ ...p }));
            if (isEdit) {
              const targetId = prod.id;
              const applyEdit = () => {
                const p =
                  state.productMap.get(MasterSync.resolveId(targetId)) ||
                  state.productMap.get(targetId);
                if (p) {
                  p.nama = nama;
                  p.harga = harga;
                }
                refreshMasterViews();
              };
              applyEdit();
              showToast("Tersimpan", "success");
              MasterSync.enqueue({
                action: "saveProduct",
                payload: { id: targetId, id_tenant: idTenant, nama, harga },
                errorMessage: "Gagal menyimpan produk. Periksa koneksi lalu coba lagi.",
                onSuccess: (res) => {
                  applyServerMasterVersion(res && res.version);
                  if (res && res.product) {
                    const p = state.productMap.get(res.product.id);
                    const changed =
                      p &&
                      (p.nama !== res.product.nama ||
                        Number(p.harga) !== Number(res.product.harga) ||
                        p.id_tenant !== res.product.id_tenant ||
                        (p.ketersediaan || "tersedia") !== (res.product.ketersediaan || "tersedia"));
                    if (p) Object.assign(p, res.product);
                    rebuildMasterMaps();
                    if (changed) {
                      refreshMasterViews();
                    } else {
                      markMenuDirtyOrSchedule();
                    }
                  }
                },
                onRollback: () => {
                  state.products = prevSnapshot;
                  refreshMasterViews();
                },
                onReapply: applyEdit
              });
            } else {
              const tmpId = "tmp_p_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
              const newProd = { id: tmpId, id_tenant: idTenant, nama, harga, ketersediaan: "tersedia" };
              const applyAdd = () => {
                const resolvedTid = MasterSync.resolveId(idTenant);
                if (!state.products.some((p) => p.id === tmpId)) {
                  state.products.push({ ...newProd, id_tenant: resolvedTid });
                }
                refreshMasterViews({ refreshMenu: false, refreshManage: true });
              };
              applyAdd();
              showToast("Tersimpan", "success");
              MasterSync.enqueue({
                action: "saveProduct",
                tempId: tmpId,
                payload: { id: "", id_tenant: idTenant, nama, harga },
                errorMessage: "Gagal menambah produk. Periksa koneksi lalu coba lagi.",
                onSuccess: (res) => {
                  applyServerMasterVersion(res && res.version);
                  if (res && res.product) {
                    const idx = state.products.findIndex((p) => p.id === tmpId);
                    if (idx !== -1) state.products[idx] = res.product;
                    rebuildMasterMaps();
                    if (!ensureManageCtrl().confirmTempId("product", tmpId, res.product)) {
                      state.manageDirty = true;
                    }
                    markMenuDirtyOrSchedule();
                  }
                },
                onRollback: () => {
                  state.products = prevSnapshot;
                  refreshMasterViews();
                },
                onReapply: applyAdd
              });
            }
          }
        }
      ]
    });

    const priceInput = document.getElementById("k-prod-harga");
    if (priceInput) {
      priceInput.addEventListener("input", () => formatCurrencyTextInput(priceInput));
    }
  }

  function handleToggleProductStock(prod) {
    const targetId = prod.id;
    const prevSnapshot = state.products.map((p) => ({ ...p }));
    const nextStatus = prod.ketersediaan === "habis" ? "tersedia" : "habis";

    const applyToggle = () => {
      const p =
        state.productMap.get(MasterSync.resolveId(targetId)) ||
        state.productMap.get(targetId);
      if (p) {
        p.ketersediaan = nextStatus;
      }
      refreshMasterViews();
    };

    applyToggle();
    showToast(
      nextStatus === "habis" ? `${prod.nama} ditandai Habis` : `${prod.nama} tersedia lagi`,
      "success"
    );

    MasterSync.enqueue({
      action: "toggleProductStatus",
      payload: { id: targetId, ketersediaan: nextStatus },
      errorMessage: "Gagal mengubah status stok produk. Periksa koneksi lalu coba lagi.",
      onSuccess: (res) => {
        applyServerMasterVersion(res && res.version);
        if (res && res.product) {
          const p = state.productMap.get(res.product.id);
          const changed =
            p && (p.ketersediaan || "tersedia") !== (res.product.ketersediaan || "tersedia");
          if (p) Object.assign(p, res.product);
          rebuildMasterMaps();
          if (changed) {
            refreshMasterViews();
          } else {
            markMenuDirtyOrSchedule();
          }
        }
      },
      onRollback: () => {
        state.products = prevSnapshot;
        refreshMasterViews();
      },
      onReapply: applyToggle
    });
  }

  function handleDeleteProductClick(prod) {
    openDeleteProductConfirm({
      product: prod,
      onConfirm: () => {
        const snapshotProducts = state.products.map((p) => ({ ...p }));
        const targetId = prod.id;
        const snapshotCartQty = state.cart[targetId] > 0 ? state.cart[targetId] : 0;
        const removeOptimistic = () => {
          state.products = state.products.filter((p) => p.id !== targetId);
          delete state.cart[targetId];
          refreshMasterViews();
        };
        const restoreSnapshot = () => {
          state.products = snapshotProducts;
          if (snapshotCartQty > 0) {
            state.cart[targetId] = snapshotCartQty;
          }
          refreshMasterViews();
        };

        MasterSync.scheduleUndoDelete({
          key: "del_prod_" + targetId,
          message: "Dihapus",
          onOptimisticRemove: removeOptimistic,
          onUndo: restoreSnapshot,
          onCommit: () => {
            MasterSync.enqueue({
              action: "deleteProduct",
              payload: { id: targetId },
              errorMessage: "Gagal menghapus produk. Periksa koneksi lalu coba lagi.",
              onSuccess: (res) => applyServerMasterVersion(res && res.version),
              onRollback: restoreSnapshot,
              onReapply: removeOptimistic
            });
          }
        });
      }
    });
  }

  function handleDeleteTenantClick(tenant) {
    const affectedProducts = state.products.filter(
      (p) => p.id_tenant === tenant.id
    );
    openDeleteTenantChoiceModal({
      tenant,
      productCount: affectedProducts.length,
      onChooseMode: (mode) => {
        const snapshotTenants = state.tenants.map((t) => ({ ...t }));
        const snapshotProducts = state.products.map((p) => ({ ...p }));
        const targetId = tenant.id;
        const snapshotCartByProd = {};
        state.products.forEach((p) => {
          if (p.id_tenant === targetId && state.cart[p.id] > 0) {
            snapshotCartByProd[p.id] = state.cart[p.id];
          }
        });

        const removeOptimistic = () => {
          state.products = state.products.filter((p) => {
            if (p.id_tenant === targetId) {
              delete state.cart[p.id];
              return false;
            }
            return true;
          });
          if (mode === "semua") {
            state.tenants = state.tenants.filter((t) => t.id !== targetId);
          }
          refreshMasterViews();
        };

        const restoreSnapshot = () => {
          state.tenants = snapshotTenants;
          state.products = snapshotProducts;
          Object.keys(snapshotCartByProd).forEach((pid) => {
            state.cart[pid] = snapshotCartByProd[pid];
          });
          refreshMasterViews();
        };

        MasterSync.scheduleUndoDelete({
          key: "del_tenant_" + targetId + "_" + mode,
          message: "Dihapus",
          onOptimisticRemove: removeOptimistic,
          onUndo: restoreSnapshot,
          onCommit: () => {
            MasterSync.enqueue({
              action: "deleteTenant",
              payload: { id: targetId, mode },
              errorMessage: "Gagal menghapus tenant. Periksa koneksi lalu coba lagi.",
              onSuccess: (res) => applyServerMasterVersion(res && res.version),
              onRollback: restoreSnapshot,
              onReapply: removeOptimistic
            });
          }
        });
      }
    });
  }

  return {
    init,
    reset,
    hasPendingOrFailedQueue
  };
})();
