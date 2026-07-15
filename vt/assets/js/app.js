// TinPhat ERP - Compatibility layer
(function () {
  document.addEventListener('DOMContentLoaded', () => {
    const userNameEl = document.getElementById('userName');
    if (userNameEl) {
      const username = sessionStorage.getItem('username');
      if (username) {
        userNameEl.textContent = username.split('@')[0];
      }
    }
  });
})();
