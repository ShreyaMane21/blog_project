// Single Page Application (SPA) Logic for DevSphere

const API_BASE = '/api';

// Application State
const state = {
  token: localStorage.getItem('token') || null,
  username: localStorage.getItem('username') || null,
  activeView: 'home',
  currentPostId: null,
  posts: [],
  theme: localStorage.getItem('theme') || 'dark'
};

// DOM Elements
const elements = {
  html: document.documentElement,
  themeToggleBtn: document.getElementById('theme-toggle-btn'),
  themeIcon: document.getElementById('theme-icon'),
  
  // Nav links & buttons
  navLogo: document.getElementById('nav-logo'),
  navHome: document.getElementById('nav-home'),
  navUserBadge: document.getElementById('nav-user-badge'),
  userDisplayName: document.getElementById('user-display-name'),
  btnNavCreate: document.getElementById('btn-nav-create'),
  btnNavLogin: document.getElementById('btn-nav-login'),
  btnNavRegister: document.getElementById('btn-nav-register'),
  btnNavLogout: document.getElementById('btn-nav-logout'),
  
  // Views
  viewHome: document.getElementById('view-home'),
  viewPostDetail: document.getElementById('view-post-detail'),
  viewPostForm: document.getElementById('view-post-form'),
  
  // Home View elements
  postsListContainer: document.getElementById('posts-list-container'),
  sortSelect: document.getElementById('sort-select'),
  heroBtnAction: document.getElementById('hero-btn-action'),
  
  // Post Detail View elements
  postDetailContentArea: document.getElementById('post-detail-content-area'),
  commentsCount: document.getElementById('comments-count'),
  addCommentWrapper: document.getElementById('add-comment-wrapper'),
  commentsListContainer: document.getElementById('comments-list-container'),
  btnBackHome: document.getElementById('btn-back-home'),
  
  // Post Form elements
  formViewTitle: document.getElementById('form-view-title'),
  postEditorForm: document.getElementById('post-editor-form'),
  formPostId: document.getElementById('form-post-id'),
  formPostTitle: document.getElementById('form-post-title'),
  formPostDescription: document.getElementById('form-post-description'),
  formPostContent: document.getElementById('form-post-content'),
  btnFormCancel: document.getElementById('btn-form-cancel'),
  btnFormDiscard: document.getElementById('btn-form-discard'),
  btnFormSubmit: document.getElementById('btn-form-submit'),
  
  // Modals
  modalLogin: document.getElementById('modal-login'),
  modalRegister: document.getElementById('modal-register'),
  btnCloseLogin: document.getElementById('btn-close-login'),
  btnCloseRegister: document.getElementById('btn-close-register'),
  linkSwitchRegister: document.getElementById('link-switch-register'),
  linkSwitchLogin: document.getElementById('link-switch-login'),
  formLogin: document.getElementById('form-login'),
  formRegister: document.getElementById('form-register'),
  loginUsernameInput: document.getElementById('login-username'),
  loginPasswordInput: document.getElementById('login-password'),
  
  // Alert Container
  alertContainer: document.getElementById('alert-container')
};

// --- API Helpers ---

async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  
  // Set headers
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };
  
  if (state.token) {
    headers['Authorization'] = `Bearer ${state.token}`;
  }
  
  const config = {
    ...options,
    headers
  };
  
  try {
    const response = await fetch(url, config);
    
    // Check if response is empty string or JSON
    const contentType = response.headers.get('content-type');
    let data;
    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      data = await response.text();
    }
    
    if (!response.ok) {
      // API error handling
      const errorMessage = (data && data.message) || data || 'Something went wrong';
      throw new Error(errorMessage);
    }
    
    return data;
  } catch (error) {
    console.error(`API Error on ${url}:`, error);
    throw error;
  }
}

// Parse username from JWT Token (without library)
function parseJwt(token) {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
      return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}

// --- View State Manager ---

function showView(viewName) {
  state.activeView = viewName;
  
  // Remove active class from all containers
  elements.viewHome.classList.remove('active');
  elements.viewPostDetail.classList.remove('active');
  elements.viewPostForm.classList.remove('active');
  
  // Add active class to target container
  if (viewName === 'home') {
    elements.viewHome.classList.add('active');
    loadPosts();
  } else if (viewName === 'post-detail') {
    elements.viewPostDetail.classList.add('active');
  } else if (viewName === 'post-form') {
    elements.viewPostForm.classList.add('active');
  }
  
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateAuthUI() {
  const authElements = document.querySelectorAll('.auth-only');
  const guestElements = document.querySelectorAll('.guest-only');
  
  if (state.token) {
    authElements.forEach(el => el.style.display = 'block');
    guestElements.forEach(el => el.style.display = 'none');
    elements.navUserBadge.style.display = 'block';
    elements.userDisplayName.textContent = state.username || 'Developer';
  } else {
    authElements.forEach(el => el.style.display = 'none');
    guestElements.forEach(el => el.style.display = 'block');
    elements.navUserBadge.style.display = 'none';
  }
}

// --- Alert & Message Handling ---

function showAlert(message, type = 'success') {
  elements.alertContainer.innerHTML = `
    <div class="alert alert-${type}">
      <i class="fa-solid ${type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation'}"></i>
      <span>${message}</span>
    </div>
  `;
  
  // Auto dismiss after 5 seconds
  setTimeout(() => {
    elements.alertContainer.innerHTML = '';
  }, 5000);
}

// --- Data Fetching and Render Logic ---

async function loadPosts() {
  elements.postsListContainer.innerHTML = `
    <div class="loader-container">
      <div class="spinner"></div>
      <p>Fetching amazing articles...</p>
    </div>
  `;
  
  const sortVal = elements.sortSelect.value;
  const parts = sortVal.split('-');
  const sortBy = parts[0];
  const sortDir = parts[1];
  
  try {
    const response = await apiRequest(`/posts?sortBy=${sortBy}&sortDir=${sortDir}`);
    state.posts = response.content || [];
    renderPostsList();
  } catch (error) {
    elements.postsListContainer.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-triangle-exclamation" style="color: var(--danger);"></i>
        <h3>Failed to load articles</h3>
        <p>${error.message}</p>
        <button class="btn btn-primary" onclick="loadPosts()" style="margin-top: 1rem;">
          <i class="fa-solid fa-rotate-right"></i> Retry
        </button>
      </div>
    `;
  }
}

function renderPostsList() {
  if (state.posts.length === 0) {
    elements.postsListContainer.innerHTML = `
      <div class="empty-state">
        <i class="fa-regular fa-folder-open"></i>
        <h3>No articles found</h3>
        <p>Be the first to share your knowledge with the developer community.</p>
        <button class="btn btn-primary" id="btn-empty-create" style="margin-top: 1rem;">
          <i class="fa-solid fa-plus"></i> Create Post
        </button>
      </div>
    `;
    const btn = document.getElementById('btn-empty-create');
    if (btn) {
      btn.addEventListener('click', () => {
        if (!state.token) {
          openModal(elements.modalLogin);
        } else {
          openPostForm();
        }
      });
    }
    return;
  }
  
  let html = '<div class="posts-grid">';
  
  state.posts.forEach(post => {
    const date = new Date(post.createdAt).toLocaleDateString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric'
    });
    
    const commentsLen = post.comments ? post.comments.length : 0;
    const initial = post.authorName ? post.authorName.charAt(0).toUpperCase() : 'U';
    
    html += `
      <article class="post-card">
        <div class="post-card-body">
          <div class="post-meta">
            <span><i class="fa-regular fa-calendar"></i> ${date}</span>
            <span><i class="fa-regular fa-comment"></i> ${commentsLen} Comment${commentsLen === 1 ? '' : 's'}</span>
          </div>
          <h3 class="post-title">${escapeHTML(post.title)}</h3>
          <p class="post-desc">${escapeHTML(post.description)}</p>
        </div>
        <div class="post-card-footer">
          <div class="author-info">
            <div class="author-avatar">${initial}</div>
            <span class="author-name">${escapeHTML(post.authorName || 'Anonymous')}</span>
          </div>
          <button class="btn btn-secondary btn-sm" onclick="viewPostDetails(${post.id})">
            Read <i class="fa-solid fa-arrow-right"></i>
          </button>
        </div>
      </article>
    `;
  });
  
  html += '</div>';
  elements.postsListContainer.innerHTML = html;
}

async function viewPostDetails(postId) {
  elements.postDetailContentArea.innerHTML = `
    <div class="loader-container">
      <div class="spinner"></div>
      <p>Loading full article details...</p>
    </div>
  `;
  elements.commentsListContainer.innerHTML = '';
  elements.commentsCount.textContent = '0';
  
  showView('post-detail');
  state.currentPostId = postId;
  
  try {
    const post = await apiRequest(`/posts/${postId}`);
    renderPostDetail(post);
    renderComments(post.comments || []);
    setupCommentForm();
  } catch (error) {
    elements.postDetailContentArea.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-circle-exclamation" style="color: var(--danger);"></i>
        <h3>Unable to load article</h3>
        <p>${error.message}</p>
        <button class="btn btn-primary" onclick="viewPostDetails(${postId})" style="margin-top: 1rem;">
          <i class="fa-solid fa-rotate-right"></i> Reload
        </button>
      </div>
    `;
  }
}

function renderPostDetail(post) {
  const date = new Date(post.createdAt).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
  });
  
  // Check if current user is the author (matching username/subject to authorName or if user is Admin)
  // Since authorName is the user's Full Name, we match against full name or show controls.
  // The API returns HTTP 403 if unauthorized, so we display buttons for logged-in users and catch any API authorization error gracefully.
  const showEditControls = state.token !== null;
  
  let actionsHtml = '';
  if (showEditControls) {
    actionsHtml = `
      <div class="actions-bar">
        <button class="btn btn-secondary" onclick="editPost(${post.id})">
          <i class="fa-regular fa-pen-to-square"></i> Edit
        </button>
        <button class="btn btn-secondary" style="color: var(--danger); border-color: rgba(239,68,68,0.2);" onclick="deletePost(${post.id})">
          <i class="fa-regular fa-trash-can"></i> Delete
        </button>
      </div>
    `;
  }
  
  elements.postDetailContentArea.innerHTML = `
    <div class="post-detail-card">
      <div class="post-detail-header">
        <h1 class="post-detail-title">${escapeHTML(post.title)}</h1>
        <div class="post-meta" style="font-size: 0.9rem; margin-bottom: 0;">
          <span><i class="fa-regular fa-user"></i> By <strong>${escapeHTML(post.authorName || 'Anonymous')}</strong></span>
          <span><i class="fa-regular fa-calendar"></i> Published on ${date}</span>
        </div>
      </div>
      <div class="post-detail-content">${escapeHTML(post.content)}</div>
      ${actionsHtml}
    </div>
  `;
}

function renderComments(comments) {
  elements.commentsCount.textContent = comments.length;
  
  if (comments.length === 0) {
    elements.commentsListContainer.innerHTML = `
      <div style="text-align: center; padding: 2rem; color: var(--text-secondary); background: var(--bg-secondary); border-radius: 16px; border: 1px solid var(--border-color);">
        <p>No comments yet. Start the conversation!</p>
      </div>
    `;
    return;
  }
  
  let html = '';
  // Sort comments by ID desc (newest first)
  const sortedComments = [...comments].sort((a,b) => b.id - a.id);
  
  sortedComments.forEach(comment => {
    const date = new Date(comment.createdAt).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
    
    html += `
      <div class="comment-card">
        <div class="comment-meta">
          <span class="comment-author"><i class="fa-regular fa-circle-user"></i> Developer Guest</span>
          <span>${date}</span>
        </div>
        <p class="comment-body">${escapeHTML(comment.body)}</p>
      </div>
    `;
  });
  
  elements.commentsListContainer.innerHTML = html;
}

function setupCommentForm() {
  if (!state.token) {
    elements.addCommentWrapper.innerHTML = `
      <div style="background-color: var(--bg-tertiary); padding: 1.25rem; border-radius: 12px; border: 1px solid var(--border-color); display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem;">
        <span style="font-size: 0.95rem; font-weight: 500; color: var(--text-secondary);">Join the discussion! Please log in to leave a comment.</span>
        <button class="btn btn-primary btn-sm" onclick="openModal(elements.modalLogin)">
          <i class="fa-solid fa-arrow-right-to-bracket"></i> Login
        </button>
      </div>
    `;
  } else {
    elements.addCommentWrapper.innerHTML = `
      <form id="comment-form" style="background-color: var(--bg-secondary); padding: 1.5rem; border-radius: 16px; border: 1px solid var(--border-color);">
        <div class="form-group" style="margin-bottom: 1rem;">
          <label for="comment-text" class="form-label" style="font-size: 0.95rem;">Add Comment</label>
          <textarea id="comment-text" class="form-control" rows="3" placeholder="Share your insights about this article... (min 2 characters)" required></textarea>
        </div>
        <div style="display: flex; justify-content: flex-end;">
          <button type="submit" class="btn btn-primary btn-sm" id="btn-submit-comment">
            <i class="fa-regular fa-comment"></i> Submit Comment
          </button>
        </div>
      </form>
    `;
    
    const commentForm = document.getElementById('comment-form');
    commentForm.addEventListener('submit', handleCommentSubmit);
  }
}

async function handleCommentSubmit(e) {
  e.preventDefault();
  const textarea = document.getElementById('comment-text');
  const body = textarea.value.trim();
  
  if (body.length < 2) {
    showAlert('Comment must be at least 2 characters.', 'danger');
    return;
  }
  
  const submitBtn = document.getElementById('btn-submit-comment');
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Submitting...';
  
  try {
    await apiRequest(`/posts/${state.currentPostId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ body })
    });
    
    showAlert('Comment added successfully!');
    // Reload post details to show new comment
    const updatedPost = await apiRequest(`/posts/${state.currentPostId}`);
    renderComments(updatedPost.comments || []);
  } catch (error) {
    showAlert(error.message, 'danger');
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = '<i class="fa-regular fa-comment"></i> Submit Comment';
  }
}

// --- Post CRUD Operations ---

function openPostForm(post = null) {
  showView('post-form');
  elements.postEditorForm.reset();
  
  if (post) {
    elements.formViewTitle.textContent = 'Edit Article';
    elements.formPostId.value = post.id;
    elements.formPostTitle.value = post.title;
    elements.formPostDescription.value = post.description;
    elements.formPostContent.value = post.content;
    elements.btnFormSubmit.innerHTML = '<i class="fa-regular fa-circle-check"></i> Update Post';
  } else {
    elements.formViewTitle.textContent = 'Create New Post';
    elements.formPostId.value = '';
    elements.btnFormSubmit.innerHTML = '<i class="fa-regular fa-paper-plane"></i> Publish Post';
  }
}

async function editPost(postId) {
  try {
    const post = await apiRequest(`/posts/${postId}`);
    openPostForm(post);
  } catch (error) {
    showAlert(error.message, 'danger');
  }
}

async function deletePost(postId) {
  if (!confirm('Are you sure you want to delete this article? This action cannot be undone.')) {
    return;
  }
  
  try {
    await apiRequest(`/posts/${postId}`, {
      method: 'DELETE'
    });
    
    showAlert('Article deleted successfully!');
    showView('home');
  } catch (error) {
    showAlert(error.message, 'danger');
  }
}

async function handlePostSubmit(e) {
  e.preventDefault();
  
  const id = elements.formPostId.value;
  const title = elements.formPostTitle.value.trim();
  const description = elements.formPostDescription.value.trim();
  const content = elements.formPostContent.value.trim();
  
  if (title.length < 2) {
    showAlert('Title must be at least 2 characters.', 'danger');
    return;
  }
  if (description.length < 10) {
    showAlert('Description must be at least 10 characters.', 'danger');
    return;
  }
  if (!content) {
    showAlert('Content must not be empty.', 'danger');
    return;
  }
  
  elements.btnFormSubmit.disabled = true;
  elements.btnFormSubmit.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';
  
  const payload = { title, description, content };
  const method = id ? 'PUT' : 'POST';
  const url = id ? `/posts/${id}` : '/posts';
  
  try {
    const response = await apiRequest(url, {
      method,
      body: JSON.stringify(payload)
    });
    
    showAlert(id ? 'Article updated successfully!' : 'Article published successfully!');
    viewPostDetails(response.id);
  } catch (error) {
    showAlert(error.message, 'danger');
  } finally {
    elements.btnFormSubmit.disabled = false;
    elements.btnFormSubmit.innerHTML = id ? '<i class="fa-regular fa-circle-check"></i> Update Post' : '<i class="fa-regular fa-paper-plane"></i> Publish Post';
  }
}

// --- Auth Modal & Form Handling ---

function openModal(modal) {
  modal.classList.add('active');
}

function closeModal(modal) {
  modal.classList.remove('active');
}

async function handleLogin(e) {
  e.preventDefault();
  const usernameOrEmail = elements.loginUsernameInput.value.trim();
  const password = elements.loginPasswordInput.value;
  
  const submitBtn = elements.formLogin.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Accessing...';
  
  try {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ usernameOrEmail, password })
    });
    
    // Save state
    state.token = data.accessToken;
    localStorage.setItem('token', data.accessToken);
    
    // Parse username from token
    const decoded = parseJwt(data.accessToken);
    state.username = decoded ? decoded.sub : usernameOrEmail;
    localStorage.setItem('username', state.username);
    
    updateAuthUI();
    closeModal(elements.modalLogin);
    showAlert(`Welcome back, ${state.username}!`);
    
    // Refresh active view
    if (state.activeView === 'home') {
      loadPosts();
    } else if (state.activeView === 'post-detail') {
      viewPostDetails(state.currentPostId);
    }
  } catch (error) {
    showAlert(error.message, 'danger');
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = '<i class="fa-solid fa-arrow-right-to-bracket"></i> Login';
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const name = document.getElementById('register-name').value.trim();
  const username = document.getElementById('register-username').value.trim();
  const email = document.getElementById('register-email').value.trim();
  const password = document.getElementById('register-password').value;
  
  if (username.length < 3) {
    showAlert('Username must be at least 3 characters.', 'danger');
    return;
  }
  if (password.length < 6) {
    showAlert('Password must be at least 6 characters.', 'danger');
    return;
  }
  
  const submitBtn = elements.formRegister.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Registering...';
  
  try {
    const message = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, username, email, password })
    });
    
    showAlert(message || 'Account created successfully! Please log in.');
    closeModal(elements.modalRegister);
    
    // Auto populate login username
    elements.loginUsernameInput.value = username;
    elements.loginPasswordInput.value = '';
    openModal(elements.modalLogin);
  } catch (error) {
    showAlert(error.message, 'danger');
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = '<i class="fa-solid fa-user-plus"></i> Register';
  }
}

function handleLogout() {
  state.token = null;
  state.username = null;
  localStorage.removeItem('token');
  localStorage.removeItem('username');
  
  updateAuthUI();
  showAlert('Logged out successfully.');
  
  if (state.activeView === 'post-form') {
    showView('home');
  } else if (state.activeView === 'post-detail') {
    viewPostDetails(state.currentPostId);
  } else {
    loadPosts();
  }
}

// --- Theme Switching ---

function initTheme() {
  elements.html.setAttribute('data-theme', state.theme);
  updateThemeIcon();
}

function toggleTheme() {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('theme', state.theme);
  elements.html.setAttribute('data-theme', state.theme);
  updateThemeIcon();
}

function updateThemeIcon() {
  if (state.theme === 'dark') {
    elements.themeIcon.className = 'fa-solid fa-sun';
  } else {
    elements.themeIcon.className = 'fa-solid fa-moon';
  }
}

// --- Utility Functions ---

function escapeHTML(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Global hookups for inline onclick attributes
window.viewPostDetails = viewPostDetails;
window.editPost = editPost;
window.deletePost = deletePost;
window.openModal = openModal;

// --- Event Listeners Setup ---

function setupEventListeners() {
  // Navigation Logo and Home
  elements.navLogo.addEventListener('click', (e) => { e.preventDefault(); showView('home'); });
  elements.navHome.addEventListener('click', (e) => { e.preventDefault(); showView('home'); });
  elements.heroBtnAction.addEventListener('click', () => {
    const listHeader = document.querySelector('main h2');
    listHeader.scrollIntoView({ behavior: 'smooth' });
  });
  
  // Theme toggle
  elements.themeToggleBtn.addEventListener('click', toggleTheme);
  
  // View Form triggers
  elements.btnNavCreate.addEventListener('click', () => openPostForm());
  
  // Modal open/close listeners
  elements.btnNavLogin.addEventListener('click', () => openModal(elements.modalLogin));
  elements.btnNavRegister.addEventListener('click', () => openModal(elements.modalRegister));
  elements.btnCloseLogin.addEventListener('click', () => closeModal(elements.modalLogin));
  elements.btnCloseRegister.addEventListener('click', () => closeModal(elements.modalRegister));
  
  // Switch between Login/Register modals
  elements.linkSwitchRegister.addEventListener('click', (e) => {
    e.preventDefault();
    closeModal(elements.modalLogin);
    openModal(elements.modalRegister);
  });
  elements.linkSwitchLogin.addEventListener('click', (e) => {
    e.preventDefault();
    closeModal(elements.modalRegister);
    openModal(elements.modalLogin);
  });
  
  // Close modals on clicking overlay background
  elements.modalLogin.addEventListener('click', (e) => {
    if (e.target === elements.modalLogin) closeModal(elements.modalLogin);
  });
  elements.modalRegister.addEventListener('click', (e) => {
    if (e.target === elements.modalRegister) closeModal(elements.modalRegister);
  });
  
  // Forms submit listeners
  elements.formLogin.addEventListener('submit', handleLogin);
  elements.formRegister.addEventListener('submit', handleRegister);
  elements.postEditorForm.addEventListener('submit', handlePostSubmit);
  
  // Logout handler
  elements.btnNavLogout.addEventListener('click', handleLogout);
  
  // Discard / Cancel form listeners
  elements.btnFormCancel.addEventListener('click', () => showView('home'));
  elements.btnFormDiscard.addEventListener('click', () => {
    if (confirm('Are you sure you want to discard your changes?')) {
      showView('home');
    }
  });
  
  // Post list sort control
  elements.sortSelect.addEventListener('change', loadPosts);
}

// --- Initialization ---

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  setupEventListeners();
  updateAuthUI();
  showView('home');
});
