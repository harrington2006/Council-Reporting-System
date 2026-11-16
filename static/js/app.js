'use strict';

/*
 * CIVICLENS front-end demonstration
 * - Plain JavaScript; no front-end framework or build step is required.
 * - Browser localStorage is used so demo reports survive a page refresh.
 * - Replace the storage helpers with API calls when the Flask/database backend is ready.
 */

const STORAGE_KEY = 'civiclens_demo_v1';
const appRoot = document.getElementById('app');
const accountArea = document.getElementById('account-area');
const toastRegion = document.getElementById('toast-region');

const ROLE_LABELS = {
  resident: 'Resident',
  moderator: 'Moderator',
  council_officer: 'Council officer',
  administrator: 'Administrator'
};

const STATUS_LABELS = {
  reported: 'Reported',
  under_review: 'Under review',
  planned: 'Planned',
  in_progress: 'In progress',
  resolved: 'Resolved',
  closed: 'Closed'
};

const CATEGORY_LABELS = {
  roads: 'Roads & pavements',
  lighting: 'Street lighting',
  cleanliness: 'Cleanliness',
  safety: 'Road & pedestrian safety',
  parks: 'Parks & green spaces',
  other: 'Other'
};

const CATEGORY_ICONS = {
  roads: '↗', lighting: '☼', cleanliness: '✳', safety: '!', parks: '♧', other: '•'
};

function daysAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
}

function createSeedData() {
  const now = new Date().toISOString();
  return {
    currentUser: null,
    issues: [
      {
        id: 'CL-1004', title: 'Large pothole near the High Street junction', category: 'roads',
        location: 'High Street, Colchester', description: 'There is a deep pothole close to the junction. Cyclists have to move into the road to avoid it, which may be dangerous.',
        desiredOutcome: 'Please inspect the road and arrange a repair.', status: 'under_review', createdAt: daysAgo(5),
        createdBy: 'A. Resident', photoDataUrl: '', photoName: '', voterIds: ['seed-1', 'seed-2', 'seed-3', 'seed-4'],
        discussion: [
          { id: 'd-1', type: 'evidence', author: 'M. Taylor', role: 'resident', text: 'I saw a cyclist swerve around this pothole yesterday morning.', createdAt: daysAgo(3) },
          { id: 'd-2', type: 'question', author: 'S. Patel', role: 'resident', text: 'Does anyone know whether this has already been reported to the council?', createdAt: daysAgo(2) }
        ],
        timeline: [
          { title: 'Issue reported', detail: 'A resident submitted this local issue.', createdAt: daysAgo(5), actor: 'A. Resident' },
          { title: 'Under review', detail: 'The report is being checked by a moderator.', createdAt: daysAgo(4), actor: 'CIVICLENS team' }
        ],
        possibleDuplicates: [], decisions: [], appeals: [], response: null, duplicateOf: null
      },
      {
        id: 'CL-1003', title: 'Streetlight not working on St John’s Road', category: 'lighting',
        location: 'St John’s Road, Colchester', description: 'The streetlight outside the pedestrian entrance has not worked for several evenings. The pavement is very dark.',
        desiredOutcome: 'Please check the lamp and repair it if needed.', status: 'planned', createdAt: daysAgo(8),
        createdBy: 'J. Morgan', photoDataUrl: '', photoName: '', voterIds: ['seed-3', 'seed-4'],
        discussion: [
          { id: 'd-3', type: 'proposal', author: 'L. Green', role: 'resident', text: 'Could the lighting team inspect this together with the lamp on the next road?', createdAt: daysAgo(6) }
        ],
        timeline: [
          { title: 'Issue reported', detail: 'A resident submitted this local issue.', createdAt: daysAgo(8), actor: 'J. Morgan' },
          { title: 'Planned', detail: 'The council has added an inspection to its work plan.', createdAt: daysAgo(2), actor: 'Council team' }
        ],
        possibleDuplicates: [], decisions: [], appeals: [],
        response: { organisation: 'Local Highways and Lighting Team', message: 'The lamp has been added to the next inspection list.', nextAction: 'Inspect the lamp and confirm whether a repair is required.', updatedAt: daysAgo(2) }, duplicateOf: null
      },
      {
        id: 'CL-1002', title: 'Litter building up beside Castle Park entrance', category: 'cleanliness',
        location: 'Castle Park entrance, Colchester', description: 'Litter is collecting beside the main entrance, especially around the benches and bins.',
        desiredOutcome: 'Please arrange a clean-up and consider checking the bins more often.', status: 'in_progress', createdAt: daysAgo(12),
        createdBy: 'R. Evans', photoDataUrl: '', photoName: '', voterIds: ['seed-2', 'seed-4', 'seed-5'],
        discussion: [
          { id: 'd-4', type: 'concern', author: 'N. Brown', role: 'resident', text: 'The bin is often full by Sunday afternoon.', createdAt: daysAgo(9) }
        ],
        timeline: [
          { title: 'Issue reported', detail: 'A resident submitted this local issue.', createdAt: daysAgo(12), actor: 'R. Evans' },
          { title: 'Work started', detail: 'A clean-up request has been sent to the responsible team.', createdAt: daysAgo(4), actor: 'Council team' }
        ],
        possibleDuplicates: [], decisions: [], appeals: [],
        response: { organisation: 'Colchester Environmental Services', message: 'This location has been added to the cleaning schedule.', nextAction: 'Review the bin collection frequency.', updatedAt: daysAgo(4) }, duplicateOf: null
      },
      {
        id: 'CL-1001', title: 'Pedestrian crossing needs clearer road markings', category: 'safety',
        location: 'Near the school crossing, Lexden Road, Colchester', description: 'The crossing markings are faded and drivers may not see where pedestrians are expected to cross.',
        desiredOutcome: 'Please inspect the crossing and repaint the road markings.', status: 'reported', createdAt: daysAgo(1),
        createdBy: 'C. Wilson', photoDataUrl: '', photoName: '', voterIds: ['seed-1'],
        discussion: [],
        timeline: [{ title: 'Issue reported', detail: 'A resident submitted this local issue.', createdAt: daysAgo(1), actor: 'C. Wilson' }],
        possibleDuplicates: [], decisions: [], appeals: [], response: null, duplicateOf: null
      }
    ]
  };
}

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return createSeedData();
    const parsed = JSON.parse(saved);
    if (!parsed || !Array.isArray(parsed.issues)) return createSeedData();
    parsed.issues.forEach(normaliseIssue);
    return { currentUser: parsed.currentUser || null, issues: parsed.issues };
  } catch (error) {
    console.warn('Could not read CIVICLENS demo data. Starting with sample data.', error);
    return createSeedData();
  }
}

function normaliseIssue(issue) {
  issue.voterIds = Array.isArray(issue.voterIds) ? issue.voterIds : [];
  issue.discussion = Array.isArray(issue.discussion) ? issue.discussion : [];
  issue.timeline = Array.isArray(issue.timeline) ? issue.timeline : [];
  issue.possibleDuplicates = Array.isArray(issue.possibleDuplicates) ? issue.possibleDuplicates : [];
  issue.decisions = Array.isArray(issue.decisions) ? issue.decisions : [];
  issue.appeals = Array.isArray(issue.appeals) ? issue.appeals : [];
}

let data = loadData();
let currentView = 'dashboard';
let selectedIssueId = null;
let issueFilters = { query: '', category: 'all', status: 'all' };
let mobileNavOpen = false;

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    showToast('Your browser storage is full. Try using a smaller photo.', true);
    console.error(error);
  }
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function getCurrentUser() { return data.currentUser; }
function getIssue(id) { return data.issues.find(issue => issue.id === id); }
function currentUserId() { return getCurrentUser()?.id || ''; }
function userHasRole(...roles) { return roles.includes(getCurrentUser()?.role); }
function canModerate() { return userHasRole('moderator', 'administrator'); }
function canRespondAsCouncil() { return userHasRole('council_officer', 'administrator'); }
function canManageStatus() { return userHasRole('council_officer', 'administrator'); }
function unresolvedIssues() { return data.issues.filter(issue => !['resolved', 'closed'].includes(issue.status)); }

function statusTag(status) {
  const colour = ({ reported: 'tag-blue', under_review: 'tag-amber', planned: 'tag-teal', in_progress: 'tag-blue', resolved: 'tag-green', closed: 'tag' })[status] || 'tag';
  return `<span class="tag ${colour}">${escapeHtml(STATUS_LABELS[status] || status)}</span>`;
}

function categoryTag(category) {
  return `<span class="tag"><span class="category-dot">${escapeHtml(CATEGORY_LABELS[category] || 'Other')}</span></span>`;
}

function showToast(message, isError = false) {
  const toast = document.createElement('div');
  toast.className = `toast${isError ? ' error' : ''}`;
  toast.textContent = message;
  toastRegion.appendChild(toast);
  window.setTimeout(() => toast.remove(), 3200);
}

function setView(view) {
  currentView = view;
  mobileNavOpen = false;
  document.getElementById('mobile-nav').hidden = true;
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderAccount() {
  const user = getCurrentUser();
  if (!user) {
    accountArea.innerHTML = `
      <button class="button button-secondary button-small" type="button" data-nav="login">Sign in</button>
      <button class="button button-primary button-small" type="button" data-nav="signup">Create account</button>`;
    return;
  }
  accountArea.innerHTML = `
    <div class="account-name"><strong>${escapeHtml(user.name)}</strong>${escapeHtml(ROLE_LABELS[user.role])}</div>
    <select class="role-select" aria-label="Demo role switcher" data-role-switch>
      ${Object.entries(ROLE_LABELS).map(([value, label]) => `<option value="${value}" ${user.role === value ? 'selected' : ''}>Demo: ${escapeHtml(label)}</option>`).join('')}
    </select>
    <button class="button button-secondary button-small" type="button" data-action="logout">Sign out</button>`;
}

function render() {
  renderAccount();
  document.querySelectorAll('[data-nav]').forEach(button => {
    button.classList.toggle('active', button.dataset.nav === currentView || (currentView === 'issue' && button.dataset.nav === 'issues'));
  });
  const views = {
    dashboard: renderDashboard,
    issues: renderIssues,
    report: renderReport,
    proposal: renderProposal,
    login: renderLogin,
    signup: renderSignup,
    issue: renderIssueDetail
  };
  appRoot.innerHTML = (views[currentView] || renderDashboard)();
  appRoot.focus({ preventScroll: true });
}

function renderIssueCard(issue) {
  const voteCount = issue.voterIds.length;
  const voted = currentUserId() && issue.voterIds.includes(currentUserId());
  const canVote = userHasRole('resident');
  return `
    <article class="issue-card">
      <div>
        <div class="issue-meta"><span>${escapeHtml(issue.id)}</span>${categoryTag(issue.category)}${statusTag(issue.status)}</div>
        <h3><button type="button" data-action="open-issue" data-id="${escapeHtml(issue.id)}">${escapeHtml(issue.title)}</button></h3>
        <div class="issue-meta"><span>⌖ ${escapeHtml(issue.location)}</span><span>Reported ${formatDate(issue.createdAt)}</span></div>
        <p class="issue-description">${escapeHtml(issue.description.slice(0, 170))}${issue.description.length > 170 ? '…' : ''}</p>
      </div>
      <div class="issue-aside">
        <div class="vote-count">${voteCount}<small>PRIORITY VOTES</small></div>
        <button class="button ${voted ? 'button-teal' : 'button-secondary'} button-small" type="button" data-action="vote" data-id="${escapeHtml(issue.id)}" ${!canVote ? 'disabled title="Resident account required"' : ''}>${voted ? 'Voted ✓' : '↑ Support'}</button>
      </div>
    </article>`;
}

function renderDashboard() {
  const unresolved = unresolvedIssues();
  const resolvedCount = data.issues.filter(issue => ['resolved', 'closed'].includes(issue.status)).length;
  const respondedIssues = data.issues.filter(issue => issue.response?.updatedAt);
  const averageResponseDays = respondedIssues.length
    ? (respondedIssues.reduce((sum, issue) => sum + (new Date(issue.response.updatedAt) - new Date(issue.createdAt)) / 86400000, 0) / respondedIssues.length).toFixed(1)
    : '—';
  const recent = [...data.issues].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 3);
  const categories = Object.keys(CATEGORY_LABELS).map(key => ({ key, count: data.issues.filter(issue => issue.category === key).length })).filter(item => item.count > 0).sort((a, b) => b.count - a.count);
  const maxCategory = Math.max(1, ...categories.map(item => item.count));
  return `
    <section class="hero">
      <div>
        <div class="eyebrow">A clearer way to improve our neighbourhood</div>
        <h1>Local issues deserve <span style="color:#9fe0d4">visible action.</span></h1>
        <p class="lead">Report problems, share evidence, discuss solutions and follow every issue from the first report to the final response.</p>
        <div class="hero-actions">
          <button class="button button-primary" type="button" data-nav="report">＋ Report a local issue</button>
          <button class="button button-secondary" type="button" data-nav="issues">Explore community reports</button>
        </div>
      </div>
      <div class="hero-visual" aria-hidden="true">
        <div class="map-card">
          <div class="map-art"><div class="map-road"></div><div class="map-pin"><span>!</span></div></div>
          <div class="map-caption"><div><strong>Community issue map</strong><small>Reports from local residents</small></div><span class="mini-status">● LIVE DEMO</span></div>
        </div>
      </div>
    </section>

    <section class="stats-grid" aria-label="Community statistics">
      <div class="stat-card"><div class="stat-label">Total reports</div><div class="stat-value">${data.issues.length}</div><div class="stat-note">All recorded community issues</div></div>
      <div class="stat-card"><div class="stat-label">Unresolved issues</div><div class="stat-value">${unresolved.length}</div><div class="stat-note">Still need an action or response</div></div>
      <div class="stat-card"><div class="stat-label">Resolved / closed</div><div class="stat-value">${resolvedCount}</div><div class="stat-note">Issues marked as completed</div></div>
      <div class="stat-card"><div class="stat-label">Average response time</div><div class="stat-value">${averageResponseDays}${averageResponseDays === '—' ? '' : '<span style="font-size:14px"> days</span>'}</div><div class="stat-note">Based on reports with an official response</div></div>
    </section>

    <section class="section content-grid">
      <div>
        <div class="section-heading"><div><div class="eyebrow">Community activity</div><h2>Recent local issues</h2><p>Follow reports and see what is happening next.</p></div><button class="text-button" type="button" data-nav="issues">View all issues →</button></div>
        <div class="issue-list">${recent.map(renderIssueCard).join('')}</div>
      </div>
      <aside>
        <div class="panel">
          <div class="panel-heading"><div><h3>Start here</h3><p>Choose what you would like to do.</p></div></div>
          <div class="quick-links">
            <button class="quick-link" type="button" data-nav="issues"><span><strong>Search existing issues</strong><small>Check before making a new report</small></span><span class="quick-icon">⌕</span></button>
            <button class="quick-link" type="button" data-nav="report"><span><strong>Report a problem</strong><small>Add a location, photo and desired outcome</small></span><span class="quick-icon">＋</span></button>
            <button class="quick-link" type="button" data-action="scroll-rules"><span><strong>Read community rules</strong><small>Understand discussion and moderation</small></span><span class="quick-icon">✓</span></button>
          </div>
        </div>
        <div class="panel" id="community-rules">
          <div class="panel-heading"><div><h3>How CIVICLENS works</h3><p>People stay in control of decisions.</p></div></div>
          <ul class="rule-list">
            <li><span class="rule-check">✓</span><span>Search for an existing issue before reporting a new one.</span></li>
            <li><span class="rule-check">✓</span><span>Use respectful, evidence-based discussion.</span></li>
            <li><span class="rule-check">✓</span><span>Moderation decisions include reasons and can be appealed.</span></li>
            <li><span class="rule-check">✓</span><span>AI suggestions, if added, never publish or decide automatically.</span></li>
          </ul>
        </div>
      </aside>
    </section>

    <section class="section panel">
      <div class="section-heading"><div><div class="eyebrow">Local picture</div><h2>What residents are reporting</h2><p>Issue themes based on the reports currently in this demo.</p></div></div>
      <div class="dashboard-bars">${categories.length ? categories.map(item => `<div class="bar-row"><span>${escapeHtml(CATEGORY_LABELS[item.key])}</span><div class="bar-track"><div class="bar-fill" style="width:${Math.round(item.count / maxCategory * 100)}%"></div></div><strong>${item.count}</strong></div>`).join('') : '<p class="small muted">No reports yet.</p>'}</div>
    </section>`;
}

function filterIssues() {
  const query = issueFilters.query.trim().toLowerCase();
  return data.issues.filter(issue => {
    const matchesQuery = !query || [issue.title, issue.description, issue.location, issue.id].join(' ').toLowerCase().includes(query);
    const matchesCategory = issueFilters.category === 'all' || issue.category === issueFilters.category;
    const matchesStatus = issueFilters.status === 'all' || issue.status === issueFilters.status;
    return matchesQuery && matchesCategory && matchesStatus;
  }).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function renderIssues() {
  const filtered = filterIssues();
  return `
    <div class="page-head"><div><div class="eyebrow">Community reports</div><h1>Explore local issues</h1><p>Search and filter existing reports before creating a new one.</p></div><button class="button button-primary" type="button" data-nav="report">＋ Report an issue</button></div>
    <form class="filter-bar" id="search-form">
      <div class="field"><label for="issue-search">Search by keyword or location</label><input id="issue-search" name="query" type="search" placeholder="e.g. pothole, Castle Park…" value="${escapeHtml(issueFilters.query)}"></div>
      <div class="field"><label for="category-filter">Category</label><select id="category-filter" name="category"><option value="all">All categories</option>${Object.entries(CATEGORY_LABELS).map(([key, label]) => `<option value="${key}" ${issueFilters.category === key ? 'selected' : ''}>${escapeHtml(label)}</option>`).join('')}</select></div>
      <div class="field"><label for="status-filter">Status</label><select id="status-filter" name="status"><option value="all">All statuses</option>${Object.entries(STATUS_LABELS).map(([key, label]) => `<option value="${key}" ${issueFilters.status === key ? 'selected' : ''}>${escapeHtml(label)}</option>`).join('')}</select></div>
      <button class="button button-primary" type="submit">Search reports</button>
    </form>
    <div class="section-heading"><div><h2>${filtered.length} ${filtered.length === 1 ? 'issue' : 'issues'} found</h2><p>Open a report to read its discussion, decisions and status timeline.</p></div><button class="text-button" type="button" data-action="clear-filters">Clear filters</button></div>
    <div class="issue-list">${filtered.length ? filtered.map(renderIssueCard).join('') : `<div class="empty-state"><strong>No matching issues found</strong><p>Try another keyword or change the filters.</p><button class="button button-secondary button-small" type="button" data-action="clear-filters">Clear search</button></div>`}</div>`;
}

function findSimilarIssues(title, description, location) {
  const inputWords = `${title} ${description} ${location}`.toLowerCase().match(/[a-z0-9']{3,}/g) || [];
  const uniqueInput = [...new Set(inputWords)];
  return data.issues.map(issue => {
    const words = new Set(`${issue.title} ${issue.description} ${issue.location}`.toLowerCase().match(/[a-z0-9']{3,}/g) || []);
    const shared = uniqueInput.filter(word => words.has(word));
    const score = uniqueInput.length ? shared.length / uniqueInput.length : 0;
    return { issue, score, shared };
  }).filter(item => item.score >= 0.16).sort((a, b) => b.score - a.score).slice(0, 3);
}

function renderReport() {
  const user = getCurrentUser();
  return `
    <div class="page-head"><div><div class="eyebrow">Help improve your area</div><h1>Report a local issue</h1><p>Give enough detail so the community and responsible organisation can understand the problem.</p></div></div>
    <div class="info-banner"><span>⌕</span><div><strong>First, check whether someone has reported it already.</strong>Use <button class="text-button" type="button" data-nav="issues">Explore existing issues</button> or run the similar-report check below. Possible duplicates are only linked after a person confirms them.</div></div>
    ${!user ? `<div class="info-banner warning-banner"><span>🔒</span><div><strong>Sign in to submit a report.</strong>Your draft form is available, but you need a demo account to save it. <button class="text-button" type="button" data-nav="login">Sign in here</button>.</div></div>` : ''}
    <form class="form-card" id="report-form">
      <div class="form-section-title"><h3>Issue details</h3><p>Fields marked * are required.</p></div>
      <div class="form-grid">
        <div class="field field-full"><label for="report-title">Short title *</label><input id="report-title" name="title" required maxlength="100" placeholder="e.g. Pothole outside the library"></div>
        <div class="field"><label for="report-category">Category *</label><select id="report-category" name="category" required>${Object.entries(CATEGORY_LABELS).map(([key, label]) => `<option value="${key}">${escapeHtml(label)}</option>`).join('')}</select></div>
        <div class="field"><label for="report-location">Map location / address *</label><input id="report-location" name="location" required maxlength="160" placeholder="Street, landmark or postcode"><span class="field-help">Enter a recognisable location. A map-search link will be provided on the issue page.</span></div>
        <div class="field field-full"><label for="report-description">What is the problem? *</label><textarea id="report-description" name="description" required maxlength="1500" placeholder="Explain what happened, where it happens and who may be affected."></textarea></div>
        <div class="field field-full"><label for="report-photo">Photograph (optional)</label><input id="report-photo" name="photo" type="file" accept="image/png,image/jpeg,image/webp"><span class="field-help">For this browser demo, use an image smaller than 1 MB. Do not upload faces, number plates or other personal information.</span><div id="photo-preview" class="small muted"></div></div>
        <div class="field field-full"><label for="report-outcome">What outcome would you like? *</label><textarea id="report-outcome" name="desiredOutcome" required maxlength="700" placeholder="For example: inspect the area and repair the damaged pavement."></textarea></div>
      </div>
      <div class="form-actions"><button class="button button-secondary" type="button" data-action="check-duplicates">⌕ Check for similar reports</button><span class="small muted">This is a basic text-similarity suggestion, not an automatic decision.</span></div>
      <div id="duplicate-results" class="duplicate-results" aria-live="polite"></div>
      <div class="form-actions"><button class="button button-primary" type="submit" ${!user ? 'disabled' : ''}>Submit report</button><button class="button button-secondary" type="button" data-nav="issues">Cancel</button></div>
    </form>`;
}

function renderProposal() {
  const issue = getIssue(selectedIssueId);
  if (!issue) return `<div class="empty-state"><strong>Select an issue first</strong><p>Open an issue before adding to its discussion.</p><button class="button button-secondary" type="button" data-nav="issues">Explore issues</button></div>`;
  if (!getCurrentUser()) return `<div class="empty-state"><strong>Sign in to join the discussion</strong><p>You need a resident or authorised team account to contribute.</p><button class="button button-primary" type="button" data-nav="login">Sign in</button></div>`;
  return `
    <div class="page-head"><div><button class="text-button" type="button" data-action="back-to-issue">← Back to issue</button><div class="eyebrow" style="margin-top:14px">Structured discussion · ${escapeHtml(issue.id)}</div><h1>Add to the discussion</h1><p>Share a proposal, question, piece of evidence or concern about this report.</p></div></div>
    <div class="content-grid">
      <section class="form-card">
        <div class="form-section-title"><h3>${escapeHtml(issue.title)}</h3><p>${escapeHtml(issue.location)} · ${escapeHtml(STATUS_LABELS[issue.status])}</p></div>
        <div class="info-banner"><span>✓</span><div><strong>Keep contributions useful and respectful.</strong>Focus on practical solutions, evidence and the local impact of the issue.</div></div>
        <form class="inline-form" id="proposal-form">
          <div class="field"><label for="proposal-type">What would you like to add?</label><select id="proposal-type" name="type"><option value="proposal">Proposal — suggest a solution</option><option value="question">Question — ask for more information</option><option value="evidence">Evidence — share relevant observations</option><option value="concern">Concern — explain a possible risk or impact</option></select></div>
          <div class="field"><label for="proposal-text">Your contribution *</label><textarea id="proposal-text" name="text" required maxlength="1000" placeholder="Write your contribution clearly. Do not include private contact details or information about other people."></textarea><span class="field-help">Maximum 1,000 characters. Your display name and role will appear with the contribution.</span></div>
          <div class="form-actions"><button class="button button-primary" type="submit">Publish contribution</button><button class="button button-secondary" type="button" data-action="back-to-issue">Cancel</button></div>
        </form>
      </section>
      <aside class="panel"><div class="panel-heading"><div><h3>Discussion guide</h3><p>Choose the type that best describes your contribution.</p></div></div>
        <div class="quick-links">
          <div class="quick-link"><span><strong>Proposal</strong><small>Offer a practical idea or solution.</small></span><span class="quick-icon">＋</span></div>
          <div class="quick-link"><span><strong>Question</strong><small>Ask for information that is still missing.</small></span><span class="quick-icon">?</span></div>
          <div class="quick-link"><span><strong>Evidence</strong><small>Share observations that help explain the issue.</small></span><span class="quick-icon">✓</span></div>
          <div class="quick-link"><span><strong>Concern</strong><small>Describe a risk, impact or disagreement.</small></span><span class="quick-icon">!</span></div>
        </div>
      </aside>
    </div>`;
}

function renderLogin() {
  return `
    <div class="auth-layout">
      <div class="auth-intro"><div class="eyebrow">Welcome back</div><h1>Make local progress visible.</h1><p>Sign in to support community priorities, join issue discussions and follow the reports you care about.</p><div class="quick-links"><div class="quick-link"><span><strong>Residents</strong><small>Report, discuss and vote on local issues.</small></span><span class="quick-icon">R</span></div><div class="quick-link"><span><strong>Local teams</strong><small>Respond to reports and record the next action.</small></span><span class="quick-icon">✓</span></div></div></div>
      <form class="auth-card" id="login-form"><h2>Sign in</h2><p>Use any email address and password to enter this front-end demo.</p>
        <div class="field"><label for="login-email">Email address</label><input id="login-email" name="email" type="email" required placeholder="name@example.com"></div>
        <div class="field" style="margin-top:13px"><label for="login-password">Password</label><input id="login-password" name="password" type="password" required minlength="4" placeholder="At least 4 characters"></div>
        <div class="field" style="margin-top:13px"><label for="login-role">Demo role</label><select id="login-role" name="role">${Object.entries(ROLE_LABELS).map(([key, label]) => `<option value="${key}" ${key === 'resident' ? 'selected' : ''}>${escapeHtml(label)}</option>`).join('')}</select><span class="field-help">Role switching is only for demonstrating the four interfaces. Real permissions must be checked by the backend.</span></div>
        <div class="form-actions"><button class="button button-primary button-block" type="submit">Sign in to CIVICLENS</button></div>
        <div class="auth-switch">New to CIVICLENS? <button class="text-button" type="button" data-nav="signup">Create an account</button></div>
        <div class="demo-note">Demo only: the password is not sent to a server or saved. This is not production authentication.</div>
      </form>
    </div>`;
}

function renderSignup() {
  return `
    <div class="auth-layout">
      <div class="auth-intro"><div class="eyebrow">Join your community</div><h1>One neighbourhood. Many voices.</h1><p>Create a resident account to report local problems, add evidence, join structured discussions and support fair community priorities.</p><ul class="rule-list"><li><span class="rule-check">✓</span><span>Keep the discussion respectful and focused on local issues.</span></li><li><span class="rule-check">✓</span><span>Share only information needed to understand the issue.</span></li><li><span class="rule-check">✓</span><span>Follow progress through a public status timeline.</span></li></ul></div>
      <form class="auth-card" id="signup-form"><h2>Create account</h2><p>New public registrations are resident accounts.</p>
        <div class="field"><label for="signup-name">Display name</label><input id="signup-name" name="name" required maxlength="50" placeholder="How should we display your name?"></div>
        <div class="field" style="margin-top:13px"><label for="signup-email">Email address</label><input id="signup-email" name="email" type="email" required placeholder="name@example.com"></div>
        <div class="field" style="margin-top:13px"><label for="signup-password">Password</label><input id="signup-password" name="password" type="password" minlength="6" required placeholder="At least 6 characters"></div>
        <div class="info-banner" style="margin-top:15px;margin-bottom:0"><span>i</span><div>Moderator, council officer and administrator accounts must be created and authorised by a real system administrator. This demo lets you switch roles after signing in only for interface testing.</div></div>
        <div class="form-actions"><button class="button button-primary button-block" type="submit">Create resident account</button></div>
        <div class="auth-switch">Already registered? <button class="text-button" type="button" data-nav="login">Sign in</button></div>
      </form>
    </div>`;
}

function renderDiscussion(issue) {
  if (!issue.discussion.length) return '<div class="empty-state"><strong>No discussion yet</strong><p>Be the first to add a question, proposal, evidence or concern.</p></div>';
  return `<div class="discussion-list">${issue.discussion.slice().sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)).map(item => `
    <article class="discussion-item"><div class="discussion-top"><strong>${escapeHtml(item.author)}</strong><span class="tag">${escapeHtml(ROLE_LABELS[item.role] || 'Resident')}</span><span class="tag tag-blue">${escapeHtml(item.type)}</span><span class="tiny muted">${formatDateTime(item.createdAt)}</span></div><p>${escapeHtml(item.text)}</p></article>`).join('')}</div>`;
}

function renderTimeline(issue) {
  const items = issue.timeline.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return `<ol class="timeline">${items.map(item => `<li><strong>${escapeHtml(item.title)}</strong><small>${formatDateTime(item.createdAt)} · ${escapeHtml(item.actor || 'CIVICLENS')}</small><p>${escapeHtml(item.detail)}</p></li>`).join('')}</ol>`;
}

function renderIssueDetail() {
  const issue = getIssue(selectedIssueId);
  if (!issue) return `<div class="empty-state"><strong>Issue not found</strong><p>This report may have been removed.</p><button class="button button-secondary" type="button" data-nav="issues">Back to issues</button></div>`;
  const locationUrl = `https://www.openstreetmap.org/search?query=${encodeURIComponent(issue.location)}`;
  const user = getCurrentUser();
  const voted = user && issue.voterIds.includes(user.id);
  const canVote = user?.role === 'resident';
  const votesUsed = user ? data.issues.filter(item => item.voterIds.includes(user.id)).length : 0;
  const duplicateCandidates = issue.possibleDuplicates.map(id => getIssue(id)).filter(Boolean);
  const pendingAppeals = issue.appeals.filter(appeal => appeal.status === 'pending');
  return `
    <div class="page-head"><div><button class="text-button" type="button" data-nav="issues">← Back to all issues</button><div class="eyebrow" style="margin-top:14px">${escapeHtml(issue.id)} · Community report</div><div class="detail-title"><h1>${escapeHtml(issue.title)}</h1>${statusTag(issue.status)}</div><div class="detail-meta"><span>${escapeHtml(CATEGORY_LABELS[issue.category] || 'Other')}</span><span>⌖ ${escapeHtml(issue.location)}</span><span>Reported ${formatDate(issue.createdAt)} by ${escapeHtml(issue.createdBy)}</span></div></div></div>
    <div class="detail-layout">
      <div>
        <section class="panel"><div class="panel-heading"><div><h3>Issue description</h3><p>What was reported and the outcome requested.</p></div></div>
          <p class="detail-description">${escapeHtml(issue.description)}</p>
          ${issue.photoDataUrl ? `<img class="detail-photo" src="${issue.photoDataUrl}" alt="Photograph attached to this issue">` : (issue.photoName ? `<p class="small muted">Attached photo: ${escapeHtml(issue.photoName)} (preview not available after refresh)</p>` : '')}
          <div class="info-banner" style="margin:14px 0 0"><span>◎</span><div><strong>Desired outcome</strong>${escapeHtml(issue.desiredOutcome)}</div></div>
          <p class="small" style="margin:12px 0 0"><a href="${locationUrl}" target="_blank" rel="noopener noreferrer">Open this location in OpenStreetMap ↗</a></p>
        </section>

        <section class="panel"><div class="panel-heading"><div><h3>Community discussion</h3><p>Contributions are grouped by type to keep the conversation clear.</p></div><span class="tag">${issue.discussion.length} posts</span></div>
          ${renderDiscussion(issue)}
          ${user ? `<div class="form-actions"><button class="button button-primary" type="button" data-action="open-proposal">＋ Add a proposal or contribution</button></div>` : `<div class="role-gate" style="margin-top:14px"><strong>Sign in to join the discussion.</strong><button class="text-button" type="button" data-nav="login">Sign in →</button></div>`}
        </section>

        ${duplicateCandidates.length ? `<section class="panel"><div class="panel-heading"><div><h3>Possible duplicate reports</h3><p>These were flagged for a human review. They are not linked automatically.</p></div><span class="tag tag-amber">Needs confirmation</span></div>${duplicateCandidates.map(candidate => `<div class="duplicate-item"><div><strong>${escapeHtml(candidate.id)} · ${escapeHtml(candidate.title)}</strong><span class="tiny muted">${escapeHtml(candidate.location)}</span></div>${canModerate() ? `<button class="button button-secondary button-small" type="button" data-action="confirm-duplicate" data-id="${escapeHtml(issue.id)}" data-other-id="${escapeHtml(candidate.id)}">Confirm link</button>` : '<span class="tiny muted">Awaiting moderator</span>'}</div>`).join('')}</section>` : ''}

        <section class="panel"><div class="panel-heading"><div><h3>Status timeline</h3><p>Every status change is recorded for transparency.</p></div></div>${renderTimeline(issue)}</section>
      </div>

      <aside>
        <section class="panel"><div class="panel-heading"><div><h3>Community priority</h3><p>Each resident can support up to three issues.</p></div></div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:15px"><div><div class="stat-value" style="font-size:34px">${issue.voterIds.length}</div><div class="stat-note">Residents supporting this issue</div></div><button class="button ${voted ? 'button-teal' : 'button-primary'}" type="button" data-action="vote" data-id="${escapeHtml(issue.id)}" ${!canVote ? 'disabled title="Resident account required"' : ''}>${voted ? 'Supported ✓' : '↑ Support issue'}</button></div>
          <p class="small muted" style="margin:14px 0 0">${user ? `${Math.max(0, 3 - votesUsed)} of your 3 support votes remain.` : 'Sign in to use your 3 support votes.'}</p>
        </section>

        <section class="panel"><div class="panel-heading"><div><h3>Responsible organisation</h3><p>Response and next action recorded by the council.</p></div></div>
          ${issue.response ? `<div class="response-row"><span>Organisation</span><strong>${escapeHtml(issue.response.organisation)}</strong></div><p class="small" style="margin:12px 0 5px">${escapeHtml(issue.response.message)}</p><div class="response-row"><span>Next action</span><strong>${escapeHtml(issue.response.nextAction)}</strong></div><p class="tiny muted" style="margin:8px 0 0">Updated ${formatDate(issue.response.updatedAt)}</p>` : '<p class="small muted">No official response has been recorded yet.</p>'}
          ${canRespondAsCouncil() ? `<form class="inline-form" id="response-form" style="margin-top:15px"><div class="field"><label for="response-org">Responsible organisation</label><input id="response-org" name="organisation" required value="${escapeHtml(issue.response?.organisation || '')}" placeholder="e.g. Local Highways Team"></div><div class="field"><label for="response-message">Official response</label><textarea id="response-message" name="message" required placeholder="Record the organisation's response…">${escapeHtml(issue.response?.message || '')}</textarea></div><div class="field"><label for="response-next">Next action</label><input id="response-next" name="nextAction" required value="${escapeHtml(issue.response?.nextAction || '')}" placeholder="What happens next?"></div><button class="button button-primary" type="submit">Save council response</button></form>` : ''}
        </section>

        ${canManageStatus() ? `<section class="panel"><div class="panel-heading"><div><h3>Update issue status</h3><p>For council officers and administrators.</p></div></div><form class="inline-form" id="status-form"><div class="field"><label for="new-status">New status</label><select id="new-status" name="status">${Object.entries(STATUS_LABELS).map(([key, label]) => `<option value="${key}" ${issue.status === key ? 'selected' : ''}>${escapeHtml(label)}</option>`).join('')}</select></div><div class="field"><label for="status-reason">Update note</label><textarea id="status-reason" name="reason" required placeholder="Explain the reason for this status change…"></textarea></div><button class="button button-primary" type="submit">Record status change</button></form></section>` : ''}

        ${canModerate() ? `<section class="panel"><div class="panel-heading"><div><h3>Moderation</h3><p>Human review only. Decisions must include a reason.</p></div></div><div class="info-banner warning-banner"><span>!</span><div>Published rule: remove or restrict content only when it breaks the community rules. Record the reason and allow an appeal.</div></div><form class="inline-form" id="moderation-form"><div class="field"><label for="moderation-action">Decision</label><select id="moderation-action" name="decision"><option value="approved">Approve report</option><option value="content_hidden">Hide inappropriate content</option><option value="rejected">Reject report</option></select></div><div class="field"><label for="moderation-reason">Reason (required)</label><textarea id="moderation-reason" name="reason" required placeholder="Explain the decision and refer to the published rule…"></textarea></div><button class="button button-secondary" type="submit">Record moderation decision</button></form>
          ${issue.decisions.length ? `<div style="margin-top:15px"><h4 class="small">Decision history</h4>${issue.decisions.slice().reverse().map(decision => `<div class="decision-item"><strong>${escapeHtml(decision.decision.replaceAll('_', ' '))} · ${escapeHtml(decision.actor)}</strong><p>${escapeHtml(decision.reason)}</p><span class="tiny muted">${formatDateTime(decision.createdAt)}</span></div>`).join('')}</div>` : '<p class="tiny muted" style="margin-top:12px">No moderation decisions recorded.</p>'}
        </section>` : ''}

        <section class="panel"><div class="panel-heading"><div><h3>Appeal a decision</h3><p>Residents can ask for a moderation decision to be reviewed.</p></div></div>
          ${issue.decisions.length ? (user ? `<form class="inline-form" id="appeal-form"><div class="field"><label for="appeal-reason">Why should this decision be reviewed?</label><textarea id="appeal-reason" name="reason" required maxlength="700" placeholder="Explain your appeal…"></textarea></div><button class="button button-secondary" type="submit">Submit appeal</button></form>` : '<p class="small muted">Sign in to submit an appeal.</p>') : '<p class="small muted">An appeal can be submitted after a moderation decision is recorded.</p>'}
          ${issue.appeals.length ? `<div style="margin-top:13px"><h4 class="small">Appeal history</h4>${issue.appeals.map(appeal => `<div class="decision-item"><strong>${escapeHtml(appeal.status)} · ${escapeHtml(appeal.author)}</strong><p>${escapeHtml(appeal.reason)}</p><span class="tiny muted">${formatDateTime(appeal.createdAt)}</span></div>`).join('')}</div>` : ''}
        </section>
      </aside>
    </div>`;
}

function addTimeline(issue, title, detail, actor) {
  issue.timeline.push({ title, detail, actor, createdAt: new Date().toISOString() });
}

function createId() {
  const nextNumber = Math.max(1000, ...data.issues.map(issue => Number(String(issue.id).replace(/\D/g, '')) || 0)) + 1;
  return `CL-${nextNumber}`;
}

function readImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve('');
    if (!file.type.startsWith('image/')) return reject(new Error('Please choose an image file.'));
    if (file.size > 1024 * 1024) return reject(new Error('The photo must be smaller than 1 MB in this demo.'));
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('The selected photo could not be read.'));
    reader.readAsDataURL(file);
  });
}

function requireLogin() {
  if (getCurrentUser()) return true;
  showToast('Please sign in before using this feature.', true);
  setView('login');
  return false;
}

function handleNavigation(target) {
  if (target === 'report' && !getCurrentUser()) {
    setView('report');
    return;
  }
  setView(target);
}

// Delegated clicks keep event handling simple even after the page is re-rendered.
document.addEventListener('click', event => {
  const navButton = event.target.closest('[data-nav]');
  if (navButton) {
    event.preventDefault();
    handleNavigation(navButton.dataset.nav);
    return;
  }

  const actionButton = event.target.closest('[data-action]');
  if (!actionButton) return;
  const action = actionButton.dataset.action;

  if (action === 'toggle-mobile-nav') {
    mobileNavOpen = !mobileNavOpen;
    document.getElementById('mobile-nav').hidden = !mobileNavOpen;
  }
  if (action === 'logout') {
    data.currentUser = null;
    saveData();
    showToast('You have signed out of the demo.');
    setView('dashboard');
  }
  if (action === 'open-issue') {
    selectedIssueId = actionButton.dataset.id;
    setView('issue');
  }
  if (action === 'vote') handleVote(actionButton.dataset.id);
  if (action === 'clear-filters') {
    issueFilters = { query: '', category: 'all', status: 'all' };
    render();
  }
  if (action === 'check-duplicates') checkDuplicatesFromForm();
  if (action === 'open-proposal') setView('proposal');
  if (action === 'back-to-issue') setView('issue');
  if (action === 'confirm-duplicate') confirmDuplicate(actionButton.dataset.id, actionButton.dataset.otherId);
  if (action === 'scroll-rules') document.getElementById('community-rules')?.scrollIntoView({ behavior: 'smooth' });
});

document.addEventListener('change', event => {
  if (event.target.matches('[data-role-switch]')) {
    if (!getCurrentUser()) return;
    data.currentUser.role = event.target.value;
    saveData();
    showToast(`Demo role changed to ${ROLE_LABELS[event.target.value]}.`);
    render();
  }
  if (event.target.id === 'report-photo') {
    const preview = document.getElementById('photo-preview');
    const file = event.target.files?.[0];
    if (preview) preview.textContent = file ? `Selected: ${file.name} (${Math.round(file.size / 1024)} KB)` : '';
  }
});

document.addEventListener('submit', async event => {
  const form = event.target;
  if (!form.id) return;
  event.preventDefault();
  const formData = new FormData(form);

  if (form.id === 'search-form') {
    issueFilters = {
      query: String(formData.get('query') || ''),
      category: String(formData.get('category') || 'all'),
      status: String(formData.get('status') || 'all')
    };
    render();
  }

  if (form.id === 'login-form') {
    const email = String(formData.get('email') || '').trim();
    const role = String(formData.get('role') || 'resident');
    const name = email.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase()) || 'Demo user';
    data.currentUser = { id: `demo-${email.toLowerCase()}`, name, email, role };
    saveData();
    showToast(`Signed in as ${ROLE_LABELS[role]} (demo).`);
    setView('dashboard');
  }

  if (form.id === 'signup-form') {
    const name = String(formData.get('name') || '').trim();
    const email = String(formData.get('email') || '').trim().toLowerCase();
    if (data.currentUser && data.currentUser.email === email) {
      showToast('This email is already active in the demo.', true);
      return;
    }
    data.currentUser = { id: `resident-${email}`, name, email, role: 'resident' };
    saveData();
    showToast('Resident demo account created.');
    setView('dashboard');
  }

  if (form.id === 'report-form') {
    if (!requireLogin()) return;
    const title = String(formData.get('title') || '').trim();
    const description = String(formData.get('description') || '').trim();
    const location = String(formData.get('location') || '').trim();
    const desiredOutcome = String(formData.get('desiredOutcome') || '').trim();
    if (!title || !description || !location || !desiredOutcome) {
      showToast('Please complete all required issue fields.', true);
      return;
    }
    let photoDataUrl = '';
    const photo = formData.get('photo');
    try {
      if (photo instanceof File && photo.size) photoDataUrl = await readImageFile(photo);
    } catch (error) {
      showToast(error.message, true);
      return;
    }
    const similar = findSimilarIssues(title, description, location);
    const issue = {
      id: createId(), title, category: String(formData.get('category') || 'other'), location,
      description, desiredOutcome, status: 'reported', createdAt: new Date().toISOString(),
      createdBy: getCurrentUser().name, photoDataUrl, photoName: photo instanceof File ? photo.name : '',
      voterIds: [], discussion: [], timeline: [], possibleDuplicates: similar.map(item => item.issue.id),
      decisions: [], appeals: [], response: null, duplicateOf: null
    };
    addTimeline(issue, 'Issue reported', 'The report was submitted and is visible to the community.', getCurrentUser().name);
    data.issues.unshift(issue);
    saveData();
    selectedIssueId = issue.id;
    showToast(similar.length ? 'Report submitted. Similar reports were flagged for human review.' : 'Your report has been submitted.');
    setView('issue');
  }

  if (form.id === 'proposal-form') {
    if (!requireLogin()) return;
    const issue = getIssue(selectedIssueId);
    const text = String(formData.get('text') || '').trim();
    if (!issue || !text) return;
    issue.discussion.push({ id: `d-${Date.now()}`, type: String(formData.get('type') || 'proposal'), author: getCurrentUser().name, role: getCurrentUser().role, text, createdAt: new Date().toISOString() });
    saveData();
    showToast('Your contribution has been added to the discussion.');
    setView('issue');
  }

  if (form.id === 'status-form') {
    if (!canManageStatus()) return showToast('Only a council officer or administrator can update status.', true);
    const issue = getIssue(selectedIssueId);
    if (!issue) return;
    const newStatus = String(formData.get('status'));
    const reason = String(formData.get('reason') || '').trim();
    if (!reason) return showToast('Please explain the status change.', true);
    if (newStatus === issue.status) return showToast('The issue already has this status.', true);
    issue.status = newStatus;
    addTimeline(issue, `Status changed to ${STATUS_LABELS[newStatus]}`, reason, getCurrentUser().name);
    saveData();
    showToast('Status and timeline updated.');
    render();
  }

  if (form.id === 'response-form') {
    if (!canRespondAsCouncil()) return showToast('This action requires a council officer role.', true);
    const issue = getIssue(selectedIssueId);
    if (!issue) return;
    issue.response = {
      organisation: String(formData.get('organisation') || '').trim(),
      message: String(formData.get('message') || '').trim(),
      nextAction: String(formData.get('nextAction') || '').trim(),
      updatedAt: new Date().toISOString()
    };
    addTimeline(issue, 'Official response recorded', `${issue.response.organisation}: ${issue.response.nextAction}`, getCurrentUser().name);
    saveData();
    showToast('The organisation response and next action have been saved.');
    render();
  }

  if (form.id === 'moderation-form') {
    if (!canModerate()) return showToast('This action requires a moderator role.', true);
    const issue = getIssue(selectedIssueId);
    if (!issue) return;
    const decision = String(formData.get('decision'));
    const reason = String(formData.get('reason') || '').trim();
    if (!reason) return showToast('A moderation reason is required.', true);
    issue.decisions.push({ decision, reason, actor: getCurrentUser().name, createdAt: new Date().toISOString() });
    addTimeline(issue, 'Moderation decision recorded', `${decision.replaceAll('_', ' ')}: ${reason}`, getCurrentUser().name);
    if (decision === 'rejected') issue.status = 'closed';
    saveData();
    showToast('Moderation decision and reason recorded.');
    render();
  }

  if (form.id === 'appeal-form') {
    if (!requireLogin()) return;
    const issue = getIssue(selectedIssueId);
    const reason = String(formData.get('reason') || '').trim();
    if (!issue || !reason) return;
    issue.appeals.push({ reason, author: getCurrentUser().name, status: 'pending', createdAt: new Date().toISOString() });
    addTimeline(issue, 'Appeal submitted', 'A resident requested a review of a moderation decision.', getCurrentUser().name);
    saveData();
    showToast('Your appeal has been recorded for human review.');
    render();
  }
});

function handleVote(issueId) {
  if (!requireLogin()) return;
  if (!userHasRole('resident')) {
    showToast('Priority votes are available to resident accounts only.', true);
    return;
  }
  const issue = getIssue(issueId);
  if (!issue) return;
  const userId = currentUserId();
  if (issue.voterIds.includes(userId)) {
    issue.voterIds = issue.voterIds.filter(id => id !== userId);
    saveData();
    showToast('Your support vote has been removed.');
    render();
    return;
  }
  const usedVotes = data.issues.filter(item => item.voterIds.includes(userId)).length;
  if (usedVotes >= 3) {
    showToast('You have used all 3 support votes. Remove one before supporting another issue.', true);
    return;
  }
  issue.voterIds.push(userId);
  saveData();
  showToast('Your priority vote has been recorded.');
  render();
}

function checkDuplicatesFromForm() {
  const form = document.getElementById('report-form');
  if (!form) return;
  const formData = new FormData(form);
  const title = String(formData.get('title') || '').trim();
  const description = String(formData.get('description') || '').trim();
  const location = String(formData.get('location') || '').trim();
  const results = document.getElementById('duplicate-results');
  if (!title && !description && !location) {
    results.innerHTML = '<div class="info-banner warning-banner"><span>!</span><div>Enter a title, description or location first so the system can compare it with existing reports.</div></div>';
    return;
  }
  const matches = findSimilarIssues(title, description, location);
  if (!matches.length) {
    results.innerHTML = '<div class="info-banner success-banner"><span>✓</span><div><strong>No close text matches found.</strong>Please still check the issue list before submitting.</div></div>';
    return;
  }
  results.innerHTML = `<div class="info-banner warning-banner"><span>!</span><div><strong>Possible similar reports found.</strong>These are suggestions only. Submitting this report will flag them for a human moderator; the system will not link them automatically.</div></div>${matches.map(match => `<div class="duplicate-item"><div><strong>${escapeHtml(match.issue.id)} · ${escapeHtml(match.issue.title)}</strong><span class="tiny muted">${escapeHtml(match.issue.location)} · ${Math.round(match.score * 100)}% shared keywords</span></div><button class="button button-secondary button-small" type="button" data-action="open-issue" data-id="${escapeHtml(match.issue.id)}">View report</button></div>`).join('')}`;
}

function confirmDuplicate(issueId, otherIssueId) {
  if (!canModerate()) return showToast('Only a moderator can confirm a duplicate link.', true);
  const issue = getIssue(issueId);
  const other = getIssue(otherIssueId);
  if (!issue || !other) return;
  const confirmed = window.confirm(`Confirm that ${issue.id} is a duplicate of ${other.id}? This will create a visible link between the reports.`);
  if (!confirmed) return;
  issue.duplicateOf = other.id;
  issue.possibleDuplicates = issue.possibleDuplicates.filter(id => id !== other.id);
  other.possibleDuplicates = other.possibleDuplicates.filter(id => id !== issue.id);
  issue.decisions.push({ decision: 'duplicate_link_confirmed', reason: `Linked to ${other.id} after human review.`, actor: getCurrentUser().name, createdAt: new Date().toISOString() });
  addTimeline(issue, 'Duplicate link confirmed', `A moderator confirmed that this report is related to ${other.id}.`, getCurrentUser().name);
  saveData();
  showToast('The duplicate link has been confirmed by a human moderator.');
  render();
}

// Initial page setup.
document.getElementById('year').textContent = new Date().getFullYear();
render();
