(function () {
  const STORAGE_KEY = 'tinphat_erp_state_v1';

  const defaultState = {
    employees: [
      { id: 1, name: 'Nguyễn Văn A', role: 'Giám đốc', phone: '0901234567', email: 'a@tinphat.com', status: 'Active' },
      { id: 2, name: 'Trần Thị B', role: 'Quản lý nhân sự', phone: '0912345678', email: 'b@tinphat.com', status: 'Active' },
      { id: 3, name: 'Lê Văn C', role: 'Kế toán', phone: '0987654321', email: 'c@tinphat.com', status: 'Pending' }
    ],
    products: [
      { id: 1, name: 'Laptop Pro', category: 'Thiết bị', price: 25000000, stock: 18, status: 'Available' },
      { id: 2, name: 'Máy in Laser', category: 'Văn phòng', price: 8500000, stock: 12, status: 'Available' },
      { id: 3, name: 'Bàn phím cơ', category: 'Phụ kiện', price: 1800000, stock: 35, status: 'Low' }
    ],
    customers: [
      { id: 1, company: 'Công ty ABC', contact: 'Trần Văn A', phone: '0912345678', address: '123 đường ABC, TP.HCM', status: 'Hoạt động' },
      { id: 2, company: 'Công ty XYZ', contact: 'Phạm Thị D', phone: '0978123456', address: '45 đường XYZ, Hà Nội', status: 'Mới' }
    ],
    contracts: [
      { id: 1, title: 'Hợp đồng triển khai ERP', client: 'Công ty ABC', startDate: '2024-01-10', value: 120000000, status: 'Active' },
      { id: 2, title: 'Hợp đồng bảo trì', client: 'Công ty XYZ', startDate: '2024-02-15', value: 45000000, status: 'Pending' }
    ],
    contractHistory: [
      { id: 1, contractId: 1, date: '2024-01-10', action: 'Tạo hợp đồng', detail: 'Hợp đồng triển khai ERP đã được tạo.', actor: 'Admin' },
      { id: 2, contractId: 2, date: '2024-02-15', action: 'Tạo hợp đồng', detail: 'Hợp đồng bảo trì đã được tạo.', actor: 'Admin' }
    ],
    warehouses: [
      { id: 1, name: 'Kho Hà Nội', address: 'Số 10, đường B', capacity: 78, status: 'Normal' },
      { id: 2, name: 'Kho TP.HCM', address: 'Số 22, đường C', capacity: 54, status: 'Warning' }
    ],
    transactions: [
      { id: 1, date: '2026-07-01', type: 'income', amount: 15000000, description: 'Thanh toán hợp đồng ABC', status: 'Hoàn tất' },
      { id: 2, date: '2026-07-02', type: 'expense', amount: 4200000, description: 'Chi phí vận hành', status: 'Hoàn tất' }
    ],
    reports: [
      { id: 1, date: '2026-07-05', category: 'Doanh thu', description: 'Báo cáo bán hàng tháng', value: '15.2M' },
      { id: 2, date: '2026-07-07', category: 'Nhân sự', description: 'Tăng trưởng nhân sự', value: '3 người' }
    ],
    settings: {
      companyName: 'TinPhat ERP',
      address: '123 Đường ABC, TP.HCM',
      adminEmail: 'admin@tinphat.com'
    }
  };

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) {
        return clone(defaultState);
      }
      const parsed = JSON.parse(saved);
      return {
        ...clone(defaultState),
        ...parsed,
        employees: parsed.employees || clone(defaultState.employees),
        products: parsed.products || clone(defaultState.products),
        customers: parsed.customers || clone(defaultState.customers),
        contracts: parsed.contracts || clone(defaultState.contracts),
        warehouses: parsed.warehouses || clone(defaultState.warehouses),
        transactions: parsed.transactions || clone(defaultState.transactions),
        reports: parsed.reports || clone(defaultState.reports),
        settings: { ...clone(defaultState.settings), ...(parsed.settings || {}) }
      };
    } catch (error) {
      console.warn('Unable to load mock state', error);
      return clone(defaultState);
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.warn('Unable to save mock state', error);
    }
  }

  const state = loadState();

  const mockApi = {
    delay(ms = 250) {
      return new Promise((resolve) => setTimeout(resolve, ms));
    },

    async login(credentials) {
      await this.delay(400);
      const users = {
        'admin@tinphat.com': '123456',
        'user@tinphat.com': '123456',
        'manager@tinphat.com': '123456'
      };
      const valid = users[credentials.username] === credentials.password;
      return {
        valid,
        role: valid ? 'admin' : 'guest',
        userName: credentials.username.split('@')[0]
      };
    },

    async getDashboardSummary() {
      await this.delay(200);
      const income = state.transactions.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amount, 0);
      const expense = state.transactions.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amount, 0);
      const profit = income - expense;
      return {
        employees: state.employees.length,
        products: state.products.length,
        customers: state.customers.length,
        revenue: income,
        expenses: expense,
        profit
      };
    },

    async getEmployees() {
      await this.delay(150);
      return clone(state.employees);
    },

    async addEmployee(payload) {
      await this.delay(200);
      const employee = { id: Date.now(), ...payload };
      state.employees.unshift(employee);
      saveState(state);
      return employee;
    },

    async updateEmployee(id, payload) {
      await this.delay(200);
      state.employees = state.employees.map((item) => (item.id === id ? { ...item, ...payload } : item));
      saveState(state);
      return true;
    },

    async deleteEmployee(id) {
      await this.delay(200);
      state.employees = state.employees.filter((item) => item.id !== id);
      saveState(state);
      return true;
    },

    async getProducts() {
      await this.delay(150);
      return clone(state.products);
    },

    async addProduct(payload) {
      await this.delay(200);
      const product = { id: Date.now(), ...payload };
      state.products.unshift(product);
      saveState(state);
      return product;
    },

    async updateProduct(id, payload) {
      await this.delay(200);
      state.products = state.products.map((item) => (item.id === id ? { ...item, ...payload } : item));
      saveState(state);
      return true;
    },

    async deleteProduct(id) {
      await this.delay(200);
      state.products = state.products.filter((item) => item.id !== id);
      saveState(state);
      return true;
    },

    async getCustomers() {
      await this.delay(150);
      return clone(state.customers);
    },

    async addCustomer(payload) {
      await this.delay(200);
      const customer = { id: Date.now(), ...payload };
      state.customers.unshift(customer);
      saveState(state);
      return customer;
    },

    async getContracts() {
      await this.delay(150);
      return clone(state.contracts);
    },

    async getContractHistory() {
      await this.delay(150);
      return clone(state.contractHistory);
    },

    async addContract(payload) {
      await this.delay(200);
      const contract = { id: Date.now(), ...payload, customization: payload.customization || '' };
      state.contracts.unshift(contract);
      state.contractHistory.unshift({
        id: Date.now() + 1,
        contractId: contract.id,
        date: payload.startDate,
        action: 'Tạo hợp đồng',
        detail: `${payload.title} cho ${payload.client} đã được tạo.`,
        actor: 'Admin'
      });
      saveState(state);
      return contract;
    },

    async updateContract(id, payload) {
      await this.delay(200);
      state.contracts = state.contracts.map((item) => (item.id === id ? { ...item, ...payload, customization: payload.customization || item.customization || '' } : item));
      state.contractHistory.unshift({
        id: Date.now() + 1,
        contractId: id,
        date: payload.startDate || new Date().toISOString().slice(0, 10),
        action: 'Chỉnh sửa hợp đồng',
        detail: `${payload.title || 'Hợp đồng'} đã được cập nhật.`,
        actor: 'Admin'
      });
      saveState(state);
      return true;
    },

    async toggleContractStatus(id, status) {
      await this.delay(200);
      state.contracts = state.contracts.map((item) => (item.id === id ? { ...item, status } : item));
      state.contractHistory.unshift({
        id: Date.now() + 1,
        contractId: id,
        date: new Date().toISOString().slice(0, 10),
        action: 'Đổi trạng thái',
        detail: `Trạng thái hợp đồng đã được ${status === 'Active' ? 'bật' : 'tắt'}.`,
        actor: 'Admin'
      });
      saveState(state);
      return true;
    },

    async getWarehouses() {
      await this.delay(150);
      return clone(state.warehouses);
    },

    async getFinanceSummary() {
      await this.delay(150);
      const income = state.transactions.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amount, 0);
      const expense = state.transactions.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amount, 0);
      const profit = income - expense;
      return {
        income,
        expense,
        profit,
        transactions: clone(state.transactions)
      };
    },

    async addTransaction(payload) {
      await this.delay(200);
      const transaction = { id: Date.now(), ...payload };
      state.transactions.unshift(transaction);
      saveState(state);
      return transaction;
    },

    async getReports() {
      await this.delay(150);
      return clone(state.reports);
    },

    async saveSettings(payload) {
      await this.delay(200);
      state.settings = { ...state.settings, ...payload };
      saveState(state);
      return state.settings;
    },

    async getSettings() {
      await this.delay(100);
      return clone(state.settings);
    }
  };

  window.mockApi = mockApi;
})();
