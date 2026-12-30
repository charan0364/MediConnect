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
    initFeedFilters(posts, main);
  } catch (error) {
    showRequestError(error);
  }
}

function initFeedFilters(posts, main) {
  const matches = {
    'all feed': () => true,
    cardiology: (post) => /cardio/i.test(`${post.specialty} ${post.content}`),
    research: (post) => /research/i.test(post.content),
  };
  document.querySelectorAll('button').forEach((button) => {
    const match = matches[button.textContent.trim().toLowerCase()];
    if (!match) return;
    button.addEventListener('click', () => {
      main.querySelectorAll('article[data-post-id]').forEach((card, index) => {
        card.hidden = !match(posts[index]);
      });
    });
  });
}

function smallButton(label, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'px-gutter-md py-gutter-sm rounded border border-light-outline-variant text-light-on-surface-variant';
  button.textContent = label;
  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      await onClick();
    } catch (error) {
      showRequestError(error);
    } finally {
      button.disabled = false;
    }
  });
  return button;
}

async function copyLink(url) {
  try {
    await navigator.clipboard.writeText(url);
    window.showToast?.('Link copied.', 'success');
  } catch (error) {
    window.prompt('Copy this link:', url);
  }
}

function createCommentSection(post, onCountChange) {
  const section = document.createElement('div');
  section.className = 'comment-section mt-gutter-md flex flex-col gap-gutter-sm';
  section.hidden = true;
  const list = document.createElement('div');
  const form = document.createElement('form');
  form.className = 'flex gap-gutter-sm';
  const input = document.createElement('input');
  input.className = 'flex-1 rounded border border-light-outline-variant';
  input.placeholder = 'Write a comment';
  input.maxLength = 2000;
  input.required = true;
  const send = document.createElement('button');
  send.type = 'submit';
  send.className = 'px-gutter-md rounded bg-light-primary-container text-light-on-primary-container';
  send.textContent = 'Send';
  form.append(input, send);

  const load = async () => {
    const comments = await window.MediConnectAPI.posts.getComments(post.id);
    const names = await Promise.all(comments.map((c) => window.MediConnectAPI.doctors.getById(c.authorId)));
    list.replaceChildren(...comments.map((comment, index) => {
      const row = document.createElement('div');
      row.className = 'flex justify-between items-center gap-gutter-sm py-1';
      const text = document.createElement('p');
      text.textContent = `${names[index].fullName}: ${comment.content}`;
      row.appendChild(text);
      if (comment.authorId === window.MediConnectAPI.getUserId()) {
        row.appendChild(smallButton('Remove', async () => {
          await window.MediConnectAPI.posts.removeComment(comment.id);
          onCountChange(-1);
          await load();
        }));
      }
      return row;
    }));
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const content = input.value.trim();
    if (!content) return;
    send.disabled = true;
    try {
      await window.MediConnectAPI.posts.addComment(post.id, content);
      input.value = '';
      onCountChange(1);
      await load();
    } catch (error) {
      showRequestError(error);
    } finally {
      send.disabled = false;
    }
  });
  section.append(list, form);
  return { section, load };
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

  let commentButton;
  const comments = createCommentSection(post, (change) => {
    post.commentCount += change;
    commentButton.textContent = `Comment (${post.commentCount})`;
  });
  commentButton = smallButton(`Comment (${post.commentCount})`, async () => {
    comments.section.hidden = !comments.section.hidden;
    if (!comments.section.hidden) await comments.load();
  });
  const profileUrl = new URL(`profile.html?id=${post.authorId}`, window.location.href).href;
  footer.append(commentButton, smallButton('Share', () => copyLink(profileUrl)));
  if (post.authorId === window.MediConnectAPI.getUserId()) {
    footer.appendChild(smallButton('Delete', async () => {
      if (!window.confirm('Delete this post?')) return;
      await window.MediConnectAPI.posts.remove(post.id);
      card.remove();
    }));
  }
  card.append(header, content, footer, comments.section);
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
        location: (locationSelect?.value || '').split(',')[0],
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
  // These buttons change the filters from code, so search again afterwards
  document.querySelectorAll('.quick-specialty-btn, #clear-filters-btn, #empty-clear-btn').forEach((button) => {
    button.addEventListener('click', scheduleSearch);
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
  connectButton.dataset.live = 'true';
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

// Remember each list the first time, so it can be refilled even when it is empty
const networkLists = {};
function networkList(panel, cardClass) {
  networkLists[panel] ||= document.querySelector(`#${panel} .${cardClass}`)?.parentElement;
  return networkLists[panel];
}

function fillList(list, cards, emptyText) {
  if (!list) return;
  if (cards.length) {
    list.replaceChildren(...cards);
    return;
  }
  const empty = document.createElement('p');
  empty.className = 'text-light-on-surface-variant';
  empty.textContent = emptyText;
  list.replaceChildren(empty);
}

async function initNetwork() {
  if (!requireLogin()) return;
  const { network, doctors } = window.MediConnectAPI;
  const myId = window.MediConnectAPI.getUserId();

  try {
    const [connections, invitations, sent, directory] = await Promise.all([
      network.getConnections(),
      network.getInvitations(),
      network.getSent(),
      doctors.search(),
    ]);
    const otherId = (c) => (c.requesterId === myId ? c.receiverId : c.requesterId);
    const withProfiles = (list) =>
      Promise.all(list.map(async (c) => [c, await doctors.getById(otherId(c))]));
    const [accepted, received, waiting] = await Promise.all(
      [connections, invitations, sent].map(withProfiles)
    );

    fillList(networkList('panel-all', 'connection-card'),
      accepted.map(([c, profile]) => createConnectionCard(profile, c, 'Remove Connection')),
      'You have no connections yet.');
    fillList(networkList('panel-received', 'received-card'),
      received.map(([c, profile]) => createInvitationCard(c, profile)),
      'No requests waiting for you.');
    fillList(networkList('panel-sent', 'sent-card'),
      waiting.map(([c, profile]) => createConnectionCard(profile, c, 'Cancel Request')),
      'You have no pending sent requests.');

    const taken = new Set([...connections, ...invitations, ...sent].map(otherId));
    const suggestions = directory.filter((d) => d.userId !== myId && !taken.has(d.userId));
    fillList(document.querySelector('#panel-suggestions > .grid'),
      suggestions.map(createDoctorCard), 'No new doctors to suggest.');

    setNetworkCount('badge-all', accepted.length);
    setNetworkCount('stat-total-connections', accepted.length);
    setNetworkCount('badge-received', received.length);
    setNetworkCount('received-summary-count', received.length);
    setNetworkCount('badge-sent', waiting.length);
    setNetworkCount('sent-summary-count', waiting.length);
    setNetworkCount('badge-suggestions', suggestions.length);
    setNetworkCount('stat-pending-requests', received.length + waiting.length);
    const header = document.getElementById('header-connections-count');
    if (header) header.textContent = `${accepted.length} total connections`;
    const detail = document.getElementById('stat-pending-detail');
    if (detail) detail.textContent = `${received.length} received · ${waiting.length} sent`;
  } catch (error) {
    showRequestError(error);
  }
}

function setNetworkCount(id, count) {
  const element = document.getElementById(id);
  if (element) element.textContent = String(count);
}

function createConnectionCard(profile, connection, actionLabel) {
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
  const actions = document.createElement('div');
  actions.className = 'flex items-center gap-gutter-md mt-gutter-md';
  const profileLink = document.createElement('a');
  profileLink.className = 'text-light-primary-container';
  profileLink.href = `profile.html?id=${encodeURIComponent(profile.userId)}`;
  profileLink.textContent = 'View Profile';
  actions.append(profileLink, smallButton(actionLabel, async () => {
    await window.MediConnectAPI.network.remove(connection.id);
    await initNetwork();
  }));
  card.append(name, details, actions);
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
      await initNetwork();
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
    const headline = article?.querySelector('p.text-light-primary-container');
    if (headline) {
      headline.textContent = [profile.specialty, profile.workplace].filter(Boolean).join(' · ');
    }
    // Find each line by its icon, so button labels are never overwritten
    const lines = { location_on: profile.location || 'Location not provided', work_history: profile.experience || 'Experience not provided' };
    article?.querySelectorAll('.material-symbols-outlined').forEach((icon) => {
      const value = lines[icon.textContent.trim()];
      if (value && icon.nextElementSibling) icon.nextElementSibling.textContent = value;
      if (icon.textContent.trim() === 'group') icon.parentElement.hidden = true;
    });
    const about = main?.querySelector('#about-heading + p');
    if (about) about.textContent = profile.education || 'No biography has been added yet.';

    const own = profile.userId === window.MediConnectAPI.getUserId();
    document.querySelectorAll('main button').forEach((button) => {
      const label = button.textContent;
      if (!own && label.includes('Edit Profile')) button.hidden = true;
      if (label.includes('Share Profile')) {
        const url = new URL(`profile.html?id=${profile.userId}`, window.location.href).href;
        button.addEventListener('click', () => copyLink(url));
      }
    });
  } catch (error) {
    showRequestError(error);
  }
}

function initCreatePost() {
  const editor = document.getElementById('post-editor');
  const publishButton = document.getElementById('publish-post-btn');
  if (!publishButton || !editor) return;

  document.querySelectorAll('.attachment-card, [data-preview-attach-id]').forEach((el) => el.remove());
  editor.maxLength = 3000;
  const draft = localStorage.getItem('postDraft');
  if (draft) {
    editor.value = draft;
    editor.dispatchEvent(new Event('input'));
  }
  document.getElementById('save-draft-btn')?.addEventListener('click', (event) => {
    event.stopImmediatePropagation();
    localStorage.setItem('postDraft', editor.value);
    window.showToast?.('Draft saved in this browser.', 'success');
  }, true);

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
      localStorage.removeItem('postDraft');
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
    ['full-name', 'city-location', 'current-hospital', 'bio-editor'].forEach((id) => { byId(id).value = ''; });
    if (profile.fullName) byId('full-name').value = profile.fullName;
    if (profile.specialty) selectSpecialty(byId('primary-specialty'), profile.specialty);
    if (profile.location) byId('city-location').value = profile.location;
    if (profile.workplace) byId('current-hospital').value = profile.workplace;
    if (profile.education) byId('bio-editor').value = profile.education;
    // Experience is stored as "8 years · headline"; split it back into the two boxes
    const [, years, headline] = (profile.experience || '').match(/^(?:(\d+) years(?: · )?)?(.*)$/s);
    byId('years-exp').value = years || '';
    byId('prof-headline').value = headline;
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

function selectSpecialty(select, specialty) {
  const wanted = specialty.toLowerCase();
  let option = [...select.options].find((o) => o.text.trim().toLowerCase() === wanted);
  if (!option) {
    option = new Option(specialty, specialty);
    select.add(option);
  }
  option.selected = true;
}
