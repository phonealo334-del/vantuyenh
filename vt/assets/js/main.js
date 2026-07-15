(function () {
  const appRoot = document.getElementById('app');
  const state = {
    currentPage: 'dashboard'
  };

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function numberFormat(value) {
    return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(value);
  }

  function formatCurrency(value) {
    return `${numberFormat(value)}đ`;
  }

  function slugify(value) {
    return String(value)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function exportToCsv(title, headers, rows) {
    const escapeCsv = (value) => {
      const text = String(value ?? '');
      return `"${text.replace(/"/g, '""')}"`;
    };

    const lines = [
      headers.map(escapeCsv).join(','),
      ...rows.map((row) => row.map(escapeCsv).join(','))
    ];

    downloadFile(`${slugify(title)}.csv`, lines.join('\n'), 'text/csv;charset=utf-8;');
  }

  function exportToWord(title, lines) {
    const content = `\ufeff${title}\n\n${lines.join('\n')}`;
    downloadFile(`${slugify(title)}.doc`, content, 'application/msword;charset=utf-8;');
  }

  function bindExportActions({ title, wordLines, csvHeaders, csvRows, onWord, onExcel, onPrint }) {
    const toolbar = document.querySelector('[data-export-toolbar="true"]');
    if (!toolbar) return;

    toolbar.querySelector('[data-export="word"]')?.addEventListener('click', () => {
      if (onWord) {
        onWord();
        return;
      }
      exportToWord(title, wordLines);
    });
    toolbar.querySelector('[data-export="excel"]')?.addEventListener('click', () => {
      if (onExcel) {
        onExcel();
        return;
      }
      exportToCsv(title, csvHeaders, csvRows);
    });
    toolbar.querySelector('[data-export="print"]')?.addEventListener('click', () => {
      if (onPrint) {
        onPrint();
        return;
      }
      window.print();
    });
  }

  // Simple detail overlay for products
  function showProductDetail(detail) {
    const existing = document.getElementById('productDetailOverlay');
    if (existing) existing.remove();
    const overlay = document.createElement('div');
    overlay.id = 'productDetailOverlay';
    overlay.style.position = 'fixed';
    overlay.style.left = 0;
    overlay.style.top = 0;
    overlay.style.right = 0;
    overlay.style.bottom = 0;
    overlay.style.background = 'rgba(0,0,0,0.4)';
    overlay.style.display = 'flex';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    overlay.style.zIndex = 9999;

    overlay.innerHTML = `
      <div style="background:white; padding:20px; border-radius:12px; width:400px; max-width:90%; box-shadow:0 10px 30px rgba(0,0,0,0.2)">
        <h3 style="margin-top:0">${escapeHtml(detail.name)}</h3>
        <p><strong>Giá:</strong> ${escapeHtml(detail.price)}</p>
        <p><strong>${escapeHtml(detail.stockText || '')}</strong></p>
        <div style="text-align:right; margin-top:12px">
          <button id="closeDetailBtn" class="btn-secondary">Đóng</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    document.getElementById('closeDetailBtn')?.addEventListener('click', () => overlay.remove());
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
  }
  function setActiveMenu(page) {
    document.querySelectorAll('.menu-link').forEach((link) => {
      link.classList.toggle('active', link.getAttribute('data-page') === page);
    });
  }

  function showEditDialog({ title, label, initialValue }) {
    return new Promise((resolve) => {
      const existing = document.getElementById('appDialogOverlay');
      if (existing) existing.remove();

      const overlay = document.createElement('div');
      overlay.id = 'appDialogOverlay';
      overlay.style.position = 'fixed';
      overlay.style.left = 0;
      overlay.style.top = 0;
      overlay.style.right = 0;
      overlay.style.bottom = 0;
      overlay.style.background = 'rgba(15, 23, 42, 0.45)';
      overlay.style.display = 'flex';
      overlay.style.alignItems = 'center';
      overlay.style.justifyContent = 'center';
      overlay.style.zIndex = 9999;
      overlay.style.padding = '16px';

      overlay.innerHTML = `
        <div style="background:white; padding:24px; border-radius:14px; width:min(420px, 100%); box-shadow:0 20px 45px rgba(15, 23, 42, 0.22)">
          <h3 style="margin:0 0 8px; color:#111827;">${escapeHtml(title)}</h3>
          <p style="margin:0 0 12px; color:#64748b;">${escapeHtml(label)}</p>
          <input id="appDialogInput" type="text" value="${escapeHtml(initialValue)}" style="width:100%; padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; margin-bottom:14px; font-size:14px;" />
          <div style="display:flex; justify-content:flex-end; gap:8px;">
            <button id="appDialogCancel" class="btn-secondary" style="padding:10px 14px;">Hủy</button>
            <button id="appDialogSave" class="btn-add" style="max-width:140px; padding:10px 14px;">Lưu</button>
          </div>
        </div>
      `;

      document.body.appendChild(overlay);
      const input = overlay.querySelector('#appDialogInput');
      const saveBtn = overlay.querySelector('#appDialogSave');
      const cancelBtn = overlay.querySelector('#appDialogCancel');

      const close = (value) => {
        overlay.remove();
        resolve(value);
      };

      saveBtn?.addEventListener('click', () => close(input.value.trim()));
      cancelBtn?.addEventListener('click', () => close(null));
      input?.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          close(input.value.trim());
        }
        if (event.key === 'Escape') {
          close(null);
        }
      });
      overlay.addEventListener('click', (event) => {
        if (event.target === overlay) close(null);
      });
      setTimeout(() => input?.focus(), 0);
    });
  }

  function renderLoading() {
    if (!appRoot) return;
    appRoot.innerHTML = '<div class="page-loading">Đang tải dữ liệu...</div>';
  }

  function renderDashboard() {
    renderLoading();
    mockApi.getDashboardSummary().then((summary) => {
      appRoot.innerHTML = `
        <div class="dashboard animate-in">
          <div class="card">
            <div class="card-icon"><i class="fas fa-users"></i></div>
            <div class="card-title">Tổng nhân viên</div>
            <div class="card-value">${summary.employees}</div>
            <div class="card-footer"><i class="fas fa-arrow-up"></i> +3 tháng này</div>
          </div>
          <div class="card">
            <div class="card-icon"><i class="fas fa-box"></i></div>
            <div class="card-title">Sản phẩm</div>
            <div class="card-value">${summary.products}</div>
            <div class="card-footer"><i class="fas fa-check"></i> Đang hoạt động</div>
          </div>
          <div class="card">
            <div class="card-icon"><i class="fas fa-handshake"></i></div>
            <div class="card-title">Khách hàng</div>
            <div class="card-value">${summary.customers}</div>
            <div class="card-footer"><i class="fas fa-arrow-up"></i> +2 tuần này</div>
          </div>
          <div class="card">
            <div class="card-icon"><i class="fas fa-wallet"></i></div>
            <div class="card-title">Lợi nhuận</div>
            <div class="card-value">${formatCurrency(summary.profit)}</div>
            <div class="card-footer"><i class="fas fa-chart-line"></i> Tháng này</div>
          </div>
        </div>
        <div class="chart-container animate-in">
          <h3>Biểu đồ doanh thu</h3>
          <canvas id="revenueChart"></canvas>
        </div>
      `;

      setTimeout(() => {
        if (typeof Chart !== 'undefined') {
          const ctx = document.getElementById('revenueChart');
          if (ctx) {
            new Chart(ctx, {
              type: 'line',
              data: {
                labels: ['Tuần 1', 'Tuần 2', 'Tuần 3', 'Tuần 4'],
                datasets: [{
                  label: 'Doanh thu',
                  data: [8, 12, 10, 15],
                  borderColor: '#2563eb',
                  backgroundColor: 'rgba(37, 99, 235, 0.12)',
                  fill: true,
                  tension: 0.35
                }]
              },
              options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: true, position: 'top' } },
                scales: { y: { beginAtZero: true } }
              }
            });
          }
        }
      }, 100);
    }).catch(() => {
      appRoot.innerHTML = '<div class="page-loading">Không thể tải dữ liệu.</div>';
    });
  }

  function renderEmployees() {
    renderLoading();
    mockApi.getEmployees().then((employees) => {
      appRoot.innerHTML = `
        <div class="employee-container animate-in">
          <div class="employee-header">
            <h2>Quản lý nhân sự</h2>
          </div>
          <form id="employeeAddForm" class="inline-add-form">
            <div class="form-row">
              <div class="form-group">
                <label for="employeeName">Tên nhân viên</label>
                <input id="employeeName" type="text" placeholder="Nhập tên nhân viên">
              </div>
              <div class="form-group">
                <label for="employeeRole">Chức vụ</label>
                <input id="employeeRole" type="text" placeholder="Nhập chức vụ">
              </div>
              <div class="form-group">
                <label for="employeePhone">Số điện thoại</label>
                <input id="employeePhone" type="text" placeholder="Nhập số điện thoại">
              </div>
              <div class="form-group">
                <label for="employeeEmail">Email</label>
                <input id="employeeEmail" type="email" placeholder="Nhập email">
              </div>
            </div>
            <button type="submit" class="btn-add" style="max-width: 220px;">Thêm nhân viên</button>
          </form>
          <div class="employee-stats">
            <div class="stat-card"><label>Tổng số</label><value>${employees.length}</value></div>
            <div class="stat-card"><label>Đang làm việc</label><value>${employees.filter((item) => item.status === 'Active').length}</value></div>
            <div class="stat-card"><label>Chờ duyệt</label><value>${employees.filter((item) => item.status === 'Pending').length}</value></div>
          </div>
          <table class="employee-table">
            <thead><tr><th>ID</th><th>Tên</th><th>Chức vụ</th><th>Điện thoại</th><th>Email</th><th>Trạng thái</th><th>Hành động</th></tr></thead>
            <tbody>
              ${employees.map((employee) => `
                <tr>
                  <td>${employee.id}</td>
                  <td>${escapeHtml(employee.name)}</td>
                  <td>${escapeHtml(employee.role)}</td>
                  <td>${escapeHtml(employee.phone)}</td>
                  <td>${escapeHtml(employee.email)}</td>
                  <td><span class="badge ${employee.status === 'Active' ? 'badge-success' : 'badge-warning'}">${escapeHtml(employee.status)}</span></td>
                  <td>
                    <button class="btn-secondary" data-action="edit" data-id="${employee.id}">Sửa</button>
                    <button class="btn-secondary" data-action="delete" data-id="${employee.id}">Xóa</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;

      const empForm = document.getElementById('employeeAddForm');
      empForm?.addEventListener('submit', (event) => {
        event.preventDefault();
        const name = document.getElementById('employeeName').value.trim();
        const role = document.getElementById('employeeRole').value.trim();
        const phone = document.getElementById('employeePhone').value.trim();
        const email = document.getElementById('employeeEmail').value.trim();
        if (!name || !role || !phone || !email) return;
        mockApi.addEmployee({ name, role, phone, email, status: 'Pending' }).then(() => renderEmployees());
      });

      document.querySelectorAll('[data-action="delete"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = Number(btn.getAttribute('data-id'));
          if (confirm('Bạn có chắc muốn xóa nhân viên này?')) {
            mockApi.deleteEmployee(id).then(() => renderEmployees());
          }
        });
      });

      document.querySelectorAll('[data-action="edit"]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = Number(btn.getAttribute('data-id'));
          const emp = employees.find((e) => e.id === id);
          if (!emp) return;

          const newName = await showEditDialog({
            title: 'Chỉnh sửa nhân viên',
            label: 'Nhập tên mới cho nhân viên',
            initialValue: emp.name
          });

          if (newName == null || newName === '') return;
          mockApi.updateEmployee(id, { name: newName }).then(() => renderEmployees());
        });
      });
    });
  }

  function renderProducts() {
    renderLoading();
    mockApi.getProducts().then((products) => {
      appRoot.innerHTML = `
        <div class="product-container animate-in">
          <div class="employee-header">
            <h2>Quản lý sản phẩm</h2>
          </div>
          <form id="productAddForm" class="inline-add-form">
            <div class="form-row">
              <div class="form-group">
                <label for="productName">Tên sản phẩm</label>
                <input id="productName" type="text" placeholder="Nhập tên sản phẩm">
              </div>
              <div class="form-group">
                <label for="productPrice">Giá</label>
                <input id="productPrice" type="number" placeholder="Nhập giá">
              </div>
              <div class="form-group">
                <label for="productStock">Số lượng</label>
                <input id="productStock" type="number" placeholder="Nhập số lượng">
              </div>
            </div>
            <button type="submit" class="btn-add" style="max-width: 220px;">Thêm sản phẩm</button>
          </form>
          <div class="product-grid">
            ${products.map((product) => `
              <div class="product-card" data-id="${product.id}">
                <div class="product-image">📦</div>
                <div class="product-info">
                  <div class="product-name">${escapeHtml(product.name)}</div>
                  <div class="product-price">${formatCurrency(product.price)}</div>
                  <div>Tồn kho: ${product.stock}</div>
                  <div class="mt-1"><span class="badge ${product.status === 'Available' ? 'badge-success' : 'badge-warning'}">${escapeHtml(product.status)}</span></div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;

      const prodForm = document.getElementById('productAddForm');
      prodForm?.addEventListener('submit', (event) => {
        event.preventDefault();
        const name = document.getElementById('productName').value.trim();
        const price = Number(document.getElementById('productPrice').value.trim());
        const stock = Number(document.getElementById('productStock').value.trim());
        if (!name || Number.isNaN(price) || Number.isNaN(stock)) return;
        mockApi.addProduct({ name, category: 'Mới', price, stock, status: 'Available' }).then(() => renderProducts());
      });

      document.querySelectorAll('.product-card').forEach((card) => {
        card.addEventListener('click', () => {
          const id = Number(card.getAttribute('data-id'));
          const selected = products.find((item) => item.id === id);
          if (!selected) return;
          showProductDetail({
            name: selected.name,
            price: formatCurrency(selected.price),
            stockText: `Tồn kho: ${selected.stock}`
          });
        });
      });

      document.querySelectorAll('.product-card .product-info').forEach((info) => {
        info.style.cursor = 'pointer';
      });
    });
  }

  function renderCustomers() {
    renderLoading();
    mockApi.getCustomers().then((customers) => {
      appRoot.innerHTML = `
        <div class="customer-container animate-in">
          <div class="employee-header">
            <h2>Quản lý khách hàng</h2>
          </div>
          <form id="customerAddForm" class="inline-add-form">
            <div class="form-row">
              <div class="form-group">
                <label for="customerCompany">Tên công ty</label>
                <input id="customerCompany" type="text" placeholder="Nhập tên công ty">
              </div>
              <div class="form-group">
                <label for="customerContact">Người liên hệ</label>
                <input id="customerContact" type="text" placeholder="Nhập người liên hệ">
              </div>
              <div class="form-group">
                <label for="customerPhone">Điện thoại</label>
                <input id="customerPhone" type="text" placeholder="Nhập số điện thoại">
              </div>
              <div class="form-group">
                <label for="customerAddress">Địa chỉ</label>
                <input id="customerAddress" type="text" placeholder="Nhập địa chỉ">
              </div>
            </div>
            <button type="submit" class="btn-add" style="max-width: 220px;">Thêm khách hàng</button>
          </form>
          <table class="customer-table">
            <thead><tr><th>ID</th><th>Tên công ty</th><th>Người liên hệ</th><th>Điện thoại</th><th>Địa chỉ</th><th>Trạng thái</th></tr></thead>
            <tbody>
              ${customers.map((customer) => `
                <tr>
                  <td>${customer.id}</td>
                  <td>${escapeHtml(customer.company)}</td>
                  <td>${escapeHtml(customer.contact)}</td>
                  <td>${escapeHtml(customer.phone)}</td>
                  <td>${escapeHtml(customer.address)}</td>
                  <td><span class="badge badge-info">${escapeHtml(customer.status)}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;

      document.getElementById('customerAddForm')?.addEventListener('submit', (event) => {
        event.preventDefault();
        const company = document.getElementById('customerCompany').value.trim();
        const contact = document.getElementById('customerContact').value.trim();
        const phone = document.getElementById('customerPhone').value.trim();
        const address = document.getElementById('customerAddress').value.trim();
        if (!company || !contact || !phone || !address) return;
        mockApi.addCustomer({ company, contact, phone, address, status: 'Mới' }).then(() => renderCustomers());
      });
    });
  }

  function renderFinance() {
    renderLoading();
    mockApi.getFinanceSummary().then((summary) => {
      const financeRows = summary.transactions.map((transaction) => [
        transaction.date,
        transaction.type === 'income' ? 'Thu nhập' : 'Chi phí',
        transaction.description,
        formatCurrency(transaction.amount),
        transaction.status
      ]);

      appRoot.innerHTML = `
        <div class="finance-container animate-in">
          <div class="page-toolbar" data-export-toolbar="true">
            <button type="button" class="btn-secondary" data-export="word">Xuất Word</button>
            <button type="button" class="btn-secondary" data-export="excel" title="Xuất Excel" aria-label="Xuất Excel">Xuất Excel</button>
            <button type="button" class="btn-add" data-export="print">In doanh thu</button>
          </div>
          <h2>Quản lý tài chính</h2>
          <div class="finance-summary">
            <div class="summary-card"><div class="summary-label">Doanh thu</div><div class="summary-value">${formatCurrency(summary.income)}</div></div>
            <div class="summary-card"><div class="summary-label">Chi phí</div><div class="summary-value">${formatCurrency(summary.expense)}</div></div>
            <div class="summary-card"><div class="summary-label">Lợi nhuận</div><div class="summary-value">${formatCurrency(summary.profit)}</div></div>
            <div class="summary-card"><div class="summary-label">Giao dịch</div><div class="summary-value">${summary.transactions.length}</div></div>
          </div>
          <div class="transaction-list">
            <h3>Giao dịch gần đây</h3>
            <table class="customer-table">
              <thead><tr><th>Ngày</th><th>Loại</th><th>Mô tả</th><th>Số tiền</th><th>Trạng thái</th></tr></thead>
              <tbody>
                ${summary.transactions.map((transaction) => `
                  <tr>
                    <td>${escapeHtml(transaction.date)}</td>
                    <td>${transaction.type === 'income' ? 'Thu nhập' : 'Chi phí'}</td>
                    <td>${escapeHtml(transaction.description)}</td>
                    <td>${formatCurrency(transaction.amount)}</td>
                    <td><span class="badge ${transaction.type === 'income' ? 'badge-success' : 'badge-warning'}">${escapeHtml(transaction.status)}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      bindExportActions({
        title: 'doanh-thu',
        wordLines: [
          'Quản lý tài chính',
          '',
          `Doanh thu: ${formatCurrency(summary.income)}`,
          `Chi phí: ${formatCurrency(summary.expense)}`,
          `Lợi nhuận: ${formatCurrency(summary.profit)}`,
          '',
          'Ngày | Loại | Mô tả | Số tiền | Trạng thái',
          ...financeRows.map((row) => row.join(' | '))
        ],
        csvHeaders: ['Ngày', 'Loại', 'Mô tả', 'Số tiền', 'Trạng thái'],
        csvRows: financeRows
      });
    });
  }

  function renderTransactionHistory() {
    renderLoading();
    mockApi.getFinanceSummary().then((summary) => {
      appRoot.innerHTML = `
        <div class="finance-container animate-in">
          <h2>Lịch sử giao dịch</h2>
          <div class="transaction-filters">
            <div class="filter-group">
              <label>Loại giao dịch</label>
              <select id="historyTypeFilter">
                <option value="all">Tất cả</option>
                <option value="income">Thu nhập</option>
                <option value="expense">Chi phí</option>
              </select>
            </div>
            <div class="filter-group">
              <label>Từ ngày</label>
              <input id="historyDateFrom" type="date" value="2026-01-01">
            </div>
            <div class="filter-group">
              <label>Đến ngày</label>
              <input id="historyDateTo" type="date" value="${new Date().toISOString().slice(0, 10)}">
            </div>
          </div>
          <div class="transaction-list">
            <table class="customer-table" id="transactionHistoryTable">
              <thead><tr><th>Ngày</th><th>Loại</th><th>Chi tiết</th><th>Số tiền</th><th>Trạng thái</th></tr></thead>
              <tbody>
                ${renderTransactionRows(summary.transactions)}
              </tbody>
            </table>
          </div>
        </div>
      `;

      const typeFilter = document.getElementById('historyTypeFilter');
      const dateFromFilter = document.getElementById('historyDateFrom');
      const dateToFilter = document.getElementById('historyDateTo');
      const historyTable = document.getElementById('transactionHistoryTable').querySelector('tbody');

      function updateHistoryTable() {
        const type = typeFilter.value;
        const fromDate = new Date(dateFromFilter.value || '1970-01-01');
        const toDate = new Date(dateToFilter.value || '9999-12-31');

        const filtered = summary.transactions.filter((transaction) => {
          const transactionDate = new Date(transaction.date);
          const matchesType = type === 'all' || transaction.type === type;
          const withinFrom = transactionDate >= fromDate;
          const withinTo = transactionDate <= toDate;
          return matchesType && withinFrom && withinTo;
        });

        historyTable.innerHTML = renderTransactionRows(filtered);
      }

      typeFilter.addEventListener('change', updateHistoryTable);
      dateFromFilter.addEventListener('change', updateHistoryTable);
      dateToFilter.addEventListener('change', updateHistoryTable);
    });
  }

  function renderTransactionRows(transactions) {
    if (!transactions || transactions.length === 0) {
      return '<tr><td colspan="5" style="text-align:center; color: var(--text-light);">Không có giao dịch phù hợp.</td></tr>';
    }
    return transactions.map((transaction) => `
      <tr>
        <td>${escapeHtml(transaction.date)}</td>
        <td>${transaction.type === 'income' ? 'Thu nhập' : 'Chi phí'}</td>
        <td>${escapeHtml(transaction.description)}</td>
        <td>${formatCurrency(transaction.amount)}</td>
        <td><span class="badge ${transaction.type === 'income' ? 'badge-success' : 'badge-warning'}">${escapeHtml(transaction.status)}</span></td>
      </tr>
    `).join('');
  }

  function formatNumberInput(value) {
    const digits = String(value ?? '').replace(/\D/g, '');
    return digits ? Number(digits).toLocaleString('vi-VN') : '';
  }

  function parseNumberInput(value) {
    const digits = Number(String(value ?? '').replace(/\D/g, ''));
    return Number.isNaN(digits) ? 0 : digits;
  }

  function normalizeContractProducts(productsInfo) {
    const rawItems = String(productsInfo || '')
      .split(/\n|;/)
      .map((item) => item.trim())
      .filter(Boolean);

    if (rawItems.length > 0) {
      return rawItems.map((item, index) => ({
        id: index + 1,
        title: item
      }));
    }

    return [{ id: 1, title: 'Phụ lục hợp đồng' }];
  }

  function buildContractDocumentMarkup(contract, companyName) {
    const productRows = normalizeContractProducts(contract.productsInfo || contract.customization || '');
    const productTableRows = productRows.map((item, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${escapeHtml(item.title)}</td>
        <td>${escapeHtml(item.description || 'Thông tin sản phẩm / dịch vụ')}</td>
        <td>${escapeHtml(item.value || '')}</td>
      </tr>
    `).join('');

    return `
      <div class="contract-print-sheet">
        <div class="contract-print-header">
          <div>
            <h2>${escapeHtml(companyName)}</h2>
            <p>Mẫu hợp đồng dịch vụ / sản phẩm</p>
          </div>
          <div class="contract-print-meta">
            <p><strong>Số hợp đồng:</strong> ${escapeHtml(contract.id || '')}</p>
            <p><strong>Ngày ký:</strong> ${escapeHtml(contract.startDate || '')}</p>
          </div>
        </div>

        <h3>${escapeHtml(contract.title || 'Hợp đồng')}</h3>
        <div class="contract-print-grid">
          <div>
            <p><strong>Khách hàng:</strong> ${escapeHtml(contract.client || '')}</p>
            <p><strong>Giá trị:</strong> ${formatCurrency(contract.value || 0)}</p>
            <p><strong>Trạng thái:</strong> ${escapeHtml(contract.status || 'Pending')}</p>
          </div>
          <div>
            <p><strong>Tùy chỉnh / ghi chú:</strong></p>
            <p>${escapeHtml(contract.customization || 'Không có ghi chú')}</p>
          </div>
        </div>

        <div class="contract-print-table-wrap">
          <table class="contract-print-table">
            <thead>
              <tr>
                <th>STT</th>
                <th>Nội dung</th>
                <th>Mô tả</th>
                <th>Giá trị</th>
              </tr>
            </thead>
            <tbody>${productTableRows}</tbody>
          </table>
        </div>

        <div class="contract-print-footer">
          <p>Địa điểm: .............................................</p>
          <p>Ngày ..... tháng ..... năm .....</p>
          <div class="contract-print-signatures">
            <div>Đại diện bên A</div>
            <div>Đại diện bên B</div>
          </div>
        </div>
      </div>
    `;
  }

  function showContractPrintPreview(contract, companyName) {
    if (!contract) return;

    const existing = document.getElementById('contractPrintPreview');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'contractPrintPreview';
    overlay.className = 'contract-print-overlay';
    overlay.innerHTML = `
      <div class="contract-print-panel">
        <div class="contract-print-actions">
          <button type="button" class="btn-secondary" id="closeContractPrint">Đóng</button>
          <button type="button" class="btn-add" id="printContractNow">In bản hợp đồng</button>
        </div>
        ${buildContractDocumentMarkup(contract, companyName)}
      </div>
    `;

    document.body.appendChild(overlay);
    document.getElementById('closeContractPrint')?.addEventListener('click', () => overlay.remove());
    document.getElementById('printContractNow')?.addEventListener('click', () => window.print());
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) overlay.remove();
    });
  }

  function buildContractWordLines(contract, companyName) {
    const productLines = normalizeContractProducts(contract.productsInfo || contract.customization || '');
    return [
      `${companyName}`,
      `HỢP ĐỒNG: ${contract.title || 'Hợp đồng'}`,
      `Khách hàng: ${contract.client || ''}`,
      `Ngày ký: ${contract.startDate || ''}`,
      `Giá trị: ${formatCurrency(contract.value || 0)}`,
      `Trạng thái: ${contract.status || 'Pending'}`,
      `Tùy chỉnh: ${contract.customization || 'Không có ghi chú'}`,
      'Danh sách sản phẩm / dịch vụ:',
      ...productLines.map((item) => `- ${item.title}`)
    ];
  }

  function buildContractCsvRows(contract, companyName) {
    const productLines = normalizeContractProducts(contract.productsInfo || contract.customization || '');
    return [
      ['Công ty', companyName],
      ['Tên hợp đồng', contract.title || ''],
      ['Khách hàng', contract.client || ''],
      ['Ngày ký', contract.startDate || ''],
      ['Giá trị', formatCurrency(contract.value || 0)],
      ['Trạng thái', contract.status || 'Pending'],
      ['Tùy chỉnh', contract.customization || ''],
      ['Danh sách sản phẩm / dịch vụ', ''],
      ...productLines.map((item) => [item.id, item.title, ''])
    ];
  }

  function renderContracts() {
    renderLoading();
    Promise.all([mockApi.getContracts(), mockApi.getContractHistory(), mockApi.getSettings()]).then(([contracts, history, settings]) => {
      const companyName = settings.companyName || 'TinPhat ERP';
      const contractRows = contracts.map((contract) => [
        contract.title,
        contract.client,
        contract.startDate,
        formatCurrency(contract.value),
        contract.status
      ]);
      let selectedContractId = contracts[0]?.id || null;

      appRoot.innerHTML = `
        <div class="contract-container animate-in">
          <div class="page-toolbar" data-export-toolbar="true">
            <button type="button" class="btn-secondary" data-export="word">Xuất Word</button>
            <button type="button" class="btn-secondary" data-export="excel" title="Xuất Excel" aria-label="Xuất Excel">Xuất Excel</button>
            <button type="button" class="btn-add" data-export="print">In hợp đồng</button>
          </div>
          <div class="employee-header">
            <h2>Quản lý hợp đồng</h2>
          </div>
          <form id="contractForm" class="contract-form" data-editing-id="">
            <div class="contract-form-row">
              <div>
                <label for="contractTitle">Tên hợp đồng</label>
                <input id="contractTitle" type="text" placeholder="Nhập tên hợp đồng" required>
              </div>
              <div>
                <label for="contractClient">Khách hàng</label>
                <input id="contractClient" type="text" placeholder="Nhập tên khách hàng" required>
              </div>
            </div>
            <div class="contract-form-row">
              <div>
                <label for="contractValue">Giá trị</label>
                <input id="contractValue" type="text" inputmode="numeric" placeholder="Nhập giá trị" required>
              </div>
              <div>
                <label for="contractDate">Ngày ký</label>
                <input id="contractDate" type="date" value="${new Date().toISOString().slice(0, 10)}" required>
              </div>
              <div>
                <label for="contractStatus">Trạng thái</label>
                <select id="contractStatus">
                  <option value="Active">Đang hiệu lực</option>
                  <option value="Pending">Chờ xử lý</option>
                  <option value="Expired">Hết hạn</option>
                </select>
              </div>
            </div>
            <div>
              <label for="contractCustomization">Tùy chỉnh / ghi chú</label>
              <textarea id="contractCustomization" placeholder="Nhập ghi chú hoặc yêu cầu tùy chỉnh..."></textarea>
            </div>
            <div>
              <label for="contractProducts">Danh sách sản phẩm / dịch vụ</label>
              <textarea id="contractProducts" placeholder="Nhập từng sản phẩm hoặc dịch vụ trên một dòng..."></textarea>
            </div>
            <div class="contract-form-actions">
              <button id="contractSubmitBtn" type="submit" class="btn-add" style="max-width: 200px;">Lưu hợp đồng</button>
              <button id="cancelEditContractBtn" type="button" class="btn-secondary" style="max-width: 160px; display:none;">Hủy chỉnh sửa</button>
            </div>
          </form>
          <div class="contract-tabs">
            <div class="contract-tab active">Danh sách hợp đồng</div>
            <div class="contract-tab">Lịch sử hợp đồng</div>
          </div>
          <div id="contractListSection" class="contract-list">
            ${contracts.map((contract) => `
              <div class="contract-card">
                <h3>${escapeHtml(contract.title)}</h3>
                <p>Khách hàng: ${escapeHtml(contract.client)}</p>
                <p>Ngày ký: ${escapeHtml(contract.startDate)}</p>
                <p>Giá trị: ${formatCurrency(contract.value)}</p>
                <p>Tùy chỉnh: ${escapeHtml(contract.customization || '—')}</p>
                <span class="contract-status ${contract.status === 'Active' ? 'status-active' : contract.status === 'Pending' ? 'status-pending' : contract.status === 'Inactive' ? 'status-inactive' : 'status-expired'}">${escapeHtml(contract.status)}</span>
                <div class="contract-card-actions">
                  <button type="button" class="contract-action-btn" data-edit-contract="${contract.id}">Sửa</button>
                  <button type="button" class="contract-action-btn" data-preview-contract="${contract.id}">In bản hợp đồng</button>
                  <label class="contract-toggle">
                    <input type="checkbox" data-toggle-contract="${contract.id}" ${contract.status === 'Active' ? 'checked' : ''}>
                    <span>${contract.status === 'Active' ? 'Đang bật' : 'Đang tắt'}</span>
                  </label>
                </div>
              </div>
            `).join('')}
          </div>
          <div id="contractHistorySection" class="contract-history" style="display:none;">
            <h3>Lịch sử hợp đồng</h3>
            <table class="history-table">
              <thead>
                <tr><th>Ngày</th><th>Hành động</th><th>Chi tiết</th><th>Người thực hiện</th></tr>
              </thead>
              <tbody>
                ${history.map((item) => `
                  <tr>
                    <td>${escapeHtml(item.date)}</td>
                    <td>${escapeHtml(item.action)}</td>
                    <td>${escapeHtml(item.detail)}</td>
                    <td>${escapeHtml(item.actor)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      const getSelectedContract = () => contracts.find((item) => item.id === selectedContractId) || contracts[0] || null;

      bindExportActions({
        title: 'hop-dong',
        wordLines: buildContractWordLines(getSelectedContract(), companyName),
        csvHeaders: ['Thông tin', 'Giá trị'],
        csvRows: getSelectedContract() ? buildContractCsvRows(getSelectedContract(), companyName) : [],
        onPrint: () => {
          const contractToPrint = getSelectedContract();
          if (contractToPrint) {
            showContractPrintPreview(contractToPrint, companyName);
          }
        },
        onWord: () => {
          const contractToExport = getSelectedContract();
          if (!contractToExport) return;
          exportToWord(slugify(contractToExport.title || 'hop-dong'), buildContractWordLines(contractToExport, companyName));
        },
        onExcel: () => {
          const contractToExport = getSelectedContract();
          if (!contractToExport) return;
          exportToCsv(`${slugify(contractToExport.title || 'hop-dong')}`, ['Thông tin', 'Giá trị'], buildContractCsvRows(contractToExport, companyName));
        }
      });

      const contractForm = document.getElementById('contractForm');
      const submitBtn = document.getElementById('contractSubmitBtn');
      const cancelBtn = document.getElementById('cancelEditContractBtn');
      const titleInput = document.getElementById('contractTitle');
      const clientInput = document.getElementById('contractClient');
      const valueInput = document.getElementById('contractValue');
      const dateInput = document.getElementById('contractDate');
      const statusSelect = document.getElementById('contractStatus');
      const customizationInput = document.getElementById('contractCustomization');
      const productsInput = document.getElementById('contractProducts');

      const resetContractForm = () => {
        if (contractForm) {
          contractForm.reset();
          contractForm.dataset.editingId = '';
        }
        if (dateInput) dateInput.value = new Date().toISOString().slice(0, 10);
        if (statusSelect) statusSelect.value = 'Pending';
        if (valueInput) valueInput.value = '';
        if (customizationInput) customizationInput.value = '';
        if (productsInput) productsInput.value = '';
        if (submitBtn) submitBtn.textContent = 'Lưu hợp đồng';
        if (cancelBtn) cancelBtn.style.display = 'none';
      };

      if (valueInput) {
        valueInput.addEventListener('input', () => {
          const digits = valueInput.value.replace(/\D/g, '');
          valueInput.value = digits ? Number(digits).toLocaleString('vi-VN') : '';
        });
      }

      contractForm?.addEventListener('submit', (event) => {
        event.preventDefault();
        const title = titleInput?.value.trim() || '';
        const client = clientInput?.value.trim() || '';
        const value = parseNumberInput(valueInput?.value || '');
        const startDate = dateInput?.value || '';
        const status = statusSelect?.value || 'Pending';
        const customization = customizationInput?.value.trim() || '';
        const productsInfo = productsInput?.value.trim() || '';
        if (!title || !client || !value || !startDate) return;

        const editingId = Number(contractForm.dataset.editingId || 0);
        const payload = { title, client, startDate, value, status, customization, productsInfo };
        const request = editingId ? mockApi.updateContract(editingId, payload) : mockApi.addContract(payload);
        request.then(() => renderContracts());
      });

      cancelBtn?.addEventListener('click', resetContractForm);

      document.querySelectorAll('[data-edit-contract]').forEach((button) => {
        button.addEventListener('click', () => {
          const contractId = Number(button.getAttribute('data-edit-contract'));
          const contract = contracts.find((item) => item.id === contractId);
          if (!contract) return;
          if (titleInput) titleInput.value = contract.title || '';
          if (clientInput) clientInput.value = contract.client || '';
          if (valueInput) valueInput.value = formatNumberInput(contract.value || 0);
          if (dateInput) dateInput.value = contract.startDate || '';
          if (statusSelect) statusSelect.value = contract.status || 'Pending';
          if (customizationInput) customizationInput.value = contract.customization || '';
          if (productsInput) productsInput.value = contract.productsInfo || '';
          if (contractForm) contractForm.dataset.editingId = String(contract.id);
          if (submitBtn) submitBtn.textContent = 'Cập nhật hợp đồng';
          if (cancelBtn) cancelBtn.style.display = 'inline-flex';
          titleInput?.focus();
        });
      });

      document.querySelectorAll('[data-toggle-contract]').forEach((toggle) => {
        toggle.addEventListener('change', () => {
          const contractId = Number(toggle.getAttribute('data-toggle-contract'));
          const nextStatus = toggle.checked ? 'Active' : 'Pending';
          mockApi.toggleContractStatus(contractId, nextStatus).then(() => renderContracts());
        });
      });

      document.querySelectorAll('[data-preview-contract]').forEach((button) => {
        button.addEventListener('click', () => {
          const contractId = Number(button.getAttribute('data-preview-contract'));
          const contract = contracts.find((item) => item.id === contractId);
          if (contract) {
            selectedContractId = contract.id;
            showContractPrintPreview(contract, companyName);
          }
        });
      });

      const tabs = document.querySelectorAll('.contract-tab');
      const listSection = document.getElementById('contractListSection');
      const historySection = document.getElementById('contractHistorySection');
      tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => {
          tabs.forEach((item) => item.classList.remove('active'));
          tab.classList.add('active');
          if (index === 0) {
            listSection.style.display = 'grid';
            historySection.style.display = 'none';
          } else {
            listSection.style.display = 'none';
            historySection.style.display = 'block';
          }
        });
      });
    });
  }

  function renderReports() {
    renderLoading();
    mockApi.getReports().then((reports) => {
      const reportRows = reports.map((report) => [report.date, report.category, report.description, report.value]);

      appRoot.innerHTML = `
        <div class="report-container animate-in">
          <div class="page-toolbar" data-export-toolbar="true">
            <button type="button" class="btn-secondary" data-export="word">Xuất Word</button>
            <button type="button" class="btn-secondary" data-export="excel" title="Xuất Excel" aria-label="Xuất Excel">Xuất Excel</button>
            <button type="button" class="btn-add" data-export="print">In báo cáo</button>
          </div>
          <div class="report-header">
            <div>
              <h2>Báo cáo tổng hợp</h2>
              <p class="report-subtitle">Theo dõi các hoạt động chính của doanh nghiệp</p>
            </div>
            <button class="btn-add" style="height: fit-content;">Tạo báo cáo</button>
          </div>

          <div class="report-summary">
            <div class="report-card report-card-blue">
              <div class="report-card-label">Doanh thu</div>
              <div class="report-card-value">15.2M</div>
            </div>
            <div class="report-card report-card-green">
              <div class="report-card-label">Lợi nhuận</div>
              <div class="report-card-value">3.8M</div>
            </div>
            <div class="report-card report-card-purple">
              <div class="report-card-label">Nhân sự mới</div>
              <div class="report-card-value">+3</div>
            </div>
          </div>

          <div class="report-filters">
            <div class="filter-group">
              <label>Từ ngày</label>
              <input type="date" value="2026-07-01">
            </div>
            <div class="filter-group">
              <label>Đến ngày</label>
              <input type="date" value="2026-07-31">
            </div>
            <div class="filter-group">
              <label>Loại báo cáo</label>
              <select>
                <option>Tất cả</option>
                <option>Doanh thu</option>
                <option>Chi phí</option>
                <option>Nhân sự</option>
                <option>Sản phẩm</option>
              </select>
            </div>
          </div>

          <div class="report-table-wrap">
            <table class="report-table">
              <thead><tr><th>Ngày</th><th>Loại</th><th>Mô tả</th><th>Giá trị</th></tr></thead>
              <tbody>
                ${reports.map((report) => `
                  <tr>
                    <td>${escapeHtml(report.date)}</td>
                    <td><span class="report-badge">${escapeHtml(report.category)}</span></td>
                    <td>${escapeHtml(report.description)}</td>
                    <td><strong>${escapeHtml(report.value)}</strong></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      bindExportActions({
        title: 'bao-cao',
        wordLines: [
          'Báo cáo tổng hợp',
          '',
          'Ngày | Loại | Mô tả | Giá trị',
          ...reportRows.map((row) => row.join(' | '))
        ],
        csvHeaders: ['Ngày', 'Loại', 'Mô tả', 'Giá trị'],
        csvRows: reportRows
      });
    });
  }

  function renderSettings() {
    renderLoading();
    mockApi.getSettings().then((settings) => {
      appRoot.innerHTML = `
        <div class="employee-container animate-in">
          <h2>Cài đặt hệ thống</h2>
          <div style="margin-top:20px;">
            <h3>Tài khoản</h3>
            <form id="settingsForm" style="max-width: 500px;">
              <div class="form-group">
                <label>Tên công ty</label>
                <input type="text" id="companyName" value="${escapeHtml(settings.companyName)}">
              </div>
              <div class="form-group">
                <label>Địa chỉ</label>
                <input type="text" id="address" value="${escapeHtml(settings.address)}">
              </div>
              <div class="form-group">
                <label>Email admin</label>
                <input type="email" id="adminEmail" value="${escapeHtml(settings.adminEmail)}">
              </div>
              <button type="submit" class="btn-add">Lưu thay đổi</button>
            </form>
          </div>
        </div>
      `;

      document.getElementById('settingsForm')?.addEventListener('submit', (event) => {
        event.preventDefault();
        const payload = {
          companyName: document.getElementById('companyName').value,
          address: document.getElementById('address').value,
          adminEmail: document.getElementById('adminEmail').value
        };
        mockApi.saveSettings(payload).then(() => {
          alert('Đã lưu cài đặt');
        });
      });
    });
  }

  function renderWarehouse() {
    renderLoading();
    mockApi.getWarehouses().then((warehouses) => {
      appRoot.innerHTML = `
        <div class="warehouse-container animate-in">
          <h2>Quản lý kho hàng</h2>
          <div class="warehouse-grid">
            ${warehouses.map((warehouse) => `
              <div class="warehouse-card">
                <div class="warehouse-title">${escapeHtml(warehouse.name)}</div>
                <p>Địa chỉ: ${escapeHtml(warehouse.address)}</p>
                <div class="inventory-level">
                  <span>Dung tích:</span>
                  <div class="progress-bar"><div class="progress-fill" style="width: ${warehouse.capacity}%"></div></div>
                  <span>${warehouse.capacity}%</span>
                </div>
                <div class="mt-1"><span class="badge ${warehouse.status === 'Normal' ? 'badge-success' : 'badge-warning'}">${escapeHtml(warehouse.status)}</span></div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    });
  }

  function renderPage(page) {
    state.currentPage = page;
    setActiveMenu(page);
    if (page === 'dashboard') return renderDashboard();
    if (page === 'employee') return renderEmployees();
    if (page === 'product') return renderProducts();
    if (page === 'customer') return renderCustomers();
    if (page === 'finance') return renderFinance();
    if (page === 'transaction-history') return renderTransactionHistory();
    if (page === 'contract') return renderContracts();
    if (page === 'warehouse') return renderWarehouse();
    if (page === 'report') return renderReports();
    if (page === 'setting') return renderSettings();
    appRoot.innerHTML = '<div class="page-loading">Trang đang được phát triển.</div>';
  }

  function initNavigation() {
    document.querySelectorAll('.menu-link').forEach((link) => {
      link.addEventListener('click', (event) => {
        event.preventDefault();
        const page = link.getAttribute('data-page');
        history.pushState({}, '', `#${page}`);
        renderPage(page);
      });
    });

    window.addEventListener('hashchange', () => {
      const page = window.location.hash.replace('#', '') || 'dashboard';
      renderPage(page);
    });
  }

  function init() {
    initNavigation();
    const initialPage = window.location.hash.replace('#', '') || 'dashboard';
    renderPage(initialPage);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
