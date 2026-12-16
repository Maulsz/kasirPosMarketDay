/**
 * Modul Halaman Admin (Otoritas Penuh).
 * Tiga tab: Rekap, Transaksi, Tenant & Produk.
 */

const AdminView = (() => {
  let state = {
    config: { nama_event: "Market Day", kasir_lihat_semua_tenant: "ya" },
    tenants: [],
    products: [],
    recap: {
      totalPesanan: 0,
      totalUangMasuk: 0,
      uangKasirIkhwan: 0,
      uangKasirAkhwat: 0,
      pesananIkhwan: 0,
      pesananAkhwat: 0,
      perTenant: [],
      diperbaruiPada: ""
    },
    transactions: [],
    activeTab: "rekap",
    rekapFilterArea: "semua", // 'semua' | 'ikhwan' | 'akhwat'
    txSearchQuery: "",
    initializedEvents: false
  };

  function init(adminData) {
    applyAdminData(adminData);
    if (!state.initializedEvents) {
      bindEvents();
      state.initializedEvents = true;
    }
    switchTab("rekap");
  }

  function reset() {
    state.tenants = [];
    state.products = [];
    state.transactions = [];
    state.recap = {
      totalPesanan: 0,
      totalUangMasuk: 0,
      uangKasirIkhwan: 0,
      uangKasirAkhwat: 0,
      pesananIkhwan: 0,
      pesananAkhwat: 0,
      perTenant: [],
      diperbaruiPada: ""
    };
    state.rekapFilterArea = "semua";
    state.txSearchQuery = "";
  }

  function applyAdminData(data) {
    if (!data) return;
    if (data.config) state.config = data.config;
    if (Array.isArray(data.tenants)) state.tenants = data.tenants;
    if (Array.isArray(data.products)) state.products = data.products;
    if (data.recap) state.recap = data.recap;
    if (Array.isArray(data.transactions)) state.transactions = data.transactions;

    renderHeader();
    renderCurrentTab();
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
  }

  async function refreshAdminData() {
    const btn = document.getElementById("admin-refresh-btn");
    setButtonLoading(btn, true, "Memuat...");
    try {
      const data = await api("getAdminData");
      applyAdminData(data);
      showToast("Data rekap berhasil diperbarui.", "success");
    } catch (err) {
      showToast(err.message || "Gagal memperbarui data.", "error");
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

    renderCurrentTab();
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
    if (state.activeTab === "rekap") renderRekapTab();
    else if (state.activeTab === "transaksi") renderTransaksiTab();
    else if (state.activeTab === "master") renderMasterTab();
  }

  // ========================================================================
  // TAB 1: REKAP KEUANGAN & PEMBAGIAN PER TENANT
  // ========================================================================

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

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Total Pesanan (Aktif)</div>
          <div class="kpi-value">${r.totalPesanan || 0}</div>
          <div class="kpi-sub">Ikhwan: ${r.pesananIkhwan || 0} &bull; Akhwat: ${r.pesananAkhwat || 0}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Total Uang Masuk</div>
          <div class="kpi-value text-primary">${formatRupiah(r.totalUangMasuk)}</div>
          <div class="kpi-sub">Gabungan kedua kasir</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Uang di Kasir Ikhwan</div>
          <div class="kpi-value text-success">${formatRupiah(r.uangKasirIkhwan)}</div>
          <div class="kpi-sub">${r.pesananIkhwan || 0} pesanan aktif</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Uang di Kasir Akhwat</div>
          <div class="kpi-value text-success">${formatRupiah(r.uangKasirAkhwat)}</div>
          <div class="kpi-sub">${r.pesananAkhwat || 0} pesanan aktif</div>
        </div>
      </div>

      <div class="card">
        <div class="filter-row">
          <div>
            <h2 style="margin:0 0 4px;">Rekap Pembagian Uang Per Tenant</h2>
            <span class="text-muted" style="font-size:0.84rem;">Hanya menghitung transaksi berstatus aktif.</span>
          </div>
          <div class="btn-group">
            <button type="button" class="btn btn-sm ${
              state.rekapFilterArea === "semua" ? "btn-primary" : "btn-outline"
            }" data-rekap-filter="semua">Semua</button>
            <button type="button" class="btn btn-sm ${
              state.rekapFilterArea === "ikhwan" ? "btn-primary" : "btn-outline"
            }" data-rekap-filter="ikhwan">Ikhwan</button>
            <button type="button" class="btn btn-sm ${
              state.rekapFilterArea === "akhwat" ? "btn-primary" : "btn-outline"
            }" data-rekap-filter="akhwat">Akhwat</button>
            <button type="button" id="copy-rekap-btn" class="btn btn-sm btn-success">Salin Rekap</button>
          </div>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Nama Tenant</th>
                <th>Area</th>
                <th class="text-right">Jumlah Pesanan</th>
                <th class="text-right">Item Terjual</th>
                <th class="text-right">Total Dibayarkan ke Tenant</th>
              </tr>
            </thead>
            <tbody>
              ${
                filteredTenants.length === 0
                  ? '<tr><td colspan="5" class="empty-state">Tidak ada data tenant pada filter ini.</td></tr>'
                  : filteredTenants
                      .map(
                        (t) => `
                      <tr>
                        <td>
                          <strong>${escapeHtml(t.nama)}</strong>
                          ${
                            t.status === "nonaktif"
                              ? ' <span class="badge badge-muted">Nonaktif</span>'
                              : ""
                          }
                        </td>
                        <td><span class="badge ${
                          t.area === "ikhwan"
                            ? "badge-primary"
                            : t.area === "akhwat"
                            ? "badge-success"
                            : "badge-muted"
                        }">${escapeHtml(t.area)}</span></td>
                        <td class="text-right">${t.jumlahPesanan}</td>
                        <td class="text-right">${t.jumlahItem}</td>
                        <td class="text-right"><strong>${formatRupiah(t.totalUang)}</strong></td>
                      </tr>
                    `
                      )
                      .join("")
              }
            </tbody>
            <tfoot>
              <tr style="background:var(--surface-alt); font-weight:700;">
                <td colspan="3">Total (${escapeHtml(state.rekapFilterArea.toUpperCase())})</td>
                <td class="text-right">${totalItemFiltered}</td>
                <td class="text-right">${formatRupiah(totalTenantFiltered)}</td>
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
  }

  async function copyWhatsAppRecap(filteredTenants) {
    const r = state.recap;
    const eventName = state.config.nama_event || "Market Day";
    const filterLabel =
      state.rekapFilterArea === "semua"
        ? "Semua Area"
        : state.rekapFilterArea === "ikhwan"
        ? "Area Ikhwan"
        : "Area Akhwat";

    const lines = [
      `*REKAP ${eventName.toUpperCase()}*`,
      `Waktu Rekap: ${r.diperbaruiPada || "-"}`,
      `Filter Tenant: ${filterLabel}`,
      ``,
      `*RINGKASAN KASIR (TRANSAKSI AKTIF)*`,
      `- Total Pesanan: ${r.totalPesanan}`,
      `- Total Uang Masuk: ${formatRupiah(r.totalUangMasuk)}`,
      `- Kasir Ikhwan (${r.pesananIkhwan} pesanan): ${formatRupiah(r.uangKasirIkhwan)}`,
      `- Kasir Akhwat (${r.pesananAkhwat} pesanan): ${formatRupiah(r.uangKasirAkhwat)}`,
      ``,
      `*PEMBAGIAN UANG TENANT*`
    ];

    if (filteredTenants.length === 0) {
      lines.push(`(Belum ada data tenant)`);
    } else {
      filteredTenants.forEach((t, idx) => {
        lines.push(
          `${idx + 1}. ${t.nama} (${t.area}) — ${t.jumlahPesanan} pesanan, ${t.jumlahItem} item: *${formatRupiah(
            t.totalUang
          )}*`
        );
      });
    }

    const text = lines.join("\n");
    try {
      await navigator.clipboard.writeText(text);
      showToast("Teks rekap WhatsApp berhasil disalin!", "success");
    } catch (err) {
      openModal({
        title: "Salin Teks Rekap WhatsApp",
        bodyHtml: `<textarea class="form-control" rows="12" readonly onclick="this.select()">${escapeHtml(
          text
        )}</textarea>`,
        footerButtons: [{ label: "Tutup", className: "btn btn-primary", onClick: closeModal }]
      });
    }
  }

  // ========================================================================
  // TAB 2: DAFTAR SEMUA TRANSAKSI & PEMBATALAN
  // ========================================================================

  function renderTransaksiTab() {
    const container = document.getElementById("admin-tab-transaksi");
    if (!container) return;

    const q = state.txSearchQuery.toLowerCase();
    const filtered = state.transactions.filter((tx) => {
      if (!q) return true;
      return tx.no_pesanan.toLowerCase().includes(q);
    });

    container.innerHTML = `
      <div class="card">
        <div class="filter-row">
          <h2 style="margin:0;">Daftar Transaksi Kedua Kasir (${filtered.length})</h2>
          <div style="min-width:240px; flex:1; max-width:340px;">
            <input type="search" id="admin-tx-search" class="form-control" value="${escapeHtml(
              state.txSearchQuery
            )}" placeholder="Cari No. Pesanan (misal: IKH-001)..." />
          </div>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>No. Pesanan</th>
                <th>Waktu</th>
                <th>Kasir</th>
                <th class="text-right">Total</th>
                <th>Status</th>
                <th class="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${
                filtered.length === 0
                  ? '<tr><td colspan="6" class="empty-state">Tidak ada transaksi ditemukan.</td></tr>'
                  : filtered
                      .map(
                        (tx) => `
                      <tr>
                        <td><strong>${escapeHtml(tx.no_pesanan)}</strong></td>
                        <td>${escapeHtml(tx.waktu)}</td>
                        <td><span class="badge ${
                          tx.kasir === "ikhwan" ? "badge-primary" : "badge-success"
                        }">${escapeHtml(tx.kasir)}</span></td>
                        <td class="text-right"><strong>${formatRupiah(tx.total)}</strong></td>
                        <td><span class="badge ${
                          tx.status === "aktif" ? "badge-success" : "badge-danger"
                        }">${escapeHtml(tx.status)}</span></td>
                        <td class="text-right">
                          <div class="btn-group" style="justify-content:flex-end;">
                            <button type="button" class="btn btn-outline btn-sm" data-admin-tx-detail="${escapeHtml(
                              tx.no_pesanan
                            )}">Rincian</button>
                            ${
                              tx.status === "aktif"
                                ? `<button type="button" class="btn btn-danger btn-sm" data-admin-tx-cancel="${escapeHtml(
                                    tx.no_pesanan
                                  )}">Batalkan</button>`
                                : ""
                            }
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

      <div class="card" style="border-color:#fecaca;">
        <div class="card-header">
          <h3 class="text-danger">Zona Bahaya: Reset Data Transaksi</h3>
        </div>
        <p>Tindakan ini akan <strong>menghapus seluruh baris di tab Transaksi dan Detail</strong> di Google Sheets (misalnya setelah uji coba sebelum hari-H). Data <strong>Tenant dan Produk tidak akan dihapus</strong>.</p>
        <button type="button" id="admin-reset-data-btn" class="btn btn-danger">Reset Semua Data Transaksi</button>
      </div>
    `;

    const searchInput = document.getElementById("admin-tx-search");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        state.txSearchQuery = e.target.value.trim();
        renderTransaksiTab();
        // Pertahankan fokus dan posisi kursor di kotak pencarian
        const freshInput = document.getElementById("admin-tx-search");
        if (freshInput) {
          freshInput.focus();
          const len = freshInput.value.length;
          freshInput.setSelectionRange(len, len);
        }
      });
    }

    container.querySelectorAll("[data-admin-tx-detail]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tx = state.transactions.find((t) => t.no_pesanan === btn.dataset.adminTxDetail);
        if (tx) openTxDetailModal(tx);
      });
    });

    container.querySelectorAll("[data-admin-tx-cancel]").forEach((btn) => {
      btn.addEventListener("click", () => confirmCancelTx(btn.dataset.adminTxCancel));
    });

    const resetBtn = document.getElementById("admin-reset-data-btn");
    if (resetBtn) {
      resetBtn.addEventListener("click", openResetStep1Modal);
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
          <td>${escapeHtml(it.nama_produk)}<div class="text-muted" style="font-size:0.78rem">${escapeHtml(
          tenantMap[it.id_tenant] || it.id_tenant
        )}</div></td>
          <td class="text-right">${formatRupiah(it.harga)}</td>
          <td class="text-right">${it.qty}</td>
          <td class="text-right"><strong>${formatRupiah(it.subtotal)}</strong></td>
        </tr>
      `
      )
      .join("");

    openModal({
      title: `Rincian Transaksi ${tx.no_pesanan}`,
      bodyHtml: `
        <div style="margin-bottom:12px;">
          <div><strong>Kasir:</strong> ${escapeHtml(tx.kasir)} &bull; <strong>Status:</strong> ${escapeHtml(
        tx.status
      )}</div>
          <div class="text-muted" style="font-size:0.85rem;">Waktu: ${escapeHtml(tx.waktu)}</div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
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
        <div style="margin-top:12px; border-top:1px solid var(--border); padding-top:8px;">
          <div class="receipt-line"><strong>Total</strong><strong>${formatRupiah(tx.total)}</strong></div>
          <div class="receipt-line"><span>Bayar</span><span>${formatRupiah(tx.bayar)}</span></div>
          <div class="receipt-line"><span>Kembalian</span><span>${formatRupiah(tx.kembalian)}</span></div>
        </div>
      `,
      footerButtons: [{ label: "Tutup", className: "btn btn-primary", onClick: closeModal }]
    });
  }

  function confirmCancelTx(noPesanan) {
    openModal({
      title: `Batalkan Transaksi ${noPesanan}?`,
      bodyHtml:
        "<p>Status transaksi akan diubah menjadi <strong>batal</strong> dan tidak lagi dihitung dalam rekap uang kasir maupun pembagian tenant.</p><p class='text-muted'>Baris transaksi tetap tersimpan di Google Sheets untuk audit.</p>",
      footerButtons: [
        { label: "Kembali", className: "btn btn-outline", onClick: closeModal },
        {
          label: "Ya, Batalkan Transaksi",
          className: "btn btn-danger",
          onClick: async (btn) => {
            btn.disabled = true;
            btn.textContent = "Membatalkan...";
            try {
              const data = await api("cancelTransaction", { no_pesanan: noPesanan });
              applyAdminData(data);
              closeModal();
              showToast(`Transaksi ${noPesanan} telah dibatalkan.`, "success");
            } catch (err) {
              showToast(err.message || "Gagal membatalkan transaksi.", "error");
              btn.disabled = false;
              btn.textContent = "Ya, Batalkan Transaksi";
            }
          }
        }
      ]
    });
  }

  // ========================================================================
  // TAB 3: KELOLA SEMUA TENANT & PRODUK (SOFT DELETE)
  // ========================================================================

  function renderMasterTab() {
    const container = document.getElementById("admin-tab-master");
    if (!container) return;

    const tenantMap = {};
    state.tenants.forEach((t) => {
      tenantMap[t.id] = t;
    });

    container.innerHTML = `
      <div class="alert alert-info">
        <strong>Catatan Penghapusan (Soft Delete):</strong> Tombol <em>Hapus (Nonaktifkan)</em> hanya mengubah status menjadi <strong>nonaktif</strong> dan <strong>tidak menghapus baris di Google Sheets</strong>. Hal ini penting agar catatan transaksi lama yang merujuk ke tenant/produk tersebut tidak rusak atau hilang dari rekap.
      </div>

      <div class="two-col-grid">
        <div class="card">
          <div class="card-header">
            <h3>Semua Tenant (${state.tenants.length})</h3>
            <button type="button" id="admin-add-tenant-btn" class="btn btn-primary btn-sm">+ Tambah Tenant</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Nama Tenant</th>
                  <th>Area</th>
                  <th>Status</th>
                  <th class="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${
                  state.tenants.length === 0
                    ? '<tr><td colspan="4" class="empty-state">Belum ada tenant.</td></tr>'
                    : state.tenants
                        .map(
                          (t) => `
                        <tr>
                          <td><strong>${escapeHtml(t.nama)}</strong><div class="text-muted" style="font-size:0.78rem">${escapeHtml(
                            t.id
                          )}</div></td>
                          <td><span class="badge ${
                            t.area === "ikhwan" ? "badge-primary" : "badge-success"
                          }">${escapeHtml(t.area)}</span></td>
                          <td><span class="badge ${
                            t.status === "aktif" ? "badge-success" : "badge-muted"
                          }">${escapeHtml(t.status)}</span></td>
                          <td class="text-right">
                            <div class="btn-group" style="justify-content:flex-end;">
                              <button type="button" class="btn btn-outline btn-sm" data-a-edit-tenant="${escapeHtml(
                                t.id
                              )}">Edit</button>
                              <button type="button" class="btn ${
                                t.status === "aktif" ? "btn-danger" : "btn-success"
                              } btn-sm" data-a-toggle-tenant="${escapeHtml(t.id)}">${
                            t.status === "aktif" ? "Hapus (Nonaktif)" : "Aktifkan"
                          }</button>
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
            <h3>Semua Produk (${state.products.length})</h3>
            <button type="button" id="admin-add-prod-btn" class="btn btn-primary btn-sm" ${
              state.tenants.length === 0 ? "disabled" : ""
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
                  state.products.length === 0
                    ? '<tr><td colspan="4" class="empty-state">Belum ada produk.</td></tr>'
                    : state.products
                        .map((p) => {
                          const t = tenantMap[p.id_tenant];
                          return `
                            <tr>
                              <td>
                                <strong>${escapeHtml(p.nama)}</strong>
                                <div class="text-muted" style="font-size:0.78rem">${escapeHtml(
                                  t ? `${t.nama} (${t.area})` : p.id_tenant
                                )}</div>
                              </td>
                              <td>${formatRupiah(p.harga)}</td>
                              <td><span class="badge ${
                                p.status === "aktif" ? "badge-success" : "badge-muted"
                              }">${escapeHtml(p.status)}</span></td>
                              <td class="text-right">
                                <div class="btn-group" style="justify-content:flex-end;">
                                  <button type="button" class="btn btn-outline btn-sm" data-a-edit-prod="${escapeHtml(
                                    p.id
                                  )}">Edit</button>
                                  <button type="button" class="btn ${
                                    p.status === "aktif" ? "btn-danger" : "btn-success"
                                  } btn-sm" data-a-toggle-prod="${escapeHtml(p.id)}">${
                            p.status === "aktif" ? "Hapus (Nonaktif)" : "Aktifkan"
                          }</button>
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
      </div>
    `;

    const addT = document.getElementById("admin-add-tenant-btn");
    if (addT) addT.addEventListener("click", () => openAdminTenantModal(null));

    const addP = document.getElementById("admin-add-prod-btn");
    if (addP) addP.addEventListener("click", () => openAdminProductModal(null));

    container.querySelectorAll("[data-a-edit-tenant]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const t = state.tenants.find((x) => x.id === btn.dataset.aEditTenant);
        if (t) openAdminTenantModal(t);
      });
    });

    container.querySelectorAll("[data-a-toggle-tenant]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const t = state.tenants.find((x) => x.id === btn.dataset.aToggleTenant);
        if (t) adminToggleStatus("tenant", t.id, t.status === "aktif" ? "nonaktif" : "aktif", btn);
      });
    });

    container.querySelectorAll("[data-a-edit-prod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = state.products.find((x) => x.id === btn.dataset.aEditProd);
        if (p) openAdminProductModal(p);
      });
    });

    container.querySelectorAll("[data-a-toggle-prod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = state.products.find((x) => x.id === btn.dataset.aToggleProd);
        if (p) adminToggleStatus("produk", p.id, p.status === "aktif" ? "nonaktif" : "aktif", btn);
      });
    });
  }

  function openAdminTenantModal(tenant) {
    const isEdit = Boolean(tenant);
    openModal({
      title: isEdit ? `Edit Tenant (${tenant.id})` : "Tambah Tenant Baru",
      bodyHtml: `
        <div class="form-group">
          <label for="a-tenant-nama" class="form-label">Nama Tenant</label>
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
        <div class="form-group">
          <label for="a-tenant-status" class="form-label">Status</label>
          <select id="a-tenant-status" class="form-control">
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
            const nama = document.getElementById("a-tenant-nama").value.trim();
            const area = document.getElementById("a-tenant-area").value;
            const status = document.getElementById("a-tenant-status").value;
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
                area,
                status
              });
              applyAdminData(data);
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

  function openAdminProductModal(prod) {
    const isEdit = Boolean(prod);
    openModal({
      title: isEdit ? `Edit Produk (${prod.id})` : "Tambah Produk Baru",
      bodyHtml: `
        <div class="form-group">
          <label for="a-prod-tenant" class="form-label">Tenant</label>
          <select id="a-prod-tenant" class="form-control">
            ${state.tenants
              .map(
                (t) =>
                  `<option value="${escapeHtml(t.id)}" ${
                    isEdit && prod.id_tenant === t.id ? "selected" : ""
                  }>${escapeHtml(t.nama)} (${escapeHtml(t.area)} - ${escapeHtml(t.status)})</option>`
              )
              .join("")}
          </select>
        </div>
        <div class="form-group">
          <label for="a-prod-nama" class="form-label">Nama Produk</label>
          <input type="text" id="a-prod-nama" class="form-control" maxlength="100" value="${escapeHtml(
            isEdit ? prod.nama : ""
          )}" placeholder="Contoh: Sosis Bakar" />
        </div>
        <div class="form-group">
          <label for="a-prod-harga" class="form-label">Harga (Rp, bilangan bulat)</label>
          <input type="number" id="a-prod-harga" class="form-control" min="0" step="500" value="${
            isEdit ? prod.harga : ""
          }" placeholder="Contoh: 10000" />
        </div>
        <div class="form-group">
          <label for="a-prod-status" class="form-label">Status</label>
          <select id="a-prod-status" class="form-control">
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
            const id_tenant = document.getElementById("a-prod-tenant").value;
            const nama = document.getElementById("a-prod-nama").value.trim();
            const harga = Number(document.getElementById("a-prod-harga").value);
            const status = document.getElementById("a-prod-status").value;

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
              applyAdminData(data);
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

  async function adminToggleStatus(type, id, newStatus, btnEl) {
    if (btnEl) btnEl.disabled = true;
    try {
      const data = await api("toggleStatus", { type, id, status: newStatus });
      applyAdminData(data);
      showToast(`Status berhasil diubah menjadi ${newStatus}.`, "success");
    } catch (err) {
      showToast(err.message || "Gagal mengubah status.", "error");
      if (btnEl) btnEl.disabled = false;
    }
  }

  function openResetStep1Modal() {
    openModal({
      title: "Konfirmasi 1/2: Hapus Semua Transaksi?",
      bodyHtml:
        "<p>Anda akan menghapus <strong>SELURUH data Transaksi dan Detail</strong> di Google Sheets. Tindakan ini <strong>tidak dapat dibatalkan</strong>.</p><p>Pastikan Anda sudah menyalin rekap atau hanya melakukan ini setelah simulasi sebelum hari-H.</p>",
      footerButtons: [
        { label: "Batal", className: "btn btn-outline", onClick: closeModal },
        {
          label: "Lanjutkan ke Konfirmasi Akhir",
          className: "btn btn-danger",
          onClick: openResetStep2Modal
        }
      ]
    });
  }

  function openResetStep2Modal() {
    openModal({
      title: "Konfirmasi 2/2: Ketik RESET",
      bodyHtml: `
        <p>Untuk benar-benar menghapus seluruh baris Transaksi dan Detail, ketik kata <strong>RESET</strong> (huruf kapital) di bawah ini:</p>
        <div class="form-group">
          <input type="text" id="reset-confirm-input" class="form-control" placeholder="Ketik RESET" autocomplete="off" />
        </div>
      `,
      footerButtons: [
        { label: "Batal", className: "btn btn-outline", onClick: closeModal },
        {
          label: "Hapus Permanen Sekarang",
          className: "btn btn-danger",
          onClick: async (btn) => {
            const val = document.getElementById("reset-confirm-input").value.trim();
            if (val !== "RESET") {
              showToast('Anda harus mengetik "RESET" dengan huruf kapital.', "error");
              return;
            }
            btn.disabled = true;
            btn.textContent = "Menghapus...";
            try {
              const data = await api("resetData", { confirmText: val });
              applyAdminData(data);
              closeModal();
              showToast("Semua data transaksi & detail berhasil direset.", "success");
            } catch (err) {
              showToast(err.message || "Gagal mereset data.", "error");
              btn.disabled = false;
              btn.textContent = "Hapus Permanen Sekarang";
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
