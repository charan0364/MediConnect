/**
 * MediConnect Navigation Wiring
 * Connects all 11 Stitch screens seamlessly without altering original markup.
 */

document.addEventListener('DOMContentLoaded', () => {
  // Wire navbar & sidebar links that have href="#" or empty href
  document.querySelectorAll('a').forEach((a) => {
    const href = a.getAttribute('href');
    if (href && href !== '#' && !href.startsWith('javascript:')) return;

    const text = a.textContent.replace(/\s+/g, ' ').trim().toLowerCase();

    if (text === 'mediconnect' || a.querySelector('.material-symbols-outlined')?.textContent.trim() === 'medical_services') {
      a.setAttribute('href', 'index.html');
    } else if (text === 'home' || text === 'feed' || text === 'dashboard') {
      a.setAttribute('href', 'index.html');
    } else if (text.includes('my network') || text === 'network') {
      a.setAttribute('href', 'network.html');
    } else if (text.includes('find doctors') || text === 'doctors' || text === 'directory') {
      a.setAttribute('href', 'find-doctors.html');
    } else if (text === 'messages' || text === 'messaging') {
      a.setAttribute('href', 'messages.html');
    } else if (text === 'notifications') {
      a.setAttribute('href', 'notifications.html');
    } else if (text === 'profile' || text === 'view profile' || text === 'my profile' || text.includes('dr. ananya sharma')) {
      a.setAttribute('href', 'profile.html');
    } else if (text.includes('edit profile')) {
      a.setAttribute('href', 'edit-profile.html');
    } else if (text.includes('create post') || text.includes('create a post') || text.includes('new post')) {
      a.setAttribute('href', 'create-post.html');
    } else if (text.includes('sign out') || text.includes('log out') || text.includes('logout')) {
      a.setAttribute('href', 'login.html');
      a.addEventListener('click', () => window.MediConnectAPI?.auth.logout());
    }
  });

  // Wire buttons that act as navigation triggers
  document.querySelectorAll('button').forEach((btn) => {
    // Ignore icon names such as "edit" when reading the button label
    const copy = btn.cloneNode(true);
    copy.querySelectorAll('.material-symbols-outlined').forEach((icon) => icon.remove());
    const text = copy.textContent.replace(/\s+/g, ' ').trim().toLowerCase();
    if (btn.id === 'composer-trigger' || text.startsWith('share an') || text === 'share research' || text.includes('start a post') || text === 'create post' || text === 'new post') {
      btn.addEventListener('click', () => {
        window.location.href = 'create-post.html';
      });
    } else if (text === 'edit profile') {
      btn.addEventListener('click', () => {
        window.location.href = 'edit-profile.html';
      });
    } else if (text === 'view full profile' || text === 'view profile') {
      btn.addEventListener('click', () => {
        window.location.href = 'profile.html';
      });
    } else if (text === 'back to feed' || text === 'back to dashboard') {
      btn.addEventListener('click', () => {
        window.location.href = 'index.html';
      });
    }
  });

  // Wire global search inputs in header
  document.querySelectorAll('header input[type="text"], header input[type="search"], nav input[type="text"], nav input[type="search"]').forEach((input) => {
    input.setAttribute('data-mc-global-search', 'true');
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const q = input.value.trim();
        if (q) {
          window.location.href = `find-doctors.html?q=${encodeURIComponent(q)}`;
        }
      }
    });
  });
});
