/**
 * MediConnect interactions backed by the Spring Boot API.
 */

document.addEventListener('DOMContentLoaded', () => {
  const page = window.location.pathname.split('/').pop().toLowerCase() || 'index.html';

  if (page === 'index.html' || page === '') initDashboard();
  if (page === 'find-doctors.html') initFindDoctors();
  if (page === 'network.html') initNetwork();
  if (page === 'profile.html') initProfile();
  if (page === 'create-post.html') initCreatePost();
  if (page === 'edit-profile.html') initEditProfile();
});

function showRequestError(error) {
  window.showToast?.(error.message || 'The request could not be completed.', 'error');
}

function requireLogin() {
  if (window.MediConnectAPI?.getToken()) return true;
  window.showToast?.('Please sign in to use this feature.', 'warning');
  return false;
}

async function initDashboard() {
  if (!requireLogin()) return;

  try {
    const posts = await window.MediConnectAPI.posts.getFeed();
    const main = document.querySelector('main');
    if (!main) return;

    main.querySelectorAll('article').forEach((article) => article.remove());
    if (!posts.length) {
      const emptyState = document.createElement('p');
      emptyState.className = 'text-light-on-surface-variant';
      emptyState.textContent = 'No posts yet. Start a discussion with your medical network.';
      main.appendChild(emptyState);
      return;
    }

    posts.forEach((post) => main.appendChild(createPostCard(post)));
  } catch (error) {
    showRequestError(error);
  }
}

function createPostCard(post) {
  const card = document.createElement('article');
  card.className =
    'bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-md p-gutter-lg sm:p-gutter-xl shadow-sm';
  card.dataset.postId = post.id;

  const header = document.createElement('header');
  header.className = 'mb-gutter-md';
  const author = document.createElement('h2');
  author.className = 'font-headline text-title-lg text-light-on-surface';
  author.textContent = post.authorName;
  const detail = document.createElement('p');
  detail.className = 'font-body text-body-sm text-light-on-surface-variant';
  detail.textContent = post.specialty || '';
  header.append(author, detail);

  const content = document.createElement('p');
  content.className = 'font-body text-body-lg text-light-on-surface whitespace-pre-wrap mb-gutter-lg';
  content.textContent = post.content;

  const footer = document.createElement('footer');
  footer.className = 'pt-gutter-md border-t border-light-outline-variant/40 flex items-center gap-gutter-sm';
  const likeButton = document.createElement('button');
  likeButton.type = 'button';
  likeButton.className = 'inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-surface-container-low/60 text-light-on-surface-variant';
  const likeLabel = document.createElement('span');
  likeLabel.textContent = post.myLikes > 0 ? 'Unlike' : 'Like';
  const likeCount = document.createElement('span');
  likeCount.textContent = `${post.likeCount} likes`;
  likeButton.append(likeLabel, likeCount);

  likeButton.addEventListener('click', async () => {
    const wasLiked = post.myLikes > 0;
    likeButton.disabled = true;
    try {
      await window.MediConnectAPI.posts.setLiked(post.id, !wasLiked);
      post.myLikes = wasLiked ? 0 : 1;
      post.likeCount += wasLiked ? -1 : 1;
      likeLabel.textContent = wasLiked ? 'Like' : 'Unlike';
      likeCount.textContent = `${post.likeCount} likes`;
    } catch (error) {
      showRequestError(error);
    } finally {
      likeButton.disabled = false;
    }
  });

  footer.appendChild(likeButton);
  card.append(header, content, footer);
  return card;
}

function initFindDoctors() {
  const nameInput = document.getElementById('filter-name');
  const specialtySelect = document.getElementById('filter-specialty');
  const locationSelect = document.getElementById('filter-location');
  const grid = document.getElementById('doctor-results-grid');
  if (!grid) return;

  const params = new URLSearchParams(window.location.search);
  if (nameInput && params.has('q')) nameInput.value = params.get('q');

  let searchTimer;
  const search = async () => {
    if (!requireLogin()) return;
    try {
      const doctors = await window.MediConnectAPI.doctors.search({
        name: nameInput?.value.trim() || '',
        specialty: specialtySelect?.value || '',
        location: locationSelect?.value || '',
      });
      window.mcSetDoctorResults?.(doctors.map(createDoctorCard));
    } catch (error) {
      showRequestError(error);
    }
  };
  const scheduleSearch = () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(search, 250);
  };

  [nameInput, specialtySelect, locationSelect].forEach((control) => {
    control?.addEventListener('input', scheduleSearch);
    control?.addEventListener('change', scheduleSearch);
  });
  search();
}

function createDoctorCard(doctor) {
  const card = document.createElement('article');
  card.className =
    'doctor-card h-full flex flex-col justify-between bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-md p-gutter-lg shadow-sm';
  const experience = Number.parseInt(doctor.experience, 10) || 0;
  card.dataset.name = doctor.fullName || '';
  card.dataset.specialty = doctor.specialty || '';
  card.dataset.hospital = doctor.workplace || '';
  card.dataset.location = doctor.location || '';
  card.dataset.experience = String(experience);
  card.dataset.verified = 'false';
  card.dataset.relevance = '0';
  card.dataset.newest = '0';

  const details = document.createElement('div');
  const name = document.createElement('h2');
  name.className = 'font-title text-title-lg text-light-on-surface';
  name.textContent = doctor.fullName;
  const specialty = document.createElement('p');
  specialty.className = 'text-light-secondary mt-1';
  specialty.textContent = doctor.specialty;
  const workplace = document.createElement('p');
  workplace.className = 'text-light-on-surface-variant mt-gutter-md';
  workplace.textContent = doctor.workplace || 'Workplace not provided';
  const location = document.createElement('p');
  location.className = 'text-light-on-surface-variant';
  location.textContent = doctor.location || 'Location not provided';
  details.append(name, specialty, workplace, location);

  const actions = document.createElement('footer');
  actions.className = 'pt-gutter-md mt-gutter-md border-t border-light-outline-variant/40 flex gap-gutter-sm';
  const profileLink = document.createElement('a');
  profileLink.href = `profile.html?id=${encodeURIComponent(doctor.userId)}`;
  profileLink.className = 'flex-1 text-center text-light-primary-container';
  profileLink.textContent = 'View Profile';
  const connectButton = document.createElement('button');
  connectButton.type = 'button';
  connectButton.className = 'connect-btn flex-1 text-light-primary-container';
  connectButton.textContent = 'Connect';
  connectButton.addEventListener('click', async () => {
    if (!requireLogin()) return;
    connectButton.disabled = true;
    try {
      await window.MediConnectAPI.network.sendRequest(doctor.userId);
      connectButton.textContent = 'Pending';
      window.showToast?.('Connection request sent.', 'success');
    } catch (error) {
      connectButton.disabled = false;
      showRequestError(error);
    }
  });
  actions.append(profileLink, connectButton);
  card.append(details, actions);
  return card;
}

async function initNetwork() {
  if (!requireLogin()) return;

  try {
    const [connections, invitations, me, doctors] = await Promise.all([
      window.MediConnectAPI.network.getConnections(),
      window.MediConnectAPI.network.getInvitations(),
      window.MediConnectAPI.doctors.getCurrentProfile(),
      window.MediConnectAPI.doctors.search(),
    ]);
    const connectedIds = new Set(
      connections.flatMap((connection) => [connection.requesterId, connection.receiverId])
    );
    const pendingIds = new Set(
      invitations.flatMap((invitation) => [invitation.requesterId, invitation.receiverId])
    );
    const suggestions = doctors.filter(
      (doctor) =>
        doctor.userId !== me.userId &&
        !connectedIds.has(doctor.userId) &&
        !pendingIds.has(doctor.userId)
    );
    const connectionIds = connections.map((connection) =>
      connection.requesterId === me.userId ? connection.receiverId : connection.requesterId
    );
    const connectionProfiles = await Promise.all(
      connectionIds.map((id) => window.MediConnectAPI.doctors.getById(id))
    );
    const invitationProfiles = await Promise.all(
      invitations.map((invitation) => window.MediConnectAPI.doctors.getById(invitation.requesterId))
    );

    const connectionCards = document.querySelectorAll('#panel-all .connection-card');
    const connectionList = connectionCards[0]?.parentElement;
    if (connectionList) {
      connectionList.replaceChildren(...connectionProfiles.map(createConnectionCard));
      setNetworkCount('badge-all', connectionProfiles.length);
      setNetworkCount('stat-total-connections', connectionProfiles.length);
      const headerCount = document.getElementById('header-connections-count');
      if (headerCount) headerCount.textContent = `${connectionProfiles.length} total connections`;
    }

    const invitationCards = document.querySelectorAll('#panel-received .received-card');
    const invitationList = invitationCards[0]?.parentElement;
    if (invitationList) {
      invitationList.replaceChildren(
        ...invitations.map((invitation, index) =>
          createInvitationCard(invitation, invitationProfiles[index])
        )
      );
      setNetworkCount('badge-received', invitations.length);
      setNetworkCount('received-summary-count', invitations.length);
      setNetworkCount('stat-pending-requests', invitations.length);
      const detail = document.getElementById('stat-pending-detail');
      if (detail) detail.textContent = `${invitations.length} received`;
    }

    const sentCards = document.querySelectorAll('#panel-sent .sent-card');
    const sentList = sentCards[0]?.parentElement;
    if (sentList) {
      const unavailable = document.createElement('p');
      unavailable.className = 'text-light-on-surface-variant';
      unavailable.textContent = 'Sent request history is not available from the backend yet.';
      sentList.replaceChildren(unavailable);
      setNetworkCount('badge-sent', 0);
      setNetworkCount('sent-summary-count', 0);
    }

    const suggestionList = document.querySelector('#panel-suggestions > .grid');
    if (suggestionList) {
      suggestionList.replaceChildren(...suggestions.map(createDoctorCard));
      setNetworkCount('badge-suggestions', suggestions.length);
      const description = document.querySelector('#panel-suggestions > div > p');
      if (description) {
        description.textContent = 'Doctors available in the directory who are not already connected to you.';
      }
    }
  } catch (error) {
    showRequestError(error);
  }
}

function setNetworkCount(id, count) {
  const element = document.getElementById(id);
  if (element) element.textContent = String(count);
}

function createConnectionCard(profile) {
  const card = document.createElement('article');
  card.className =
    'connection-card bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-md p-gutter-lg shadow-sm';
  const name = document.createElement('h2');
  name.className = 'font-title text-title-lg text-light-on-surface';
  name.textContent = profile.fullName;
  const details = document.createElement('p');
  details.className = 'text-light-on-surface-variant mt-1';
  details.textContent = [profile.specialty, profile.workplace, profile.location]
    .filter(Boolean)
    .join(' · ');
  const profileLink = document.createElement('a');
  profileLink.className = 'inline-block mt-gutter-md text-light-primary-container';
  profileLink.href = `profile.html?id=${encodeURIComponent(profile.userId)}`;
  profileLink.textContent = 'View Profile';
  card.append(name, details, profileLink);
  return card;
}

function createInvitationCard(invitation, profile) {
  const card = document.createElement('article');
  card.className =
    'received-card bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-md p-gutter-lg shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-lg';
  const summary = document.createElement('div');
  const name = document.createElement('h2');
  name.className = 'font-title text-title-lg text-light-on-surface';
  name.textContent = profile.fullName;
  const details = document.createElement('p');
  details.className = 'text-light-on-surface-variant';
  details.textContent = [profile.specialty, profile.workplace, profile.location]
    .filter(Boolean)
    .join(' · ');
  summary.append(name, details);

  const actions = document.createElement('div');
  actions.className = 'flex items-center gap-gutter-sm';
  const reject = document.createElement('button');
  reject.type = 'button';
  reject.className = 'decline-btn px-gutter-md py-gutter-sm rounded-full border border-light-outline-variant';
  reject.textContent = 'Decline';
  const accept = document.createElement('button');
  accept.type = 'button';
  accept.className = 'accept-btn px-gutter-md py-gutter-sm rounded bg-light-primary-container text-light-on-primary-container';
  accept.textContent = 'Accept';

  const respond = async (answer) => {
    accept.disabled = true;
    reject.disabled = true;
    try {
      if (answer) {
        await window.MediConnectAPI.network.acceptRequest(invitation.id);
      } else {
        await window.MediConnectAPI.network.rejectRequest(invitation.id);
      }
      card.remove();
      const remaining = document.querySelectorAll('#panel-received .received-card').length;
      setNetworkCount('badge-received', remaining);
      setNetworkCount('received-summary-count', remaining);
      setNetworkCount('stat-pending-requests', remaining);
      const detail = document.getElementById('stat-pending-detail');
      if (detail) detail.textContent = `${remaining} received`;
      if (answer) {
        const connectionList = document.querySelector('#panel-all .connection-card')?.parentElement;
        if (connectionList) connectionList.appendChild(createConnectionCard(profile));
        const total = document.querySelectorAll('#panel-all .connection-card').length;
        setNetworkCount('badge-all', total);
        setNetworkCount('stat-total-connections', total);
        const header = document.getElementById('header-connections-count');
        if (header) header.textContent = `${total} total connections`;
      }
      window.showToast?.(answer ? 'Connection accepted.' : 'Request declined.', 'success');
    } catch (error) {
      accept.disabled = false;
      reject.disabled = false;
      showRequestError(error);
    }
  };
  accept.addEventListener('click', () => respond(true));
  reject.addEventListener('click', () => respond(false));
  actions.append(reject, accept);
  card.append(summary, actions);
  return card;
}

async function initProfile() {
  if (!requireLogin()) return;

  const id = new URLSearchParams(window.location.search).get('id');
  try {
    const profile = id
      ? await window.MediConnectAPI.doctors.getById(id)
      : await window.MediConnectAPI.doctors.getCurrentProfile();
    const main = document.querySelector('main');
    const name = main?.querySelector('h1');
    if (name) name.textContent = profile.fullName;
    const article = main?.querySelector('article');
    const headline = article?.querySelector('.text-light-primary-container');
    if (headline) {
      headline.textContent = [profile.specialty, profile.workplace].filter(Boolean).join(' · ');
    }
    const locationText = article?.querySelector('.material-symbols-outlined + span');
    if (locationText) locationText.textContent = profile.location || 'Location not provided';
    const about = main?.querySelector('#about-heading + p');
    if (about) about.textContent = profile.education || 'No biography has been added yet.';
  } catch (error) {
    showRequestError(error);
  }
}

function initCreatePost() {
  const editor = document.getElementById('post-editor');
  const publishButton = document.getElementById('publish-post-btn');
  if (!publishButton || !editor) return;

  publishButton.addEventListener('click', async (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!requireLogin()) return;
    const content = editor.value.trim();
    if (!content) {
      window.showToast?.('Write something before publishing.', 'warning');
      return;
    }

    publishButton.disabled = true;
    try {
      await window.MediConnectAPI.posts.create({ content });
      window.showToast?.('Post published to your medical network.', 'success');
      window.location.href = 'index.html';
    } catch (error) {
      showRequestError(error);
    } finally {
      publishButton.disabled = false;
    }
  }, true);

  document.querySelectorAll('button').forEach((button) => {
    if (button.textContent.trim().toLowerCase() === 'cancel') {
      button.addEventListener('click', () => {
        window.location.href = 'index.html';
      });
    }
  });
}

async function initEditProfile() {
  if (!requireLogin()) return;
  const byId = (id) => document.getElementById(id);
  const saveButton = byId('save-changes-btn');
  if (!saveButton) return;

  try {
    const profile = await window.MediConnectAPI.doctors.getCurrentProfile();
    if (profile.fullName) byId('full-name').value = profile.fullName;
    if (profile.specialty) byId('primary-specialty').value = profile.specialty;
    if (profile.location) byId('city-location').value = profile.location;
    if (profile.workplace) byId('current-hospital').value = profile.workplace;
    if (profile.education) byId('bio-editor').value = profile.education;
    if (profile.experience) byId('prof-headline').value = profile.experience;
  } catch (error) {
    showRequestError(error);
    return;
  }

  saveButton.addEventListener('click', async (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    const payload = {
      fullName: byId('full-name').value.trim(),
      specialty: byId('primary-specialty').value.trim(),
      location: byId('city-location').value.trim(),
      workplace: byId('current-hospital').value.trim(),
      education: byId('bio-editor').value.trim(),
      experience: [
        byId('years-exp').value.trim() ? `${byId('years-exp').value.trim()} years` : '',
        byId('prof-headline').value.trim(),
      ].filter(Boolean).join(' · '),
    };
    if (!payload.fullName || !payload.specialty) {
      window.showToast?.('Name and specialty are required.', 'warning');
      return;
    }

    saveButton.disabled = true;
    try {
      await window.MediConnectAPI.doctors.updateProfile(payload);
      window.showToast?.('Profile updated successfully.', 'success');
      window.location.href = 'profile.html';
    } catch (error) {
      showRequestError(error);
    } finally {
      saveButton.disabled = false;
    }
  }, true);
}
