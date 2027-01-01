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

/* The card beside the feed shows the logged-in doctor, not the sample one. */
async function initSideCard() {
  const progress = document.querySelector('[role="progressbar"]');
  const card = progress?.closest('article');
  if (!card) return;
  progress.parentElement.hidden = true; // sample "85% complete"
  card.querySelector('[title="Verified Physician"]')?.remove();
  const [specialty, workplace] = card.querySelectorAll('p');
  specialty.textContent = '';
  workplace.textContent = '';
  const cover = card.firstElementChild;
  const banner = (url) => {
    cover.style.background = `url("${url || window.MC_DEFAULT_BANNER}") center / cover`;
  };
  banner(null);

  const counts = [...document.querySelectorAll('nav[aria-label="Profile Shortcuts"] a span.tabular-nums')];
  counts.forEach((count) => { count.textContent = ''; });
  try {
    const me = await window.MediConnectAPI.doctors.getCurrentProfile();
    specialty.textContent = me.specialty;
    workplace.textContent = me.workplace || 'Add your workplace';
    banner(me.banner);
    const connections = await window.MediConnectAPI.network.getConnections();
    if (counts[0]) counts[0].textContent = String(connections.length);
  } catch (error) {
    showRequestError(error);
  }
}

async function initDashboard() {
  if (!requireLogin()) return;
  initSideCard();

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
      text.style.flex = '1';
      row.append(picture(names[index].photo, 28), text);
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

/*
 * Links inside a post are saved as plain text:
 *   @[Ben Das](doctor:12)          a colleague, opens their profile
 *   #[Apollo Hospitals](hospital)  a hospital, opens the doctors who work there
 *   https://...                    a website, opens in a new tab
 * Everything is built as text and link elements, never as HTML, so a post cannot inject code.
 */
const LINK_PATTERN = /@\[([^\]\n]+)\]\(doctor:(\d+)\)|#\[([^\]\n]+)\]\(hospital\)|\bhttps?:\/\/[^\s<>"]+/g;

function richText(text, newTab = false) {
  const result = document.createDocumentFragment();
  let end = 0;
  for (const match of text.matchAll(LINK_PATTERN)) {
    const [whole, doctorName, doctorId, hospital] = match;
    const link = document.createElement('a');
    link.className = 'post-link';
    link.style.cssText = 'color:#0b5cab;font-weight:600;text-decoration:underline';
    let used = whole.length;
    if (doctorId) {
      link.href = `profile.html?id=${doctorId}`;
      link.textContent = `@${doctorName}`;
    } else if (hospital) {
      link.href = `find-doctors.html?hospital=${encodeURIComponent(hospital)}`;
      link.textContent = hospital;
    } else {
      const url = whole.replace(/[.,;:!?)\]]+$/, ''); // punctuation after a link is not part of it
      used = url.length;
      link.href = url;
      link.textContent = url;
      newTab = true;
    }
    if (newTab) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    result.append(text.slice(end, match.index), link);
    end = match.index + used;
  }
  result.append(text.slice(end));
  return result;
}

/* "Mention colleague", "Tag hospital" and "Add website link" on the create post page. */
function initPostLinks(editor) {
  // The editor shows "@Ben Das"; this remembers which doctor or hospital each one means
  let mentions = [];
  try { mentions = JSON.parse(localStorage.getItem('postDraftLinks')) || []; } catch (e) { mentions = []; }
  const toContent = () => [...mentions]
    .sort((a, b) => b.shown.length - a.shown.length)
    .reduce((text, m) => text.split(m.shown).join(m.saved), editor.value.trim());
  const links = { toContent, saveDraft: () => localStorage.setItem('postDraftLinks', JSON.stringify(mentions)) };

  const linkButton = document.querySelector('.attach-trigger[data-attach-type="link"]');
  if (!linkButton) return links;
  const grid = linkButton.parentElement;

  const preview = document.getElementById('preview-body-text');
  const showPreview = () => {
    if (preview && editor.value.trim()) preview.replaceChildren(richText(toContent(), true));
  };
  editor.addEventListener('input', showPreview);

  const panel = document.createElement('div');
  panel.id = 'mc-link-panel';
  panel.hidden = true;
  panel.className = 'mt-gutter-md p-gutter-md rounded border border-light-outline-variant flex flex-col gap-gutter-sm';
  grid.insertAdjacentElement('afterend', panel);

  const insert = (shown, saved) => {
    if (saved) mentions = [...mentions.filter((m) => m.shown !== shown), { shown, saved }];
    const start = editor.selectionStart;
    const space = start && !/\s$/.test(editor.value.slice(0, start)) ? ' ' : '';
    const added = `${space}${shown} `;
    if (editor.value.length + added.length > 3000) {
      window.showToast?.('The post is full.', 'warning');
      return;
    }
    editor.setRangeText(added, start, editor.selectionEnd, 'end');
    editor.dispatchEvent(new Event('input'));
    panel.hidden = true;
    editor.focus();
  };

  const open = (placeholder) => {
    panel.hidden = false;
    const input = document.createElement('input');
    input.id = 'mc-link-input';
    input.className = 'rounded border border-light-outline-variant';
    input.placeholder = placeholder;
    input.maxLength = 300;
    const results = document.createElement('div');
    results.className = 'flex flex-wrap gap-gutter-sm';
    panel.replaceChildren(input, results, smallButton('Close', () => { panel.hidden = true; }));
    input.focus();
    return { input, results };
  };

  let doctorsCache;
  const allDoctors = () => (doctorsCache ||= window.MediConnectAPI.doctors.search());

  const mentionColleague = () => {
    const { input, results } = open('Type a colleague\'s name');
    let latest = 0;
    const show = async () => {
      const request = ++latest;
      try {
        const found = await window.MediConnectAPI.doctors.search({ name: input.value.trim() });
        if (request !== latest) return; // a newer search is on its way
        const others = found.filter((d) => d.userId !== window.MediConnectAPI.getUserId()).slice(0, 8);
        results.replaceChildren(...(others.length ? others.map((doctor) => {
          const name = doctor.fullName.replace(/[[\]]/g, '');
          return smallButton(`${name} · ${doctor.specialty}`,
            () => insert(`@${name}`, `@[${name}](doctor:${doctor.userId})`));
        }) : ['No doctor found.']));
      } catch (error) {
        showRequestError(error);
      }
    };
    input.addEventListener('input', show);
    show();
  };

  const tagHospital = async () => {
    const { input, results } = open('Type a hospital name');
    let known = [];
    const show = () => {
      const typed = input.value.replace(/[[\]]/g, '').trim();
      const names = known.filter((n) => n.toLowerCase().includes(typed.toLowerCase())).slice(0, 8);
      if (typed && !names.some((n) => n.toLowerCase() === typed.toLowerCase())) names.push(typed);
      results.replaceChildren(...names.map((name) =>
        smallButton(name, () => insert(`#${name}`, `#[${name}](hospital)`))));
    };
    input.addEventListener('input', show);
    try {
      const [me, doctors] = await Promise.all([window.MediConnectAPI.doctors.getCurrentProfile(), allDoctors()]);
      known = [...new Set([me, ...doctors].map((d) => (d.workplace || '').replace(/[[\]]/g, '').trim()).filter(Boolean))];
      show();
    } catch (error) {
      showRequestError(error);
    }
  };

  const addWebsite = () => {
    const { input, results } = open('Paste a link, for example https://example.org');
    const add = () => {
      let address = input.value.trim();
      if (!address) return;
      if (!/^https?:\/\//i.test(address)) address = `https://${address}`;
      if (/\s/.test(address) || !address.includes('.')) {
        window.showToast?.('That does not look like a web address.', 'warning');
        return;
      }
      insert(address.replace(/^https?/i, (s) => s.toLowerCase()));
    };
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') { event.preventDefault(); add(); }
    });
    results.replaceChildren(smallButton('Add link', add));
  };

  const addButton = (id, label, onClick) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.id = id;
    button.className = linkButton.className.replace('attach-trigger', '');
    button.textContent = label;
    button.addEventListener('click', onClick);
    grid.appendChild(button);
  };
  addButton('mc-mention-btn', '@ Mention colleague', mentionColleague);
  addButton('mc-hospital-btn', '# Tag hospital', tagHospital);

  const label = linkButton.querySelector('.font-label');
  if (label) label.textContent = 'Add website link';
  // Capture and stop, so the page's old sample-attachment code does not also run
  linkButton.addEventListener('click', (event) => {
    event.stopImmediatePropagation();
    addWebsite();
  }, true);
  return links;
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
  const heading = document.createElement('div');
  heading.append(author, detail);
  header.className = 'mb-gutter-md flex items-center gap-gutter-md';
  header.append(picture(post.authorPhoto, 44), heading);

  const content = document.createElement('p');
  content.className = 'font-body text-body-lg text-light-on-surface whitespace-pre-wrap mb-gutter-lg';
  content.appendChild(richText(post.content));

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
  card.append(header, content);
  if (post.imageKey) {
    const image = document.createElement('img');
    image.className = 'post-image w-full rounded-md mb-gutter-lg';
    image.style.cssText = 'max-height:420px;object-fit:contain';
    image.src = window.MC_fileUrl(post.imageKey);
    image.alt = 'Picture attached to this post';
    card.appendChild(image);
  }
  card.append(footer, comments.section);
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
  // Opened from a hospital link in a post
  const hospitalSelect = document.getElementById('filter-hospital');
  const hospital = params.get('hospital');
  if (hospital && hospitalSelect) {
    hospitalSelect.add(new Option(hospital, hospital, true, true));
  }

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

function picture(photo, size) {
  const image = document.createElement('img');
  image.src = photo || window.MC_DEFAULT_AVATAR;
  image.alt = '';
  image.style.cssText = `width:${size}px;height:${size}px;border-radius:50%;object-fit:cover;flex:none`;
  return image;
}

function avatar(doctor) {
  const image = picture(doctor.photo, 56);
  image.style.marginBottom = '8px';
  return image;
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
  details.append(avatar(doctor), name, specialty, workplace, location);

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
  card.append(avatar(profile), name, details, actions);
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
  summary.append(avatar(profile), name, details);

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

/* The page was designed with a sample doctor's details. Start everyone from an empty profile. */
function clearSampleProfile(main) {
  ['experience', 'education', 'skills', 'publications', 'activity'].forEach((name) => {
    const heading = main.querySelector(`#${name}-heading`);
    if (!heading) return;
    const empty = document.createElement('p');
    empty.id = `${name}-text`;
    empty.className = 'text-light-on-surface-variant mt-gutter-md';
    empty.textContent = 'Nothing added yet.';
    heading.closest('section').replaceChildren(heading, empty);
  });
  const progress = main.querySelector('[role="progressbar"]');
  if (progress) progress.parentElement.hidden = true;
  main.querySelector('h1')?.parentElement.querySelectorAll('.material-symbols-outlined').forEach((icon) => {
    if (icon.textContent.trim() === 'verified') icon.remove();
  });
  main.querySelectorAll('span, button, div').forEach((element) => {
    const text = element.textContent.trim().replace(/^check_circle\s*/, '');
    if (text === 'Open to Collaborations' || text === 'Verified Cardiologist') element.hidden = true;
  });
}

/* Opens the file chooser, uploads the picture and hands back its key. */
function picturePicker(id, options, onKey) {
  const picker = document.createElement('input');
  picker.type = 'file';
  picker.id = id;
  picker.accept = 'image/jpeg,image/png';
  picker.hidden = true;
  document.body.appendChild(picker);
  picker.addEventListener('change', async () => {
    const file = picker.files[0];
    picker.value = '';
    if (!file) return;
    try {
      await onKey(await window.MC_uploadImage(file, options));
    } catch (error) {
      showRequestError(error);
    }
  });
  return picker;
}

function bannerPicker(button, image) {
  const picker = picturePicker('mc-banner-picker', { square: false, max: 1600 }, async (key) => {
    const me = await window.MediConnectAPI.doctors.updateBanner(key);
    image.src = me.banner;
    window.showToast?.('Banner saved.', 'success');
  });
  // Capture and stop, so the page's old sample-picture code does not also run
  button.addEventListener('click', (event) => {
    event.stopImmediatePropagation();
    picker.click();
  }, true);
}

async function initProfile() {
  if (!requireLogin()) return;
  const page = document.querySelector('main');
  const cover = page?.querySelector('img[alt="Academic medical center atrium banner"]');
  const coverButton = page?.querySelector('button[aria-label="Edit cover banner"]');
  if (page) clearSampleProfile(page);
  if (cover) cover.src = window.MC_DEFAULT_BANNER;
  if (coverButton) coverButton.hidden = true;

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
    const picture = main?.querySelector('img[alt="Dr. Ananya Sharma"]');
    if (picture) {
      picture.src = profile.photo || window.MC_DEFAULT_AVATAR;
      picture.alt = profile.fullName;
    }
    const about = main?.querySelector('#about-heading + p');
    if (about) about.textContent = profile.education || 'No biography has been added yet.';

    const own = profile.userId === window.MediConnectAPI.getUserId();
    const experience = document.getElementById('experience-text');
    const work = [profile.workplace, profile.experience].filter(Boolean).join(' · ');
    if (experience && work) experience.textContent = work;
    const skills = document.getElementById('skills-text');
    if (skills) skills.textContent = profile.specialty;
    if (cover) {
      cover.src = profile.banner || window.MC_DEFAULT_BANNER;
      cover.alt = `${profile.fullName} banner`;
    }
    if (coverButton && own && cover) {
      coverButton.hidden = false;
      bannerPicker(coverButton, cover);
    }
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
  const postLinks = initPostLinks(editor);
  const draft = localStorage.getItem('postDraft');
  if (draft) {
    editor.value = draft;
    editor.dispatchEvent(new Event('input'));
  }
  document.getElementById('save-draft-btn')?.addEventListener('click', (event) => {
    event.stopImmediatePropagation();
    localStorage.setItem('postDraft', editor.value);
    postLinks.saveDraft();
    window.showToast?.('Draft saved in this browser.', 'success');
  }, true);

  const attach = initPictureAttachment();

  publishButton.addEventListener('click', async (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!requireLogin()) return;
    const content = postLinks.toContent();
    if (!content) {
      window.showToast?.('Write something before publishing.', 'warning');
      return;
    }

    publishButton.disabled = true;
    try {
      const imageKey = attach.file ? await window.MC_uploadImage(attach.file, { square: false, max: 1600 }) : null;
      await window.MediConnectAPI.posts.create({ content, imageKey });
      localStorage.removeItem('postDraft');
      localStorage.removeItem('postDraftLinks');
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

/* "Upload Image" on the create post page: choose, preview, remove. It uploads on Publish. */
function initPictureAttachment() {
  const chosen = { file: null };
  const button = document.querySelector('.attach-trigger[data-attach-type="image"]');
  const list = document.getElementById('attachment-preview-list');
  const preview = document.getElementById('preview-attachment-container');
  if (!button || !list) return chosen;

  const picker = document.createElement('input');
  picker.type = 'file';
  picker.id = 'mc-post-picker';
  picker.accept = 'image/jpeg,image/png';
  picker.hidden = true;
  document.body.appendChild(picker);

  const clear = () => {
    chosen.file = null;
    list.replaceChildren();
    preview?.replaceChildren();
  };
  picker.addEventListener('change', () => {
    const file = picker.files[0];
    picker.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      window.showToast?.('Choose a JPG or PNG picture.', 'warning');
      return;
    }
    clear();
    chosen.file = file;
    const url = URL.createObjectURL(file);
    const row = document.createElement('div');
    row.className = 'attachment-card flex items-center justify-between gap-gutter-md p-gutter-sm rounded border border-light-outline-variant/60';
    const name = document.createElement('span');
    name.textContent = file.name;
    row.append(name, smallButton('Remove', clear));
    list.appendChild(row);
    if (preview) {
      const image = document.createElement('img');
      image.src = url;
      image.alt = 'Picture to be posted';
      image.className = 'w-full h-56 object-cover rounded';
      preview.appendChild(image);
    }
  });
  button.addEventListener('click', (event) => {
    event.stopImmediatePropagation();
    picker.click();
  }, true);
  return chosen;
}

async function initEditProfile() {
  if (!requireLogin()) return;
  const byId = (id) => document.getElementById(id);
  const saveButton = byId('save-changes-btn');
  if (!saveButton) return;
  initPhotoButtons();
  const progress = document.querySelector('[role="progressbar"]');
  if (progress) progress.parentElement.hidden = true; // sample "85% complete"
  const cover = byId('cover-preview-img');
  const coverButton = byId('change-cover-btn');
  if (cover && coverButton) {
    cover.src = window.MC_DEFAULT_BANNER;
    bannerPicker(coverButton, cover);
    window.MediConnectAPI.doctors.getCurrentProfile()
      .then((me) => { if (me.banner) cover.src = me.banner; })
      .catch(showRequestError);
  }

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

function initPhotoButtons() {
  const image = document.getElementById('profile-photo-img');
  const initials = document.getElementById('profile-photo-initials');
  const upload = document.getElementById('upload-photo-btn');
  const remove = document.getElementById('remove-photo-btn');
  if (!image || !upload || !remove) return;

  const show = (photo) => {
    image.src = photo || window.MC_DEFAULT_AVATAR;
    image.hidden = false;
    if (initials) initials.hidden = true;
    const headerImage = document.querySelector('#profile-menu-btn img');
    if (headerImage) headerImage.src = image.src;
  };
  show(null);
  window.MediConnectAPI.doctors.getCurrentProfile().then((me) => show(me.photo)).catch(showRequestError);

  const save = async (key, message) => {
    const me = await window.MediConnectAPI.doctors.updatePhoto(key);
    show(me.photo);
    window.showToast?.(message, 'success');
  };
  const picker = picturePicker('mc-photo-picker', {}, (key) => save(key, 'Photo saved.'));

  // Capture and stop, so the page's old sample-photo code does not also run
  upload.addEventListener('click', (event) => {
    event.stopImmediatePropagation();
    picker.click();
  }, true);
  remove.addEventListener('click', (event) => {
    event.stopImmediatePropagation();
    save('', 'Photo removed.').catch(showRequestError);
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
