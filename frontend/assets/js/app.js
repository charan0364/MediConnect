/**
 * MediConnect Shared UI & Navigation Controller
 * ---------------------------------------------
 * Handles shared navbar interactions, dropdowns, mobile menu,
 * active link highlighting, and toast notifications across all pages.
 */

document.addEventListener('DOMContentLoaded', () => {
  initToastContainer();
  initProfileDropdowns();
  initMobileMenus();
  initGlobalSearch();
});

function initToastContainer() {
  if (document.getElementById('mc-toast-container')) return;
  const container = document.createElement('div');
  container.id = 'mc-toast-container';
  container.className =
    'fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none';
  document.body.appendChild(container);
}

window.showToast = function showToast(message, type = 'info') {
  const container = document.getElementById('mc-toast-container');
  if (!container) return;

  const colors = {
    info: 'bg-navy-brand text-white border-navy-brand',
    success: 'bg-teal-accent text-white border-teal-accent',
    warning: 'bg-warning text-white border-warning',
    error: 'bg-light-error text-white border-light-error',
  };

  const toast = document.createElement('div');
  toast.className = `pointer-events-auto px-4 py-3 rounded-lg shadow-lg border text-sm font-medium flex items-center gap-2 transition-all duration-300 translate-y-2 opacity-0 ${
    colors[type] || colors.info
  }`;
  toast.textContent = message;
  container.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.remove('translate-y-2', 'opacity-0');
  });

  setTimeout(() => {
    toast.classList.add('translate-y-2', 'opacity-0');
    setTimeout(() => toast.remove(), 300);
  }, 3200);
};

function initProfileDropdowns() {
  document.querySelectorAll('[data-dropdown-toggle]').forEach((btn) => {
    const targetId = btn.getAttribute('data-dropdown-toggle');
    const menu = document.getElementById(targetId);
    if (!menu) return;

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isHidden = menu.classList.contains('hidden');
      document.querySelectorAll('[data-dropdown-menu]').forEach((m) => {
        m.classList.add('hidden');
      });
      if (isHidden) menu.classList.remove('hidden');
    });
  });

  document.addEventListener('click', () => {
    document.querySelectorAll('[data-dropdown-menu]').forEach((m) => {
      m.classList.add('hidden');
    });
  });
}

function initMobileMenus() {
  const toggleBtn = document.getElementById('mc-mobile-menu-btn');
  const mobileMenu = document.getElementById('mc-mobile-menu');
  if (!toggleBtn || !mobileMenu) return;

  toggleBtn.addEventListener('click', () => {
    mobileMenu.classList.toggle('hidden');
  });
}

function initGlobalSearch() {
  document.querySelectorAll('input[data-mc-global-search]').forEach((input) => {
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const q = input.value.trim();
        if (q) {
          window.location.href = `find-doctors.html?q=${encodeURIComponent(q)}`;
        }
      }
    });
  });
}
