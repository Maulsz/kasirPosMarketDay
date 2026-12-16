/**
 * Modul Halaman Kasir (Kasir Ikhwan & Kasir Akhwat).
 * - Interaksi menu, keranjang, dan kembalian berjalan 100% di browser.
 * - Optimistic UI: klik Bayar langsung mereset form & menaikkan nomor pesanan.
 * - Pengiriman ke server berjalan berurutan (antrean satu per satu).
 */

const KasirView = (() => {
  let state = {
    role: "",
    config: { nama_event: "Market Day", kasir_lihat_semua_tenant: "ya" },
    tenants: [],
    products: [],
    cart: {}, // { [id_produk]: qty }
    orderCounter: 0,
    summary: { jumlahPesanan: 0, totalUang: 0 },
    recentTransactions: [], // maks 10 ditampilkan
    queue: [], // antrean item { no_pesanan, bayar, items }
    isSendingQueue: false,
    searchQuery: "",
    activeTab: "transaksi",
    initializedEvents: false
  };

  function init(bootstrapData) {
    state.role = bootstrapData.role || "";
    state.config = bootstrapData.config || { nama_event: "Market Day", kasir_lihat_semua_tenant: "ya" };
    state.tenants = Array.isArray(bootstrapData.tenants) ? bootstrapData.tenants : [];
    state.products = Array.isArray(bootstrapData.products) ? bootstrapData.products : [];
    state.orderCounter = Number(bootstrapData.lastOrderNumber) || 0;
    state.summary = bootstrapData.cashierSummary || { jumlahPesanan: 0, totalUang: 0 };
    state.cart = {};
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

    if (!state.initializedEvents) {
      bindEvents();
      state.initializedEvents = true;
    }

    const searchInput = document.getElementById("kasir-search-input");
    if (searchInput) searchInput.value = "";
    const payInput = document.getElementById("payment-input");
    if (payInput) payInput.value = "";

    switchTab("transaksi");
    renderAll();
  }

  function reset() {
    state.role = "";
    state.tenants = [];
    state.products = [];
    state.cart = {};
    state.orderCounter = 0;
    state.summary = { jumlahPesanan: 0, totalUang: 0 };
    state.recentTransactions = [];
    state.queue = [];
    state.isSendingQueue = false;
  }

  /**
   * Dipakai oleh beforeunload dan logout untuk mengecek antrean yang belum aman.
   */
  function hasPendingOrFailedQueue() {
    return state.recentTransactions.some(
      (tx) => tx.sendStatus === "mengirim" || tx.sendStatus === "gagal"
    );
  }

  function bindEvents() {
    // Navigasi tab kasir
    document.querySelectorAll("[data-kasir-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTab(btn.dataset.kasirTab);
      });
    });

    // Pencarian menu
    const searchInput = document.getElementById("kasir-search-input");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        state.searchQuery = e.target.value.trim().toLowerCase();
        renderProductMenu();
      });
    }

    // Kosongkan keranjang
    const clearBtn = document.getElementById("cart-clear-btn");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        if (Object.keys(state.cart).length === 0) return;
        state.cart = {};
        const payInput = document.getElementById("payment-input");
        if (payInput) payInput.value = "";
        renderProductMenu();
        renderCart();
      });
    }

    // Input uang diterima
    const payInput = document.getElementById("payment-input");
    if (payInput) {
      payInput.addEventListener("input", updatePaymentFeedback);
    }

    // Tombol nominal cepat
    document.querySelectorAll("[data-cash]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const total = calculateCartTotal();
        const val = btn.dataset.cash;
        const input = document.getElementById("payment-input");
        if (!input) return;
        if (val === "exact") {
          input.value = total > 0 ? String(total) : "";
        } else {
          input.value = val;
        }
        updatePaymentFeedback();
      });
    });

    // Tombol Bayar
    const payBtn = document.getElementById("pay-submit-btn");
    if (payBtn) {
      payBtn.addEventListener("click", handlePayClick);
    }

    // Bilah cepat mobile untuk gulir ke keranjang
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

    if (tabName === "kelola") {
      renderManageTab();
    }
  }

  function getNextOrderCode(num) {
    const prefix = state.role === "ikhwan" ? "IKH-" : "AKH-";
    return prefix + String(num).padStart(3, "0");
  }

  function renderAll() {
    renderHeaderAndStats();
    renderProductMenu();
    renderCart();
    renderRecentOrders();
    if (state.activeTab === "kelola") {
      renderManageTab();
    }
  }

  function renderHeaderAndStats() {
    const eventEl = document.getElementById("kasir-event-title");
    const roleBadge = document.getElementById("kasir-role-badge");
    const summaryInline = document.getElementById("kasir-summary-badge");
    const nextOrderEl = document.getElementById("kasir-next-order");
    const totalOrdersEl = document.getElementById("kasir-total-orders");
    const totalCashEl = document.getElementById("kasir-total-cash");

    const roleLabel = state.role === "ikhwan" ? "Kasir Ikhwan" : "Kasir Akhwat";
    if (eventEl) eventEl.textContent = state.config.nama_event || "Market Day";
    if (roleBadge) roleBadge.textContent = roleLabel;
    if (summaryInline) {
      summaryInline.textContent = `${state.summary.jumlahPesanan} pesanan • ${formatRupiah(
        state.summary.totalUang
      )}`;
    }
    if (nextOrderEl) nextOrderEl.textContent = getNextOrderCode(state.orderCounter + 1);
    if (totalOrdersEl) totalOrdersEl.textContent = String(state.summary.jumlahPesanan);
    if (totalCashEl) totalCashEl.textContent = formatRupiah(state.summary.totalUang);
  }

  function getVisibleActiveTenants() {
    const lihatSemua =
      String(state.config.kasir_lihat_semua_tenant || "ya").toLowerCase() === "ya";
    return state.tenants.filter((t) => {
      if (t.status !== "aktif") return false;
      return lihatSemua ? true : t.area === state.role;
    });
  }

  function renderProductMenu() {
    const container = document.getElementById("kasir-product-list");
    if (!container) return;

    const visibleTenants = getVisibleActiveTenants();
    if (visibleTenants.length === 0) {
      container.innerHTML =
        '<div class="card"><p class="empty-state">Belum ada tenant aktif yang tersedia. Tambahkan di tab "Kelola Tenant &amp; Produk".</p></div>';
      return;
    }

    const q = state.searchQuery;
    let html = "";
    let matchCount = 0;

    visibleTenants.forEach((tenant) => {
      const tenantMatches = q && tenant.nama.toLowerCase().includes(q);
      const activeProducts = state.products.filter((p) => {
        if (p.id_tenant !== tenant.id || p.status !== "aktif") return false;
        if (!q || tenantMatches) return true;
        return p.nama.toLowerCase().includes(q);
      });

      if (activeProducts.length === 0) return;
      matchCount += activeProducts.length;

      const areaLabel = tenant.area === "ikhwan" ? "Ikhwan" : "Akhwat";
      html += `
        <div class="tenant-group">
          <div class="tenant-group-header">
            <h3 class="tenant-group-title">${escapeHtml(tenant.nama)}</h3>
            <span class="badge ${tenant.area === "ikhwan" ? "badge-primary" : "badge-success"}">${areaLabel}</span>
          </div>
          <div class="product-grid">
            ${activeProducts
              .map((prod) => {
                const qty = state.cart[prod.id] || 0;
                return `
                  <button type="button" class="product-btn ${qty > 0 ? "in-cart" : ""}" data-add-prod="${escapeHtml(
                  prod.id
                )}">
                    ${qty > 0 ? `<span class="product-qty-badge">${qty}</span>` : ""}
                    <span class="product-name">${escapeHtml(prod.nama)}</span>
                    <span class="product-price">${formatRupiah(prod.harga)}</span>
                  </button>
                `;
              })
              .join("")}
          </div>
        </div>
      `;
    });

    if (matchCount === 0) {
      container.innerHTML =
        '<div class="card"><p class="empty-state">Tidak ada produk yang cocok dengan pencarian Anda.</p></div>';
      return;
    }

    container.innerHTML = html;
    container.querySelectorAll("[data-add-prod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        addToCart(btn.dataset.addProd, 1);
      });
    });
  }

  function addToCart(productId, delta) {
    const current = state.cart[productId] || 0;
    const next = current + delta;
    if (next <= 0) {
      delete state.cart[productId];
    } else {
      state.cart[productId] = next;
    }
    renderProductMenu();
    renderCart();
  }

  function getCartItemsDetailed() {
    const prodMap = {};
    state.products.forEach((p) => {
      prodMap[p.id] = p;
    });

    const items = [];
    Object.keys(state.cart).forEach((pid) => {
      const qty = state.cart[pid];
      const prod = prodMap[pid];
      if (prod && qty > 0) {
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

  function calculateCartTotal() {
    return getCartItemsDetailed().reduce((sum, item) => sum + item.subtotal, 0);
  }

  function renderCart() {
    const listEl = document.getElementById("cart-items-list");
    const totalEl = document.getElementById("cart-total-display");
    const mobileBar = document.getElementById("mobile-cart-bar");
    const mobileCount = document.getElementById("mobile-cart-count");
    const mobileTotal = document.getElementById("mobile-cart-total");

    const items = getCartItemsDetailed();
    const total = items.reduce((sum, it) => sum + it.subtotal, 0);
    const totalQty = items.reduce((sum, it) => sum + it.qty, 0);

    if (totalEl) totalEl.textContent = formatRupiah(total);

    if (mobileBar) {
      if (totalQty > 0 && state.activeTab === "transaksi") {
        mobileBar.classList.remove("hidden");
        if (mobileCount) mobileCount.textContent = `${totalQty} item di keranjang`;
        if (mobileTotal) mobileTotal.textContent = formatRupiah(total);
      } else {
        mobileBar.classList.add("hidden");
      }
    }

    if (!listEl) return;
    if (items.length === 0) {
      listEl.innerHTML =
        '<p class="empty-state">Ketuk produk di sebelah kiri untuk menambahkan ke pesanan.</p>';
      updatePaymentFeedback();
      return;
    }

    listEl.innerHTML = items
      .map(
        (item) => `
        <div class="cart-item">
          <div class="cart-item-info">
            <div class="cart-item-name">${escapeHtml(item.nama_produk)}</div>
            <div class="cart-item-sub">${formatRupiah(item.harga)} &times; ${item.qty} = <strong>${formatRupiah(
          item.subtotal
        )}</strong></div>
          </div>
          <div class="cart-item-actions">
            <button type="button" class="qty-btn" data-cart-dec="${escapeHtml(item.id_produk)}" aria-label="Kurangi">-</button>
            <span class="qty-num">${item.qty}</span>
            <button type="button" class="qty-btn" data-cart-inc="${escapeHtml(item.id_produk)}" aria-label="Tambah">+</button>
            <button type="button" class="btn-remove-item" data-cart-del="${escapeHtml(item.id_produk)}" aria-label="Hapus item">&times;</button>
          </div>
        </div>
      `
      )
      .join("");

    listEl.querySelectorAll("[data-cart-dec]").forEach((btn) => {
      btn.addEventListener("click", () => addToCart(btn.dataset.cartDec, -1));
    });
    listEl.querySelectorAll("[data-cart-inc]").forEach((btn) => {
      btn.addEventListener("click", () => addToCart(btn.dataset.cartInc, 1));
    });
    listEl.querySelectorAll("[data-cart-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        delete state.cart[btn.dataset.cartDel];
        renderProductMenu();
        renderCart();
      });
    });

    updatePaymentFeedback();
  }

  function updatePaymentFeedback() {
    const payInput = document.getElementById("payment-input");
    const changeBox = document.getElementById("change-display");
    const payBtn = document.getElementById("pay-submit-btn");

    const items = getCartItemsDetailed();
    const total = items.reduce((sum, it) => sum + it.subtotal, 0);
    const rawVal = payInput ? payInput.value.trim() : "";
    const bayar = rawVal === "" ? 0 : Math.floor(Number(rawVal));

    if (!changeBox || !payBtn) return;

    if (items.length === 0) {
      changeBox.className = "change-box";
      changeBox.innerHTML = "<span>Kembalian:</span><strong>Rp 0</strong>";
      payBtn.disabled = true;
      return;
    }

    if (rawVal === "" || !isFinite(bayar) || bayar < 0 || Number(rawVal) !== bayar) {
      changeBox.className = "change-box kurang";
      changeBox.innerHTML = `<span>Belum bayar:</span><strong>Kurang ${formatRupiah(total)}</strong>`;
      payBtn.disabled = true;
      return;
    }

    const diff = bayar - total;
    if (diff < 0) {
      changeBox.className = "change-box kurang";
      changeBox.innerHTML = `<span>Status Bayar:</span><strong>Kurang ${formatRupiah(Math.abs(diff))}</strong>`;
      payBtn.disabled = true;
    } else {
      changeBox.className = "change-box cukup";
      changeBox.innerHTML = `<span>Kembalian:</span><strong>${formatRupiah(diff)}</strong>`;
      payBtn.disabled = false;
    }
  }

  /**
   * OPTIMISTIC UI:
   * 1. Nonaktifkan tombol Bayar sejenak agar tidak double-klik.
   * 2. Hitung nomor pesanan baru, simpan ke daftar Pesanan Terakhir status "Mengirim...".
   * 3. Reset keranjang & input bayar langsung agar kasir siap layani pembeli berikutnya.
   * 4. Masukkan ke antrean pengiriman sekuensial ke server.
   */
  function handlePayClick() {
    const payBtn = document.getElementById("pay-submit-btn");
    const payInput = document.getElementById("payment-input");
    if (!payBtn || payBtn.disabled) return;

    const items = getCartItemsDetailed();
    if (items.length === 0) return;

    const total = items.reduce((sum, it) => sum + it.subtotal, 0);
    const bayar = Math.floor(Number(payInput.value));
    if (!isFinite(bayar) || bayar < total) return;

    // Cegah double klik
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

    // Reset layar kasir seketika (Optimistic UI)
    state.cart = {};
    if (payInput) payInput.value = "";
    renderHeaderAndStats();
    renderProductMenu();
    renderCart();
    renderRecentOrders();

    showToast(
      `${noPesanan} dicatat! Kembalian: ${formatRupiah(kembalian)}`,
      "success",
      3000
    );

    // Masukkan ke antrean pengiriman berurutan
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

  /**
   * Memproses antrean transaksi satu per satu secara berurutan.
   */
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
          txRef.errorMsg = err.message || "Gagal mengirim ke server.";
        }
        showToast(
          `Gagal kirim ${job.no_pesanan}: ${err.message || "Coba kirim ulang"}`,
          "error",
          4500
        );
      }

      renderRecentOrders();
      updateQueueBadge();
    }

    state.isSendingQueue = false;
    updateQueueBadge();
  }

  function retryTransaction(noPesanan) {
    const tx = state.recentTransactions.find((t) => t.no_pesanan === noPesanan);
    if (!tx || tx.sendStatus === "mengirim") return;

    const alreadyInQueue = state.queue.some((q) => q.no_pesanan === noPesanan);
    if (alreadyInQueue) return;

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
      listEl.innerHTML = '<p class="empty-state">Belum ada pesanan pada sesi ini.</p>';
      return;
    }

    listEl.innerHTML = state.recentTransactions
      .map((tx) => {
        let statusBadge = "";
        if (tx.sendStatus === "mengirim") {
          statusBadge = '<span class="badge badge-warning">Mengirim...</span>';
        } else if (tx.sendStatus === "gagal") {
          statusBadge = '<span class="badge badge-danger">Gagal</span>';
        } else {
          statusBadge = '<span class="badge badge-success">Terkirim &#10003;</span>';
        }

        const cancelledTag =
          tx.status === "batal" ? ' <span class="badge badge-muted">Batal</span>' : "";

        return `
          <div class="recent-order-item">
            <div class="recent-order-top">
              <div>
                <strong>${escapeHtml(tx.no_pesanan)}</strong>${cancelledTag}
                <div class="text-muted" style="font-size:0.8rem">${escapeHtml(tx.waktu)} &bull; ${formatRupiah(
          tx.total
        )}</div>
              </div>
              <div>${statusBadge}</div>
            </div>
            ${
              tx.sendStatus === "gagal" && tx.errorMsg
                ? `<div class="text-danger" style="font-size:0.8rem">${escapeHtml(tx.errorMsg)}</div>`
                : ""
            }
            <div class="recent-order-actions">
              <button type="button" class="btn btn-outline btn-sm" data-view-summary="${escapeHtml(
                tx.no_pesanan
              )}">
                Lihat Ringkasan
              </button>
              ${
                tx.sendStatus === "gagal"
                  ? `<button type="button" class="btn btn-danger btn-sm" data-retry-tx="${escapeHtml(
                      tx.no_pesanan
                    )}">Kirim ulang</button>`
                  : ""
              }
            </div>
          </div>
        `;
      })
      .join("");

    listEl.querySelectorAll("[data-view-summary]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tx = state.recentTransactions.find((t) => t.no_pesanan === btn.dataset.viewSummary);
        if (tx) openOrderSummaryModal(tx);
      });
    });

    listEl.querySelectorAll("[data-retry-tx]").forEach((btn) => {
      btn.addEventListener("click", () => retryTransaction(btn.dataset.retryTx));
    });
  }

  /**
   * Menampilkan ringkasan pesanan per tenant agar kasir mudah menyampaikan ke tenant.
   */
  function openOrderSummaryModal(tx) {
    const tenantNames = {};
    state.tenants.forEach((t) => {
      tenantNames[t.id] = t.nama;
    });

    // Kelompokkan item berdasarkan tenant
    const grouped = {};
    (tx.items || []).forEach((it) => {
      const tid = it.id_tenant || "LAINNYA";
      if (!grouped[tid]) grouped[tid] = [];
      grouped[tid].push(it);
    });

    let groupedHtml = "";
    Object.keys(grouped).forEach((tid) => {
      const tName = tenantNames[tid] || tid;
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
      <div style="margin-bottom:12px;">
        <div><strong>No. Pesanan:</strong> ${escapeHtml(tx.no_pesanan)}</div>
        <div class="text-muted" style="font-size:0.85rem">Waktu: ${escapeHtml(tx.waktu)}</div>
      </div>
      ${groupedHtml || '<p class="empty-state">Tidak ada rincian item.</p>'}
      <div style="border-top:1px solid var(--border); padding-top:10px; margin-top:10px;">
        <div class="receipt-line"><strong>Total</strong><strong>${formatRupiah(tx.total)}</strong></div>
        <div class="receipt-line"><span>Bayar</span><span>${formatRupiah(tx.bayar)}</span></div>
        <div class="receipt-line"><span>Kembalian</span><span>${formatRupiah(tx.kembalian)}</span></div>
      </div>
    `;

    openModal({
      title: `Ringkasan Pesanan ${tx.no_pesanan}`,
      bodyHtml,
      footerButtons: [
        {
          label: "Cetak",
          className: "btn btn-outline",
          onClick: () => window.print()
        },
        {
          label: "Tutup",
          className: "btn btn-primary",
          onClick: closeModal
        }
      ]
    });
  }

  // ========================================================================
  // TAB KELOLA TENANT & PRODUK (KHUSUS AREA KASIR SENDIRI, TANPA HAPUS)
  // ========================================================================

  function renderManageTab() {
    const container = document.getElementById("kasir-manage-container");
    if (!container) return;

    const areaLabel = state.role === "ikhwan" ? "Ikhwan" : "Akhwat";
    const ownTenants = state.tenants.filter((t) => t.area === state.role);
    const ownTenantIds = {};
    ownTenants.forEach((t) => {
      ownTenantIds[t.id] = t.nama;
    });
    const ownProducts = state.products.filter((p) => ownTenantIds[p.id_tenant]);

    container.innerHTML = `
      <div class="alert alert-info">
        Anda login sebagai <strong>Kasir ${areaLabel}</strong>. Anda hanya dapat menambah, mengedit, dan menonaktifkan/mengaktifkan tenant serta produk untuk area <strong>${areaLabel}</strong>. Data tidak dihapus permanen agar riwayat transaksi tetap aman.
      </div>

      <div class="two-col-grid">
        <div class="card">
          <div class="card-header">
            <h3>Tenant Area ${areaLabel}</h3>
            <button type="button" id="kasir-add-tenant-btn" class="btn btn-primary btn-sm">+ Tambah Tenant</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Nama Tenant</th>
                  <th>Status</th>
                  <th class="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${
                  ownTenants.length === 0
                    ? '<tr><td colspan="3" class="empty-state">Belum ada tenant di area ini.</td></tr>'
                    : ownTenants
                        .map(
                          (t) => `
                        <tr>
                          <td><strong>${escapeHtml(t.nama)}</strong><div class="text-muted" style="font-size:0.78rem">${escapeHtml(t.id)}</div></td>
                          <td><span class="badge ${t.status === "aktif" ? "badge-success" : "badge-muted"}">${escapeHtml(
                            t.status
                          )}</span></td>
                          <td class="text-right">
                            <div class="btn-group" style="justify-content:flex-end;">
                              <button type="button" class="btn btn-outline btn-sm" data-k-edit-tenant="${escapeHtml(
                                t.id
                              )}">Edit</button>
                              <button type="button" class="btn btn-outline btn-sm" data-k-toggle-tenant="${escapeHtml(
                                t.id
                              )}">${t.status === "aktif" ? "Nonaktifkan" : "Aktifkan"}</button>
                            </div>
                          </td>
                        </tr>
                      `
                        )
                        .join("")
                }
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3>Produk Area ${areaLabel}</h3>
            <button type="button" id="kasir-add-prod-btn" class="btn btn-primary btn-sm" ${
              ownTenants.length === 0 ? "disabled" : ""
            }>+ Tambah Produk</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Produk</th>
                  <th>Harga</th>
                  <th>Status</th>
                  <th class="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${
                  ownProducts.length === 0
                    ? '<tr><td colspan="4" class="empty-state">Belum ada produk di area ini.</td></tr>'
                    : ownProducts
                        .map(
                          (p) => `
                        <tr>
                          <td>
                            <strong>${escapeHtml(p.nama)}</strong>
                            <div class="text-muted" style="font-size:0.78rem">${escapeHtml(
                              ownTenantIds[p.id_tenant] || p.id_tenant
                            )}</div>
                          </td>
                          <td>${formatRupiah(p.harga)}</td>
                          <td><span class="badge ${p.status === "aktif" ? "badge-success" : "badge-muted"}">${escapeHtml(
                            p.status
                          )}</span></td>
                          <td class="text-right">
                            <div class="btn-group" style="justify-content:flex-end;">
                              <button type="button" class="btn btn-outline btn-sm" data-k-edit-prod="${escapeHtml(
                                p.id
                              )}">Edit</button>
                              <button type="button" class="btn btn-outline btn-sm" data-k-toggle-prod="${escapeHtml(
                                p.id
                              )}">${p.status === "aktif" ? "Nonaktifkan" : "Aktifkan"}</button>
                            </div>
                          </td>
                        </tr>
                      `
                        )
                        .join("")
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    const addTenantBtn = document.getElementById("kasir-add-tenant-btn");
    if (addTenantBtn) addTenantBtn.addEventListener("click", () => openTenantFormModal(null));

    const addProdBtn = document.getElementById("kasir-add-prod-btn");
    if (addProdBtn) addProdBtn.addEventListener("click", () => openProductFormModal(null, ownTenants));

    container.querySelectorAll("[data-k-edit-tenant]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tenant = ownTenants.find((t) => t.id === btn.dataset.kEditTenant);
        if (tenant) openTenantFormModal(tenant);
      });
    });

    container.querySelectorAll("[data-k-toggle-tenant]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tenant = ownTenants.find((t) => t.id === btn.dataset.kToggleTenant);
        if (tenant) handleToggleStatus("tenant", tenant.id, tenant.status === "aktif" ? "nonaktif" : "aktif", btn);
      });
    });

    container.querySelectorAll("[data-k-edit-prod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const prod = ownProducts.find((p) => p.id === btn.dataset.kEditProd);
        if (prod) openProductFormModal(prod, ownTenants);
      });
    });

    container.querySelectorAll("[data-k-toggle-prod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const prod = ownProducts.find((p) => p.id === btn.dataset.kToggleProd);
        if (prod) handleToggleStatus("produk", prod.id, prod.status === "aktif" ? "nonaktif" : "aktif", btn);
      });
    });
  }

  function applyMasterRefresh(bootstrapData) {
    if (!bootstrapData) return;
    if (bootstrapData.config) state.config = bootstrapData.config;
    if (Array.isArray(bootstrapData.tenants)) state.tenants = bootstrapData.tenants;
    if (Array.isArray(bootstrapData.products)) state.products = bootstrapData.products;
    renderAll();
  }

  function openTenantFormModal(tenant) {
    const isEdit = Boolean(tenant);
    const areaLabel = state.role === "ikhwan" ? "Ikhwan" : "Akhwat";

    openModal({
      title: isEdit ? `Edit Tenant (${tenant.id})` : `Tambah Tenant Area ${areaLabel}`,
      bodyHtml: `
        <div class="form-group">
          <label for="k-tenant-nama" class="form-label">Nama Tenant</label>
          <input type="text" id="k-tenant-nama" class="form-control" maxlength="80" value="${escapeHtml(
            isEdit ? tenant.nama : ""
          )}" placeholder="Contoh: Stand Gorengan Ikhwan" />
        </div>
        <div class="form-group">
          <label class="form-label">Area</label>
          <input type="text" class="form-control" value="${areaLabel}" disabled />
        </div>
        <div class="form-group">
          <label for="k-tenant-status" class="form-label">Status</label>
          <select id="k-tenant-status" class="form-control">
            <option value="aktif" ${!isEdit || tenant.status === "aktif" ? "selected" : ""}>Aktif</option>
            <option value="nonaktif" ${isEdit && tenant.status === "nonaktif" ? "selected" : ""}>Nonaktif</option>
          </select>
        </div>
      `,
      footerButtons: [
        { label: "Batal", className: "btn btn-outline", onClick: closeModal },
        {
          label: "Simpan",
          className: "btn btn-primary",
          onClick: async (btn) => {
            const nama = document.getElementById("k-tenant-nama").value.trim();
            const status = document.getElementById("k-tenant-status").value;
            if (!nama) {
              showToast("Nama tenant wajib diisi.", "error");
              return;
            }
            btn.disabled = true;
            btn.textContent = "Menyimpan...";
            try {
              const data = await api("saveTenant", {
                id: isEdit ? tenant.id : "",
                nama,
                area: state.role,
                status
              });
              applyMasterRefresh(data);
              closeModal();
              showToast("Tenant berhasil disimpan.", "success");
            } catch (err) {
              showToast(err.message || "Gagal menyimpan tenant.", "error");
              btn.disabled = false;
              btn.textContent = "Simpan";
            }
          }
        }
      ]
    });
  }

  function openProductFormModal(prod, ownTenants) {
    const isEdit = Boolean(prod);
    openModal({
      title: isEdit ? `Edit Produk (${prod.id})` : "Tambah Produk Baru",
      bodyHtml: `
        <div class="form-group">
          <label for="k-prod-tenant" class="form-label">Tenant</label>
          <select id="k-prod-tenant" class="form-control">
            ${ownTenants
              .map(
                (t) =>
                  `<option value="${escapeHtml(t.id)}" ${
                    isEdit && prod.id_tenant === t.id ? "selected" : ""
                  }>${escapeHtml(t.nama)} (${escapeHtml(t.status)})</option>`
              )
              .join("")}
          </select>
        </div>
        <div class="form-group">
          <label for="k-prod-nama" class="form-label">Nama Produk</label>
          <input type="text" id="k-prod-nama" class="form-control" maxlength="100" value="${escapeHtml(
            isEdit ? prod.nama : ""
          )}" placeholder="Contoh: Es Jeruk Segar" />
        </div>
        <div class="form-group">
          <label for="k-prod-harga" class="form-label">Harga (Rp, bilangan bulat)</label>
          <input type="number" id="k-prod-harga" class="form-control" min="0" step="500" value="${
            isEdit ? prod.harga : ""
          }" placeholder="Contoh: 5000" />
        </div>
        <div class="form-group">
          <label for="k-prod-status" class="form-label">Status</label>
          <select id="k-prod-status" class="form-control">
            <option value="aktif" ${!isEdit || prod.status === "aktif" ? "selected" : ""}>Aktif</option>
            <option value="nonaktif" ${isEdit && prod.status === "nonaktif" ? "selected" : ""}>Nonaktif</option>
          </select>
        </div>
      `,
      footerButtons: [
        { label: "Batal", className: "btn btn-outline", onClick: closeModal },
        {
          label: "Simpan",
          className: "btn btn-primary",
          onClick: async (btn) => {
            const id_tenant = document.getElementById("k-prod-tenant").value;
            const nama = document.getElementById("k-prod-nama").value.trim();
            const harga = Number(document.getElementById("k-prod-harga").value);
            const status = document.getElementById("k-prod-status").value;

            if (!nama) {
              showToast("Nama produk wajib diisi.", "error");
              return;
            }
            if (!isFinite(harga) || Math.floor(harga) !== harga || harga < 0) {
              showToast("Harga harus bilangan bulat >= 0.", "error");
              return;
            }

            btn.disabled = true;
            btn.textContent = "Menyimpan...";
            try {
              const data = await api("saveProduct", {
                id: isEdit ? prod.id : "",
                id_tenant,
                nama,
                harga,
                status
              });
              applyMasterRefresh(data);
              closeModal();
              showToast("Produk berhasil disimpan.", "success");
            } catch (err) {
              showToast(err.message || "Gagal menyimpan produk.", "error");
              btn.disabled = false;
              btn.textContent = "Simpan";
            }
          }
        }
      ]
    });
  }

  async function handleToggleStatus(type, id, newStatus, btnEl) {
    if (btnEl) btnEl.disabled = true;
    try {
      const data = await api("toggleStatus", { type, id, status: newStatus });
      applyMasterRefresh(data);
      showToast(`Status berhasil diubah menjadi ${newStatus}.`, "success");
    } catch (err) {
      showToast(err.message || "Gagal mengubah status.", "error");
      if (btnEl) btnEl.disabled = false;
    }
  }

  return {
    init,
    reset,
    hasPendingOrFailedQueue
  };
})();
