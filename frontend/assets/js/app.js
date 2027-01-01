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
    ['.attach-trigger:not([data-attach-type="image"]):not([data-attach-type="link"])', 'PDFs and publications are not available yet.'],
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

/* A Sign out button in the top bar, plus Edit Profile and Sign out in the profile menu. */
function initSignOut() {
  const signOut = () => {
    window.MediConnectAPI.auth.logout();
    window.location.href = 'login.html';
  };

  const profileButton = document.getElementById('profile-menu-btn');
  if (profileButton) {
    const button = document.createElement('button');
    button.id = 'mc-signout-btn';
    button.type = 'button';
    button.className = 'px-gutter-md py-1 rounded-full border border-light-outline-variant text-light-on-surface text-sm';
    button.textContent = 'Sign out';
    button.addEventListener('click', signOut);
    profileButton.parentElement.insertAdjacentElement('afterend', button);
  }

  const menu = document.getElementById('profile-dropdown');
  if (!menu) return;
  const item = (label, href) => {
    const link = document.createElement('a');
    link.href = href;
    link.className = 'flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm text-light-on-surface';
    link.textContent = label;
    menu.appendChild(link);
    return link;
  };
  item('Edit Profile', 'edit-profile.html');
  item('Sign out', 'login.html').addEventListener('click', () => window.MediConnectAPI.auth.logout());
}

/* Replaces the sample doctor's picture and name with the logged-in doctor's. */
async function showAccountName() {
  if (!window.MediConnectAPI?.getToken()) return;
  const page = window.location.pathname.split('/').pop().toLowerCase();
  const images = [...document.querySelectorAll('img[alt="Dr. Ananya Sharma"]')]
    // the big picture on the profile page may belong to another doctor
    .filter((img) => !(page === 'profile.html' && img.closest('main')));
  images.forEach((img) => { img.src = window.MC_DEFAULT_AVATAR; });

  try {
    const me = await window.MediConnectAPI.doctors.getCurrentProfile();
    images.forEach((img) => {
      img.src = me.photo || window.MC_DEFAULT_AVATAR;
      img.alt = me.fullName;
    });
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.parentElement.closest('script')) continue;
      // The sample doctor's job line in the menu and post composer (only the page's own markup has this attribute)
      if (node.nodeValue.trim() === 'Cardiologist · Apollo Hospitals' && node.parentElement.dataset.designTextToken
          && !(page === 'profile.html' && node.parentElement.closest('main'))) {
        node.nodeValue = [me.specialty, me.workplace].filter(Boolean).join(' · ');
        continue;
      }
      if (node.nodeValue.includes('Dr. Ananya')) {
        node.nodeValue = node.nodeValue.replace(/Dr\. Ananya( Sharma)?/g, () => me.fullName);
      }
    }
    if (!me.photo && page !== 'edit-profile.html') askForPhoto();
  } catch (error) {
    /* keep the default picture */
  }
}

function askForPhoto() {
  if (sessionStorage.getItem('photoPromptClosed')) return;
  const box = document.createElement('div');
  box.id = 'mc-photo-prompt';
  box.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:50;background:#fff;color:#111;border:1px solid #ccd5df;border-radius:8px;padding:12px 16px;box-shadow:0 4px 16px rgba(0,0,0,.15);display:flex;gap:12px;align-items:center';
  const text = document.createElement('span');
  text.textContent = 'Add a profile photo so doctors can recognise you.';
  const add = document.createElement('a');
  add.href = 'edit-profile.html';
  add.textContent = 'Add photo';
  add.style.cssText = 'font-weight:600;color:#0b5cab';
  const later = document.createElement('button');
  later.type = 'button';
  later.textContent = 'Not now';
  later.addEventListener('click', () => {
    sessionStorage.setItem('photoPromptClosed', 'yes');
    box.remove();
  });
  box.append(text, add, later);
  document.body.appendChild(box);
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
