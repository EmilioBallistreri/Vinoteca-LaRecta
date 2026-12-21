import { api } from './api.js';

const USER_STORAGE_KEY = 'vlr_user';

export const auth = {
  currentUser: null,

  init() {
    try {
      const stored = localStorage.getItem(USER_STORAGE_KEY);
      this.currentUser = stored ? JSON.parse(stored) : null;
    } catch {
      this.currentUser = null;
    }
    this.updateUI();
  },

  getUser() {
    return this.currentUser;
  },

  isAdmin() {
    return this.currentUser && (
      this.currentUser.role === 'superadministrador' ||
      this.currentUser.role === 'administrador'
    );
  },

  isSuperAdmin() {
    return this.currentUser && this.currentUser.role === 'superadministrador';
  },

  setUser(user) {
    this.currentUser = user;
    if (user) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
    this.updateUI();
    window.dispatchEvent(new CustomEvent('vlr:auth-changed', { detail: { user } }));
  },

  logout() {
    this.setUser(null);
    try {
      localStorage.removeItem('vlr_guest_customer');
    } catch (e) {}
    window.location.reload();
  },

  updateHeaderUI() {
    this.updateUI();
  },

  updateUI() {
    const userContainer = document.getElementById('navUserContainer');
    const mobileAccountSlot = document.getElementById('mobileMenuAccountSlot');
    if (mobileAccountSlot) {
      if (!this.currentUser) {
        mobileAccountSlot.innerHTML = `
          <button type="button" id="mobileMenuAuthBtn" class="mobile-account-btn">
            👤 Mis Datos / Identificarme
          </button>
        `;
        document.getElementById('mobileMenuAuthBtn')?.addEventListener('click', () => {
          document.getElementById('mobileMenuDrawer')?.classList.remove('active');
          document.body.style.overflow = '';
          auth.openModal('login');
        });
      } else {
        const firstName = (this.currentUser.name || 'Cliente').trim().split(' ')[0];
        mobileAccountSlot.innerHTML = `
          <div class="mobile-account-summary">
            <span class="mobile-account-name">👤 Hola, <strong>${firstName}</strong></span>
            <div class="mobile-account-actions">
              <button type="button" id="mobileMenuOrdersBtn" class="mobile-account-mini-btn">📋 Mis Pedidos</button>
              <button type="button" id="mobileMenuLogoutBtn" class="mobile-account-mini-btn logout">Salir</button>
            </div>
          </div>
        `;
        document.getElementById('mobileMenuOrdersBtn')?.addEventListener('click', () => {
          document.getElementById('mobileMenuDrawer')?.classList.remove('active');
          document.body.style.overflow = '';
          window.dispatchEvent(new CustomEvent('vlr:view-orders', { detail: { user: this.currentUser, email: this.currentUser.email } }));
        });
        document.getElementById('mobileMenuLogoutBtn')?.addEventListener('click', () => auth.logout());
      }
    }

    if (!userContainer) return;

    if (!this.currentUser) {
      userContainer.innerHTML = `
        <button id="openRegisterBtn" class="nav-btn register-nav-btn" aria-label="Mi Cuenta o Identificarse" title="Mi Cuenta / Identificarse">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
          </svg>
          <span class="btn-text">Mi Cuenta</span>
        </button>
      `;
      const regBtn = document.getElementById('openRegisterBtn');
      if (regBtn) regBtn.onclick = () => auth.openModal('login');
    } else {
      const isAdmin = this.isAdmin();
      const firstName = (this.currentUser.name || 'Usuario').trim().split(' ')[0];
      const roleLabel = isAdmin ? 'Administrador' : 'Cliente';
      const shortRoleLabel = isAdmin ? 'Admin' : 'Cliente';
      userContainer.innerHTML = `
        
        <div class="user-menu-dropdown">
          <button id="userDropdownTrigger" class="nav-btn user-btn ${isAdmin ? 'admin-highlight-btn' : ''}" title="Cuenta: ${this.currentUser.name} (${roleLabel})">
            <span class="user-avatar-badge ${isAdmin ? 'admin-badge' : ''}">${firstName.charAt(0).toUpperCase()}</span>
            <span class="user-name-label">${firstName}</span>
            <span class="user-role-pill ${isAdmin ? 'admin-role' : 'client-role'}">${shortRoleLabel}</span>
            <svg class="user-chevron-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </button>
          <div id="userDropdownContent" class="dropdown-content">
            <div class="dropdown-header">
              <span class="dropdown-user-fullname">${this.currentUser.name}</span>
              ${isAdmin ? `
                <span class="dropdown-user-email">${this.currentUser.email}</span>
              ` : `
                <span class="dropdown-user-phone">${this.currentUser.phone ? `Tel: ${this.currentUser.phone}` : ''}${this.currentUser.dni ? ` • DNI: ${this.currentUser.dni}` : ''}</span>
              `}
              <span class="dropdown-user-role ${this.currentUser.role}">Rol asignado: ${roleLabel}</span>
            </div>
            ${isAdmin ? `
              <a href="/admin.html" class="dropdown-item gold-highlight" style="background: rgba(197, 160, 89, 0.15); border-left: 3px solid var(--gold-light);">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                </svg>
                <strong>Ir al Panel de Administración &rarr;</strong>
              </a>
            ` : ''}
            <button id="viewOrdersBtn" class="dropdown-item">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
                <line x1="8" y1="21" x2="16" y2="21"></line>
                <line x1="12" y1="17" x2="12" y2="21"></line>
              </svg>
              Mis Pedidos
            </button>
            <div class="dropdown-divider"></div>
            <button id="logoutBtn" class="dropdown-item logout">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                <polyline points="16 17 21 12 16 7"></polyline>
                <line x1="21" y1="12" x2="9" y2="12"></line>
              </svg>
              Cerrar Sesión
            </button>
          </div>
        </div>
      `;

      const trigger = document.getElementById('userDropdownTrigger');
      const menu = document.getElementById('userDropdownContent');
      if (trigger && menu) {
        trigger.onclick = (e) => {
          e.stopPropagation();
          menu.classList.toggle('active');
        };
        document.addEventListener('click', () => menu.classList.remove('active'));
      }

      const logoutBtn = document.getElementById('logoutBtn');
      if (logoutBtn) logoutBtn.onclick = () => auth.logout();

      const viewOrdersBtn = document.getElementById('viewOrdersBtn');
      if (viewOrdersBtn) {
        viewOrdersBtn.onclick = () => {
          window.dispatchEvent(new CustomEvent('vlr:view-orders', { detail: { user: this.currentUser, email: this.currentUser.email } }));
        };
      }
    }
  },

  openModal(initialTab = 'login') {
    const modal = document.getElementById('authModal');
    if (!modal) return;
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
    this.switchTab(initialTab);
  },

  closeModal() {
    const modal = document.getElementById('authModal');
    if (modal) modal.classList.remove('active');
    document.body.style.overflow = '';
  },

  switchTab(tab) {
    const tabLogin = document.getElementById('tabLoginBtn');
    const tabRegister = document.getElementById('tabRegisterBtn');
    const formLogin = document.getElementById('loginForm');
    const formRegister = document.getElementById('registerForm');
    const authError = document.getElementById('authError');
    if (authError) authError.textContent = '';

    // Si el modal es de formulario único (simplificado), no alternar pestañas
    if (!tabRegister || !formRegister) {
      if (formLogin) formLogin.style.display = 'block';
      return;
    }

    if (tab === 'login') {
      tabLogin?.classList.add('active');
      tabRegister?.classList.remove('active');
      if (formLogin) formLogin.style.display = 'block';
      if (formRegister) formRegister.style.display = 'none';
    } else {
      tabLogin?.classList.remove('active');
      tabRegister?.classList.add('active');
      if (formLogin) formLogin.style.display = 'none';
      if (formRegister) formRegister.style.display = 'block';
    }
  }
};
