/**
 * MediConnect Auth Pages Controller
 * Handles login.html, register.html, and forgot-password.html interactions.
 */

document.addEventListener('DOMContentLoaded', () => {
  const path = window.location.pathname.toLowerCase();

  // Wire up anchor links by text if they currently point to "#"
  document.querySelectorAll('a[href="#"]').forEach((link) => {
    const text = link.textContent.trim().toLowerCase();
    if (text.includes('forgot')) {
      link.setAttribute('href', 'forgot-password.html');
    } else if (text.includes('create') || text.includes('register') || text.includes('sign up')) {
      link.setAttribute('href', 'register.html');
    } else if (text.includes('sign in') || text.includes('log in') || text.includes('back to login')) {
      link.setAttribute('href', 'login.html');
    }
  });

  document.querySelector('a[href="#forgot-password"]')?.setAttribute('href', 'forgot-password.html');

  // Form submission handlers
  const form = document.querySelector('form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton) submitButton.disabled = true;

    try {
      if (path.endsWith('login.html')) {
        const email = form.elements.namedItem('email')?.value?.trim();
        const password = form.elements.namedItem('password')?.value;
        if (!email || !password) {
          window.showToast?.('Please enter your email and password.', 'warning');
          return;
        }
        await window.MediConnectAPI.auth.login({ email, password });
        window.showToast?.('Signed in successfully. Redirecting to dashboard...', 'success');
        setTimeout(() => {
          window.location.href = 'index.html';
        }, 600);
      } else if (path.endsWith('register.html')) {
        const fullName = form.elements.namedItem('fullName')?.value?.trim();
        const email = form.elements.namedItem('email')?.value?.trim();
        const password = form.elements.namedItem('password')?.value;
        const confirmPassword = form.elements.namedItem('confirmPassword')?.value;
        const specialtyList = form.elements.namedItem('specialty');
        const specialty = specialtyList?.value ? specialtyList.selectedOptions[0].textContent.trim() : '';

        if (password !== confirmPassword) {
          window.showToast?.('Passwords do not match.', 'warning');
          return;
        }
        await window.MediConnectAPI.auth.register({ email, password, fullName, specialty });
        const field = (name) => form.elements.namedItem(name)?.value?.trim() || '';
        const years = field('experienceYears');
        try {
          await window.MediConnectAPI.doctors.updateProfile({
            fullName, specialty,
            workplace: field('hospital'),
            location: field('location'),
            experience: years ? `${years} years` : '',
          });
        } catch (error) {
          window.showToast?.('Account created. Add the rest in Edit Profile.', 'warning');
        }
        const photoFile = form.elements.namedItem('profilePhoto')?.files?.[0];
        if (photoFile) {
          try {
            await window.MediConnectAPI.doctors.updatePhoto(await window.MC_uploadImage(photoFile));
          } catch (error) {
            window.showToast?.('Account created, but the photo was not saved. Add it in Edit Profile.', 'warning');
          }
        }
        window.showToast?.('Registration complete. Redirecting to dashboard...', 'success');
        setTimeout(() => {
          window.location.href = 'index.html';
        }, 700);
      } else if (path.endsWith('forgot-password.html')) {
        window.showToast?.('Password recovery is not available on the backend yet.', 'warning');
      }
    } catch (error) {
      window.showToast?.(error.message || 'The request could not be completed.', 'error');
    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });
});
