/**
 * Modul Halaman Admin (Otoritas Penuh).
 * Tiga tab: Rekap, Transaksi, Tenant & Produk.
 */

const AdminView = (() => {
  let state = {
    config: { nama_event: "Market Day" },
    tenants: [],
    products: [],
    recap: {
      totalPesanan: 0,
      totalUangMasuk: 0,
      totalTunai: 0,
      totalQris: 0,
      uangKasir1: 0,
      tunaiKasir1: 0,
      qrisKasir1: 0,
      uangKasir2: 0,
      tunaiKasir2: 0,
      qrisKasir2: 0,
      pesananKasir1: 0,
      pesananKasir2: 0,
      dibatalkan: { jumlah: 0, totalUang: 0, olehKasir: 0, olehAdmin: 0 },
      perTenant: [],
      diperbaruiPada: ""
    },
    transactions: [],
    activeTab: "rekap",
    rekapFilterArea: "semua",
    txFilterStatus: "semua",
    txSearchQuery: "",
    masterDirty: true,
    rekapDirty: true,
    transaksiDirty: true,
    masterRefreshRaf: 0,
    pendingMasterRefresh: false,
    pendingRekapRefresh: false,
    masterVersion: 0,
    masterPoller: null,
    isLoggedIn: false,
    manageCtrl: null,
    initializedEvents: false
  };

  function init(adminData) {
    state.isLoggedIn = true;
    if (!state.initializedEvents) {
      bindEvents();
      state.initializedEvents = true;
    }
    state.activeTab = "rekap";
    applyAdminData(adminData);
    switchTab("rekap");

    if (!state.masterPoller) {
      state.masterPoller = createMasterPoller({
        intervalMs: 20000,
        onPoll: pollAdminMasterUpdates
      });
    }
    state.masterPoller.start();
  }

  function reset() {
    state.isLoggedIn = false;
    if (state.masterPoller) state.masterPoller.stop();
    state.masterVersion = 0;
    state.tenants = [];
    state.products = [];
    state.transactions = [];
    state.recap = {
      totalPesanan: 0,
      totalUangMasuk: 0,
      totalTunai: 0,
      totalQris: 0,
      uangKasir1: 0,
      tunaiKasir1: 0,
      qrisKasir1: 0,
      uangKasir2: 0,
      tunaiKasir2: 0,
      qrisKasir2: 0,
      pesananKasir1: 0,
      pesananKasir2: 0,
      dibatalkan: { jumlah: 0, totalUang: 0, olehKasir: 0, olehAdmin: 0 },
      perTenant: [],
      diperbaruiPada: ""
    };
    state.rekapFilterArea = "semua";
    state.txFilterStatus = "semua";
    state.txSearchQuery = "";
    state.masterDirty = true;
    state.rekapDirty = true;
    state.transaksiDirty = true;
    if (state.masterRefreshRaf) {
      cancelAnimationFrame(state.masterRefreshRaf);
      state.masterRefreshRaf = 0;
    }
    state.pendingMasterRefresh = false;
    state.pendingRekapRefresh = false;
    if (state.manageCtrl) state.manageCtrl.reset();
  }

  function applyAdminData(data) {
    if (!data) return;
    if (data.config) state.config = data.config;
    if (Array.isArray(data.tenants)) state.tenants = data.tenants;
    if (Array.isArray(data.products)) state.products = data.products;
    if (data.recap) state.recap = data.recap;
    if (Array.isArray(data.transactions)) state.transactions = data.transactions;
    if (data.masterVersion || data.version) {
      state.masterVersion = Number(data.masterVersion || data.version) || state.masterVersion;
    }

    state.rekapDirty = state.activeTab !== "rekap";
    state.transaksiDirty = state.activeTab !== "transaksi";
    state.masterDirty = state.activeTab !== "master";

    renderHeader();
    renderCurrentTab();
  }

  function applyAdminServerMasterVersion(serverVersion) {
    const v = Number(serverVersion);
    if (!isFinite(v) || v <= 0) return;
    if (state.masterVersion <= 0 || v === state.masterVersion + 1) {
      state.masterVersion = v;
    }
  }

  async function pollAdminMasterUpdates() {
    if (!state.isLoggedIn || MasterSync.hasPending()) return;
    try {
      const res = await fetchMasterData(state.masterVersion);
      if (!state.isLoggedIn || MasterSync.hasPending() || !res) return;
      if (res.version && !res.changed) {
        state.masterVersion = Number(res.version) || state.masterVersion;
        return;
      }
      if (res.changed && Array.isArray(res.tenants) && Array.isArray(res.products)) {
        if (res.config) state.config = res.config;
        state.tenants = res.tenants;
        state.products = res.products;
        state.masterVersion = Number(res.version) || state.masterVersion;
        refreshMasterAndRecap();
      }
    } catch (err) {
      if (err && err.isAuthError && state.masterPoller) {
        state.masterPoller.stop();
      }
    }
  }

  function bindEvents() {
    document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTab(btn.dataset.adminTab);
      });
    });

    const refreshBtn = document.getElementById("admin-refresh-btn");
    if (refreshBtn) {
      refreshBtn.addEventListener("click", refreshAdminData);
    }

    // Event delegation tunggal untuk seluruh tab Tenant & produk admin
    const masterContainer = document.getElementById("admin-tab-master");
    if (masterContainer) {
      masterContainer.addEventListener("click", (e) => {
        if (e.target.closest("[data-a-add-tenant]")) {
          openAdminTenantModal(null);
          return;
        }
        const editTenantBtn = e.target.closest("[data-a-edit-tenant]");
        if (editTenantBtn) {
          const t = state.tenants.find((x) => x.id === editTenantBtn.dataset.aEditTenant);
          if (t) openAdminTenantModal(t);
          return;
        }
        const delTenantBtn = e.target.closest("[data-a-del-tenant]");
        if (delTenantBtn) {
          const t = state.tenants.find((x) => x.id === delTenantBtn.dataset.aDelTenant);
          if (t) handleAdminDeleteTenant(t);
          return;
        }
        const addProdBtn = e.target.closest("[data-a-add-prod]");
        if (addProdBtn) {
          const t = state.tenants.find((x) => x.id === addProdBtn.dataset.aAddProd);
          if (t) openAdminProductModal(null, t);
          return;
        }
        const toggleProdBtn = e.target.closest("[data-a-toggle-prod]");
        if (toggleProdBtn) {
          const p = state.products.find((x) => x.id === toggleProdBtn.dataset.aToggleProd);
          if (p) handleAdminToggleProductStock(p);
          return;
        }
        const editProdBtn = e.target.closest("[data-a-edit-prod]");
        if (editProdBtn) {
          const p = state.products.find((x) => x.id === editProdBtn.dataset.aEditProd);
          if (p) {
            const t = state.tenants.find((x) => x.id === p.id_tenant);
            openAdminProductModal(p, t);
          }
          return;
        }
        const delProdBtn = e.target.closest("[data-a-del-prod]");
        if (delProdBtn) {
          const p = state.products.find((x) => x.id === delProdBtn.dataset.aDelProd);
          if (p) handleAdminDeleteProduct(p);
        }
      });
    }
  }

  function renderAdminLoadingSkeleton() {
    const rekapEl = document.getElementById("admin-tab-rekap");
    const txEl = document.getElementById("admin-tab-transaksi");
    const skelHtml = `
      <div class="admin-section">
        <div class="skeleton skeleton-line w-40"></div>
        <div class="table-surface" style="padding:14px;">
          <div class="skeleton skeleton-line w-100"></div>
          <div class="skeleton skeleton-line w-80"></div>
          <div class="skeleton skeleton-line w-60"></div>
        </div>
      </div>
    `;
    if (state.activeTab === "rekap" && rekapEl) rekapEl.innerHTML = skelHtml;
    if (state.activeTab === "transaksi" && txEl) txEl.innerHTML = skelHtml;
  }

  async function refreshAdminData() {
    const btn = document.getElementById("admin-refresh-btn");
    setButtonLoading(btn, true, "Menyegarkan...");
    renderAdminLoadingSkeleton();
    try {
      const data = await api("getAdminData");
      applyAdminData(data);
      showToast("Data rekap diperbarui", "success");
    } catch (err) {
      renderCurrentTab();
      showToast(err.message || "Gagal memuat data. Periksa koneksi lalu coba lagi.", "error");
    } finally {
      setButtonLoading(btn, false);
    }
  }

  function switchTab(tabName) {
    state.activeTab = tabName;
    document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.adminTab === tabName);
    });

    const map = {
      rekap: "admin-tab-rekap",
      transaksi: "admin-tab-transaksi",
      master: "admin-tab-master"
    };
    Object.keys(map).forEach((key) => {
      const el = document.getElementById(map[key]);
      if (el) el.classList.toggle("hidden", key !== tabName);
    });

    if (tabName === "rekap") {
      const rekapEl = document.getElementById("admin-tab-rekap");
      if (state.rekapDirty || (rekapEl && !rekapEl.firstElementChild)) {
        state.rekapDirty = false;
        state.pendingRekapRefresh = false;
        renderRekapTab();
      }
    } else if (tabName === "transaksi") {
      state.transaksiDirty = false;
      renderTransaksiTab();
    } else if (tabName === "master") {
      if (state.masterDirty || !ensureMasterCtrl().isInitialized()) {
        state.masterDirty = false;
        state.pendingMasterRefresh = false;
        renderMasterTab();
      }
    }
    requestAnimationFrame(() => updateTabIndicator(document.getElementById("admin-tab-bar")));
  }

  function renderHeader() {
    const titleEl = document.getElementById("admin-event-title");
    const refreshEl = document.getElementById("admin-last-refresh");
    if (titleEl) titleEl.textContent = state.config.nama_event || "Market Day";
    if (refreshEl) {
      refreshEl.textContent = state.recap.diperbaruiPada
        ? `Diperbarui: ${state.recap.diperbaruiPada}`
        : "Siap";
    }
  }

  function renderCurrentTab() {
    if (state.activeTab === "rekap") {
      state.rekapDirty = false;
      state.pendingRekapRefresh = false;
      renderRekapTab();
    } else if (state.activeTab === "transaksi") {
      state.transaksiDirty = false;
      renderTransaksiTab();
    } else if (state.activeTab === "master") {
      state.masterDirty = false;
      state.pendingMasterRefresh = false;
      renderMasterTab();
    }
  }

  function syncRecapTenantsFromMaster() {
    const tMap = new Map(state.tenants.map((t) => [t.id, t]));
    (state.recap.perTenant || []).forEach((rec) => {
      const cur = tMap.get(rec.id);
      if (cur) {
        rec.nama = cur.nama;
        rec.area = cur.area;
        rec.dihapus = false;
      } else {
        rec.dihapus = true;
      }
    });
  }

  // ==========================================================================
  // TAB 1: REKAP (UANG PER KASIR & PEMBAGIAN PER TENANT)
  // ==========================================================================

  function renderRekapTab() {
    const container = document.getElementById("admin-tab-rekap");
    if (!container) return;

    const r = state.recap;
    const filteredTenants = (r.perTenant || []).filter((t) => {
      if (state.rekapFilterArea === "semua") return true;
      return t.area === state.rekapFilterArea;
    });

    const totalTenantFiltered = filteredTenants.reduce((s, t) => s + (t.totalUang || 0), 0);
    const totalItemFiltered = filteredTenants.reduce((s, t) => s + (t.jumlahItem || 0), 0);
    const filterLabel =
      state.rekapFilterArea === "semua"
        ? "semua area"
        : state.rekapFilterArea === "ikhwan"
        ? "area Ikhwan"
        : "area Akhwat";

    container.innerHTML = `
      <div class="admin-section">
        <div class="section-head">
          <div class="section-head-copy">
            <h2 class="section-title">Ringkasan uang</h2>
            <p class="section-sub">Hanya pesanan aktif yang dihitung.</p>
          </div>
        </div>
        <div class="summary-grid">
          <article class="summary-card kasir1">
            <span class="summary-label">Kasir 1</span>
            <strong class="summary-value">${formatRupiah(r.uangKasir1)}</strong>
            <span class="summary-meta">${r.pesananKasir1 || 0} pesanan</span>
            <div class="summary-breakdown">
              <div class="summary-breakdown-item">
                <span class="summary-breakdown-label">Tunai (fisik)</span>
                <strong class="summary-breakdown-val">${formatRupiah(r.tunaiKasir1 || 0)}</strong>
              </div>
              <div class="summary-breakdown-item">
                <span class="summary-breakdown-label">QRIS (rekening)</span>
                <strong class="summary-breakdown-val">${formatRupiah(r.qrisKasir1 || 0)}</strong>
              </div>
            </div>
          </article>
          <article class="summary-card kasir2">
            <span class="summary-label">Kasir 2</span>
            <strong class="summary-value">${formatRupiah(r.uangKasir2)}</strong>
            <span class="summary-meta">${r.pesananKasir2 || 0} pesanan</span>
            <div class="summary-breakdown">
              <div class="summary-breakdown-item">
                <span class="summary-breakdown-label">Tunai (fisik)</span>
                <strong class="summary-breakdown-val">${formatRupiah(r.tunaiKasir2 || 0)}</strong>
              </div>
              <div class="summary-breakdown-item">
                <span class="summary-breakdown-label">QRIS (rekening)</span>
                <strong class="summary-breakdown-val">${formatRupiah(r.qrisKasir2 || 0)}</strong>
              </div>
            </div>
          </article>
          <article class="summary-card total">
            <span class="summary-label">Total masuk</span>
            <strong class="summary-value">${formatRupiah(r.totalUangMasuk)}</strong>
            <span class="summary-meta">${r.totalPesanan || 0} pesanan aktif</span>
            <div class="summary-breakdown">
              <div class="summary-breakdown-item">
                <span class="summary-breakdown-label">Total Tunai</span>
                <strong class="summary-breakdown-val">${formatRupiah(r.totalTunai || 0)}</strong>
              </div>
              <div class="summary-breakdown-item">
                <span class="summary-breakdown-label">Total QRIS</span>
                <strong class="summary-breakdown-val">${formatRupiah(r.totalQris || 0)}</strong>
              </div>
            </div>
          </article>
        </div>
        ${
          r.dibatalkan && r.dibatalkan.jumlah > 0
            ? `<div class="rekap-cancelled-note">
                <span>Dibatalkan: <strong>${r.dibatalkan.jumlah} pesanan</strong>, <strong>${formatRupiah(
                r.dibatalkan.totalUang || 0
              )}</strong> (oleh kasir: ${r.dibatalkan.olehKasir || 0}, oleh admin: ${
                r.dibatalkan.olehAdmin || 0
              })</span>
                <button type="button" id="rekap-view-cancelled-btn" class="btn-text-action text-aksen">Lihat</button>
              </div>`
            : ""
        }
      </div>

      <div class="admin-section">
        <div class="section-head">
          <div class="section-head-copy">
            <h2 class="section-title">Pembagian uang per tenant</h2>
            <p class="section-sub">${filteredTenants.length} tenant · ${totalItemFiltered} item terjual</p>
          </div>
          <div class="filter-group">
            <button type="button" class="btn btn-sm ${
              state.rekapFilterArea === "semua" ? "btn-primary" : "btn-outline"
            }" data-rekap-filter="semua">Semua</button>
            <button type="button" class="btn btn-sm ${
              state.rekapFilterArea === "ikhwan" ? "btn-primary" : "btn-outline"
            }" data-rekap-filter="ikhwan">Ikhwan</button>
            <button type="button" class="btn btn-sm ${
              state.rekapFilterArea === "akhwat" ? "btn-primary" : "btn-outline"
            }" data-rekap-filter="akhwat">Akhwat</button>
            <button type="button" id="copy-rekap-btn" class="btn btn-sm btn-bayar" style="min-height:38px;">Salin rekap</button>
          </div>
        </div>

        <div class="table-surface">
          <table class="data-table responsive-table">
            <thead>
              <tr>
                <th>Tenant</th>
                <th>Area</th>
                <th class="text-right">Pesanan</th>
                <th class="text-right">Item terjual</th>
                <th class="text-right">Uang tenant</th>
              </tr>
            </thead>
            <tbody>
              ${
                filteredTenants.length === 0
                  ? '<tr><td colspan="5" class="empty-state">Belum ada data tenant pada filter ini.</td></tr>'
                  : filteredTenants
                      .map((t) => {
                        const isDeleted = Boolean(t.dihapus);
                        return `
                          <tr class="${isDeleted ? "row-muted" : ""}">
                            <td data-label="Tenant">
                              <strong>${escapeHtml(t.nama)}</strong>${
                          isDeleted ? ' <span class="text-muted">(dihapus)</span>' : ""
                        }
                            </td>
                            <td data-label="Area" class="area-cell">${
                              t.area === "ikhwan" ? "Ikhwan" : t.area === "akhwat" ? "Akhwat" : "-"
                            }</td>
                            <td data-label="Pesanan" class="text-right">${t.jumlahPesanan}</td>
                            <td data-label="Item terjual" class="text-right">${t.jumlahItem}</td>
                            <td data-label="Uang tenant" class="text-right"><strong>${formatRupiah(
                              t.totalUang
                            )}</strong></td>
                          </tr>
                        `;
                      })
                      .join("")
              }
            </tbody>
            <tfoot>
              <tr>
                <td colspan="3">Total ${escapeHtml(filterLabel)}</td>
                <td data-label="Item terjual" class="text-right">${totalItemFiltered}</td>
                <td data-label="Uang tenant" class="text-right">${formatRupiah(totalTenantFiltered)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    `;

    container.querySelectorAll("[data-rekap-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.rekapFilterArea = btn.dataset.rekapFilter;
        renderRekapTab();
      });
    });

    const copyBtn = document.getElementById("copy-rekap-btn");
    if (copyBtn) {
      copyBtn.addEventListener("click", () => copyWhatsAppRecap(filteredTenants));
    }

    const viewCancelledBtn = document.getElementById("rekap-view-cancelled-btn");
    if (viewCancelledBtn) {
      viewCancelledBtn.addEventListener("click", () => {
        state.txFilterStatus = "batal";
        switchTab("transaksi");
      });
    }
  }

  async function copyWhatsAppRecap(filteredTenants) {
    const r = state.recap;
    const eventName = state.config.nama_event || "Market Day";
    const filterLabel =
      state.rekapFilterArea === "semua"
        ? "Semua area"
        : state.rekapFilterArea === "ikhwan"
        ? "Area Ikhwan"
        : "Area Akhwat";

    const lines = [
      `*REKAP ${eventName.toUpperCase()}*`,
      `Diperbarui: ${r.diperbaruiPada || "-"}`,
      `Filter: ${filterLabel}`,
      ``,
      `*UANG PER KASIR (AKTIF)*`,
      `- Kasir 1 (${r.pesananKasir1} pesanan): *${formatRupiah(r.uangKasir1)}*`,
      `  Tunai (fisik): ${formatRupiah(r.tunaiKasir1 || 0)} | QRIS: ${formatRupiah(r.qrisKasir1 || 0)}`,
      `- Kasir 2 (${r.pesananKasir2} pesanan): *${formatRupiah(r.uangKasir2)}*`,
      `  Tunai (fisik): ${formatRupiah(r.tunaiKasir2 || 0)} | QRIS: ${formatRupiah(r.qrisKasir2 || 0)}`,
      `- Total keseluruhan (${r.totalPesanan} pesanan): *${formatRupiah(r.totalUangMasuk)}*`,
      `  Total Tunai: ${formatRupiah(r.totalTunai || 0)} | Total QRIS: ${formatRupiah(r.totalQris || 0)}`
    ];

    if (r.dibatalkan && r.dibatalkan.jumlah > 0) {
      lines.push(
        `- Dibatalkan: ${r.dibatalkan.jumlah} pesanan, ${formatRupiah(
          r.dibatalkan.totalUang || 0
        )} (oleh kasir: ${r.dibatalkan.olehKasir || 0}, oleh admin: ${r.dibatalkan.olehAdmin || 0})`
      );
    }

    lines.push(``, `*PEMBAGIAN UANG TENANT*`);

    if (filteredTenants.length === 0) {
      lines.push(`(Belum ada data tenant)`);
    } else {
      filteredTenants.forEach((t, idx) => {
        const delNote = t.dihapus ? " (dihapus)" : "";
        lines.push(
          `${idx + 1}. ${t.nama}${delNote} (${t.area}) — ${t.jumlahPesanan} pesanan, ${t.jumlahItem} item: *${formatRupiah(
            t.totalUang
          )}*`
        );
      });
    }

    const text = lines.join("\n");
    try {
      await navigator.clipboard.writeText(text);
      showToast("Rekap disalin", "success");
    } catch (err) {
      openModal({
        title: "Salin teks rekap WhatsApp",
        bodyHtml: `<textarea class="form-control" rows="12" readonly onclick="this.select()">${escapeHtml(
          text
        )}</textarea>`,
        footerButtons: [{ label: "Tutup", className: "btn btn-primary", isPrimary: true, onClick: () => closeModal() }]
      });
    }
  }

  // ==========================================================================
  // TAB 2: TRANSAKSI & RESET DATA
  // ==========================================================================

  function formatCancelNote(tx) {
    const oleh = String(tx.batalOleh || "").trim().toLowerCase();
    const pada = String(tx.batalPada || "").trim();
    let actor = "";
    if (oleh === "admin") {
      actor = "dibatalkan oleh admin";
    } else if (oleh === "kasir1" || oleh === "kasir2") {
      actor = `dibatalkan oleh ${kasirLabel(oleh).toLowerCase()}`;
    } else {
      actor = "dibatalkan";
    }
    return pada ? `${actor}, ${pada}` : actor;
  }

  function renderTransaksiTab() {
    const container = document.getElementById("admin-tab-transaksi");
    if (!container) return;

    const totalAll = state.transactions.length;
    const totalAktif = state.transactions.filter((tx) => tx.status !== "batal").length;
    const totalBatal = state.transactions.filter((tx) => tx.status === "batal").length;

    const q = state.txSearchQuery.toLowerCase();
    const filtered = state.transactions.filter((tx) => {
      if (state.txFilterStatus === "aktif" && tx.status === "batal") return false;
      if (state.txFilterStatus === "batal" && tx.status !== "batal") return false;
      if (q && !tx.no_pesanan.toLowerCase().includes(q)) return false;
      return true;
    });

    container.innerHTML = `
      <div class="admin-section">
        <div class="section-head">
          <div class="section-head-copy">
            <h2 class="section-title">Semua transaksi</h2>
            <p class="section-sub">${filtered.length} dari ${totalAll} transaksi</p>
          </div>
          <div class="filter-group" role="group" aria-label="Filter status transaksi">
            <button type="button" class="btn btn-sm ${
              state.txFilterStatus === "semua" ? "btn-primary" : "btn-outline"
            }" data-admin-tx-filter="semua">Semua (${totalAll})</button>
            <button type="button" class="btn btn-sm ${
              state.txFilterStatus === "aktif" ? "btn-primary" : "btn-outline"
            }" data-admin-tx-filter="aktif">Aktif (${totalAktif})</button>
            <button type="button" class="btn btn-sm ${
              state.txFilterStatus === "batal" ? "btn-primary" : "btn-outline"
            }" data-admin-tx-filter="batal">Dibatalkan (${totalBatal})</button>
          </div>
          <div class="admin-search">
            <span class="search-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <circle cx="11" cy="11" r="7"></circle>
                <path d="m20 20-3.6-3.6"></path>
              </svg>
            </span>
            <input type="search" id="admin-tx-search" class="form-control" value="${escapeHtml(
              state.txSearchQuery
            )}" placeholder="Cari nomor pesanan (K1-001)" aria-label="Cari nomor pesanan" />
          </div>
        </div>

        ${
          state.txFilterStatus === "batal" && totalBatal > 0
            ? `<div class="bulk-delete-bar">
                <button type="button" id="admin-bulk-delete-btn" class="btn btn-danger btn-sm">Hapus semua yang dibatalkan (${totalBatal})</button>
              </div>`
            : ""
        }

        <div class="table-surface">
          <table class="data-table responsive-table">
            <thead>
              <tr>
                <th>No. pesanan</th>
                <th>Waktu</th>
                <th>Kasir</th>
                <th>Metode</th>
                <th class="text-right">Total</th>
                <th>Status</th>
                <th class="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${
                filtered.length === 0
                  ? `<tr><td colspan="7" class="empty-state">${
                      state.txFilterStatus === "batal"
                        ? "Tidak ada pesanan yang dibatalkan."
                        : "Tidak ada transaksi ditemukan."
                    }</td></tr>`
                  : filtered
                      .map((tx) => {
                        const isBatal = tx.status === "batal";
                        const metodeLabel = tx.metode === "qris" ? "QRIS" : "Tunai";
                        const hasPhoto = tx.metode === "qris" && (tx.hasBukti || tx.bukti);
                        const notesText = tx.catatan || tx.diubah || "";
                        const editedTag = notesText
                          ? ` <span class="history-edited-tag" title="${escapeHtml(notesText)}">diubah</span>`
                          : "";
                        return `
                      <tr class="${isBatal ? "row-muted" : ""}">
                        <td data-label="No. pesanan"><strong>${escapeHtml(tx.no_pesanan)}</strong>${editedTag}</td>
                        <td data-label="Waktu">${escapeHtml(tx.waktu)}</td>
                        <td data-label="Kasir" class="area-cell">${escapeHtml(
                          kasirLabel(tx.kasir)
                        )}</td>
                        <td data-label="Metode">${metodeLabel}</td>
                        <td data-label="Total" class="text-right"><strong>${formatRupiah(
                          tx.total
                        )}</strong></td>
                        <td data-label="Status">
                          ${
                            isBatal
                              ? `<div class="tx-status-cell">
                                  <span class="status-badge status-batal">Batal</span>
                                  <span class="tx-cancel-note">${escapeHtml(formatCancelNote(tx))}</span>
                                </div>`
                              : '<span class="status-badge status-aktif">Aktif</span>'
                          }
                        </td>
                        <td data-label="Aksi" class="text-right">
                          <div class="manage-row-actions" style="justify-content:flex-end;">
                            ${
                              hasPhoto
                                ? `<button type="button" class="btn-text-action text-aksen" data-admin-tx-photo="${escapeHtml(
                                    tx.no_pesanan
                                  )}">Lihat foto</button>`
                                : ""
                            }
                            <button type="button" class="btn-text-action" data-admin-tx-detail="${escapeHtml(
                              tx.no_pesanan
                            )}">Rincian</button>
                            ${
                              isBatal
                                ? `<button type="button" class="btn-text-action text-aksen" data-admin-tx-restore="${escapeHtml(
                                    tx.no_pesanan
                                  )}">Kembalikan</button>
                                  <button type="button" class="btn-text-action text-danger" data-admin-tx-delete="${escapeHtml(
                                    tx.no_pesanan
                                  )}">Hapus permanen</button>`
                                : `<button type="button" class="btn-text-action text-danger" data-admin-tx-cancel="${escapeHtml(
                                    tx.no_pesanan
                                  )}">Batalkan</button>`
                            }
                          </div>
                        </td>
                      </tr>
                    `;
                      })
                      .join("")
              }
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel danger-zone">
        <h3>Zona bahaya</h3>
        <p>Reset data menghapus seluruh baris Transaksi dan Detail di Google Sheets setelah uji coba sebelum hari-H. Data Tenant dan Produk tetap aman. Tindakan ini tidak dapat dibatalkan.</p>
        <button type="button" id="admin-reset-data-btn" class="btn btn-danger">Reset semua data transaksi</button>
      </div>
    `;

    container.querySelectorAll("[data-admin-tx-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.txFilterStatus = btn.dataset.adminTxFilter;
        renderTransaksiTab();
      });
    });

    const searchInput = document.getElementById("admin-tx-search");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        state.txSearchQuery = e.target.value.trim();
        renderTransaksiTab();
        const freshInput = document.getElementById("admin-tx-search");
        if (freshInput) {
          freshInput.focus();
          const len = freshInput.value.length;
          freshInput.setSelectionRange(len, len);
        }
      });
    }

    container.querySelectorAll("[data-admin-tx-photo]").forEach((btn) => {
      btn.addEventListener("click", () => openTxPhotoModal(btn.dataset.adminTxPhoto));
    });

    container.querySelectorAll("[data-admin-tx-detail]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tx = state.transactions.find((t) => t.no_pesanan === btn.dataset.adminTxDetail);
        if (tx) openTxDetailModal(tx);
      });
    });

    container.querySelectorAll("[data-admin-tx-cancel]").forEach((btn) => {
      btn.addEventListener("click", () => confirmCancelTx(btn.dataset.adminTxCancel));
    });

    container.querySelectorAll("[data-admin-tx-restore]").forEach((btn) => {
      btn.addEventListener("click", () => confirmRestoreTx(btn.dataset.adminTxRestore));
    });

    container.querySelectorAll("[data-admin-tx-delete]").forEach((btn) => {
      btn.addEventListener("click", () => confirmDeleteTx(btn.dataset.adminTxDelete));
    });

    const bulkDelBtn = document.getElementById("admin-bulk-delete-btn");
    if (bulkDelBtn) {
      bulkDelBtn.addEventListener("click", () => confirmBulkDeleteCancelled(totalBatal));
    }

    const resetBtn = document.getElementById("admin-reset-data-btn");
    if (resetBtn) {
      resetBtn.addEventListener("click", openResetStep1Modal);
    }
  }

  async function openTxPhotoModal(noPesanan) {
    openModal({
      title: `Foto bukti ${noPesanan}`,
      bodyHtml: `
        <div id="admin-photo-wrap" class="qris-modal-img-wrap">
          <div class="skeleton skeleton-box" style="width:100%;height:220px;"></div>
          <p class="text-muted" style="margin:0;font-size:13px;">Mengambil foto dari Google Drive...</p>
        </div>
      `,
      footerButtons: [{ label: "Tutup", className: "btn btn-primary", isPrimary: true, onClick: () => closeModal() }]
    });

    try {
      const res = await api("getBukti", { no_pesanan: noPesanan });
      const wrap = document.getElementById("admin-photo-wrap");
      if (!wrap) return;
      if (res && res.dataUrl) {
        wrap.innerHTML = `<img src="${escapeHtml(res.dataUrl)}" class="bukti-modal-img" alt="Foto bukti ${escapeHtml(noPesanan)}" />`;
      } else {
        wrap.innerHTML = '<p class="text-danger" style="margin:0;">Foto bukti tidak ditemukan.</p>';
      }
    } catch (err) {
      const wrap = document.getElementById("admin-photo-wrap");
      if (!wrap) return;
      wrap.innerHTML = `<p class="text-danger" style="margin:0;">${escapeHtml(
        err.message || "Gagal memuat foto bukti. Periksa koneksi lalu coba lagi."
      )}</p>`;
    }
  }

  function openTxDetailModal(tx) {
    const tenantMap = {};
    state.tenants.forEach((t) => {
      tenantMap[t.id] = t.nama;
    });

    const itemsHtml = (tx.items || [])
      .map(
        (it) => `
        <tr>
          <td data-label="Item">${escapeHtml(it.nama_produk)}<div class="text-muted" style="font-size:13px;">${escapeHtml(
          it.nama_tenant || tenantMap[it.id_tenant] || it.id_tenant
        )}</div></td>
          <td data-label="Harga" class="text-right">${formatRupiah(it.harga)}</td>
          <td data-label="Qty" class="text-right">${it.qty}</td>
          <td data-label="Subtotal" class="text-right"><strong>${formatRupiah(it.subtotal)}</strong></td>
        </tr>
      `
      )
      .join("");

    const rawCatatan = String(tx.catatan || tx.diubah || "").trim();
    const noteEntries = rawCatatan
      ? rawCatatan
          .split(" ; ")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    openModal({
      title: `Rincian ${tx.no_pesanan}`,
      bodyHtml: `
        <div class="receipt-meta">
          <div class="receipt-line"><span>Kasir</span><span>${escapeHtml(
            kasirLabel(tx.kasir)
          )}</span></div>
          <div class="receipt-line"><span>Metode</span><span>${
            tx.metode === "qris" ? "QRIS" : "Tunai"
          }</span></div>
          <div class="receipt-line"><span>Waktu</span><span>${escapeHtml(tx.waktu)}</span></div>
          <div class="receipt-line"><span>Status</span><span class="status-badge ${
            tx.status === "batal" ? "status-batal" : "status-aktif"
          }">${tx.status === "batal" ? "Batal" : "Aktif"}</span></div>
          ${
            noteEntries.length > 0
              ? `<div class="tx-history-notes">
                  <div class="tx-history-notes-label">Riwayat catatan</div>
                  <ul class="tx-history-notes-list">
                    ${noteEntries.map((n) => `<li>${escapeHtml(n)}</li>`).join("")}
                  </ul>
                </div>`
              : ""
          }
        </div>
        <div class="table-surface">
          <table class="data-table responsive-table">
            <thead>
              <tr>
                <th>Item</th>
                <th class="text-right">Harga</th>
                <th class="text-right">Qty</th>
                <th class="text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody>${itemsHtml}</tbody>
          </table>
        </div>
        <div class="receipt-total">
          <div class="receipt-line"><strong>Total</strong><strong>${formatRupiah(tx.total)}</strong></div>
          <div class="receipt-line"><span>Bayar</span><span>${formatRupiah(tx.bayar)}</span></div>
          <div class="receipt-line"><span>Kembalian</span><span>${formatRupiah(tx.kembalian)}</span></div>
        </div>
      `,
      footerButtons: [{ label: "Tutup", className: "btn btn-primary", isPrimary: true, onClick: () => closeModal() }]
    });
  }

  function confirmCancelTx(noPesanan) {
    openModal({
      title: `Batalkan pesanan ${noPesanan}?`,
      bodyHtml:
        "<p>Status transaksi akan diubah menjadi batal dan dikeluarkan dari hitungan rekap. Baris transaksi tetap tersimpan di Google Sheets.</p>",
      footerButtons: [
        { label: "Kembali", className: "btn btn-outline", onClick: () => closeModal() },
        {
          label: "Batalkan transaksi",
          className: "btn btn-danger",
          isPrimary: true,
          onClick: async (btn) => {
            setModalBusy(true);
            btn.disabled = true;
            btn.textContent = "Membatalkan...";
            try {
              const data = await api("cancelTransaction", { no_pesanan: noPesanan });
              applyAdminData(data);
              setModalBusy(false);
              closeModal();
              showToast(`Pesanan ${noPesanan} dibatalkan`, "success");
            } catch (err) {
              setModalBusy(false);
              showToast(err.message || "Gagal membatalkan. Periksa koneksi lalu coba lagi.", "error");
              btn.disabled = false;
              btn.textContent = "Batalkan transaksi";
            }
          }
        }
      ]
    });
  }

  function confirmRestoreTx(noPesanan) {
    openModal({
      title: `Kembalikan pesanan ${noPesanan}?`,
      bodyHtml: "<p>Pesanan akan dihitung lagi di rekap.</p>",
      footerButtons: [
        { label: "Batal", className: "btn btn-outline", onClick: () => closeModal() },
        {
          label: "Kembalikan",
          className: "btn btn-primary",
          isPrimary: true,
          onClick: async (btn) => {
            setModalBusy(true);
            btn.disabled = true;
            btn.textContent = "Mengembalikan...";
            try {
              const data = await api("restoreTransaction", { no_pesanan: noPesanan });
              applyAdminData(data);
              setModalBusy(false);
              closeModal();
              showToast(`Pesanan ${noPesanan} dikembalikan`, "success");
            } catch (err) {
              setModalBusy(false);
              showToast(err.message || "Gagal mengembalikan. Periksa koneksi lalu coba lagi.", "error");
              btn.disabled = false;
              btn.textContent = "Kembalikan";
            }
          }
        }
      ]
    });
  }

  function confirmDeleteTx(noPesanan) {
    openModal({
      title: `Hapus permanen pesanan ${noPesanan}?`,
      bodyHtml:
        "<p>Transaksi dan rinciannya dihapus dari Google Sheets dan tidak bisa dikembalikan. Foto bukti (jika ada) dipindahkan ke Sampah Google Drive.</p>",
      footerButtons: [
        { label: "Batal", className: "btn btn-outline", onClick: () => closeModal() },
        {
          label: "Hapus permanen",
          className: "btn btn-danger",
          isPrimary: true,
          onClick: async (btn) => {
            setModalBusy(true);
            btn.disabled = true;
            btn.textContent = "Menghapus...";
            try {
              const data = await api("deleteTransaction", { no_pesanan: noPesanan });
              applyAdminData(data);
              setModalBusy(false);
              closeModal();
              showToast(`Pesanan ${noPesanan} dihapus permanen`, "success");
              if (data && data.foto === "gagal dipindah") {
                showToast("Foto bukti tidak bisa dipindahkan. Hapus manual di Google Drive.", "info");
              }
            } catch (err) {
              setModalBusy(false);
              showToast(err.message || "Gagal menghapus. Periksa koneksi lalu coba lagi.", "error");
              btn.disabled = false;
              btn.textContent = "Hapus permanen";
            }
          }
        }
      ]
    });
  }

  function confirmBulkDeleteCancelled(totalBatal) {
    openModal({
      title: `Hapus permanen ${totalBatal} pesanan dibatalkan?`,
      bodyHtml: `
        <p>Transaksi dan rinciannya dihapus dari Google Sheets dan tidak bisa dikembalikan. Foto bukti (jika ada) dipindahkan ke Sampah Google Drive.</p>
        <div class="form-group" style="margin-bottom:0;">
          <label for="bulk-delete-confirm-input" class="form-label">Ketik <strong>HAPUS</strong> untuk konfirmasi</label>
          <input type="text" id="bulk-delete-confirm-input" class="form-control" placeholder="Ketik HAPUS" autocomplete="off" />
        </div>
      `,
      footerButtons: [
        { label: "Batal", className: "btn btn-outline", onClick: () => closeModal() },
        {
          label: "Hapus permanen",
          className: "btn btn-danger",
          isPrimary: true,
          onClick: async (btn) => {
            const inp = document.getElementById("bulk-delete-confirm-input");
            const val = inp ? inp.value : "";
            if (val !== "HAPUS") return;
            setModalBusy(true);
            btn.disabled = true;
            btn.textContent = "Menghapus...";
            try {
              const data = await api("deleteCancelledTransactions", { confirmText: val });
              applyAdminData(data);
              setModalBusy(false);
              closeModal();
              const count = data && typeof data.jumlah === "number" ? data.jumlah : totalBatal;
              showToast(`${count} pesanan dibatalkan dihapus permanen`, "success");
              const failedPhotos =
                data && Number(data.fotoGagalDipindah) > 0 ? Number(data.fotoGagalDipindah) : 0;
              if (failedPhotos > 0) {
                showToast(
                  `${failedPhotos} foto bukti tidak bisa dipindahkan. Hapus manual di Google Drive.`,
                  "info"
                );
              }
            } catch (err) {
              setModalBusy(false);
              showToast(err.message || "Gagal menghapus. Periksa koneksi lalu coba lagi.", "error");
              btn.disabled = false;
              btn.textContent = "Hapus permanen";
            }
          }
        }
      ]
    });

    const footerBtns = document.querySelectorAll("#modal-footer button");
    const confirmBtn = footerBtns[footerBtns.length - 1];
    const confirmInput = document.getElementById("bulk-delete-confirm-input");
    if (confirmBtn) confirmBtn.disabled = true;
    if (confirmInput && confirmBtn) {
      confirmInput.addEventListener("input", () => {
        confirmBtn.disabled = confirmInput.value !== "HAPUS";
      });
    }
  }

  // ==========================================================================
  // TAB 3: KELOLA TENANT & PRODUK (PEMBARUAN BERKUNCI + EVENT DELEGATION)
  // ==========================================================================

  function ensureMasterCtrl() {
    if (!state.manageCtrl) {
      state.manageCtrl = createManageListController({
        container: document.getElementById("admin-tab-master"),
        prefix: "a",
        topAddBtnId: "admin-add-tenant-btn",
        emptyAddBtnId: "admin-empty-add-tenant-btn",
        emptyMessage: "Tambahkan tenant pertama untuk mulai mengelola produk.",
        getSubText: (tCount, pCount) => `${tCount} tenant · ${pCount} produk`
      });
    }
    return state.manageCtrl;
  }

  function renderMasterTab() {
    const container = document.getElementById("admin-tab-master");
    if (!container) return;
    ensureMasterCtrl().sync(state.tenants, state.products);
  }

  function scheduleMasterAndRecapRender() {
    if (state.masterRefreshRaf) return;
    state.masterRefreshRaf = requestAnimationFrame(() => {
      state.masterRefreshRaf = 0;
      if (state.pendingMasterRefresh && state.activeTab === "master") {
        state.pendingMasterRefresh = false;
        renderMasterTab();
      }
      if (state.pendingRekapRefresh && state.activeTab === "rekap") {
        state.pendingRekapRefresh = false;
        renderRekapTab();
      }
    });
  }

  function markRecapDirtyOrSchedule() {
    syncRecapTenantsFromMaster();
    if (state.activeTab === "rekap") {
      state.rekapDirty = false;
      state.pendingRekapRefresh = true;
      scheduleMasterAndRecapRender();
    } else {
      state.rekapDirty = true;
      state.pendingRekapRefresh = false;
    }
  }

  function refreshMasterAndRecap({ refreshMaster = true, refreshRecap = true } = {}) {
    syncRecapTenantsFromMaster();
    if (refreshMaster) {
      if (state.activeTab === "master") {
        state.masterDirty = false;
        state.pendingMasterRefresh = true;
        scheduleMasterAndRecapRender();
      } else {
        state.masterDirty = true;
        state.pendingMasterRefresh = false;
      }
    }
    if (refreshRecap) {
      markRecapDirtyOrSchedule();
    }
  }

  function openAdminTenantModal(tenant) {
    const isEdit = Boolean(tenant);
    openModal({
      title: isEdit ? "Edit tenant" : "Tambah tenant",
      bodyHtml: `
        <div class="form-group">
          <label for="a-tenant-nama" class="form-label">Nama tenant</label>
          <input type="text" id="a-tenant-nama" class="form-control" maxlength="80" value="${escapeHtml(
            isEdit ? tenant.nama : ""
          )}" placeholder="Contoh: Kedai Kopi Santri" />
        </div>
        <div class="form-group">
          <label for="a-tenant-area" class="form-label">Area</label>
          <select id="a-tenant-area" class="form-control">
            <option value="ikhwan" ${!isEdit || tenant.area === "ikhwan" ? "selected" : ""}>Ikhwan</option>
            <option value="akhwat" ${isEdit && tenant.area === "akhwat" ? "selected" : ""}>Akhwat</option>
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
            const nama = document.getElementById("a-tenant-nama").value.trim();
            const area = document.getElementById("a-tenant-area").value;
            if (!nama) {
              showToast("Nama tenant wajib diisi.", "error");
              return;
            }
            closeModal();

            const prevSnapshot = state.tenants.map((t) => ({ ...t }));
            if (isEdit) {
              const targetId = tenant.id;
              const applyEdit = () => {
                const resolved = MasterSync.resolveId(targetId);
                const t = state.tenants.find((x) => x.id === resolved || x.id === targetId);
                if (t) {
                  t.nama = nama;
                  t.area = area;
                }
                refreshMasterAndRecap();
              };
              applyEdit();
              showToast("Tersimpan", "success");
              MasterSync.enqueue({
                action: "saveTenant",
                payload: { id: targetId, nama, area },
                errorMessage: "Gagal menyimpan tenant. Periksa koneksi lalu coba lagi.",
                onSuccess: (res) => {
                  applyAdminServerMasterVersion(res && res.version);
                  if (res && res.tenant) {
                    const t = state.tenants.find((x) => x.id === res.tenant.id);
                    const changed =
                      t && (t.nama !== res.tenant.nama || t.area !== res.tenant.area);
                    if (t) Object.assign(t, res.tenant);
                    if (changed) {
                      refreshMasterAndRecap();
                    } else {
                      markRecapDirtyOrSchedule();
                    }
                  }
                },
                onRollback: () => {
                  state.tenants = prevSnapshot;
                  refreshMasterAndRecap();
                },
                onReapply: applyEdit
              });
            } else {
              const tmpId = "tmp_t_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
              const newTenant = { id: tmpId, nama, area };
              const applyAdd = () => {
                if (!state.tenants.some((x) => x.id === tmpId)) {
                  state.tenants.push({ ...newTenant });
                }
                refreshMasterAndRecap();
              };
              applyAdd();
              showToast("Tersimpan", "success");
              MasterSync.enqueue({
                action: "saveTenant",
                tempId: tmpId,
                payload: { id: "", nama, area },
                errorMessage: "Gagal menambah tenant. Periksa koneksi lalu coba lagi.",
                onSuccess: (res) => {
                  applyAdminServerMasterVersion(res && res.version);
                  if (res && res.tenant) {
                    const idx = state.tenants.findIndex((x) => x.id === tmpId);
                    if (idx !== -1) state.tenants[idx] = res.tenant;
                    state.products.forEach((p) => {
                      if (p.id_tenant === tmpId) p.id_tenant = res.tenant.id;
                    });
                    if (!ensureMasterCtrl().confirmTempId("tenant", tmpId, res.tenant)) {
                      state.masterDirty = true;
                    }
                    markRecapDirtyOrSchedule();
                  }
                },
                onRollback: () => {
                  state.tenants = prevSnapshot;
                  refreshMasterAndRecap();
                },
                onReapply: applyAdd
              });
            }
          }
        }
      ]
    });
  }

  function openAdminProductModal(prod, tenant) {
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
          <label for="a-prod-nama" class="form-label">Nama produk</label>
          <input type="text" id="a-prod-nama" class="form-control" maxlength="100" value="${escapeHtml(
            isEdit ? prod.nama : ""
          )}" placeholder="Contoh: Sosis Bakar" />
        </div>
        <div class="form-group">
          <label for="a-prod-harga" class="form-label">Harga (Rp)</label>
          <div class="currency-input-wrap is-compact">
            <span class="currency-prefix" aria-hidden="true">Rp</span>
            <input type="text" id="a-prod-harga" class="currency-input" inputmode="numeric" maxlength="12" autocomplete="off" value="${escapeHtml(
              initialPriceValue
            )}" placeholder="Contoh: 10.000" />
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
            const nama = document.getElementById("a-prod-nama").value.trim();
            const priceInput = document.getElementById("a-prod-harga");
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
                const resolved = MasterSync.resolveId(targetId);
                const p = state.products.find((x) => x.id === resolved || x.id === targetId);
                if (p) {
                  p.nama = nama;
                  p.harga = harga;
                }
                refreshMasterAndRecap({ refreshMaster: true, refreshRecap: false });
              };
              applyEdit();
              showToast("Tersimpan", "success");
              MasterSync.enqueue({
                action: "saveProduct",
                payload: { id: targetId, id_tenant: idTenant, nama, harga },
                errorMessage: "Gagal menyimpan produk. Periksa koneksi lalu coba lagi.",
                onSuccess: (res) => {
                  applyAdminServerMasterVersion(res && res.version);
                  if (res && res.product) {
                    const p = state.products.find((x) => x.id === res.product.id);
                    const changed =
                      p &&
                      (p.nama !== res.product.nama ||
                        Number(p.harga) !== Number(res.product.harga) ||
                        p.id_tenant !== res.product.id_tenant ||
                        (p.ketersediaan || "tersedia") !== (res.product.ketersediaan || "tersedia"));
                    if (p) Object.assign(p, res.product);
                    if (changed) {
                      refreshMasterAndRecap({ refreshMaster: true, refreshRecap: false });
                    }
                  }
                },
                onRollback: () => {
                  state.products = prevSnapshot;
                  refreshMasterAndRecap({ refreshMaster: true, refreshRecap: false });
                },
                onReapply: applyEdit
              });
            } else {
              const tmpId = "tmp_p_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
              const newProd = { id: tmpId, id_tenant: idTenant, nama, harga, ketersediaan: "tersedia" };
              const applyAdd = () => {
                const resolvedTid = MasterSync.resolveId(idTenant);
                if (!state.products.some((x) => x.id === tmpId)) {
                  state.products.push({ ...newProd, id_tenant: resolvedTid });
                }
                refreshMasterAndRecap({ refreshMaster: true, refreshRecap: false });
              };
              applyAdd();
              showToast("Tersimpan", "success");
              MasterSync.enqueue({
                action: "saveProduct",
                tempId: tmpId,
                payload: { id: "", id_tenant: idTenant, nama, harga },
                errorMessage: "Gagal menambah produk. Periksa koneksi lalu coba lagi.",
                onSuccess: (res) => {
                  applyAdminServerMasterVersion(res && res.version);
                  if (res && res.product) {
                    const idx = state.products.findIndex((x) => x.id === tmpId);
                    if (idx !== -1) state.products[idx] = res.product;
                    if (!ensureMasterCtrl().confirmTempId("product", tmpId, res.product)) {
                      state.masterDirty = true;
                    }
                  }
                },
                onRollback: () => {
                  state.products = prevSnapshot;
                  refreshMasterAndRecap({ refreshMaster: true, refreshRecap: false });
                },
                onReapply: applyAdd
              });
            }
          }
        }
      ]
    });

    const priceInput = document.getElementById("a-prod-harga");
    if (priceInput) {
      priceInput.addEventListener("input", () => formatCurrencyTextInput(priceInput));
    }
  }

  function handleAdminToggleProductStock(prod) {
    const targetId = prod.id;
    const prevSnapshot = state.products.map((p) => ({ ...p }));
    const nextStatus = prod.ketersediaan === "habis" ? "tersedia" : "habis";

    const applyToggle = () => {
      const resolved = MasterSync.resolveId(targetId);
      const p = state.products.find((x) => x.id === resolved || x.id === targetId);
      if (p) {
        p.ketersediaan = nextStatus;
      }
      refreshMasterAndRecap({ refreshMaster: true, refreshRecap: false });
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
        applyAdminServerMasterVersion(res && res.version);
        if (res && res.product) {
          const p = state.products.find((x) => x.id === res.product.id);
          const changed =
            p && (p.ketersediaan || "tersedia") !== (res.product.ketersediaan || "tersedia");
          if (p) Object.assign(p, res.product);
          if (changed) {
            refreshMasterAndRecap({ refreshMaster: true, refreshRecap: false });
          }
        }
      },
      onRollback: () => {
        state.products = prevSnapshot;
        refreshMasterAndRecap({ refreshMaster: true, refreshRecap: false });
      },
      onReapply: applyToggle
    });
  }

  function handleAdminDeleteProduct(prod) {
    openDeleteProductConfirm({
      product: prod,
      onConfirm: () => {
        const snapshotProducts = state.products.map((p) => ({ ...p }));
        const targetId = prod.id;
        const removeOptimistic = () => {
          state.products = state.products.filter((p) => p.id !== targetId);
          refreshMasterAndRecap();
        };
        const restoreSnapshot = () => {
          state.products = snapshotProducts;
          refreshMasterAndRecap();
        };

        MasterSync.scheduleUndoDelete({
          key: "a_del_prod_" + targetId,
          message: "Dihapus",
          onOptimisticRemove: removeOptimistic,
          onUndo: restoreSnapshot,
          onCommit: () => {
            MasterSync.enqueue({
              action: "deleteProduct",
              payload: { id: targetId },
              errorMessage: "Gagal menghapus produk. Periksa koneksi lalu coba lagi.",
              onSuccess: (res) => applyAdminServerMasterVersion(res && res.version),
              onRollback: restoreSnapshot,
              onReapply: removeOptimistic
            });
          }
        });
      }
    });
  }

  function handleAdminDeleteTenant(tenant) {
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
          state.products = state.products.filter((p) => p.id_tenant !== targetId);
          if (mode === "semua") {
            state.tenants = state.tenants.filter((t) => t.id !== targetId);
          }
          refreshMasterAndRecap();
        };

        const restoreSnapshot = () => {
          state.tenants = snapshotTenants;
          state.products = snapshotProducts;
          refreshMasterAndRecap();
        };

        MasterSync.scheduleUndoDelete({
          key: "a_del_tenant_" + targetId + "_" + mode,
          message: "Dihapus",
          onOptimisticRemove: removeOptimistic,
          onUndo: restoreSnapshot,
          onCommit: () => {
            MasterSync.enqueue({
              action: "deleteTenant",
              payload: { id: targetId, mode },
              errorMessage: "Gagal menghapus tenant. Periksa koneksi lalu coba lagi.",
              onSuccess: (res) => applyAdminServerMasterVersion(res && res.version),
              onRollback: restoreSnapshot,
              onReapply: removeOptimistic
            });
          }
        });
      }
    });
  }

  // ==========================================================================
  // RESET DATA TRANSAKSI (KONFIRMASI GANDA + KETIK "RESET")
  // ==========================================================================

  function openResetStep1Modal() {
    openModal({
      title: "Hapus semua transaksi?",
      bodyHtml:
        "<p>Semua baris Transaksi dan Detail di Google Sheets akan dihapus permanen. Data Tenant dan Produk tetap aman.</p>",
      footerButtons: [
        { label: "Batal", className: "btn btn-outline", onClick: () => closeModal() },
        {
          label: "Lanjutkan",
          className: "btn btn-danger",
          isPrimary: true,
          onClick: openResetStep2Modal
        }
      ]
    });
  }

  function openResetStep2Modal() {
    openModal({
      title: "Ketik RESET untuk konfirmasi",
      bodyHtml: `
        <p>Ketik kata <strong>RESET</strong> dengan huruf kapital untuk menghapus seluruh data transaksi:</p>
        <div class="form-group">
          <input type="text" id="reset-confirm-input" class="form-control" placeholder="Ketik RESET" autocomplete="off" />
        </div>
      `,
      footerButtons: [
        { label: "Batal", className: "btn btn-outline", onClick: () => closeModal() },
        {
          label: "Hapus permanen",
          className: "btn btn-danger",
          isPrimary: true,
          onClick: async (btn) => {
            const val = document.getElementById("reset-confirm-input").value.trim();
            if (val !== "RESET") {
              showToast('Ketik "RESET" dengan huruf kapital.', "error");
              return;
            }
            setModalBusy(true);
            btn.disabled = true;
            btn.textContent = "Menghapus...";
            try {
              const data = await api("resetData", { confirmText: val });
              applyAdminData(data);
              setModalBusy(false);
              closeModal();
              showToast("Data transaksi direset", "success");
            } catch (err) {
              setModalBusy(false);
              showToast(err.message || "Gagal mereset data. Periksa koneksi lalu coba lagi.", "error");
              btn.disabled = false;
              btn.textContent = "Hapus permanen";
            }
          }
        }
      ]
    });
  }

  return {
    init,
    reset
  };
})();
