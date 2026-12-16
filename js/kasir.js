/**
 * Modul Halaman Kasir (Kasir Ikhwan & Kasir Akhwat).
 * - Kasir hanya melihat dan memesan dari tenant areanya sendiri.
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
    paymentAmount: 0,
    orderCounter: 0,
    summary: { jumlahPesanan: 0, totalUang: 0 },
    recentTransactions: [],
    queue: [],
    isSendingQueue: false,
    searchQuery: "",
    searchTimer: null,
    activeTab: "transaksi",
    initializedEvents: false
  };

  function init(bootstrapData) {
    state.role = bootstrapData.role || "";
    state.config = bootstrapData.config || { nama_event: "Market Day" };
    state.tenants = Array.isArray(bootstrapData.tenants) ? bootstrapData.tenants : [];
    state.products = Array.isArray(bootstrapData.products) ? bootstrapData.products : [];
    state.orderCounter = Number(bootstrapData.lastOrderNumber) || 0;
    state.summary = bootstrapData.cashierSummary || { jumlahPesanan: 0, totalUang: 0 };
    state.cart = {};
    state.cartTotal = 0;
    state.lastQuickTotal = -1;
    state.paymentAmount = 0;
    state.queue = [];
    state.isSendingQueue = false;
    state.searchQuery = "";

    const serverRecent = Array.isArray(bootstrapData.recentTransactions)
      ? bootstrapData.recentTransactions
      : [];
    state.recentTransactions = serverRecent.slice(0, 10).map((tx) => ({
      ...tx,
      sendStatus: "terkirim",
      errorMsg: ""
    }));

    rebuildMasterMaps();

    if (!state.initializedEvents) {
      bindEvents();
      state.initializedEvents = true;
    }

    const searchInput = document.getElementById("kasir-search-input");
    if (searchInput) searchInput.value = "";
    resetPaymentInputUI();

    switchTab("transaksi");
    renderAll();
  }

  function reset() {
    state.role = "";
    state.tenants = [];
    state.products = [];
    state.tenantMap.clear();
    state.productMap.clear();
    state.productBtnRefs.clear();
    state.cartRowRefs.clear();
    state.cart = {};
    state.cartTotal = 0;
    state.paymentAmount = 0;
    state.orderCounter = 0;
    state.summary = { jumlahPesanan: 0, totalUang: 0 };
    state.recentTransactions = [];
    state.queue = [];
    state.isSendingQueue = false;
    clearTimeout(state.searchTimer);
  }

  function hasPendingOrFailedQueue() {
    return state.recentTransactions.some(
      (tx) => tx.sendStatus === "mengirim" || tx.sendStatus === "gagal"
    );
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
        if (!btn) return;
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
  }

  function switchTab(tabName) {
    state.activeTab = tabName;
    document.querySelectorAll("[data-kasir-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.kasirTab === tabName);
    });
    const txTab = document.getElementById("kasir-tab-transaksi");
    const manageTab = document.getElementById("kasir-tab-kelola");
    if (txTab) txTab.classList.toggle("hidden", tabName !== "transaksi");
    if (manageTab) manageTab.classList.toggle("hidden", tabName !== "kelola");

    const mobileBar = document.getElementById("mobile-cart-bar");
    if (mobileBar) {
      mobileBar.classList.toggle("hidden", tabName !== "transaksi");
    }

    if (tabName === "kelola") {
      renderManageTab();
    }

    requestAnimationFrame(() => updateTabIndicator(document.getElementById("kasir-tab-bar")));
  }

  function getNextOrderCode(num) {
    const prefix = state.role === "ikhwan" ? "IKH-" : "AKH-";
    return prefix + String(num).padStart(3, "0");
  }

  function renderAll() {
    renderHeaderAndStats();
    renderProductMenu();
    renderCartFull();
    renderRecentOrders();
    if (state.activeTab === "kelola") {
      renderManageTab();
    }
  }

  function renderHeaderAndStats() {
    const roleTitleEl = document.getElementById("kasir-role-title");
    const eventEl = document.getElementById("kasir-event-title");
    const nextOrderEl = document.getElementById("kasir-next-order");
    const totalOrdersEl = document.getElementById("kasir-total-orders");
    const totalCashEl = document.getElementById("kasir-total-cash");

    const roleLabel = state.role === "ikhwan" ? "Kasir Ikhwan" : "Kasir Akhwat";
    if (roleTitleEl) roleTitleEl.textContent = roleLabel;
    if (eventEl) eventEl.textContent = state.config.nama_event || "Market Day";
    if (nextOrderEl) nextOrderEl.textContent = getNextOrderCode(state.orderCounter + 1);
    if (totalOrdersEl) totalOrdersEl.textContent = String(state.summary.jumlahPesanan);
    if (totalCashEl) totalCashEl.textContent = formatRupiah(state.summary.totalUang);
  }

  function getOwnConfirmedTenants() {
    return state.tenants.filter(
      (t) => t.area === state.role && !t.id.startsWith("tmp_")
    );
  }

  function renderProductMenu() {
    const container = document.getElementById("kasir-product-list");
    if (!container) return;

    state.productBtnRefs.clear();
    const visibleTenants = getOwnConfirmedTenants();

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
          )}</span></h2>
          <div class="product-grid">
            ${activeProducts
              .map((prod) => {
                const qty = state.cart[prod.id] || 0;
                return `
                  <button type="button" class="product-btn ${qty > 0 ? "in-cart" : ""}" data-add-prod="${escapeHtml(
                  prod.id
                )}" title="${escapeHtml(prod.nama)}">
                    <span class="product-qty-badge">${qty > 0 ? qty : ""}</span>
                    <span class="product-name">${highlightMatch(prod.nama, q)}</span>
                    <span class="product-foot">
                      <span class="product-price">${formatRupiah(prod.harga)}</span>
                      <span class="product-add-cue" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true">
                          <path d="M12 5v14"></path>
                          <path d="M5 12h14"></path>
                        </svg>
                        <span class="product-add-text">Tambah</span>
                      </span>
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
            <p class="product-empty-sub">Tambahkan produk untuk tenant di area ini lewat tab Kelola.</p>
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
        <span class="cart-line-name" title="${escapeHtml(prod.nama)}">${escapeHtml(prod.nama)}</span>
        <span class="cart-line-subtotal"></span>
      `;
      tenantBlock.appendChild(rowEl);
      rowRef = {
        rowEl,
        qtyEl: rowEl.querySelector(".qty-num"),
        subtotalEl: rowEl.querySelector(".cart-line-subtotal"),
        tenantId: prod.id_tenant
      };
      state.cartRowRefs.set(prod.id, rowRef);
    }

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
    const input = e.target;
    const raw = input.value;
    const caret = input.selectionStart || 0;

    let digitsBeforeCaret = 0;
    for (let i = 0; i < caret; i++) {
      if (/\d/.test(raw.charAt(i))) digitsBeforeCaret++;
    }

    const cleanDigits = raw.replace(/\D/g, "").slice(0, 9);
    const amount = cleanDigits ? parseInt(cleanDigits, 10) : 0;
    state.paymentAmount = amount;

    const formatted = cleanDigits ? formatRibuan(amount) : "";
    if (input.value !== formatted) {
      input.value = formatted;
      let newCaret = 0;
      let seenDigits = 0;
      while (newCaret < formatted.length && seenDigits < digitsBeforeCaret) {
        if (/\d/.test(formatted.charAt(newCaret))) seenDigits++;
        newCaret++;
      }
      input.setSelectionRange(newCaret, newCaret);
    }

    const clearBtn = document.getElementById("payment-clear-btn");
    if (clearBtn) clearBtn.classList.toggle("hidden", !cleanDigits);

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

  function renderQuickCashButtons(total) {
    const grid = document.getElementById("quick-cash-grid");
    if (!grid) return;

    if (total <= 0) {
      grid.innerHTML = `
        <button type="button" class="btn-quick" disabled>Uang pas</button>
        <button type="button" class="btn-quick" disabled>10.000</button>
        <button type="button" class="btn-quick" disabled>20.000</button>
        <button type="button" class="btn-quick" disabled>50.000</button>
      `;
      return;
    }

    const suggestions = computeQuickCashOptions(total);
    let html = `<button type="button" class="btn-quick" data-cash-val="${total}">Uang pas</button>`;
    suggestions.forEach((val) => {
      html += `<button type="button" class="btn-quick" data-cash-val="${val}">${formatRibuan(val)}</button>`;
    });
    grid.innerHTML = html;
  }

  function updatePaymentFeedback() {
    const changeBox = document.getElementById("change-display");
    const changeLabel = document.getElementById("change-label");
    const changeAmount = document.getElementById("change-amount");
    const largeWarn = document.getElementById("large-change-warning");
    const payBtn = document.getElementById("pay-submit-btn");
    const payReason = document.getElementById("pay-reason");

    if (!changeBox || !changeLabel || !changeAmount || !payBtn || !payReason) return;

    const total = state.cartTotal;
    const hasItems = Object.keys(state.cart).length > 0 && total >= 0;
    const bayar = state.paymentAmount;
    const payInput = document.getElementById("payment-input");
    const hasTyped = payInput ? payInput.value.trim() !== "" : bayar > 0;

    if (!hasItems) {
      changeBox.className = "change-box";
      changeLabel.textContent = "Kembalian";
      changeAmount.textContent = "Rp 0";
      if (largeWarn) largeWarn.classList.add("hidden");
      payBtn.disabled = true;
      payBtn.textContent = "Bayar";
      payReason.textContent = "Nota masih kosong";
      return;
    }

    payBtn.textContent = `Bayar ${formatRupiah(total)}`;

    if (!hasTyped) {
      changeBox.className = "change-box kurang";
      changeLabel.textContent = "Kurang";
      changeAmount.textContent = formatRupiah(total);
      if (largeWarn) largeWarn.classList.add("hidden");
      payBtn.disabled = true;
      payReason.textContent = "Masukkan nominal uang diterima";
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
      payBtn.disabled = false;
      payReason.textContent = "";
    }
  }

  // ==========================================================================
  // BAYAR (OPTIMISTIC UI + ANTREAN SEKUENSIAL)
  // ==========================================================================

  function handlePayClick() {
    const payBtn = document.getElementById("pay-submit-btn");
    if (!payBtn || payBtn.disabled) return;

    const items = getCartItemsDetailed();
    if (items.length === 0) return;

    const total = state.cartTotal;
    const bayar = state.paymentAmount;
    if (!isFinite(bayar) || bayar < total) return;

    payBtn.disabled = true;

    state.orderCounter += 1;
    const noPesanan = getNextOrderCode(state.orderCounter);
    const kembalian = bayar - total;
    const nowTime = new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });

    const localTx = {
      no_pesanan: noPesanan,
      waktu: nowTime,
      kasir: state.role,
      total: total,
      bayar: bayar,
      kembalian: kembalian,
      status: "aktif",
      items: items,
      sendStatus: "mengirim",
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
      no_pesanan: noPesanan,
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
      if (txRef) {
        txRef.sendStatus = "mengirim";
        txRef.errorMsg = "";
        renderRecentOrders();
      }

      try {
        const res = await api("saveTransaction", job);
        if (txRef) {
          txRef.sendStatus = "terkirim";
          txRef.errorMsg = "";
          if (res && res.transaksi) {
            txRef.waktu = res.transaksi.waktu || txRef.waktu;
            txRef.total = res.transaksi.total;
            txRef.kembalian = res.transaksi.kembalian;
            txRef.items = res.transaksi.items || txRef.items;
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
        if (errMsg.indexOf("Produk sudah dihapus") !== -1) {
          showToast(errMsg, "error");
          refreshMasterFromServer();
        } else {
          showToast(
            `Pesanan ${job.no_pesanan} gagal dikirim. Periksa koneksi lalu kirim ulang.`,
            "error"
          );
        }
      }

      renderRecentOrders();
      updateQueueBadge();
    }

    state.isSendingQueue = false;
    updateQueueBadge();
  }

  async function refreshMasterFromServer() {
    try {
      const data = await api("bootstrap");
      if (data && Array.isArray(data.tenants) && Array.isArray(data.products)) {
        state.tenants = data.tenants;
        state.products = data.products;
        rebuildMasterMaps();
        Object.keys(state.cart).forEach((pid) => {
          if (!state.productMap.has(pid)) delete state.cart[pid];
        });
        renderProductMenu();
        renderCartFull();
        if (state.activeTab === "kelola") renderManageTab();
      }
    } catch (ignore) {}
  }

  function retryTransaction(noPesanan) {
    const tx = state.recentTransactions.find((t) => t.no_pesanan === noPesanan);
    if (!tx || tx.sendStatus === "mengirim") return;
    if (state.queue.some((q) => q.no_pesanan === noPesanan)) return;

    tx.sendStatus = "mengirim";
    tx.errorMsg = "";
    renderRecentOrders();

    state.queue.push({
      no_pesanan: tx.no_pesanan,
      bayar: tx.bayar,
      items: tx.items.map((it) => ({
        id_produk: it.id_produk,
        qty: it.qty
      }))
    });
    processQueue();
  }

  function updateQueueBadge() {
    const badge = document.getElementById("queue-pending-badge");
    if (!badge) return;
    const hasSending = state.recentTransactions.some((t) => t.sendStatus === "mengirim");
    badge.classList.toggle("hidden", !hasSending && !state.isSendingQueue);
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

        const batalBadge =
          tx.status === "batal" ? '<span class="status-badge status-batal">Batal</span>' : "";

        return `
          <div class="recent-order-row">
            <div class="recent-order-main">
              <div class="recent-order-id">
                <strong class="recent-order-no">${escapeHtml(tx.no_pesanan)}</strong>
                <span class="recent-order-time">${escapeHtml(tx.waktu || "-")}</span>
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

  function openOrderSummaryModal(tx) {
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

    const bodyHtml = `
      <div class="receipt-meta">
        <div class="receipt-line"><span>Waktu</span><span>${escapeHtml(tx.waktu)}</span></div>
        <div class="receipt-line"><span>Kasir</span><span>${tx.kasir === "ikhwan" ? "Ikhwan" : "Akhwat"}</span></div>
        <div class="receipt-line"><span>Status</span><span class="status-badge ${
          tx.status === "batal" ? "status-batal" : "status-aktif"
        }">${tx.status === "batal" ? "Batal" : "Aktif"}</span></div>
      </div>
      ${groupedHtml || '<p class="empty-state">Tidak ada rincian item.</p>'}
      <div class="receipt-total">
        <div class="receipt-line"><strong>Total</strong><strong>${formatRupiah(tx.total)}</strong></div>
        <div class="receipt-line"><span>Bayar</span><span>${formatRupiah(tx.bayar)}</span></div>
        <div class="receipt-line"><span>Kembalian</span><span>${formatRupiah(tx.kembalian)}</span></div>
      </div>
    `;

    openModal({
      title: `Ringkasan ${tx.no_pesanan}`,
      bodyHtml,
      footerButtons: [
        { label: "Cetak", className: "btn btn-outline", onClick: () => window.print() },
        { label: "Tutup", className: "btn btn-primary", isPrimary: true, onClick: () => closeModal() }
      ]
    });
  }

  // ==========================================================================
  // KELOLA TENANT & PRODUK (DAFTAR BERTINGKAT SEDERHANA, OPTIMISTIC UI)
  // ==========================================================================

  function renderManageTab() {
    const container = document.getElementById("kasir-manage-container");
    if (!container) return;

    const ownTenants = state.tenants.filter(
      (t) => t.area === state.role
    );
    const ownTenantIds = new Set(ownTenants.map((t) => t.id));
    const ownProductCount = state.products.filter((p) => ownTenantIds.has(p.id_tenant)).length;
    const areaLabel = state.role === "ikhwan" ? "Ikhwan" : "Akhwat";

    if (ownTenants.length === 0) {
      container.innerHTML = `
        <div class="panel manage-panel">
          <div class="manage-header-bar">
            <div class="manage-header-copy">
              <h2 class="manage-header-title">Tenant dan produk</h2>
              <p class="manage-header-sub">Area ${areaLabel} · belum ada tenant</p>
            </div>
            <button type="button" id="kasir-add-tenant-btn" class="btn btn-primary btn-sm">+ Tambah tenant</button>
          </div>
          <div class="empty-state-cta">
            <p style="margin:0;">Tambahkan tenant pertama untuk mulai berjualan di area ini.</p>
            <button type="button" id="kasir-empty-add-tenant-btn" class="btn btn-primary">+ Tambah tenant</button>
          </div>
        </div>
      `;
      const addEmpty = document.getElementById("kasir-empty-add-tenant-btn");
      const addTop = document.getElementById("kasir-add-tenant-btn");
      if (addEmpty) addEmpty.addEventListener("click", () => openTenantFormModal(null));
      if (addTop) addTop.addEventListener("click", () => openTenantFormModal(null));
      return;
    }

    const listHtml = ownTenants
      .map((tenant) => {
        const isSavingTenant = tenant.id.startsWith("tmp_");
        const tenantProducts = state.products.filter(
          (p) => p.id_tenant === tenant.id
        );

        const prodRowsHtml = tenantProducts
          .map((p) => {
            const isSavingProd = p.id.startsWith("tmp_");
            return `
              <div class="manage-prod-row">
                <div class="manage-prod-main">
                  <span class="manage-prod-name">${escapeHtml(p.nama)}${
              isSavingProd ? ' <span class="text-muted" style="font-size:13px;">(Menyimpan...)</span>' : ""
            }</span>
                  <span class="manage-prod-price">${formatRupiah(p.harga)}</span>
                </div>
                <div class="manage-row-actions">
                  <button type="button" class="btn-text-action" data-k-edit-prod="${escapeHtml(p.id)}">Edit</button>
                  <button type="button" class="btn-text-action text-danger" data-k-del-prod="${escapeHtml(p.id)}">Hapus</button>
                </div>
              </div>
            `;
          })
          .join("");

        return `
          <div class="manage-tenant-block">
            <div class="manage-tenant-row">
              <div class="manage-tenant-name-wrap">
                <span class="manage-tenant-name">${escapeHtml(tenant.nama)}${
          isSavingTenant ? ' <span class="text-muted" style="font-size:13px;">(Menyimpan...)</span>' : ""
        }</span>
                <span class="manage-area-tag area-${escapeHtml(tenant.area)}">${tenant.area === "ikhwan" ? "Ikhwan" : "Akhwat"}</span>
                <span class="manage-tenant-meta">${tenantProducts.length} produk</span>
              </div>
              <div class="manage-row-actions">
                <button type="button" class="btn-text-action" data-k-edit-tenant="${escapeHtml(tenant.id)}">Edit</button>
                <button type="button" class="btn-text-action text-danger" data-k-del-tenant="${escapeHtml(tenant.id)}">Hapus</button>
              </div>
            </div>
            <div class="manage-prod-list">
              ${prodRowsHtml || '<p class="manage-empty">Belum ada produk. Tambahkan produk pertama.</p>'}
              <div class="manage-add-prod-row">
                <button type="button" class="btn-text-action text-aksen" data-k-add-prod="${escapeHtml(
                  tenant.id
                )}">+ Tambah produk</button>
              </div>
            </div>
          </div>
        `;
      })
      .join("");

    container.innerHTML = `
      <div class="panel manage-panel">
        <div class="manage-header-bar">
          <div class="manage-header-copy">
            <h2 class="manage-header-title">Tenant dan produk</h2>
            <p class="manage-header-sub">Area ${areaLabel} · ${ownTenants.length} tenant · ${ownProductCount} produk</p>
          </div>
          <button type="button" id="kasir-add-tenant-btn" class="btn btn-primary btn-sm">+ Tambah tenant</button>
        </div>
        <div>${listHtml}</div>
      </div>
    `;

    const addTop = document.getElementById("kasir-add-tenant-btn");
    if (addTop) addTop.addEventListener("click", () => openTenantFormModal(null));

    container.querySelectorAll("[data-k-edit-tenant]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tenant = state.tenantMap.get(btn.dataset.kEditTenant);
        if (tenant) openTenantFormModal(tenant);
      });
    });

    container.querySelectorAll("[data-k-del-tenant]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tenant = state.tenantMap.get(btn.dataset.kDelTenant);
        if (tenant) handleDeleteTenantClick(tenant);
      });
    });

    container.querySelectorAll("[data-k-add-prod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tenant = state.tenantMap.get(btn.dataset.kAddProd);
        if (tenant) openProductFormModal(null, tenant);
      });
    });

    container.querySelectorAll("[data-k-edit-prod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const prod = state.productMap.get(btn.dataset.kEditProd);
        if (prod) {
          const tenant = state.tenantMap.get(prod.id_tenant);
          openProductFormModal(prod, tenant);
        }
      });
    });

    container.querySelectorAll("[data-k-del-prod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const prod = state.productMap.get(btn.dataset.kDelProd);
        if (prod) handleDeleteProductClick(prod);
      });
    });
  }

  function refreshMasterViews() {
    rebuildMasterMaps();
    renderProductMenu();
    if (state.activeTab === "kelola") {
      renderManageTab();
    }
  }

  function openTenantFormModal(tenant) {
    const isEdit = Boolean(tenant);
    openModal({
      title: isEdit ? "Edit tenant" : "Tambah tenant",
      bodyHtml: `
        <div class="form-group">
          <label for="k-tenant-nama" class="form-label">Nama tenant</label>
          <input type="text" id="k-tenant-nama" class="form-control" maxlength="80" value="${escapeHtml(
            isEdit ? tenant.nama : ""
          )}" placeholder="Contoh: Kedai Ikhwan Jaya" />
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
                if (t) t.nama = nama;
                refreshMasterViews();
              };
              applyEdit();
              showToast("Tersimpan", "success");
              MasterSync.enqueue({
                action: "saveTenant",
                payload: { id: targetId, nama, area: state.role },
                errorMessage: "Gagal menyimpan tenant. Periksa koneksi lalu coba lagi.",
                onSuccess: (res) => {
                  if (res && res.tenant) {
                    const t = state.tenantMap.get(res.tenant.id);
                    if (t) Object.assign(t, res.tenant);
                    refreshMasterViews();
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
              const newTenant = { id: tmpId, nama, area: state.role };
              const applyAdd = () => {
                if (!state.tenants.some((t) => t.id === tmpId)) {
                  state.tenants.push({ ...newTenant });
                }
                refreshMasterViews();
              };
              applyAdd();
              showToast("Tersimpan", "success");
              MasterSync.enqueue({
                action: "saveTenant",
                tempId: tmpId,
                payload: { id: "", nama, area: state.role },
                errorMessage: "Gagal menambah tenant. Periksa koneksi lalu coba lagi.",
                onSuccess: (res) => {
                  if (res && res.tenant) {
                    const idx = state.tenants.findIndex((t) => t.id === tmpId);
                    if (idx !== -1) state.tenants[idx] = res.tenant;
                    state.products.forEach((p) => {
                      if (p.id_tenant === tmpId) p.id_tenant = res.tenant.id;
                    });
                    refreshMasterViews();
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
          <input type="number" id="k-prod-harga" class="form-control" min="0" step="500" value="${
            isEdit ? prod.harga : ""
          }" placeholder="Contoh: 5000" />
          <p class="form-hint">Isi angka tanpa titik. Contoh: 5000.</p>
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
            const harga = Number(document.getElementById("k-prod-harga").value);

            if (!nama) {
              showToast("Nama produk wajib diisi.", "error");
              return;
            }
            if (!isFinite(harga) || Math.floor(harga) !== harga || harga < 0) {
              showToast("Harga harus bilangan bulat Rp >= 0.", "error");
              return;
            }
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
                  if (res && res.product) {
                    const p = state.productMap.get(res.product.id);
                    if (p) Object.assign(p, res.product);
                    refreshMasterViews();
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
              const newProd = { id: tmpId, id_tenant: idTenant, nama, harga };
              const applyAdd = () => {
                const resolvedTid = MasterSync.resolveId(idTenant);
                if (!state.products.some((p) => p.id === tmpId)) {
                  state.products.push({ ...newProd, id_tenant: resolvedTid });
                }
                refreshMasterViews();
              };
              applyAdd();
              showToast("Tersimpan", "success");
              MasterSync.enqueue({
                action: "saveProduct",
                tempId: tmpId,
                payload: { id: "", id_tenant: idTenant, nama, harga },
                errorMessage: "Gagal menambah produk. Periksa koneksi lalu coba lagi.",
                onSuccess: (res) => {
                  if (res && res.product) {
                    const idx = state.products.findIndex((p) => p.id === tmpId);
                    if (idx !== -1) state.products[idx] = res.product;
                    refreshMasterViews();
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
  }

  function handleDeleteProductClick(prod) {
    openDeleteProductConfirm({
      product: prod,
      onConfirm: () => {
        const snapshotProducts = state.products.map((p) => ({ ...p }));
        const targetId = prod.id;
        const removeOptimistic = () => {
          state.products = state.products.filter((p) => p.id !== targetId);
          delete state.cart[targetId];
          refreshMasterViews();
          renderCartFull();
        };
        const restoreSnapshot = () => {
          state.products = snapshotProducts;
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
          renderCartFull();
        };

        const restoreSnapshot = () => {
          state.tenants = snapshotTenants;
          state.products = snapshotProducts;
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
