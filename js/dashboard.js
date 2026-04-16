import { FULL_API_URL } from "./config.js";

document.addEventListener("DOMContentLoaded", async () => {
  // 1. Auth Check
  const token = localStorage.getItem("access_token");

  if (!token) {
    window.location.href = "index.html";
    return;
  }

  try {
    // 2. Fetch User Profile
    const response = await fetch(`${FULL_API_URL}/users/mi-usuario`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    if (response.status === 401 || response.status === 403) {
      // Token expirado o inválido - hacer logout
      logout();
      return;
    }

    if (!response.ok) {
      throw new Error("Token inválido o expirado");
    }

    const user = await response.json();

    // 3. Render UI based on User Data
    renderUserProfile(user);
    renderRoleBasedUI(user.role);
  } catch (error) {
    console.error("Error de sesión:", error);
    // Mantener al usuario aquí, mostrar error y dejar que manualmente haga logout
    const errDiv = document.createElement("div");
    errDiv.style.cssText = "position:fixed;bottom:20px;right:20px;background:#fee2e2;border:1px solid #ef4444;padding:1rem;border-radius:8px;z-index:9999;";
    errDiv.innerHTML = `<strong>Error:</strong> ${error.message}<br><button onclick="this.parentElement.remove()">Cerrar</button>`;
    document.body.appendChild(errDiv);
  }

  // 4. Logout Handler
  document.getElementById("logoutBtn")?.addEventListener("click", logout);
  document.getElementById("logoutBtnTop")?.addEventListener("click", logout);

  // 5. Navigation Handler
  document.querySelectorAll(".nav-item").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();

      // Remove active class from all
      document
        .querySelectorAll(".nav-item")
        .forEach((el) => el.classList.remove("active"));

      // Add active to clicked
      e.currentTarget.classList.add("active");

      // Load Section
      const section = e.currentTarget.dataset.section;
      loadSection(section);
    });
  });
});

function renderUserProfile(user) {
  window.currentUser = user; // Save globally for role checks
  
  // Welcome section
  const welcomeNameEl = document.getElementById("welcomeName");
  if (welcomeNameEl) {
    const firstName = user.full_name ? user.full_name.split(" ")[0] : user.username;
    welcomeNameEl.innerText = firstName;
  }

  const statRoleEl = document.getElementById("statRole");
  if (statRoleEl) {
    statRoleEl.innerText = translateRole(user.role);
  }
  
  const statTenantEl = document.getElementById("statTenant");
  if (statTenantEl) {
    statTenantEl.innerText = user.tenant_name || "Empresa";
  }
  // Assuming backend returns tenant info or we fetch it separately. For now, simple logic:
  document.getElementById("statTenant").innerText =
    user.role === "ADMIN" ? "Plataforma" : "Mi Empresa";
}

function renderRoleBasedUI(role) {
  // Ocultar todo primero
  document
    .querySelectorAll(".nav-section")
    .forEach((el) => el.classList.add("hidden"));

  const cleanRole = role.toUpperCase();
  if (cleanRole === "ADMIN") {
    document.getElementById("nav-admin").classList.remove("hidden");
    checkPendingPaymentsBadge(); // Init badge on load
    checkNotificationsBadge();   // Init notifications badge
  } else if (cleanRole === "COMPANY") {
    document.getElementById("nav-company").classList.remove("hidden");
    checkNotificationsBadge();   // Init notifications badge
  } else if (cleanRole === "EMPLOYEE") {
    document.getElementById("nav-employee").classList.remove("hidden");
  }
}

function translateRole(role) {
  const map = {
    ADMIN: "Administrador",
    COMPANY: "Dueño de Empresa",
    EMPLOYEE: "Empleado",
  };
  return map[role.toUpperCase()] || role;
}

function logout() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("token_type");
  window.location.href = "index.html";
}

/* --- Navigation & Dynamic Content --- */

async function loadSection(section) {
  const contentDiv = document.getElementById("dynamic-content");
  const welcomePanel = document.getElementById("welcome-panel");
  const pageTitle = document.getElementById("pageTitle");

  // Clear previous dynamic content
  contentDiv.innerHTML = "";

  if (section === "welcome") {
    welcomePanel.style.display = "block";
    pageTitle.innerText = "Bienvenido";
    return;
  } else {
    welcomePanel.style.display = "none";
  }

  // Router Switch
  switch (section) {
    // ADMIN Sections
    case "tenants":
      pageTitle.innerText = "Gestión de Empresas";
      await fetchTenants(contentDiv);
      break;
    case "users":
      pageTitle.innerText = "Gestión de Usuarios";
      await fetchUsers(contentDiv);
      break;
    case "payments":
      pageTitle.innerText = "Pagos & Suscripciones";
      await fetchPayments(contentDiv);
      break;
    case "notifications":
      pageTitle.innerText = "Notificaciones";
      await fetchNotifications(contentDiv);
      break;

    // Company Sections
    case "employees":
      pageTitle.innerText = "Gestión de Empleados";
      await fetchUsers(contentDiv);
      break;
    case "subscription":
      pageTitle.innerText = "Mi Suscripción y Pagos";
      await fetchMyPayments(contentDiv);
      break;
    case "suppliers":
      pageTitle.innerText = "Gestión de Proveedores";
      await fetchSuppliers(contentDiv);
      break;
    case "products":
      pageTitle.innerText = "Gestión de Productos";
      // Preload suppliers for product modal
      if (!window.suppliersData) {
        try {
          const token = localStorage.getItem("access_token");
          const res = await fetch(`${FULL_API_URL}/suppliers/`, { headers: { Authorization: `Bearer ${token}` } });
          if (res.ok) window.suppliersData = await res.json();
        } catch(e) { console.error(e); }
      }
      await fetchProducts(contentDiv);
      break;
    case "stock":
      pageTitle.innerText = "Consulta de Stock";
      await fetchProducts(contentDiv);
      break;
    case "inventory":
      pageTitle.innerText = "Inventario";
      // Preload products
      if (!window.productsData) {
        try {
          const token = localStorage.getItem("access_token");
          const res = await fetch(`${FULL_API_URL}/products/`, { headers: { Authorization: `Bearer ${token}` } });
          if (res.ok) window.productsData = await res.json();
        } catch(e) { console.error(e); }
      }
      await fetchInventory(contentDiv);
      break;
    case "requests":
      pageTitle.innerText = "Solicitudes de Insumos";
      await fetchRequests(contentDiv);
      break;
    case "transforms":
      pageTitle.innerText = "Producción";
      // Preload products for transform modal
      if (!window.productsData) {
        try {
          const token = localStorage.getItem("access_token");
          const res = await fetch(`${FULL_API_URL}/products/`, { headers: { Authorization: `Bearer ${token}` } });
          if (res.ok) window.productsData = await res.json();
        } catch(e) { console.error(e); }
      }
      await fetchTransforms(contentDiv);
      break;
    case "orders":
      pageTitle.innerText = "Órdenes de Compra";
      // Preload data for orders modal
      if (!window.productsData) {
        try {
          const token = localStorage.getItem("access_token");
          const res = await fetch(`${FULL_API_URL}/products/`, { headers: { Authorization: `Bearer ${token}` } });
          if (res.ok) window.productsData = await res.json();
        } catch(e) { console.error(e); }
      }
      if (!window.suppliersData) {
        try {
          const token = localStorage.getItem("access_token");
          const res = await fetch(`${FULL_API_URL}/suppliers/`, { headers: { Authorization: `Bearer ${token}` } });
          if (res.ok) window.suppliersData = await res.json();
        } catch(e) { console.error(e); }
      }
      await fetchOrders(contentDiv);
      break;
    case "sales-channels":
      pageTitle.innerText = "Canales de Venta";
      await fetchSalesChannels(contentDiv);
      break;
    case "channel-prices":
      pageTitle.innerText = "Precios por Canal";
      await fetchChannelPrices(contentDiv);
      break;
case "sales":
      pageTitle.innerText = "Ventas";
      await fetchClientOrders(contentDiv);
      break;
case "purchase-orders":
      pageTitle.innerText = "Órdenes de Compra";
      await fetchPurchaseOrders(contentDiv);
      break;
               
    default:
      pageTitle.innerText = "En construcción";
      contentDiv.innerHTML = `<div class="empty-state"><p>La sección <strong>${section}</strong> está en desarrollo.</p></div>`;
  }
}

/* --- API Fetchers --- */

async function fetchTenants(container) {
  container.innerHTML =
    '<div class="loading-spinner"><i class="ph ph-spinner ph-spin"></i> Cargando empresas...</div>';
  try {
    const token = localStorage.getItem("access_token");
    // Removed pagination params as backend doesn't support them yet
    const response = await fetch(`${FULL_API_URL}/tenants/`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(
        errData.detail || `Error ${response.status}: ${response.statusText}`,
      );
    }

    const tenants = await response.json();

    // Store tenants for filtering
    window.tenantsData = tenants;

    // Always show the button at the top right
    let html = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
                <input type="text" id="searchTenantName" placeholder="Buscar empresa por nombre..." style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px; flex: 1; max-width: 300px;">
                <button class="btn-primary" onclick="openCreateTenantModal()" style="width: auto; padding: 0.5rem 1rem; font-size: 0.9rem;">
                    <i class="ph ph-plus"></i> Crear Tenant
                </button>
            </div>
        `;

    if (tenants.length === 0) {
      html += `
                <div class="empty-state">
                    <i class="ph ph-buildings"></i>
                    <p>No hay Tenants registradas.</p>
                </div>`;
    } else {
      html += '<div class="cards-grid" id="tenantsGrid">';

      tenants.forEach((t) => {
        const statusClass = t.is_active ? "status-active" : "status-inactive";
        const statusText = t.is_active ? "Activa" : "Inactiva";
        const planName = t.plan_type.replace(/_/g, " "); // Clean up enum string

        html += `
                    <div class="card tenant-card" onclick="openTenantDetailsModal('${t.id}')">
                        <div class="card-header">
                            <div class="card-icon">
                                <i class="ph ph-buildings"></i>
                            </div>
                            <div class="status-indicator ${statusClass}">
                                <span class="status-dot"></span>
                                ${statusText}
                            </div>
                        </div>
                        
                        <div class="card-body">
                            <h3 class="card-title" style="margin-bottom: 0;">${t.name}</h3>
                        </div>
                    </div>
                `;
      });

      html += "</div>"; // Close grid
    }

    container.innerHTML = html;

    // Setup search listener
    setupTenantSearch();
  } catch (e) {
    console.error("Fetch Error:", e);
    container.innerHTML = `
            <div class="error-state">
                <i class="ph ph-warning-circle"></i>
                <p>Error al cargar empresas: ${e.message}</p>
                <button class="btn-secondary" onclick="loadSection('tenants')">Reintentar</button>
            </div>`;
  }
}

function setupTenantSearch() {
  const searchInput = document.getElementById("searchTenantName");
  if (!searchInput) return;

  searchInput.addEventListener("input", (e) => {
    const searchText = e.target.value.toLowerCase();
    const grid = document.getElementById("tenantsGrid");

    if (!grid) return;

    // Filter tenants
    const filtered = window.tenantsData.filter((t) =>
      t.name.toLowerCase().includes(searchText),
    );

    // Render filtered results
    if (filtered.length === 0) {
      grid.innerHTML =
        '<div class="empty-state" style="grid-column: 1/-1;"><p>No se encontraron empresas.</p></div>';
      return;
    }

    let html = "";
    filtered.forEach((t) => {
      const statusClass = t.is_active ? "status-active" : "status-inactive";
      const statusText = t.is_active ? "Activa" : "Inactiva";

      html += `
                <div class="card tenant-card" onclick="openTenantDetailsModal('${t.id}')">
                    <div class="card-header">
                        <div class="card-icon">
                            <i class="ph ph-buildings"></i>
                        </div>
                        <div class="status-indicator ${statusClass}">
                            <span class="status-dot"></span>
                            ${statusText}
                        </div>
                    </div>
                    
                    <div class="card-body">
                        <h3 class="card-title" style="margin-bottom: 0;">${t.name}</h3>
                    </div>
                </div>
            `;
    });
    grid.innerHTML = html;
  });
}

async function fetchUsers(container) {
  container.innerHTML =
    '<div class="loading-spinner"><i class="ph ph-spinner ph-spin"></i> Cargando usuarios...</div>';
  try {
    const token = localStorage.getItem("access_token");
    const response = await fetch(`${FULL_API_URL}/users/`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      throw new Error(`Error ${response.status}: ${response.statusText}`);
    }

const users = await response.json();
    console.log("Users fetched:", users.length, "users");

if (users.length === 0) {
      container.innerHTML = "<p>No hay usuarios registrados.</p>";
      return;
    }

    console.log("First user:", users[0]);

    // Store users for filtering
    window.usersData = users;

    const isCompany = window.currentUser?.role === "COMPANY";
    console.log("Current user role:", window.currentUser?.role, "isCompany:", isCompany);

    let html = `
            <div style="margin-bottom: 1.5rem;">
                <div style="display: grid; grid-template-columns: ${isCompany ? "1fr 1fr auto" : "1fr 1fr 1fr auto"}; gap: 1rem; margin-bottom: 1rem;">
                    <input type="text" id="searchUserName" placeholder="Buscar por nombre..." style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
                    <select id="filterUserRole" style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px; ${isCompany ? "display:none" : ""}">
                        <option value="" selected>Todos los roles</option>
                        <option value="ADMIN">Administrador</option>
                        <option value="COMPANY">Dueño de Empresa</option>
                        <option value="EMPLOYEE">Empleado</option>
                    </select>
                    <select id="filterUserStatus" style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
                        <option value="all" selected>Todos</option>
                        <option value="active">Activo</option>
                        <option value="inactive">Inactivo</option>
                    </select>
                    <button id="btnCreateUser" class="btn btn-primary" style="width: auto; padding: 0.5rem 1rem; font-size: 0.9rem;">
                        <i class="ph ph-plus"></i> Nuevo Usuario
                    </button>
                </div>
            </div>

            <div class="table-container card">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Usuario</th>
                            <th>Nombre</th>
                            ${!isCompany ? "<th>Rol</th>" : ""}
                            ${!isCompany ? "<th>Empresa</th>" : ""}
                            <th>Estado</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody id="usersTableBody">
        `;

    html += "</tbody></table></div>";
    container.innerHTML = html;

    renderUsersTable(users);

    // Setup event listeners
    setupUserFilters();
    setupCreateUserButton();
  } catch (e) {
    console.error("Fetch Error:", e);
    container.innerHTML = `<p class="error">Error: ${e.message}</p>`;
  }
}

function renderUsersTable(users) {
  console.log("renderUsersTable called with", users?.length, "users");
  const tbody = document.getElementById("usersTableBody");
  console.log("tbody found:", !!tbody);
  if (!tbody) {
    console.error("tbody not found!");
    return;
  }

  const isCompany = window.currentUser?.role === "COMPANY";

  let html = "";
  users.forEach((u) => {
    html += `
            <tr>
                <td>
                    <div class="user-cell">
                        <div class="avatar-sm">${(u.full_name || "U").charAt(0)}</div>
                        <div>
                            <span class="username">${u.username}</span>
                        </div>
                    </div>
                </td>
                <td>${u.full_name}</td>
                ${!isCompany ? `<td><span class="badge badge-role">${translateRole(u.role)}</span></td>` : ""}
                ${!isCompany ? `<td>${u.tenant_name || "-"}</td>` : ""}
                <td>
                    <span class="status-badge ${u.is_active ? "active" : "inactive"}">
                        ${u.is_active ? "Activo" : "Inactivo"}
                    </span>
                </td>
                <td>
                    <button class="btn-icon-sm" onclick="openUserDetailsModal('${u.id}')" title="Editar"><i class="ph ph-pencil-simple"></i></button>
                    <button class="btn-icon-sm" onclick="toggleUserStatus('${u.id}', ${u.is_active})" title="${u.is_active ? "Desactivar" : "Activar"}"><i class="ph ph-${u.is_active ? "pause" : "play"}"></i></button>
                    <button class="btn-icon-sm btn-danger" onclick="deleteUser('${u.id}')" title="Eliminar"><i class="ph ph-trash"></i></button>
                </td>
            </tr>
        `;
  });
  tbody.innerHTML = html;
}

function setupUserFilters() {
  const searchInput = document.getElementById("searchUserName");
  const roleFilter = document.getElementById("filterUserRole");
  const statusFilter = document.getElementById("filterUserStatus");

  const applyFilters = () => {
    const searchText = searchInput.value.toLowerCase();
    const selectedRole = roleFilter.value;
    const selectedStatus = statusFilter.value;

    const filtered = window.usersData.filter((u) => {
      const matchName =
        u.full_name && u.full_name.toLowerCase().includes(searchText) ||
        u.username.toLowerCase().includes(searchText);
      const matchRole = !selectedRole || u.role === selectedRole;
      const matchStatus =
        !selectedStatus ||
        selectedStatus === "all" ||
        (selectedStatus === "active" ? u.is_active : !u.is_active);
      return matchName && matchRole && matchStatus;
    });

    renderUsersTable(filtered);
  };

  if (searchInput) searchInput.addEventListener("input", applyFilters);
  if (roleFilter) roleFilter.addEventListener("change", applyFilters);
  if (statusFilter) statusFilter.addEventListener("change", applyFilters);
}

function setupCreateUserButton() {
  const btnCreate = document.getElementById("btnCreateUser");
  if (btnCreate) {
    btnCreate.addEventListener("click", openCreateUserModal);
  }
}

async function fetchPayments(container) {
  container.innerHTML =
    '<div class="loading-spinner"><i class="ph ph-spinner ph-spin"></i> Cargando pagos...</div>';
  try {
    const token = localStorage.getItem("access_token");

    // Ensure we have tenants data for mapping names
    if (!window.tenantsData) {
      const tRes = await fetch(`${FULL_API_URL}/tenants/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (tRes.ok) {
        window.tenantsData = await tRes.json();
      }
    }

    const response = await fetch(`${FULL_API_URL}/payments/pagos`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      if (response.status === 403) {
        container.innerHTML = `<div class="error-state"><p>No tienes permisos para ver pagos.</p></div>`;
        return;
      }
      throw new Error(`Error ${response.status}: ${response.statusText}`);
    }

    let payments = await response.json();

    // Sort Newest First
    payments.sort(
      (a, b) => new Date(b.payment_period) - new Date(a.payment_period),
    );

    window.paymentsData = payments;

    // --- Badge Logic ---
    const pendingCount = payments.filter(p => p.status === 'PENDING').length;
    const badgeElement = document.getElementById('sidebarPaymentsBadge');
    if (badgeElement) {
        if (pendingCount > 0) {
            badgeElement.classList.remove('hidden');
        } else {
            badgeElement.classList.add('hidden');
        }
    }
    // -------------------

    // Render Structure
    const isAdmin = window.currentUser && window.currentUser.role === 'ADMIN';
    
    let html = `
            <div style="margin-bottom: 2rem;">
                <!-- Filters -->
                <div style="display: grid; grid-template-columns: 1fr 1fr 1fr auto; gap: 1rem; margin-bottom: 1rem;">
                     ${isAdmin ? `
                     <select id="filterPaymentTenant" style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
                        <option value="" selected>Todas las empresas</option>
                        ${window.tenantsData ? window.tenantsData.map((t) => `<option value="${t.id}">${t.name}</option>`).join("") : ""}
                    </select>
                     ` : ''}

                    <select id="filterPaymentStatus" style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
                        <option value="" selected>Todos los estados</option>
                        <option value="PENDING">Pendiente</option>
                        <option value="APPROVED">Aprobado</option>
                        <option value="REJECTED">Rechazado</option>
                        <option value="CANCELED">Cancelado</option>
                    </select>
                    
                    <input type="month" id="filterPaymentPeriod" style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
                    
                    <button class="btn btn-secondary" onclick="exportPayments()" title="Exportar a CSV">
                        <i class="ph ph-export"></i> Exportar
                    </button>
                </div>

                <div class="table-container card">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Fecha Pago</th>
                                ${isAdmin ? '<th>Empresa</th>' : ''} 
                                <th>Periodo</th>
                                <th>Monto</th>
                                <th>Tipo</th>
                                <th>Comprobante</th>
                                <th>Estado</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody id="paymentsTableBody">
                            <!-- Rendered by JS -->
                        </tbody>
                    </table>
                </div>
            </div>
        `;

    container.innerHTML = html;
    renderPaymentsTable(payments);
    setupPaymentFilters();
  } catch (e) {
    console.error("Fetch Payments Error:", e);
    container.innerHTML = `<div class="error-state"><p>Error al cargar pagos: ${e.message}</p></div>`;
  }
}

function renderPaymentsTable(payments) {
  const tbody = document.getElementById("paymentsTableBody");
  if (!tbody) return;

  if (payments.length === 0) {
    // Find correct colspan dynamically or hardcode
    const isAdmin = window.currentUser && window.currentUser.role === 'ADMIN';
    const cols = isAdmin ? 8 : 7;
    tbody.innerHTML =
      `<tr><td colspan="${cols}" style="text-align:center; padding: 2rem;">No hay pagos registrados.</td></tr>`;
    return;
  }

  let html = "";
  const isAdmin = window.currentUser && window.currentUser.role === 'ADMIN';

  payments.forEach((p) => {
    const tenantName = window.tenantsData
      ? window.tenantsData.find((t) => t.id === p.tenant_id)?.name ||
        "Desconocida"
      : p.tenant_id;

    const dateObj = new Date(p.payment_date);
    const dateStr = dateObj.toLocaleDateString();

    const periodObj = new Date(p.payment_period);
    const periodStr = periodObj.toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
    });

    const statusColors = {
      PENDING: "#f59f00",       // Amber
      APPROVED: "#2fb344",      // Green (Standard Success)
      REJECTED: "#d63939",      // Red (Standard Danger)
      CANCELED: "#ff5722",      // Red-Orange
    };
    
    // Fallback for null/undefined/empty status
    const rawStatus = p.status || "UNKNOWN";

    const statusLabel =
      {
        PENDING: "Pendiente",
        APPROVED: "Aprobado",
        REJECTED: "Rechazado",
        CANCELED: "Cancelado",
        UNKNOWN: "Sin Estado"
      }[rawStatus] || rawStatus;

    html += `
            <tr>
                <td>${dateStr}</td>
                ${isAdmin ? `<td><strong>${tenantName}</strong></td>` : ''}
                <td>${periodStr}</td>
                <td>$${p.amount.toFixed(2)}</td>
                <td>${p.type.replace("_", " ")}</td>
                <td>
                    ${p.proof_url ? `<a href="${p.proof_url}" target="_blank" style="color:var(--color-primary);" title="Ver Comprobante"><i class="ph ph-receipt" style="font-size: 1.5rem;"></i></a>` : "-"}
                </td>
                <td>
                    <span class="status-badge" style="background-color: ${statusColors[rawStatus] || "#999"}; color: white;">
                        ${statusLabel}
                    </span>
                </td>
                <td>
                    ${
                      p.status === "PENDING"
                        ? `
                        <button class="btn-icon-sm" onclick="verifyPayment('${p.id}', 'APPROVED')" title="Aprobar"><i class="ph ph-check" style="color:green;"></i></button>
                        <button class="btn-icon-sm" onclick="verifyPayment('${p.id}', 'REJECTED')" title="Rechazar"><i class="ph ph-x" style="color:red;"></i></button>
                    `
                        : ""
                    }
                </td>
            </tr>
        `;
  });
  tbody.innerHTML = html;
}

function setupPaymentFilters() {
  const tFilter = document.getElementById("filterPaymentTenant");
  const sFilter = document.getElementById("filterPaymentStatus");
  const pFilter = document.getElementById("filterPaymentPeriod");

  const filterFn = () => {
    let filtered = window.paymentsData || [];

    if (tFilter && tFilter.value) {
      filtered = filtered.filter((p) => p.tenant_id === tFilter.value);
    }
    if (sFilter && sFilter.value) {
      filtered = filtered.filter((p) => p.status === sFilter.value);
    }
    if (pFilter && pFilter.value) {
      filtered = filtered.filter((p) =>
        p.payment_period.startsWith(pFilter.value),
      );
    }

    // Store filtered data for export
    window.filteredPayments = filtered;
    renderPaymentsTable(filtered);
  };

  if (tFilter) tFilter.onchange = filterFn;
  if (sFilter) sFilter.onchange = filterFn;
  if (pFilter) pFilter.onchange = filterFn;

  // Init filtered data
  window.filteredPayments = window.paymentsData;
}

function exportPayments() {
  const dataToExport = window.filteredPayments || window.paymentsData;
  if (!dataToExport || dataToExport.length === 0) {
    showToast("No hay datos para exportar", "warning");
    return;
  }

  // CSV Header
  let csvContent = "data:text/csv;charset=utf-8,";
  csvContent +=
    "ID,Fecha Pago,Empresa,Periodo,Monto,Tipo,Estado,Comprobante URL\n";

  // CSV Rows
  dataToExport.forEach((p) => {
    const tenantName = window.tenantsData
      ? window.tenantsData.find((t) => t.id === p.tenant_id)?.name ||
        "Desconocida"
      : p.tenant_id;
    const dateStr = new Date(p.payment_date).toLocaleDateString();

    csvContent += `${p.id},${dateStr},"${tenantName}",${p.payment_period},${p.amount},${p.type},${p.status},${p.proof_url || ""}\n`;
  });

  // Download Trigger
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", "pagos_negociapp.csv");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/* --- Notifications Logic replaced by newer version below --- */

/* --- Modal & Form Logic --- */

function openModal() {
  document.getElementById("modalCreateTenant").classList.remove("hidden");
}

function closeModal() {
  document.getElementById("modalCreateTenant").classList.add("hidden");
  document.getElementById("formCreateTenant").reset();
}

// Bind Global Window Functions for inline onclicks
window.openCreateTenantModal = openModal;

// Event Listeners for Modal
document.addEventListener("DOMContentLoaded", () => {
  // Other init code...

  const modal = document.getElementById("modalCreateTenant");
  if (modal) {
    // Close on X
    modal
      .querySelector(".btn-close-modal")
      .addEventListener("click", closeModal);
    // Close on Cancel
    modal
      .querySelector(".btn-cancel-modal")
      .addEventListener("click", closeModal);
    // Close on Click Outside
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });

    // Form Submit
    document
      .getElementById("formCreateTenant")
      .addEventListener("submit", handleCreateTenant);
  }
});

/* --- Toast Notification Logic --- */
function showToast(message, type = "success") {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.innerText = message;

  container.appendChild(toast);

  // Trigger animation
  requestAnimationFrame(() => {
    toast.classList.add("show");
  });

  // Remove after 3 seconds (User asked for 1s but that's very short for reading,
  // I'll set it to 3s for better UX, or strictly 1s if they insist?
  // User asked "que dure 1 segundo". usage: setTimeout 1000)
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => {
      if (container.contains(toast)) {
        container.removeChild(toast);
      }
    }, 300); // Wait for transition out
  }, 1000); // 1 second duration as requested
}

async function handleCreateTenant(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button[type="submit"]');
  const originalText = btn.innerText;
  btn.disabled = true;
  btn.innerText = "Creando...";

  const formData = new FormData(e.target);

  // Construct Payload
  // Backend expects specific structure:
  // { "tenant_data": {...}, "company_role_data": {...} }

  const payload = {
    tenant_data: {
      name: formData.get("name"),
      contact_email: formData.get("contact_email"),
      contact_name: formData.get("contact_name"),
      phone_number: formData.get("phone_number_suffix")
        ? `+54 9 ${formData.get("phone_number_suffix")}`
        : null,
      plan_type: formData.get("plan_type"), // From Select Input
    },
    company_role_data: {
      username: formData.get("username"),
      full_name: formData.get("full_name"),
      password: formData.get("password"),
      tenant_id: "00000000-0000-0000-0000-000000000000", // Dummy UUID
    },
  };

  try {
    const token = localStorage.getItem("access_token");
    const response = await fetch(`${FULL_API_URL}/tenants/`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      // Improved error formatting
      let errorMsg = "Error al crear la empresa";
      if (errData.detail) {
        if (typeof errData.detail === "string") {
          errorMsg = errData.detail;
        } else if (Array.isArray(errData.detail)) {
          errorMsg = errData.detail
            .map((e) => `${e.loc.join(".")}: ${e.msg}`)
            .join("\n");
        } else {
          errorMsg = JSON.stringify(errData.detail);
        }
      }
      throw new Error(errorMsg);
    }

    const newTenant = await response.json();
    showToast(`Empresa "${newTenant.name}" creada exitosamente.`); // Toast instead of alert
    closeModal();

    // Refresh List
    const contentDiv = document.getElementById("dynamic-content");
    await fetchTenants(contentDiv);
  } catch (error) {
    console.error(error);
    showToast(error.message, "error"); // Toast for error too
  } finally {
    btn.disabled = false;
    btn.innerText = originalText;
  }
}

/* --- Tenant Details Modal Logic --- */

let currentTenantId = null; // Store ID for actions

async function openTenantDetailsModal(tenantId) {
  currentTenantId = tenantId;
  const modal = document.getElementById("modalTenantDetails");
  const modalContent = document.getElementById("tenantModalContent");

  modal.classList.remove("hidden");
  modalContent.innerHTML = '<p style="padding: 2rem;">Cargando datos...</p>';

  try {
    const token = localStorage.getItem("access_token");
    const response = await fetch(`${FULL_API_URL}/tenants/${tenantId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) throw new Error("Error al obtener detalles");

    const tenant = await response.json();

    // Plan Options
    const planOptions = [
      { value: "FREE_FOREVER", label: "Free Forever" },
      { value: "FREE_TRIAL_1_MONTH", label: "Prueba Gratis (1 Mes)" },
      { value: "PAID_MONTHLY", label: "Pago Mensual" },
      { value: "PAID_YEARLY", label: "Pago Anual" },
    ];

    const planSelectHtml = planOptions
      .map(
        (p) =>
          `<option value="${p.value}" ${tenant.plan_type === p.value ? "selected" : ""}>${p.label}</option>`,
      )
      .join("");

    // Render Full Vertical Layout
    modalContent.innerHTML = `
            <div class="tenant-modal-header">
                <button class="btn-close-modal-clean" id="btnCloseTenantModal">&times;</button>
            </div>
            
            <div class="tenant-modal-body">
                <div class="tenant-modal-layout">
                    <!-- 1. Form Section (Full Width) -->
                    <div class="tenant-form-col">
                        <form id="formTenantDetails" style="display:contents;">
                            <div class="tenant-field-row">
                                <label>Nombre de empresa</label>
                                <input type="text" name="name" value="${tenant.name}" disabled class="editable-input">
                            </div>
                            <div class="tenant-field-row">
                                <label>Contacto</label>
                                <input type="text" name="contact_name" value="${tenant.contact_name}" disabled class="editable-input">
                            </div>
                            <div class="tenant-field-row">
                                <label>Email de Contacto</label>
                                <input type="email" name="contact_email" value="${tenant.contact_email}" disabled class="editable-input">
                            </div>
                            <div class="tenant-field-row">
                                <label>Teléfono de Contacto</label>
                                <input type="tel" name="phone_number" value="${tenant.phone_number || ""}" disabled class="editable-input">
                            </div>
                            <div class="tenant-field-row">
                                <label>Plan:</label>
                                <select name="plan_type" disabled class="editable-input">
                                    ${planSelectHtml}
                                </select>
                            </div>
                            <div class="tenant-field-row">
                                <label>Fin de Suscripción:</label>
                                <input type="text" name="subscription_end" value="${tenant.subscription_end || "N/A"}" disabled class="editable-input">
                            </div>
                        </form>
                    </div>

                    <!-- 2. Users Section (Accordion Style) -->
                    <div class="users-section-bar" id="btnToggleUsers">
                        Ver Usuarios <i class="ph ph-caret-down"></i>
                    </div>
                    <div class="users-list-container hidden" id="tenantUsersList">
                        Cargando usuarios...
                    </div>

                    <!-- 3. Actions Footer (Bottom) -->
                    <div class="tenant-actions-footer">
                        <!-- Switch / Toggle -->
                        <div class="status-toggle-group">
                            <!-- Toggle buttons managed via JS styles -->
                             <div class="status-toggle-option" id="optActivo">Activo</div>
                             <div class="status-toggle-option" id="optInactivo">Inactivo</div>
                        </div>

                        <!-- Modify / Delete Buttons -->
                        <div class="action-buttons-group">
                            <button id="btnModifyTenant" class="btn btn-success">Modificar</button>
                            <button id="btnDeleteTenant" class="btn btn-danger-bright">Eliminar</button>
                        </div>
                    </div>

                </div>
            </div>
        `;

    // --- Logic Implementation ---

    // 1. Status Toggle Visuals
    const optActivo = document.getElementById("optActivo");
    const optInactivo = document.getElementById("optInactivo");

    const updateToggleVisuals = (isActive) => {
      if (isActive) {
        // Active State: "Activo" is Selected (Black), "Inactivo" is unselected (White)
        optActivo.classList.add("selected-black");
        optInactivo.classList.remove("selected-black");
      } else {
        // Inactive State: "Inactivo" is Selected (Black), "Activo" is unselected (White)
        optActivo.classList.remove("selected-black");
        optInactivo.classList.add("selected-black");
      }
    };
    updateToggleVisuals(tenant.is_active);

    // Bind Status Change
    window.handleStatusToggle = async (setActive) => {
      if (setActive === tenant.is_active) return; // No change

      const action = setActive ? "activar" : "desactivar";
      try {
        const res = await fetch(
          `${FULL_API_URL}/tenants/${action}/${tenantId}`,
          {
            method: "PATCH",
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        if (!res.ok) throw new Error("Error al cambiar estado");

        showToast(`Empresa ${setActive ? "activada" : "desactivada"}.`);
        // Reload modal to reflect new state
        openTenantDetailsModal(tenantId);
        // Refresh grid
        fetchTenants(document.getElementById("dynamic-content"));
      } catch (e) {
        showToast(e.message, "error");
      }
    };

    optActivo.onclick = () => window.handleStatusToggle(true);
    optInactivo.onclick = () => window.handleStatusToggle(false);

    // 2. Bind Close Event
    document.getElementById("btnCloseTenantModal").onclick = () => {
      modal.classList.add("hidden");
    };

    // 3. Setup Users List Toggle
    const usersListDiv = document.getElementById("tenantUsersList");
    document.getElementById("btnToggleUsers").onclick = () => {
      const isHidden = usersListDiv.classList.toggle("hidden");
      const icon = document.querySelector("#btnToggleUsers i");
      if (icon)
        icon.className = isHidden ? "ph ph-caret-down" : "ph ph-caret-up";

      if (!isHidden) {
        fetchTenantUsers(tenantId, usersListDiv);
      }
    };

    // 4. Setup Action Buttons
    setupDynamicActionButtons(tenantId, token);
  } catch (error) {
    console.error(error);
    modalContent.innerHTML = `<div class="error"><p>${error.message}</p><button class="btn-secondary" onclick="document.getElementById('modalTenantDetails').classList.add('hidden')">Cerrar</button></div>`;
  }
}

/* --- Setup Listeners for New Modal --- */
// Old listeners removed - handled dynamically in openTenantDetailsModal

// --- Moved Listeners Logic to centralized function to handle state reset ---

function setupDynamicActionButtons(tenantId, token) {
  const btnModify = document.getElementById("btnModifyTenant");
  const btnDelete = document.getElementById("btnDeleteTenant");
  let isEditing = false;

  // MODIFY / SAVE
  btnModify.onclick = async () => {
    const inputs = document.querySelectorAll(".editable-input");

    if (!isEditing) {
      // ENTER EDIT
      isEditing = true;
      inputs.forEach((input) => {
        input.disabled = false;
        input.style.backgroundColor = "white";
        input.style.borderColor = "var(--color-primary)";
      });
      btnModify.innerText = "Guardar";
    } else {
      // SAVE
      const form = document.getElementById("formTenantDetails");
      const formData = new FormData(form);
      const payload = {
        name: formData.get("name"),
        contact_name: formData.get("contact_name"),
        contact_email: formData.get("contact_email"),
        phone_number: formData.get("phone_number") || null,
        plan_type: formData.get("plan_type"), // New field
      };

      try {
        btnModify.innerText = "Guardando...";
        const res = await fetch(`${FULL_API_URL}/tenants/${tenantId}`, {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });

        if (!res.ok) throw new Error("Error al actualizar");

        showToast("Datos actualizados");
        openTenantDetailsModal(tenantId); // Reload
        fetchTenants(document.getElementById("dynamic-content"));
      } catch (e) {
        showToast(e.message, "error");
        btnModify.innerText = "Guardar";
      }
    }
  };

  // DELETE
  btnDelete.onclick = async () => {
    showConfirmationModal(
      "Eliminar Empresa",
      "¿Estás seguro de que deseas eliminar esta empresa? Esta acción no se puede deshacer.",
      async () => {
        try {
          const res = await fetch(`${FULL_API_URL}/tenants/${tenantId}`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!res.ok) throw new Error("Error al eliminar");

          showToast("Empresa eliminada.");
          document.getElementById("modalTenantDetails").classList.add("hidden");
          fetchTenants(document.getElementById("dynamic-content"));
        } catch (err) {
          showToast(err.message, "error");
        }
      },
    );
  };
}

async function fetchTenantUsers(tenantId, container) {
  container.innerHTML = "Cargando...";
  try {
    const token = localStorage.getItem("access_token");
    const response = await fetch(`${FULL_API_URL}/users/tenant/${tenantId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const users = await response.json();

    if (users.length === 0) {
      container.innerHTML = '<p style="padding:1rem;">No hay usuarios.</p>';
      return;
    }

    let html = '<div style="background:#fafafa; padding: 0.5rem 1rem;">';
    // Header
    html +=
      '<div style="display:grid; grid-template-columns: 2fr 1fr 1fr 1fr; font-weight:bold; padding-bottom:0.5rem; border-bottom:1px solid #ddd; color: var(--color-dark);"><span>Nombre</span><span>Usuario</span><span>Rol</span><span>Estado</span></div>';

    // Rows
    users.forEach((u) => {
      const statusTxt = u.is_active ? "ACTIVO" : "INACTIVO";
      const statusColor = u.is_active
        ? "var(--success-color)"
        : "var(--danger-color)";

      html += `
                <div class="user-row-simple" style="display:grid; grid-template-columns: 2fr 1fr 1fr 1fr; padding: 0.5rem 0; border-bottom: 1px dashed #eee; align-items: center;">
                    <span style="font-weight:500;">${u.full_name || "-"}</span>
                    <span style="color: var(--text-muted); font-size: 0.9em;">${u.username}</span>
                    <span>${u.role}</span>
                    <span style="color:${statusColor}; font-weight:bold; font-size: 0.85em;">${statusTxt}</span>
                </div>
             `;
    });
    html += "</div>";

    container.innerHTML = html;
  } catch (e) {
    container.innerHTML = "Error cargando usuarios.";
  }
}

/* --- Confirmation Modal --- */
function showConfirmationModal(title, message, onConfirm, confirmType = 'danger') {
  // Cerrar primero cualquier modal de detalles que esté abierto
  const detailsModal = document.getElementById("modalSalesChannelDetails");
  if (detailsModal) {
    detailsModal.classList.add("hidden");
  }
  
  const modal = document.getElementById("confirmationModal");
  const titleEl = document.getElementById("confirmationTitle");
  const messageEl = document.getElementById("confirmationMessage");
  const btnCancel = document.getElementById("btnCancelConfirmation");
  const btnConfirm = document.getElementById("btnConfirmAction");

  titleEl.innerText = title;
  messageEl.innerText = message;

  // Determine Class
  btnConfirm.className = 'btn'; // Reset to base class
  
  if (confirmType === 'success') {
      // Use explicit green for success/approval
      btnConfirm.style.backgroundColor = '#2fb344'; 
      btnConfirm.style.color = 'white';
      btnConfirm.style.border = 'none'; // Ensure no border conflict
  } else {
      // Default Danger Style
      btnConfirm.classList.add('btn-danger-bright');
      btnConfirm.style.backgroundColor = ''; 
      btnConfirm.style.color = '';
      btnConfirm.style.border = '';
  }

  modal.classList.remove("hidden");

  btnCancel.onclick = () => {
    modal.classList.add("hidden");
  };

  btnConfirm.onclick = async () => {
    modal.classList.add("hidden");
    await onConfirm();
  };
}

/* --- User Management Functions --- */
async function toggleUserStatus(userId, currentStatus) {
  const token = localStorage.getItem("access_token");
  const newStatus = !currentStatus;
  const action = newStatus ? "activar" : "desactivar";

  try {
    const res = await fetch(`${FULL_API_URL}/users/${action}/${userId}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error("Error al cambiar estado");

    showToast(`Usuario ${newStatus ? "activado" : "desactivado"}.`);
    fetchUsers(document.getElementById("dynamic-content"));
  } catch (e) {
    showToast(e.message, "error");
  }
}

async function deleteUser(userId) {
  const token = localStorage.getItem("access_token");

  showConfirmationModal(
    "Eliminar Usuario",
    "¿Estás seguro de que deseas eliminar este usuario? Esta acción no se puede deshacer.",
    async () => {
      try {
        const res = await fetch(`${FULL_API_URL}/users/${userId}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error("Error al eliminar");

        showToast("Usuario eliminado.");
        fetchUsers(document.getElementById("dynamic-content"));
      } catch (e) {
        showToast(e.message, "error");
      }
    },
  );
}

async function openUserDetailsModal(userId) {
  const token = localStorage.getItem("access_token");
  const modal = document.getElementById("confirmationModal"); // Reutilizamos estructura similar

  try {
    const res = await fetch(`${FULL_API_URL}/users/${userId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error("Error al obtener usuario");

    const user = await res.json();

    // Crear un modal simple de edición
    const editModal = document.createElement("div");
    editModal.className = "modal";
    editModal.id = "userEditModal";
    editModal.innerHTML = `
            <div class="modal-content confirmation-modal-content">
                <div class="confirmation-modal-header">
                    <h2>Editar Usuario</h2>
                </div>
                <div class="confirmation-modal-body" style="text-align: left;">
                    <form id="formEditUser" style="display: flex; flex-direction: column; gap: 1rem;">
                        <div>
                            <label>Usuario</label>
                            <input type="text" value="${user.username}" disabled style="width: 100%; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px; background-color: #f5f5f5; color: #666;">
                        </div>
                        <div>
                            <label>Nombre Completo</label>
                            <input type="text" name="full_name" value="${user.full_name}" style="width: 100%; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
                        </div>
                        <input type="hidden" name="role" value="${user.role}"> 
                    </form>
                </div>
                <div class="confirmation-modal-footer">
                    <button class="btn btn-secondary" onclick="document.getElementById('userEditModal').remove()">Cancelar</button>
                    <button class="btn btn-primary" onclick="saveUserChanges('${userId}')">Guardar</button>
                </div>
            </div>
        `;

    document.body.appendChild(editModal);
  } catch (e) {
    showToast(e.message, "error");
  }
}

async function saveUserChanges(userId) {
  const token = localStorage.getItem("access_token");
  const form = document.getElementById("formEditUser");
  const formData = new FormData(form);

  try {
    const res = await fetch(`${FULL_API_URL}/users/${userId}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        full_name: formData.get("full_name"),
        role: formData.get("role"),
      }),
    });

    if (!res.ok) throw new Error("Error al actualizar usuario");

    showToast("Usuario actualizado.");
    document.getElementById("userEditModal").remove();
    fetchUsers(document.getElementById("dynamic-content"));
  } catch (e) {
    showToast(e.message, "error");
  }
}

async function openCreateUserModal() {
  const token = localStorage.getItem("access_token");
  const isCompany = window.currentUser && window.currentUser.role === "COMPANY";

  try {
    let tenantOptions = "";

    if (!isCompany) {
      // Fetch tenants for dropdown only if ADMIN
      const tenantsRes = await fetch(`${FULL_API_URL}/tenants/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const tenants = await tenantsRes.json();

      tenantOptions = '<option value="">Seleccionar empresa</option>';
      tenants.forEach((t) => {
        tenantOptions += `<option value="${t.id}">${t.name}</option>`;
      });
    }

    const editModal = document.createElement("div");
    editModal.className = "modal";
    editModal.id = "userCreateModal";

    // Adjust Role Options based on creator
    let roleOptions = "";
    if (isCompany) {
      roleOptions = `
                <option value="EMPLOYEE" selected>Empleado</option>
            `;
    } else {
      roleOptions = `
                <option value="">Seleccionar rol</option>
                <option value="ADMIN">Administrador</option>
                <option value="COMPANY">Dueño de Empresa</option>
                <option value="EMPLOYEE">Empleado</option>
            `;
    }

    const tenantSelectHtml = isCompany
      ? `<input type="hidden" name="tenant_id" value="${window.currentUser.tenant_id}">`
      : `
                <div class="tenant-field-row">
                    <label>Empresa</label>
                    <select name="tenant_id" class="editable-input">
                        ${tenantOptions}
                    </select>
                </div>
            `;

    editModal.innerHTML = `
            <div class="modal-content confirmation-modal-content">
                <div class="confirmation-modal-header">
                    <h2>Crear Nuevo Usuario</h2>
                </div>
                <div class="confirmation-modal-body" style="text-align: left;">
                    <form id="formCreateNewUser">
                        <div class="tenant-field-row">
                            <label>Nombre Completo</label>
                            <input type="text" name="full_name" required class="editable-input">
                        </div>
                        <div class="tenant-field-row">
                            <label>Usuario</label>
                            <input type="text" name="username" required class="editable-input">
                        </div>
                        <div class="tenant-field-row">
                            <label>Contraseña</label>
                            <input type="password" name="password" required class="editable-input">
                        </div>
                        <div class="tenant-field-row">
                            <label>Rol</label>
                            <select name="role" required class="editable-input">
                                ${roleOptions}
                            </select>
                        </div>
                        ${tenantSelectHtml}
                    </form>
                </div>
                <div class="confirmation-modal-footer">
                    <button class="btn btn-secondary" onclick="document.getElementById('userCreateModal').remove()">Cancelar</button>
                    <button class="btn btn-primary" onclick="createNewUser()">Crear</button>
                </div>
            </div>
        `;

    document.body.appendChild(editModal);
  } catch (e) {
    showToast("Error al cargar empresas: " + e.message, "error");
  }
}

async function createNewUser() {
  const token = localStorage.getItem("access_token");
  const form = document.getElementById("formCreateNewUser");
  const formData = new FormData(form);

  try {
    const tenantId = formData.get("tenant_id");
    const payload = {
      full_name: formData.get("full_name"),
      username: formData.get("username"),
      password: formData.get("password"),
      role: formData.get("role"),
    };

    // Solo agregar tenant_id si está seleccionado
    if (tenantId) {
      payload.tenant_id = tenantId;
    }

    const res = await fetch(`${FULL_API_URL}/users/`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) throw new Error("Error al crear usuario");

    showToast("Usuario creado exitosamente.");
    document.getElementById("userCreateModal").remove();
    fetchUsers(document.getElementById("dynamic-content"));
  } catch (e) {
    showToast(e.message, "error");
  }
}

// Explicitly bind to window to ensure HTML onclick can see it
window.openTenantDetailsModal = openTenantDetailsModal;
window.toggleUserStatus = toggleUserStatus;
window.deleteUser = deleteUser;
window.openUserDetailsModal = openUserDetailsModal;
window.saveUserChanges = saveUserChanges;
window.openCreateUserModal = openCreateUserModal;
window.closePaymentModal = closePaymentModal;
window.openPaymentModal = openPaymentModal;
window.cancelPayment = cancelPayment;
window.verifyPayment = verifyPayment;


async function verifyPayment(paymentId, newStatus) {
    const actionLabel = newStatus === 'APPROVED' ? 'aprobar' : 'rechazar';
    const confirmType = newStatus === 'APPROVED' ? 'success' : 'danger';
    
    showConfirmationModal(
        `Confirmar ${newStatus === 'APPROVED' ? 'Aprobación' : 'Rechazo'}`,
        `¿Estás seguro de que deseas ${actionLabel} este pago?`,
        async () => {
             const token = localStorage.getItem('access_token');
            try {
                // Backend expects Form data for 'status'
                const formData = new FormData();
                formData.append('status', newStatus);

                const res = await fetch(`${FULL_API_URL}/payments/${paymentId}`, {
                    method: 'PATCH',
                    headers: { 
                        'Authorization': `Bearer ${token}` 
                        // Content-Type: multipart/form-data (browser sets it automatically with boundary)
                    },
                    body: formData
                });

                if (!res.ok) {
                    const err = await res.json();
                    throw new Error(err.detail || 'Error al actualizar estado del pago');
                }

                showToast(`Pago ${newStatus === 'APPROVED' ? 'aprobado' : 'rechazado'} correctamente.`);
                // Reload payments list (assuming we are in Admin view if verifyPayment is called)
                fetchPayments(document.getElementById('dynamic-content'));

            } catch(e) {
                showToast(e.message, 'error');
            }
        },
        confirmType
    );
}


/* --- Subscription & Payments Logic (Company) --- */

async function fetchMyPayments(container) {
    container.innerHTML = '<div class="loading-spinner"><i class="ph ph-spinner ph-spin"></i> Cargando mis pagos...</div>';
    
    try {
        const token = localStorage.getItem('access_token');
        const response = await fetch(`${FULL_API_URL}/payments/mis-pagos`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) throw new Error('Error al cargar pagos');
        
        let payments = await response.json();
        
        // Sort newest first
        payments.sort((a, b) => new Date(b.created_at || b.payment_period) - new Date(a.created_at || a.payment_period));

        let html = `
            <div class="dashboard-header-actions" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.5rem;">
                <div>
                     <h3>Historial de Pagos</h3>
                     <p style="color:var(--text-muted); font-size:0.9rem;">Gestiona tus comprobantes y estado de cuenta</p>
                </div>
                <button class="btn btn-primary" onclick="openPaymentModal()">
                    <i class="ph ph-plus-circle"></i> Registrar Pago
                </button>
            </div>

            <div class="table-container card">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Fecha Registro</th>
                            <th>Periodo</th>
                            <th>Monto</th>
                            <th>Tipo</th>
                            <th>Estado</th>
                            <th>Comprobante</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        if (payments.length === 0) {
            html += '<tr><td colspan="7" style="text-align:center; padding:2rem;">No hay pagos registrados.</td></tr>';
        } else {
            payments.forEach(p => {
                const dateReg = new Date(p.created_at || new Date()).toLocaleDateString(); // Fallback if created_at missing using today (should be there)
                const period = new Date(p.payment_period).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
                const typeLabel = p.type.replace('_', ' ');
                
                const statusColors = {
                    'PENDING': 'orange',
                    'APPROVED': 'var(--success-color)',
                    'REJECTED': 'var(--danger-color)',
                    'CANCELED': 'gray'
                };
                const statusLabel = {
                    'PENDING': 'Pendiente',
                    'APPROVED': 'Aprobado',
                    'REJECTED': 'Rechazado',
                    'CANCELED': 'Cancelado'
                }[p.status] || p.status;

                html += `
                    <tr>
                        <td>${dateReg}</td>
                        <td style="text-transform:capitalize;">${period}</td>
                        <td>$${p.amount.toFixed(2)}</td>
                        <td>${typeLabel}</td>
                        <td><span class="status-badge" style="background-color:${statusColors[p.status]}; color:white;">${statusLabel}</span></td>
                        <td>
                            ${p.proof_url ? `<a href="${p.proof_url}" target="_blank" style="color:var(--color-primary);" title="Ver Comprobante"><i class="ph ph-receipt" style="font-size: 1.5rem;"></i></a>` : '-'}
                        </td>
                        <td>
                            ${p.status === 'PENDING' ? 
                                `<button class="btn-icon-sm btn-danger" onclick="cancelPayment('${p.id}')" title="Cancelar Pago"><i class="ph ph-x-circle"></i></button>` 
                                : '<span style="color:#ccc;">-</span>'
                            }
                        </td>
                    </tr>
                `;
            });
        }

        html += '</tbody></table></div>';
        container.innerHTML = html;

    } catch(e) {
        console.error(e);
        container.innerHTML = `<div class="error-state"><p>Error: ${e.message}</p></div>`;
    }
}

async function fetchNotifications(container) {
    container.innerHTML = '<div class="loading-spinner"><i class="ph ph-spinner ph-spin"></i> Cargando...</div>';
    
    try {
        const token = localStorage.getItem('access_token');
        const role = window.currentUser ? window.currentUser.role : null;
        const isAdmin = role === 'ADMIN';

        // Filters (Company only for Admin)
        const filtersHtml = `
            <div style="display: flex; gap: 1rem; margin-bottom: 1rem;">
                ${isAdmin ? `
                <select id="filterNotifTenant" onchange="applyNotifFilters()" style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
                    <option value="" selected>Todas las Empresas</option>
                    ${window.tenantsData ? window.tenantsData.map(t => `<option value="${t.id}">${t.name}</option>`).join('') : ''}
                </select>
                ` : ''}

                <select id="filterNotifStatus" onchange="applyNotifFilters()" style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
                    <option value="" selected>Todos los estados</option>
                    <option value="PENDING">Pendiente</option>
                    <option value="RESOLVED">Resuelto</option>
                    <option value="IGNORED">Ignorado</option>
                </select>
            </div>
        `;

        const res = await fetch(`${FULL_API_URL}/notifications/`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (!res.ok) throw new Error("Error al obtener notificaciones");

        let notifications = await res.json();
        
        // Sort by Date Desc
        notifications.sort((a,b) => new Date(b.created_at) - new Date(a.created_at));
        
        window.notificationsData = notifications; // Store for filtering

        let html = `
            <h2>Notificaciones</h2>
            ${filtersHtml}
            <div class="table-container card">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Fecha</th>
                            ${isAdmin ? '<th>Empresa</th>' : ''}
                            <th>Tipo</th>
                            <th>Estado</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody id="notifTableBody">
        `;
        
        html += renderNotificationsRows(notifications, isAdmin);
        
        html += `
                    </tbody>
                </table>
            </div>
        `;
        
        container.innerHTML = html;
        
        window.applyNotifFilters = () => {
            const tFilter = document.getElementById('filterNotifTenant');
            const sFilter = document.getElementById('filterNotifStatus');
            
            let filtered = window.notificationsData;
            
            if (tFilter && tFilter.value) {
                filtered = filtered.filter(n => n.tenant_id === tFilter.value);
            }
            if (sFilter && sFilter.value) {
                filtered = filtered.filter(n => n.status === sFilter.value);
            }
            
            document.getElementById('notifTableBody').innerHTML = renderNotificationsRows(filtered, isAdmin);
        };

    } catch (e) {
        console.error(e);
        container.innerHTML = `<div class="error-state"><p>${e.message}</p></div>`;
    }
    
    // Update badge after loading
    checkNotificationsBadge();
}

function renderNotificationsRows(list, isAdmin) {
    if (list.length === 0) {
        const cols = isAdmin ? 5 : 4;
        return `<tr><td colspan="${cols}" style="text-align: center; padding: 2rem;">No hay notificaciones.</td></tr>`;
    }
    
    return list.map(n => {
        const dateStr = new Date(n.created_at).toLocaleDateString() + ' ' + new Date(n.created_at).toLocaleTimeString();
        
        const typeMap = {
            'RESET_PASSWORD_REQUEST': 'Recuperar Contraseña'
        };
        const typeLabel = typeMap[n.type] || n.type;
        
        const statusColors = {
            'PENDING': '#f59f00',   // Amber
            'RESOLVED': '#2fb344',  // Green
            'IGNORED': '#d63939'    // Red
        };
        const statusLabel = {
            'PENDING': 'Pendiente',
            'RESOLVED': 'Resuelto',
            'IGNORED': 'Ignorado'
        }[n.status] || n.status;
        
        let actions = '-';
        if (n.status === 'PENDING' && n.type === 'RESET_PASSWORD_REQUEST') {
             actions = `
                <button class="btn btn-primary" style="background-color: #2fb344 !important; border-color: #2fb344 !important; padding: 0.5rem 1rem;" onclick="openResolvePasswordModal('${n.id}', '${n.user_id}')" title="Resolver (Cambiar Contraseña)">
                    <i class="ph ph-check" style="font-size: 1.2rem; margin-right: 0.5rem;"></i> Resolver
                </button>
                <button class="btn btn-danger" onclick="resolveNotification('${n.id}', 'IGNORED')" title="Cancelar" style="padding: 0.5rem 1rem; margin-left: 0.5rem;">
                    <i class="ph ph-x" style="font-size: 1.2rem; margin-right: 0.5rem;"></i> Cancelar
                </button>
             `;
        }
        
        const tenantName = window.tenantsData 
            ? (window.tenantsData.find(t => t.id === n.tenant_id)?.name || '...') 
            : '...';

        return `
            <tr>
                <td>${dateStr}</td>
                ${isAdmin ? `<td><strong>${tenantName}</strong></td>` : ''}
                <td>${typeLabel}</td>
                <td>
                    <span class="status-badge" style="background-color: ${statusColors[n.status] || '#999'}; color: white;">
                        ${statusLabel}
                    </span>
                </td>
                <td>${actions}</td>
            </tr>
        `;
    }).join('');
}

async function resolveNotification(id, newStatus) {
    if (!confirm('¿Estás seguro de cambiar el estado de esta notificación?')) return;

    try {
        const token = localStorage.getItem('access_token');
        const res = await fetch(`${FULL_API_URL}/notifications/${id}?new_Status=${newStatus}`, {
            method: 'PATCH',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.detail || 'Error al actualizar notificación');
        }

        showToast('Notificación actualizada');
        fetchNotifications(document.getElementById('dynamic-content'));
        checkNotificationsBadge(); 
        
    } catch (e) {
        showToast(e.message, 'error');
    }
}

async function openPaymentModal() {
    const modal = document.getElementById('modalCreatePayment');
    const typeSelect = document.getElementById('paymentType');
    
    // Show spinner or disable while loading?
    typeSelect.disabled = true;

    try {
        const token = localStorage.getItem('access_token');
        const res = await fetch(`${FULL_API_URL}/tenants/mi-empresa`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (res.ok) {
            const tenant = await res.json();
            // Logic per user request:
            // FREE_TRIAL_1_MONTH -> PAGO_MENSUAL (Defaulting to monthly as next step)
            // FREE_FOREVER -> PAGO_MENSUAL
            // PAID_MONTHLY -> PAGO_MENSUAL
            // PAID_YEARLY -> PAGO_ANUAL
            
            let targetType = 'PAGO_MENSUAL';
            if (tenant.plan_type === 'PAID_YEARLY') {
                targetType = 'PAGO_ANUAL';
            }
            
            typeSelect.value = targetType;
            
            // Add visual cue
            const existingHint = document.getElementById('paymentTypeHint');
            if (existingHint) existingHint.remove();
            
            const hint = document.createElement('small');
            hint.id = 'paymentTypeHint';
            hint.style.color = 'var(--text-muted)';
            hint.innerText = `Fijo según tu plan actual (${tenant.plan_type.replace(/_/g, ' ')})`;
            typeSelect.parentNode.appendChild(hint);
        }
    } catch (e) {
        console.error("Could not fetch tenant plan", e);
    } finally {
        typeSelect.disabled = true; // Keep disabled as requested "opcion fija"
        modal.classList.remove('hidden');
    }
}

function closePaymentModal() {
    document.getElementById('modalCreatePayment').classList.add('hidden');
    document.getElementById('formCreatePayment').reset();
}

async function cancelPayment(paymentId) {
    if (!confirm('¿Estás seguro de que deseas cancelar este pago pendiente?')) return;
    
    const token = localStorage.getItem('access_token');
    try {
        const res = await fetch(`${FULL_API_URL}/payments/cancelar/${paymentId}`, {
            method: 'PATCH',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (!res.ok) {
             const err = await res.json();
             throw new Error(err.detail || 'Error al cancelar');
        }
        
        showToast('Pago cancelado correctamente');
        fetchMyPayments(document.getElementById('dynamic-content'));
    } catch(e) {
        showToast(e.message, 'error');
    }
}

// Bind Form Submit
document.addEventListener('DOMContentLoaded', () => {
   const formPay = document.getElementById('formCreatePayment');
   if (formPay) {
       formPay.addEventListener('submit', async (e) => {
           e.preventDefault();
           const btn = formPay.querySelector('button[type="submit"]');
           const originalText = btn.innerText;
           btn.innerText = "Enviando...";
           btn.disabled = true;

           // Calculate type from disabled select (formData ignores disabled inputs usually)
           const typeSelect = document.getElementById('paymentType');

           try {
               const formData = new FormData(formPay);
               // Re-add type manually if disabled
               if (!formData.has('type')) {
                   formData.append('type', typeSelect.value);
               }
               
               // Validate File Size (5MB)
               const fileInput = document.getElementById('paymentFile');
               if (fileInput.files.length > 0) {
                   const fileSize = fileInput.files[0].size;
                   const maxSize = 5 * 1024 * 1024; // 5MB
                   if (fileSize > maxSize) {
                       throw new Error('El archivo supera los 5MB permitidos.');
                   }
               }
               
               const token = localStorage.getItem('access_token');
               
               // Fix Date for Month input (YYYY-MM -> YYYY-MM-01)
               const rawPeriod = formData.get('payment_period');
               if (rawPeriod && rawPeriod.length === 7) {
                   formData.set('payment_period', rawPeriod + '-01');
               }

               // Endpoint expects form-data
               const res = await fetch(`${FULL_API_URL}/payments/`, {
                   method: 'POST',
                   headers: {
                       'Authorization': `Bearer ${token}`
                       // Content-Type not set for FormData, browser sets boundary
                   },
                   body: formData
               });

               if (!res.ok) {
                   const err = await res.json();
                   throw new Error(err.detail || 'Error al registrar pago');
               }

               showToast('Pago registrado exitosamente');
               closePaymentModal();
               fetchMyPayments(document.getElementById('dynamic-content'));

           } catch(e) {
               showToast(e.message, 'error');
           } finally {
               btn.innerText = originalText;
               btn.disabled = false;
           }
       });
   }
   
   // Form Change Password Bind
    const formPass = document.getElementById('formChangePassword');
    if (formPass) {
        formPass.addEventListener('submit', handleChangePassword);
    }
});

/* --- User Profile & Password Change --- */

async function openUserProfileModal() {
    const modal = document.getElementById('modalUserProfile');
    
    // Reset View
    togglePasswordForm(false);
    document.getElementById('formChangePassword').reset();

    // Elements
    const fullNameEl = document.getElementById('profileFullName');
    const usernameEl = document.getElementById('profileUsername');
    const roleEl = document.getElementById('profileRole');
    const tenantRow = document.getElementById('profileTenantRow');
    const tenantEl = document.getElementById('profileTenant');

    // Loading State
    fullNameEl.innerText = "Cargando...";
    usernameEl.innerText = "...";
    roleEl.innerText = "...";
    tenantEl.innerText = "...";
    
    modal.classList.remove('hidden');

    try {
        const token = localStorage.getItem('access_token');
        const res = await fetch(`${FULL_API_URL}/users/mi-usuario`, {
             headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (res.ok) {
            const user = await res.json();
            fullNameEl.innerText = user.full_name || '-';
            usernameEl.innerText = user.username;
            roleEl.innerText = translateRole(user.role);

            // Handle Tenant Display
            if (user.role === 'ADMIN') {
                tenantRow.classList.add('hidden');
            } else {
                tenantRow.classList.remove('hidden');
                // Backend now returns 'tenant_name' in /mi-usuario
                tenantEl.innerText = user.tenant_name || user.tenant_id || "-";
            }

        } else {
             fullNameEl.innerText = "Error cargando datos";
        }
    } catch (e) {
        console.error(e);
        fullNameEl.innerText = "Error";
    }
}

function closeUserProfileModal() {
    document.getElementById('modalUserProfile').classList.add('hidden');
    document.getElementById('formChangePassword').reset();
}

function togglePasswordForm(show) {
    const btnContainer = document.getElementById('btnChangePasswordContainer');
    const formContainer = document.getElementById('passwordFormContainer');
    const form = document.getElementById('formChangePassword');

    if (show) {
        btnContainer.classList.add('hidden');
        formContainer.classList.remove('hidden');
    } else {
        btnContainer.classList.remove('hidden');
        formContainer.classList.add('hidden');
        form.reset();
    }
    
    // window export for HTML onclick
    window.togglePasswordForm = togglePasswordForm; 
}

async function handleChangePassword(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const originalText = btn.innerText;
    btn.disabled = true;
    btn.innerText = "Actualizando...";

    const currentPass = document.getElementById('currentPassword').value;
    const newPass = document.getElementById('newPassword').value;
    const confirmPass = document.getElementById('confirmNewPassword').value;

    try {
        if (newPass !== confirmPass) {
            throw new Error("Las nuevas contraseñas no coinciden");
        }
        if (newPass.length < 6) {
             throw new Error("La nueva contraseña debe tener al menos 6 caracteres");
        }

        const token = localStorage.getItem('access_token');
        const res = await fetch(`${FULL_API_URL}/auth/change-password`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                current_password: currentPass,
                new_password: newPass
            })
        });

        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.detail || 'Error al cambiar la contraseña');
        }

        showToast('Contraseña actualizada exitosamente');
        closeUserProfileModal();

    } catch (error) {
        showToast(error.message, 'error');
    } finally {
        btn.disabled = false;
        btn.innerText = originalText;
    }
}



window.checkPendingPaymentsBadge = checkPendingPaymentsBadge;

/* --- Global Badge Checker --- */
async function checkPendingPaymentsBadge() {
    // Only for ADMIN
    if (!window.currentUser || window.currentUser.role !== 'ADMIN') return;

    try {
        const token = localStorage.getItem('access_token');
        const res = await fetch(`${FULL_API_URL}/payments/pagos`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (res.ok) {
            const payments = await res.json();
            const pendingCount = payments.filter(p => p.status === 'PENDING').length;
            
            const badgeElement = document.getElementById('sidebarPaymentsBadge');
            if (badgeElement) {
                if (pendingCount > 0) {
                    badgeElement.classList.remove('hidden');
                } else {
                    badgeElement.classList.add('hidden');
                }
            }
        }
    } catch (e) {
        console.error("Error checking pending payments:", e);
    }
}

async function checkNotificationsBadge() {
    // For ADMIN or COMPANY
    if (!window.currentUser) return;
    if (window.currentUser.role !== 'ADMIN' && window.currentUser.role !== 'COMPANY') return;

    try {
        const token = localStorage.getItem('access_token');
        // Fetch only PENDING notifications to see if we need a badge
        const res = await fetch(`${FULL_API_URL}/notifications/?status=PENDING`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (res.ok) {
            const notifications = await res.json();
            const pendingCount = notifications.length;
            
            // Determine badge ID based on role
            let badgeId = null;
            if (window.currentUser.role === 'ADMIN') {
                badgeId = 'sidebarNotificationsBadgeAdmin';
            } else if (window.currentUser.role === 'COMPANY') {
                badgeId = 'sidebarNotificationsBadgeCompany';
            }

            const badgeElement = document.getElementById(badgeId);
            if (badgeElement) {
                if (pendingCount > 0) {
                    badgeElement.classList.remove('hidden');
                } else {
                    badgeElement.classList.add('hidden');
                }
            }
            
            // Also update top bar badge
            const topBadge = document.getElementById('topNotificationsBadge');
            if (topBadge) {
                if (pendingCount > 0) {
                    topBadge.classList.remove('hidden');
                } else {
                    topBadge.classList.add('hidden');
                }
            }
        }
    } catch (e) {
        console.error("Error checking notifications:", e);
    }
}

window.checkNotificationsBadge = checkNotificationsBadge;

/* --- Resolve Password Modal Logic --- */

async function openResolvePasswordModal(notificationId, userId) {
    const modal = document.getElementById('modalResolveResetPassword');
    const form = document.getElementById('formResolvePassword');
    
    // Reset
    form.reset();
    document.getElementById('resolveNotificationId').value = notificationId;
    document.getElementById('resolveUserId').value = userId;
    
    // UI Elements
    const userEl = document.getElementById('resolveUser');
    const roleEl = document.getElementById('resolveRole');
    const tenantEl = document.getElementById('resolveTenant');
    
    userEl.innerText = "Cargando...";
    roleEl.innerText = "...";
    tenantEl.innerText = "...";
    
    modal.classList.remove('hidden');
    
    try {
        const token = localStorage.getItem('access_token');
        // Fetch Target User Info
        const res = await fetch(`${FULL_API_URL}/users/${userId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (res.ok) {
            const user = await res.json();
            userEl.innerText = user.username + (user.full_name ? ` (${user.full_name})` : '');
            roleEl.innerText = translateRole(user.role);
            tenantEl.innerText = user.tenant_name || user.tenant_id || "Plataforma";
        } else {
            userEl.innerText = "Error al cargar info";
        }
    } catch (e) {
        console.error(e);
        userEl.innerText = "Error de conexión";
    }
}


function closeResolvePasswordModal() {
    document.getElementById('modalResolveResetPassword').classList.add('hidden');
    document.getElementById('formResolvePassword').reset();
}

async function handleResolvePassword(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const originalText = btn.innerText;
    btn.disabled = true;
    btn.innerText = "Procesando...";
    
    const notifId = document.getElementById('resolveNotificationId').value;
    const userId = document.getElementById('resolveUserId').value;
    const newPass = document.getElementById('resolveNewPassword').value;
    const confirmPass = document.getElementById('resolveConfirmPassword').value;
    
    try {
        if (newPass !== confirmPass) throw new Error("Las contraseñas no coinciden");
        if (newPass.length < 6) throw new Error("La contraseña es muy corta (min 6)");
        
        const token = localStorage.getItem('access_token');
        
        // 1. Update Password
        const pwRes = await fetch(`${FULL_API_URL}/users/${userId}/password`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ new_password: newPass })
        });
        
        if (!pwRes.ok) {
            const err = await pwRes.json().catch(()=>({}));
            throw new Error(err.detail || "Error al actualizar la contraseña");
        }
        
        // 2. Resolve Notification
        const notifRes = await fetch(`${FULL_API_URL}/notifications/${notifId}?new_Status=RESOLVED`, {
            method: 'PATCH',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (!notifRes.ok) {
           showToast("Contraseña cambiada, pero error al actualizar notificación", "warning");
        } else {
           showToast("Solicitud resuelta exitosamente");
        }
        
        closeResolvePasswordModal();
        fetchNotifications(document.getElementById('dynamic-content'));
        checkNotificationsBadge();

    } catch (e) {
        showToast(e.message, 'error');
    } finally {
        btn.disabled = false;
        btn.innerText = originalText;
    }
}

// Bind New Modal Events
document.addEventListener('DOMContentLoaded', () => {
   const formResolve = document.getElementById('formResolvePassword');
   if (formResolve) {
       formResolve.addEventListener('submit', handleResolvePassword);
   }
});

// Window Exports - Consolidated at the end
window.openResolvePasswordModal = openResolvePasswordModal;
window.closeResolvePasswordModal = closeResolvePasswordModal;
window.createNewUser = createNewUser;
window.resolveNotification = resolveNotification;
window.fetchNotifications = fetchNotifications;

window.openUserProfileModal = openUserProfileModal;
window.closeUserProfileModal = closeUserProfileModal;
window.checkPendingPaymentsBadge = checkPendingPaymentsBadge;
window.checkNotificationsBadge = checkNotificationsBadge;

/* --- Suppliers Logic --- */

async function fetchSuppliers(container) {
  container.innerHTML =
    '<div class="loading-spinner"><i class="ph ph-spinner ph-spin"></i> Cargando proveedores...</div>';
  try {
    const token = localStorage.getItem("access_token");
    const response = await fetch(`${FULL_API_URL}/suppliers/`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
    }

    const suppliers = await response.json();
    window.suppliersData = suppliers;

    let html = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
            <input type="text" id="searchSupplierName" placeholder="Buscar proveedor..." style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px; flex: 1; max-width: 300px;">
            <button class="btn-primary" onclick="openSupplierModal()" style="width: auto; padding: 0.5rem 1rem; font-size: 0.9rem;">
                <i class="ph ph-plus"></i> Nuevo Proveedor
            </button>
        </div>
        <div class="table-container card">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Nombre</th>
                        <th>Email</th>
                        <th>Teléfono</th>
                        <th>CBU</th>
                        <th>Acciones</th>
                    </tr>
                </thead>
                <tbody id="suppliersTableBody">
    `;

    if (suppliers.length === 0) {
        html += `<tr><td colspan="5" style="text-align:center; padding: 2rem;">No hay proveedores registrados.</td></tr>`;
    } else {
        html += renderSuppliersRows(suppliers);
    }

    html += `</tbody></table></div>`;
    container.innerHTML = html;

    // Search listener
    const searchInput = document.getElementById("searchSupplierName");
    if(searchInput) {
        searchInput.addEventListener("input", (e) => {
            const term = e.target.value.toLowerCase();
            const filtered = window.suppliersData.filter(s => s.name.toLowerCase().includes(term));
            const tbody = document.getElementById("suppliersTableBody");
            if(tbody) tbody.innerHTML = filtered.length ? renderSuppliersRows(filtered) : `<tr><td colspan="5" style="text-align:center; padding: 2rem;">No se encontraron resultados.</td></tr>`;
        });
    }

  } catch (e) {
    console.error("Fetch Suppliers Error:", e);
    container.innerHTML = `<div class="error-state"><p>Error al cargar proveedores: ${e.message}</p></div>`;
  }
}

function renderSuppliersRows(list) {
    return list.map(s => `
        <tr>
            <td><strong>${s.name}</strong></td>
            <td>${s.email || "-"}</td>
            <td>${s.phone || "-"}</td>
            <td>${s.cbu || "-"}</td>
            <td>
                <button class="btn-icon-sm" onclick="openSupplierModal('${s.id}')" title="Editar"><i class="ph ph-pencil-simple"></i></button>
                <button class="btn-icon-sm btn-danger" onclick="deleteSupplier('${s.id}')" title="Eliminar"><i class="ph ph-trash"></i></button>
            </td>
        </tr>
    `).join("");
}

function openSupplierModal(id = null) {
    const modal = document.getElementById("modalSupplier");
    const form = document.getElementById("formSupplier");
    const title = document.getElementById("modalSupplierTitle");

    form.reset();
    document.getElementById("supplierId").value = "";

    if (id) {
        title.innerText = "Editar Proveedor";
        const supplier = window.suppliersData.find(s => s.id === id);
        if (supplier) {
            document.getElementById("supplierId").value = supplier.id;
            document.getElementById("supplierName").value = supplier.name;
            document.getElementById("supplierEmail").value = supplier.email || "";
            document.getElementById("supplierPhone").value = supplier.phone || "";
            document.getElementById("supplierCbu").value = supplier.cbu || "";
        }
    } else {
        title.innerText = "Nuevo Proveedor";
    }

    modal.classList.remove("hidden");
}

function closeSupplierModal() {
    document.getElementById("modalSupplier").classList.add("hidden");
}

async function handleSaveSupplier(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const originalText = btn.innerText;
    btn.disabled = true;
    btn.innerText = "Guardando...";

    const formData = new FormData(e.target);
    const id = formData.get("id");
    const payload = {
        name: formData.get("name"),
        email: formData.get("email") || null,
        phone: formData.get("phone") || null,
        cbu: formData.get("cbu") || null
    };

    try {
        const token = localStorage.getItem("access_token");
        const method = id ? "PATCH" : "POST";
        const url = id 
            ? `${FULL_API_URL}/suppliers/${id}`
            : `${FULL_API_URL}/suppliers/`;  

        const response = await fetch(url, {
            method: method,
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const err = await response.json().catch(()=>({}));
            throw new Error(err.detail || "Error al guardar proveedor");
        }

        showToast(id ? "Proveedor actualizado" : "Proveedor creado");
        closeSupplierModal();
        fetchSuppliers(document.getElementById("dynamic-content"));

    } catch (error) {
        console.error(error);
        showToast(error.message, "error");
    } finally {
        btn.disabled = false;
        btn.innerText = originalText;
    }
}

let supplierToDeleteId = null;

function deleteSupplier(id) {
    supplierToDeleteId = id;
    document.getElementById("deleteSupplierId").value = id;
    document.getElementById("modalDeleteSupplier").classList.remove("hidden");
}

function closeDeleteSupplierModal() {
    document.getElementById("modalDeleteSupplier").classList.add("hidden");
    supplierToDeleteId = null;
}

async function confirmDeleteSupplier() {
    if (!supplierToDeleteId) return;

    const btn = document.querySelector('#modalDeleteSupplier .btn-danger');
    const originalText = btn.innerText;
    btn.disabled = true;
    btn.innerText = "Eliminando...";

    try {
        const token = localStorage.getItem("access_token");
        const response = await fetch(`${FULL_API_URL}/suppliers/${supplierToDeleteId}`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` }
        });

        if (!response.ok) {
            const err = await response.json().catch(()=>({}));
            throw new Error(err.detail || "Error al eliminar proveedor");
        }

        showToast("Proveedor eliminado");
        closeDeleteSupplierModal();
        fetchSuppliers(document.getElementById("dynamic-content"));

    } catch (error) {
        showToast(error.message, "error");
        closeDeleteSupplierModal();
    } finally {
        btn.disabled = false;
        btn.innerText = originalText;
    }
}

// Bind Events
document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("formSupplier");
    if(form) form.addEventListener("submit", handleSaveSupplier);
});

// Windows Exports
window.openSupplierModal = openSupplierModal;
window.closeSupplierModal = closeSupplierModal;
window.deleteSupplier = deleteSupplier;
window.closeDeleteSupplierModal = closeDeleteSupplierModal;
window.confirmDeleteSupplier = confirmDeleteSupplier;
window.fetchSuppliers = fetchSuppliers;

/* --- Products Logic --- */

async function fetchProducts(container) {
  container.innerHTML =
    '<div class="loading-spinner"><i class="ph ph-spinner ph-spin"></i> Cargando productos...</div>';
  try {
    const token = localStorage.getItem("access_token");
    const response = await fetch(`${FULL_API_URL}/products/`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
    }

    const products = await response.json();
    window.productsData = products;

    // Fetch suppliers for mapping names if needed
    if (!window.suppliersData) {
        try {
            const sRes = await fetch(`${FULL_API_URL}/suppliers/`, { headers: { Authorization: `Bearer ${token}` } });
            if(sRes.ok) window.suppliersData = await sRes.json();
        } catch(e) { console.warn("Could not fetch suppliers for mapping", e); }
    }

    const isEmployee = window.currentUser && window.currentUser.role === 'EMPLOYEE';

    let html = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; gap: 1rem; flex-wrap: wrap;">
            <input type="text" id="searchProductName" placeholder="Buscar producto..." style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px; flex: 1; min-width: 200px; max-width: 250px;">
            <select id="filterProductType" style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px; min-width: 160px;">
                <option value="all">Todos los productos</option>
                <option value="raw">Solo Materias Primas</option>
                <option value="final">Solo Productos Finales</option>
            </select>
            ${!isEmployee ? `
            <button class="btn-primary" onclick="openProductModal()" style="width: auto; padding: 0.5rem 1rem; font-size: 0.9rem;">
                <i class="ph ph-plus"></i> Nuevo Producto
            </button>
            ` : ''}
        </div>
    `;

    if (products.length === 0) {
        html += `
            <div class="empty-state">
                <i class="ph ph-package"></i>
                <p>No hay productos registrados.</p>
            </div>`;
    } else {
        html += '<div class="cards-grid" id="productsGrid">';
        
        products.forEach(p => {
             // Expiration Logic
             let expirationBadge = '';
             let statusClass = 'status-active';
             
             if (p.expiration_date) {
                 const today = new Date();
                 const expDate = new Date(p.expiration_date);
                 const diffTime = expDate - today;
                 const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                 
                 if (diffDays < 0) {
                     expirationBadge = '<span class="badge" style="background:#ffebee; color:#c62828; border:1px solid #ef9a9a;">Vencido</span>';
                     statusClass = 'status-inactive'; // Visual cue
                 } else if (diffDays <= 7) {
                     expirationBadge = `<span class="badge" style="background:#fff8e1; color:#f57f17; border:1px solid #ffe082;">Vence en ${diffDays} días</span>`;
                 }
              }

              html += `
                <div class="card product-card" data-is-raw-material="${p.is_raw_material}" onclick="openProductDetailsModal('${p.id}')" style="padding: 1rem; display: flex; justify-content: space-between; align-items: center; cursor: pointer; transition: all 0.2s ease;">
                    <div style="display: flex; align-items: center; gap: 0.75rem; flex: 1; min-width: 0;">
                        <div class="card-icon" style="background-color: #e0f2f1; color: #00695c; width: 40px; height: 40px; border-radius: 8px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                            <i class="ph ${p.is_raw_material ? 'ph-grains' : 'ph-package'}" style="font-size: 1.25rem;"></i>
                        </div>
                        <h3 class="card-title" style="margin: 0; font-size: 0.95rem; font-weight: 600; color: #2e2e2e; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${p.name}</h3>
                    </div>
<div class="status-indicator ${p.stock_quantity > 0 ? 'status-active' : 'status-inactive'}" style="flex-shrink: 0;">
                        <span style="font-size: 0.85rem; font-weight: 500;">${p.stock_quantity > 0 ? 'En Stock' : (p.stock_quantity === 0 ? 'Sin Stock' : 'En Stock')}</span>
                    </div>
                </div>
            `;
        });
        
        html += '</div>';
    }

    container.innerHTML = html;

    // Combined filter function
    const applyProductFilters = () => {
        const term = (document.getElementById("searchProductName")?.value || "").toLowerCase();
        const typeFilter = document.getElementById("filterProductType")?.value || "all";
        
        const grid = document.getElementById("productsGrid");
        if (!grid) return;

        const cards = grid.getElementsByClassName("product-card");
        Array.from(cards).forEach(card => {
            const title = card.querySelector(".card-title").innerText.toLowerCase();
            const isRawMaterial = card.dataset.isRawMaterial === "true";
            
            const matchesSearch = title.includes(term);
            const matchesType = typeFilter === "all" || 
                (typeFilter === "raw" && isRawMaterial) || 
                (typeFilter === "final" && !isRawMaterial);
            
            card.style.display = (matchesSearch && matchesType) ? "flex" : "none";
        });
    };

    // Search listener
    const searchInput = document.getElementById("searchProductName");
    if(searchInput) {
        searchInput.addEventListener("input", applyProductFilters);
    }

    // Type filter listener
    const typeFilter = document.getElementById("filterProductType");
    if(typeFilter) {
        typeFilter.addEventListener("change", applyProductFilters);
    }

  } catch (e) {
    console.error("Fetch Products Error:", e);
    container.innerHTML = `<div class="error-state"><p>Error al cargar productos: ${e.message}</p></div>`;
  }
}

/* --- Inventory Logic --- */

async function fetchInventory(container) {
  container.innerHTML = '<div class="loading-spinner"><i class="ph ph-spinner ph-spin"></i> Cargando inventario...</div>';
  try {
    const token = localStorage.getItem("access_token");
    const response = await fetch(`${FULL_API_URL}/products/`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) throw new Error("Error al cargar inventario");

    const products = await response.json();
    window.inventoryProducts = products;

    let html = `
      <div style="margin-bottom: 1.5rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <div>
            <h3>Control de Inventario</h3>
            <p style="color:var(--color-gray); font-size:0.9rem;">Stock actual de productos</p>
          </div>
        </div>
        <div style="display: flex; gap: 1rem; flex-wrap: wrap;">
          <input type="text" id="searchInventory" placeholder="Buscar por nombre..." style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px; flex: 1; min-width: 200px; max-width: 300px;">
          <select id="filterStock" style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px; min-width: 150px;">
            <option value="all">Todos</option>
            <option value="with-stock">Con Stock</option>
            <option value="without-stock">Sin Stock</option>
          </select>
        </div>
      </div>
      <div class="cards-grid" id="inventoryGrid">
    `;

    if (products.length === 0) {
      html += `<div class="empty-state"><i class="ph ph-archive"></i><p>No hay productos en inventario.</p></div>`;
    } else {
      products.forEach(p => {
        const hasStock = p.stock_quantity > 0;
        html += `
          <div class="card product-card" onclick="openInventoryModal('${p.id}')" style="padding: 1rem; display: flex; flex-direction: column; gap: 0.5rem; cursor: pointer; transition: all 0.2s ease;">
            <div style="display: flex; align-items: center; gap: 0.75rem; flex: 1; min-width: 0;">
              <div class="card-icon" style="background-color: #e0f2f1; color: #00695c; width: 40px; height: 40px; border-radius: 8px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                <i class="ph ph-archive" style="font-size: 1.25rem;"></i>
              </div>
              <div style="min-width: 0; flex: 1;">
                <h3 class="card-title" style="margin: 0; font-size: 0.95rem; font-weight: 600; color: #2e2e2e; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${p.name}</h3>
              </div>
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span style="font-size: 0.85rem; color: #7a7a7a;">${p.stock_quantity} ${p.unit}</span>
              <span class="badge ${hasStock ? 'badge-plan' : ''}" style="background: ${hasStock ? '#dcfce7' : '#f1f5f9'}; color: ${hasStock ? '#166534' : '#64748b'}; padding: 0.2rem 0.5rem; border-radius: 4px; font-size: 0.75rem; font-weight: 500;">
                ${hasStock ? 'En Stock' : 'Sin Stock'}
              </span>
            </div>
          </div>
        `;
      });
    }

    html += '</div>';
    container.innerHTML = html;

    // Add search and filter listeners
    setTimeout(() => {
      const searchInput = document.getElementById('searchInventory');
      const filterSelect = document.getElementById('filterStock');
      
      if (searchInput) {
        searchInput.addEventListener('input', (e) => filterInventory(e.target.value, filterSelect?.value));
      }
      if (filterSelect) {
        filterSelect.addEventListener('change', (e) => filterInventory(searchInput?.value, e.target.value));
      }
    }, 100);

  } catch (e) {
    console.error(e);
    container.innerHTML = `<div class="error-state"><p>Error: ${e.message}</p></div>`;
  }
}

function filterInventory(searchTerm = '', filter = 'all') {
  const grid = document.getElementById('inventoryGrid');
  if (!grid) return;
  
  const cards = grid.getElementsByClassName('product-card');
  const term = searchTerm.toLowerCase();
  console.log("Filtering:", filter);
  
  Array.from(cards).forEach(card => {
    const title = card.querySelector('.card-title')?.innerText.toLowerCase() || '';
    // Buscar el número de stock en el card
    const stockMatch = card.innerText.match(/([\d.]+)\s*(kg|u|l|gr|ml)/);
    const stockValue = stockMatch ? parseFloat(stockMatch[1]) : 0;
    const hasStock = stockValue > 0;
    console.log("Card:", title, "stock:", stockValue, "hasStock:", hasStock);
    
    let show = title.includes(term);
    
    // filter === 'with-stock' → mostrar los que tienen stock
    // filter === 'without-stock' → mostrar los que NO tienen stock
    if (filter === 'with-stock' && !hasStock) show = false;
    if (filter === 'without-stock' && hasStock) show = false;
    
    card.style.display = show ? 'flex' : 'none';
  });
}

async function openInventoryModal(productId) {
  const product = window.inventoryProducts?.find(p => p.id === productId);
  if (!product) return;

  // Fetch history
  let transactions = [];
  try {
    const token = localStorage.getItem("access_token");
    const res = await fetch(`${FULL_API_URL}/inventory/history/${productId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.ok) transactions = await res.json();
  } catch (e) {
    console.error(e);
  }

  const typeLabels = {
    'IN': 'Entrada',
    'OUT': 'Salida',
    'PURCHASE': 'Compra',
    'SALE': 'Venta',
    'TRANSFORMATION_INPUT': 'Transformación (Entrada)',
    'TRANSFORMATION_OUTPUT': 'Transformación (Salida)',
    'ADJUSTMENT': 'Ajuste',
    'WASTE': 'Merma',
    'RETURN': 'Devolución'
  };
  
  const typeColors = {
    'IN': '#22c55e',
    'OUT': '#ef4444',
    'PURCHASE': '#22c55e',
    'SALE': '#3b82f6',
    'TRANSFORMATION_INPUT': '#8b5cf6',
    'TRANSFORMATION_OUTPUT': '#8b5cf6',
    'ADJUSTMENT': '#f59e0b',
    'WASTE': '#ef4444',
    'RETURN': '#ec4899'
  };

  const historyHtml = transactions.length > 0 
    ? transactions.map(t => {
        const dateStr = new Date(t.created_at).toLocaleDateString() + ' ' + new Date(t.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        const isOutput = t.transaction_type === 'OUT' || t.transaction_type === 'SALE' || t.transaction_type === 'WASTE' || t.transaction_type === 'TRANSFORMATION_OUTPUT';
        return `
          <div style="display: grid; grid-template-columns: 1fr 80px 120px; gap: 0.5rem; align-items: center; padding: 0.75rem 0; border-bottom: 1px solid #f1f5f9;">
            <span style="color: ${typeColors[t.transaction_type] || '#666'}; font-weight: 500; font-size: 0.9rem;">${typeLabels[t.transaction_type] || t.transaction_type}</span>
            <span style="font-weight: 700; color: ${isOutput ? '#ef4444' : '#22c55e'}; font-size: 0.95rem;">${isOutput ? '-' : '+'}${Math.abs(t.quantity)}</span>
            <span style="color: #9ca3af; font-size: 0.8rem; text-align: right;">${dateStr}</span>
          </div>
        `;
      }).join('')
    : '<p style="color: #9ca3af; text-align: center; padding: 2rem;">Sin movimientos registrados</p>';

  const modalHtml = `
    <div id="modalInventory" class="modal" onclick="if(event.target === this) closeInventoryModal()">
      <div class="modal-content" style="max-width: 600px;">
        <div class="modal-header">
          <h2>${product.name}</h2>
          <button class="btn-close-modal" onclick="closeInventoryModal()"><i class="ph ph-x"></i></button>
        </div>
        <div class="modal-body">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; padding: 1rem; background: #f8fafc; border-radius: 8px;">
            <div>
              <span style="display: block; font-size: 0.8rem; color: #7a7a7a; text-transform: uppercase;">Stock Actual</span>
              <span style="font-size: 1.75rem; font-weight: 700; color: #2e2e2e;">${product.stock_quantity} <small style="font-weight: 400;">${product.unit}</small></span>
            </div>
            <div class="status-indicator ${product.stock_quantity > 0 ? 'status-active' : 'status-inactive'}">
              <span class="status-dot"></span>
              <span style="font-weight: 500;">${product.stock_quantity > 0 ? 'En Stock' : 'Sin Stock'}</span>
            </div>
          </div>
          <div>
            <h4 style="margin: 0 0 1rem 0; font-size: 0.9rem; color: #7a7a7a; text-transform: uppercase;">Historial de Movimientos</h4>
            <div style="max-height: 300px; overflow-y: auto;">
              ${historyHtml}
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="closeInventoryModal()">Cerrar</button>
        </div>
      </div>
    </div>
  `;

  // Remove existing modal if any
  const existing = document.getElementById('modalInventory');
  if (existing) existing.remove();

  document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function closeInventoryModal() {
  const modal = document.getElementById('modalInventory');
  if (modal) {
    modal.classList.add('hidden');
    setTimeout(() => modal.remove(), 300);
  }
}

window.openInventoryModal = openInventoryModal;
window.closeInventoryModal = closeInventoryModal;
window.filterInventory = filterInventory;
window.fetchInventory = fetchInventory;


function renderProductsRows(list) {
    const isEmployee = window.currentUser && window.currentUser.role === 'EMPLOYEE';
    return list.map(p => `
        <tr>
            <td><small>${p.sku}</small></td>
            <td><strong>${p.name}</strong></td>
            <td>${p.unit}</td>
            <td>${p.stock_quantity}</td>
            <td>$${p.base_price}</td>
            <td>${p.is_raw_material ? '<span class="badge" style="background:#eee; color:#333;">Materia Prima</span>' : '<span class="badge" style="background:#e8f5e9; color:#2e7d32;">Venta</span>'}</td>
            ${!isEmployee ? `
            <td>
                <button class="btn-icon-sm" onclick="openProductModal('${p.id}')" title="Editar"><i class="ph ph-pencil-simple"></i></button>
                <button class="btn-icon-sm btn-danger" onclick="deleteProduct('${p.id}')" title="Eliminar"><i class="ph ph-trash"></i></button>
            </td>
            ` : ''}
        </tr>
    `).join("");
}

async function openProductModal(id = null) {
    const modal = document.getElementById("modalProduct");
    const form = document.getElementById("formProduct");
    const title = document.getElementById("modalProductTitle");
    const supplierSelect = document.getElementById("productSupplier");

    form.reset();
    document.getElementById("productId").value = "";

    // Populate Suppliers Dropdown
    if (!window.suppliersData) {
        // Try fetch again if missing
        try {
             const token = localStorage.getItem("access_token");
             const sRes = await fetch(`${FULL_API_URL}/suppliers/`, { headers: { Authorization: `Bearer ${token}` } });
             if(sRes.ok) window.suppliersData = await sRes.json();
        } catch(e) {}
    }
    
    supplierSelect.innerHTML = '<option value="">-- Seleccionar --</option>';
    if (window.suppliersData) {
        window.suppliersData.forEach(s => {
            const option = document.createElement("option");
            option.value = s.id;
            option.textContent = s.name;
            supplierSelect.appendChild(option);
        });
    }

    if (id) {
        title.innerText = "Editar Producto";
        const product = window.productsData.find(p => p.id === id);
        if (product) {
            document.getElementById("productId").value = product.id;
            document.getElementById("productSku").value = product.sku;
            document.getElementById("productName").value = product.name;
            // document.getElementById("productDescription").value = product.description || ""; // Not in formHTML
            document.getElementById("productUnit").value = product.unit;
            document.getElementById("productCost").value = product.cost_price;
            document.getElementById("productBase").value = product.base_price;
            document.getElementById("productStock").value = product.stock_quantity;
            document.getElementById("productExpiration").value = product.expiration_date || "";
            document.getElementById("productIsRawMaterial").checked = product.is_raw_material || false;
            
            if (product.supplier_id) {
                supplierSelect.value = product.supplier_id;
            }
        }
    } else {
        title.innerText = "Nuevo Producto";
    }

    modal.classList.remove("hidden");
}

function closeProductModal() {
    document.getElementById("modalProduct").classList.add("hidden");
}

async function handleSaveProduct(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const originalText = btn.innerText;
    btn.disabled = true;
    btn.innerText = "Guardando...";

    const formData = new FormData(e.target);
    const id = formData.get("id");
    const supplierId = formData.get("supplier_id");
    
    console.log("FormData received:", Object.fromEntries(formData));
    console.log("Supplier ID:", supplierId);
    
    if (!supplierId) {
        showToast("Debes seleccionar un proveedor", "warning");
        btn.disabled = false;
        btn.innerText = originalText;
        return;
    }

    const expDate = formData.get("expiration_date");
    const isRawMaterial = document.getElementById("productIsRawMaterial")?.checked || false;
    
    const payload = {
        sku: formData.get("sku") || null,
        name: formData.get("name"),
        unit: formData.get("unit"),
        cost_price: parseFloat(formData.get("cost_price") || 0),
        base_price: parseFloat(formData.get("base_price") || 0),
        stock_quantity: parseFloat(formData.get("stock_quantity") || 0),
        expiration_date: expDate ? expDate : null,
        is_raw_material: isRawMaterial,
        supplier_id: supplierId
    };

    console.log("Payload:", JSON.stringify(payload));

    try {
        const token = localStorage.getItem("access_token");
        const method = id ? "PATCH" : "POST";
        const url = id 
            ? `${FULL_API_URL}/products/${id}`
            : `${FULL_API_URL}/products/`; 

        console.log("Sending request to:", url);

        const response = await fetch(url, {
            method: method,
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        console.log("Response status:", response.status);
        
        if (!response.ok) {
            const err = await response.json().catch(()=>({}));
            console.error("Error response:", err);
            throw new Error(err.detail || "Error al guardar producto");
        }

        const result = await response.json();
        console.log("Success:", result);

        showToast(id ? "Producto actualizado" : "Producto creado");
        closeProductModal();
        fetchProducts(document.getElementById("dynamic-content"));

    } catch (error) {
        console.error(error);
        showToast(error.message, "error");
    } finally {
        btn.disabled = false;
        btn.innerText = originalText;
    }
}

async function openProductDetailsModal(id) {
    const modal = document.getElementById("modalProductDetails");
    const content = document.getElementById("productDetailsContent");
    const footer = document.getElementById("productDetailsFooter");
    
    content.innerHTML = '<div class="loading-spinner"><i class="ph ph-spinner ph-spin"></i> Cargando...</div>';
    modal.classList.remove("hidden");

    try {
        const product = window.productsData.find(p => p.id === id);
        if (!product) throw new Error("Producto no encontrado locally");
        
        // Find Supplier Name
        let supplierName = "Cargando...";
        if (window.suppliersData) {
            const s = window.suppliersData.find(s => s.id === product.supplier_id);
            supplierName = s ? s.name : "Desconocido";
        } else {
            // Try fetch if missing
             try {
                 const token = localStorage.getItem("access_token");
                 const sRes = await fetch(`${FULL_API_URL}/suppliers/${product.supplier_id}`, { headers: { Authorization: `Bearer ${token}` } });
                 if(sRes.ok) {
                     const s = await sRes.json();
                     supplierName = s.name;
                 } else {
                     supplierName = "No encontrado";
                 }
             } catch(e) { supplierName = "-"; }
        }

        const isEmployee = window.currentUser && window.currentUser.role === 'EMPLOYEE';
        
        let html = `
            <div style="display:flex; gap:1rem; align-items:flex-start;">
                <div style="background:#e0f2f1; padding:1rem; border-radius:8px; color:#00695c;">
                    <i class="ph ph-${product.is_raw_material ? 'grains' : 'package'}" style="font-size:3rem;"></i>
                </div>
                <div style="flex:1;">
                    <h3 style="margin:0; font-size:1.5rem;">${product.name}</h3>
                    <p style="color:var(--text-muted); margin:0;">${product.sku}</p>
                    ${product.is_raw_material 
                        ? '<span class="badge" style="background:#eee; color:#333; margin-top:0.5rem;">Materia Prima</span>' 
                        : '<span class="badge" style="background:#e8f5e9; color:#2e7d32; margin-top:0.5rem;">Venta</span>'}
                </div>
            </div>
            
            <div style="margin-top:2rem; display:grid; grid-template-columns:1fr 1fr; gap:1.5rem;">
                <div>
                    <label style="font-size:0.85rem; color:var(--text-muted);">Stock Actual</label>
                    <div style="font-size:1.2rem; font-weight:600;">${product.stock_quantity} ${product.unit}</div>
                </div>
                <div>
                    <label style="font-size:0.85rem; color:var(--text-muted);">Proveedor</label>
                    <div style="font-size:1.1rem;">${supplierName}</div>
                </div>
                <div>
                    <label style="font-size:0.85rem; color:var(--text-muted);">Precio Costo</label>
                    <div style="font-size:1.1rem;">$${product.cost_price}</div>
                </div>
                <div>
                    <label style="font-size:0.85rem; color:var(--text-muted);">Precio Base</label>
                    <div style="font-size:1.1rem;">$${product.base_price}</div>
                </div>
                 <div>
                    <label style="font-size:0.85rem; color:var(--text-muted);">Vencimiento</label>
                    <div style="font-size:1.1rem;">${product.expiration_date ? new Date(product.expiration_date).toLocaleDateString() : '-'}</div>
                </div>
            </div>
        `;
        
        content.innerHTML = html;
        
        // Actions Footer
        if (!isEmployee) {
            footer.innerHTML = `
                <button class="btn btn-secondary" onclick="closeProductDetailsModal()">Cerrar</button>
                <div style="flex:1;"></div>
                <button class="btn btn-primary" onclick="openProductModal('${product.id}'); closeProductDetailsModal();" style="margin-right:0.5rem;">
                    <i class="ph ph-pencil-simple"></i> Editar
                </button>
                <button class="btn btn-danger" onclick="deleteProduct('${product.id}'); closeProductDetailsModal();">
                    <i class="ph ph-trash"></i> Eliminar
                </button>
            `;
        } else {
             footer.innerHTML = `<button class="btn btn-secondary" onclick="closeProductDetailsModal()">Cerrar</button>`;
        }

    } catch(e) {
        content.innerHTML = `<p class="error">Error al cargar detalles: ${e.message}</p>`;
    }
}

function closeProductDetailsModal() {
    document.getElementById("modalProductDetails").classList.add("hidden");
}

let productToDeleteId = null;

function deleteProduct(id) {
    productToDeleteId = id;
    document.getElementById("deleteProductId").value = id;
    document.getElementById("modalDeleteProduct").classList.remove("hidden");
}

function closeDeleteProductModal() {
    document.getElementById("modalDeleteProduct").classList.add("hidden");
    productToDeleteId = null;
}

async function confirmDeleteProduct() {
    if (!productToDeleteId) return;

    const btn = document.querySelector('#modalDeleteProduct .btn-danger');
    const originalText = btn.innerText;
    btn.disabled = true;
    btn.innerText = "Eliminando...";

    try {
        const token = localStorage.getItem("access_token");
        const response = await fetch(`${FULL_API_URL}/products/${productToDeleteId}`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` }
        });

        if (!response.ok) {
            throw new Error("Error al eliminar producto");
        }

        showToast("Producto eliminado");
        closeDeleteProductModal();
        fetchProducts(document.getElementById("dynamic-content"));
    } catch (error) {
        showToast(error.message, "error");
        closeDeleteProductModal();
    } finally {
        btn.disabled = false;
        btn.innerText = originalText;
    }
}

// Bind Events for Product
document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("formProduct");
    if(form) form.addEventListener("submit", handleSaveProduct);
});

// Windows Exports for Products
window.openProductModal = openProductModal;
window.closeProductModal = closeProductModal;
window.deleteProduct = deleteProduct;
window.fetchProducts = fetchProducts;
window.openProductDetailsModal = openProductDetailsModal;
window.closeProductDetailsModal = closeProductDetailsModal;
window.closeDeleteProductModal = closeDeleteProductModal;
window.confirmDeleteProduct = confirmDeleteProduct;

/* --- Requests Logic --- */

async function fetchRequests(container) {
  container.innerHTML =
    '<div class="loading-spinner"><i class="ph ph-spinner ph-spin"></i> Cargando solicitudes...</div>';
  try {
    const token = localStorage.getItem("access_token");
    const response = await fetch(`${FULL_API_URL}/request/`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
    }

    const requests = await response.json();
    window.requestsData = requests; // Store for ref

    // Ensure we have products for the modal
    if (!window.productsData) {
         try {
             const pRes = await fetch(`${FULL_API_URL}/products/`, { headers: { Authorization: `Bearer ${token}` } });
             if(pRes.ok) window.productsData = await pRes.json();
         } catch(e) {}
    }

    let html = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
            <div style="flex:1;"></div>
            <button class="btn-primary" onclick="openRequestModal()" style="width: auto; padding: 0.5rem 1rem; font-size: 0.9rem;">
                <i class="ph ph-plus"></i> Nueva Solicitud
            </button>
        </div>
        <div class="table-container card">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Fecha</th>
                        <th>Solicitante</th>
                        <th>Estado</th>
                        <th>Items</th>
                        <th>Acciones</th>
                    </tr>
                </thead>
                <tbody id="requestsTableBody">
    `;

    if (requests.length === 0) {
        html += `<tr><td colspan="5" style="text-align:center; padding: 2rem;">No hay solicitudes registradas.</td></tr>`;
    } else {
        html += renderRequestsRows(requests);
    }

    html += `</tbody></table></div>`;
    container.innerHTML = html;

  } catch (e) {
    console.error("Fetch Requests Error:", e);
    container.innerHTML = `<div class="error-state"><p>Error al cargar solicitudes: ${e.message}</p></div>`;
  }
}

function renderRequestsRows(list) {
    const isCompany = window.currentUser && (window.currentUser.role === 'COMPANY' || window.currentUser.role === 'ADMIN');

    return list.map(r => {
        const dateStr = new Date(r.created_at).toLocaleDateString();
        // user_id might be just ID. Ideally backend sends name or we look it up if we have usersData.
        // For now, show "Usuario" or try to find it.
        let userName = "Usuario";
        if (window.usersData) {
            const u = window.usersData.find(u => u.id === r.user_id);
            if(u) userName = u.full_name || u.username;
        }

        const statusColors = {
            PENDING: "#f59f00",
            APPROVED: "#2fb344",
            REJECTED: "#d63939",
            CANCELLED: "#999"
        };
        const statusLabel = {
            PENDING: "Pendiente",
            APPROVED: "Aprobada",
            REJECTED: "Rechazada",
            CANCELLED: "Cancelada"
        }[r.status] || r.status;

        // Items count
        const itemCount = r.items ? r.items.length : 0;

        return `
        <tr onclick="openRequestDetailsModal('${r.id}')" style="cursor: pointer;">
            <td>${dateStr}</td>
            <td>${userName}</td>
            <td><span class="status-badge" style="background-color: ${statusColors[r.status] || '#999'}; color: white;">${statusLabel}</span></td>
            <td>${itemCount}</td>
            <td onclick="event.stopPropagation();">
                ${(r.status === 'PENDING' && isCompany) ? `
                    <button class="btn-icon-sm" onclick="updateRequestStatus('${r.id}', 'APPROVED')" title="Aprobar"><i class="ph ph-check" style="color:green;"></i></button>
                    <button class="btn-icon-sm" onclick="updateRequestStatus('${r.id}', 'REJECTED')" title="Rechazar"><i class="ph ph-x" style="color:red;"></i></button>
                ` : ''}
            </td>
        </tr>
        `;
    }).join("");
}

function openRequestDetailsModal(requestId) {
    const request = window.requestsData.find(r => r.id === requestId);
    if (!request) return;

    const isCompany = window.currentUser && (window.currentUser.role === 'COMPANY' || window.currentUser.role === 'ADMIN');
    const canAction = request.status === 'PENDING' && isCompany;

    const statusColors = {
        PENDING: "#f59f00",
        APPROVED: "#2fb344",
        REJECTED: "#d63939",
        CANCELLED: "#999"
    };
    const statusLabel = {
        PENDING: "Pendiente",
        APPROVED: "Aprobada",
        REJECTED: "Rechazada",
        CANCELLED: "Cancelada"
    }[request.status] || request.status;

    let userName = "Usuario";
    if (window.usersData) {
        const u = window.usersData.find(u => u.id === request.user_id);
        if (u) userName = u.full_name || u.username;
    }

    let itemsHtml = '';
    if (request.items && request.items.length > 0) {
        itemsHtml = '<table style="width: 100%; border-collapse: collapse; margin-top: 1rem;"><thead><tr style="border-bottom: 1px solid #ddd;"><th style="text-align: left; padding: 0.5rem;">Producto</th><th style="text-align: right; padding: 0.5rem;">Cantidad</th></tr></thead><tbody>';
        request.items.forEach(item => {
            const productName = item.product ? item.product.name : 'Producto desconocido';
            itemsHtml += `<tr style="border-bottom: 1px solid #eee;"><td style="padding: 0.5rem;">${productName}</td><td style="text-align: right; padding: 0.5rem;">${item.quantity}</td></tr>`;
        });
        itemsHtml += '</tbody></table>';
    } else {
        itemsHtml = '<p style="color: #999;">Sin items</p>';
    }

    const modalHtml = `
        <div id="modalRequestDetails" class="modal" onclick="if(event.target === this) closeRequestDetailsModal()">
            <div class="modal-content" style="max-width: 500px;">
                <div class="modal-header">
                    <h2>Detalles de Solicitud</h2>
                    <button class="btn-close-modal" onclick="closeRequestDetailsModal()"><i class="ph ph-x"></i></button>
                </div>
                <div class="modal-body">
                    <div style="margin-bottom: 1rem;">
                        <strong>Solicitante:</strong> ${userName}
                    </div>
                    <div style="margin-bottom: 1rem;">
                        <strong>Fecha:</strong> ${new Date(request.created_at).toLocaleDateString()}
                    </div>
                    <div style="margin-bottom: 1rem;">
                        <strong>Estado:</strong> <span class="status-badge" style="background-color: ${statusColors[request.status] || '#999'}; color: white;">${statusLabel}</span>
                    </div>
                    <div style="margin-bottom: 1rem;">
                        <strong>Items:</strong>
                        ${itemsHtml}
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" onclick="closeRequestDetailsModal()">Cerrar</button>
                    ${canAction ? `
                        <button type="button" class="btn btn-success" onclick="updateRequestStatus('${request.id}', 'APPROVED'); closeRequestDetailsModal();">Aprobar</button>
                        <button type="button" class="btn btn-danger" onclick="updateRequestStatus('${request.id}', 'REJECTED'); closeRequestDetailsModal();">Rechazar</button>
                    ` : ''}
                </div>
            </div>
        </div>
    `;

    // Remove existing modal if any
    const existingModal = document.getElementById("modalRequestDetails");
    if (existingModal) existingModal.remove();

    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function closeRequestDetailsModal() {
    const modal = document.getElementById("modalRequestDetails");
    if (modal) {
        modal.classList.add("hidden");
        setTimeout(() => modal.remove(), 300);
    }
}

function openRequestModal() {
    const modal = document.getElementById("modalRequest");
    const container = document.getElementById("requestItemsContainer");
    
    // Clear previous items
    container.innerHTML = "";
    
    // Add one initial row
    addRequestItemRow();

    modal.classList.remove("hidden");
}

function closeRequestModal() {
    document.getElementById("modalRequest").classList.add("hidden");
}

function addRequestItemRow() {
    const container = document.getElementById("requestItemsContainer");
    const rowId = Date.now(); // simple unique id for the row

    // Build options
    let options = '<option value="">-- Producto --</option>';
    if (window.productsData) {
        window.productsData.forEach(p => {
            options += `<option value="${p.id}">${p.name} (${p.unit})</option>`;
        });
    }

    const div = document.createElement("div");
    div.className = "request-item-row";
    div.style = "display: grid; grid-template-columns: 1fr 100px 40px; gap: 0.5rem; align-items: center;";
    div.innerHTML = `
        <select name="product_id[]" required style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
            ${options}
        </select>
        <input type="number" name="quantity[]" required min="1" placeholder="Cant." style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
        <button type="button" class="btn-icon-sm btn-danger" onclick="this.parentElement.remove()" title="Quitar">
            <i class="ph ph-trash"></i>
        </button>
    `;
    container.appendChild(div);
}

async function handleCreateRequest(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const originalText = btn.innerText;
    btn.disabled = true;
    btn.innerText = "Enviando...";

    // Collect Data manually because name="product_id[]" isn't standard in FormData to JSON
    const productSelects = document.getElementsByName("product_id[]");
    const quantityInputs = document.getElementsByName("quantity[]");
    
    const items = [];
    for(let i=0; i<productSelects.length; i++) {
        const pid = productSelects[i].value;
        const qty = parseInt(quantityInputs[i].value);
        if(pid && qty > 0) {
            items.push({ product_id: pid, quantity: qty });
        }
    }

    if (items.length === 0) {
        showToast("Debes agregar al menos un producto", "warning");
        btn.disabled = false;
        btn.innerText = originalText;
        return;
    }

    const payload = { items: items };

    try {
        const token = localStorage.getItem("access_token");
        const response = await fetch(`${FULL_API_URL}/request/`, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
             const err = await response.json().catch(()=>({}));
             throw new Error(err.detail || "Error al crear solicitud");
        }

        showToast("Solicitud creada exitosamente");
        closeRequestModal();
        fetchRequests(document.getElementById("dynamic-content"));

    } catch (error) {
        console.error(error);
        showToast(error.message, "error");
    } finally {
        btn.disabled = false;
        btn.innerText = originalText;
    }
}

async function updateRequestStatus(id, status) {
    if (!confirm(`¿Estás seguro de cambiar el estado a ${status}?`)) return;

    try {
        const token = localStorage.getItem("access_token");
        // Endpoint: PATCH /request/{id}/status?status=APPROVED (query param or body?)
        // Plan says: PATCH /requests/{id}/status
        // Likely Body: { status: "APPROVED" } or Query param. 
        // Let's assume Body as it is cleaner for PATCH. Wait, typical FastAPI: maybe query param if simple.
        // Let's check api.py or assume standard body.
        // Actually, let's try Query param first as it's common for simple status updates, or Body.
        // Plan says: update_request_status(..., new_status: RequestStatus, ...).
        // I will send as BODY just in case: { status: status } doesn't match if schema expects something else.
        // If it was query param: /request/{id}/status?new_status=APPROVED
       
        // Let's try Query Param "new_status" based on Plan wording "new_status: RequestStatus".
        const response = await fetch(`${FULL_API_URL}/request/${id}/${status}`, {
            method: "PATCH",
            headers: { Authorization: `Bearer ${token}` }
        });

        if (!response.ok) {
             const err = await response.json().catch(()=>({}));
             throw new Error(err.detail || "Error al actualizar estado");
        }

        showToast("Estado actualizado");
        fetchRequests(document.getElementById("dynamic-content"));

    } catch (error) {
        showToast(error.message, "error");
    }
}

// Bind Events
document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("formRequest");
    if(form) form.addEventListener("submit", handleCreateRequest);
});

// Windows Exports
window.openRequestModal = openRequestModal;
window.closeRequestModal = closeRequestModal;
window.addRequestItemRow = addRequestItemRow;
window.updateRequestStatus = updateRequestStatus;
window.fetchRequests = fetchRequests;
window.openRequestDetailsModal = openRequestDetailsModal;
window.closeRequestDetailsModal = closeRequestDetailsModal;

/* --- Production Transforms Logic --- */

async function fetchTransforms(container) {
  container.innerHTML = '<div class="loading-spinner"><i class="ph ph-spinner ph-spin"></i> Cargando transformaciones...</div>';
  try {
    const token = localStorage.getItem("access_token");
    const response = await fetch(`${FULL_API_URL}/production/transforms`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) throw new Error("Error al cargar transformaciones");

    const transforms = await response.json();
    window.transformsData = transforms;

    let html = `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
        <div>
          <h3>Historial de Transformaciones</h3>
          <p style="color:var(--color-gray); font-size:0.9rem;">Verifica las transformaciones de productos realizadas</p>
        </div>
        <button class="btn btn-primary" onclick="openTransformModal()" style="width: auto; padding: 0.5rem 1rem; font-size: 0.9rem;">
          <i class="ph ph-plus"></i> Nueva Transformación
        </button>
      </div>
    `;

    if (transforms.length === 0) {
      html += `<div class="empty-state"><i class="ph ph-arrows-split"></i><p>No hay transformaciones registradas.</p></div>`;
    } else {
      html += `
        <div class="table-container card">
          <table class="data-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Realizado por</th>
                <th>Detalles</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
      `;
      
      transforms.forEach(t => {
        const dateStr = new Date(t.created_at).toLocaleDateString() + ' ' + new Date(t.created_at).toLocaleTimeString();
        
        html += `
          <tr>
            <td>${dateStr}</td>
            <td>${t.user_full_name || t.user?.full_name || t.user_name || 'Usuario'}</td>
            <td>
              <small style="color: var(--color-gray);">
                ${t.inputs?.length || 0} entrada(s) → ${t.outputs?.length || 0} salida(s)
              </small>
            </td>
            <td><span class="status-badge active">Completado</span></td>
            <td>
              <button class="btn-icon-sm" onclick="window.viewTransformDetails('${t.id}')" title="Ver detalles">
                <i class="ph ph-eye"></i>
              </button>
            </td>
          </tr>
        `;
      });

      html += '</tbody></table></div>';
    }

    container.innerHTML = html;

  } catch (e) {
    console.error(e);
    container.innerHTML = `<div class="error-state"><p>Error: ${e.message}</p></div>`;
  }
}

function openTransformModal() {
  const existingModal = document.getElementById("modalTransform");
  if (existingModal) {
    existingModal.classList.remove("hidden");
    loadTransformProducts();
    return;
  }
  
  const modalHtml = createTransformModalHTML();
  document.body.insertAdjacentHTML('beforeend', modalHtml);
  loadTransformProducts();
}

function closeTransformModal() {
  const modal = document.getElementById("modalTransform");
  if (modal) {
    modal.classList.add("hidden");
    setTimeout(() => modal.remove(), 300);
  }
}

async function loadTransformProducts() {
  if (!window.productsData) {
    try {
      const token = localStorage.getItem("access_token");
      const res = await fetch(`${FULL_API_URL}/products/`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) window.productsData = await res.json();
    } catch (e) { console.error(e); }
  }
  
  const rawMaterials = window.productsData ? window.productsData.filter(p => p.is_raw_material) : [];
  const allProducts = window.productsData || [];
  
  const inputOptions = rawMaterials.length > 0 
    ? '<option value="">Seleccionar materia prima</option>' + rawMaterials.map(p => `<option value="${p.id}">${p.name} (Stock: ${p.stock_quantity} ${p.unit})</option>`).join('')
    : '<option value="">No hay materias primas</option>';
    
  const outputOptions = allProducts.length > 0 
    ? '<option value="">Seleccionar producto</option>' + allProducts.map(p => `<option value="${p.id}">${p.name} (Stock: ${p.stock_quantity} ${p.unit})</option>`).join('')
    : '<option value="">No hay productos</option>';
  
  const inputSelect = document.getElementById("transformInputProduct");
  const outputSelect = document.getElementById("transformOutputProduct");
  
  if (inputSelect) inputSelect.innerHTML = inputOptions;
  if (outputSelect) outputSelect.innerHTML = outputOptions;
}

function addTransformInputRow() {
  const container = document.getElementById("transformInputsContainer");
  if (!container) return;
  
  const rawMaterials = window.productsData ? window.productsData.filter(p => p.is_raw_material) : [];
  const options = rawMaterials.length > 0 
    ? rawMaterials.map(p => `<option value="${p.id}">${p.name} (Stock: ${p.stock_quantity} ${p.unit})</option>`).join('')
    : '';
  
  const row = document.createElement("div");
  row.className = 'transform-row';
  row.style = "display: grid; grid-template-columns: 1fr 100px 40px; gap: 0.5rem; align-items: center; margin-bottom: 0.5rem;";
  row.innerHTML = `
    <select name="input_product[]" required style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
      <option value="">Seleccionar materia prima</option>
      ${options}
    </select>
    <input type="number" name="input_quantity[]" required min="0.01" step="0.01" placeholder="Cant." style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
    <button type="button" class="btn-icon-sm btn-danger" onclick="this.parentElement.remove()"><i class="ph ph-trash"></i></button>
  `;
  container.appendChild(row);
}

function addTransformOutputRow() {
  const container = document.getElementById("transformOutputsContainer");
  if (!container) return;
  
  const options = window.productsData && window.productsData.length > 0 
    ? window.productsData.map(p => `<option value="${p.id}">${p.name} (Stock: ${p.stock_quantity} ${p.unit})</option>`).join('')
    : '';
  
  const row = document.createElement("div");
  row.className = 'transform-row';
  row.style = "display: grid; grid-template-columns: 1fr 100px 40px; gap: 0.5rem; align-items: center; margin-bottom: 0.5rem;";
  row.innerHTML = `
    <select name="output_product[]" required style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
      <option value="">Seleccionar producto</option>
      ${options}
    </select>
    <input type="number" name="output_quantity[]" required min="0.01" step="0.01" placeholder="Cant." style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
    <button type="button" class="btn-icon-sm btn-danger" onclick="this.parentElement.remove()"><i class="ph ph-trash"></i></button>
  `;
  container.appendChild(row);
}

async function handleCreateTransform(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button[type="submit"]');
  const originalText = btn.innerText;
  btn.disabled = true;
  btn.innerText = "Creando...";

  const inputProducts = document.getElementsByName("input_product[]");
  const inputQuantities = document.getElementsByName("input_quantity[]");
  const outputProducts = document.getElementsByName("output_product[]");
  const outputQuantities = document.getElementsByName("output_quantity[]");

  const inputs = [];
  for (let i = 0; i < inputProducts.length; i++) {
    if (inputProducts[i].value && inputQuantities[i].value) {
      inputs.push({ product_id: inputProducts[i].value, quantity: parseFloat(inputQuantities[i].value) });
    }
  }

  const outputs = [];
  for (let i = 0; i < outputProducts.length; i++) {
    if (outputProducts[i].value && outputQuantities[i].value) {
      outputs.push({ product_id: outputProducts[i].value, quantity: parseFloat(outputQuantities[i].value) });
    }
  }

  if (inputs.length === 0 || outputs.length === 0) {
    showToast("Debes agregar al menos un producto de entrada y uno de salida", "warning");
    btn.disabled = false;
    btn.innerText = originalText;
    return;
  }

  try {
    const token = localStorage.getItem("access_token");
    const payload = { inputs, outputs };
    console.log("Enviando transformación:", JSON.stringify(payload));
    
    const res = await fetch(`${FULL_API_URL}/production/transform`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    console.log("Respuesta:", res.status);
    
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      console.error("Error:", err);
      throw new Error(err.detail || "Error al crear transformación");
    }

    const result = await res.json();
    console.log("Éxito:", result);
    
    const productsRes = await fetch(`${FULL_API_URL}/products/`, { headers: { Authorization: `Bearer ${token}` } });
    if (productsRes.ok) window.productsData = await productsRes.json();
    
    showToast("Transformación creada exitosamente");
    closeTransformModal();
    fetchTransforms(document.getElementById("dynamic-content"));
  } catch (error) {
    console.error("Error completo:", error);
    showToast(error.message, "error");
  } finally {
    btn.disabled = false;
    btn.innerText = originalText;
  }
}

function createTransformModalHTML() {
  const rawMaterials = window.productsData ? window.productsData.filter(p => p.is_raw_material) : [];
  const allProducts = window.productsData || [];
  
  const inputOptions = rawMaterials.length > 0 
    ? rawMaterials.map(p => `<option value="${p.id}">${p.name} (Stock: ${p.stock_quantity} ${p.unit})</option>`).join('')
    : '<option value="">No hay materias primas</option>';
    
  const outputOptions = allProducts.length > 0 
    ? allProducts.map(p => `<option value="${p.id}">${p.name} (Stock: ${p.stock_quantity} ${p.unit})</option>`).join('')
    : '<option value="">No hay productos</option>';
  
  return `
    <div id="modalTransform" class="modal" onclick="if(event.target === this) closeTransformModal()">
      <div class="modal-content" style="max-width: 700px; display: flex; flex-direction: column; max-height: 90vh;">
        <div class="modal-header" style="flex-shrink: 0;">
          <h2>Nueva Transformación</h2>
          <button class="btn-close-modal" onclick="closeTransformModal()"><i class="ph ph-x"></i></button>
        </div>
        <form id="formTransform" onsubmit="handleCreateTransform(event)" style="display: flex; flex-direction: column; flex: 1; min-height: 0; overflow: hidden;">
          <div class="modal-body" style="flex: 1; overflow-y: auto; padding: 1.5rem;">
            <div style="margin-bottom: 1.5rem;">
              <h4 style="margin: 0 0 0.75rem 0; color: #2e2e2e; font-size: 0.9rem; font-weight: 600;">Productos de Entrada (Materias Primas)</h4>
              <p style="margin: 0 0 0.75rem 0; font-size: 0.8rem; color: #7a7a7a;">Selecciona los productos que se consumirán</p>
              <div id="transformInputsContainer" style="margin-bottom: 0.75rem;">
                <div class="transform-row" style="display: grid; grid-template-columns: 1fr 100px 40px; gap: 0.5rem; align-items: center; margin-bottom: 0.5rem;">
                  <select name="input_product[]" required style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
                    <option value="">Seleccionar materia prima</option>
                    ${inputOptions}
                  </select>
                  <input type="number" name="input_quantity[]" required min="0.01" step="0.01" placeholder="Cant." style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
                  <button type="button" class="btn-icon-sm btn-danger" onclick="this.parentElement.remove()"><i class="ph ph-trash"></i></button>
                </div>
              </div>
              <button type="button" class="btn btn-secondary" onclick="addTransformInputRow()" style="font-size: 0.8rem; padding: 0.4rem 0.8rem;">+ Agregar Entrada</button>
            </div>
            <div>
              <h4 style="margin: 0 0 0.75rem 0; color: #2e2e2e; font-size: 0.9rem; font-weight: 600;">Productos de Salida (Resultado)</h4>
              <p style="margin: 0 0 0.75rem 0; font-size: 0.8rem; color: #7a7a7a;">Selecciona los productos que se crearán</p>
              <div id="transformOutputsContainer" style="margin-bottom: 0.75rem;">
                <div class="transform-row" style="display: grid; grid-template-columns: 1fr 100px 40px; gap: 0.5rem; align-items: center; margin-bottom: 0.5rem;">
                  <select name="output_product[]" required style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
                    <option value="">Seleccionar producto</option>
                    ${outputOptions}
                  </select>
                  <input type="number" name="output_quantity[]" required min="0.01" step="0.01" placeholder="Cant." style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
                  <button type="button" class="btn-icon-sm btn-danger" onclick="this.parentElement.remove()"><i class="ph ph-trash"></i></button>
                </div>
              </div>
              <button type="button" class="btn btn-secondary" onclick="addTransformOutputRow()" style="font-size: 0.8rem; padding: 0.4rem 0.8rem;">+ Agregar Salida</button>
            </div>
          </div>
          <div class="modal-footer" style="flex-shrink: 0;">
            <button type="button" class="btn btn-secondary" onclick="closeTransformModal()">Cancelar</button>
            <button type="submit" class="btn btn-primary">Transformar</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

window.addTransformInputRow = addTransformInputRow;
window.addTransformOutputRow = addTransformOutputRow;
window.handleCreateTransform = handleCreateTransform;

window.fetchTransforms = fetchTransforms;
window.openTransformModal = openTransformModal;
window.closeTransformModal = closeTransformModal;

/* --- View Transform Details --- */
async function viewTransformDetails(transformId) {
  const transform = window.transformsData?.find(t => t.id === transformId);
  if (!transform) return;

  const products = window.productsData || [];
  const dateStr = new Date(transform.created_at).toLocaleString();

  const renderItems = (items, title) => {
    if (!items || items.length === 0) return `<p style="color:#888;">Sin ${title.toLowerCase()}</p>`;
    
    let html = `<table class="data-table" style="font-size: 0.85rem; margin-bottom: 0.5rem;"><thead><tr><th>Producto</th><th>Cantidad</th></tr></thead><tbody>`;
    items.forEach(item => {
      const product = products.find(p => p.id === item.product_id);
      html += `<tr><td>${product?.name || item.product_id}</td><td>${item.quantity}</td></tr>`;
    });
    html += '</tbody></table>';
    return html;
  };

  const modal = document.createElement("div");
  modal.className = "modal";
  modal.innerHTML = `
    <div class="modal-content" style="max-width: 600px;">
      <div class="modal-header">
        <h2>Detalles de Transformación</h2>
        <button class="btn-close-modal" onclick="this.closest('.modal').remove()"><i class="ph ph-x"></i></button>
      </div>
      <div class="modal-body">
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1.5rem;">
          <div><p style="color: var(--text-muted); margin: 0; font-size: 0.8rem;">Fecha</p><p style="margin: 0; font-weight: 500;">${dateStr}</p></div>
          <div><p style="color: var(--text-muted); margin: 0; font-size: 0.8rem;">Realizado por</p><p style="margin: 0;">${transform.user_full_name || transform.user?.full_name || transform.user_name || 'Usuario'}</p></div>
        </div>

        <h4 style="margin: 1rem 0 0.5rem;">Entradas (Insumos)</h4>
        ${renderItems(transform.inputs, 'entradas')}

        <h4 style="margin: 1rem 0 0.5rem;">Salidas (Productos)</h4>
        ${renderItems(transform.outputs, 'salidas')}

        ${transform.notes ? `<p style="margin-top: 1rem; color: var(--text-muted);"><strong>Notas:</strong> ${transform.notes}</p>` : ''}
      </div>
      <div class="modal-footer">
        <button class="btn btn-primary" onclick="this.closest('.modal').remove()">Cerrar</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
}

window.viewTransformDetails = viewTransformDetails;

/* --- Sales Channels Logic --- */

async function fetchSalesChannels(container) {
  container.innerHTML = '<div class="loading-spinner"><i class="ph ph-spinner ph-spin"></i> Cargando canales de venta...</div>';
  try {
    const token = localStorage.getItem("access_token");
    const response = await fetch(`${FULL_API_URL}/sales/channels`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) throw new Error("Error al cargar canales de venta");

    const channels = await response.json();
    window.salesChannelsData = channels;

    let html = `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
        <div>
          <h3>Canales de Venta</h3>
          <p style="color:var(--color-gray); font-size:0.9rem;">Administra los canales donde vendés tus productos</p>
        </div>
        <button class="btn btn-primary" onclick="openSalesChannelModal()" style="width: auto; padding: 0.5rem 1rem; font-size: 0.9rem;">
          <i class="ph ph-plus"></i> Nuevo Canal
        </button>
      </div>
    `;

    if (channels.length === 0) {
      html += `<div class="empty-state"><i class="ph ph-storefront"></i><p>No hay canales de venta registrados.</p></div>`;
    } else {
      html += `<div class="cards-grid" id="salesChannelsGrid">`;
      
      channels.forEach(ch => {
        const isActive = ch.is_active !== false;
        html += `
          <div class="card" style="padding: 1rem; display: flex; justify-content: space-between; align-items: center; cursor: pointer;" onclick="openSalesChannelDetailsModal('${ch.id}')">
            <div style="display: flex; align-items: center; gap: 0.75rem; flex: 1;">
              <div class="card-icon" style="background-color: #e8f5e9; color: #2e7d32; width: 40px; height: 40px; border-radius: 8px; display: flex; align-items: center; justify-content: center;">
                <i class="ph ph-storefront" style="font-size: 1.25rem;"></i>
              </div>
              <div>
                <h3 class="card-title" style="margin: 0; font-size: 0.95rem; font-weight: 600;">${ch.name}</h3>
                <p style="margin: 0; font-size: 0.8rem; color: var(--text-muted);">Comisión: ${(ch.commission_rate * 100).toFixed(0)}%</p>
              </div>
            </div>
            <span class="status-badge ${isActive ? 'active' : 'inactive'}">${isActive ? 'Activo' : 'Inactivo'}</span>
          </div>
        `;
      });
      
      html += '</div>';
    }

    container.innerHTML = html;

  } catch (e) {
    console.error("Fetch Sales Channels Error:", e);
    container.innerHTML = `<div class="error-state"><p>Error al cargar canales: ${e.message}</p></div>`;
  }
}

function openSalesChannelModal(channelId = null) {
  const existingModal = document.getElementById("modalSalesChannel");
  if (existingModal) {
    existingModal.classList.remove("hidden");
    if (channelId) {
      loadSalesChannelForEdit(channelId);
    } else {
      document.getElementById("salesChannelForm").reset();
      document.getElementById("salesChannelId").value = "";
      document.getElementById("modalSalesChannelTitle").innerText = "Nuevo Canal de Venta";
    }
    return;
  }

  // Crear nuevo modal
  const modal = document.createElement("div");
  modal.id = "modalSalesChannel";
  modal.className = "modal";
  
  // Si hay channelId para editar, cargar los datos antes de crear el modal
  if (channelId) {
    const channel = window.salesChannelsData?.find(c => c.id === channelId);
    const isActive = channel?.is_active !== false;
    modal.innerHTML = `
      <div class="modal-content">
        <div class="modal-header">
          <h2 id="modalSalesChannelTitle">Editar Canal de Venta</h2>
          <button class="btn-close-modal" onclick="closeSalesChannelModal()"><i class="ph ph-x"></i></button>
        </div>
        <form id="salesChannelForm">
          <input type="hidden" id="salesChannelId" value="${channelId}" />
          <div class="modal-body">
            <div class="form-group">
              <label for="salesChannelName">Nombre del Canal</label>
              <input type="text" id="salesChannelName" name="name" required placeholder="Ej. Local, Delivery, Mayorista" value="${channel?.name || ''}" />
            </div>
            <div class="form-group">
              <label for="salesChannelCommission">Tasa de Comisión (0-1)</label>
              <input type="number" id="salesChannelCommission" name="commission_rate" value="${channel?.commission_rate || 0}" min="0" max="1" step="0.01" />
              <small style="color: var(--text-muted);">Ej: 0.10 = 10% de comisión</small>
            </div>
            <div class="form-group">
              <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer;">
                <input type="checkbox" id="salesChannelActive" name="is_active" ${isActive ? 'checked' : ''} style="width: 18px; height: 18px; accent-color: #2fb7b3;">
                <span style="font-weight: 500;">Activo</span>
              </label>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn-secondary" onclick="closeSalesChannelModal()">Cancelar</button>
            <button type="submit" class="btn-primary">Guardar</button>
          </div>
        </form>
      </div>
    `;
  } else {
    // Modal para nuevo canal
    modal.innerHTML = `
      <div class="modal-content">
        <div class="modal-header">
          <h2 id="modalSalesChannelTitle">Nuevo Canal de Venta</h2>
          <button class="btn-close-modal" onclick="closeSalesChannelModal()"><i class="ph ph-x"></i></button>
        </div>
        <form id="salesChannelForm">
          <input type="hidden" id="salesChannelId" />
          <div class="modal-body">
            <div class="form-group">
              <label for="salesChannelName">Nombre del Canal</label>
              <input type="text" id="salesChannelName" name="name" required placeholder="Ej. Local, Delivery, Mayorista" />
            </div>
            <div class="form-group">
              <label for="salesChannelCommission">Tasa de Comisión (0-1)</label>
              <input type="number" id="salesChannelCommission" name="commission_rate" value="0" min="0" max="1" step="0.01" />
              <small style="color: var(--text-muted);">Ej: 0.10 = 10% de comisión</small>
            </div>
            <div class="form-group">
              <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer;">
                <input type="checkbox" id="salesChannelActive" name="is_active" checked style="width: 18px; height: 18px; accent-color: #2fb7b3;">
                <span style="font-weight: 500;">Activo</span>
              </label>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn-secondary" onclick="closeSalesChannelModal()">Cancelar</button>
            <button type="submit" class="btn-primary">Guardar</button>
          </div>
        </form>
      </div>
    `;
  }

  document.body.appendChild(modal);

  document.getElementById("salesChannelForm").addEventListener("submit", handleSaveSalesChannel);
}

function closeSalesChannelModal() {
  const modal = document.getElementById("modalSalesChannel");
  if (modal) {
    modal.classList.add("hidden");
    modal.remove();
  }
}

async function loadSalesChannelForEdit(channelId) {
  const channel = window.salesChannelsData?.find(c => c.id === channelId);
  if (!channel) return;

  document.getElementById("salesChannelId").value = channel.id;
  document.getElementById("salesChannelName").value = channel.name;
  document.getElementById("salesChannelActive").checked = channel.is_active !== false;
  document.getElementById("salesChannelCommission").value = channel.commission_rate || 0;
  document.getElementById("modalSalesChannelTitle").innerText = "Editar Canal de Venta";
  
  openSalesChannelModal();
}

async function handleSaveSalesChannel(e) {
  e.preventDefault();
  console.log("handleSaveSalesChannel llamado");
  const btn = e.target.querySelector('button[type="submit"]');
  const originalText = btn.innerText;
  btn.disabled = true;
  btn.innerText = "Guardando...";

  const channelId = document.getElementById("salesChannelId").value;
  const name = document.getElementById("salesChannelName").value;
  const is_active = document.getElementById("salesChannelActive").checked;
  const commission_rate = parseFloat(document.getElementById("salesChannelCommission").value) || 0;

  console.log("Datos:", { channelId, name, is_active, commission_rate });

  try {
    const token = localStorage.getItem("access_token");
    const url = channelId ? `${FULL_API_URL}/sales/channels/${channelId}` : `${FULL_API_URL}/sales/channels`;
    const method = channelId ? "PATCH" : "POST";

    console.log("Request:", method, url);

    const res = await fetch(url, {
      method: method,
      headers: { 
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ name, is_active, commission_rate })
    });

    console.log("Response:", res.status);

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      console.error("Error response:", err);
      throw new Error(err.detail || "Error al guardar canal");
    }

    showToast(channelId ? "Canal actualizado" : "Canal creado");
    closeSalesChannelModal();
    fetchSalesChannels(document.getElementById("dynamic-content"));

  } catch (error) {
    console.error("Error completo:", error);
    showToast(error.message, "error");
  } finally {
    btn.disabled = false;
    btn.innerText = originalText;
  }
}

async function openSalesChannelDetailsModal(channelId) {
  const channel = window.salesChannelsData?.find(c => c.id === channelId);
  if (!channel) return;

  const modal = document.createElement("div");
  modal.id = "modalSalesChannelDetails";
  modal.className = "modal";
  modal.innerHTML = `
    <div class="modal-content" style="max-width: 450px;">
      <div class="modal-header">
        <h2>Detalles del Canal</h2>
        <button class="btn-close-modal" onclick="closeSalesChannelDetailsModal()"><i class="ph ph-x"></i></button>
      </div>
      <div class="modal-body">
        <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 1rem;">
          <div class="card-icon" style="background-color: #e8f5e9; color: #2e7d32; width: 50px; height: 50px; border-radius: 8px; display: flex; align-items: center; justify-content: center;">
            <i class="ph ph-storefront" style="font-size: 1.5rem;"></i>
          </div>
          <div>
            <h3 style="margin: 0; font-size: 1.1rem;">${channel.name}</h3>
            <span class="status-badge ${channel.is_active !== false ? 'active' : 'inactive'}">${channel.is_active !== false ? 'Activo' : 'Inactivo'}</span>
          </div>
        </div>
        <p style="color: var(--text-muted); margin-bottom: 1.5rem;">Comisión: ${(channel.commission_rate * 100).toFixed(0)}%</p>
        
        <div style="display: flex; gap: 0.5rem; justify-content: center; margin-top: 1.5rem;">
          <button class="btn btn-secondary" onclick="editSalesChannelFromDetails('${channel.id}')">
            <i class="ph ph-pencil-simple"></i> Editar
          </button>
          <button class="btn btn-danger-bright" onclick="deleteSalesChannel('${channel.id}')">
            <i class="ph ph-trash"></i> Eliminar
          </button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
}

function closeSalesChannelDetailsModal() {
  const modal = document.getElementById("modalSalesChannelDetails");
  if (modal) {
    modal.classList.add("hidden");
    modal.remove();
  }
}

function editSalesChannelFromDetails(channelId) {
  closeSalesChannelDetailsModal();
  // Remover cualquier modal de edición existente
  const existingModal = document.getElementById("modalSalesChannel");
  if (existingModal) existingModal.remove();
  openSalesChannelModal(channelId);
}

async function deleteSalesChannel(channelId) {
  showConfirmationModal(
    "Eliminar Canal",
    "¿Estás seguro de eliminar este canal de venta?",
    async () => {
      try {
        const token = localStorage.getItem("access_token");
        const res = await fetch(`${FULL_API_URL}/sales/channels/${channelId}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` }
        });

        if (!res.ok) throw new Error("Error al eliminar");

        showToast("Canal eliminado");
        closeSalesChannelDetailsModal();
        fetchSalesChannels(document.getElementById("dynamic-content"));
      } catch (e) {
        showToast(e.message, "error");
      }
    }
  );
}

window.fetchSalesChannels = fetchSalesChannels;
window.openSalesChannelModal = openSalesChannelModal;
window.closeSalesChannelModal = closeSalesChannelModal;
window.openSalesChannelDetailsModal = openSalesChannelDetailsModal;
window.closeSalesChannelDetailsModal = closeSalesChannelDetailsModal;
window.editSalesChannelFromDetails = editSalesChannelFromDetails;
window.deleteSalesChannel = deleteSalesChannel;

/* --- Client Orders (Ventas) Logic --- */

async function fetchClientOrders(container) {
  container.innerHTML = '<div class="loading-spinner"><i class="ph ph-spinner ph-spin"></i> Cargando ventas...</div>';
  try {
    const token = localStorage.getItem("access_token");
    
    const channelsRes = await fetch(`${FULL_API_URL}/sales/channels`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const channels = channelsRes.ok ? await channelsRes.json() : [];
    window.salesChannelsData = channels;
    
    // Cargar productos si no están cargados
    if (!window.productsData || window.productsData.length === 0) {
      const prodRes = await fetch(`${FULL_API_URL}/products/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (prodRes.ok) window.productsData = await prodRes.json();
    }
    
    const channelId = window.selectedSalesChannel || (channels.length > 0 ? channels[0].id : null);
    
    let url = `${FULL_API_URL}/sales/clientOrder`;
    console.log("Fetching orders from:", url);
    
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const text = await response.text();
    
    if (!response.ok) {
      container.innerHTML = `<div class="error-state"><p>Error: ${response.status}. Revisa la consola para detalles.</p></div>`;
      return;
    }

    let orders;
    try {
      orders = JSON.parse(text);
    } catch(e) {
      console.error("JSON parse error:", e);
      orders = [];
    }
    
    window.clientOrdersData = orders;

    const pendingOrders = orders.filter(o => o.status === 'PENDING' || o.status === 'IN_PROGRESS');
    const completedToday = orders.filter(o => 
      (o.status === 'COMPLETED' || o.status === 'CANCELLED' || o.status === 'REJECTED') && 
      new Date(o.created_at).toDateString() === new Date().toDateString()
    );

    const getStatusBadge = (status) => {
      const colors = {
        'PENDING': { bg: '#e0e0e0', text: '#666666' },      // gris
        'IN_PROGRESS': { bg: '#FFF3CD', text: '#856404' }, // amarillo
        'COMPLETED': { bg: '#D4EDDA', text: '#155724' },   // verde
        'CANCELLED': { bg: '#FFDCC8', text: '#721c24' },   // salmon
        'REJECTED': { bg: '#F8D7DA', text: '#721c24' }    // rojo
      };
      const labels = {
        'PENDING': 'Pendiente',
        'IN_PROGRESS': 'En Proceso',
        'COMPLETED': 'Completado',
        'CANCELLED': 'Cancelado',
        'REJECTED': 'Rechazado'
      };
      const c = colors[status] || colors['PENDING'];
      return `<span style="background: ${c.bg}; color: ${c.text}; padding: 0.2rem 0.5rem; border-radius: 4px; font-size: 0.75rem; font-weight: 500;">${labels[status] || status}</span>`;
    };

    const currentUserRole = window.currentUser?.role || 'EMPLOYEE';
    const canCreateSale = currentUserRole === 'COMPANY' || currentUserRole === 'EMPLOYEE';

    let html = `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
        <div>
          <h3>Ventas</h3>
          <p style="color:var(--color-gray); font-size:0.9rem;">${canCreateSale ? 'Gestiona las órdenes de tus clientes' : 'Gestiona tus ventas'}</p>
        </div>
        ${canCreateSale ? `
        <button class="btn btn-primary" onclick="openNewSaleModal()" style="width: auto; padding: 0.5rem 1rem; font-size: 0.9rem;">
          <i class="ph ph-plus"></i> Nueva Venta
        </button>
        ` : ''}
      </div>
    `;

    html += `
      <div style="margin-bottom: 2rem;">
        <h4 style="margin-bottom: 1rem; color: #2e2e2e;">Pedidos en Proceso</h4>
        ${pendingOrders.length === 0 ? '<p style="color: var(--text-muted);">No hay pedidos en proceso</p>' : `
          <div class="cards-grid">
            ${pendingOrders.map(order => `
              <div class="card" style="padding: 1rem; cursor: pointer; transition: transform 0.2s, box-shadow 0.2s;" onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 4px 12px rgba(0,0,0,0.15)';" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='none';" onclick="window.viewClientOrderDetails('${order.id}')">
                <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 0.5rem;">
                  <div>
                    <strong>${order.customer_name || 'Sin nombre'}</strong>
                    <p style="margin: 0.25rem 0 0; font-size: 0.85rem; color: var(--text-muted);">${new Date(order.created_at).toLocaleString()}</p>
                  </div>
                  ${getStatusBadge(order.status)}
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 0.5rem;">
                  <span style="font-size: 0.85rem; color: var(--text-muted);">${order.items?.length || 0} items</span>
                  <strong>$${order.total_amount?.toFixed(2) || '0.00'}</strong>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;

    html += `
      <div>
        <h4 style="margin-bottom: 1rem; color: #2e2e2e;">Ventas de Hoy (${new Date().toLocaleDateString()})</h4>
        ${completedToday.length === 0 ? '<p style="color: var(--text-muted);">No hay ventas hoy</p>' : `
          <div class="table-container card">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Hora</th>
                  <th>Cliente</th>
                  <th>Canal</th>
                  <th>Estado</th>
                  <th>Total</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                ${completedToday.map(order => {
                  const channel = window.salesChannelsData?.find(c => c.id === order.channel_id);
                  return `
                    <tr>
                      <td>${new Date(order.created_at).toLocaleTimeString()}</td>
                      <td>${order.customer_name || 'Sin nombre'}</td>
                      <td>${channel?.name || 'N/A'}</td>
                      <td>${getStatusBadge(order.status)}</td>
                      <td>$${order.total_amount?.toFixed(2) || '0.00'}</td>
                      <td>
                        <button class="btn-icon" onclick="window.viewClientOrderDetails('${order.id}')" title="Ver" style="color: #856404;">
                          <i class="ph ph-eye" style="font-size: 1.1rem;"></i>
                        </button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;

    container.innerHTML = html;

  } catch (e) {
    console.error("Fetch Client Orders Error:", e);
    container.innerHTML = `<div class="error-state"><p>Error al cargar ventas: ${e.message}</p></div>`;
  }
}

function filterClientOrders() {
  const channelFilter = document.getElementById("salesChannelFilter")?.value;
  const statusFilter = document.getElementById("salesStatusFilter")?.value;
  window.selectedSalesChannel = channelFilter;
  fetchClientOrders(document.getElementById("dynamic-content"));
}

async function viewClientOrderDetails(orderId) {
  const order = window.clientOrdersData?.find(o => o.id === orderId);
  if (!order) return;

  const canChangeStatus = order.status !== 'COMPLETED' && order.status !== 'CANCELLED';
  const statusLabel = { PENDING: 'Pendiente', IN_PROGRESS: 'En Proceso', COMPLETED: 'Entregado', CANCELLED: 'Cancelado', REJECTED: 'Rechazado' }[order.status] || order.status;

  const modal = document.createElement("div");
  modal.className = "modal";
  modal.innerHTML = `
    <div class="modal-content" style="max-width: 600px;">
      <div class="modal-header">
        <h2>Detalles de Venta</h2>
        <button class="btn-close-modal" onclick="this.closest('.modal').remove()"><i class="ph ph-x"></i></button>
      </div>
      <div class="modal-body">
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
          <div><p style="color: var(--text-muted); margin: 0; font-size: 0.8rem;">Fecha</p><p style="margin: 0; font-weight: 500;">${new Date(order.created_at).toLocaleString()}</p></div>
          <div><p style="color: var(--text-muted); margin: 0; font-size: 0.8rem;">Estado</p><span class="status-badge ${order.status === 'COMPLETED' ? 'active' : order.status === 'CANCELLED' ? 'inactive' : 'pending'}">${statusLabel}</span></div>
          <div><p style="color: var(--text-muted); margin: 0; font-size: 0.8rem;">Cliente</p><p style="margin: 0;">${order.customer_name || 'Sin nombre'}</p></div>
          <div><p style="color: var(--text-muted); margin: 0; font-size: 0.8rem;">Teléfono</p><p style="margin: 0;">${order.customer_phone || 'N/A'}</p></div>
        </div>
        <h4 style="margin: 1rem 0 0.5rem;">Items</h4>
        <table class="data-table" style="font-size: 0.85rem;">
          <thead><tr><th>Producto</th><th>Cantidad</th><th>Precio</th><th>Subtotal</th></tr></thead>
          <tbody>
            ${order.items?.map(item => {
              const product = window.productsData?.find(p => p.id === item.product_id);
              return `
              <tr>
                <td>${product?.name || item.product_id}</td>
                <td>${item.quantity}</td>
                <td>$${item.unit_price?.toFixed(2) || '0.00'}</td>
                <td>$${(item.quantity * item.unit_price).toFixed(2)}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
        <div style="text-align: right; margin-top: 1rem; padding-top: 1rem; border-top: 1px solid #eee;">
          <strong>Total: $${order.total_amount?.toFixed(2) || '0.00'}</strong>
        </div>
        ${order.notes ? `<p style="margin-top: 1rem; color: var(--text-muted); font-size: 0.85rem;"><strong>Notas:</strong> ${order.notes}</p>` : ''}
      </div>
      <div class="modal-footer" style="justify-content: ${canChangeStatus ? 'space-between' : 'flex-end'};">
        ${canChangeStatus ? `<button class="btn btn-secondary" onclick="this.closest('.modal').remove(); window.updateClientOrderStatus('${order.id}')">Cambiar Estado</button>` : ''}
        <button class="btn btn-primary" onclick="this.closest('.modal').remove()">Cerrar</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
}

function openNewSaleModal() {
  const channels = window.salesChannelsData || [];
  
  if (channels.length === 0) {
    showToast("No hay canales de venta disponibles", "warning");
    return;
  }

  window.saleStep = 1;
  window.saleData = {
    customer_name: '',
    customer_phone: '',
    channel_id: null,
    channel_name: '',
    items: [],
    notes: ''
  };
  window.saleChannelPrices = {};

  const modal = document.createElement("div");
  modal.id = "modalNewSale";
  modal.className = "modal";
  document.body.appendChild(modal);
  
  renderSaleStep();
}

function renderSaleStep() {
  const container = document.getElementById("modalNewSale");
  if (!container) return;

  if (window.saleStep === 1) {
    renderSaleStep1(container);
  } else if (window.saleStep === 2) {
    renderSaleStep2(container);
  } else if (window.saleStep === 3) {
    renderSaleStep3(container);
  }
}

function renderSaleStep1(container) {
  const channels = window.salesChannelsData || [];
  
  container.innerHTML = `
    <div class="modal-content" style="max-width: 900px; width: 95%;">
      <div class="modal-header">
        <h2>Nueva Venta - Datos del Cliente</h2>
        <button class="btn-close-modal" onclick="window.closeSaleModal()"><i class="ph ph-x"></i></button>
      </div>
      <div class="modal-body" style="padding: 1.5rem;">
        <div style="display: flex; gap: 1rem; align-items: flex-end; flex-wrap: wrap;">
          <div style="flex: 1; min-width: 200px;">
            <label style="display: block; margin-bottom: 0.25rem; font-size: 0.85rem; font-weight: 500;">Cliente</label>
            <input type="text" id="saleCustomerName" value="${window.saleData.customer_name}" placeholder="Nombre del cliente" style="width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 4px; font-size: 1rem;">
          </div>
          <div style="flex: 1; min-width: 180px;">
            <label style="display: block; margin-bottom: 0.25rem; font-size: 0.85rem; font-weight: 500;">Teléfono</label>
            <input type="text" id="saleCustomerPhone" value="${window.saleData.customer_phone}" placeholder="Teléfono de contacto" style="width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 4px; font-size: 1rem;">
          </div>
          <div style="flex: 1; min-width: 200px;">
            <label style="display: block; margin-bottom: 0.25rem; font-size: 0.85rem; font-weight: 500;">Canal de Venta</label>
            <select id="saleChannel" onchange="window.onSaleChannelChange()" style="width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 4px; font-size: 1rem;">
              <option value="">Seleccionar canal</option>
              ${channels.map(c => `<option value="${c.id}" ${window.saleData.channel_id === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}
            </select>
          </div>
        </div>
      </div>
      <div class="modal-footer" style="justify-content: space-between;">
        <button class="btn btn-secondary" onclick="window.closeSaleModal()">Cancelar</button>
        <button class="btn btn-primary" id="btnConfirmStep1" onclick="window.goToSaleStep2()">Confirmar</button>
      </div>
    </div>
  `;
}

async function onSaleChannelChange() {
  const channelId = document.getElementById("saleChannel")?.value;
  if (!channelId) return;
  
  const channel = window.salesChannelsData?.find(c => c.id === channelId);
  window.saleData.channel_id = channelId;
  window.saleData.channel_name = channel?.name || '';
  
  const token = localStorage.getItem("access_token");
  try {
    const res = await fetch(`${FULL_API_URL}/sales/channels/${channelId}/prices`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const prices = res.ok ? await res.json() : [];
    window.saleChannelPrices = {};
    prices.forEach(p => {
      window.saleChannelPrices[p.product_id] = p.price;
    });
  } catch (e) {
    console.error("Error loading prices:", e);
  }
}

async function goToSaleStep2() {
  console.log("goToSaleStep2 called");
  const customerName = document.getElementById("saleCustomerName")?.value?.trim();
  const channelId = document.getElementById("saleChannel")?.value;
  console.log("customerName:", customerName, "channelId:", channelId);
  
  if (!customerName) {
    showToast("Ingresa el nombre del cliente", "warning");
    return;
  }
  if (!channelId) {
    showToast("Selecciona un canal de venta", "warning");
    return;
  }
  
  try {
    window.saleData.customer_name = customerName;
    window.saleData.customer_phone = document.getElementById("saleCustomerPhone")?.value || '';
    window.saleData.channel_id = channelId;
    
    const channel = window.salesChannelsData?.find(c => c.id === channelId);
    window.saleData.channel_name = channel?.name || '';
    
    if (!window.productsData || window.productsData.length === 0) {
      const token = localStorage.getItem("access_token");
      const prodRes = await fetch(`${FULL_API_URL}/products/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (prodRes.ok) window.productsData = await prodRes.json();
    }
    
    if (Object.keys(window.saleChannelPrices).length === 0) {
      const token = localStorage.getItem("access_token");
      const res = await fetch(`${FULL_API_URL}/sales/channels/${channelId}/prices`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const prices = res.ok ? await res.json() : [];
      console.log("API prices response:", prices);
      window.saleChannelPrices = {};
      prices.forEach(p => {
        window.saleChannelPrices[p.product_id] = p.price;
      });
      console.log("saleChannelPrices loaded:", window.saleChannelPrices);
    }
    
    window.saleStep = 2;
    renderSaleStep();
  } catch(e) {
    console.error("Error en goToSaleStep2:", e);
    showToast("Error al cargar precios del canal", "error");
  }
}

function renderSaleStep2(container) {
  const products = window.productsData || [];
  console.log("productsData:", products?.length, "saleChannelPrices:", window.saleChannelPrices);
  const channelProducts = products.filter(p => window.saleChannelPrices[p.id] !== undefined);
  console.log("channelProducts:", channelProducts?.length);
  const items = window.saleData.items;
  
  const total = items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
  
  let productOptions = '<option value="">Seleccionar producto</option>';
  
  if (channelProducts.length === 0) {
    productOptions += '<option disabled>No hay productos con precio en este canal</option>';
  } else {
    channelProducts.forEach(p => {
      const price = window.saleChannelPrices[p.id];
      productOptions += `<option value="${p.id}" data-price="${price}" data-name="${p.name}">${p.name} - $${price?.toFixed(2)}</option>`;
    });
  }

  container.innerHTML = `
    <div class="modal-content" style="max-width: 900px; width: 95%;">
      <div class="modal-header">
        <h2>Nueva Venta - Pedido</h2>
        <button class="btn-close-modal" onclick="window.closeSaleModal()"><i class="ph ph-x"></i></button>
      </div>
      <div class="modal-body" style="padding: 1.5rem; max-height: 60vh; overflow-y: auto;">
        <div style="background: #f5f5f5; padding: 1rem; border-radius: 8px; margin-bottom: 1rem;">
          <strong>Cliente:</strong> ${window.saleData.customer_name} | 
          <strong>Canal:</strong> ${window.saleData.channel_name}
        </div>
        
        <div style="display: flex; gap: 0.5rem; margin-bottom: 1.5rem; align-items: end;">
          <div style="flex: 2;">
            <label style="display: block; margin-bottom: 0.25rem; font-size: 0.85rem;">Producto</label>
            <select id="saleProductSelect" style="width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 4px;">
              ${productOptions}
            </select>
          </div>
          <div style="flex: 1; min-width: 100px;">
            <label style="display: block; margin-bottom: 0.25rem; font-size: 0.85rem;">Cantidad</label>
            <input type="number" id="saleProductQty" min="0.01" step="0.01" value="1" style="width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 4px;">
          </div>
          <button class="btn btn-primary" onclick="window.addSaleItem()" style="padding: 0.75rem 1rem;">Agregar</button>
        </div>
        
        <div style="border: 1px solid #ddd; border-radius: 4px; overflow: hidden;">
          <table class="data-table" style="margin: 0;">
            <thead>
              <tr>
                <th>Producto</th>
                <th>Cantidad</th>
                <th>Precio Unit.</th>
                <th>Subtotal</th>
                <th style="width: 50px;"></th>
              </tr>
            </thead>
            <tbody id="saleItemsTable">
              ${items.length === 0 ? '<tr><td colspan="5" style="text-align: center; color: #888;">No hay productos agregados</td></tr>' : 
                items.map((item, idx) => {
                  const product = products.find(p => p.id === item.product_id);
                  return `<tr>
                    <td>${product?.name || 'Producto'}</td>
                    <td>${item.quantity}</td>
                    <td>$${item.unit_price.toFixed(2)}</td>
                    <td>$${(item.quantity * item.unit_price).toFixed(2)}</td>
                    <td><button class="btn-icon-sm btn-danger" onclick="window.removeSaleItem(${idx})"><i class="ph ph-trash"></i></button></td>
                  </tr>`;
                }).join('')
              }
            </tbody>
          </table>
        </div>
        
        <div style="text-align: right; margin-top: 1rem; padding: 1rem; background: #e8f5e9; border-radius: 8px;">
          <span style="font-size: 1.1rem; font-weight: bold;">Total: $${total.toFixed(2)}</span>
        </div>
      </div>
      <div class="modal-footer" style="justify-content: space-between;">
        <button class="btn btn-secondary" onclick="window.goToSaleStep1()">Volver</button>
        <button class="btn btn-primary" onclick="window.goToSaleStep3()" ${items.length === 0 ? 'disabled' : ''}>Continuar</button>
      </div>
    </div>
  `;
}

function addSaleItem() {
  const productSelect = document.getElementById("saleProductSelect");
  const qtyInput = document.getElementById("saleProductQty");
  
  const productId = productSelect?.value;
  const quantity = parseFloat(qtyInput?.value) || 1;
  
  if (!productId) {
    showToast("Selecciona un producto", "warning");
    return;
  }
  
  const price = window.saleChannelPrices[productId];
  const product = window.productsData?.find(p => p.id === productId);
  
  window.saleData.items.push({
    product_id: productId,
    product_name: product?.name || 'Producto',
    quantity: quantity,
    unit_price: price || 0
  });
  
  productSelect.value = "";
  qtyInput.value = "1";
  
  renderSaleStep();
}

function removeSaleItem(index) {
  window.saleData.items.splice(index, 1);
  renderSaleStep();
}

function goToSaleStep1() {
  window.saleStep = 1;
  renderSaleStep();
}

function goToSaleStep3() {
  window.saleStep = 3;
  renderSaleStep();
}

function renderSaleStep3(container) {
  const items = window.saleData.items;
  const total = items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  
  const itemsHtml = items.map(item => {
    const product = window.productsData?.find(p => p.id === item.product_id);
    const productName = product?.name || item.product_name || 'Producto';
    const subtotal = item.quantity * item.unit_price;
    return `
      <tr>
        <td style="padding: 0.5rem; border-bottom: 1px solid #eee;">${productName}</td>
        <td style="padding: 0.5rem; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
        <td style="padding: 0.5rem; border-bottom: 1px solid #eee; text-align: right;">$${item.unit_price.toFixed(2)}</td>
        <td style="padding: 0.5rem; border-bottom: 1px solid #eee; text-align: right;">$${subtotal.toFixed(2)}</td>
      </tr>
    `;
  }).join('');
  
  container.innerHTML = `
    <div class="modal-content" style="max-width: 900px; width: 95%;">
      <div class="modal-header">
        <h2>Nueva Venta - Confirmar</h2>
        <button class="btn-close-modal" onclick="window.closeSaleModal()"><i class="ph ph-x"></i></button>
      </div>
      <div class="modal-body" style="padding: 1.5rem;">
        <div style="display: flex; gap: 1rem; margin-bottom: 1.5rem; flex-wrap: wrap;">
          <div style="flex: 1; min-width: 150px; padding: 0.75rem; background: #f5f5f5; border-radius: 4px;">
            <strong>Cliente:</strong> ${window.saleData.customer_name}
          </div>
          <div style="flex: 1; min-width: 150px; padding: 0.75rem; background: #f5f5f5; border-radius: 4px;">
            <strong>Teléfono:</strong> ${window.saleData.customer_phone || 'No informado'}
          </div>
          <div style="flex: 1; min-width: 150px; padding: 0.75rem; background: #f5f5f5; border-radius: 4px;">
            <strong>Canal:</strong> ${window.saleData.channel_name}
          </div>
        </div>
        
        <div style="margin-bottom: 1.5rem;">
          <h4 style="margin-bottom: 0.75rem;">Detalle del Pedido</h4>
          <div style="border: 1px solid #ddd; border-radius: 4px; overflow: hidden;">
            <table style="width: 100%; border-collapse: collapse; font-size: 0.9rem;">
              <thead style="background: #f5f5f5;">
                <tr>
                  <th style="padding: 0.75rem; text-align: left; border-bottom: 2px solid #ddd;">Producto</th>
                  <th style="padding: 0.75rem; text-align: center; border-bottom: 2px solid #ddd;">Cantidad</th>
                  <th style="padding: 0.75rem; text-align: right; border-bottom: 2px solid #ddd;">Precio Unit.</th>
                  <th style="padding: 0.75rem; text-align: right; border-bottom: 2px solid #ddd;">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml}
              </tbody>
              <tfoot style="background: #e8f5e9; font-weight: bold;">
                <tr>
                  <td colspan="3" style="padding: 0.75rem; text-align: right;">TOTAL:</td>
                  <td style="padding: 0.75rem; text-align: right; font-size: 1.1rem; color: #2e7d32;">$${total.toFixed(2)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
        
        <div>
          <label style="display: block; margin-bottom: 0.25rem; font-size: 0.85rem;">Notas (opcional)</label>
          <textarea id="saleNotes" rows="2" placeholder="Agregar notas a la venta..." style="width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 4px; resize: vertical;">${window.saleData.notes}</textarea>
        </div>
      </div>
      <div class="modal-footer" style="justify-content: space-between;">
        <button class="btn btn-secondary" onclick="window.goToSaleStep2()">Volver</button>
        <button class="btn btn-primary" id="btnConfirmSale" onclick="window.confirmSale()">Confirmar Venta</button>
      </div>
    </div>
  `;
}

async function confirmSale() {
  console.log("confirmSale called - items:", window.saleData.items);
  const items = window.saleData.items;
  if (items.length === 0) {
    showToast("No hay productos en el pedido", "warning");
    return;
  }
  
  window.saleData.notes = document.getElementById("saleNotes")?.value || '';
  
  const btn = document.getElementById("btnConfirmSale");
  const originalText = btn?.innerText || "Confirmar Venta";
  if (btn) {
    btn.disabled = true;
    btn.innerText = "Guardando...";
  }
  
  try {
    const token = localStorage.getItem("access_token");
    const userId = window.currentUser?.id;
    
    const payload = {
      channel_id: window.saleData.channel_id,
      customer_name: window.saleData.customer_name,
      customer_phone: window.saleData.customer_phone,
      items: items.map(item => ({
        product_id: item.product_id,
        quantity: item.quantity
      })),
      notes: window.saleData.notes
    };
    
    console.log("Payload:", JSON.stringify(payload));
    
    const url = userId ? `${FULL_API_URL}/sales/clientOrder?user_id=${userId}` : `${FULL_API_URL}/sales/clientOrder`;
    console.log("Posting to:", url);
    
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    
    console.log("Response status:", res.status);
    
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || "Error al crear venta");
    }
    
    const result = await res.json();
    console.log("Venta creada:", result);
    
    showToast("Venta creada exitosamente");
    closeSaleModal();
    fetchClientOrders(document.getElementById("dynamic-content"));
    
  } catch (error) {
    console.error("Error en confirmSale:", error);
    showToast(error.message, "error");
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerText = originalText;
    }
  }
}

function closeSaleModal() {
  const modal = document.getElementById("modalNewSale");
  if (modal) {
    modal.remove();
  }
  window.saleStep = 1;
  window.saleData = {};
  window.saleChannelPrices = {};
}

async function updateClientOrderStatus(orderId) {
  const order = window.clientOrdersData?.find(o => o.id === orderId);
  if (!order) return;

  const statusOptions = [
    { value: "PENDING", label: "Pendiente" },
    { value: "IN_PROGRESS", label: "En Proceso" },
    { value: "COMPLETED", label: "Entregado" },
    { value: "CANCELLED", label: "Cancelado" },
    { value: "REJECTED", label: "Rechazado" }
  ];

  const modal = document.createElement("div");
  modal.className = "modal";
  modal.innerHTML = `
    <div class="modal-content" style="max-width: 400px;">
      <div class="modal-header">
        <h2>Actualizar Estado</h2>
        <button class="btn-close-modal" onclick="this.closest('.modal').remove()"><i class="ph ph-x"></i></button>
      </div>
      <div class="modal-body">
        <label style="display: block; margin-bottom: 0.5rem;">Nuevo Estado:</label>
        <select id="newOrderStatus" style="width: 100%; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
          ${statusOptions.map(s => `<option value="${s.value}" ${s.value === order.status ? 'selected' : ''}>${s.label}</option>`).join('')}
        </select>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">Cancelar</button>
        <button class="btn btn-primary" onclick="window.confirmUpdateOrderStatus('${orderId}')">Guardar</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
}

async function confirmUpdateOrderStatus(orderId) {
  const newStatus = document.getElementById("newOrderStatus").value;
  console.log("Updating order:", orderId, "to status:", newStatus);
  
  const payload = { status: newStatus };
  console.log("Payload:", JSON.stringify(payload));
  
  try {
    const token = localStorage.getItem("access_token");
    const res = await fetch(`${FULL_API_URL}/sales/clientOrder/${orderId}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    console.log("Response:", res.status);
    const text = await res.text();
    console.log("Response body:", text);
    
    if (!res.ok) {
      throw new Error(`Error ${res.status}: ${text}`);
    }

    showToast("Estado actualizado");
    // Cerrar todos los modales abiertos
    document.querySelectorAll('.modal').forEach(m => m.remove());
    fetchClientOrders(document.getElementById("dynamic-content"));
  } catch (e) {
    console.error("Error:", e);
    showToast(e.message, "error");
  }
}

window.fetchClientOrders = fetchClientOrders;
window.filterClientOrders = filterClientOrders;
window.viewClientOrderDetails = viewClientOrderDetails;
window.openNewSaleModal = openNewSaleModal;
window.updateClientOrderStatus = updateClientOrderStatus;
window.confirmUpdateOrderStatus = confirmUpdateOrderStatus;
window.closeSaleModal = closeSaleModal;
window.onSaleChannelChange = onSaleChannelChange;
window.goToSaleStep2 = goToSaleStep2;
window.addSaleItem = addSaleItem;
window.removeSaleItem = removeSaleItem;
window.goToSaleStep1 = goToSaleStep1;
window.goToSaleStep3 = goToSaleStep3;
window.confirmSale = confirmSale;

/* --- Orders Logic --- */

async function fetchOrders(container) {
  container.innerHTML = '<div class="loading-spinner"><i class="ph ph-spinner ph-spin"></i> Cargando órdenes de compra...</div>';
  try {
    const token = localStorage.getItem("access_token");
    const response = await fetch(`${FULL_API_URL}/orders/`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) throw new Error("Error al cargar órdenes");

    const orders = await response.json();
    window.ordersData = orders;

    let html = `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
        <div>
          <h3>Órdenes de Compra</h3>
          <p style="color:var(--color-gray); font-size:0.9rem;">Gestiona las órdenes de compra a proveedores</p>
        </div>
        <div style="display: flex; gap: 0.5rem; align-items: center;">
          <select id="orderStatusFilter" onchange="filterOrders()" style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
            <option value="all">Todos</option>
            <option value="SENT">Enviado</option>
            <option value="RECEIVED">Recibido</option>
            <option value="PARTIALLY_RECEIVED">Parcial</option>
            <option value="CANCELLED">Cancelado</option>
          </select>
          <button class="btn btn-primary" onclick="openOrderModal()" style="min-width: 140px; padding: 0.5rem 1rem; font-size: 0.9rem;">
            <i class="ph ph-plus"></i> Nueva Orden
          </button>
        </div>
      </div>
    `;

    if (orders.length === 0) {
      html += `<div class="empty-state"><i class="ph ph-truck"></i><p>No hay órdenes de compra registradas.</p></div>`;
    } else {
      html += `
        <div class="table-container card">
          <table class="data-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Proveedor</th>
                <th>Items</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody id="ordersTableBody">
      `;
      
      window.filteredOrders = orders;
      html += renderFilteredOrders();

      html += '</tbody></table></div>';
    }

    container.innerHTML = html;

  } catch (e) {
    console.error(e);
    container.innerHTML = `<div class="error-state"><p>Error: ${e.message}</p></div>`;
  }
}

function filterOrders() {
  const statusFilter = document.getElementById('orderStatusFilter')?.value || 'all';
  const allOrders = window.ordersData || [];
  
  if (statusFilter === 'all') {
    window.filteredOrders = allOrders;
  } else {
    window.filteredOrders = allOrders.filter(o => o.status === statusFilter);
  }
  
  const tbody = document.getElementById('ordersTableBody');
  if (tbody) {
    tbody.innerHTML = renderFilteredOrders();
  }
}

function renderFilteredOrders() {
  const orders = window.filteredOrders || [];
  
  if (orders.length === 0) {
    return `<tr><td colspan="5" style="text-align: center; padding: 2rem;">No hay órdenes con este filtro.</td></tr>`;
  }
  
  return orders.map(o => {
    const dateStr = new Date(o.created_at).toLocaleDateString();
    const statusColors = {
      'SENT': '#f59e0b',
      'RECEIVED': '#22c55e',
      'PARTIALLY_RECEIVED': '#3b82f6',
      'CANCELLED': '#ef4444'
    };
    const statusLabels = {
      'SENT': 'Enviado',
      'RECEIVED': 'Recibido',
      'PARTIALLY_RECEIVED': 'Parcial',
      'CANCELLED': 'Cancelado'
    };

    return `
      <tr onclick="viewOrderDetails('${o.id}')" style="cursor: pointer;">
        <td>${dateStr}</td>
        <td>${o.supplier?.name || 'Proveedor'}</td>
        <td>${o.items?.length || 0}</td>
        <td><span class="status-badge" style="background-color: ${statusColors[o.status] || '#999'}; color: white;">${statusLabels[o.status] || o.status}</span></td>
        <td onclick="event.stopPropagation();">
          <button class="btn-icon-sm" onclick="viewOrderDetails('${o.id}')" title="Ver Detalles"><i class="ph ph-eye"></i></button>
        </td>
      </tr>
    `;
  }).join('');
}

function viewOrderDetails(orderId) {
  const order = window.ordersData.find(o => o.id === orderId);
  if (!order) return;

  const statusColors = {
    'SENT': '#f59e0b',
    'RECEIVED': '#22c55e',
    'PARTIALLY_RECEIVED': '#3b82f6',
    'CANCELLED': '#ef4444'
  };
  const statusLabels = {
    'SENT': 'Enviado',
    'RECEIVED': 'Recibido',
    'PARTIALLY_RECEIVED': 'Parcial',
    'CANCELLED': 'Cancelado'
  };

  let itemsHtml = '';
  if (order.items && order.items.length > 0) {
    itemsHtml = '<table style="width: 100%; border-collapse: collapse; margin-top: 1rem;"><thead><tr style="border-bottom: 1px solid #ddd;"><th style="text-align: left; padding: 0.5rem;">Producto</th><th style="text-align: right; padding: 0.5rem;">Cantidad</th><th style="text-align: right; padding: 0.5rem;">Recibido</th></tr></thead><tbody>';
    order.items.forEach(item => {
      const productName = item.product ? item.product.name : 'Producto';
      const received = item.received_quantity || 0;
      itemsHtml += `<tr style="border-bottom: 1px solid #eee;"><td style="padding: 0.5rem;">${productName}</td><td style="text-align: right; padding: 0.5rem;">${item.quantity}</td><td style="text-align: right; padding: 0.5rem;">${received}</td></tr>`;
    });
    itemsHtml += '</tbody></table>';
  } else {
    itemsHtml = '<p style="color: #999;">Sin items</p>';
  }

  const canReceive = order.status === 'SENT' || order.status === 'PARTIALLY_RECEIVED';

  const modalHtml = `
    <div id="modalOrderDetails" class="modal" onclick="if(event.target === this) closeOrderDetailsModal()">
      <div class="modal-content" style="max-width: 500px;">
        <div class="modal-header">
          <h2>Detalles de Orden de Compra</h2>
          <button class="btn-close-modal" onclick="closeOrderDetailsModal()"><i class="ph ph-x"></i></button>
        </div>
        <div class="modal-body">
          <div style="margin-bottom: 1rem;">
            <strong>Proveedor:</strong> ${order.supplier?.name || 'Proveedor'}
          </div>
          <div style="margin-bottom: 1rem;">
            <strong>Fecha:</strong> ${new Date(order.created_at).toLocaleDateString()}
          </div>
          ${order.expected_delivery_date ? `<div style="margin-bottom: 1rem;"><strong>Fecha de Entrega Esperada:</strong> ${new Date(order.expected_delivery_date).toLocaleDateString()}</div>` : ''}
          <div style="margin-bottom: 1rem;">
            <strong>Estado:</strong> <span class="status-badge" style="background-color: ${statusColors[order.status] || '#999'}; color: white;">${statusLabels[order.status] || order.status}</span>
          </div>
          ${order.notes ? `<div style="margin-bottom: 1rem;"><strong>Notas:</strong> ${order.notes}</div>` : ''}
          <div style="margin-bottom: 1rem;">
            <strong>Items:</strong>
            ${itemsHtml}
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" onclick="closeOrderDetailsModal()">Cerrar</button>
          ${canReceive ? `
            <button type="button" class="btn btn-primary" onclick="openReceiveOrderModal('${order.id}')">Recibir Pedido</button>
          ` : ''}
        </div>
      </div>
    </div>
  `;

  const existingModal = document.getElementById("modalOrderDetails");
  if (existingModal) existingModal.remove();

  document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function closeOrderDetailsModal() {
  const modal = document.getElementById("modalOrderDetails");
  if (modal) {
    modal.classList.add("hidden");
    setTimeout(() => modal.remove(), 300);
  }
}

function openReceiveOrderModal(orderId) {
  const order = window.ordersData.find(o => o.id === orderId);
  if (!order) return;

  closeOrderDetailsModal();

  let itemsHtml = '';
  if (order.items && order.items.length > 0) {
    itemsHtml = '<div style="max-height: 250px; overflow-y: auto;">';
    order.items.forEach((item, index) => {
      const productName = item.product ? item.product.name : 'Producto';
      const pending = item.quantity - (item.received_quantity || 0);
      itemsHtml += `
        <div style="display: grid; grid-template-columns: 1fr 80px 80px; gap: 0.5rem; align-items: center; margin-bottom: 0.75rem; padding: 0.5rem; background: #f9fafb; border-radius: 4px;">
          <span style="font-size: 0.9rem;">${productName}</span>
          <span style="font-size: 0.8rem; color: #666;">Pend: ${pending}</span>
          <input type="number" name="receive_quantity_${index}" data-product-id="${item.product_id}" data-pending="${pending}" min="0" max="${pending}" value="${pending}" style="padding: 0.25rem; border: 1px solid #ddd; border-radius: 4px; width: 70px;">
        </div>
      `;
    });
    itemsHtml += '</div>';
  }

  const modalHtml = `
    <div id="modalReceiveOrder" class="modal">
      <div class="modal-content" style="max-width: 450px;">
        <div class="modal-header">
          <h2>Recibir Pedido</h2>
          <button class="btn-close-modal" onclick="closeReceiveOrderModal()"><i class="ph ph-x"></i></button>
        </div>
        <div class="modal-body">
          <p style="margin-bottom: 0.5rem;">Ingresa la cantidad recibida de cada producto:</p>
          <div id="receiveOrderItems" style="margin-bottom: 1rem;">${itemsHtml}</div>
          
          <div class="form-group">
            <label>Estado</label>
            <select id="receiveOrderStatus" style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px; width: 100%;">
              <option value="PARTIALLY_RECEIVED" selected>Recibido Parcialmente</option>
              <option value="RECEIVED">Recibido</option>
              <option value="CANCELLED">Cancelado</option>
            </select>
          </div>
          
          <div class="form-group">
            <label>Notas</label>
            <textarea id="receiveOrderNotes" rows="2" placeholder="Agregar notas..." style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px; width: 100%;"></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" onclick="closeReceiveOrderModal()">Cancelar</button>
          <button type="button" class="btn btn-primary" onclick="confirmReceiveOrder('${order.id}')">Confirmar</button>
        </div>
      </div>
    </div>
  `;

  const existingModal = document.getElementById("modalReceiveOrder");
  if (existingModal) existingModal.remove();

  document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function closeReceiveOrderModal() {
  const modal = document.getElementById("modalReceiveOrder");
  if (modal) {
    modal.classList.add("hidden");
    setTimeout(() => modal.remove(), 300);
  }
}

async function confirmReceiveOrder(orderId) {
  const order = window.ordersData.find(o => o.id === orderId);
  if (!order) return;

  const inputs = document.querySelectorAll('#receiveOrderItems input');
  const items = [];
  let totalReceived = 0;
  let totalOrdered = 0;

  inputs.forEach(input => {
    const qty = parseFloat(input.value) || 0;
    totalOrdered += parseFloat(input.dataset.pending) + (parseFloat(input.dataset.pending) > 0 ? (order.items.find(i => i.product_id === input.dataset.productId)?.received_quantity || 0) : 0);
    totalReceived += qty;
    if (qty > 0) {
      items.push({
        product_id: input.dataset.productId,
        quantity: qty
      });
    }
  });

  // Calcular cantidad total ordenada
  totalOrdered = 0;
  order.items.forEach(item => {
    totalOrdered += item.quantity;
  });

  const status = document.getElementById('receiveOrderStatus').value;
  const notes = document.getElementById('receiveOrderNotes').value;

  // Validaciones
  if (status === 'CANCELLED') {
    // Si está cancelado, no debe recibir nada
    if (items.length > 0) {
      showToast("Si cancelas la orden, no debes recibir productos", "warning");
      return;
    }
  } else if (status === 'PARTIALLY_RECEIVED') {
    // Si está parcialmente recibido, debe haber notas
    if (!notes || notes.trim() === '') {
      showToast("Debes agregar una nota explicando la recepción parcial", "warning");
      return;
    }
    // Verificar que la cantidad recibida sea menor a la total
    let receivedCount = 0;
    inputs.forEach(input => {
      receivedCount += parseFloat(input.value) || 0;
    });
    if (receivedCount >= totalOrdered) {
      showToast("Para parcial debes recibir menos de la cantidad total", "warning");
      return;
    }
  } else if (status === 'RECEIVED') {
    // Si está recibido completo, debe recibir todo
    let receivedCount = 0;
    inputs.forEach(input => {
      receivedCount += parseFloat(input.value) || 0;
    });
    if (receivedCount < totalOrdered) {
      showToast("Para recibir completo debes ingresar todas las cantidades", "warning");
      return;
    }
  }

  try {
    const token = localStorage.getItem("access_token");
    
    // Si hay items, primero recibir
    if (items.length > 0) {
      await fetch(`${FULL_API_URL}/orders/${orderId}/receive`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ items })
      });
    }
    
    // Luego actualizar el estado
    const res = await fetch(`${FULL_API_URL}/orders/${orderId}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ status: status, notes: notes || null })
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || "Error al actualizar orden");
    }

    showToast("Orden actualizada correctamente");
    closeReceiveOrderModal();
    fetchOrders(document.getElementById("dynamic-content"));
  } catch (error) {
    showToast(error.message, "error");
  }
}

function openOrderModal() {
  const modal = document.getElementById("modalOrder");
  if (modal) {
    modal.classList.remove("hidden");
    loadOrderData();
  } else {
    document.getElementById("dynamic-content").innerHTML += createOrderModalHTML();
    loadOrderData();
    // Bind submit event after creating modal
    const form = document.getElementById("formOrder");
    if (form) form.addEventListener("submit", handleCreateOrder);
  }
}

function closeOrderModal() {
  const modal = document.getElementById("modalOrder");
  if (modal) modal.classList.add("hidden");
}

async function loadOrderData() {
  const supplierSelect = document.getElementById("orderSupplier");
  if (!window.suppliersData) {
    try {
      const token = localStorage.getItem("access_token");
      const res = await fetch(`${FULL_API_URL}/suppliers/`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) window.suppliersData = await res.json();
    } catch (e) { console.error(e); }
  }
  
  if (window.suppliersData && supplierSelect) {
    let options = '<option value="">Seleccionar proveedor</option>';
    window.suppliersData.forEach(s => {
      options += `<option value="${s.id}">${s.name}</option>`;
    });
    supplierSelect.innerHTML = options;
    
    // Add event listener to filter products when supplier changes
    supplierSelect.addEventListener('change', function() {
      const selectedSupplierId = this.value;
      updateProductOptionsForSupplier(selectedSupplierId);
    });
  }

  // Load all products initially
  if (!window.productsData) {
    try {
      const token = localStorage.getItem("access_token");
      const res = await fetch(`${FULL_API_URL}/products/`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) window.productsData = await res.json();
    } catch (e) { console.error(e); }
  }
  
  // Initial product load
  updateProductOptionsForSupplier(null);
}

function updateProductOptionsForSupplier(supplierId) {
  const productSelect = document.getElementById("orderProduct");
  if (!productSelect || !window.productsData) return;

  let filteredProducts = window.productsData;
  if (supplierId) {
    filteredProducts = window.productsData.filter(p => p.supplier_id === supplierId);
  }

  let options = '<option value="">Seleccionar producto</option>';
  filteredProducts.forEach(p => {
    options += `<option value="${p.id}">${p.name}</option>`;
  });
  productSelect.innerHTML = options;
  
  // Also update existing rows
  const existingSelects = document.querySelectorAll('#orderItemsContainer select[name="order_product[]"]');
  existingSelects.forEach(select => {
    const currentValue = select.value;
    select.innerHTML = options;
    if (currentValue) {
      // Try to preserve selection if still valid
      const optionExists = Array.from(select.options).some(opt => opt.value === currentValue);
      if (!optionExists) {
        select.value = "";
      }
    }
  });
}

function addOrderItemRow() {
  const container = document.getElementById("orderItemsContainer");
  const supplierSelect = document.getElementById("orderSupplier");
  const selectedSupplierId = supplierSelect ? supplierSelect.value : null;
  
  // Get filtered products based on selected supplier
  let filteredProducts = window.productsData;
  if (selectedSupplierId) {
    filteredProducts = window.productsData.filter(p => p.supplier_id === selectedSupplierId);
  }
  
  let options = '<option value="">Seleccionar producto</option>';
  filteredProducts.forEach(p => {
    options += `<option value="${p.id}">${p.name}</option>`;
  });
  
  const row = document.createElement("div");
  row.style = "display: grid; grid-template-columns: 1fr 100px 40px; gap: 0.5rem; align-items: center; margin-bottom: 0.5rem;";
  row.innerHTML = `
    <select name="order_product[]" required style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
      ${options}
    </select>
    <input type="number" name="order_quantity[]" required min="1" placeholder="Cant." style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
    <button type="button" class="btn-icon-sm btn-danger" onclick="this.parentElement.remove()"><i class="ph ph-trash"></i></button>
  `;
  container.appendChild(row);
}

async function handleCreateOrder(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button[type="submit"]');
  const originalText = btn.innerText;
  btn.disabled = true;
  btn.innerText = "Creando...";

  const supplierId = document.getElementById("orderSupplier").value;
  const expectedDate = document.getElementById("orderDate").value;
  const notes = document.getElementById("orderNotes").value;
  const products = document.getElementsByName("order_product[]");
  const quantities = document.getElementsByName("order_quantity[]");

  const items = [];
  for (let i = 0; i < products.length; i++) {
    if (products[i].value && quantities[i].value) {
      items.push({ product_id: products[i].value, quantity: parseFloat(quantities[i].value) });
    }
  }

  if (!supplierId || items.length === 0) {
    showToast("Debes seleccionar un proveedor y al menos un producto", "warning");
    btn.disabled = false;
    btn.innerText = originalText;
    return;
  }

  try {
    const token = localStorage.getItem("access_token");
    const payload = {
      supplier_id: supplierId,
      items: items,
      expected_delivery_date: expectedDate || null,
      notes: notes || null
    };

    const res = await fetch(`${FULL_API_URL}/orders/`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || "Error al crear orden");
    }

    showToast("Orden de compra creada exitosamente");
    closeOrderModal();
    fetchOrders(document.getElementById("dynamic-content"));
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    btn.disabled = false;
    btn.innerText = originalText;
  }
}

function createOrderModalHTML() {
  return `
    <div id="modalOrder" class="modal hidden">
      <div class="modal-content" style="max-width: 700px; display: flex; flex-direction: column; max-height: 90vh;">
        <div class="modal-header" style="flex-shrink: 0;">
          <h2>Nueva Orden de Compra</h2>
          <button class="btn-close-modal" onclick="closeOrderModal()"><i class="ph ph-x"></i></button>
        </div>
        <form id="formOrder" onsubmit="handleCreateOrder(event)" style="display: flex; flex-direction: column; flex: 1; min-height: 0; overflow: hidden;">
          <div class="modal-body" style="flex: 1; overflow-y: auto; padding: 1.5rem;">
            <div class="form-group">
              <label>Proveedor</label>
              <select id="orderSupplier" required style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px; width: 100%;"></select>
            </div>
            <div class="form-group">
              <label>Fecha de Entrega Esperada</label>
              <input type="date" id="orderDate" style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px; width: 100%;">
            </div>
            <div class="form-group">
              <label>Notas</label>
              <textarea id="orderNotes" rows="2" style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px; width: 100%;"></textarea>
            </div>
            <div style="margin-top: 1rem;">
              <h4 style="margin: 0 0 0.5rem 0; color: #2e2e2e; font-size: 0.9rem;">Productos</h4>
              <div id="orderItemsContainer"></div>
              <button type="button" class="btn btn-secondary" onclick="addOrderItemRow()" style="font-size: 0.8rem; padding: 0.4rem 0.8rem;">+ Agregar Producto</button>
            </div>
          </div>
          <div class="modal-footer" style="flex-shrink: 0;">
            <button type="button" class="btn btn-secondary" onclick="closeOrderModal()">Cancelar</button>
            <button type="submit" class="btn btn-primary">Crear Orden</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

// Bind order form
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("formOrder");
  if (form) form.addEventListener("submit", handleCreateOrder);
});

window.addOrderItemRow = addOrderItemRow;
window.handleCreateOrder = handleCreateOrder;

window.fetchOrders = fetchOrders;
window.filterOrders = filterOrders;
window.openOrderModal = openOrderModal;
window.closeOrderModal = closeOrderModal;
window.viewOrderDetails = viewOrderDetails;
window.closeOrderDetailsModal = closeOrderDetailsModal;
window.openReceiveOrderModal = openReceiveOrderModal;
window.closeReceiveOrderModal = closeReceiveOrderModal;
window.confirmReceiveOrder = confirmReceiveOrder;

window.loadSection = loadSection;

/* --- Channel Prices Logic --- */

async function fetchChannelPrices(container) {
  container.innerHTML = '<div class="loading-spinner"><i class="ph ph-spinner ph-spin"></i> Cargando precios...</div>';
  try {
    const token = localStorage.getItem("access_token");
    
    const channelsRes = await fetch(`${FULL_API_URL}/sales/channels`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const channels = await channelsRes.json();
    window.salesChannelsData = channels;

    const productsRes = await fetch(`${FULL_API_URL}/products/`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const allProducts = await productsRes.json();
    const products = allProducts.filter(p => !p.is_raw_material);
    window.productsData = products;

    const pricesMap = {};
    for (const channel of channels) {
      pricesMap[channel.id] = {};
      try {
        const pricesRes = await fetch(`${FULL_API_URL}/sales/channels/${channel.id}/prices`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (pricesRes.ok) {
          const prices = await pricesRes.json();
          prices.forEach(p => {
            pricesMap[channel.id][p.product_id] = p.price;
          });
        }
      } catch (e) {
        console.warn(`No prices for channel ${channel.id}`);
      }
    }
    window.pricesMap = pricesMap;

    let html = `
      <div style="margin-bottom: 1.5rem;">
        <h3>Precios por Canal</h3>
        <p style="color:var(--color-gray); font-size:0.9rem;">Seleccioná un canal para ver sus precios</p>
      </div>
      <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 1rem;">
    `;

    channels.forEach(channel => {
      const prices = pricesMap[channel.id] || {};
      const productCount = Object.keys(prices).length;
      
      html += `
        <div class="card" style="padding: 1.25rem; cursor: pointer; transition: all 0.2s;" onclick="openChannelPriceModal('${channel.id}')">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
            <h4 style="margin: 0; font-size: 1rem;">${channel.name}</h4>
            <span class="status-badge ${channel.is_active !== false ? 'active' : 'inactive'}">${channel.is_active !== false ? 'Activo' : 'Inactivo'}</span>
          </div>
          <p style="color: var(--color-gray); font-size: 0.85rem;">${productCount} producto(s) con precio</p>
        </div>
      `;
    });

    html += `</div>`;
    container.innerHTML = html;

  } catch (e) {
    console.error("Fetch Channel Prices Error:", e);
    container.innerHTML = `<div class="error-state"><p>Error al cargar precios: ${e.message}</p></div>`;
  }
}

function openChannelPriceModal(channelId) {
  const channel = window.salesChannelsData?.find(c => c.id === channelId);
  if (!channel) return;
  
  const products = window.productsData || [];
  const prices = window.pricesMap?.[channelId] || {};
  
  const modal = document.createElement("div");
  modal.className = "modal";
  modal.id = "channelPriceModal";
  
  let rows = products.map(p => {
    const price = prices[p.id];
    return `
      <tr>
        <td>${p.name}</td>
        <td>
          ${price !== undefined 
            ? `<span style="font-weight: 600; color: #2fb7b3;">$${price.toFixed(2)}</span>`
            : `<span style="color: #999;">-</span>`}
        </td>
        <td>
          <button class="btn-icon-sm" onclick="editChannelPrice('${channelId}', '${p.id}', ${price || 0})" title="${price ? 'Editar' : 'Agregar'}">
            <i class="ph ph-${price ? 'pencil-simple' : 'plus'}"></i>
          </button>
        </td>
      </tr>
    `;
  }).join('');

  modal.innerHTML = `
    <div class="modal-content" style="max-width: 700px; width: 95%;">
      <div class="modal-header">
        <h2>${channel.name} - Precios</h2>
        <button class="btn-close-modal" onclick="closeChannelPriceModal()"><i class="ph ph-x"></i></button>
      </div>
      <div class="modal-body" style="padding: 1.5rem; max-height: 70vh; overflow-y: auto;">
        <table class="data-table" style="font-size: 0.9rem;">
          <thead>
            <tr>
              <th>Producto</th>
              <th>Precio</th>
              <th style="width: 50px;">Acciones</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="closeChannelPriceModal()">Cerrar</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
}

function editChannelPrice(channelId, productId, currentPrice) {
  const product = window.productsData?.find(p => p.id === productId);
  if (!product) return;
  
  const modal = document.createElement("div");
  modal.className = "modal";
  modal.id = "editPriceModal";
  
  modal.innerHTML = `
    <div class="modal-content" style="max-width: 400px;">
      <div class="modal-header">
        <h2>Editar Precio</h2>
        <button class="btn-close-modal" onclick="closeEditPriceModal()"><i class="ph ph-x"></i></button>
      </div>
      <div class="modal-body" style="padding: 1.5rem;">
        <p style="margin-bottom: 1rem;"><strong>${product.name}</strong></p>
        <div class="form-group">
          <label>Precio</label>
          <input type="number" id="editPriceValue" value="${currentPrice || 0}" step="0.01" min="0" style="width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 4px;">
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="closeEditPriceModal()">Cancelar</button>
        <button class="btn btn-primary" onclick="saveChannelPrice('${channelId}', '${productId}')">Guardar</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
}

function closeEditPriceModal() {
  const modal = document.getElementById("editPriceModal");
  if (modal) modal.remove();
}

async function saveChannelPrice(channelId, productId) {
  const price = parseFloat(document.getElementById("editPriceValue").value);
  if (isNaN(price) || price < 0) {
    alert("Precio inválido");
    return;
  }
  
  try {
    const token = localStorage.getItem("access_token");
    // Uses POST with price as query param
    const res = await fetch(`${FULL_API_URL}/sales/channels/${channelId}/prices/${productId}?price=${price}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    
    if (!res.ok) throw new Error("Error al guardar precio");
    
    window.pricesMap[channelId][productId] = price;
    closeEditPriceModal();
    closeChannelPriceModal();
    fetchChannelPrices(document.getElementById("dynamic-content"));
  } catch (e) {
    alert(e.message);
  }
}

function closeChannelPriceModal() {
  const modal = document.getElementById("channelPriceModal");
  if (modal) modal.remove();
}

window.fetchChannelPrices = fetchChannelPrices;
window.openChannelPriceModal = openChannelPriceModal;
window.editChannelPrice = editChannelPrice;
window.closeChannelPriceModal = closeChannelPriceModal;
window.saveChannelPrice = saveChannelPrice;
window.closeEditPriceModal = closeEditPriceModal;

/* --- Purchase Orders (Órdenes de Compra) --- */

async function fetchPurchaseOrders(container) {
  container.innerHTML = '<div class="loading-spinner"><i class="ph ph-spinner ph-spin"></i> Cargando órdenes de compra...</div>';
  
  try {
    const token = localStorage.getItem("access_token");
    
    const response = await fetch(`${FULL_API_URL}/orders/`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || `Error ${response.status}`);
    }

    let orders = await response.json();
    orders.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    window.purchaseOrdersData = orders;
    
    if (!window.suppliersData) {
      const supRes = await fetch(`${FULL_API_URL}/suppliers/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (supRes.ok) window.suppliersData = await supRes.json();
    }

    const getStatusBadge = (status) => {
      const colors = {
        'DRAFT': { bg: '#e0e0e0', text: '#666' },
        'SENT': { bg: '#cce5ff', text: '#004085' },
        'RECEIVED': { bg: '#d4edda', text: '#155724' },
        'PARTIALLY_RECEIVED': { bg: '#fff3cd', text: '#856404' },
        'CANCELLED': { bg: '#f8d7da', text: '#721c24' }
      };
      const labels = {
        'DRAFT': 'Borrador',
        'SENT': 'Enviada',
        'RECEIVED': 'Recibida',
        'PARTIALLY_RECEIVED': 'Parcial',
        'CANCELLED': 'Cancelada'
      };
      const c = colors[status] || colors['DRAFT'];
      return `<span style="background: ${c.bg}; color: ${c.text}; padding: 0.2rem 0.5rem; border-radius: 4px; font-size: 0.75rem; font-weight: 500;">${labels[status] || status}</span>`;
    };

    const currentUserRole = window.currentUser?.role || 'EMPLOYEE';
    const canCreateOrder = currentUserRole === 'COMPANY';

    let html = `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
        <div>
          <h3>Órdenes de Compra</h3>
          <p style="color:var(--color-gray); font-size:0.9rem;">${canCreateOrder ? 'Gestiona las órdenes a proveedores' : 'Recibe la mercadería de las órdenes enviadas'}</p>
        </div>
        ${canCreateOrder ? `
        <button class="btn btn-primary" onclick="openPurchaseOrderModal()" style="width: auto; padding: 0.5rem 1rem; font-size: 0.9rem;">
          <i class="ph ph-plus"></i>Nueva Orden
        </button>
        ` : ''}
      </div>
    `;

    if (orders.length === 0) {
      html += `<div class="empty-state"><p>No hay órdenes de compra.</p></div>`;
    } else {
      html += `
        <div class="table-container card">
          <table class="data-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Proveedor</th>
                <th>Estado</th>
                <th>Entrega Prevista</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
      `;
      
      orders.forEach(order => {
        const supplier = window.suppliersData?.find(s => s.id === order.supplier_id);
        const deliveryDate = order.expected_delivery_date ? new Date(order.expected_delivery_date).toLocaleDateString() : '-';
        
        html += `
          <tr>
            <td>${new Date(order.created_at).toLocaleDateString()}</td>
            <td>${supplier?.name || 'Proveedor'}</td>
            <td>${getStatusBadge(order.status)}</td>
            <td>${deliveryDate}</td>
            <td>
              <button class="btn-icon-sm" onclick="window.viewPurchaseOrderDetails('${order.id}')" title="Ver">
                <i class="ph ph-eye"></i>
              </button>
              ${order.status !== 'RECEIVED' && order.status !== 'CANCELLED' ? `
              <button class="btn-icon-sm" onclick="window.receivePurchaseOrder('${order.id}')" title="Recibir">
                <i class="ph ph-package-check"></i>
              </button>
              ` : ''}
            </td>
          </tr>
        `;
      });

      html += `</tbody></table></div>`;
    }

    container.innerHTML = html;

  } catch (e) {
    console.error("Fetch Purchase Orders Error:", e);
    container.innerHTML = `<div class="error-state"><p>Error: ${e.message}</p></div>`;
  }
}

function openPurchaseOrderModal() {
  const modal = document.createElement("div");
  modal.className = "modal";
  modal.id = "modalPurchaseOrder";
  document.body.appendChild(modal);

  window.poData = {
    supplier_id: null,
    expected_delivery_date: '',
    notes: '',
    items: []
  };

  renderPurchaseOrderForm();
}

function renderPurchaseOrderForm() {
  const container = document.getElementById("modalPurchaseOrder");
  if (!container) return;

  const suppliers = window.suppliersData || [];
  const products = window.productsData || [];
  const items = window.poData?.items || [];
  const total = items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);

  let supplierOptions = '<option value="">Seleccionar proveedor</option>';
  suppliers.forEach(s => {
    supplierOptions += `<option value="${s.id}">${s.name}</option>`;
  });

  let productOptions = '<option value="">Seleccionar producto</option>';
  products.forEach(p => {
    productOptions += `<option value="${p.id}" data-price="${p.cost_price || 0}">${p.name} - $${p.cost_price?.toFixed(2) || '0.00'}</option>`;
  });

  container.innerHTML = `
    <div class="modal-content" style="max-width: 800px; width: 95%;">
      <div class="modal-header">
        <h2>Nueva Orden de Compra</h2>
        <button class="btn-close-modal" onclick="closePurchaseOrderModal()"><i class="ph ph-x"></i></button>
      </div>
      <div class="modal-body" style="padding: 1.5rem; max-height: 70vh; overflow-y: auto;">
        <div class="form-row" style="margin-bottom: 1rem;">
          <div class="form-group">
            <label>Proveedor</label>
            <select id="poSupplier" onchange="window.onPOSupplierChange()" style="width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 4px;">
              ${supplierOptions}
            </select>
          </div>
          <div class="form-group">
            <label>Fecha de Entrega Prevista</label>
            <input type="date" id="poDate" value="${window.poData?.expected_delivery_date || ''}" style="width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 4px;">
          </div>
        </div>

        <div class="form-group" style="margin-bottom: 1rem;">
          <label>Notas</label>
          <textarea id="poNotes" placeholder="Notas adicionales..." style="width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 4px;">${window.poData?.notes || ''}</textarea>
        </div>

        <div style="border: 1px solid #ddd; border-radius: 4px; margin-bottom: 1rem;">
          <table class="data-table" style="margin: 0;">
            <thead>
              <tr>
                <th>Producto</th>
                <th>Cantidad</th>
                <th>Precio Unit.</th>
                <th>Subtotal</th>
                <th style="width: 50px;"></th>
              </tr>
            </thead>
            <tbody id="poItemsTable">
              ${items.length === 0 ? '<tr><td colspan="5" style="text-align: center; color: #888;">No hay productos agregados</td></tr>' : 
                items.map((item, idx) => {
                  const product = products.find(p => p.id === item.product_id);
                  return `<tr>
                    <td>${product?.name || 'Producto'}</td>
                    <td>${item.quantity}</td>
                    <td>$${item.unit_price?.toFixed(2)}</td>
                    <td>$${(item.quantity * item.unit_price).toFixed(2)}</td>
                    <td><button class="btn-icon-sm btn-danger" onclick="window.removePOItem(${idx})"><i class="ph ph-trash"></i></button></td>
                  </tr>`;
                }).join('')
              }
            </tbody>
          </table>
        </div>

        <div style="display: flex; gap: 0.5rem; align-items: end; margin-bottom: 1rem;">
          <div style="flex: 2;">
            <label>Agregar Producto</label>
            <select id="poProductSelect" style="width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 4px;">
              ${productOptions}
            </select>
          </div>
          <div style="flex: 1; min-width: 100px;">
            <label>Cantidad</label>
            <input type="number" id="poProductQty" min="0.01" step="0.01" value="1" style="width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 4px;">
          </div>
          <button class="btn btn-primary" onclick="window.addPOItem()" style="padding: 0.75rem 1rem;">Agregar</button>
        </div>

        <div style="text-align: right; padding: 1rem; background: #e8f5e9; border-radius: 8px;">
          <span style="font-size: 1.1rem; font-weight: bold;">Total: $${total.toFixed(2)}</span>
        </div>
      </div>
      <div class="modal-footer" style="justify-content: space-between;">
        <button class="btn btn-secondary" onclick="closePurchaseOrderModal()">Cancelar</button>
        <button class="btn btn-primary" onclick="window.submitPurchaseOrder()" ${items.length === 0 ? 'disabled' : ''}>Crear Orden</button>
      </div>
    </div>
  `;
}

function onPOSupplierChange() {
  const supplierId = document.getElementById("poSupplier")?.value;
  if (window.poData) {
    window.poData.supplier_id = supplierId;
  }
}

function addPOItem() {
  const productSelect = document.getElementById("poProductSelect");
  const qtyInput = document.getElementById("poProductQty");
  
  const productId = productSelect?.value;
  const quantity = parseFloat(qtyInput?.value) || 1;
  
  if (!productId) {
    showToast("Selecciona un producto", "warning");
    return;
  }

  const product = window.productsData?.find(p => p.id === productId);
  
  if (!window.poData) window.poData = {};
  window.poData.items.push({
    product_id: productId,
    product_name: product?.name || 'Producto',
    quantity: quantity,
    unit_price: product?.cost_price || 0
  });
  
  productSelect.value = "";
  qtyInput.value = "1";
  
  window.poData.expected_delivery_date = document.getElementById("poDate")?.value || '';
  window.poData.notes = document.getElementById("poNotes")?.value || '';
  
  renderPurchaseOrderForm();
}

function removePOItem(index) {
  if (window.poData?.items) {
    window.poData.items.splice(index, 1);
    renderPurchaseOrderForm();
  }
}

async function submitPurchaseOrder() {
  const supplierId = document.getElementById("poSupplier")?.value;
  const expectedDate = document.getElementById("poDate")?.value;
  const notes = document.getElementById("poNotes")?.value;
  const items = window.poData?.items || [];

  if (!supplierId) {
    showToast("Selecciona un proveedor", "warning");
    return;
  }
  if (items.length === 0) {
    showToast("Agrega al menos un producto", "warning");
    return;
  }

  const payload = {
    supplier_id: supplierId,
    expected_delivery_date: expectedDate || null,
    notes: notes || "",
    items: items.map(item => ({
      product_id: item.product_id,
      quantity: item.quantity,
      unit_price: item.unit_price
    }))
  };

  try {
    const token = localStorage.getItem("access_token");
    const res = await fetch(`${FULL_API_URL}/orders/`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || "Error al crear orden");
    }

    showToast("Orden de compra creada");
    closePurchaseOrderModal();
    fetchPurchaseOrders(document.getElementById("dynamic-content"));

  } catch (error) {
    showToast(error.message, "error");
  }
}

function closePurchaseOrderModal() {
  const modal = document.getElementById("modalPurchaseOrder");
  if (modal) modal.remove();
  window.poData = null;
}

async function viewPurchaseOrderDetails(orderId) {
  const order = window.purchaseOrdersData?.find(o => o.id === orderId);
  if (!order) return;

  const supplier = window.suppliersData?.find(s => s.id === order.supplier_id);
  const products = window.productsData || [];

  const statusLabel = { DRAFT: 'Borrador', SENT: 'Enviada', RECEIVED: 'Recibida', PARTIALLY_RECEIVED: 'Parcial', CANCELLED: 'Cancelada' }[order.status] || order.status;

  const modal = document.createElement("div");
  modal.className = "modal";
  modal.innerHTML = `
    <div class="modal-content" style="max-width: 600px;">
      <div class="modal-header">
        <h2>Detalles de Orden de Compra</h2>
        <button class="btn-close-modal" onclick="this.closest('.modal').remove()"><i class="ph ph-x"></i></button>
      </div>
      <div class="modal-body">
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
          <div><p style="color: var(--text-muted); margin: 0; font-size: 0.8rem;">Fecha</p><p style="margin: 0; font-weight: 500;">${new Date(order.created_at).toLocaleString()}</p></div>
          <div><p style="color: var(--text-muted); margin: 0; font-size: 0.8rem;">Estado</p><span class="status-badge">${statusLabel}</span></div>
          <div><p style="color: var(--text-muted); margin: 0; font-size: 0.8rem;">Proveedor</p><p style="margin: 0;">${supplier?.name || 'N/A'}</p></div>
          <div><p style="color: var(--text-muted); margin: 0; font-size: 0.8rem;">Entrega Prevista</p><p style="margin: 0;">${order.expected_delivery_date ? new Date(order.expected_delivery_date).toLocaleDateString() : '-'}</p></div>
        </div>
        
        <h4 style="margin: 1rem 0 0.5rem;">Items</h4>
        <table class="data-table" style="font-size: 0.85rem;">
          <thead><tr><th>Producto</th><th>Cantidad</th><th>Recibido</th><th>Precio</th></tr></thead>
          <tbody>
            ${order.items?.map(item => {
              const product = products.find(p => p.id === item.product_id);
              return `
              <tr>
                <td>${product?.name || item.product_id}</td>
                <td>${item.quantity}</td>
                <td>${item.received_quantity || 0}</td>
                <td>$${item.unit_price?.toFixed(2)}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
        ${order.notes ? `<p style="margin-top: 1rem; color: var(--text-muted); font-size: 0.85rem;"><strong>Notas:</strong> ${order.notes}</p>` : ''}
      </div>
      <div class="modal-footer">
        <button class="btn btn-primary" onclick="this.closest('.modal').remove()">Cerrar</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
}

async function receivePurchaseOrder(orderId) {
  const order = window.purchaseOrdersData?.find(o => o.id === orderId);
  if (!order) return;

  const products = window.productsData || [];

  const modal = document.createElement("div");
  modal.className = "modal";
  modal.innerHTML = `
    <div class="modal-content" style="max-width: 500px;">
      <div class="modal-header">
        <h2>Recibir Orden</h2>
        <button class="btn-close-modal" onclick="this.closest('.modal').remove()"><i class="ph ph-x"></i></button>
      </div>
      <div class="modal-body">
        <p style="margin-bottom: 1rem;">Ingresa las cantidades recibidas para cada producto:</p>
        <div id="receiveItemsContainer" style="max-height: 300px; overflow-y: auto;">
          ${order.items?.map(item => {
            const product = products.find(p => p.id === item.product_id);
            const pending = item.quantity - (item.received_quantity || 0);
            return `
            <div style="display: flex; gap: 0.5rem; margin-bottom: 0.5rem; align-items: center;">
              <span style="flex: 1;">${product?.name || 'Producto'}</span>
              <span style="color: #666; font-size: 0.85rem;">Pendiente: ${pending}</span>
              <input type="number" id="receive_${item.id}" min="0" step="0.01" max="${pending}" value="${pending}" style="width: 80px; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
            </div>`;
          }).join('')}
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">Cancelar</button>
        <button class="btn btn-primary" onclick="window.confirmReceivePurchaseOrder('${orderId}')">Confirmar Recepción</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
}

async function confirmReceivePurchaseOrder(orderId) {
  const order = window.purchaseOrdersData?.find(o => o.id === orderId);
  if (!order) return;

  const items = [];
  for (const item of order.items) {
    const input = document.getElementById(`receive_${item.id}`);
    const qty = parseFloat(input?.value) || 0;
    if (qty > 0) {
      items.push({ product_id: item.product_id, quantity: qty });
    }
  }

  if (items.length === 0) {
    showToast("Ingresa al menos una cantidad", "warning");
    return;
  }

  try {
    const token = localStorage.getItem("access_token");
    const res = await fetch(`${FULL_API_URL}/orders/${orderId}/receive`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(items)
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || "Error al recibir orden");
    }

    showToast("Orden recibida correctamente");
    document.querySelector('.modal')?.remove();
    fetchPurchaseOrders(document.getElementById("dynamic-content"));

  } catch (error) {
    showToast(error.message, "error");
  }
}

window.fetchPurchaseOrders = fetchPurchaseOrders;
window.openPurchaseOrderModal = openPurchaseOrderModal;
window.viewPurchaseOrderDetails = viewPurchaseOrderDetails;
window.receivePurchaseOrder = receivePurchaseOrder;
window.confirmReceivePurchaseOrder = confirmReceivePurchaseOrder;

/* --- Sidebar Toggle --- */
let sidebarTexts = {};

function toggleSidebar() {
  const sidebar = document.getElementById("mainSidebar");
  if (!sidebar) return;
  
  const isCollapsed = !sidebar.classList.contains("collapsed");
  sidebar.classList.toggle("collapsed");
  
  // Guardar textos la primera vez
  if (Object.keys(sidebarTexts).length === 0) {
    document.querySelectorAll(".nav-item").forEach((item, idx) => {
      const text = Array.from(item.childNodes)
        .filter(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim())
        .map(n => n.textContent.trim())[0];
      if (text) sidebarTexts[idx] = text;
    });
  }
  
  // Aplicar/u ocultar textos
  if (isCollapsed) {
    document.querySelectorAll(".nav-item").forEach((item, idx) => {
      const textNode = Array.from(item.childNodes)
        .find(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
      if (textNode && sidebarTexts[idx]) {
        textNode.textContent = "";
      }
    });
  } else {
    document.querySelectorAll(".nav-item").forEach((item, idx) => {
      const textNode = Array.from(item.childNodes)
        .find(n => n.nodeType === Node.TEXT_NODE);
      if (textNode && sidebarTexts[idx]) {
        textNode.textContent = " " + sidebarTexts[idx];
      }
    });
  }
  
  const btn = document.getElementById("sidebarToggleIcon");
  if (btn) {
    const isCollapsed = sidebar.classList.contains("collapsed");
    if (isCollapsed) {
      btn.className = "ph ph-lock";
      btn.title = "Expandir sidebar";
    } else {
      btn.className = "ph ph-lock-open";
      btn.title = "Colapsar sidebar";
    }
  }
}

window.toggleSidebar = toggleSidebar;
