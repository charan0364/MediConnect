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
  initSignOut();
  initUnavailableButtons();
  showAccountName();
});

/* Buttons for features the backend does not have yet say so, instead of doing nothing or faking it. */
function initUnavailableButtons() {
  const page = window.location.pathname.split('/').pop().toLowerCase();
  const rules = [
    ['.attach-trigger', 'File uploads are not available yet.'],
    ['#change-cover-btn, #upload-photo-btn, #remove-photo-btn, button[aria-label="Edit cover banner"]', 'Photo uploads are not available yet.'],
    ['.connect-btn:not([data-live])', 'This is a sample doctor. Use Find Doctors to connect with real ones.'],
    ['a[href^="#"]:not([href="#"])', 'This feature is not available yet.'],
  ];
  if (page === 'login.html') rules.push(['button[data-component-variant="secondary"]', 'Google sign-in is not available yet.']);
  if (page === 'forgot-password.html') rules.push(['form button[type="submit"], #resend-otp-btn', 'Password recovery is not available yet.']);
  if (page === 'messages.html') rules.push(['main button, form button', 'Messaging is not available yet. This page shows sample data.']);
  if (page === 'notifications.html') rules.push(['#mark-all-read-btn, main button:not([data-filter])', 'Notifications are not available yet. This page shows sample data.']);

  document.addEventListener('click', (event) => {
    const rule = rules.find(([selector]) => event.target.closest(selector));
    if (!rule) return;
    event.preventDefault();
    event.stopPropagation();
    window.showToast(rule[1], 'warning');
  }, true);
}

function initSignOut() {
  const menu = document.getElementById('profile-dropdown');
  if (!menu) return;
  const link = document.createElement('a');
  link.href = 'login.html';
  link.className = 'flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm text-light-on-surface';
  link.textContent = 'Sign out';
  link.addEventListener('click', () => window.MediConnectAPI.auth.logout());
  menu.appendChild(link);
}

async function showAccountName() {
  const label = document.querySelector('#profile-menu-btn span:not(.material-symbols-outlined)');
  if (!label || !window.MediConnectAPI?.getToken()) return;
  try {
    const me = await window.MediConnectAPI.doctors.getCurrentProfile();
    label.textContent = me.fullName;
  } catch (error) {
    /* keep the default label */
  }
}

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
