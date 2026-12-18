/**
 * Shared Navigation, Session & Role Guard Helpers
 */

async function getCurrentUser() {
  try {
    const result = await apiRequest('/api/auth/me');
    return result.user;
  } catch (error) {
    return null;
  }
}

async function logoutUser() {
  try {
    await apiRequest('/api/auth/logout', { method: 'POST' });
  } finally {
    window.location.href = '/login.html';
  }
}

function renderHeader(user, activePage = '') {
  const header = document.getElementById('siteHeader');
  if (!header) return;

  let navLinks = `
    <a href="/index.html" class="${activePage === 'home' ? 'active' : ''}" ${activePage === 'home' ? 'aria-current="page"' : ''}>Home</a>
    <a href="/books.html" class="${activePage === 'books' ? 'active' : ''}" ${activePage === 'books' ? 'aria-current="page"' : ''}>Browse Books</a>
  `;

  if (!user) {
    navLinks += `
      <a href="/login.html" class="${activePage === 'login' ? 'active' : ''}" ${activePage === 'login' ? 'aria-current="page"' : ''}>Login</a>
      <a href="/register.html" class="${activePage === 'register' ? 'active' : ''}" ${activePage === 'register' ? 'aria-current="page"' : ''}>Register</a>
    `;
  } else if (user.role === 'admin') {
    navLinks += `
      <a href="/admin-dashboard.html" class="${activePage === 'admin-dashboard' ? 'active' : ''}" ${activePage === 'admin-dashboard' ? 'aria-current="page"' : ''}>Admin Dashboard</a>
      <a href="/admin/manage-books.html" class="${activePage.startsWith('admin-') && activePage !== 'admin-dashboard' ? 'active' : ''}">Manage Library</a>
      <a href="/profile.html" class="${activePage === 'profile' ? 'active' : ''}" ${activePage === 'profile' ? 'aria-current="page"' : ''}>Profile</a>
      <button type="button" class="nav-btn" id="logoutBtn">Logout (${escapeHtml(user.full_name.split(' ')[0])})</button>
    `;
  } else {
    navLinks += `
      <a href="/user-dashboard.html" class="${activePage === 'user-dashboard' ? 'active' : ''}" ${activePage === 'user-dashboard' ? 'aria-current="page"' : ''}>My Dashboard</a>
      <a href="/profile.html" class="${activePage === 'profile' ? 'active' : ''}" ${activePage === 'profile' ? 'aria-current="page"' : ''}>Profile</a>
      <button type="button" class="nav-btn" id="logoutBtn">Logout (${escapeHtml(user.full_name.split(' ')[0])})</button>
    `;
  }

  header.innerHTML = `
    <div class="header-inner">
      <a href="/index.html" class="brand">
        <span class="brand-title">BIM Digital Library</span>
        <span class="brand-subtitle">Library Management System &middot; Tribhuvan University</span>
      </a>
      <button type="button" class="nav-toggle" id="navToggle" aria-expanded="false" aria-controls="mainNav">Menu</button>
      <nav class="main-nav" id="mainNav" aria-label="Main navigation">
        ${navLinks}
      </nav>
    </div>
  `;

  const toggleBtn = document.getElementById('navToggle');
  const mainNav = document.getElementById('mainNav');
  if (toggleBtn && mainNav) {
    toggleBtn.addEventListener('click', () => {
      const isOpen = mainNav.classList.toggle('open');
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
    });
  }

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', logoutUser);
  }
}

function renderAdminSubnav(activeTab = '') {
  const container = document.getElementById('adminSubnav');
  if (!container) return;

  const links = [
    { href: '/admin-dashboard.html', id: 'admin-dashboard', label: 'Dashboard' },
    { href: '/admin/manage-books.html', id: 'admin-books', label: 'Books' },
    { href: '/admin/manage-authors.html', id: 'admin-authors', label: 'Authors' },
    { href: '/admin/manage-categories.html', id: 'admin-categories', label: 'Categories' },
    { href: '/admin/manage-users.html', id: 'admin-users', label: 'Users' },
    { href: '/admin/issue-book.html', id: 'admin-issue', label: 'Issue Book' },
    { href: '/admin/return-book.html', id: 'admin-return', label: 'Return Book' },
    { href: '/admin/overdue-books.html', id: 'admin-overdue', label: 'Overdue' },
    { href: '/admin/reports.html', id: 'admin-reports', label: 'Reports & Settings' },
  ];

  container.innerHTML = `
    <div class="admin-subnav-inner">
      ${links
        .map(
          (item) =>
            `<a href="${item.href}" class="${activeTab === item.id ? 'active' : ''}">${item.label}</a>`
        )
        .join('')}
    </div>
  `;
}

function renderFooter() {
  const footer = document.getElementById('siteFooter');
  if (!footer) return;
  footer.innerHTML = `
    Library Management System &middot; BIM Sixth Semester Project (2026) &middot; Tribhuvan University
  `;
}

async function initPageAuth({ requireAuth = false, requiredRole = null, activePage = '' } = {}) {
  const user = await getCurrentUser();

  if (requireAuth && !user) {
    window.location.href = '/login.html';
    return null;
  }

  if (requiredRole && user && user.role !== requiredRole) {
    window.location.href = '/unauthorized.html';
    return null;
  }

  renderHeader(user, activePage);
  if (user && user.role === 'admin' && activePage.startsWith('admin-')) {
    renderAdminSubnav(activePage);
  }
  renderFooter();
  return user;
}
