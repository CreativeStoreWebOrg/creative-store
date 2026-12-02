// ============================================================================
// LÓGICA MODULAR: PESTAÑAS INDEPENDIENTES + PAGOS POR PRODUCTO + ADMIN
// ============================================================================

const STORE_STATE = {
  currentView: 'public',   // 'public' | 'admin'
  publicTab: 'inicio',     // 'inicio' | 'catalogo' | 'pasarela' | 'contacto'
  adminTab: 'catalogo',    // 'catalogo' | 'pasarela' | 'tienda' | 'seguridad'
  isAdminAuthenticated: false,
  editingItemId: null,
  editingProjectId: null,
  editingJobId: null,
  editingSponsorId: null,
  editingContractId: null,
  editingBannerId: null,
  draftBannerImageDataUrl: '',
  draftContractPdf: null,
  pendingDeepLinkItemId: null,
  classificationModalState: null,
  contracts: [],
  signingContractId: null,
  draftItemImages: [],
  draftProjectImages: [],
  draftJobDeliverables: [],
  galleryImages: [],
  galleryIndex: 0,
  editingAccountId: null,
  editingPlanId: null,
  config: null,
  catalog: [],
  salesCatalogs: [],
  categories: [],
  projects: [],
  activeJobs: [],
  paymentReports: [],
  coupons: [],
  sponsors: [],
  appliedCoupon: null,
  paymentAccounts: [],
  paymentPlans: [],
  filterSalesCatalog: 'todos',
  filterCategory: 'todas',
  filterType: 'todos',
  searchQuery: '',
  jobSearchQuery: '',
  jobStatusFilter: 'todos',
  ledgerFilter: 'todos',
  ledgerSearch: '',
  receiptsFilter: 'todos',
  receiptsSearch: '',
  receiptsGroupByClient: true,
  receiptZoomLevel: 1,
  sponsorFilter: 'todos',
  cart: [],
  checkoutDirectItem: null,
  checkoutReceipt: null,
  checkoutCustomerName: '',
  checkoutReference: '',
  checkoutCustomerPhone: '',
  selectedPlanId: null,
  selectedAccountId: null,
  isCartOpen: false,
  bcvRates: { usd: 46.85, eur: 50.60, updatedAt: null, isLive: false, source: 'Caché local' }
};

const PURCHASE_MODE_META = {
  unidad: { label: 'Por Unidad', qtyLabel: 'Cantidad de unidades', placeholder: 'Ej. Unidad individual, 1 pieza...' },
  cantidad: { label: 'Por Cantidad', qtyLabel: 'Cantidad deseada', placeholder: 'Ej. Mín. 5 uds, Al mayor desde 10...' },
  lote: { label: 'Por Lote / Paquete', qtyLabel: 'Cantidad de lotes / paquetes', placeholder: 'Ej. Lote de 12, Caja x24, Pack x6...' },
  contrato: { label: 'Por Contrato', qtyLabel: 'Alcance o duración del contrato', placeholder: 'Ej. Contrato mensual, Por proyecto o servicio contratado...' },
  suscripcion: { label: 'Suscripción', qtyLabel: 'Plan o duración deseada', placeholder: 'Ej. Mensual, Trimestral, Anual...' },
  servicio: { label: 'Por Proyecto / Servicio', qtyLabel: 'Alcance o cantidad', placeholder: 'Ej. Pago único, Por proyecto...' },
  membresia: { label: 'Membresía / Plan Socio', qtyLabel: 'Tipo de plan / duración', placeholder: 'Ej. Mensual, Plan VIP, Socio Activo...' },
  cotizacion: { label: 'Bajo Cotización', qtyLabel: 'Cantidad o detalles requeridos', placeholder: 'Ej. A medida según requerimiento...' },
  personalizado: { label: 'Personalizada', qtyLabel: 'Cantidad o especificación', placeholder: 'Ej. Por kilo, Por horas, Por combo...' },
  mencion: { label: 'Mención / Presentación', qtyLabel: 'Consulta o requerimiento', placeholder: 'Ej. Beneficio o detalle...' }
};

const SPONSOR_CLASSIFICATION_META = {
  division: { label: 'Alineación de División', badgeCls: 'bg-sky-500/20 text-sky-300 border-sky-500/40', icon: 'layers' },
  socio: { label: 'Socio / Alianza', badgeCls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40', icon: 'handshake' },
  patrocinio: { label: 'Patrocinio', badgeCls: 'bg-amber-500/20 text-amber-300 border-amber-500/40', icon: 'award' },
  otro: { label: 'Ecosistema', badgeCls: 'bg-purple-500/20 text-purple-300 border-purple-500/40', icon: 'sparkles' }
};

function getSponsorClassificationMeta(cls) {
  return SPONSOR_CLASSIFICATION_META[cls] || SPONSOR_CLASSIFICATION_META.socio;
}

function setSponsorFilter(filterKey) {
  STORE_STATE.sponsorFilter = filterKey || 'todos';
  ['todos', 'division', 'socio', 'patrocinio'].forEach(k => {
    const btn = document.getElementById(`spn-filter-${k}`);
    if (!btn) return;
    btn.className = k === STORE_STATE.sponsorFilter
      ? 'px-3 py-1 rounded-full text-[11px] font-bold bg-sky-600 text-white transition'
      : 'px-3 py-1 rounded-full text-[11px] font-medium text-slate-300 hover:text-white transition';
  });
  renderHomeModule();
  if (window.lucide) window.lucide.createIcons();
}

function hasFixedPrice(entity) {
  if (!entity || entity.priceOnRequest) return false;
  return entity.price !== null && entity.price !== undefined && entity.price !== '' && Number.isFinite(Number(entity.price));
}

function formatPurchaseModeLabel(mode, detail = '') {
  const cleanDetail = String(detail || '').trim();
  if (!mode || mode === 'mencion') return cleanDetail;
  const meta = PURCHASE_MODE_META[mode];
  const base = meta ? meta.label : mode;
  return cleanDetail ? `${base} · ${cleanDetail}` : base;
}

function togglePriceOnRequest(prefix) {
  const cb = document.getElementById(`${prefix}-price-on-request`);
  const quoteCb = document.getElementById(`${prefix}-quote-with-price`);
  const priceInput = document.getElementById(`${prefix}-price`);
  if (!cb || !priceInput) return;
  if (cb.checked) {
    if (quoteCb) quoteCb.checked = false;
    priceInput.value = '';
    priceInput.disabled = true;
    priceInput.classList.add('opacity-50');
  } else {
    priceInput.disabled = false;
    priceInput.classList.remove('opacity-50');
  }
}

function toggleQuoteWithPrice(prefix) {
  const quoteCb = document.getElementById(`${prefix}-quote-with-price`);
  const noPriceCb = document.getElementById(`${prefix}-price-on-request`);
  const priceInput = document.getElementById(`${prefix}-price`);
  if (!quoteCb || !priceInput) return;
  if (quoteCb.checked) {
    if (noPriceCb) noPriceCb.checked = false;
    priceInput.disabled = false;
    priceInput.classList.remove('opacity-50');
  }
}

function syncPriceOnRequestState(prefix) {
  const cb = document.getElementById(`${prefix}-price-on-request`);
  const priceInput = document.getElementById(`${prefix}-price`);
  if (!cb || !priceInput) return;
  if (priceInput.value.trim() !== '') {
    cb.checked = false;
    priceInput.disabled = false;
    priceInput.classList.remove('opacity-50');
  }
}

function updatePurchaseDetailPlaceholder(prefix) {
  const modeEl = document.getElementById(`${prefix}-purchase-mode`);
  const detailEl = document.getElementById(`${prefix}-purchase-detail`);
  if (!modeEl || !detailEl) return;
  const meta = PURCHASE_MODE_META[modeEl.value];
  if (meta && meta.placeholder) detailEl.placeholder = meta.placeholder;
}

function isUserInteractingWithForm() {
  const el = document.activeElement;
  if (el) {
    const tag = el.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable) {
      return true;
    }
  }
  const modal = document.getElementById('item-detail-modal');
  if (modal && !modal.classList.contains('hidden')) return true;
  return false;
}

function hasFormInputActivityIn(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return false;
  const active = document.activeElement;
  if (active && container.contains(active) && ['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName)) {
    return true;
  }
  const fields = container.querySelectorAll('input[type="text"], input[type="number"], input[type="url"], textarea');
  for (const f of fields) {
    if (f.value && f.value.trim().length > 0 && f.id !== 'pasarela-coupon-input') {
      return true;
    }
  }
  return false;
}

function setupMobileKeyboardListeners() {
  let blurTimer = null;
  document.addEventListener('focusin', ev => {
    if (window.innerWidth >= 1024) return;
    const t = ev.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) {
      if (t.type === 'checkbox' || t.type === 'radio' || t.type === 'file') return;
      clearTimeout(blurTimer);
      document.body.classList.add('keyboard-open');
    }
  });
  document.addEventListener('focusout', () => {
    clearTimeout(blurTimer);
    blurTimer = setTimeout(() => {
      const a = document.activeElement;
      const stillEditing = a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable) && !['checkbox', 'radio', 'file'].includes(a.type);
      if (!stillEditing) document.body.classList.remove('keyboard-open');
    }, 150);
  });
}

function scrollToCardForm(elementId) {
  const el = document.getElementById(elementId);
  if (el && typeof el.scrollIntoView === 'function') {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function initStore() {
  STORE_STATE.config = loadStoreConfig();
  applyStoreThemePalette(STORE_STATE.config?.themeColor || '#10B981');
  STORE_STATE.catalog = loadCatalogItems();
  STORE_STATE.salesCatalogs = loadSalesCatalogs();
  STORE_STATE.categories = loadCategories();
  STORE_STATE.projects = loadProjects();
  STORE_STATE.activeJobs = loadActiveJobs();
  STORE_STATE.paymentReports = loadPaymentReports();
  STORE_STATE.coupons = loadCoupons();
  STORE_STATE.sponsors = loadSponsors();
  STORE_STATE.paymentAccounts = loadPaymentAccounts();
  STORE_STATE.paymentPlans = loadPaymentPlans();
  STORE_STATE.contracts = typeof loadContracts === 'function' ? loadContracts() : [];
  STORE_STATE.bcvRates = loadCachedBcvRates();
  STORE_STATE.isAdminAuthenticated = sessionStorage.getItem(STORE_STORAGE_KEYS.ADMIN_AUTH) === 'true'
    || (isCurrentDeviceTrusted() && !sessionStorage.getItem('astro_admin_manual_logout'));
  loadCartFromStorage();
  setupMobileKeyboardListeners();

  // Desbloqueo automático de pedido si viene por enlace directo ?trabajo=TRB-109&pin=4829
  // o carga de vista previa simulada ?sim=ID
  try {
    const urlParams = new URLSearchParams(window.location.search);
    const paramJob = urlParams.get('trabajo');
    const paramPin = urlParams.get('pin');
    if (paramJob && paramPin && typeof registerMyJobKey === 'function') {
      registerMyJobKey(paramJob, paramPin);
    }
    const paramItem = urlParams.get('item');
    if (paramItem) {
      STORE_STATE.pendingDeepLinkItemId = paramItem;
    }
    const paramSim = urlParams.get('sim');
    if (paramSim && typeof setSimulatorModeEnabled === 'function') {
      setSimulatorModeEnabled(true);
      if (window.storeCloud && window.storeCloud.isConnected && typeof window.storeCloud.pullSimulatorPreview === 'function') {
        window.storeCloud.pullSimulatorPreview(paramSim).then(snap => {
          if (snap && typeof snap === 'object') {
            Object.entries(snap).forEach(([k, v]) => {
              localStorage.setItem('sim_' + k, JSON.stringify(v));
            });
            STORE_STATE.config = loadStoreConfig();
            STORE_STATE.catalog = loadCatalogItems();
            STORE_STATE.salesCatalogs = loadSalesCatalogs();
            STORE_STATE.categories = loadCategories();
            STORE_STATE.projects = loadProjects();
            STORE_STATE.activeJobs = loadActiveJobs();
            STORE_STATE.paymentAccounts = loadPaymentAccounts();
            STORE_STATE.paymentPlans = loadPaymentPlans();
            STORE_STATE.coupons = loadCoupons();
            STORE_STATE.sponsors = loadSponsors();
            updateSimulatorUI();
            refreshUIWithoutDisruptingUser(false);
            showToast('Vista previa del Modo Simulador cargada');
          }
        });
      }
    }
  } catch (e) {}

  switchView(resolveViewFromURL(), false);
  if (STORE_STATE.pendingDeepLinkItemId && STORE_STATE.catalog.some(i => i.id === STORE_STATE.pendingDeepLinkItemId)) {
    const deepId = STORE_STATE.pendingDeepLinkItemId;
    STORE_STATE.pendingDeepLinkItemId = null;
    setTimeout(() => openItemDetailModal(deepId), 120);
  }
  updateSimulatorUI();
  syncBcvRates(false);
  checkCustomerPaymentStatus(false);

  // Sincronizar con Supabase al iniciar SIN resetear scroll ni interrumpir escritura
  if (window.storeCloud && window.storeCloud.isConnected) {
    const supaCfg = typeof loadSupabaseCfg === 'function' ? loadSupabaseCfg() : null;
    if (supaCfg && window.AndroidAdminBridge && typeof window.AndroidAdminBridge.configureCloudMonitor === 'function') {
      window.AndroidAdminBridge.configureCloudMonitor(supaCfg.url, supaCfg.anonKey);
    }
    syncAllFromSupabase(false, { preserveScroll: true, preserveForms: true });
    if (typeof window.storeCloud.subscribeLiveUpdates === 'function') {
      let liveDebounce = null;
      window.storeCloud.subscribeLiveUpdates(() => {
        clearTimeout(liveDebounce);
        liveDebounce = setTimeout(() => {
          if (!isUserInteractingWithForm()) {
            syncAllFromSupabase(false, { preserveScroll: true, preserveForms: true });
          }
        }, 450);
      });
    }
  }

  // Sincronización automática al volver a la pestaña/ventana sin refrescar manualmente
  const triggerForegroundSync = () => {
    if (document.hidden || isUserInteractingWithForm()) return;
    if (window.storeCloud && window.storeCloud.isConnected) {
      syncAllFromSupabase(false, { preserveScroll: true, preserveForms: true });
    }
  };
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) triggerForegroundSync();
  });
  window.addEventListener('focus', triggerForegroundSync);

  // Polling ligero cada 6s tanto en Web Pública como en Panel Admin (Web y App) para reflejar cambios al instante
  setInterval(() => {
    if (isUserInteractingWithForm()) return;
    if (window.storeCloud && window.storeCloud.isConnected) {
      syncAllFromSupabase(false, { preserveScroll: true, preserveForms: true });
    }
  }, 6000);

  // Sincronización en tiempo real entre pestañas (cuando el Admin confirma el pago)
  window.addEventListener('storage', ev => {
    if (ev.key === STORE_STORAGE_KEYS.PAYMENT_REPORTS || ev.key === STORE_STORAGE_KEYS.ACTIVE_JOBS) {
      STORE_STATE.paymentReports = loadPaymentReports();
      STORE_STATE.activeJobs = loadActiveJobs();
      if (STORE_STATE.currentView === 'public') {
        if (STORE_STATE.publicTab === 'pasarela' && !hasFormInputActivityIn('pasarela-content-container')) {
          renderPasarelaModule();
        }
        if (STORE_STATE.publicTab === 'trabajos' && !isUserInteractingWithForm()) {
          renderTrabajosModule();
        }
        checkCustomerPaymentStatus(false);
      }
    }
  });
}

async function syncBcvRates(showFeedback = false) {
  const updated = await fetchLiveBcvRates();
  STORE_STATE.bcvRates = updated;

  if (STORE_STATE.currentView === 'public') {
    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setTxt('bento-bcv-usd', `Bs. ${Number(updated.usd).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
    setTxt('bento-bcv-eur', `Bs. ${Number(updated.eur).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
    const updatedText = updated.updatedAt
      ? `Actualizado: ${new Date(updated.updatedAt).toLocaleDateString('es-VE', { day: '2-digit', month: 'short' })} · ${updated.source}`
      : updated.source;
    setTxt('bento-bcv-updated', updatedText);

    if (STORE_STATE.publicTab === 'catalogo') renderCatalog();
    if (STORE_STATE.publicTab === 'pasarela' && !hasFormInputActivityIn('pasarela-content-container')) {
      renderPasarelaModule();
    }
    if (!hasFormInputActivityIn('cart-drawer')) {
      renderCart();
    }
    if (window.lucide) window.lucide.createIcons();
  }

  if (showFeedback) {
    showToast(updated.isLive
      ? `BCV actualizado: $ ${updated.usd} Bs · € ${updated.eur} Bs`
      : 'Sin conexión a API BCV, usando última tasa guardada');
  }
}

function resolveViewFromURL() {
  return document.body.dataset.page === 'admin' ? 'admin' : 'public';
}

function resetScrollArea() {
  if (window.innerWidth >= 1024) {
    const area = document.getElementById('main-scroll-area');
    if (area) area.scrollTop = 0;
  } else {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
}

// --- CAMBIO ENTRE VISTA PÚBLICA Y VISTA ADMIN (ARCHIVOS SEPARADOS) ---
function switchView(viewName, updateUrl = true) {
  const isAdminPage = document.body.dataset.page === 'admin';
  if (viewName === 'public' && isAdminPage) {
    window.location.href = 'index.html';
    return;
  }

  STORE_STATE.currentView = viewName;
  const pubEl = document.getElementById('view-public');
  const admEl = document.getElementById('view-admin');
  const searchEl = document.getElementById('header-search-wrap');
  if (pubEl) pubEl.classList.toggle('hidden', viewName !== 'public');
  if (admEl) admEl.classList.toggle('hidden', viewName !== 'admin');
  if (searchEl) {
    searchEl.className = viewName === 'public' ? 'hidden lg:flex flex-1 max-w-xs' : 'hidden';
  }

  if (viewName === 'public') {
    switchPublicTab(STORE_STATE.publicTab, null, true);
  } else {
    renderAdminView();
  }

  resetScrollArea();
}

// --- CAMBIO DE MÓDULO INDEPENDIENTE EN VISTA PÚBLICA (SIN BAJAR CON SCROLL) ---
function switchPublicTab(tabName, filterOverride = null, shouldResetScroll = true) {
  STORE_STATE.publicTab = tabName;
  if (filterOverride) STORE_STATE.filterType = filterOverride;

  ['inicio', 'catalogo', 'proyectos', 'trabajos', 'canje', 'pasarela', 'contacto'].forEach(t => {
    const panel = document.getElementById(`pub-panel-${t}`);
    if (panel) panel.classList.toggle('hidden', t !== tabName);
  });

  renderNavigationChrome('public');
  renderCommonPublicTexts();

  if (tabName === 'inicio') renderHomeModule();
  if (tabName === 'catalogo') {
    populateCatalogSelectors();
    updateFilterButtonsUI();
    renderCatalog();
  }
  if (tabName === 'proyectos') renderProjectsModule();
  if (tabName === 'trabajos') renderTrabajosModule();
  if (tabName === 'canje') renderCanjeModule();
  if (tabName === 'pasarela') renderPasarelaModule();
  if (tabName === 'contacto') renderContactoModule();

  renderCart();
  if (shouldResetScroll) resetScrollArea();
  if (window.lucide) window.lucide.createIcons();
  const activeMobPill = document.getElementById(`mob-admin-tab-${tabName}`);
  if (activeMobPill && typeof activeMobPill.scrollIntoView === 'function') {
    try { activeMobPill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } catch (e) {}
  }
}

function renderNavigationChrome(viewName) {
  const topIcons = document.getElementById('sidebar-top-icons');
  const bottomIcons = document.getElementById('sidebar-bottom-icons');
  const mobileNav = document.getElementById('mobile-bottom-nav');
  const navActions = document.getElementById('navbar-actions-container');
  const modeBadge = document.getElementById('navbar-mode-badge');
  const subTitle = document.getElementById('navbar-subtitle');

  if (subTitle) subTitle.textContent = STORE_STATE.config.tagline;

  if (viewName === 'public') {
    const t = STORE_STATE.publicTab;
    if (modeBadge) {
      modeBadge.textContent = 'En línea';
      modeBadge.className = 'hidden sm:inline-block px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30';
    }

    const tabs = [
      { key: 'inicio', label: 'Inicio', icon: 'layout-grid' },
      { key: 'catalogo', label: 'Catálogo', icon: 'shopping-bag' },
      { key: 'proyectos', label: 'Proyectos', icon: 'briefcase' },
      { key: 'trabajos', label: 'Trabajos & Asesorías', icon: 'clock' },
      { key: 'canje', label: 'Canjear Código', icon: 'gift' },
      { key: 'pasarela', label: 'Reportar Pago', icon: 'wallet' },
      { key: 'contacto', label: 'Contacto', icon: 'message-square-heart' }
    ];

    topIcons.innerHTML = tabs.map(tab => `
      <button onclick="switchPublicTab('${tab.key}')" title="${tab.label}" class="w-10 h-10 rounded-full flex items-center justify-center transition ${t === tab.key ? 'bg-white text-slate-950 shadow' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}">
        <i data-lucide="${tab.icon}" class="w-5 h-5"></i>
      </button>
    `).join('');

    bottomIcons.innerHTML = `
      <a href="#" target="_blank" rel="noopener" title="WhatsApp Directo" class="dyn-wa-direct w-10 h-10 rounded-full text-emerald-400 hover:bg-emerald-500/20 flex items-center justify-center transition">
        <i data-lucide="message-circle" class="w-5 h-5"></i>
      </a>
    `;

    const mobTabs = [
      { key: 'inicio', label: 'Inicio', icon: 'home' },
      { key: 'catalogo', label: 'Catálogo', icon: 'shopping-bag' },
      { key: 'canje', label: 'Canjear', icon: 'gift', center: true },
      { key: 'trabajos', label: 'Trabajos', icon: 'clock' },
      { key: 'contacto', label: 'Contacto', icon: 'message-circle' }
    ];

    mobileNav.classList.remove('is-admin-nav');
    mobileNav.innerHTML = mobTabs.map(tab => {
      const active = t === tab.key;
      if (tab.center) {
        return `
          <button onclick="switchPublicTab('${tab.key}')" aria-label="${tab.label}" title="${tab.label}" class="mobile-pill-center ${active ? 'is-active' : ''}">
            <i data-lucide="${tab.icon}" class="w-5 h-5"></i>
          </button>
        `;
      }
      return `
        <button onclick="switchPublicTab('${tab.key}')" aria-label="${tab.label}" title="${tab.label}" class="mobile-pill-item ${active ? 'is-active' : ''}">
          <i data-lucide="${tab.icon}" class="w-5 h-5"></i>
          ${active ? `<span class="mobile-pill-dot"></span>` : ''}
        </button>
      `;
    }).join('');

    navActions.innerHTML = `
      <button onclick="switchPublicTab('canje')" title="Canjear Código o Asesoría" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-indigo-500/20 to-sky-500/20 text-indigo-300 hover:text-white border border-indigo-500/30 text-xs font-bold transition shadow-sm">
        <i data-lucide="gift" class="w-3.5 h-3.5 text-amber-300"></i>
        <span class="hidden sm:inline">Canjear Código</span>
      </button>
      <button onclick="toggleCartDrawer()" title="Carrito" class="relative p-2.5 rounded-full bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700 transition">
        <i data-lucide="shopping-cart" class="w-4 h-4 sm:w-5 sm:h-5"></i>
        <span id="cart-count-badge" class="hidden absolute -top-1 -right-1 px-1.5 min-w-[18px] h-[18px] rounded-full bg-emerald-500 text-[10px] font-extrabold text-slate-950 flex items-center justify-center">0</span>
      </button>
      <a href="#" target="_blank" rel="noopener" class="dyn-wa-direct hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-extrabold text-slate-950 bg-[#25D366] hover:bg-[#1ebe5d] transition">
        <i data-lucide="send" class="w-3.5 h-3.5"></i>
        <span>WhatsApp</span>
      </a>
    `;
  } else {
    const t = STORE_STATE.adminTab;
    if (modeBadge) {
      modeBadge.textContent = 'Modo Admin';
      modeBadge.className = 'hidden sm:inline-block px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40';
    }

    const tabs = [
      { key: 'catalogo', label: 'Catálogo', icon: 'shopping-bag' },
      { key: 'proyectos', label: 'Proyectos', icon: 'briefcase' },
      { key: 'trabajos', label: 'Trabajos', icon: 'clock' },
      { key: 'contratos', label: 'Contratos', icon: 'file-signature' },
      { key: 'pasarela', label: 'Comprobantes y Cobros', icon: 'wallet' },
      { key: 'tienda', label: 'Tienda', icon: 'sliders' },
      { key: 'portal', label: 'Portal Astro Tasas', icon: 'globe' },
      { key: 'seguridad', label: 'Seguridad', icon: 'shield-check' }
    ];

    topIcons.innerHTML = tabs.map(tab => `
      <button onclick="switchAdminTab('${tab.key}')" title="${tab.label}" class="w-10 h-10 rounded-full flex items-center justify-center transition ${t === tab.key ? 'bg-white text-slate-950 shadow' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}">
        <i data-lucide="${tab.icon}" class="w-5 h-5"></i>
      </button>
    `).join('');

    bottomIcons.innerHTML = `
      <button onclick="switchView('public')" title="Ver Tienda" class="w-10 h-10 rounded-full text-sky-300 hover:bg-sky-500/20 flex items-center justify-center transition">
        <i data-lucide="eye" class="w-5 h-5"></i>
      </button>
      ${STORE_STATE.isAdminAuthenticated ? `
        <button onclick="logoutAdmin()" title="Salir" class="w-10 h-10 rounded-full text-rose-300 hover:bg-rose-500/20 flex items-center justify-center transition">
          <i data-lucide="log-out" class="w-5 h-5"></i>
        </button>
      ` : ''}
    `;

    if (navActions) {
      navActions.innerHTML = `
        <button onclick="switchAdminTab('tienda'); setTimeout(() => { const el = document.getElementById('admin-notifications-center-card'); if (el) el.scrollIntoView({ behavior: 'smooth' }); }, 150);" title="Centro de Notificaciones y Alertas" class="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 transition flex items-center gap-1.5 text-xs font-bold">
          <i data-lucide="bell" class="w-3.5 h-3.5"></i>
          <span class="hidden sm:inline">Alertas</span>
          <span id="admin-header-notif-badge" class="px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold">0</span>
        </button>
      `;
    }

    const mobAdminTabs = [
      { key: 'catalogo', label: 'Catálogo', icon: 'shopping-bag' },
      { key: 'proyectos', label: 'Proyectos', icon: 'briefcase' },
      { key: 'trabajos', label: 'Trabajos', icon: 'clock' },
      { key: 'contratos', label: 'Contratos', icon: 'file-signature' },
      { key: 'pasarela', label: 'Pasarela', icon: 'wallet' },
      { key: 'tienda', label: 'Tienda', icon: 'sliders' },
      { key: 'portal', label: 'Portal', icon: 'globe' },
      { key: 'seguridad', label: 'Seguridad', icon: 'shield-check' }
    ];

    mobileNav.classList.toggle('is-admin-nav', Boolean(STORE_STATE.isAdminAuthenticated));
    mobileNav.innerHTML = STORE_STATE.isAdminAuthenticated ? mobAdminTabs.map(tab => {
      const active = t === tab.key;
      return `
        <button id="mob-admin-tab-${tab.key}" onclick="switchAdminTab('${tab.key}')" aria-label="${tab.label}" title="${tab.label}" class="mobile-admin-pill ${active ? 'is-active' : ''}">
          <i data-lucide="${tab.icon}" class="w-4 h-4"></i>
          <span>${tab.label}</span>
        </button>
      `;
    }).join('') : `
      <button onclick="switchView('public')" class="text-xs font-bold text-sky-400 py-1">Volver a la Tienda</button>
    `;

    navActions.innerHTML = `
      <button onclick="switchView('public')" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold text-sky-300 bg-sky-500/15 border border-sky-500/30">
        <i data-lucide="eye" class="w-3.5 h-3.5"></i> <span>Tienda</span>
      </button>
      ${STORE_STATE.isAdminAuthenticated ? `
        <button onclick="logoutAdmin()" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold text-rose-300 bg-rose-500/15 border border-rose-500/30">
          <i data-lucide="log-out" class="w-3.5 h-3.5"></i> <span>Salir</span>
        </button>
      ` : ''}
    `;
  }
}

function parseHexToRgb(hex) {
  const clean = String(hex || '#10B981').trim().replace('#', '');
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return { r: 16, g: 185, b: 129, hex: '#10B981' };
  const num = parseInt(full, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255, hex: `#${full.toUpperCase()}` };
}

function mixRgbHex(r, g, b, tr, tg, tb, weight) {
  const mr = Math.round(r * (1 - weight) + tr * weight);
  const mg = Math.round(g * (1 - weight) + tg * weight);
  const mb = Math.round(b * (1 - weight) + tb * weight);
  const toHex = n => Math.min(255, Math.max(0, n)).toString(16).padStart(2, '0');
  return { r: mr, g: mg, b: mb, hex: `#${toHex(mr)}${toHex(mg)}${toHex(mb)}` };
}

function applyStoreThemePalette(overrideHex = null) {
  const raw = overrideHex || STORE_STATE.config?.themeColor || '#10B981';
  const { r, g, b, hex } = parseHexToRgb(raw);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const dark = mixRgbHex(r, g, b, 2, 6, 23, 0.30);
  const deep = mixRgbHex(r, g, b, 4, 16, 28, 0.72);
  const light = mixRgbHex(r, g, b, 255, 255, 255, 0.36);
  const textBright = mixRgbHex(r, g, b, 255, 255, 255, 0.28);

  const root = document.documentElement.style;
  root.setProperty('--astro-accent', hex);
  root.setProperty('--astro-accent-dark', dark.hex);
  root.setProperty('--astro-accent-deep', deep.hex);
  root.setProperty('--astro-accent-deep-rgb', `${deep.r}, ${deep.g}, ${deep.b}`);
  root.setProperty('--astro-accent-light', light.hex);
  root.setProperty('--astro-accent-text', textBright.hex);
  root.setProperty('--astro-accent-contrast', lum > 0.54 ? '#020617' : '#FFFFFF');
  root.setProperty('--astro-accent-soft', `rgba(${r}, ${g}, ${b}, 0.16)`);
  root.setProperty('--astro-accent-border', `rgba(${r}, ${g}, ${b}, 0.38)`);
  root.setProperty('--astro-accent-glow', `rgba(${r}, ${g}, ${b}, 0.45)`);

  if (document.body) {
    document.body.classList.toggle('astro-custom-theme', hex !== '#10B981');
  }
  const picker = document.getElementById('cfg-theme-color');
  const hexLbl = document.getElementById('cfg-theme-color-hex');
  if (picker && picker.value.toUpperCase() !== hex) picker.value = hex;
  if (hexLbl) hexLbl.textContent = hex;
}

function previewStoreThemeColor(hex) {
  const { hex: normalized } = parseHexToRgb(hex);
  applyStoreThemePalette(normalized);
}

function applyAndSaveThemeColor(explicitHex = null) {
  const pickerVal = document.getElementById('cfg-theme-color')?.value;
  const { hex } = parseHexToRgb(explicitHex || pickerVal || '#10B981');
  STORE_STATE.config = { ...STORE_STATE.config, themeColor: hex };
  applyStoreThemePalette(hex);
  saveToStorage(STORE_STORAGE_KEYS.CONFIG, STORE_STATE.config);
  showToast(`Paleta de color actualizada (${hex})`);
}

function renderCommonPublicTexts() {
  const c = STORE_STATE.config;
  applyStoreThemePalette(c?.themeColor || '#10B981');
  document.querySelectorAll('.dyn-brand-name').forEach(el => { el.textContent = c.brandName; });
  const waUrl = buildWhatsAppUrl(c.welcomeMessage, c);
  document.querySelectorAll('.dyn-wa-direct').forEach(el => { el.href = waUrl; });
}

// --- MÓDULO 1: INICIO ---
let MOBILE_HOME_CAT_FILTER = 'todas';

function toggleMobileQuickMenu(forceState = null) {
  const drawer = document.getElementById('mobile-quick-menu');
  if (!drawer) return;
  const shouldOpen = forceState !== null ? Boolean(forceState) : drawer.classList.contains('hidden');
  drawer.classList.toggle('hidden', !shouldOpen);
  if (shouldOpen && window.lucide) window.lucide.createIcons();
}

function selectMobileHomeCategory(catName) {
  MOBILE_HOME_CAT_FILTER = catName || 'todas';
  renderMobileHomeStorefront();
  if (window.lucide) window.lucide.createIcons();
}

let _mobHeroIdx = 0;
let _mobHeroTimer = null;
let _mobHeroPausedByUser = false;
let _mobHeroTouchPaused = false;
let _mobHeroJustSwiped = false;

function getEffectiveHeroBanners() {
  const c = STORE_STATE.config || {};
  const list = Array.isArray(c.heroBanners) ? c.heroBanners.filter(Boolean) : [];
  if (list.length > 0) {
    return list.slice(0, 3).map((b, i) => ({
      id: b.id || `bnr-${i + 1}`,
      title: String(b.title || '').trim() || (c.heroHighlight || c.brandName || 'Creative Store'),
      subtitle: String(b.subtitle || ''),
      ctaText: String(b.ctaText || '').trim() || 'Explorar Ahora',
      imageUrl: String(b.imageUrl || ''),
      imageOpacity: Number.isFinite(Number(b.imageOpacity)) ? Math.min(100, Math.max(10, Number(b.imageOpacity))) : 38,
      actionType: b.actionType || 'catalogo',
      actionTarget: String(b.actionTarget || '')
    }));
  }

  const allItems = (Array.isArray(STORE_STATE.catalog) ? STORE_STATE.catalog : []).filter(i => !i.privateLinkOnly);
  const featured = allItems.find(i => Array.isArray(i.images) && i.images.length) || allItems[0] || null;
  const featuredImg = featured && Array.isArray(featured.images) && featured.images.length
    ? normalizeExternalImageUrl(featured.images[0])
    : '';
  return [{
    id: 'bnr-default-1',
    title: c.heroHighlight || c.brandName || 'Creative Store',
    subtitle: c.tagline || c.heroSubtitle || 'Tienda Digital',
    ctaText: 'Explorar Ahora',
    imageUrl: featuredImg,
    imageOpacity: 38,
    actionType: 'catalogo',
    actionTarget: ''
  }];
}

function setMobileHeroSlide(idx) {
  const banners = getEffectiveHeroBanners();
  if (!banners.length) return;
  _mobHeroIdx = ((idx % banners.length) + banners.length) % banners.length;
  renderMobileHeroCarousel();
}

function toggleMobileHeroPause() {
  _mobHeroPausedByUser = !_mobHeroPausedByUser;
  renderMobileHeroCarousel();
}

function triggerHeroBannerAction(idx) {
  if (_mobHeroJustSwiped) return;
  const banners = getEffectiveHeroBanners();
  const slide = banners[idx] || banners[0];
  if (!slide) return;
  const act = slide.actionType || 'catalogo';

  if (act === 'catalogo') {
    STORE_STATE.filterSalesCatalog = 'todos';
    STORE_STATE.filterCategory = 'todas';
    STORE_STATE.filterType = 'todos';
    switchPublicTab('catalogo');
  } else if (act === 'proyectos') {
    switchPublicTab('proyectos');
  } else if (act === 'canje') {
    switchPublicTab('canje');
  } else if (act === 'item') {
    if (slide.actionTarget && STORE_STATE.catalog.some(i => i.id === slide.actionTarget)) {
      openItemDetailModal(slide.actionTarget);
    } else {
      switchPublicTab('catalogo');
    }
  } else if (act === 'whatsapp') {
    const waUrl = buildWhatsAppUrl(slide.actionTarget || STORE_STATE.config.welcomeMessage, STORE_STATE.config);
    window.open(waUrl, '_blank', 'noopener');
  } else if (act === 'url' && slide.actionTarget) {
    window.open(slide.actionTarget, '_blank', 'noopener');
  } else {
    switchPublicTab('catalogo');
  }
}

function renderHeroBannerIntoElement(heroEl, isDesktop = false) {
  if (!heroEl) return;

  const banners = getEffectiveHeroBanners();
  if (_mobHeroIdx >= banners.length) _mobHeroIdx = 0;
  const slide = banners[_mobHeroIdx] || banners[0];
  if (!slide) return;

  const imgSrc = slide.imageUrl ? normalizeExternalImageUrl(slide.imageUrl) : '';
  const opacityFrac = Math.min(1, Math.max(0.1, Number(slide.imageOpacity ?? 38) / 100));

  heroEl.onclick = () => triggerHeroBannerAction(_mobHeroIdx);

  if (!heroEl.dataset.carouselBound) {
    heroEl.dataset.carouselBound = '1';
    let startX = 0;
    let startY = 0;
    heroEl.addEventListener('touchstart', ev => {
      _mobHeroTouchPaused = true;
      const t = ev.touches && ev.touches[0];
      if (t) {
        startX = t.clientX;
        startY = t.clientY;
      }
    }, { passive: true });

    heroEl.addEventListener('touchend', ev => {
      _mobHeroTouchPaused = false;
      const t = ev.changedTouches && ev.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;
      if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy)) {
        _mobHeroJustSwiped = true;
        setTimeout(() => { _mobHeroJustSwiped = false; }, 260);
        setMobileHeroSlide(dx < 0 ? _mobHeroIdx + 1 : _mobHeroIdx - 1);
      }
    }, { passive: true });

    heroEl.addEventListener('touchcancel', () => {
      _mobHeroTouchPaused = false;
    }, { passive: true });

    if (isDesktop) {
      heroEl.addEventListener('mouseenter', () => { _mobHeroTouchPaused = true; });
      heroEl.addEventListener('mouseleave', () => { _mobHeroTouchPaused = false; });
    }
  }

  heroEl.innerHTML = `
    ${imgSrc ? `<img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(slide.title)}" class="absolute inset-0 w-full h-full object-cover pointer-events-none transition-opacity duration-500" style="opacity: ${opacityFrac};" />` : ''}
    <div class="astro-hero-scrim absolute inset-0 pointer-events-none"></div>

    <div class="relative z-10 flex-1 flex flex-col justify-center ${isDesktop ? 'max-w-[78%] space-y-2' : 'max-w-[85%] space-y-1.5'}">
      <div class="${isDesktop ? 'text-2xl' : 'text-lg sm:text-xl'} font-extrabold text-white leading-tight drop-shadow-sm">${escapeHtml(slide.title)}</div>
      ${slide.subtitle ? `<p class="${isDesktop ? 'text-xs sm:text-sm' : 'text-[11px]'} text-emerald-100/90 leading-snug line-clamp-2 drop-shadow-sm">${escapeHtml(slide.subtitle)}</p>` : ''}
      <div class="pt-1">
        <button type="button" onclick="event.stopPropagation(); triggerHeroBannerAction(${_mobHeroIdx});" class="px-4 ${isDesktop ? 'py-2 text-xs' : 'py-1.5 text-xs'} rounded-full bg-white text-slate-950 font-extrabold shadow-md hover:bg-emerald-50 transition">
          ${escapeHtml(slide.ctaText || 'Explorar Ahora')}
        </button>
      </div>
    </div>

    <div class="relative z-10 flex items-center justify-between pt-2">
      ${isDesktop && banners.length > 1 ? `
        <div class="flex items-center gap-1.5">
          <button type="button" onclick="event.stopPropagation(); setMobileHeroSlide(_mobHeroIdx - 1);" aria-label="Anuncio anterior" class="w-7 h-7 rounded-full bg-slate-950/55 hover:bg-slate-900 border border-white/15 text-white/90 flex items-center justify-center text-xs font-bold">&lsaquo;</button>
          <button type="button" onclick="event.stopPropagation(); setMobileHeroSlide(_mobHeroIdx + 1);" aria-label="Siguiente anuncio" class="w-7 h-7 rounded-full bg-slate-950/55 hover:bg-slate-900 border border-white/15 text-white/90 flex items-center justify-center text-xs font-bold">&rsaquo;</button>
        </div>
      ` : '<span class="w-7"></span>'}
      <div class="flex items-center justify-center gap-1.5">
        ${banners.map((_, idx) => `
          <button type="button" onclick="event.stopPropagation(); setMobileHeroSlide(${idx});" aria-label="Anuncio ${idx + 1}" class="h-1.5 rounded-full transition-all ${idx === _mobHeroIdx ? 'w-5 bg-white' : 'w-1.5 bg-white/40'}"></button>
        `).join('')}
      </div>
      ${banners.length > 1 ? `
        <button type="button" onclick="event.stopPropagation(); toggleMobileHeroPause();" title="${_mobHeroPausedByUser ? 'Reanudar rotación' : 'Mantener este anuncio'}" class="w-7 h-7 rounded-full bg-slate-950/55 hover:bg-slate-900 border border-white/15 text-white/90 flex items-center justify-center text-[10px] font-bold">
          ${_mobHeroPausedByUser ? '▶' : '⏸'}
        </button>
      ` : '<span class="w-7"></span>'}
    </div>
  `;
}

function renderMobileHeroCarousel() {
  renderHeroBannerIntoElement(document.getElementById('mob-hero-banner'), false);
  renderHeroBannerIntoElement(document.getElementById('desk-hero-banner'), true);

  if (!_mobHeroTimer) {
    _mobHeroTimer = setInterval(() => {
      const list = getEffectiveHeroBanners();
      if (list.length <= 1) return;
      if (_mobHeroPausedByUser || _mobHeroTouchPaused || document.hidden) return;
      if (STORE_STATE.currentView !== 'public' || STORE_STATE.publicTab !== 'inicio') return;
      _mobHeroIdx = (_mobHeroIdx + 1) % list.length;
      renderMobileHeroCarousel();
    }, 4500);
  }
}

function renderMobileHomeStorefront() {
  const heroEl = document.getElementById('mob-hero-banner');
  const catsEl = document.getElementById('mob-categories-strip');
  const shelfEl = document.getElementById('mob-top-picks-shelf');
  if (!heroEl && !catsEl && !shelfEl) return;

  const c = STORE_STATE.config;
  const sym = c.currencySymbol || '$';
  const rates = STORE_STATE.bcvRates || loadCachedBcvRates();
  const usdEl = document.getElementById('mob-bcv-usd');
  const eurEl = document.getElementById('mob-bcv-eur');
  if (usdEl) usdEl.textContent = `Bs. ${Number(rates.usd).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (eurEl) eurEl.textContent = `EUR: Bs. ${Number(rates.eur).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const allItems = (Array.isArray(STORE_STATE.catalog) ? STORE_STATE.catalog : []).filter(i => !i.privateLinkOnly);

  const deskHeroEl = document.getElementById('desk-hero-banner');
  if ((heroEl || deskHeroEl) && !_mobHeroTouchPaused) {
    renderMobileHeroCarousel();
  }

  if (catsEl) {
    const catIcons = ['zap', 'layers', 'sparkles', 'shopping-bag', 'briefcase', 'sliders', 'shield-check'];
    const cats = [{ key: 'todas', label: 'Todos', icon: 'zap' }]
      .concat((STORE_STATE.categories || []).map((cat, idx) => ({
        key: cat,
        label: cat,
        icon: catIcons[(idx + 1) % catIcons.length]
      })));

    catsEl.innerHTML = cats.map(cat => {
      const active = MOBILE_HOME_CAT_FILTER === cat.key;
      return `
        <button type="button" onclick="selectMobileHomeCategory('${escapeHtml(cat.key)}')" class="flex flex-col items-center gap-1.5 shrink-0">
          <div class="w-13 h-13 w-[52px] h-[52px] rounded-2xl flex items-center justify-center border transition ${active ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow-lg shadow-emerald-500/25' : 'bg-slate-900/90 text-slate-300 border-slate-800'}">
            <i data-lucide="${cat.icon}" class="w-5 h-5"></i>
          </div>
          <span class="text-[11px] max-w-[64px] truncate ${active ? 'font-bold text-white' : 'text-slate-400'}">${escapeHtml(cat.label)}</span>
        </button>
      `;
    }).join('');
  }

  if (shelfEl) {
    const filtered = allItems.filter(i => MOBILE_HOME_CAT_FILTER === 'todas' || i.category === MOBILE_HOME_CAT_FILTER);
    if (!filtered.length) {
      shelfEl.innerHTML = `<div class="w-full p-5 rounded-2xl bg-slate-900/80 border border-slate-800 text-center text-xs text-slate-400">No hay productos o servicios en esta categoría.</div>`;
    } else {
      shelfEl.innerHTML = filtered.map(item => {
        const priced = hasFixedPrice(item);
        const isQuoteWithPrice = Boolean(priced && item.quoteWithPrice);
        const imgs = (Array.isArray(item.images) ? item.images : []).map(normalizeExternalImageUrl);
        const waBtn = !priced || isQuoteWithPrice;
        return `
          <article onclick="openItemDetailModal('${item.id}')" class="w-[168px] shrink-0 snap-start rounded-3xl bg-slate-900/90 border border-slate-800 p-3 flex flex-col justify-between gap-2.5 cursor-pointer">
            <div>
              <div class="h-28 rounded-2xl bg-slate-950 border border-slate-800/80 overflow-hidden flex items-center justify-center relative">
                ${imgs.length
                  ? `<img src="${escapeHtml(imgs[0])}" alt="${escapeHtml(item.name)}" class="w-full h-full object-cover" />`
                  : `<i data-lucide="${escapeHtml(item.icon || 'shopping-bag')}" class="w-8 h-8 text-emerald-400"></i>`}
              </div>
              <h3 class="text-xs font-extrabold text-white truncate mt-2.5">${escapeHtml(item.name)}</h3>
              <p class="text-[10px] text-slate-400 truncate">${escapeHtml(item.category)}</p>
            </div>
            <div class="flex items-center justify-between gap-2 pt-1">
              <div class="min-w-0">
                <span class="text-xs font-extrabold ${priced ? 'text-emerald-400' : 'text-amber-300'} block truncate">${priced ? `${escapeHtml(sym)}${Number(item.price).toFixed(2)}` : 'Cotizar'}</span>
                ${isQuoteWithPrice ? `<span class="text-[9px] font-bold text-emerald-300 block leading-none mt-0.5">Cotizar por WhatsApp</span>` : ''}
              </div>
              <button type="button" onclick="event.stopPropagation(); ${waBtn ? `openDirectWhatsAppQuote('${item.id}')` : `addToCart('${item.id}')`};" title="${waBtn ? 'Consultar / Cotizar por WhatsApp' : 'Agregar al carrito'}" class="w-8 h-8 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold flex items-center justify-center shadow shrink-0">
                <i data-lucide="${waBtn ? 'message-circle' : 'plus'}" class="w-4 h-4"></i>
              </button>
            </div>
          </article>
        `;
      }).join('');
    }
  }
}

function renderHomeModule() {
  const c = STORE_STATE.config;
  const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setTxt('dyn-hero-greeting', c.heroGreeting);
  setTxt('dyn-hero-highlight', c.heroHighlight);
  setTxt('dyn-hero-subtitle', c.heroSubtitle);
  renderMobileHomeStorefront();

  const activePlans = STORE_STATE.paymentPlans.filter(p => p.active !== false);
  const rates = STORE_STATE.bcvRates || loadCachedBcvRates();

  setTxt('public-stat-count', STORE_STATE.catalog.filter(i => !i.privateLinkOnly).length);
  setTxt('public-stat-plans', activePlans.length);
  setTxt('bento-bcv-usd', `Bs. ${Number(rates.usd).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
  setTxt('bento-bcv-eur', `Bs. ${Number(rates.eur).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);

  const updatedText = rates.updatedAt
    ? `Actualizado: ${new Date(rates.updatedAt).toLocaleDateString('es-VE', { day: '2-digit', month: 'short' })} · ${rates.source}`
    : rates.source;
  setTxt('bento-bcv-updated', updatedText);

  populateHomeSelectors();

  const portEl = document.getElementById('home-portfolio-grid');
  if (portEl) {
    portEl.innerHTML = STORE_STATE.projects.length
      ? STORE_STATE.projects.map(p => renderProjectCardHtml(p)).join('')
      : `<div class="col-span-full text-center text-slate-400 text-xs py-6">Aún no hay proyectos cargados en el portafolio.</div>`;
  }

  const spnSec = document.getElementById('home-sponsors-section');
  const spnGrid = document.getElementById('home-sponsors-grid');
  if (spnSec && spnGrid) {
    spnSec.classList.toggle('hidden', STORE_STATE.sponsors.length === 0);
    const sym = STORE_STATE.config.currencySymbol;
    const filteredSponsors = STORE_STATE.sponsors.filter(s => {
      if (!STORE_STATE.sponsorFilter || STORE_STATE.sponsorFilter === 'todos') return true;
      return (s.classification || 'socio') === STORE_STATE.sponsorFilter;
    });

    if (!filteredSponsors.length) {
      spnGrid.innerHTML = `<div class="col-span-full text-center text-slate-400 text-xs py-5">No hay registros en esta clasificación.</div>`;
    } else {
      spnGrid.innerHTML = filteredSponsors.map(s => {
        const imgSrc = s.imageUrl ? normalizeExternalImageUrl(s.imageUrl) : '';
        const clsMeta = getSponsorClassificationMeta(s.classification || 'socio');

        return `
          <div class="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-amber-500/35 transition flex flex-col justify-between gap-3">
            <div class="space-y-2">
              <div class="flex items-start gap-3">
                ${imgSrc ? `<img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(s.name)}" class="w-11 h-11 rounded-xl object-cover border border-slate-700 shrink-0" />` : `
                  <div class="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
                    <i data-lucide="${clsMeta.icon}" class="w-5 h-5"></i>
                  </div>
                `}
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span class="px-2 py-0.5 rounded-md text-[10px] font-bold border ${clsMeta.badgeCls}">${escapeHtml(clsMeta.label)}</span>
                    <span class="text-[10px] font-bold uppercase tracking-wider text-amber-300">${escapeHtml(s.role)}</span>
                  </div>
                  <div class="font-bold text-white text-sm truncate mt-1">${escapeHtml(s.name)}</div>
                </div>
              </div>

              <p class="text-xs text-slate-300 leading-snug">${escapeHtml(s.description)}</p>
            </div>

            ${s.url ? `
              <div class="flex items-center pt-2 border-t border-slate-800/80">
                <a href="${escapeHtml(s.url)}" target="_blank" rel="noopener" class="w-full px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs font-bold transition text-center">Visitar Sitio Web</a>
              </div>
            ` : ''}
          </div>
        `;
      }).join('');
    }
  }
}

function normalizeExternalImageUrl(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!url || url.startsWith('data:')) return url;
  // Convierte enlaces compartidos de Google Drive en enlace directo de imagen
  const m1 = url.match(/drive\.google\.com\/file\/d\/([^/?#]+)/i);
  if (m1) return `https://lh3.googleusercontent.com/d/${m1[1]}=w1000`;
  const m2 = url.match(/drive\.google\.com\/(?:open|uc)\?[^#]*id=([^&#]+)/i);
  if (m2) return `https://lh3.googleusercontent.com/d/${m2[1]}=w1000`;
  return url;
}

function renderProjectCardHtml(p) {
  const imgs = (Array.isArray(p.images) ? p.images : []).map(normalizeExternalImageUrl);
  const tagsHtml = (p.tags || []).map(tag => `<span class="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-800/90 text-indigo-300 border border-slate-700">${escapeHtml(tag)}</span>`).join('');

  const previewInner = imgs.length
    ? `<img src="${imgs[0]}" alt="" aria-hidden="true" class="chilly-card-img-bg" />
       <img src="${imgs[0]}" alt="${escapeHtml(p.title)}" class="chilly-card-img-fg" />`
    : `<div class="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-indigo-950/60 p-4 text-center">
         <i data-lucide="briefcase" class="w-8 h-8 text-indigo-400 mb-2"></i>
         <span class="text-xs font-bold text-slate-200 line-clamp-2">${escapeHtml(p.summary)}</span>
       </div>`;

  return `
    <article class="chilly-main">
      <div class="chilly-card-back"></div>

      <div onclick="openProjectDetailModal('${p.id}')" class="chilly-card group">
        <div class="chilly-fl">
          <div class="chilly-fullscreen" title="Ver detalle completo">
            <svg viewBox="0 0 100 100" class="chilly-fullscreen-svg"><path d="M3.563-.004a3.573 3.573 0 0 0-3.527 4.09l-.004-.02v28.141c0 1.973 1.602 3.57 3.57 3.57s3.57-1.598 3.57-3.57V12.218v.004l22.461 22.461a3.571 3.571 0 0 0 6.093-2.527c0-.988-.398-1.879-1.047-2.523L12.218 7.172h19.989c1.973 0 3.57-1.602 3.57-3.57s-1.598-3.57-3.57-3.57H4.035a3.008 3.008 0 0 0-.473-.035zM96.333 0l-.398.035.02-.004h-28.16a3.569 3.569 0 0 0-3.57 3.57 3.569 3.569 0 0 0 3.57 3.57h19.989L65.323 29.632a3.555 3.555 0 0 0-1.047 2.523 3.571 3.571 0 0 0 6.093 2.527L92.83 12.221v19.985a3.569 3.569 0 0 0 3.57 3.57 3.569 3.569 0 0 0 3.57-3.57V4.034v.004a3.569 3.569 0 0 0-3.539-4.043l-.105.004zM3.548 64.23A3.573 3.573 0 0 0 .029 67.8v28.626-.004l.016.305-.004-.016.004.059v-.012l.039.289-.004-.023.023.121-.004-.023c.074.348.191.656.34.938l-.008-.02.055.098-.008-.02.148.242-.008-.012.055.082-.008-.012c.199.285.43.531.688.742l.008.008.031.027.004.004c.582.461 1.32.742 2.121.762h.004l.078.004h28.61a3.569 3.569 0 0 0 3.57-3.57 3.569 3.569 0 0 0-3.57-3.57H12.224l22.461-22.461a3.569 3.569 0 0 0-2.492-6.125l-.105.004h.008a3.562 3.562 0 0 0-2.453 1.074L7.182 87.778V67.793a3.571 3.571 0 0 0-3.57-3.57h-.055.004zm92.805 0a3.573 3.573 0 0 0-3.519 3.57v19.993-.004L70.373 65.328a3.553 3.553 0 0 0-2.559-1.082h-.004a3.573 3.573 0 0 0-3.566 3.57c0 1.004.414 1.91 1.082 2.555l22.461 22.461H67.802a3.57 3.57 0 1 0 0 7.14h28.606c.375 0 .742-.059 1.082-.168l-.023.008.027-.012-.02.008.352-.129-.023.008.039-.02-.02.008.32-.156-.02.008.023-.016-.008.008c.184-.102.34-.207.488-.32l-.008.008.137-.113-.008.004.223-.211.008-.008c.156-.164.301-.34.422-.535l.008-.016-.008.016.008-.02.164-.285.008-.02-.008.016.008-.02c.098-.188.184-.406.246-.633l.008-.023-.004.008.008-.023a3.44 3.44 0 0 0 .121-.852v-.004l.004-.078V67.804a3.569 3.569 0 0 0-3.57-3.57h-.055.004z"></path></svg>
          </div>
        </div>
        ${previewInner}
        ${imgs.length > 1 ? `<span class="hidden lg:inline-block absolute top-2 left-2 z-10 px-2 py-0.5 rounded-md bg-slate-950/85 text-[10px] font-bold text-white border border-white/10">${imgs.length} fotos</span>` : ''}
      </div>

      <div class="chilly-data">
        <div class="chilly-img text-indigo-400">
          <i data-lucide="briefcase" class="w-5 h-5"></i>
        </div>
        <div class="chilly-text">
          <div class="flex flex-wrap gap-1 mb-1">
            <span class="px-2 py-0.5 rounded-md bg-slate-950/85 text-[10px] font-bold text-emerald-300 border border-white/10">${escapeHtml(p.status)} · ${escapeHtml(p.year)}</span>
            ${formatPurchaseModeLabel(p.purchaseMode, p.purchaseDetail) ? `<span class="px-2 py-0.5 rounded-md bg-indigo-500/20 text-[10px] font-bold text-indigo-300 border border-indigo-500/30">${escapeHtml(formatPurchaseModeLabel(p.purchaseMode, p.purchaseDetail))}</span>` : ''}
          </div>
          <div class="chilly-text-m truncate">${escapeHtml(p.title)}</div>
          <div class="chilly-text-s truncate">${escapeHtml(p.category)} · Cliente: ${escapeHtml(p.client)}</div>
          ${hasFixedPrice(p) ? `<div class="text-xs font-extrabold text-emerald-400 mt-0.5">Ref. ${escapeHtml(STORE_STATE.config.currencySymbol)}${Number(p.price).toFixed(2)}</div>` : ''}
          ${tagsHtml ? `<div class="flex flex-wrap gap-1 mt-1.5">${tagsHtml}</div>` : ''}
        </div>
      </div>

      <div class="chilly-btns">
        <button onclick="openProjectDetailModal('${p.id}')" class="chilly-pill-btn">
          <i data-lucide="eye" class="w-3.5 h-3.5 text-sky-400"></i>
          <span>Ver Detalle</span>
        </button>
        <button onclick="openQuoteModal('project', '${p.id}')" class="chilly-pill-btn !bg-[#25D366] hover:!bg-[#1ebe5d] !text-slate-950">
          <i data-lucide="message-circle" class="w-3.5 h-3.5"></i>
          <span>Cotizar</span>
        </button>
        ${p.url ? `<a href="${escapeHtml(p.url)}" target="_blank" rel="noopener" class="chilly-pill-btn !bg-indigo-600 hover:!bg-indigo-500">Demo</a>` : ''}
      </div>
    </article>
  `;
}

function renderProjectsModule() {
  const grid = document.getElementById('projects-grid');
  if (!grid) return;
  grid.innerHTML = STORE_STATE.projects.length
    ? STORE_STATE.projects.map(p => renderProjectCardHtml(p)).join('')
    : `<div class="col-span-full bento-card p-8 text-center text-slate-400 text-sm">No hay proyectos registrados todavía.</div>`;
  if (window.lucide) window.lucide.createIcons();
}

function populateHomeSelectors() {
  const catSel = document.getElementById('home-select-sales-catalog');
  const subSel = document.getElementById('home-select-category');
  if (catSel) {
    catSel.innerHTML = `<option value="todos">Todos los Catálogos</option>` +
      STORE_STATE.salesCatalogs.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
  }
  if (subSel) {
    subSel.innerHTML = `<option value="todas">Todas las Categorías</option>` +
      STORE_STATE.categories.map(cat => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`).join('');
  }
}

function jumpToCatalogFromHome() {
  const catSel = document.getElementById('home-select-sales-catalog');
  const subSel = document.getElementById('home-select-category');
  if (catSel) STORE_STATE.filterSalesCatalog = catSel.value;
  if (subSel) STORE_STATE.filterCategory = subSel.value;
  switchPublicTab('catalogo');
}

function populateCatalogSelectors() {
  const scLbl = document.getElementById('filter-sales-catalog-label');
  const catLbl = document.getElementById('filter-category-label');
  if (scLbl) {
    scLbl.textContent = STORE_STATE.filterSalesCatalog === 'todos'
      ? 'Todos los Catálogos'
      : getSalesCatalogName(STORE_STATE.filterSalesCatalog);
  }
  if (catLbl) {
    catLbl.textContent = STORE_STATE.filterCategory === 'todas'
      ? 'Todas las Categorías'
      : STORE_STATE.filterCategory;
  }

  const catSel = document.getElementById('filter-sales-catalog');
  const subSel = document.getElementById('filter-category-select');
  if (catSel) {
    catSel.innerHTML = `<option value="todos">Todos los Catálogos</option>` +
      STORE_STATE.salesCatalogs.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
    catSel.value = STORE_STATE.filterSalesCatalog;
  }
  if (subSel) {
    subSel.innerHTML = `<option value="todas">Todas las Categorías</option>` +
      STORE_STATE.categories.map(cat => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`).join('');
    subSel.value = STORE_STATE.filterCategory;
  }
}

function closePublicFilterPicker() {
  document.getElementById('pub-filter-picker-modal')?.classList.add('hidden');
}

function selectPublicFilterOption(kind, value) {
  if (kind === 'salesCatalog') {
    STORE_STATE.filterSalesCatalog = value;
  } else {
    STORE_STATE.filterCategory = value;
  }
  populateCatalogSelectors();
  closePublicFilterPicker();
  renderCatalog();
}

function openPublicFilterPicker(kind) {
  const modal = document.getElementById('pub-filter-picker-modal');
  const kicker = document.getElementById('pub-picker-kicker');
  const title = document.getElementById('pub-picker-title');
  const box = document.getElementById('pub-picker-options');
  if (!modal || !box) return;

  const publicItems = (STORE_STATE.catalog || []).filter(i => !i.privateLinkOnly);
  const isSc = kind === 'salesCatalog';

  if (kicker) kicker.textContent = isSc ? 'Catálogos de Ventas' : 'Categorías de Tienda';
  if (title) title.textContent = isSc ? 'Selecciona un Catálogo' : 'Selecciona una Categoría';

  const options = isSc
    ? [{ value: 'todos', label: 'Todos los Catálogos', count: publicItems.length }]
        .concat((STORE_STATE.salesCatalogs || []).map(sc => ({
          value: sc.id,
          label: sc.name,
          count: publicItems.filter(i => i.salesCatalogId === sc.id).length
        })))
    : [{ value: 'todas', label: 'Todas las Categorías', count: publicItems.length }]
        .concat((STORE_STATE.categories || []).map(cat => ({
          value: cat,
          label: cat,
          count: publicItems.filter(i => i.category === cat).length
        })));

  const currentVal = isSc ? STORE_STATE.filterSalesCatalog : STORE_STATE.filterCategory;
  box.innerHTML = options.map(opt => {
    const active = opt.value === currentVal;
    const idx = options.indexOf(opt);
    return `
      <button type="button" data-picker-val="${escapeHtml(opt.value)}" onclick="selectPublicFilterOption('${kind}', this.dataset.pickerVal)" class="w-full px-4 py-3 rounded-2xl border flex items-center justify-between gap-3 text-left transition ${active ? 'bg-emerald-500/15 border-emerald-400 text-white shadow-md shadow-emerald-500/10' : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'}">
        <div class="min-w-0 flex items-center gap-2.5">
          <span class="w-2.5 h-2.5 rounded-full shrink-0 ${active ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-slate-700'}"></span>
          <span class="text-sm font-bold truncate">${escapeHtml(opt.label)}</span>
        </div>
        <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${active ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400'}">${opt.count}</span>
      </button>
    `;
  }).join('');

  modal.classList.remove('hidden');
}

function setSalesCatalogFilter(val) {
  STORE_STATE.filterSalesCatalog = val;
  populateCatalogSelectors();
  renderCatalog();
}

function setCategoryFilter(val) {
  STORE_STATE.filterCategory = val;
  populateCatalogSelectors();
  renderCatalog();
}

function getSalesCatalogName(catalogId) {
  return STORE_STATE.salesCatalogs.find(c => c.id === catalogId)?.name || 'Catálogo General';
}

// --- MÓDULO 2: CATÁLOGO ---
function setCatalogFilter(type) {
  STORE_STATE.filterType = type;
  updateFilterButtonsUI();
  renderCatalog();
}

function updateFilterButtonsUI() {
  ['todos', 'producto', 'servicio', 'cotizar_precio'].forEach(t => {
    const btn = document.getElementById(`filter-btn-${t}`);
    if (!btn) return;
    const activeClass = t === 'cotizar_precio'
      ? 'flex-1 sm:flex-none px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-500 text-slate-950 transition whitespace-nowrap'
      : 'flex-1 sm:flex-none px-3.5 py-1.5 rounded-full text-xs font-bold bg-sky-600 text-white transition whitespace-nowrap';
    const inactiveClass = t === 'cotizar_precio'
      ? 'flex-1 sm:flex-none px-3.5 py-1.5 rounded-full text-xs font-medium text-emerald-300 hover:text-white transition whitespace-nowrap'
      : 'flex-1 sm:flex-none px-3.5 py-1.5 rounded-full text-xs font-medium text-slate-300 hover:text-white transition whitespace-nowrap';
    btn.className = t === STORE_STATE.filterType ? activeClass : inactiveClass;
  });
}

function openDirectWhatsAppQuote(itemId) {
  const item = STORE_STATE.catalog.find(i => i.id === itemId);
  if (!item) return;
  const cfg = STORE_STATE.config;
  const priced = hasFixedPrice(item);
  const modeLabel = formatPurchaseModeLabel(item.purchaseMode, item.purchaseDetail);
  const msg =
    `¡Hola! Quisiera solicitar más información y cotizar *${item.name}* (${item.type === 'servicio' ? 'Servicio' : 'Producto'} · ${item.category}).` +
    (modeLabel ? `\n*Modalidad:* ${modeLabel}` : '') +
    (priced
      ? `\n*Precio referencial:* ${cfg.currencySymbol}${Number(item.price).toFixed(2)} (Bs. ${Number(Number(item.price) * Number(STORE_STATE.bcvRates?.usd || 0)).toFixed(2)})`
      : `\n*Precio:* A consultar`);
  const waUrl = buildWhatsAppUrl(msg, cfg);
  window.open(waUrl, '_blank', 'noopener');
}

function handleCatalogSearch(value) {
  STORE_STATE.searchQuery = value.trim().toLowerCase();
  if (STORE_STATE.currentView === 'public' && STORE_STATE.publicTab !== 'catalogo' && STORE_STATE.searchQuery) {
    switchPublicTab('catalogo');
    return;
  }
  renderCatalog();
}

function getAllowedPlansForItem(item) {
  const activePlans = STORE_STATE.paymentPlans.filter(p => p.active !== false);
  const ids = Array.isArray(item.allowedPlanIds) ? item.allowedPlanIds : [];
  return activePlans.filter(p => ids.includes(p.id));
}

function renderCatalogCardHtml(item) {
  const cfg = STORE_STATE.config;
  const isSrv = item.type === 'servicio';
  const typeColor = isSrv ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30' : 'bg-sky-500/20 text-sky-300 border-sky-500/30';
  const itemPlans = getAllowedPlansForItem(item);
  const imgs = (Array.isArray(item.images) ? item.images : []).map(normalizeExternalImageUrl);
  const priced = hasFixedPrice(item);
  const isQuoteWithPrice = Boolean(priced && item.quoteWithPrice);
  const modeLabel = formatPurchaseModeLabel(item.purchaseMode, item.purchaseDetail);

  const previewInner = imgs.length
    ? `<img src="${imgs[0]}" alt="" aria-hidden="true" class="chilly-card-img-bg" />
       <img src="${imgs[0]}" alt="${escapeHtml(item.name)}" class="chilly-card-img-fg" />`
    : `<div class="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-sky-950/60 p-4 text-center">
         <i data-lucide="${escapeHtml(item.icon || 'shopping-bag')}" class="w-9 h-9 text-sky-400 mb-2"></i>
         <span class="text-xs text-slate-300 line-clamp-2">${escapeHtml(item.description)}</span>
       </div>`;

  const plansPills = isQuoteWithPrice
    ? `<span class="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">Precio ref. · Consultar por WhatsApp</span>`
    : (priced
      ? (itemPlans.length
          ? itemPlans.map(p => `<span class="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-800/90 text-sky-300 border border-slate-700">${escapeHtml(p.name)}</span>`).join('')
          : `<span class="text-[10px] text-amber-300">Consultar modalidad</span>`)
      : `<span class="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">Cotización / Info por WhatsApp</span>`);

  const priceBlock = priced
    ? `<div class="flex flex-wrap items-center gap-2 mt-0.5">
         <span class="text-sm font-extrabold text-emerald-400">${escapeHtml(cfg.currencySymbol)}${Number(item.price).toFixed(2)}</span>
         <span class="text-[11px] font-semibold text-sky-300">&approx; ${formatBs(item.price, STORE_STATE.bcvRates?.usd)}</span>
       </div>`
    : `<div class="flex flex-wrap items-center gap-1.5 mt-1">
         <span class="px-2 py-0.5 rounded-md text-[11px] font-extrabold bg-amber-500/15 text-amber-300 border border-amber-500/30">Precio a consultar</span>
       </div>`;

  const actionBtns = isQuoteWithPrice
    ? `<button onclick="openItemDetailModal('${item.id}')" class="chilly-pill-btn">
         <i data-lucide="eye" class="w-3.5 h-3.5 text-sky-400"></i>
         <span>Detalle</span>
       </button>
       <button onclick="openDirectWhatsAppQuote('${item.id}')" class="chilly-pill-btn !bg-[#25D366] hover:!bg-[#1ebe5d] !text-slate-950 flex-1">
         <i data-lucide="message-circle" class="w-3.5 h-3.5"></i>
         <span>Cotizar · ${escapeHtml(cfg.currencySymbol)}${Number(item.price).toFixed(2)}</span>
       </button>`
    : (priced
      ? `<button onclick="openItemDetailModal('${item.id}')" class="chilly-pill-btn">
           <i data-lucide="eye" class="w-3.5 h-3.5 text-sky-400"></i>
           <span>Detalle</span>
         </button>
         <button onclick="addToCart('${item.id}', this)" title="Agregar al carrito" class="uiverse-add-btn" aria-label="Agregar al carrito">
           <svg class="uiverse-add-icon" viewBox="0 0 576 512">
             <path d="M0 24C0 10.7 10.7 0 24 0H69.5c22 0 41.5 12.8 50.6 32h411c26.3 0 45.5 25 38.6 50.4l-41 152.3c-8.5 31.4-37 53.3-69.5 53.3H170.7l5.4 28.5c2.2 11.3 12.1 19.5 23.6 19.5H488c13.3 0 24 10.7 24 24s-10.7 24-24 24H199.7c-34.6 0-64.3-24.6-70.7-58.5L77.4 54.5c-.7-3.8-4-6.5-7.9-6.5H24C10.7 48 0 37.3 0 24zM128 464a48 48 0 1 1 96 0 48 48 0 1 1 -96 0zm336-48a48 48 0 1 1 0 96 48 48 0 1 1 0-96zM252 160c0 11 9 20 20 20h44v44c0 11 9 20 20 20s20-9 20-20V180h44c11 0 20-9 20-20s-9-20-20-20H356V96c0-11-9-20-20-20s-20 9-20 20v44H272c-11 0-20 9-20 20z"></path>
           </svg>
         </button>
         <button onclick="openPasarelaForItem('${item.id}')" class="chilly-pill-btn !bg-sky-600 hover:!bg-sky-500 flex-1">
           <i data-lucide="wallet" class="w-3.5 h-3.5"></i>
           <span>Adquirir</span>
         </button>`
      : `<button onclick="openItemDetailModal('${item.id}')" class="chilly-pill-btn">
           <i data-lucide="eye" class="w-3.5 h-3.5 text-sky-400"></i>
           <span>Detalle</span>
         </button>
         <button onclick="openDirectWhatsAppQuote('${item.id}')" class="chilly-pill-btn !bg-[#25D366] hover:!bg-[#1ebe5d] !text-slate-950 flex-1">
           <i data-lucide="message-circle" class="w-3.5 h-3.5"></i>
           <span>Pedir Info / Cotizar</span>
         </button>`);

  return `
    <article class="chilly-main">
      <div class="chilly-card-back"></div>

      <div onclick="openItemDetailModal('${item.id}')" class="chilly-card group">
        <div class="chilly-fl">
          <div class="chilly-fullscreen" title="Ver detalle completo">
            <svg viewBox="0 0 100 100" class="chilly-fullscreen-svg"><path d="M3.563-.004a3.573 3.573 0 0 0-3.527 4.09l-.004-.02v28.141c0 1.973 1.602 3.57 3.57 3.57s3.57-1.598 3.57-3.57V12.218v.004l22.461 22.461a3.571 3.571 0 0 0 6.093-2.527c0-.988-.398-1.879-1.047-2.523L12.218 7.172h19.989c1.973 0 3.57-1.602 3.57-3.57s-1.598-3.57-3.57-3.57H4.035a3.008 3.008 0 0 0-.473-.035zM96.333 0l-.398.035.02-.004h-28.16a3.569 3.569 0 0 0-3.57 3.57 3.569 3.569 0 0 0 3.57 3.57h19.989L65.323 29.632a3.555 3.555 0 0 0-1.047 2.523 3.571 3.571 0 0 0 6.093 2.527L92.83 12.221v19.985a3.569 3.569 0 0 0 3.57 3.57 3.569 3.569 0 0 0 3.57-3.57V4.034v.004a3.569 3.569 0 0 0-3.539-4.043l-.105.004zM3.548 64.23A3.573 3.573 0 0 0 .029 67.8v28.626-.004l.016.305-.004-.016.004.059v-.012l.039.289-.004-.023.023.121-.004-.023c.074.348.191.656.34.938l-.008-.02.055.098-.008-.02.148.242-.008-.012.055.082-.008-.012c.199.285.43.531.688.742l.008.008.031.027.004.004c.582.461 1.32.742 2.121.762h.004l.078.004h28.61a3.569 3.569 0 0 0 3.57-3.57 3.569 3.569 0 0 0-3.57-3.57H12.224l22.461-22.461a3.569 3.569 0 0 0-2.492-6.125l-.105.004h.008a3.562 3.562 0 0 0-2.453 1.074L7.182 87.778V67.793a3.571 3.571 0 0 0-3.57-3.57h-.055.004zm92.805 0a3.573 3.573 0 0 0-3.519 3.57v19.993-.004L70.373 65.328a3.553 3.553 0 0 0-2.559-1.082h-.004a3.573 3.573 0 0 0-3.566 3.57c0 1.004.414 1.91 1.082 2.555l22.461 22.461H67.802a3.57 3.57 0 1 0 0 7.14h28.606c.375 0 .742-.059 1.082-.168l-.023.008.027-.012-.02.008.352-.129-.023.008.039-.02-.02.008.32-.156-.02.008.023-.016-.008.008c.184-.102.34-.207.488-.32l-.008.008.137-.113-.008.004.223-.211.008-.008c.156-.164.301-.34.422-.535l.008-.016-.008.016.008-.02.164-.285.008-.02-.008.016.008-.02c.098-.188.184-.406.246-.633l.008-.023-.004.008.008-.023a3.44 3.44 0 0 0 .121-.852v-.004l.004-.078V67.804a3.569 3.569 0 0 0-3.57-3.57h-.055.004z"></path></svg>
          </div>
        </div>
        ${previewInner}
        ${imgs.length > 1 ? `<span class="hidden lg:inline-block absolute top-2 left-2 z-10 px-2 py-0.5 rounded-md bg-slate-950/85 text-[10px] font-bold text-white border border-white/10">${imgs.length} fotos</span>` : ''}
      </div>

      <div class="chilly-data">
        <div class="chilly-img text-sky-400">
          <i data-lucide="${escapeHtml(item.icon || 'shopping-bag')}" class="w-5 h-5"></i>
        </div>
        <div class="chilly-text">
          <div class="flex flex-wrap gap-1 mb-1">
            <span class="px-2 py-0.5 rounded-md bg-slate-950/85 text-[10px] font-bold border ${typeColor}">${isSrv ? 'Servicio' : 'Producto'} · ${escapeHtml(item.category)}</span>
            ${modeLabel ? `<span class="px-2 py-0.5 rounded-md bg-purple-500/20 text-[10px] font-bold text-purple-200 border border-purple-500/30">${escapeHtml(modeLabel)}</span>` : ''}
            ${item.badge ? `<span class="px-2 py-0.5 rounded-md bg-slate-950/85 text-[10px] font-bold text-emerald-300 border border-emerald-500/30">${escapeHtml(item.badge)}</span>` : ''}
          </div>
          <div class="chilly-text-m truncate">${escapeHtml(item.name)}</div>
          ${priceBlock}
          <div class="chilly-text-s truncate mt-0.5">${escapeHtml(getSalesCatalogName(item.salesCatalogId))}</div>
          <div class="flex flex-wrap gap-1 mt-1.5">${plansPills}</div>
        </div>
      </div>

      <div class="chilly-btns">
        ${actionBtns}
      </div>
    </article>
  `;
}

function renderCatalog() {
  const grid = document.getElementById('catalog-grid');
  if (!grid) return;

  const filtered = STORE_STATE.catalog.filter(item => {
    if (item.privateLinkOnly) return false;
    const matchesCatalog = STORE_STATE.filterSalesCatalog === 'todos' || item.salesCatalogId === STORE_STATE.filterSalesCatalog;
    const matchesCategory = STORE_STATE.filterCategory === 'todas' || item.category === STORE_STATE.filterCategory;
    const matchesType = STORE_STATE.filterType === 'todos'
      || (STORE_STATE.filterType === 'cotizar_precio'
        ? Boolean(item.quoteWithPrice && hasFixedPrice(item))
        : item.type === STORE_STATE.filterType);
    const matchesSearch = !STORE_STATE.searchQuery ||
      item.name.toLowerCase().includes(STORE_STATE.searchQuery) ||
      item.category.toLowerCase().includes(STORE_STATE.searchQuery) ||
      getSalesCatalogName(item.salesCatalogId).toLowerCase().includes(STORE_STATE.searchQuery) ||
      item.description.toLowerCase().includes(STORE_STATE.searchQuery);
    return matchesCatalog && matchesCategory && matchesType && matchesSearch;
  });

  grid.innerHTML = filtered.length
    ? filtered.map(item => renderCatalogCardHtml(item)).join('')
    : `<div class="col-span-full bento-card p-8 text-center text-slate-400 text-sm">No se encontraron productos o servicios.</div>`;

  if (window.lucide) window.lucide.createIcons();
}

// --- CARRITO ---
function loadCartFromStorage() {
  try {
    const saved = localStorage.getItem(STORE_STORAGE_KEYS.CART);
    if (saved) STORE_STATE.cart = JSON.parse(saved);
  } catch (e) { STORE_STATE.cart = []; }
}

function saveCartToStorage() {
  try { localStorage.setItem(STORE_STORAGE_KEYS.CART, JSON.stringify(STORE_STATE.cart)); } catch (e) {}
}

function toggleCartDrawer() {
  const drawer = document.getElementById('cart-drawer');
  STORE_STATE.isCartOpen = !STORE_STATE.isCartOpen;
  if (drawer) drawer.classList.toggle('hidden', !STORE_STATE.isCartOpen);
}

function addToCart(itemId, btnEl = null) {
  const item = STORE_STATE.catalog.find(i => i.id === itemId);
  if (!item) return;
  if (!hasFixedPrice(item)) {
    openQuoteModal('catalog', item.id);
    return;
  }

  if (btnEl) {
    btnEl.classList.add('is-animating');
    setTimeout(() => btnEl.classList.remove('is-animating'), 650);
  }

  const existing = STORE_STATE.cart.find(c => c.id === itemId);
  if (existing) existing.qty += 1;
  else STORE_STATE.cart.push({
    id: item.id,
    name: item.name,
    price: Number(item.price),
    type: item.type,
    purchaseMode: item.purchaseMode || 'unidad',
    purchaseDetail: item.purchaseDetail || '',
    qty: 1
  });
  saveCartToStorage();
  renderCart();
  showToast(`"${item.name}" agregado al carrito`);
}

function updateCartQty(itemId, delta) {
  const idx = STORE_STATE.cart.findIndex(c => c.id === itemId);
  if (idx === -1) return;
  STORE_STATE.cart[idx].qty += delta;
  if (STORE_STATE.cart[idx].qty <= 0) STORE_STATE.cart.splice(idx, 1);
  saveCartToStorage();
  renderCart();
  if (STORE_STATE.publicTab === 'pasarela') renderPasarelaModule();
}

function clearCart() {
  STORE_STATE.cart = [];
  saveCartToStorage();
  renderCart();
  if (STORE_STATE.publicTab === 'pasarela') renderPasarelaModule();
}

function getAllPrivateTagsInCatalog() {
  const set = new Set(['Propio', 'Externo']);
  const savedPresets = Array.isArray(STORE_STATE.config?.privateTagPresets) ? STORE_STATE.config.privateTagPresets : [];
  savedPresets.forEach(t => {
    const clean = String(t || '').trim();
    if (clean) set.add(clean);
  });
  (STORE_STATE.catalog || []).forEach(item => {
    if (Array.isArray(item.privateTags)) {
      item.privateTags.forEach(t => {
        const clean = String(t || '').trim();
        if (clean) set.add(clean);
      });
    }
  });
  return Array.from(set);
}

function savePrivateTagPresets(tags) {
  const cleanTags = Array.from(new Set(
    (tags || [])
      .map(t => String(t || '').trim())
      .filter(t => t && !['propio', 'externo'].includes(t.toLowerCase()))
  ));
  STORE_STATE.config = { ...STORE_STATE.config, privateTagPresets: cleanTags };
  saveToStorage(STORE_STORAGE_KEYS.CONFIG, STORE_STATE.config);
}

function renderAdminPrivateTagsChecklist(selectedTags = null) {
  const box = document.getElementById('item-private-tags-checklist');
  if (!box) return;

  const activeSet = new Set(
    (selectedTags !== null
      ? selectedTags
      : Array.from(document.querySelectorAll('input[name="item-private-tag"]:checked')).map(cb => cb.value)
    ).map(t => String(t).trim().toLowerCase())
  );

  const allTags = getAllPrivateTagsInCatalog();
  box.innerHTML = allTags.map((tag, idx) => {
    const isChecked = activeSet.has(tag.toLowerCase());
    const isBuiltIn = ['propio', 'externo'].includes(tag.toLowerCase());
    const accentClass = tag.toLowerCase() === 'externo' ? 'accent-amber-500' : 'accent-purple-500';
    return `
      <label class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border ${isChecked ? 'border-purple-400/70 bg-purple-500/10' : 'border-slate-700'} text-xs text-slate-200 cursor-pointer select-none">
        <input type="checkbox" name="item-private-tag" value="${escapeHtml(tag)}" ${isChecked ? 'checked' : ''} class="${accentClass} w-3.5 h-3.5 rounded" />
        <span>${escapeHtml(tag)}</span>
        ${!isBuiltIn ? `<button type="button" onclick="event.preventDefault(); removePrivateTagPreset(${idx})" title="Quitar de sugerencias" class="text-rose-400 hover:text-rose-300 font-bold ml-1">&times;</button>` : ''}
      </label>
    `;
  }).join('');
}

function addCustomPrivateTagPreset() {
  const input = document.getElementById('item-private-tags-custom');
  if (!input) return;
  const entered = input.value.split(',').map(t => t.trim()).filter(Boolean);
  if (!entered.length) return;

  const currentChecked = Array.from(document.querySelectorAll('input[name="item-private-tag"]:checked')).map(cb => cb.value.trim());
  const existingPresets = Array.isArray(STORE_STATE.config?.privateTagPresets) ? STORE_STATE.config.privateTagPresets : [];
  savePrivateTagPresets([...existingPresets, ...entered]);
  input.value = '';
  renderAdminPrivateTagsChecklist([...currentChecked, ...entered]);
  showToast(`Etiqueta(s) agregada(s) al checklist: ${entered.join(', ')}`);
}

function removePrivateTagPreset(index) {
  const all = getAllPrivateTagsInCatalog();
  const target = all[index];
  if (!target || ['propio', 'externo'].includes(target.toLowerCase())) return;
  const presets = (Array.isArray(STORE_STATE.config?.privateTagPresets) ? STORE_STATE.config.privateTagPresets : [])
    .filter(t => t.toLowerCase() !== target.toLowerCase());
  savePrivateTagPresets(presets);
  const currentChecked = Array.from(document.querySelectorAll('input[name="item-private-tag"]:checked'))
    .map(cb => cb.value.trim())
    .filter(t => t.toLowerCase() !== target.toLowerCase());
  renderAdminPrivateTagsChecklist(currentChecked);
}

function updateItemProfitPreview() {
  const preview = document.getElementById('item-profit-preview');
  const priceEl = document.getElementById('item-price');
  const noPriceCb = document.getElementById('item-price-on-request');
  const costEl = document.getElementById('item-cost-price');
  if (!preview || !priceEl || !costEl) return;

  const sym = STORE_STATE.config?.currencySymbol || '$';
  const usdRate = STORE_STATE.bcvRates?.usd || 0;
  const sellVal = parseFloat(priceEl.value);
  const costVal = parseFloat(costEl.value);
  const hasSell = !(noPriceCb && noPriceCb.checked) && Number.isFinite(sellVal);
  const hasCost = Number.isFinite(costVal) && costVal >= 0;

  if (!hasCost) {
    preview.className = 'px-3.5 py-2 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-slate-400';
    preview.textContent = 'Sin costo registrado (venta directa)';
    return;
  }

  if (!hasSell) {
    preview.className = 'px-3.5 py-2 rounded-xl bg-slate-900/90 border border-amber-500/30 text-xs text-amber-300';
    preview.textContent = `Costo registrado: ${sym}${costVal.toFixed(2)} — ingresa precio de venta para ver ganancia`;
    return;
  }

  const profit = sellVal - costVal;
  const markup = costVal > 0 ? ((profit / costVal) * 100) : 100;
  const sign = profit >= 0 ? '+' : '-';
  preview.className = profit >= 0
    ? 'px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-xs text-emerald-300 font-bold'
    : 'px-3.5 py-2 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs text-rose-300 font-bold';
  preview.innerHTML = `Tu ganancia: <strong>${sign}${escapeHtml(sym)}${Math.abs(profit).toFixed(2)}</strong> (${profit >= 0 ? '+' : ''}${markup.toFixed(0)}%)${usdRate > 0 ? ` · ${formatBs(Math.abs(profit), usdRate)}` : ''}`;
}

function doesCatalogItemMatchCoupon(catItem, coupon) {
  if (!coupon || !coupon.scopeType || coupon.scopeType === 'all') return true;
  if (!catItem) return false;
  const values = Array.isArray(coupon.scopeValues) ? coupon.scopeValues : [];
  if (!values.length) return true;

  if (coupon.scopeType === 'items') {
    return values.includes(catItem.id);
  }
  if (coupon.scopeType === 'categories') {
    return values.includes(catItem.category);
  }
  if (coupon.scopeType === 'tags') {
    const itemTags = Array.isArray(catItem.privateTags) ? catItem.privateTags.map(t => t.toLowerCase()) : [];
    return values.some(v => itemTags.includes(String(v).toLowerCase()));
  }
  return true;
}

function getCouponAffectedCatalogItems(coupon) {
  if (!coupon || !coupon.scopeType || coupon.scopeType === 'all') return [];
  return (STORE_STATE.catalog || []).filter(item => doesCatalogItemMatchCoupon(item, coupon));
}

// Resumen 100% seguro para el cliente: NUNCA expone etiquetas privadas (Propio/Externo), solo los productos/servicios o áreas afectadas
function formatCouponPublicScopeSummary(coupon) {
  if (!coupon || !coupon.scopeType || coupon.scopeType === 'all') {
    return 'Aplica a toda la tienda';
  }
  if (coupon.scopeType === 'categories') {
    const cats = Array.isArray(coupon.scopeValues) ? coupon.scopeValues : [];
    return cats.length ? `Aplica a áreas: ${cats.join(', ')}` : 'Aplica a toda la tienda';
  }
  const affected = getCouponAffectedCatalogItems(coupon);
  if (!affected.length) return 'Aplica a productos seleccionados';
  const names = affected.map(i => i.name);
  if (names.length <= 4) return `Aplica a: ${names.join(', ')}`;
  return `Aplica a: ${names.slice(0, 4).join(', ')} (+${names.length - 4} más)`;
}

function calculateCouponDiscount(itemsOrSubtotal, coupon) {
  if (!coupon) return 0;
  const val = Number(coupon.discountValue || 0);
  if (val <= 0) return 0;

  let eligibleSubtotal = 0;
  if (Array.isArray(itemsOrSubtotal)) {
    eligibleSubtotal = itemsOrSubtotal.reduce((sum, cartItem) => {
      const catItem = (STORE_STATE.catalog || []).find(c => c.id === cartItem.id) || cartItem;
      if (doesCatalogItemMatchCoupon(catItem, coupon)) {
        return sum + (Number(cartItem.price || 0) * Number(cartItem.qty || 1));
      }
      return sum;
    }, 0);
  } else {
    eligibleSubtotal = Number(itemsOrSubtotal || 0);
  }

  if (eligibleSubtotal <= 0) return 0;
  if (coupon.discountType === 'fixed') return Math.min(eligibleSubtotal, val);
  return Math.min(eligibleSubtotal, (eligibleSubtotal * val) / 100);
}

function showCouponNoticeModal({ title, subtitle = 'Detalle de validación y alcance', tone = 'info', bodyHtml = '', replaceCode = null }) {
  const modal = document.getElementById('coupon-notice-modal');
  if (!modal) {
    showToast(title, tone === 'error' ? 'error' : 'success');
    return;
  }
  const titleEl = document.getElementById('coupon-notice-title');
  const subEl = document.getElementById('coupon-notice-subtitle');
  const bodyEl = document.getElementById('coupon-notice-body');
  const iconWrap = document.getElementById('coupon-notice-icon-wrap');
  const actionsEl = document.getElementById('coupon-notice-actions');

  if (titleEl) titleEl.textContent = title || 'Información del Cupón';
  if (subEl) subEl.textContent = subtitle;
  if (bodyEl) bodyEl.innerHTML = bodyHtml;

  if (iconWrap) {
    iconWrap.className = tone === 'error'
      ? 'w-10 h-10 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-300 shrink-0'
      : tone === 'warning'
      ? 'w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300 shrink-0'
      : 'w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-300 shrink-0';
  }

  if (actionsEl) {
    const replaceBtn = replaceCode
      ? `<button type="button" onclick="closeCouponNoticeModal(); validateAndApplyCouponCode('${escapeHtml(replaceCode)}', { allowReplace: true }); renderCart(); if (STORE_STATE.publicTab === 'pasarela') renderPasarelaModule();" class="px-4 py-2 rounded-xl text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 transition">Cambiar por ${escapeHtml(replaceCode)}</button>`
      : '';
    actionsEl.innerHTML = `${replaceBtn}<button type="button" onclick="closeCouponNoticeModal()" class="px-4 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white transition">Cerrar / Entendido</button>`;
  }

  modal.classList.remove('hidden');
  if (window.lucide) window.lucide.createIcons();
}

function closeCouponNoticeModal() {
  const modal = document.getElementById('coupon-notice-modal');
  if (modal) modal.classList.add('hidden');
}

function validateAndApplyCouponCode(rawCode, options = {}) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) return null;

  const allowReplace = Boolean(options.allowReplace);
  if (STORE_STATE.appliedCoupon && STORE_STATE.appliedCoupon.code.toUpperCase() !== code && !allowReplace) {
    showCouponNoticeModal({
      title: 'Solo puedes usar 1 código a la vez',
      subtitle: 'Límite de cupón por operación',
      tone: 'warning',
      replaceCode: code,
      bodyHtml: `
        <p>Ya tienes activo el código <strong class="text-white font-mono">${escapeHtml(STORE_STATE.appliedCoupon.code)}</strong>. Solo se permite canjear o aplicar <strong>1 cupón/código</strong> por pedido.</p>
        <div class="p-3 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-slate-300">
          ¿Deseas reemplazarlo por <strong class="text-amber-300 font-mono">${escapeHtml(code)}</strong> o mantener el actual?
        </div>
      `
    });
    return null;
  }

  const found = STORE_STATE.coupons.find(c => c.code.toUpperCase() === code && c.active !== false);
  if (!found) {
    showCouponNoticeModal({
      title: 'Código no válido o inactivo',
      subtitle: `Código consultado: ${code}`,
      tone: 'error',
      bodyHtml: `<p>El código <strong class="text-white font-mono">${escapeHtml(code)}</strong> no existe, fue desactivado o ya agotó sus usos.</p>`
    });
    return null;
  }

  const expDate = found.expires || found.expiresAt;
  if (expDate) {
    const today = new Date().toISOString().slice(0, 10);
    if (today > expDate) {
      showCouponNoticeModal({
        title: 'Código vencido',
        subtitle: `Expiró el ${expDate}`,
        tone: 'error',
        bodyHtml: `<p>El código <strong class="text-white font-mono">${escapeHtml(code)}</strong> venció el <strong>${escapeHtml(expDate)}</strong> y ya no puede aplicarse.</p>`
      });
      return null;
    }
  }

  const scopeSummary = formatCouponPublicScopeSummary(found);
  const activeItems = STORE_STATE.checkoutDirectItem ? [STORE_STATE.checkoutDirectItem] : STORE_STATE.cart;
  if (activeItems.length && found.scopeType && found.scopeType !== 'all') {
    const hasMatch = activeItems.some(ci => {
      const catItem = (STORE_STATE.catalog || []).find(c => c.id === ci.id) || ci;
      return doesCatalogItemMatchCoupon(catItem, found);
    });
    if (!hasMatch) {
      showCouponNoticeModal({
        title: 'Cupón no compatible con tu carrito',
        subtitle: `Código: ${found.code}`,
        tone: 'warning',
        bodyHtml: `
          <p>Este código <strong>no aplica</strong> a los productos o servicios que tienes seleccionados actualmente.</p>
          <div class="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 font-semibold">${escapeHtml(scopeSummary)}</div>
        `
      });
      return null;
    }
  }

  STORE_STATE.appliedCoupon = found;
  const benefitText = found.kind === 'descuento'
    ? (found.discountType === 'fixed' ? `Descuento de $${found.discountValue}` : `Descuento del ${found.discountValue}%`)
    : (found.specifications || 'Beneficio especial');

  showCouponNoticeModal({
    title: `¡Código ${found.code} aplicado!`,
    subtitle: found.kind === 'especial' ? 'Código Especial' : 'Cupón Promocional',
    tone: 'success',
    bodyHtml: `
      <p><strong class="text-white">Beneficio:</strong> <span class="text-emerald-300 font-bold">${escapeHtml(benefitText)}</span></p>
      ${found.specifications ? `<p class="text-slate-300">${escapeHtml(found.specifications)}</p>` : ''}
      <div class="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 font-semibold">${escapeHtml(scopeSummary)}</div>
    `
  });
  return found;
}

function clearAppliedCoupon() {
  STORE_STATE.appliedCoupon = null;
  renderCart();
  if (STORE_STATE.publicTab === 'pasarela') renderPasarelaModule();
}

function handleApplyCartCoupon(e) {
  e.preventDefault();
  const input = document.getElementById('cart-coupon-input');
  const val = input ? input.value.trim() : '';
  if (!val) return;
  validateAndApplyCouponCode(val);
  renderCart();
  if (STORE_STATE.publicTab === 'pasarela') renderPasarelaModule();
}

function renderCart() {
  const listEl = document.getElementById('cart-items-list');
  const badgeEl = document.getElementById('cart-count-badge');
  const countLabelEl = document.getElementById('cart-items-count-label');
  const subtotalUsdEl = document.getElementById('cart-subtotal-usd');
  const discLabelEl = document.getElementById('cart-discount-label');
  const discAmtEl = document.getElementById('cart-discount-amount');
  const feedbackEl = document.getElementById('cart-coupon-feedback');
  const totalEl = document.getElementById('cart-total-amount');
  const totalBsEl = document.getElementById('cart-total-bs');
  const btn = document.getElementById('cart-checkout-btn');
  const sym = STORE_STATE.config.currencySymbol;
  const usdRate = STORE_STATE.bcvRates?.usd || 0;

  const totalItems = STORE_STATE.cart.reduce((s, i) => s + i.qty, 0);
  const subtotalPrice = STORE_STATE.cart.reduce((s, i) => s + (i.price * i.qty), 0);
  const coupon = STORE_STATE.appliedCoupon;
  const discount = calculateCouponDiscount(STORE_STATE.cart, coupon);
  const finalPrice = Math.max(0, subtotalPrice - discount);

  if (badgeEl) {
    badgeEl.textContent = totalItems;
    badgeEl.classList.toggle('hidden', totalItems === 0);
  }
  if (countLabelEl) countLabelEl.textContent = `${totalItems} artículo${totalItems === 1 ? '' : 's'}`;
  if (subtotalUsdEl) subtotalUsdEl.textContent = `${sym}${subtotalPrice.toFixed(2)}`;
  if (discLabelEl && discAmtEl) {
    discLabelEl.classList.toggle('hidden', discount <= 0);
    discAmtEl.classList.toggle('hidden', discount <= 0);
    if (discount > 0) discAmtEl.textContent = `-${sym}${discount.toFixed(2)}`;
  }
  if (feedbackEl) {
    if (coupon) {
      feedbackEl.classList.remove('hidden');
      feedbackEl.innerHTML = `
        <div class="p-2.5 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-200 flex items-start justify-between gap-2">
          <div>
            <div class="font-bold text-white">${escapeHtml(coupon.code)} · ${coupon.kind === 'especial' ? 'Código Especial' : 'Descuento'}</div>
            <div class="text-[11px] text-slate-300 mt-0.5">${escapeHtml(coupon.specifications)}</div>
            ${coupon.scopeType && coupon.scopeType !== 'all' ? `<div class="text-[10px] text-emerald-300 font-semibold mt-1">${escapeHtml(formatCouponPublicScopeSummary(coupon))}</div>` : ''}
          </div>
          <button type="button" onclick="clearAppliedCoupon()" class="text-rose-400 font-bold px-1">&times;</button>
        </div>
      `;
    } else {
      feedbackEl.classList.add('hidden');
      feedbackEl.innerHTML = '';
    }
  }
  if (totalEl) totalEl.textContent = `${sym}${finalPrice.toFixed(2)}`;
  if (totalBsEl) totalBsEl.textContent = formatBs(finalPrice, usdRate);
  if (!listEl) return;

  if (!STORE_STATE.cart.length) {
    listEl.innerHTML = `<div class="text-center py-8 text-slate-400 text-xs font-semibold">Tu carrito está vacío.</div>`;
    if (btn) btn.classList.add('opacity-50', 'pointer-events-none');
  } else {
    listEl.innerHTML = STORE_STATE.cart.map(i => `
      <div class="wb-product">
        <div class="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400 shrink-0">
          <i data-lucide="${i.type === 'servicio' ? 'layers' : 'shopping-bag'}" class="w-4 h-4"></i>
        </div>
        <div class="min-w-0">
          <span class="wb-prod-name truncate">${escapeHtml(i.name)}</span>
          <p class="wb-prod-meta">${i.type === 'servicio' ? 'Servicio' : 'Producto'}${formatPurchaseModeLabel(i.purchaseMode, i.purchaseDetail) ? ` · ${escapeHtml(formatPurchaseModeLabel(i.purchaseMode, i.purchaseDetail))}` : ''} · ${escapeHtml(sym)}${Number(i.price).toFixed(2)} c/u</p>
        </div>
        <div class="wb-quantity">
          <button onclick="updateCartQty('${i.id}', -1)" aria-label="Restar">
            <svg fill="none" viewBox="0 0 24 24" height="13" width="13" xmlns="http://www.w3.org/2000/svg">
              <path stroke-linejoin="round" stroke-linecap="round" stroke-width="2.5" stroke="#CBD5E1" d="M20 12L4 12"></path>
            </svg>
          </button>
          <label>${i.qty}</label>
          <button onclick="updateCartQty('${i.id}', 1)" aria-label="Sumar">
            <svg fill="none" viewBox="0 0 24 24" height="13" width="13" xmlns="http://www.w3.org/2000/svg">
              <path stroke-linejoin="round" stroke-linecap="round" stroke-width="2.5" stroke="#CBD5E1" d="M12 4V20M20 12H4"></path>
            </svg>
          </button>
        </div>
        <label class="wb-small">${escapeHtml(sym)}${(i.price * i.qty).toFixed(2)}</label>
      </div>
    `).join('');
    if (btn) btn.classList.remove('opacity-50', 'pointer-events-none');
    if (window.lucide) window.lucide.createIcons();
  }
}

// ============================================================================
// MÓDULO 3: PASARELA DE PAGO (SOLO PLANES ASIGNADOS POR EL ADMIN AL PRODUCTO)
// ============================================================================

function openPasarelaForItem(itemId) {
  const item = STORE_STATE.catalog.find(i => i.id === itemId);
  if (!item) return;
  if (!hasFixedPrice(item)) {
    openQuoteModal('catalog', item.id);
    return;
  }
  clearPendingWaitScreen();
  STORE_STATE.checkoutDirectItem = {
    id: item.id,
    name: item.name,
    price: Number(item.price),
    type: item.type,
    purchaseMode: item.purchaseMode || 'unidad',
    purchaseDetail: item.purchaseDetail || '',
    qty: 1
  };
  STORE_STATE.selectedPlanId = null;
  STORE_STATE.selectedAccountId = null;
  switchPublicTab('pasarela');
}

function goToCheckoutFromCart() {
  clearPendingWaitScreen();
  STORE_STATE.checkoutDirectItem = null;
  STORE_STATE.selectedPlanId = null;
  STORE_STATE.selectedAccountId = null;
  if (STORE_STATE.isCartOpen) toggleCartDrawer();
  switchPublicTab('pasarela');
}

function getCheckoutItems() {
  return STORE_STATE.checkoutDirectItem ? [STORE_STATE.checkoutDirectItem] : STORE_STATE.cart;
}

function getCompatiblePlansForCheckout(items) {
  const activePlans = STORE_STATE.paymentPlans.filter(p => p.active !== false);
  if (!items.length) return [];

  // Intersección de planes permitidos en todos los productos del pedido
  let allowedIds = null;
  for (const ci of items) {
    const fullItem = STORE_STATE.catalog.find(x => x.id === ci.id);
    const ids = fullItem && Array.isArray(fullItem.allowedPlanIds) ? fullItem.allowedPlanIds : [];
    if (allowedIds === null) {
      allowedIds = [...ids];
    } else {
      allowedIds = allowedIds.filter(id => ids.includes(id));
    }
  }

  return activePlans.filter(p => (allowedIds || []).includes(p.id));
}

function getCompatibleAccountsForCheckout(items) {
  const allValidAccounts = STORE_STATE.paymentAccounts.filter(a => a.visibility !== 'oculta' && a.active !== false);
  const generalAccounts = allValidAccounts.filter(a => (a.visibility || 'general') === 'general');
  if (!items.length) return { accounts: generalAccounts, preferredDefaultId: '', isSpecificFilter: false };

  const specificIdsSet = new Set();
  let preferredDefaultId = '';
  let hasAnySpecificRule = false;

  for (const ci of items) {
    const fullItem = STORE_STATE.catalog.find(x => x.id === ci.id);
    if (!fullItem) continue;
    const defId = fullItem.defaultAccountId || '';
    const allowedIds = Array.isArray(fullItem.allowedAccountIds) ? fullItem.allowedAccountIds : [];
    if (defId && !preferredDefaultId) preferredDefaultId = defId;
    if (defId) {
      specificIdsSet.add(defId);
      hasAnySpecificRule = true;
    }
    if (allowedIds.length > 0) {
      hasAnySpecificRule = true;
      allowedIds.forEach(id => specificIdsSet.add(id));
    }
  }

  if (hasAnySpecificRule) {
    const filtered = allValidAccounts.filter(a => specificIdsSet.has(a.id));
    if (filtered.length > 0) {
      return { accounts: filtered, preferredDefaultId, isSpecificFilter: true };
    }
  }

  return {
    accounts: generalAccounts.length ? generalAccounts : allValidAccounts,
    preferredDefaultId,
    isSpecificFilter: false
  };
}

function selectCheckoutPlan(planId) {
  STORE_STATE.selectedPlanId = planId;
  renderPasarelaModule();
}

function selectCheckoutAccount(accId) {
  STORE_STATE.selectedAccountId = accId;
  renderPasarelaModule();
}

function renderPasarelaModule() {
  const container = document.getElementById('pasarela-content-container');
  if (!container) return;

  // Si el cliente tiene un pago reciente esperando confirmación del Admin, mostrar pantalla de espera Typewriter
  const lastPay = loadFromStorage(STORE_STORAGE_KEYS.LAST_CUSTOMER_PAYMENT, null);
  if (lastPay && lastPay.reportId) {
    const reports = loadPaymentReports();
    const rep = reports.find(r => r.id === lastPay.reportId);
    if (rep && rep.status === 'Pendiente') {
      const sym = STORE_STATE.config.currencySymbol;
      const existingNameEl = document.getElementById('chk-customer-name');
  const existingRefEl = document.getElementById('chk-reference');
  const existingPhoneEl = document.getElementById('chk-customer-phone');
  if (existingNameEl) STORE_STATE.checkoutCustomerName = existingNameEl.value;
  if (existingRefEl) STORE_STATE.checkoutReference = existingRefEl.value;
  if (existingPhoneEl) STORE_STATE.checkoutCustomerPhone = existingPhoneEl.value;

  container.innerHTML = `
        <div class="lg:col-span-12 bento-card p-8 sm:p-12 text-center flex flex-col items-center justify-center space-y-6 border border-sky-500/30">
          <div class="pt-6 pb-2">
            <div class="uiverse-typewriter" aria-label="Esperando confirmación">
              <div class="tw-slide"><i></i></div>
              <div class="tw-paper"></div>
              <div class="tw-keyboard"></div>
            </div>
          </div>

          <div class="space-y-2 max-w-lg">
            <span class="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
              Esperando confirmación de pago
            </span>
            <h3 class="text-xl sm:text-2xl font-extrabold text-white">Estamos verificando tu pago</h3>
            <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Tu reporte (<strong class="text-sky-300">${escapeHtml(rep.jobCode)}</strong>) por <strong class="text-emerald-400">${escapeHtml(sym)}${Number(rep.amountReported).toFixed(2)}</strong> fue registrado. En cuanto el administrador confirme el pago, recibirás una notificación aquí para recibir o descargar tu servicio/producto.
            </p>
          </div>

          <div class="flex flex-wrap items-center justify-center gap-3">
            <button onclick="checkCustomerPaymentStatus(true)" class="px-5 py-2.5 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white transition flex items-center gap-1.5">
              <i data-lucide="refresh-cw" class="w-4 h-4"></i>
              <span>Verificar si ya fue confirmado</span>
            </button>
            <button onclick="switchPublicTab('trabajos')" class="px-5 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition">
              Ir a Mis Trabajos
            </button>
            <button onclick="startAnotherOrderFromWait()" class="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-white transition">
              Hacer otro pedido
            </button>
          </div>
        </div>
      `;
      if (window.lucide) window.lucide.createIcons();
      return;
    }
  }

  const sym = STORE_STATE.config.currencySymbol;
  const items = getCheckoutItems();

  if (!items.length) {
    const existingNameEl = document.getElementById('chk-customer-name');
  const existingRefEl = document.getElementById('chk-reference');
  const existingPhoneEl = document.getElementById('chk-customer-phone');
  if (existingNameEl) STORE_STATE.checkoutCustomerName = existingNameEl.value;
  if (existingRefEl) STORE_STATE.checkoutReference = existingRefEl.value;
  if (existingPhoneEl) STORE_STATE.checkoutCustomerPhone = existingPhoneEl.value;

  container.innerHTML = `
      <div class="lg:col-span-12 bento-card p-10 text-center space-y-4">
        <div class="w-14 h-14 rounded-2xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400 mx-auto">
          <i data-lucide="wallet" class="w-7 h-7"></i>
        </div>
        <h3 class="text-lg font-extrabold text-white">No hay ningún producto o servicio seleccionado</h3>
        <p class="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">Ve al catálogo y presiona "Adquirir" en un producto/servicio o agrégalo al carrito para ver sus opciones de pago.</p>
        <button onclick="switchPublicTab('catalogo')" class="px-6 py-3 rounded-xl font-bold text-white bg-astro-gradient">Ir al Catálogo</button>
      </div>
    `;
    if (window.lucide) window.lucide.createIcons();
    return;
  }

  const subtotal = items.reduce((s, i) => s + (i.price * i.qty), 0);
  const coupon = STORE_STATE.appliedCoupon;
  const discount = calculateCouponDiscount(items, coupon);
  const total = Math.max(0, subtotal - discount);
  const compatiblePlans = getCompatiblePlansForCheckout(items);
  const accResolution = getCompatibleAccountsForCheckout(items);
  const activeAccounts = accResolution.accounts;

  const selectedPlan = compatiblePlans.find(p => p.id === STORE_STATE.selectedPlanId) || compatiblePlans[0] || null;
  if (selectedPlan) STORE_STATE.selectedPlanId = selectedPlan.id;

  const selectedAcc = activeAccounts.find(a => a.id === STORE_STATE.selectedAccountId)
    || (accResolution.preferredDefaultId ? activeAccounts.find(a => a.id === accResolution.preferredDefaultId) : null)
    || activeAccounts[0]
    || null;
  if (selectedAcc) STORE_STATE.selectedAccountId = selectedAcc.id;

  const pct = selectedPlan ? (selectedPlan.mode === 'contado' ? 100 : Number(selectedPlan.initialPercent || 50)) : 100;
  const payNow = (total * pct) / 100;
  const remaining = total - payNow;

  let ruleHtml = '';
  if (selectedPlan) {
    let extra = '';
    if (selectedPlan.mode === 'partes') {
      extra = ` Pagas <strong>${sym}${payNow.toFixed(2)} (${pct}%)</strong> al iniciar y <strong>${sym}${remaining.toFixed(2)} (${100 - pct}%)</strong> al terminar.`;
    } else if (selectedPlan.mode === 'abonos') {
      extra = ` Abono sugerido: <strong>${sym}${payNow.toFixed(2)}</strong>. Plazo máximo para completar <strong>${sym}${remaining.toFixed(2)}</strong>: <strong>${selectedPlan.deadlineDays} días</strong> (luego se cancela el servicio/trabajo).`;
    }
    ruleHtml = `<div class="p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/25 text-xs text-sky-200">${escapeHtml(selectedPlan.description)}${extra}</div>`;
  } else {
    ruleHtml = `<div class="p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-xs text-amber-200">Los artículos en tu carrito tienen modalidades de pago distintas. Paga cada artículo por separado desde el catálogo o consulta por WhatsApp.</div>`;
  }

  const existingNameEl = document.getElementById('chk-customer-name');
  const existingRefEl = document.getElementById('chk-reference');
  const existingPhoneEl = document.getElementById('chk-customer-phone');
  if (existingNameEl) STORE_STATE.checkoutCustomerName = existingNameEl.value;
  if (existingRefEl) STORE_STATE.checkoutReference = existingRefEl.value;
  if (existingPhoneEl) STORE_STATE.checkoutCustomerPhone = existingPhoneEl.value;

  container.innerHTML = `
    <!-- Columna Izquierda: Resumen y Plan de Pago -->
    <div class="lg:col-span-7 space-y-5">
      <div class="bento-card p-5 space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-extrabold text-white">Detalle del Pedido</h3>
          ${STORE_STATE.checkoutDirectItem ? `<span class="text-[11px] text-sky-400 font-semibold">Compra directa</span>` : `<span class="text-[11px] text-emerald-400 font-semibold">Desde carrito</span>`}
        </div>
        <div class="space-y-2">
          ${items.map(i => {
            const mLbl = formatPurchaseModeLabel(i.purchaseMode, i.purchaseDetail);
            return `
              <div class="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-900/90 border border-slate-800 text-xs">
                <div class="min-w-0">
                  <span class="font-bold text-white">${i.qty}x ${escapeHtml(i.name)}</span>
                  ${mLbl ? `<span class="ml-1.5 px-2 py-0.5 rounded bg-purple-500/20 text-purple-200 text-[10px] font-semibold">${escapeHtml(mLbl)}</span>` : ''}
                </div>
                <span class="font-extrabold text-emerald-400 shrink-0">${escapeHtml(sym)}${(i.price * i.qty).toFixed(2)}</span>
              </div>
            `;
          }).join('')}
        </div>

        <!-- Cupón o Código Especial directo en Pasarela -->
        <div class="pt-2 space-y-2">
          <div class="flex gap-2">
            <input id="pasarela-coupon-input" type="text" value="${coupon ? escapeHtml(coupon.code) : ''}" placeholder="¿Tienes un cupón o código especial?" class="flex-1 bg-slate-950 text-white text-xs px-3 py-2 rounded-xl border border-slate-700 uppercase" />
            <button type="button" onclick="validateAndApplyCouponCode(document.getElementById('pasarela-coupon-input').value); renderPasarelaModule(); renderCart();" class="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold">Validar</button>
          </div>
          ${coupon ? `
            <div class="p-2.5 rounded-xl bg-sky-500/15 border border-sky-500/30 text-xs flex items-start justify-between gap-2">
              <div>
                <div class="font-bold text-white">${escapeHtml(coupon.code)} · ${coupon.kind === 'especial' ? 'Código Especial' : 'Descuento'}${discount > 0 ? ` (-${escapeHtml(sym)}${discount.toFixed(2)})` : ''}</div>
                <div class="text-[11px] text-sky-200 mt-0.5">${escapeHtml(coupon.specifications)}</div>
                ${coupon.scopeType && coupon.scopeType !== 'all' ? `<div class="text-[10px] text-emerald-300 font-semibold mt-1">${escapeHtml(formatCouponPublicScopeSummary(coupon))}</div>` : ''}
              </div>
              <button type="button" onclick="clearAppliedCoupon()" class="text-rose-400 font-bold px-1">&times;</button>
            </div>
          ` : ''}
        </div>
        <div class="pt-3 border-t border-slate-800 flex items-center justify-between">
          <div>
            <div class="text-xs text-slate-400">Total completo</div>
            <div class="text-xl font-extrabold text-white">${escapeHtml(sym)}${total.toFixed(2)}</div>
            <div class="text-xs text-sky-300 font-semibold">&approx; ${formatBs(total, STORE_STATE.bcvRates?.usd)}</div>
          </div>
          <div class="text-right">
            <div class="text-xs text-emerald-400 font-semibold">Pagar ahora</div>
            <div class="text-2xl font-extrabold text-emerald-400">${escapeHtml(sym)}${payNow.toFixed(2)}</div>
            <div class="text-xs text-emerald-300/90 font-semibold">&approx; ${formatBs(payNow, STORE_STATE.bcvRates?.usd)} (BCV)</div>
          </div>
        </div>
      </div>

      <div class="bento-card p-5 space-y-3">
        <h3 class="text-sm font-extrabold text-white">1. Modalidad de Pago Permitida</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          ${compatiblePlans.map(p => {
            const isSel = selectedPlan && p.id === selectedPlan.id;
            return `
              <button type="button" onclick="selectCheckoutPlan('${p.id}')" class="p-3.5 rounded-xl text-left border transition ${isSel ? 'bg-sky-600/25 border-sky-400 text-white' : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'}">
                <div class="text-xs font-extrabold">${escapeHtml(p.name)}</div>
                <div class="text-[11px] text-slate-400 mt-0.5">${p.mode === 'contado' ? '100% de una vez' : p.mode === 'partes' ? `${p.initialPercent}% inicio / ${100 - p.initialPercent}% final` : `Abono ${p.initialPercent}% · Plazo ${p.deadlineDays} días`}</div>
              </button>
            `;
          }).join('')}
        </div>
        ${ruleHtml}
      </div>
    </div>

    <!-- Columna Derecha: Cuentas Destino y Confirmación -->
    <div class="lg:col-span-5 space-y-5">
      <div class="bento-card p-5 space-y-3">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <h3 class="text-sm font-extrabold text-white">2. ¿A dónde realizarás el pago?</h3>
          ${accResolution.isSpecificFilter ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">Cuenta asignada al producto / contrato</span>` : ''}
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          ${activeAccounts.map(a => {
            const isSel = selectedAcc && a.id === selectedAcc.id;
            const isDefaultForOrder = accResolution.preferredDefaultId && a.id === accResolution.preferredDefaultId;
            return `
              <button type="button" onclick="selectCheckoutAccount('${a.id}')" class="p-3 rounded-xl text-left border transition ${isSel ? 'bg-emerald-500/20 border-emerald-400 text-white' : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'}">
                <div class="flex items-center justify-between gap-1">
                  <span class="text-xs font-extrabold truncate">${escapeHtml(a.alias || a.method)}</span>
                  ${isDefaultForOrder ? `<span class="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-bold shrink-0">Predeterminado</span>` : ''}
                </div>
                <div class="text-[11px] text-slate-400 truncate">${escapeHtml(a.alias ? `${a.method} · ${a.bank}` : a.bank)}</div>
              </button>
            `;
          }).join('')}
        </div>

        <div class="p-4 rounded-2xl bg-slate-900/95 border border-slate-800 text-xs space-y-1">
          ${selectedAcc ? `
            ${selectedAcc.alias ? `<div class="text-[10px] font-bold uppercase tracking-wider text-amber-300">${escapeHtml(selectedAcc.alias)}</div>` : ''}
            <div class="font-bold text-emerald-400 text-sm">${escapeHtml(selectedAcc.method)} — ${escapeHtml(selectedAcc.bank)}</div>
            <div class="text-white font-semibold">Datos: <span class="text-sky-300 select-all">${escapeHtml(selectedAcc.accountInfo)}</span></div>
            <div class="text-slate-300">Titular: ${escapeHtml(selectedAcc.holder)}</div>
            ${selectedAcc.instructions ? `<div class="text-slate-400 italic pt-1">${escapeHtml(selectedAcc.instructions)}</div>` : ''}
          ` : `<div class="text-amber-300">Sin cuentas activas. Coordina por WhatsApp.</div>`}
        </div>
      </div>

      <form onsubmit="confirmCheckoutToWhatsApp(event)" class="bento-card p-5 space-y-4 border border-emerald-500/30">
        <div class="space-y-2.5">
          <h3 class="text-sm font-extrabold text-white">3. Datos del Cliente</h3>
          <input id="chk-customer-name" type="text" required value="${escapeHtml(STORE_STATE.checkoutCustomerName || '')}" oninput="STORE_STATE.checkoutCustomerName = this.value" placeholder="Tu nombre completo *" class="w-full bg-slate-950 text-white text-sm px-4 py-2.5 rounded-xl border border-slate-700" />
          <input id="chk-reference" type="text" value="${escapeHtml(STORE_STATE.checkoutReference || '')}" oninput="STORE_STATE.checkoutReference = this.value" placeholder="Nro. de referencia / operación (opcional)" class="w-full bg-slate-950 text-white text-sm px-4 py-2.5 rounded-xl border border-slate-700" />
          <input id="chk-customer-phone" type="tel" value="${escapeHtml(STORE_STATE.checkoutCustomerPhone || '')}" oninput="STORE_STATE.checkoutCustomerPhone = this.value" placeholder="Tu número telefónico / WhatsApp" class="w-full bg-slate-950 text-white text-sm px-4 py-2.5 rounded-xl border border-slate-700" />
        </div>

        <div class="pt-3 border-t border-slate-800 space-y-2.5">
          <h3 class="text-sm font-extrabold text-white">4. Subir Comprobante de Pago y Enviar por WhatsApp</h3>
          <p class="text-[11px] text-slate-400">Adjunta la captura de tu pago; al enviar se copiará al portapapeles (si tu navegador lo permite) para que la pegues directo en el chat de WhatsApp.</p>

          <div class="flex flex-wrap items-center gap-2">
            <label class="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer transition inline-flex items-center gap-1.5">
              <i data-lucide="upload" class="w-4 h-4"></i>
              <span>Subir Comprobante</span>
              <input id="chk-receipt-file" type="file" accept="image/*" onchange="handleReceiptUpload(event)" class="hidden" />
            </label>
            ${STORE_STATE.checkoutReceipt ? `<span class="text-[11px] text-emerald-400 font-semibold truncate max-w-[180px]">${escapeHtml(STORE_STATE.checkoutReceipt.fileName)}</span>` : `<span class="text-[11px] text-slate-500">Sin archivo adjunto</span>`}
          </div>

          ${STORE_STATE.checkoutReceipt ? `
            <div class="flex items-center gap-3 pt-1">
              <div class="relative w-24 h-24 rounded-xl overflow-hidden border border-emerald-500/40 shrink-0 cursor-pointer" onclick="previewCustomerCheckoutReceipt()" title="Toca para ver completo">
                <img src="${STORE_STATE.checkoutReceipt.dataUrl}" alt="Comprobante" class="w-full h-full object-cover" />
                <button type="button" onclick="event.stopPropagation(); clearCheckoutReceipt();" class="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">&times;</button>
              </div>
              <div class="text-[11px] text-slate-300 space-y-1">
                <div class="font-bold text-emerald-400">Capture adjuntado con éxito</div>
                <div>Toca la miniatura para verificar que la referencia se lea con claridad antes de enviar.</div>
              </div>
            </div>
          ` : ''}
        </div>

        <button type="submit" ${!selectedPlan ? 'disabled' : ''} class="uiverse-pay-btn">
          <span>Enviar Todo por WhatsApp</span>
          <svg class="uiverse-pay-icon" viewBox="0 0 576 512"><path d="M512 80c8.8 0 16 7.2 16 16v32H48V96c0-8.8 7.2-16 16-16H512zm16 144V416c0 8.8-7.2 16-16 16H64c-8.8 0-16-7.2-16-16V224H528zM64 32C28.7 32 0 60.7 0 96V416c0 35.3 28.7 64 64 64H512c35.3 0 64-28.7 64-64V96c0-35.3-28.7-64-64-64H64zm56 304c-13.3 0-24 10.7-24 24s10.7 24 24 24h48c13.3 0 24-10.7 24-24s-10.7-24-24-24H120zm128 0c-13.3 0-24 10.7-24 24s10.7 24 24 24H360c13.3 0 24-10.7 24-24s-10.7-24-24-24H248z"></path></svg>
        </button>
      </form>
    </div>
  `;

  if (window.lucide) window.lucide.createIcons();
}

async function handleReceiptUpload(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  try {
    const compressed = await compressImageFile(file, 1280, 0.85);
    const finalUrl = window.storeCloud
      ? await window.storeCloud.uploadImageToConfiguredCloud(file, compressed)
      : compressed;
    STORE_STATE.checkoutReceipt = { dataUrl: finalUrl, localDataUrl: compressed, fileName: file.name };
    renderPasarelaModule();
    showToast('Comprobante cargado en alta nitidez');
  } catch (err) {
    showToast('No se pudo cargar el comprobante', 'error');
  }
}

function previewCustomerCheckoutReceipt() {
  if (!STORE_STATE.checkoutReceipt || !STORE_STATE.checkoutReceipt.dataUrl) return;
  const body = document.getElementById('item-detail-modal-body');
  body.innerHTML = `
    <div class="flex items-center justify-between border-b border-slate-800 pb-3">
      <div class="text-sm font-bold text-white">Vista Previa de tu Comprobante</div>
      <button onclick="closeItemDetailModal()" class="p-2 rounded-xl bg-slate-800 text-slate-300"><i data-lucide="x" class="w-5 h-5"></i></button>
    </div>
    <div class="overflow-auto max-h-[75vh] rounded-xl bg-slate-950 p-2 flex items-center justify-center">
      <img src="${STORE_STATE.checkoutReceipt.dataUrl}" class="max-w-full max-h-[70vh] object-contain rounded-lg" />
    </div>
  `;
  document.getElementById('item-detail-modal').classList.remove('hidden');
  if (window.lucide) window.lucide.createIcons();
}

function clearCheckoutReceipt() {
  STORE_STATE.checkoutReceipt = null;
  renderPasarelaModule();
}

async function resolveImageForPdf(src) {
  if (!src) return null;
  return new Promise(resolve => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        if (String(src).startsWith('data:image/')) {
          resolve({ dataUrl: src, w: img.naturalWidth || img.width || 1, h: img.naturalHeight || img.height || 1 });
          return;
        }
        const c = document.createElement('canvas');
        c.width = img.naturalWidth || img.width;
        c.height = img.naturalHeight || img.height;
        c.getContext('2d').drawImage(img, 0, 0);
        resolve({ dataUrl: c.toDataURL('image/jpeg', 0.85), w: c.width || 1, h: c.height || 1 });
      } catch (e) {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function saveJsPdfDocument(doc, fileName) {
  if (!doc) return;
  if (window.AndroidAdminBridge && typeof window.AndroidAdminBridge.savePdfToDownloads === 'function') {
    try {
      const dataUri = doc.output('datauristring');
      window.AndroidAdminBridge.savePdfToDownloads(dataUri, fileName);
      return;
    } catch (e) {}
  }
  try { doc.save(fileName); } catch (e) {}
}

async function generateAndDeliverPdfReport(opts = {}) {
  const jspdfLib = window.jspdf && window.jspdf.jsPDF ? window.jspdf.jsPDF : null;
  if (!jspdfLib) return { fileName: null, pdfUrl: null };

  const doc = new jspdfLib({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const brand = STORE_STATE.config?.brandName || 'Creative Store';
  const sym = STORE_STATE.config?.currencySymbol || '$';
  const usdRate = Number(STORE_STATE.bcvRates?.usd || 0);
  const nowStr = new Date().toLocaleString('es-VE');
  const fileName = opts.fileName || `Reporte_${opts.code || Date.now()}.pdf`;

  doc.setFillColor(11, 17, 32);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(brand, 14, 15);
  doc.setFontSize(9.5);
  doc.setTextColor(125, 211, 252);
  doc.text(String(opts.docType || 'REPORTE OFICIAL DE OPERACIÓN').toUpperCase(), 14, 22);
  doc.setTextColor(203, 213, 225);
  doc.text(`Fecha: ${nowStr}`, 196, 15, { align: 'right' });
  if (opts.code) {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    doc.text(`Código: ${opts.code}${opts.pin ? ` | PIN: ${opts.pin}` : ''}`, 196, 22, { align: 'right' });
  }

  let y = 42;
  doc.setTextColor(15, 23, 42);
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(14, y, 182, 28, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Datos del Cliente y Transacción', 18, y + 7);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Cliente: ${opts.customerName || 'N/A'}`, 18, y + 13);
  doc.text(`Teléfono: ${opts.customerPhone || 'No especificado'}`, 110, y + 13);
  doc.text(`Modalidad / Plan: ${opts.planName || 'Acordado'}`, 18, y + 19);
  doc.text(`Cuenta Destino: ${opts.accountMethod || 'Por acordar'}`, 110, y + 19);
  doc.text(`Referencia: ${opts.reference || 'N/A'}`, 18, y + 25);
  if (usdRate > 0) doc.text(`Tasa BCV ref.: Bs. ${usdRate.toFixed(2)}`, 110, y + 25);

  y += 35;

  const items = Array.isArray(opts.items) ? opts.items : [];
  if (items.length) {
    doc.setFillColor(30, 41, 59);
    doc.rect(14, y, 182, 8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('Cant.', 17, y + 5.5);
    doc.text('Producto / Servicio', 32, y + 5.5);
    doc.text('Subtotal USD', 150, y + 5.5, { align: 'right' });
    doc.text('Equiv. Bs', 193, y + 5.5, { align: 'right' });
    y += 8;

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'normal');
    items.forEach((it, idx) => {
      if (y > 255) { doc.addPage(); y = 20; }
      if (idx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(14, y, 182, 7.5, 'F');
      }
      const qty = Number(it.qty || 1);
      const lineUsd = Number(it.subtotal !== undefined ? it.subtotal : (Number(it.price || 0) * qty));
      const label = doc.splitTextToSize(`${it.name || 'Servicio'}${it.detail ? ` [${it.detail}]` : ''}`, 102)[0];
      doc.text(String(qty), 18, y + 5);
      doc.text(label, 32, y + 5);
      doc.text(`${sym}${lineUsd.toFixed(2)}`, 150, y + 5, { align: 'right' });
      doc.text(usdRate > 0 ? formatBs(lineUsd, usdRate) : '-', 193, y + 5, { align: 'right' });
      y += 7.5;
    });
    y += 5;
  }

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(14, y, 182, 34, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('Resumen Económico y Detalles', 18, y + 7);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);

  let ry = y + 13;
  if (opts.couponText) {
    doc.setTextColor(2, 132, 199);
    doc.text(doc.splitTextToSize(`Cupón / Código: ${opts.couponText}`, 174)[0], 18, ry);
    ry += 5.5;
  }
  doc.setTextColor(15, 23, 42);
  if (opts.totalAmount !== undefined) {
    doc.text(`Total Completo: ${sym}${Number(opts.totalAmount).toFixed(2)}${usdRate > 0 ? ` (${formatBs(opts.totalAmount, usdRate)})` : ''}`, 18, ry);
    ry += 5.5;
  }
  if (opts.payNow !== undefined) {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(5, 150, 105);
    doc.text(`Monto Pagado / Reportado: ${sym}${Number(opts.payNow).toFixed(2)}${usdRate > 0 ? ` (${formatBs(opts.payNow, usdRate)})` : ''}`, 18, ry);
    ry += 5.5;
  }
  if (opts.remaining !== undefined && Number(opts.remaining) > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(180, 83, 9);
    doc.text(`Saldo Pendiente: ${sym}${Number(opts.remaining).toFixed(2)}${usdRate > 0 ? ` (${formatBs(opts.remaining, usdRate)})` : ''}`, 18, ry);
  }
  if (opts.notes) {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    const noteLines = doc.splitTextToSize(`Notas: ${opts.notes}`, 174);
    doc.text(noteLines.slice(0, 2), 18, y + 29);
  }
  y += 40;

  const imgSource = opts.localReceiptDataUrl || opts.receiptDataUrl;
  if (imgSource) {
    try {
      const resolvedImg = await resolveImageForPdf(imgSource);
      if (resolvedImg && resolvedImg.dataUrl) {
        if (y > 165) { doc.addPage(); y = 20; }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(15, 23, 42);
        doc.text('Capture / Comprobante de Pago Móvil Adjunto:', 14, y);

        const maxW = 95;
        const maxH = 105;
        const ratio = resolvedImg.w / resolvedImg.h;
        let drawW = maxW;
        let drawH = drawW / ratio;
        if (drawH > maxH) {
          drawH = maxH;
          drawW = drawH * ratio;
        }
        const fmt = resolvedImg.dataUrl.includes('image/png') ? 'PNG' : 'JPEG';
        doc.setDrawColor(203, 213, 225);
        doc.rect(14, y + 3, drawW + 2, drawH + 2);
        doc.addImage(resolvedImg.dataUrl, fmt, 15, y + 4, drawW, drawH, undefined, 'FAST');
      }
    } catch (e) {}
  }

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`Generado automáticamente por ${brand} · WhatsApp Oficial: +${STORE_STATE.config?.whatsappNumber || ''}`, 14, 287);

  if (opts.download !== false) {
    saveJsPdfDocument(doc, fileName);
  }

  let pdfUrl = null;
  if (opts.uploadToCloud !== false && window.storeCloud && window.storeCloud.isConnected && typeof window.storeCloud.uploadPdfBlobToConfiguredCloud === 'function') {
    try {
      const blob = doc.output('blob');
      pdfUrl = await window.storeCloud.uploadPdfBlobToConfiguredCloud(blob, fileName);
    } catch (e) {}
  }

  return { fileName, pdfUrl };
}

function downloadPaymentReportPdf(reportId) {
  const r = (STORE_STATE.paymentReports || []).find(x => x.id === reportId);
  if (!r) return;
  const linkedJob = (STORE_STATE.activeJobs || []).find(j => j.id === r.jobId || j.code === r.jobCode);
  generateAndDeliverPdfReport({
    docType: 'COMPROBANTE DE PAGO / REPORTE',
    fileName: `Reporte_${r.jobCode || r.id}.pdf`,
    code: r.jobCode || r.id,
    pin: linkedJob?.accessPin || '',
    customerName: r.customerName,
    customerPhone: r.customerPhone || linkedJob?.clientPhone || '',
    planName: r.planName,
    accountMethod: r.accountMethod,
    reference: r.reference,
    items: [{ name: r.serviceName, qty: 1, subtotal: r.totalAmount || r.amountReported }],
    totalAmount: r.totalAmount || r.amountReported,
    payNow: r.amountReported,
    remaining: Math.max(0, Number(r.totalAmount || 0) - Number(r.amountReported || 0)),
    receiptDataUrl: r.receiptDataUrl || '',
    notes: `Estado actual: ${r.status}`,
    uploadToCloud: false,
    download: true
  });
  showToast('PDF del reporte descargado');
}

async function confirmCheckoutToWhatsApp(e) {
  e.preventDefault();
  const submitBtn = e.target.querySelector('.uiverse-pay-btn');
  if (submitBtn) {
    submitBtn.classList.add('is-animating');
    setTimeout(() => submitBtn.classList.remove('is-animating'), 450);
  }
  const sym = STORE_STATE.config.currencySymbol;
  const items = getCheckoutItems();
  const subtotal = items.reduce((s, i) => s + (i.price * i.qty), 0);
  const coupon = STORE_STATE.appliedCoupon;
  const discount = calculateCouponDiscount(items, coupon);
  const total = Math.max(0, subtotal - discount);

  const compatiblePlans = getCompatiblePlansForCheckout(items);
  const activeAccounts = STORE_STATE.paymentAccounts.filter(a => a.active !== false);
  const plan = compatiblePlans.find(p => p.id === STORE_STATE.selectedPlanId) || compatiblePlans[0];
  const acc = activeAccounts.find(a => a.id === STORE_STATE.selectedAccountId) || activeAccounts[0];

  const pct = plan ? (plan.mode === 'contado' ? 100 : Number(plan.initialPercent || 50)) : 100;
  const payNow = (total * pct) / 100;
  const remaining = total - payNow;

  const customerName = document.getElementById('chk-customer-name').value.trim();
  const reference = document.getElementById('chk-reference').value.trim();
  const customerPhone = (document.getElementById('chk-customer-phone')?.value || '').trim();

  const itemLines = items.map(i => {
    const mLbl = formatPurchaseModeLabel(i.purchaseMode, i.purchaseDetail);
    return `• ${i.qty}x ${i.name}${mLbl ? ` [${mLbl}]` : ''} (${sym}${(i.price * i.qty).toFixed(2)})`;
  }).join('\n');
  const planLine = plan
    ? `${plan.name}${plan.mode === 'abonos' ? ` (Plazo: ${plan.deadlineDays} días)` : ''}`
    : 'Al Contado';

  const usdRate = STORE_STATE.bcvRates?.usd || 0;
  const receipt = STORE_STATE.checkoutReceipt;

  // Registrar automáticamente el trabajo activo y el reporte de pago en el Panel Admin
  const todayStr = new Date().toISOString().slice(0, 10);
  const daysToAdd = plan && plan.mode === 'abonos' && plan.deadlineDays > 0 ? plan.deadlineDays : 7;
  const dueObj = new Date();
  dueObj.setDate(dueObj.getDate() + daysToAdd);
  const dueStr = dueObj.toISOString().slice(0, 10);

  const nextNum = 101 + STORE_STATE.activeJobs.length + Math.floor(Math.random() * 10);
  const jobCode = `TRB-${nextNum}`;
  const accessPin = String(Math.floor(1000 + Math.random() * 9000));
  const serviceTitle = items.map(i => `${i.qty}x ${i.name}`).join(', ');
  const costTotal = items.reduce((s, i) => {
    const catItem = (STORE_STATE.catalog || []).find(c => c.id === i.id);
    const unitCost = catItem && catItem.costPrice !== null && catItem.costPrice !== undefined ? Number(catItem.costPrice) : 0;
    return s + (unitCost * Number(i.qty || 1));
  }, 0);
  const newJobId = 'job-' + Date.now();

  const newJob = {
    id: newJobId,
    code: jobCode,
    accessPin,
    clientName: customerName,
    clientPhone: customerPhone,
    serviceName: serviceTitle,
    contractDate: todayStr,
    dueDate: dueStr,
    progress: 10,
    status: 'Esperando abono',
    paymentMode: planLine,
    totalAmount: Number(total.toFixed(2)),
    costTotal: Number(costTotal.toFixed(2)),
    paidAmount: 0,
    notes: 'Pedido registrado desde la Tienda. Esperando confirmación de pago por el administrador.',
    deliverables: []
  };

  STORE_STATE.activeJobs.unshift(newJob);
  saveToStorage(STORE_STORAGE_KEYS.ACTIVE_JOBS, STORE_STATE.activeJobs);
  if (typeof registerMyJobKey === 'function') registerMyJobKey(jobCode, accessPin);
  if (window.storeCloud && window.storeCloud.isConnected) {
    window.storeCloud.registerPrivateJob(newJob);
  }

  const newReportId = 'pay-' + Date.now();
  STORE_STATE.paymentReports.unshift({
    id: newReportId,
    jobId: newJobId,
    jobCode,
    customerName,
    customerPhone,
    serviceName: serviceTitle,
    planName: planLine,
    totalAmount: Number(total.toFixed(2)),
    amountReported: Number(payNow.toFixed(2)),
    accountMethod: acc ? `${acc.method} (${acc.bank})` : 'Por acordar',
    reference: reference || 'Sin referencia',
    receiptDataUrl: receipt ? receipt.dataUrl : '',
    status: 'Pendiente',
    createdAt: new Date().toISOString()
  });
  saveToStorage(STORE_STORAGE_KEYS.PAYMENT_REPORTS, STORE_STATE.paymentReports);

  // Guardar referencia del último pago del cliente para mostrar la pantalla de espera y notificar al confirmar
  saveToStorage(STORE_STORAGE_KEYS.LAST_CUSTOMER_PAYMENT, {
    reportId: newReportId,
    jobId: newJobId,
    jobCode,
    accessPin,
    notifiedConfirmed: false
  });

  // Intentar copiar la imagen del comprobante al portapapeles para pegarla en WhatsApp
  if (receipt && navigator.clipboard && window.ClipboardItem) {
    try {
      const resp = await fetch(receipt.dataUrl);
      const blob = await resp.blob();
      const pngBlob = blob.type === 'image/png' ? blob : await new Promise(resolve => {
        const img = new Image();
        img.onload = () => {
          const c = document.createElement('canvas');
          c.width = img.width;
          c.height = img.height;
          c.getContext('2d').drawImage(img, 0, 0);
          c.toBlob(resolve, 'image/png');
        };
        img.src = receipt.dataUrl;
      });
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
      showToast('Pago registrado y comprobante copiado (Ctrl+V en WhatsApp)');
    } catch (err) {}
  } else {
    showToast(`Pago registrado con código ${jobCode} para confirmación`);
  }

  const pdfResult = await generateAndDeliverPdfReport({
    docType: 'COMPROBANTE DE PEDIDO',
    fileName: `Pedido_${jobCode}.pdf`,
    code: jobCode,
    pin: accessPin,
    customerName,
    customerPhone,
    planName: planLine,
    accountMethod: acc ? `${acc.method} (${acc.bank})` : 'Por acordar',
    reference: reference || 'Sin referencia',
    items: items.map(i => ({
      name: i.name,
      qty: i.qty,
      detail: formatPurchaseModeLabel(i.purchaseMode, i.purchaseDetail),
      subtotal: i.price * i.qty
    })),
    couponText: coupon ? `${coupon.code} (${formatCouponPublicScopeSummary(coupon)})${discount > 0 ? ` [-${sym}${discount.toFixed(2)}]` : ''}` : '',
    totalAmount: total,
    payNow,
    remaining,
    receiptDataUrl: receipt ? receipt.dataUrl : '',
    localReceiptDataUrl: receipt ? (receipt.localDataUrl || receipt.dataUrl) : '',
    notes: 'Pedido registrado desde la Tienda. Esperando validación del administrador.'
  });

  const msg =
    `*NUEVO REPORTE DE PEDIDO — ${STORE_STATE.config.brandName}*\n\n` +
    `*Cliente:* ${customerName}\n` +
    `*Código de Pedido:* ${jobCode}\n` +
    `*PIN Privado:* ${accessPin}\n\n` +
    `*Artículos:*\n${itemLines}\n\n` +
    (coupon ? `*Cupón Aplicado:* ${coupon.code}${discount > 0 ? ` (-${sym}${discount.toFixed(2)})` : ''}\n\n` : '') +
    `*Resumen de Pago:*\n` +
    `• Modalidad: ${planLine}\n` +
    `• Total: ${sym}${total.toFixed(2)} (${formatBs(total, usdRate)})\n` +
    `• Pagado ahora: ${sym}${payNow.toFixed(2)} (${formatBs(payNow, usdRate)})\n` +
    (remaining > 0 ? `• Saldo pendiente: ${sym}${remaining.toFixed(2)} (${formatBs(remaining, usdRate)})\n` : '') +
    (acc ? `• Cuenta destino: ${acc.method} (${acc.bank})\n` : '') +
    (reference ? `• Referencia: ${reference}\n` : '') +
    `\n` +
    (pdfResult?.pdfUrl
      ? `*Ver PDF Detallado (con capture):*\n${pdfResult.pdfUrl}\n\n`
      : `*Comprobante PDF:* ${pdfResult?.fileName || `Pedido_${jobCode}.pdf`} (descargado para adjuntar)\n\n`) +
    `Quedo atento(a) para la validación de mi pago.`;

  STORE_STATE.checkoutCustomerName = '';
  STORE_STATE.checkoutReference = '';
  STORE_STATE.checkoutCustomerPhone = '';
  STORE_STATE.checkoutReceipt = null;
  window.open(buildWhatsAppUrl(msg, STORE_STATE.config), '_blank', 'noopener');
  renderPasarelaModule();
}

// --- MÓDULO 4: CONTACTO ---
function renderContactoModule() {
  const el = document.getElementById('contact-official-phone');
  if (el) el.textContent = STORE_STATE.config.whatsappNumber;
}

function handleCustomWhatsAppInquiry(e) {
  e.preventDefault();
  const name = document.getElementById('contact-name').value.trim();
  const interest = document.getElementById('contact-interest').value.trim();
  const details = document.getElementById('contact-details').value.trim();
  const message =
    `*CONSULTA DESDE LA WEB — ${STORE_STATE.config.brandName}*\n\n` +
    `*Nombre:* ${name}\n` +
    `*Interés:* ${interest}\n` +
    (details ? `\n*Detalles:*\n${details}\n` : '') +
    `\nQuedo atento(a) a su respuesta.`;
  window.open(buildWhatsAppUrl(message, STORE_STATE.config), '_blank', 'noopener');
}

// ============================================================================
// PANEL ADMINISTRATIVO
// ============================================================================

let tapCount = 0;
let tapTimer = null;
function handleSecretAdminTap() {
  tapCount += 1;
  clearTimeout(tapTimer);
  tapTimer = setTimeout(() => { tapCount = 0; }, 700);
  if (tapCount >= 3) {
    tapCount = 0;
    switchView(STORE_STATE.currentView === 'admin' ? 'public' : 'admin');
  }
}

function switchAdminTab(tabName, shouldResetScroll = true) {
  STORE_STATE.adminTab = tabName;
  renderNavigationChrome('admin');

  ['catalogo', 'proyectos', 'trabajos', 'contratos', 'pasarela', 'tienda', 'portal', 'seguridad'].forEach(t => {
    const panel = document.getElementById(`admin-panel-${t}`);
    const mobBtn = document.getElementById(`adm-mob-${t}`);
    if (panel) panel.classList.toggle('hidden', t !== tabName);
    if (mobBtn) {
      mobBtn.className = t === tabName
        ? 'px-2 py-2 rounded-xl text-xs font-bold bg-sky-600 text-white text-center truncate'
        : 'px-2 py-2 rounded-xl text-xs font-medium text-slate-300 text-center truncate';
    }
  });

  if (tabName === 'catalogo') {
    renderAdminItemPlansCheckboxes();
    renderAdminItemAccountsSelector();
    renderAdminPrivateTagsChecklist();
    updateItemProfitPreview();
  }
  if (tabName === 'trabajos') {
    renderAdminJobsList();
    renderAdminJobsPeriodReport();
  }
  if (tabName === 'contratos') {
    renderAdminContractsList();
  }
  if (tabName === 'pasarela') renderAdminReceivablesManager();
  if (tabName === 'tienda') {
    renderAdminNotificationsCenter();
    renderAdminCouponsList();
    renderAdminHeroBannersManager();
  }
  if (tabName === 'portal') {
    loadPortalAdminPanel();
  }
  if (tabName === 'seguridad') {
    renderAdminCloudSettings();
    renderAdminTrustedDevices();
    updateSimulatorUI();
    renderAdminCloudStorageManager();
  }
  if (shouldResetScroll) resetScrollArea();
  if (window.lucide) window.lucide.createIcons();
  const activeMobPill = document.getElementById(`mob-admin-tab-${tabName}`);
  if (activeMobPill && typeof activeMobPill.scrollIntoView === 'function') {
    try { activeMobPill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } catch (e) {}
  }
}

function togglePasswordVisibility(inputId, iconId) {
  const input = document.getElementById(inputId);
  const icon = document.getElementById(iconId);
  if (!input) return;
  const isPass = input.type === 'password';
  input.type = isPass ? 'text' : 'password';
  if (icon) {
    icon.setAttribute('data-lucide', isPass ? 'eye-off' : 'eye');
    if (window.lucide) window.lucide.createIcons();
  }
}

function getOrCreateAdminDeviceId() {
  const key = 'astro_store_device_id_v1';
  let id = localStorage.getItem(key);
  if (!id) {
    id = 'dev-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
    localStorage.setItem(key, id);
  }
  return id;
}

function getDefaultDeviceLabel() {
  if (window.AndroidAdminBridge) return 'App Android (Panel Admin)';
  const ua = navigator.userAgent || '';
  if (/Android/i.test(ua)) return 'Móvil Android (Navegador)';
  if (/iPhone|iPad/i.test(ua)) return 'iPhone / iPad';
  if (/Windows/i.test(ua)) return 'PC Windows';
  return 'Navegador Web';
}

function isCurrentDeviceTrusted() {
  const list = Array.isArray(STORE_STATE.config?.trustedDevices) ? STORE_STATE.config.trustedDevices : [];
  const myId = getOrCreateAdminDeviceId();
  return list.some(d => d && d.id === myId);
}

function getEffectiveAdminPassword() {
  const cloudPass = STORE_STATE.config && typeof STORE_STATE.config.adminPassword === 'string'
    ? STORE_STATE.config.adminPassword.trim()
    : '';
  return cloudPass || localStorage.getItem(STORE_STORAGE_KEYS.ADMIN_PASS) || 'admin123';
}

function renderAdminTrustedDevices() {
  const listEl = document.getElementById('admin-trusted-devices-list');
  const badgeEl = document.getElementById('trusted-device-badge');
  const labelInput = document.getElementById('trusted-device-label');
  const secEmailEl = document.getElementById('sec-admin-email');
  if (secEmailEl && document.activeElement !== secEmailEl) {
    secEmailEl.value = STORE_STATE.config?.adminEmail || '';
  }
  if (labelInput && !labelInput.value) {
    labelInput.placeholder = `Nombre (ej. ${getDefaultDeviceLabel()})`;
  }

  const myId = getOrCreateAdminDeviceId();
  const list = Array.isArray(STORE_STATE.config?.trustedDevices) ? STORE_STATE.config.trustedDevices : [];
  const trusted = list.some(d => d && d.id === myId);

  if (badgeEl) {
    badgeEl.textContent = trusted ? 'Dispositivo Seguro Activo' : 'No verificado';
    badgeEl.className = trusted
      ? 'px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0'
      : 'px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300 shrink-0';
  }

  if (!listEl) return;
  if (!list.length) {
    listEl.innerHTML = `<p class="text-[11px] text-slate-400">No hay dispositivos seguros guardados todavía.</p>`;
    return;
  }

  listEl.innerHTML = list.map(d => {
    const isMe = d.id === myId;
    return `
      <div class="p-2.5 rounded-xl bg-slate-950 border ${isMe ? 'border-emerald-500/40' : 'border-slate-800'} flex items-center justify-between gap-2 text-xs">
        <div class="min-w-0">
          <div class="font-bold text-white truncate">${escapeHtml(d.label || 'Dispositivo')} ${isMe ? '<span class="text-[10px] text-emerald-400">(Este equipo)</span>' : ''}</div>
          <div class="text-[10px] text-slate-400">Agregado: ${escapeHtml(d.addedAt ? new Date(d.addedAt).toLocaleDateString() : '')}</div>
        </div>
        <button type="button" onclick="revokeTrustedDevice('${escapeHtml(d.id)}')" class="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-300 text-[11px] font-bold shrink-0">Revocar</button>
      </div>
    `;
  }).join('');
}

function trustCurrentDevice() {
  const myId = getOrCreateAdminDeviceId();
  const label = (document.getElementById('trusted-device-label')?.value || '').trim() || getDefaultDeviceLabel();
  const list = Array.isArray(STORE_STATE.config?.trustedDevices) ? [...STORE_STATE.config.trustedDevices] : [];
  const filtered = list.filter(d => d && d.id !== myId);
  filtered.unshift({ id: myId, label, addedAt: new Date().toISOString() });
  STORE_STATE.config = { ...STORE_STATE.config, trustedDevices: filtered };
  saveToStorage(STORE_STORAGE_KEYS.CONFIG, STORE_STATE.config);
  if (document.getElementById('trusted-device-label')) document.getElementById('trusted-device-label').value = '';
  renderAdminTrustedDevices();
  showToast('Este dispositivo ahora es Seguro (acceso automático activado)');
}

function revokeTrustedDevice(deviceId) {
  const list = Array.isArray(STORE_STATE.config?.trustedDevices) ? STORE_STATE.config.trustedDevices : [];
  STORE_STATE.config = { ...STORE_STATE.config, trustedDevices: list.filter(d => d && d.id !== deviceId) };
  saveToStorage(STORE_STORAGE_KEYS.CONFIG, STORE_STATE.config);
  renderAdminTrustedDevices();
  showToast('Dispositivo revocado');
}

function handleSaveRecoveryEmail(e) {
  e.preventDefault();
  const email = (document.getElementById('sec-admin-email')?.value || '').trim();
  if (!email) return;
  STORE_STATE.config = { ...STORE_STATE.config, adminEmail: email };
  saveToStorage(STORE_STORAGE_KEYS.CONFIG, STORE_STATE.config);
  const cfgEmail = document.getElementById('cfg-admin-email');
  if (cfgEmail) cfgEmail.value = email;
  showToast('Correo de recuperación guardado en la nube');
}

async function handleForgotAdminPassword() {
  const box = document.getElementById('admin-forgot-feedback');
  if (window.storeCloud && window.storeCloud.isConnected) {
    await syncAllFromSupabase(false, { preserveScroll: true, preserveForms: true });
  }
  const email = (STORE_STATE.config?.adminEmail || '').trim();
  const pass = getEffectiveAdminPassword();
  if (!email) {
    if (box) {
      box.className = 'p-3 rounded-xl text-xs bg-amber-500/15 border border-amber-500/30 text-amber-200';
      box.innerHTML = 'No hay ningún correo configurado en el Panel Admin (Seguridad / Tienda). Si nunca cambiaste la clave, la contraseña por defecto es <strong class="text-white font-mono">admin123</strong>.';
      box.classList.remove('hidden');
    }
    showToast('Configura tu correo personal dentro del Panel Admin', 'error');
    return;
  }

  if (box) {
    box.className = 'p-3 rounded-xl text-xs bg-sky-500/15 border border-sky-500/30 text-sky-200';
    box.textContent = `Enviando contraseña a ${email}...`;
    box.classList.remove('hidden');
  }

  try {
    const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(email)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        _subject: `Recuperación de Contraseña — ${STORE_STATE.config?.brandName || 'Creative Store'}`,
        _template: 'table',
        _captcha: 'false',
        Panel: STORE_STATE.config?.brandName || 'Creative Store Admin',
        Contraseña_Actual: pass,
        Fecha: new Date().toLocaleString()
      })
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && (json.success === 'true' || json.success === true || !json.error)) {
      if (box) {
        box.className = 'p-3 rounded-xl text-xs bg-emerald-500/15 border border-emerald-500/30 text-emerald-200';
        box.innerHTML = `Contraseña enviada a <strong>${escapeHtml(email)}</strong>. Revisa tu bandeja de entrada o Spam. <span class="text-slate-300">(Si es la primera vez que usas este correo, confirma el enlace de activación de FormSubmit que te llegará).</span>`;
      }
      showToast(`Correo enviado a ${email}`);
      return;
    }
  } catch (err) {}

  if (box) {
    const mailtoUrl = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent('Recuperación Panel Admin')}&body=${encodeURIComponent('Tu contraseña actual del Panel Administrativo es: ' + pass)}`;
    box.className = 'p-3 rounded-xl text-xs bg-amber-500/15 border border-amber-500/30 text-amber-200';
    box.innerHTML = `No se pudo enviar automáticamente desde este entorno. <a href="${mailtoUrl}" class="underline font-bold text-white">Haz clic aquí para enviártela por tu app de correo</a>.`;
  }
}

function handleAdminLogin(e) {
  e.preventDefault();
  const input = document.getElementById('admin-password-input').value;
  const savedPass = getEffectiveAdminPassword();
  if (input === savedPass) {
    sessionStorage.removeItem('astro_admin_manual_logout');
    STORE_STATE.isAdminAuthenticated = true;
    sessionStorage.setItem(STORE_STORAGE_KEYS.ADMIN_AUTH, 'true');
    document.getElementById('admin-password-input').value = '';
    const box = document.getElementById('admin-forgot-feedback');
    if (box) box.classList.add('hidden');
    renderAdminView();
    showToast('Bienvenido al Panel Administrativo');
  } else {
    showToast('Contraseña incorrecta', 'error');
  }
}

function logoutAdmin() {
  sessionStorage.setItem('astro_admin_manual_logout', '1');
  STORE_STATE.isAdminAuthenticated = false;
  sessionStorage.removeItem(STORE_STORAGE_KEYS.ADMIN_AUTH);
  switchView('public');
}

function renderAdminView(options = {}) {
  const preserveScroll = Boolean(options.preserveScroll);
  const preserveForms = Boolean(options.preserveForms);
  renderNavigationChrome('admin');
  document.getElementById('admin-login-box').classList.toggle('hidden', STORE_STATE.isAdminAuthenticated);
  document.getElementById('admin-dashboard-box').classList.toggle('hidden', !STORE_STATE.isAdminAuthenticated);
  if (!STORE_STATE.isAdminAuthenticated) {
    if (window.lucide) window.lucide.createIcons();
    return;
  }

  switchAdminTab(STORE_STATE.adminTab, !preserveScroll);
  renderAdminClassificationUI();
  if (!preserveForms) {
    renderAdminItemPlansCheckboxes();
    renderAdminItemAccountsSelector();
    renderAdminPrivateTagsChecklist();
    updateItemProfitPreview();
  }
  renderAdminCatalogList();
  renderAdminProjectsList();
  renderAdminJobsList();
  renderAdminPaymentReportsList();
  renderAdminReceivablesManager();
  renderAdminAccountsList();
  renderAdminPlansList();
  renderAdminCouponsList();
  renderAdminSponsorsList();
  renderAdminNotificationsCenter();
  renderAdminHeroBannersManager();
  if (!preserveForms) renderAdminCloudSettings();

  if (!preserveForms) {
    const c = STORE_STATE.config;
    document.getElementById('cfg-brand-name').value = c.brandName;
    document.getElementById('cfg-tagline').value = c.tagline;
    document.getElementById('cfg-wa-number').value = c.whatsappNumber;
    const emailEl = document.getElementById('cfg-admin-email');
    if (emailEl) emailEl.value = c.adminEmail || '';
    document.getElementById('cfg-currency').value = c.currencySymbol;
    document.getElementById('cfg-hero-greeting').value = c.heroGreeting;
    document.getElementById('cfg-hero-highlight').value = c.heroHighlight;
    document.getElementById('cfg-hero-subtitle').value = c.heroSubtitle;
    document.getElementById('cfg-welcome-msg').value = c.welcomeMessage;
    applyStoreThemePalette(c.themeColor || '#10B981');
  } else {
    applyStoreThemePalette(STORE_STATE.config?.themeColor || '#10B981');
  }
}

// --- Checkboxes de Planes de Pago por Producto en el Formulario Admin ---
function renderAdminItemPlansCheckboxes(selectedIds = null) {
  const container = document.getElementById('item-allowed-plans-container');
  if (!container) return;

  const activeIds = selectedIds || (STORE_STATE.editingItemId
    ? (STORE_STATE.catalog.find(i => i.id === STORE_STATE.editingItemId)?.allowedPlanIds || [])
    : [STORE_STATE.paymentPlans[0]?.id].filter(Boolean));

  if (!STORE_STATE.paymentPlans.length) {
    const existingNameEl = document.getElementById('chk-customer-name');
  const existingRefEl = document.getElementById('chk-reference');
  const existingPhoneEl = document.getElementById('chk-customer-phone');
  if (existingNameEl) STORE_STATE.checkoutCustomerName = existingNameEl.value;
  if (existingRefEl) STORE_STATE.checkoutReference = existingRefEl.value;
  if (existingPhoneEl) STORE_STATE.checkoutCustomerPhone = existingPhoneEl.value;

  container.innerHTML = `<span class="text-xs text-amber-300">Primero crea al menos un tipo de pago en Comprobantes y Cobros.</span>`;
    return;
  }

  container.innerHTML = STORE_STATE.paymentPlans.map(p => {
    const checked = activeIds.includes(p.id) ? 'checked' : '';
    return `
      <label class="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-sky-500 cursor-pointer text-xs text-slate-200 select-none">
        <input type="checkbox" name="item-allowed-plan" value="${p.id}" ${checked} class="accent-sky-500 w-4 h-4 rounded" />
        <span class="font-semibold">${escapeHtml(p.name)}</span>
      </label>
    `;
  }).join('');
}

// --- Selector de Pago Predeterminado y Cuentas Específicas por Producto / Contrato ---
function renderAdminItemAccountsSelector(selectedDefaultId = null, selectedAllowedIds = null) {
  const defSelect = document.getElementById('item-default-account');
  const allowedContainer = document.getElementById('item-allowed-accounts-container');
  if (!defSelect || !allowedContainer) return;

  const editingItem = STORE_STATE.editingItemId
    ? STORE_STATE.catalog.find(i => i.id === STORE_STATE.editingItemId)
    : null;

  const activeDefaultId = selectedDefaultId !== null
    ? selectedDefaultId
    : (editingItem?.defaultAccountId || '');
  const activeAllowedIds = selectedAllowedIds !== null
    ? selectedAllowedIds
    : (Array.isArray(editingItem?.allowedAccountIds) ? editingItem.allowedAccountIds : []);

  const availableAccounts = STORE_STATE.paymentAccounts.filter(a => a.visibility !== 'oculta' && a.active !== false);

  defSelect.innerHTML = `<option value="">-- Usar cuenta general predeterminada --</option>` +
    availableAccounts.map(a => {
      const label = a.alias ? `${a.alias} (${a.method} · ${a.bank})` : `${a.method} · ${a.bank} (${a.accountInfo})`;
      const sel = a.id === activeDefaultId ? 'selected' : '';
      return `<option value="${a.id}" ${sel}>${escapeHtml(label)}</option>`;
    }).join('');

  if (!availableAccounts.length) {
    allowedContainer.innerHTML = `<span class="text-xs text-amber-300">Registra tus cuentas o Pagos Móviles en Comprobantes y Cobros.</span>`;
    return;
  }

  allowedContainer.innerHTML = availableAccounts.map(a => {
    const checked = activeAllowedIds.includes(a.id) ? 'checked' : '';
    const isExclusive = a.visibility === 'exclusiva';
    const title = a.alias ? `${a.alias} (${a.method} · ${a.bank})` : `${a.method} · ${a.bank}`;
    return `
      <label class="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border ${isExclusive ? 'border-amber-500/40' : 'border-slate-700'} hover:border-emerald-500 cursor-pointer text-xs text-slate-200 select-none">
        <input type="checkbox" name="item-allowed-account" value="${a.id}" ${checked} class="accent-emerald-500 w-3.5 h-3.5 rounded" />
        <span class="font-semibold">${escapeHtml(title)}</span>
        ${isExclusive ? `<span class="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-bold">Exclusiva</span>` : ''}
      </label>
    `;
  }).join('');
}

// --- Admin Clasificación: Catálogos de Ventas y Categorías (Edición y Eliminación Inteligente) ---
function renderAdminClassificationUI() {
  const scList = document.getElementById('admin-sales-catalogs-list');
  const catList = document.getElementById('admin-categories-list');
  const itemScSel = document.getElementById('item-sales-catalog');
  const itemCatSel = document.getElementById('item-category');

  if (scList) {
    scList.innerHTML = STORE_STATE.salesCatalogs.map((sc, idx) => {
      const count = STORE_STATE.catalog.filter(i => i.salesCatalogId === sc.id).length;
      return `
        <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white">
          <span>${escapeHtml(sc.name)}</span>
          <span class="text-[10px] text-slate-400">(${count})</span>
          <button type="button" onclick="openClassificationModal('salesCatalog', ${idx}, 'edit')" title="Editar nombre" class="text-sky-400 hover:text-sky-300 font-bold px-1">✎</button>
          <button type="button" onclick="openClassificationModal('salesCatalog', ${idx}, 'delete')" title="Eliminar y reasignar" class="text-rose-400 hover:text-rose-300 font-bold px-0.5">&times;</button>
        </span>
      `;
    }).join('');
  }

  if (catList) {
    catList.innerHTML = STORE_STATE.categories.map((cat, idx) => {
      const count = STORE_STATE.catalog.filter(i => i.category === cat).length;
      return `
        <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white">
          <span>${escapeHtml(cat)}</span>
          <span class="text-[10px] text-slate-400">(${count})</span>
          <button type="button" onclick="openClassificationModal('category', ${idx}, 'edit')" title="Editar nombre" class="text-sky-400 hover:text-sky-300 font-bold px-1">✎</button>
          <button type="button" onclick="openClassificationModal('category', ${idx}, 'delete')" title="Eliminar y reasignar" class="text-rose-400 hover:text-rose-300 font-bold px-0.5">&times;</button>
        </span>
      `;
    }).join('');
  }

  if (itemScSel && document.activeElement !== itemScSel) {
    const prev = itemScSel.value;
    itemScSel.innerHTML = STORE_STATE.salesCatalogs.length
      ? STORE_STATE.salesCatalogs.map(sc => `<option value="${sc.id}">${escapeHtml(sc.name)}</option>`).join('')
      : `<option value="">-- Crea un catálogo de ventas arriba --</option>`;
    if (prev && STORE_STATE.salesCatalogs.some(sc => sc.id === prev)) itemScSel.value = prev;
  }

  if (itemCatSel && document.activeElement !== itemCatSel) {
    const prev = itemCatSel.value;
    itemCatSel.innerHTML = STORE_STATE.categories.length
      ? STORE_STATE.categories.map(cat => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`).join('')
      : `<option value="">-- Crea una categoría arriba --</option>`;
    if (prev && STORE_STATE.categories.includes(prev)) itemCatSel.value = prev;
  }
}

function closeClassificationModal() {
  const modal = document.getElementById('admin-classification-modal');
  if (modal) modal.classList.add('hidden');
  STORE_STATE.classificationModalState = null;
}

function openClassificationModal(kind, index, mode) {
  const isSc = kind === 'salesCatalog';
  const targetObj = isSc ? STORE_STATE.salesCatalogs[index] : null;
  const targetCat = !isSc ? STORE_STATE.categories[index] : null;
  if ((isSc && !targetObj) || (!isSc && !targetCat)) return;

  STORE_STATE.classificationModalState = {
    kind,
    mode,
    targetId: isSc ? targetObj.id : targetCat,
    targetName: isSc ? targetObj.name : targetCat
  };
  renderClassificationModalBody();
  document.getElementById('admin-classification-modal')?.classList.remove('hidden');
}

function renderClassificationModalBody() {
  const state = STORE_STATE.classificationModalState;
  const kickerEl = document.getElementById('cls-modal-kicker');
  const titleEl = document.getElementById('cls-modal-title');
  const bodyEl = document.getElementById('cls-modal-body');
  if (!state || !bodyEl) return;

  const isSc = state.kind === 'salesCatalog';
  const affectedItems = STORE_STATE.catalog.filter(i =>
    isSc ? i.salesCatalogId === state.targetId : i.category === state.targetName
  );

  if (state.mode === 'edit') {
    if (kickerEl) kickerEl.textContent = isSc ? 'Editar Catálogo de Ventas' : 'Editar Categoría';
    if (titleEl) titleEl.textContent = state.targetName;
    bodyEl.innerHTML = `
      <div class="p-3 rounded-2xl bg-slate-900 border border-slate-800 text-xs text-slate-300">
        Hay <strong class="text-sky-300">${affectedItems.length}</strong> producto(s)/servicio(s) asociados. Al guardar el nuevo nombre, todos se actualizarán automáticamente.
      </div>
      <div>
        <label class="block text-xs font-bold text-slate-300 mb-1.5">Nuevo nombre:</label>
        <input id="cls-edit-name-input" type="text" value="${escapeHtml(state.targetName)}" class="w-full bg-slate-900 text-white text-sm px-3.5 py-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-sky-400" />
      </div>
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" onclick="closeClassificationModal()" class="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold">Cancelar</button>
        <button type="button" onclick="confirmClassificationEdit()" class="px-5 py-2 rounded-xl bg-astro-gradient text-white text-xs font-extrabold">Guardar Cambio</button>
      </div>
    `;
    return;
  }

  // Modo 'delete': Reasignación inteligente si hay productos/servicios afectados
  if (kickerEl) kickerEl.textContent = isSc ? 'Eliminar Catálogo de Ventas' : 'Eliminar Categoría';
  if (titleEl) titleEl.textContent = `Eliminar "${state.targetName}"`;

  const otherSalesCatalogs = STORE_STATE.salesCatalogs.filter(sc => sc.id !== state.targetId);
  const otherCategories = STORE_STATE.categories.filter(cat => cat !== state.targetName);
  const primaryList = isSc ? otherSalesCatalogs : otherCategories;
  const needsPrimary = affectedItems.length > 0 || (isSc ? STORE_STATE.salesCatalogs.length <= 1 : STORE_STATE.categories.length <= 1);

  bodyEl.innerHTML = `
    ${affectedItems.length > 0 ? `
      <div class="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/35 space-y-2">
        <div class="text-xs font-extrabold text-amber-300">
          ${affectedItems.length} producto(s)/servicio(s) quedarán sin ${isSc ? 'catálogo' : 'categoría'}:
        </div>
        <div class="max-h-36 overflow-y-auto space-y-1.5 pr-1">
          ${affectedItems.map(it => `
            <div class="px-2.5 py-1.5 rounded-xl bg-slate-950/90 border border-slate-800 flex items-center justify-between gap-2 text-xs">
              <span class="font-bold text-white truncate">${escapeHtml(it.name)}</span>
              <span class="text-[10px] text-slate-400 shrink-0">${escapeHtml(it.type)} · ${escapeHtml(it.category)}</span>
            </div>
          `).join('')}
        </div>
      </div>
    ` : `
      <div class="p-3 rounded-2xl bg-slate-900 border border-slate-800 text-xs text-slate-300">
        No hay productos ni servicios vinculados a "${escapeHtml(state.targetName)}".
        ${!primaryList.length ? '<div class="text-amber-300 font-semibold mt-1">Debes agregar otro antes de eliminar el único existente.</div>' : ''}
      </div>
    `}

    ${needsPrimary ? `
      <div class="space-y-3 p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800">
        <div>
          <label class="block text-xs font-bold text-sky-300 mb-1">
            ${isSc ? 'Reasignar productos al Catálogo de Ventas *' : 'Reasignar productos a la Categoría *'}
          </label>
          <select id="cls-reassign-primary" class="w-full bg-slate-950 text-white text-xs px-3 py-2.5 rounded-xl border border-slate-700">
            ${isSc
              ? (otherSalesCatalogs.length
                  ? otherSalesCatalogs.map(sc => `<option value="${sc.id}">${escapeHtml(sc.name)}</option>`).join('')
                  : `<option value="">-- Crea un nuevo catálogo abajo --</option>`)
              : (otherCategories.length
                  ? otherCategories.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')
                  : `<option value="">-- Crea una nueva categoría abajo --</option>`)}
          </select>
        </div>

        ${affectedItems.length > 0 ? `
          <div>
            <label class="block text-[11px] font-bold text-slate-300 mb-1">
              ${isSc ? 'También cambiar su Categoría (opcional):' : 'También cambiar su Catálogo de Ventas (opcional):'}
            </label>
            <select id="cls-reassign-secondary" class="w-full bg-slate-950 text-white text-xs px-3 py-2 rounded-xl border border-slate-700">
              <option value="">-- Mantener el actual de cada producto --</option>
              ${isSc
                ? STORE_STATE.categories.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')
                : STORE_STATE.salesCatalogs.map(sc => `<option value="${sc.id}">${escapeHtml(sc.name)}</option>`).join('')}
            </select>
          </div>
        ` : ''}

        <div class="pt-2 border-t border-slate-800 space-y-2">
          <div class="text-[11px] font-bold text-emerald-300">O agrega uno nuevo aquí mismo para reasignar:</div>
          <div class="flex flex-col sm:flex-row gap-2">
            <input id="cls-inline-sc-input" type="text" placeholder="Nuevo catálogo de ventas..." class="flex-1 bg-slate-950 text-white text-xs px-3 py-2 rounded-xl border border-slate-700" />
            <button type="button" onclick="addClassificationInlineFromModal('salesCatalog')" class="px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shrink-0">+ Agregar Catálogo</button>
          </div>
          <div class="flex flex-col sm:flex-row gap-2">
            <input id="cls-inline-cat-input" type="text" placeholder="Nueva categoría..." class="flex-1 bg-slate-950 text-white text-xs px-3 py-2 rounded-xl border border-slate-700" />
            <button type="button" onclick="addClassificationInlineFromModal('category')" class="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold shrink-0">+ Agregar Categoría</button>
          </div>
        </div>
      </div>
    ` : ''}

    <div class="flex justify-end gap-2 pt-2">
      <button type="button" onclick="closeClassificationModal()" class="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold">Cancelar</button>
      <button type="button" onclick="confirmClassificationDelete()" class="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold">
        ${affectedItems.length > 0 ? 'Eliminar y Reasignar' : 'Confirmar Eliminación'}
      </button>
    </div>
  `;
}

function addClassificationInlineFromModal(inlineKind) {
  const state = STORE_STATE.classificationModalState;
  if (!state) return;

  if (inlineKind === 'salesCatalog') {
    const inp = document.getElementById('cls-inline-sc-input');
    const name = inp ? inp.value.trim() : '';
    if (!name) return;
    if (STORE_STATE.salesCatalogs.some(sc => sc.name.toLowerCase() === name.toLowerCase())) {
      showToast('Ese catálogo ya existe', 'error');
      return;
    }
    const created = { id: 'cat-' + Date.now(), name, description: '' };
    STORE_STATE.salesCatalogs.push(created);
    saveToStorage(STORE_STORAGE_KEYS.SALES_CATALOGS, STORE_STATE.salesCatalogs);
    renderAdminClassificationUI();
    renderClassificationModalBody();
    const pri = document.getElementById('cls-reassign-primary');
    const sec = document.getElementById('cls-reassign-secondary');
    if (state.kind === 'salesCatalog' && pri) pri.value = created.id;
    else if (state.kind === 'category' && sec) sec.value = created.id;
    showToast(`Catálogo "${name}" agregado`);
  } else {
    const inp = document.getElementById('cls-inline-cat-input');
    const name = inp ? inp.value.trim() : '';
    if (!name) return;
    if (STORE_STATE.categories.some(c => c.toLowerCase() === name.toLowerCase())) {
      showToast('Esa categoría ya existe', 'error');
      return;
    }
    STORE_STATE.categories.push(name);
    saveToStorage(STORE_STORAGE_KEYS.CATEGORIES, STORE_STATE.categories);
    renderAdminClassificationUI();
    renderClassificationModalBody();
    const pri = document.getElementById('cls-reassign-primary');
    const sec = document.getElementById('cls-reassign-secondary');
    if (state.kind === 'category' && pri) pri.value = name;
    else if (state.kind === 'salesCatalog' && sec) sec.value = name;
    showToast(`Categoría "${name}" agregada`);
  }
}

function confirmClassificationEdit() {
  const state = STORE_STATE.classificationModalState;
  if (!state) return;
  const newName = (document.getElementById('cls-edit-name-input')?.value || '').trim();
  if (!newName) {
    showToast('Ingresa un nombre válido', 'error');
    return;
  }

  if (state.kind === 'salesCatalog') {
    const sc = STORE_STATE.salesCatalogs.find(x => x.id === state.targetId);
    if (!sc) return;
    sc.name = newName;
    saveToStorage(STORE_STORAGE_KEYS.SALES_CATALOGS, STORE_STATE.salesCatalogs);
  } else {
    const oldName = state.targetName;
    if (oldName !== newName && STORE_STATE.categories.some(c => c.toLowerCase() === newName.toLowerCase())) {
      showToast('Ya existe otra categoría con ese nombre', 'error');
      return;
    }
    STORE_STATE.categories = STORE_STATE.categories.map(c => (c === oldName ? newName : c));
    STORE_STATE.catalog = STORE_STATE.catalog.map(item =>
      item.category === oldName ? { ...item, category: newName } : item
    );
    STORE_STATE.coupons = STORE_STATE.coupons.map(cp => {
      if (cp.scopeType === 'categories' && Array.isArray(cp.scopeValues)) {
        return { ...cp, scopeValues: Array.from(new Set(cp.scopeValues.map(v => (v === oldName ? newName : v)))) };
      }
      return cp;
    });
    if (STORE_STATE.filterCategory === oldName) STORE_STATE.filterCategory = newName;
    if (MOBILE_HOME_CAT_FILTER === oldName) MOBILE_HOME_CAT_FILTER = newName;
    saveToStorage(STORE_STORAGE_KEYS.CATEGORIES, STORE_STATE.categories);
    saveToStorage(STORE_STORAGE_KEYS.CATALOG, STORE_STATE.catalog);
    saveToStorage(STORE_STORAGE_KEYS.COUPONS, STORE_STATE.coupons);
  }

  closeClassificationModal();
  renderAdminClassificationUI();
  renderAdminCatalogList();
  renderAdminCouponsList();
  showToast('Nombre actualizado en el catálogo y productos');
}

function confirmClassificationDelete() {
  const state = STORE_STATE.classificationModalState;
  if (!state) return;
  const isSc = state.kind === 'salesCatalog';
  const affectedItems = STORE_STATE.catalog.filter(i =>
    isSc ? i.salesCatalogId === state.targetId : i.category === state.targetName
  );
  const remainingCount = isSc
    ? STORE_STATE.salesCatalogs.filter(sc => sc.id !== state.targetId).length
    : STORE_STATE.categories.filter(c => c !== state.targetName).length;

  const primaryVal = document.getElementById('cls-reassign-primary')?.value || '';
  const secondaryVal = document.getElementById('cls-reassign-secondary')?.value || '';

  if (remainingCount === 0 || (affectedItems.length > 0 && !primaryVal)) {
    showToast(`Selecciona o agrega ${isSc ? 'un nuevo catálogo' : 'una nueva categoría'} para reasignar antes de eliminar`, 'error');
    return;
  }

  if (isSc) {
    if (affectedItems.length > 0) {
      STORE_STATE.catalog = STORE_STATE.catalog.map(item => {
        if (item.salesCatalogId !== state.targetId) return item;
        return {
          ...item,
          salesCatalogId: primaryVal,
          category: secondaryVal || item.category
        };
      });
      saveToStorage(STORE_STORAGE_KEYS.CATALOG, STORE_STATE.catalog);
    }
    STORE_STATE.salesCatalogs = STORE_STATE.salesCatalogs.filter(c => c.id !== state.targetId);
    if (STORE_STATE.filterSalesCatalog === state.targetId) STORE_STATE.filterSalesCatalog = 'todos';
    saveToStorage(STORE_STORAGE_KEYS.SALES_CATALOGS, STORE_STATE.salesCatalogs);
  } else {
    const oldName = state.targetName;
    if (affectedItems.length > 0) {
      STORE_STATE.catalog = STORE_STATE.catalog.map(item => {
        if (item.category !== oldName) return item;
        return {
          ...item,
          category: primaryVal,
          salesCatalogId: secondaryVal || item.salesCatalogId
        };
      });
      STORE_STATE.coupons = STORE_STATE.coupons.map(cp => {
        if (cp.scopeType === 'categories' && Array.isArray(cp.scopeValues)) {
          return { ...cp, scopeValues: Array.from(new Set(cp.scopeValues.map(v => (v === oldName ? primaryVal : v)))) };
        }
        return cp;
      });
      saveToStorage(STORE_STORAGE_KEYS.CATALOG, STORE_STATE.catalog);
      saveToStorage(STORE_STORAGE_KEYS.COUPONS, STORE_STATE.coupons);
    }
    STORE_STATE.categories = STORE_STATE.categories.filter(c => c !== oldName);
    if (STORE_STATE.filterCategory === oldName) STORE_STATE.filterCategory = 'todas';
    if (MOBILE_HOME_CAT_FILTER === oldName) MOBILE_HOME_CAT_FILTER = 'todas';
    saveToStorage(STORE_STORAGE_KEYS.CATEGORIES, STORE_STATE.categories);
  }

  closeClassificationModal();
  renderAdminClassificationUI();
  renderAdminCatalogList();
  renderAdminCouponsList();
  showToast(affectedItems.length > 0 ? 'Eliminado y productos reasignados correctamente' : 'Eliminado correctamente');
}

function handleAddSalesCatalog(e) {
  e.preventDefault();
  const input = document.getElementById('new-sales-catalog-name');
  const name = input.value.trim();
  if (!name) return;
  STORE_STATE.salesCatalogs.push({ id: 'cat-' + Date.now(), name, description: '' });
  saveToStorage(STORE_STORAGE_KEYS.SALES_CATALOGS, STORE_STATE.salesCatalogs);
  input.value = '';
  renderAdminClassificationUI();
  showToast('Catálogo de ventas agregado');
}

function deleteSalesCatalog(id) {
  const idx = STORE_STATE.salesCatalogs.findIndex(c => c.id === id);
  if (idx !== -1) openClassificationModal('salesCatalog', idx, 'delete');
}

function handleAddCategory(e) {
  e.preventDefault();
  const input = document.getElementById('new-category-name');
  const name = input.value.trim();
  if (!name || STORE_STATE.categories.includes(name)) return;
  STORE_STATE.categories.push(name);
  saveToStorage(STORE_STORAGE_KEYS.CATEGORIES, STORE_STATE.categories);
  input.value = '';
  renderAdminClassificationUI();
  showToast('Categoría agregada');
}

function deleteCategory(name) {
  const idx = STORE_STATE.categories.indexOf(name);
  if (idx !== -1) openClassificationModal('category', idx, 'delete');
}

function renderAdminCatalogList() {
  const el = document.getElementById('admin-catalog-list');
  if (!el) return;
  el.innerHTML = STORE_STATE.catalog.map(item => {
    const planNames = (item.allowedPlanIds || [])
      .map(pid => STORE_STATE.paymentPlans.find(p => p.id === pid)?.name)
      .filter(Boolean);
    const defaultAcc = item.defaultAccountId
      ? STORE_STATE.paymentAccounts.find(a => a.id === item.defaultAccountId)
      : null;
    const specificAccNames = (item.allowedAccountIds || [])
      .map(aid => {
        const acc = STORE_STATE.paymentAccounts.find(a => a.id === aid);
        return acc ? (acc.alias || `${acc.method} ${acc.bank}`) : null;
      })
      .filter(Boolean);
    const priced = hasFixedPrice(item);
    const hasCost = item.costPrice !== null && item.costPrice !== undefined && Number.isFinite(Number(item.costPrice));
    const profit = (priced && hasCost) ? (Number(item.price) - Number(item.costPrice)) : null;
    const modeLabel = formatPurchaseModeLabel(item.purchaseMode, item.purchaseDetail);

    return `
      <div class="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase ${item.type === 'servicio' ? 'bg-indigo-500/20 text-indigo-300' : 'bg-sky-500/20 text-sky-300'}">${item.type}</span>
            <span class="font-bold text-white text-sm">${escapeHtml(item.name)}</span>
            ${priced
              ? `<span class="text-emerald-400 font-extrabold text-sm">${escapeHtml(STORE_STATE.config.currencySymbol)}${Number(item.price).toFixed(2)}</span>`
              : `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">A consultar / Cotizar</span>`}
            ${hasCost ? `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-amber-300 border border-amber-500/30">Costo: ${escapeHtml(STORE_STATE.config.currencySymbol)}${Number(item.costPrice).toFixed(2)}</span>` : ''}
            ${profit !== null ? `<span class="px-2 py-0.5 rounded text-[10px] font-bold ${profit >= 0 ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'}">Ganancia: ${profit >= 0 ? '+' : '-'}${escapeHtml(STORE_STATE.config.currencySymbol)}${Math.abs(profit).toFixed(2)}</span>` : ''}
            ${item.costSource ? `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/15 text-sky-300 border border-sky-500/25">Origen: ${escapeHtml(item.costSource)}</span>` : ''}
            ${modeLabel ? `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/20 text-purple-200 border border-purple-500/30">${escapeHtml(modeLabel)}</span>` : ''}
            ${item.quoteWithPrice && priced ? `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">Cotizar con Precio (WhatsApp)</span>` : ''}
            ${item.privateLinkOnly ? `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">Solo Enlace Cliente</span>` : ''}
            ${Array.isArray(item.privateTags) && item.privateTags.length ? item.privateTags.map(t => `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">🔒 ${escapeHtml(t)}</span>`).join('') : ''}
          </div>
          <p class="text-xs text-slate-400 mt-0.5">${escapeHtml(getSalesCatalogName(item.salesCatalogId))} · ${escapeHtml(item.category)} · ${escapeHtml(item.description)}</p>
          ${item.details ? `<p class="text-[11px] text-slate-300 bg-slate-950/80 border border-slate-800 rounded-xl p-2 mt-1.5 whitespace-pre-line">${escapeHtml(item.details)}</p>` : ''}
          <div class="flex flex-wrap gap-1.5 mt-1.5">
            ${priced && !item.quoteWithPrice
              ? planNames.map(n => `<span class="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 text-[10px] font-semibold">${escapeHtml(n)}</span>`).join('')
              : `<span class="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[10px] font-semibold">Cotización / Info vía WhatsApp</span>`}
            ${defaultAcc ? `<span class="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold">Pago predeterminado: ${escapeHtml(defaultAcc.alias || `${defaultAcc.method} ${defaultAcc.bank}`)}</span>` : ''}
            ${specificAccNames.length ? `<span class="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-semibold">Cuentas asignadas: ${escapeHtml(specificAccNames.join(', '))}</span>` : ''}
          </div>
        </div>
        <div class="flex flex-wrap gap-2 shrink-0">
          <button onclick="shareCatalogItemLink('${item.id}')" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30">Compartir Link</button>
          <button onclick="editCatalogItem('${item.id}')" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-sky-300">Editar</button>
          <button onclick="deleteCatalogItem('${item.id}')" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/15 text-rose-300">Eliminar</button>
        </div>
      </div>
    `;
  }).join('');
}

function getPublicItemShareUrl(itemId) {
  const base = (typeof window !== 'undefined' && window.location && window.location.origin.startsWith('http'))
    ? `${window.location.origin}/`
    : 'https://creative-store.mm913346.workers.dev/';
  return `${base}?item=${encodeURIComponent(itemId)}`;
}

async function copyShareItemUrl(url) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(url);
      showToast('Enlace del producto copiado al portapapeles');
      return;
    }
  } catch (e) {}
  const inp = document.getElementById('share-item-url-input');
  if (inp) {
    inp.select();
    try { document.execCommand('copy'); } catch (e) {}
  }
  showToast('Enlace listo para compartir');
}

async function shareCatalogItemLink(itemId) {
  const item = STORE_STATE.catalog.find(i => i.id === itemId);
  if (!item) return;
  const cfg = STORE_STATE.config;
  const url = getPublicItemShareUrl(item.id);
  const priced = hasFixedPrice(item);
  const sym = cfg.currencySymbol || '$';
  const priceTxt = priced ? `${sym}${Number(item.price).toFixed(2)}` : 'A consultar';
  const waMsg = `Hola! Aquí tienes el enlace directo de *${item.name}* (${priceTxt}):\n${url}`;
  const waHref = `https://wa.me/?text=${encodeURIComponent(waMsg)}`;

  if (navigator.clipboard && navigator.clipboard.writeText) {
    try { await navigator.clipboard.writeText(url); } catch (e) {}
  }

  const kickerEl = document.getElementById('cls-modal-kicker');
  const titleEl = document.getElementById('cls-modal-title');
  const bodyEl = document.getElementById('cls-modal-body');
  if (kickerEl) kickerEl.textContent = item.privateLinkOnly ? 'Producto Exclusivo para Cliente' : 'Compartir Producto / Servicio';
  if (titleEl) titleEl.textContent = item.name;
  if (bodyEl) {
    bodyEl.innerHTML = `
      <div class="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-1.5 text-xs">
        <div class="flex items-center justify-between gap-2">
          <span class="text-slate-400">Precio configurado:</span>
          <strong class="text-emerald-400 text-sm">${escapeHtml(priceTxt)}</strong>
        </div>
        <p class="text-[11px] text-slate-400">
          ${item.privateLinkOnly
            ? 'Este producto está oculto del catálogo público y solo es visible para quien abra este enlace.'
            : 'Quien abra este enlace irá directamente a la ficha y pasarela/WhatsApp de este artículo.'}
        </p>
      </div>
      <div class="space-y-1.5">
        <label class="block text-xs font-bold text-slate-300">Enlace directo (ya copiado si tu navegador lo permite):</label>
        <div class="flex gap-2">
          <input id="share-item-url-input" type="text" readonly value="${escapeHtml(url)}" onclick="this.select()" class="flex-1 bg-slate-900 text-sky-300 font-mono text-xs px-3 py-2.5 rounded-xl border border-slate-700" />
          <button type="button" onclick="copyShareItemUrl('${escapeHtml(url)}')" class="px-3.5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shrink-0">Copiar</button>
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
        <a href="${waHref}" target="_blank" rel="noopener" class="py-2.5 px-4 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-slate-950 text-xs font-extrabold text-center">
          Enviar Link por WhatsApp
        </a>
        ${typeof navigator.share === 'function' ? `
          <button type="button" onclick="navigator.share({ title: '${escapeHtml(item.name)}', text: 'Mira este producto en Creative Store:', url: '${escapeHtml(url)}' }).catch(()=>{})" class="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-700">
            Compartir con App del Teléfono
          </button>
        ` : `
          <button type="button" onclick="closeClassificationModal()" class="py-2.5 px-4 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold">Cerrar</button>
        `}
      </div>
    `;
  }
  document.getElementById('admin-classification-modal')?.classList.remove('hidden');
}

function handleSaveCatalogItem(e) {
  e.preventDefault();
  const priceInput = document.getElementById('item-price');
  const priceOnRequestCb = document.getElementById('item-price-on-request');
  const quoteWithPriceCb = document.getElementById('item-quote-with-price');
  const privateLinkOnlyCb = document.getElementById('item-private-link-only');
  const rawPrice = priceInput ? priceInput.value.trim() : '';
  const priceOnRequest = Boolean((priceOnRequestCb && priceOnRequestCb.checked) || rawPrice === '');
  const parsedPrice = priceOnRequest ? null : (Number.isFinite(parseFloat(rawPrice)) ? parseFloat(rawPrice) : null);
  const quoteWithPrice = Boolean(quoteWithPriceCb && quoteWithPriceCb.checked && !priceOnRequest && parsedPrice !== null);
  const privateLinkOnly = Boolean(privateLinkOnlyCb && privateLinkOnlyCb.checked);

  const checkedPlans = Array.from(document.querySelectorAll('input[name="item-allowed-plan"]:checked')).map(cb => cb.value);
  if (!priceOnRequest && !quoteWithPrice && !checkedPlans.length) {
    showToast('Marca al menos un tipo de pago, activa "Cotizar con precio" o deja el precio vacío', 'error');
    return;
  }

  const defaultAccountId = document.getElementById('item-default-account')?.value || '';
  const checkedAccounts = Array.from(document.querySelectorAll('input[name="item-allowed-account"]:checked')).map(cb => cb.value);
  if (defaultAccountId && !checkedAccounts.includes(defaultAccountId) && checkedAccounts.length > 0) {
    checkedAccounts.unshift(defaultAccountId);
  }

  const pendingImgInput = document.getElementById('item-image-url-input');
  if (pendingImgInput && pendingImgInput.value.trim()) {
    STORE_STATE.draftItemImages.push(normalizeExternalImageUrl(pendingImgInput.value.trim()));
    pendingImgInput.value = '';
  }

  const checkedPrivateTags = Array.from(document.querySelectorAll('input[name="item-private-tag"]:checked')).map(cb => cb.value.trim());
  const customPrivateTags = (document.getElementById('item-private-tags-custom')?.value || '')
    .split(',')
    .map(t => t.trim())
    .filter(Boolean);
  if (customPrivateTags.length) {
    const existingPresets = Array.isArray(STORE_STATE.config?.privateTagPresets) ? STORE_STATE.config.privateTagPresets : [];
    savePrivateTagPresets([...existingPresets, ...customPrivateTags]);
  }
  const privateTags = Array.from(new Set([...checkedPrivateTags, ...customPrivateTags]));

  const rawCostStr = (document.getElementById('item-cost-price')?.value || '').trim();
  const costPrice = (rawCostStr !== '' && Number.isFinite(parseFloat(rawCostStr))) ? parseFloat(rawCostStr) : null;
  const costSource = (document.getElementById('item-source-label')?.value || '').trim();

  const data = {
    name: document.getElementById('item-name').value.trim(),
    salesCatalogId: document.getElementById('item-sales-catalog').value,
    type: document.getElementById('item-type').value,
    price: parsedPrice,
    costPrice,
    costSource,
    priceOnRequest: priceOnRequest || parsedPrice === null,
    quoteWithPrice,
    privateLinkOnly,
    purchaseMode: document.getElementById('item-purchase-mode')?.value || 'unidad',
    purchaseDetail: document.getElementById('item-purchase-detail')?.value.trim() || '',
    category: document.getElementById('item-category').value,
    badge: document.getElementById('item-badge').value.trim(),
    icon: document.getElementById('item-icon').value,
    description: document.getElementById('item-description').value.trim(),
    details: document.getElementById('item-details').value.trim(),
    images: [...STORE_STATE.draftItemImages],
    allowedPlanIds: checkedPlans,
    defaultAccountId,
    allowedAccountIds: checkedAccounts,
    privateTags
  };

  if (STORE_STATE.editingItemId) {
    const idx = STORE_STATE.catalog.findIndex(i => i.id === STORE_STATE.editingItemId);
    if (idx !== -1) STORE_STATE.catalog[idx] = { ...STORE_STATE.catalog[idx], ...data };
  } else {
    STORE_STATE.catalog.unshift({ id: 'item-' + Date.now(), ...data });
  }
  saveToStorage(STORE_STORAGE_KEYS.CATALOG, STORE_STATE.catalog);
  cancelEditCatalogItem();
  renderAdminCatalogList();
  showToast('Catálogo actualizado');
}

function editCatalogItem(id) {
  const item = STORE_STATE.catalog.find(i => i.id === id);
  if (!item) return;
  STORE_STATE.editingItemId = id;
  document.getElementById('admin-item-form-title').textContent = 'Editar Producto o Servicio';
  document.getElementById('admin-item-cancel-edit').classList.remove('hidden');
  document.getElementById('item-name').value = item.name;
  document.getElementById('item-sales-catalog').value = item.salesCatalogId || STORE_STATE.salesCatalogs[0]?.id;
  document.getElementById('item-type').value = item.type;

  const priced = hasFixedPrice(item);
  const priceInput = document.getElementById('item-price');
  const priceCb = document.getElementById('item-price-on-request');
  const quoteCb = document.getElementById('item-quote-with-price');
  const privLinkCb = document.getElementById('item-private-link-only');
  if (priceInput) {
    priceInput.value = priced ? item.price : '';
    priceInput.disabled = !priced;
    priceInput.classList.toggle('opacity-50', !priced);
  }
  if (priceCb) priceCb.checked = !priced;
  if (quoteCb) quoteCb.checked = Boolean(priced && item.quoteWithPrice);
  if (privLinkCb) privLinkCb.checked = Boolean(item.privateLinkOnly);

  const modeEl = document.getElementById('item-purchase-mode');
  const detailEl = document.getElementById('item-purchase-detail');
  if (modeEl) modeEl.value = item.purchaseMode || 'unidad';
  if (detailEl) detailEl.value = item.purchaseDetail || '';
  updatePurchaseDetailPlaceholder('item');

  document.getElementById('item-category').value = item.category;
  document.getElementById('item-badge').value = item.badge || '';
  document.getElementById('item-icon').value = item.icon || 'shopping-bag';
  document.getElementById('item-description').value = item.description;
  document.getElementById('item-details').value = item.details || '';
  STORE_STATE.draftItemImages = Array.isArray(item.images) ? [...item.images] : [];
  renderDraftImagesPreview('item');
  renderAdminItemPlansCheckboxes(item.allowedPlanIds || []);
  renderAdminItemAccountsSelector(item.defaultAccountId || '', item.allowedAccountIds || []);

  const costInput = document.getElementById('item-cost-price');
  const sourceInput = document.getElementById('item-source-label');
  if (costInput) costInput.value = (item.costPrice !== null && item.costPrice !== undefined) ? item.costPrice : '';
  if (sourceInput) sourceInput.value = item.costSource || '';
  updateItemProfitPreview();

  const pTags = Array.isArray(item.privateTags) ? item.privateTags : [];
  renderAdminPrivateTagsChecklist(pTags);
  const customTagEl = document.getElementById('item-private-tags-custom');
  if (customTagEl) customTagEl.value = '';

  scrollToCardForm('admin-item-form-card');
}

function cancelEditCatalogItem() {
  STORE_STATE.editingItemId = null;
  STORE_STATE.draftItemImages = [];
  document.getElementById('admin-item-form-title').textContent = '3. Agregar Producto o Servicio';
  document.getElementById('admin-item-cancel-edit').classList.add('hidden');
  ['item-name', 'item-price', 'item-cost-price', 'item-source-label', 'item-purchase-detail', 'item-badge', 'item-description', 'item-details'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const priceInput = document.getElementById('item-price');
  const priceCb = document.getElementById('item-price-on-request');
  const quoteCb = document.getElementById('item-quote-with-price');
  const privLinkCb = document.getElementById('item-private-link-only');
  if (priceInput) { priceInput.disabled = false; priceInput.classList.remove('opacity-50'); }
  if (priceCb) priceCb.checked = false;
  if (quoteCb) quoteCb.checked = false;
  if (privLinkCb) privLinkCb.checked = false;
  updateItemProfitPreview();
  const modeEl = document.getElementById('item-purchase-mode');
  if (modeEl) modeEl.value = 'unidad';
  updatePurchaseDetailPlaceholder('item');
  renderDraftImagesPreview('item');
  renderAdminItemPlansCheckboxes();
  renderAdminItemAccountsSelector('', []);
  renderAdminPrivateTagsChecklist([]);
  const customTagEl = document.getElementById('item-private-tags-custom');
  if (customTagEl) customTagEl.value = '';
}

function deleteCatalogItem(id) {
  STORE_STATE.catalog = STORE_STATE.catalog.filter(i => i.id !== id);
  saveToStorage(STORE_STORAGE_KEYS.CATALOG, STORE_STATE.catalog);
  renderAdminCatalogList();
  showToast('Eliminado del catálogo');
}

// --- Admin Pasarela: Cuentas ---
function renderAdminAccountsList() {
  const el = document.getElementById('admin-accounts-list');
  if (!el) return;
  if (!STORE_STATE.paymentAccounts.length) {
    el.innerHTML = `<p class="text-xs text-slate-400">No hay cuentas o Pagos Móviles registrados.</p>`;
    return;
  }
  el.innerHTML = STORE_STATE.paymentAccounts.map(a => {
    const vis = a.visibility || (a.active === false ? 'oculta' : 'general');
    const visBadge = vis === 'general'
      ? { label: 'Cobro General', cls: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' }
      : vis === 'exclusiva'
      ? { label: 'Exclusiva (Contratos / Asignados)', cls: 'bg-amber-500/20 text-amber-300 border border-amber-500/30' }
      : { label: 'Oculta / Inactiva', cls: 'bg-slate-800 text-slate-400 border border-slate-700' };

    return `
      <div class="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div class="text-xs space-y-0.5">
          <div class="flex items-center gap-2 flex-wrap">
            ${a.alias ? `<span class="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-bold text-[10px]">${escapeHtml(a.alias)}</span>` : ''}
            <span class="font-bold text-white">${escapeHtml(a.method)} · <span class="text-emerald-400">${escapeHtml(a.bank)}</span></span>
            <span class="px-2 py-0.5 rounded text-[10px] font-bold ${visBadge.cls}">${visBadge.label}</span>
          </div>
          <div class="text-slate-400">${escapeHtml(a.accountInfo)} | ${escapeHtml(a.holder)}${a.instructions ? ` · <span class="italic text-slate-500">${escapeHtml(a.instructions)}</span>` : ''}</div>
        </div>
        <div class="flex gap-2 shrink-0 flex-wrap">
          <button onclick="toggleAccountActive('${a.id}')" title="Cambiar visibilidad (Cobro General -> Exclusiva Contratos -> Oculta)" class="px-2.5 py-1 rounded-lg text-[11px] font-bold ${visBadge.cls}">Cambiar Visibilidad</button>
          <button onclick="editPaymentAccount('${a.id}')" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-800 text-sky-300">Editar</button>
          <button onclick="deletePaymentAccount('${a.id}')" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-rose-500/15 text-rose-300">Eliminar</button>
        </div>
      </div>
    `;
  }).join('');
}

function handleSavePaymentAccount(e) {
  e.preventDefault();
  const vis = document.getElementById('acc-visibility')?.value || 'general';
  const data = {
    alias: document.getElementById('acc-alias')?.value.trim() || '',
    method: document.getElementById('acc-method').value.trim(),
    bank: document.getElementById('acc-bank').value.trim(),
    accountInfo: document.getElementById('acc-info').value.trim(),
    holder: document.getElementById('acc-holder').value.trim(),
    instructions: document.getElementById('acc-instructions').value.trim(),
    visibility: vis,
    active: vis !== 'oculta'
  };
  if (STORE_STATE.editingAccountId) {
    const idx = STORE_STATE.paymentAccounts.findIndex(a => a.id === STORE_STATE.editingAccountId);
    if (idx !== -1) STORE_STATE.paymentAccounts[idx] = { ...STORE_STATE.paymentAccounts[idx], ...data };
  } else {
    STORE_STATE.paymentAccounts.push({ id: 'acc-' + Date.now(), ...data });
  }
  saveToStorage(STORE_STORAGE_KEYS.PAYMENT_ACCOUNTS, STORE_STATE.paymentAccounts);
  cancelEditAccount();
  renderAdminAccountsList();
  renderAdminItemAccountsSelector();
  showToast('Cuenta guardada');
}

function editPaymentAccount(id) {
  const a = STORE_STATE.paymentAccounts.find(x => x.id === id);
  if (!a) return;
  STORE_STATE.editingAccountId = id;
  document.getElementById('admin-acc-cancel-edit').classList.remove('hidden');
  if (document.getElementById('acc-alias')) document.getElementById('acc-alias').value = a.alias || '';
  document.getElementById('acc-method').value = a.method;
  document.getElementById('acc-bank').value = a.bank;
  document.getElementById('acc-info').value = a.accountInfo;
  document.getElementById('acc-holder').value = a.holder;
  if (document.getElementById('acc-visibility')) {
    document.getElementById('acc-visibility').value = a.visibility || (a.active === false ? 'oculta' : 'general');
  }
  document.getElementById('acc-instructions').value = a.instructions || '';
}

function cancelEditAccount() {
  STORE_STATE.editingAccountId = null;
  document.getElementById('admin-acc-cancel-edit').classList.add('hidden');
  ['acc-alias', 'acc-method', 'acc-bank', 'acc-info', 'acc-holder', 'acc-instructions'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  if (document.getElementById('acc-visibility')) document.getElementById('acc-visibility').value = 'general';
}

function toggleAccountActive(id) {
  const a = STORE_STATE.paymentAccounts.find(x => x.id === id);
  if (!a) return;
  const currentVis = a.visibility || (a.active === false ? 'oculta' : 'general');
  const nextVis = currentVis === 'general' ? 'exclusiva' : (currentVis === 'exclusiva' ? 'oculta' : 'general');
  a.visibility = nextVis;
  a.active = nextVis !== 'oculta';
  saveToStorage(STORE_STORAGE_KEYS.PAYMENT_ACCOUNTS, STORE_STATE.paymentAccounts);
  renderAdminAccountsList();
  renderAdminItemAccountsSelector();
}

function deletePaymentAccount(id) {
  STORE_STATE.paymentAccounts = STORE_STATE.paymentAccounts.filter(x => x.id !== id);
  saveToStorage(STORE_STORAGE_KEYS.PAYMENT_ACCOUNTS, STORE_STATE.paymentAccounts);
  renderAdminAccountsList();
  renderAdminItemAccountsSelector();
}

// --- Admin Pasarela: Tipos de Pago ---
function renderAdminPlansList() {
  const el = document.getElementById('admin-plans-list');
  if (!el) return;
  el.innerHTML = STORE_STATE.paymentPlans.map(p => `
    <div class="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div class="text-xs">
        <div class="font-bold text-white">${escapeHtml(p.name)} <span class="text-sky-400">(${p.mode} · ${p.initialPercent}%${p.deadlineDays > 0 ? ` · ${p.deadlineDays} días` : ''})</span></div>
        <div class="text-slate-400">${escapeHtml(p.description)}</div>
      </div>
      <div class="flex gap-2 shrink-0">
        <button onclick="togglePlanActive('${p.id}')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold ${p.active !== false ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'}">${p.active !== false ? 'Activo' : 'Oculto'}</button>
        <button onclick="editPaymentPlan('${p.id}')" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-800 text-sky-300">Editar</button>
        <button onclick="deletePaymentPlan('${p.id}')" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-rose-500/15 text-rose-300">Eliminar</button>
      </div>
    </div>
  `).join('');
}

function handleSavePaymentPlan(e) {
  e.preventDefault();
  const mode = document.getElementById('plan-mode').value;
  const pct = mode === 'contado' ? 100 : (parseInt(document.getElementById('plan-percent').value, 10) || 50);
  const days = mode === 'abonos' ? (parseInt(document.getElementById('plan-days').value, 10) || 15) : 0;
  const data = {
    name: document.getElementById('plan-name').value.trim(),
    mode,
    initialPercent: Math.min(100, Math.max(1, pct)),
    deadlineDays: Math.max(0, days),
    description: document.getElementById('plan-desc').value.trim(),
    active: true
  };
  if (STORE_STATE.editingPlanId) {
    const idx = STORE_STATE.paymentPlans.findIndex(p => p.id === STORE_STATE.editingPlanId);
    if (idx !== -1) STORE_STATE.paymentPlans[idx] = { ...STORE_STATE.paymentPlans[idx], ...data };
  } else {
    STORE_STATE.paymentPlans.push({ id: 'plan-' + Date.now(), ...data });
  }
  saveToStorage(STORE_STORAGE_KEYS.PAYMENT_PLANS, STORE_STATE.paymentPlans);
  cancelEditPlan();
  renderAdminPlansList();
  renderAdminItemPlansCheckboxes();
  showToast('Tipo de pago guardado');
}

function editPaymentPlan(id) {
  const p = STORE_STATE.paymentPlans.find(x => x.id === id);
  if (!p) return;
  STORE_STATE.editingPlanId = id;
  document.getElementById('admin-plan-cancel-edit').classList.remove('hidden');
  document.getElementById('plan-name').value = p.name;
  document.getElementById('plan-mode').value = p.mode;
  document.getElementById('plan-percent').value = p.initialPercent;
  document.getElementById('plan-days').value = p.deadlineDays;
  document.getElementById('plan-desc').value = p.description;
}

function cancelEditPlan() {
  STORE_STATE.editingPlanId = null;
  document.getElementById('admin-plan-cancel-edit').classList.add('hidden');
  ['plan-name', 'plan-percent', 'plan-days', 'plan-desc'].forEach(id => { document.getElementById(id).value = ''; });
}

function togglePlanActive(id) {
  const p = STORE_STATE.paymentPlans.find(x => x.id === id);
  if (!p) return;
  p.active = p.active === false;
  saveToStorage(STORE_STORAGE_KEYS.PAYMENT_PLANS, STORE_STATE.paymentPlans);
  renderAdminPlansList();
}

function deletePaymentPlan(id) {
  STORE_STATE.paymentPlans = STORE_STATE.paymentPlans.filter(x => x.id !== id);
  saveToStorage(STORE_STORAGE_KEYS.PAYMENT_PLANS, STORE_STATE.paymentPlans);
  renderAdminPlansList();
  renderAdminItemPlansCheckboxes();
}

// --- Admin Tienda & Seguridad ---
function handleSaveStoreConfig(e) {
  e.preventDefault();
  const emailEl = document.getElementById('cfg-admin-email');
  STORE_STATE.config = {
    ...STORE_STATE.config,
    brandName: document.getElementById('cfg-brand-name').value.trim(),
    tagline: document.getElementById('cfg-tagline').value.trim(),
    whatsappNumber: normalizeWhatsAppPhone(document.getElementById('cfg-wa-number').value.trim()),
    adminEmail: emailEl ? emailEl.value.trim() : (STORE_STATE.config.adminEmail || ''),
    currencySymbol: document.getElementById('cfg-currency').value.trim() || '$',
    heroGreeting: document.getElementById('cfg-hero-greeting').value.trim(),
    heroHighlight: document.getElementById('cfg-hero-highlight').value.trim(),
    heroSubtitle: document.getElementById('cfg-hero-subtitle').value.trim(),
    welcomeMessage: document.getElementById('cfg-welcome-msg').value.trim(),
    themeColor: parseHexToRgb(document.getElementById('cfg-theme-color')?.value || STORE_STATE.config?.themeColor || '#10B981').hex
  };
  applyStoreThemePalette(STORE_STATE.config.themeColor);
  saveToStorage(STORE_STORAGE_KEYS.CONFIG, STORE_STATE.config);
  showToast('Configuración guardada');
}

// --- Admin Anuncios / Carrusel Móvil (Máx. 3 slides, 2:1) ---
function ensureHeroBannersArray() {
  if (Array.isArray(STORE_STATE.config?.heroBanners) && STORE_STATE.config.heroBanners.length) {
    return [...STORE_STATE.config.heroBanners];
  }
  return getEffectiveHeroBanners();
}

function toggleHeroBannerActionFields() {
  const typeEl = document.getElementById('bnr-action-type');
  const itemWrap = document.getElementById('bnr-action-item-wrap');
  const urlWrap = document.getElementById('bnr-action-url-wrap');
  const itemSel = document.getElementById('bnr-action-item');
  if (!typeEl) return;

  const t = typeEl.value;
  if (itemWrap) itemWrap.classList.toggle('hidden', t !== 'item');
  if (urlWrap) urlWrap.classList.toggle('hidden', t !== 'url' && t !== 'whatsapp');
  if (t === 'item' && itemSel) {
    const prev = itemSel.value;
    itemSel.innerHTML = (STORE_STATE.catalog || []).map(it =>
      `<option value="${it.id}">${escapeHtml(it.name)} (${escapeHtml(it.category)})</option>`
    ).join('') || `<option value="">-- Sin productos en el catálogo --</option>`;
    if (prev && STORE_STATE.catalog.some(it => it.id === prev)) itemSel.value = prev;
  }
}

function clearBannerDraftImage() {
  STORE_STATE.draftBannerImageDataUrl = '';
  const urlInp = document.getElementById('bnr-image-url');
  const fileInp = document.getElementById('bnr-image-file');
  if (urlInp) urlInp.value = '';
  if (fileInp) fileInp.value = '';
  updateHeroBannerLivePreview();
}

async function handleBannerImageUpload(e) {
  const file = e.target?.files?.[0];
  if (!file) return;
  try {
    const compressed = await compressImageFile(file, 1200, 0.82);
    const finalUrl = window.storeCloud
      ? await window.storeCloud.uploadImageToConfiguredCloud(file, compressed)
      : compressed;
    STORE_STATE.draftBannerImageDataUrl = finalUrl;
    const urlInp = document.getElementById('bnr-image-url');
    if (urlInp) urlInp.value = String(finalUrl).startsWith('http') ? finalUrl : '';
    updateHeroBannerLivePreview();
    showToast('Imagen de anuncio 2:1 cargada');
  } catch (err) {
    showToast('No se pudo procesar la imagen', 'error');
  }
  e.target.value = '';
}

function updateHeroBannerLivePreview() {
  const box = document.getElementById('bnr-live-preview');
  const opValEl = document.getElementById('bnr-opacity-val');
  const opInp = document.getElementById('bnr-opacity');
  const op = Number(opInp ? opInp.value : 38);
  if (opValEl) opValEl.textContent = `${op}%`;
  if (!box) return;

  const title = (document.getElementById('bnr-title')?.value || '').trim() || 'Creative Store';
  const subtitle = (document.getElementById('bnr-subtitle')?.value || '').trim() || 'Tienda Digital';
  const cta = (document.getElementById('bnr-cta')?.value || '').trim() || 'Explorar Ahora';
  const urlVal = (document.getElementById('bnr-image-url')?.value || '').trim();
  const imgSrc = STORE_STATE.draftBannerImageDataUrl || (urlVal ? normalizeExternalImageUrl(urlVal) : '');

  box.innerHTML = `
    ${imgSrc ? `<img src="${escapeHtml(imgSrc)}" alt="Preview" class="absolute inset-0 w-full h-full object-cover pointer-events-none" style="opacity: ${op / 100};" />` : ''}
    <div class="astro-hero-scrim absolute inset-0 pointer-events-none"></div>
    <div class="relative z-10 flex-1 flex flex-col justify-center max-w-[85%] space-y-1">
      <div class="text-sm font-extrabold text-white leading-tight truncate">${escapeHtml(title)}</div>
      <div class="text-[10px] text-emerald-100/90 truncate">${escapeHtml(subtitle)}</div>
      <div class="pt-1">
        <span class="inline-block px-3 py-1 rounded-full bg-white text-slate-950 text-[10px] font-extrabold">${escapeHtml(cta)}</span>
      </div>
    </div>
    <div class="relative z-10 flex justify-center gap-1">
      <span class="w-4 h-1 rounded-full bg-white"></span>
      <span class="w-1.5 h-1 rounded-full bg-white/40"></span>
      <span class="w-1.5 h-1 rounded-full bg-white/40"></span>
    </div>
  `;
}

function handleSaveHeroBanner(e) {
  e.preventDefault();
  const list = ensureHeroBannersArray();
  const urlVal = (document.getElementById('bnr-image-url')?.value || '').trim();
  const imageUrl = STORE_STATE.draftBannerImageDataUrl || (urlVal ? normalizeExternalImageUrl(urlVal) : '');
  const actionType = document.getElementById('bnr-action-type')?.value || 'catalogo';
  const actionTarget = actionType === 'item'
    ? (document.getElementById('bnr-action-item')?.value || '')
    : (actionType === 'url' || actionType === 'whatsapp'
      ? (document.getElementById('bnr-action-url')?.value.trim() || '')
      : '');

  const payload = {
    title: document.getElementById('bnr-title').value.trim() || 'Creative Store',
    subtitle: document.getElementById('bnr-subtitle').value.trim(),
    ctaText: document.getElementById('bnr-cta').value.trim() || 'Explorar Ahora',
    imageUrl,
    imageOpacity: Number(document.getElementById('bnr-opacity')?.value || 38),
    actionType,
    actionTarget
  };

  if (STORE_STATE.editingBannerId) {
    const idx = list.findIndex(b => b.id === STORE_STATE.editingBannerId);
    if (idx !== -1) list[idx] = { ...list[idx], ...payload };
  } else {
    if (list.length >= 3) {
      showToast('Máximo 3 anuncios en el carrusel. Edita o elimina uno para agregar otro.', 'error');
      return;
    }
    list.push({ id: 'bnr-' + Date.now(), ...payload });
  }

  STORE_STATE.config = { ...STORE_STATE.config, heroBanners: list };
  saveToStorage(STORE_STORAGE_KEYS.CONFIG, STORE_STATE.config);
  cancelEditHeroBanner();
  renderAdminHeroBannersManager();
  showToast('Anuncio guardado correctamente');
}

function editHeroBanner(id) {
  const list = ensureHeroBannersArray();
  const b = list.find(x => x.id === id);
  if (!b) return;
  STORE_STATE.editingBannerId = id;
  document.getElementById('admin-banner-form-title').textContent = '1.5. Editando Anuncio';
  document.getElementById('admin-banner-cancel-edit').classList.remove('hidden');
  document.getElementById('bnr-title').value = b.title || '';
  document.getElementById('bnr-subtitle').value = b.subtitle || '';
  document.getElementById('bnr-cta').value = b.ctaText || 'Explorar Ahora';
  document.getElementById('bnr-action-type').value = b.actionType || 'catalogo';
  toggleHeroBannerActionFields();
  if (b.actionType === 'item' && document.getElementById('bnr-action-item')) {
    document.getElementById('bnr-action-item').value = b.actionTarget || '';
  }
  if ((b.actionType === 'url' || b.actionType === 'whatsapp') && document.getElementById('bnr-action-url')) {
    document.getElementById('bnr-action-url').value = b.actionTarget || '';
  }
  const isData = String(b.imageUrl || '').startsWith('data:');
  STORE_STATE.draftBannerImageDataUrl = isData ? b.imageUrl : '';
  document.getElementById('bnr-image-url').value = !isData ? (b.imageUrl || '') : '';
  document.getElementById('bnr-opacity').value = Number(b.imageOpacity ?? 38);
  updateHeroBannerLivePreview();
}

function cancelEditHeroBanner() {
  STORE_STATE.editingBannerId = null;
  STORE_STATE.draftBannerImageDataUrl = '';
  const titleEl = document.getElementById('admin-banner-form-title');
  const cancelBtn = document.getElementById('admin-banner-cancel-edit');
  if (titleEl) titleEl.textContent = '1.5. Anuncios del Carrusel Principal — Web y Móvil (Hasta 3 Anuncios)';
  if (cancelBtn) cancelBtn.classList.add('hidden');
  ['bnr-title', 'bnr-subtitle', 'bnr-cta', 'bnr-image-url', 'bnr-action-url'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  if (document.getElementById('bnr-action-type')) document.getElementById('bnr-action-type').value = 'catalogo';
  if (document.getElementById('bnr-opacity')) document.getElementById('bnr-opacity').value = 38;
  toggleHeroBannerActionFields();
  updateHeroBannerLivePreview();
}

function deleteHeroBanner(id) {
  const list = ensureHeroBannersArray();
  if (list.length <= 1) {
    showToast('Debe quedar al menos 1 anuncio activo', 'error');
    return;
  }
  const updated = list.filter(b => b.id !== id);
  STORE_STATE.config = { ...STORE_STATE.config, heroBanners: updated };
  saveToStorage(STORE_STORAGE_KEYS.CONFIG, STORE_STATE.config);
  if (STORE_STATE.editingBannerId === id) cancelEditHeroBanner();
  renderAdminHeroBannersManager();
  showToast('Anuncio eliminado');
}

function renderAdminHeroBannersManager() {
  const listEl = document.getElementById('admin-hero-banners-list');
  if (!listEl) return;
  toggleHeroBannerActionFields();
  updateHeroBannerLivePreview();

  const list = ensureHeroBannersArray();
  const actionLabels = {
    catalogo: 'Catálogo completo',
    item: 'Producto específico',
    proyectos: 'Proyectos',
    canje: 'Canjear Código',
    whatsapp: 'WhatsApp directo',
    url: 'Enlace externo'
  };

  listEl.innerHTML = list.map((b, i) => `
    <div class="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-24 aspect-[2/1] rounded-xl bg-emerald-950 border border-emerald-500/30 overflow-hidden relative shrink-0 flex items-center justify-center">
          ${b.imageUrl ? `<img src="${escapeHtml(normalizeExternalImageUrl(b.imageUrl))}" alt="" class="absolute inset-0 w-full h-full object-cover" style="opacity: ${Number(b.imageOpacity ?? 38) / 100};" />` : ''}
          <span class="relative z-10 text-[10px] font-extrabold text-white drop-shadow">#${i + 1}</span>
        </div>
        <div class="min-w-0">
          <div class="font-bold text-white text-sm truncate">${escapeHtml(b.title)}</div>
          <div class="text-[11px] text-slate-400 truncate">${escapeHtml(b.subtitle || '')} · Botón: <strong class="text-emerald-300">${escapeHtml(b.ctaText || 'Explorar Ahora')}</strong></div>
          <div class="flex flex-wrap gap-1.5 mt-1">
            <span class="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 text-[10px] font-bold">Acción: ${escapeHtml(actionLabels[b.actionType] || 'Catálogo')}</span>
            <span class="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[10px] font-bold">Opacidad: ${Number(b.imageOpacity ?? 38)}%</span>
          </div>
        </div>
      </div>
      <div class="flex gap-2 shrink-0">
        <button type="button" onclick="editHeroBanner('${b.id}')" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-sky-300">Editar</button>
        ${list.length > 1 ? `<button type="button" onclick="deleteHeroBanner('${b.id}')" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/15 text-rose-300">Eliminar</button>` : ''}
      </div>
    </div>
  `).join('');
}

function handleChangeAdminPassword(e) {
  e.preventDefault();
  const p = document.getElementById('new-admin-pass').value;
  if (p.length < 4) return;
  localStorage.setItem(STORE_STORAGE_KEYS.ADMIN_PASS, p);
  STORE_STATE.config = { ...STORE_STATE.config, adminPassword: p };
  saveToStorage(STORE_STORAGE_KEYS.CONFIG, STORE_STATE.config);
  document.getElementById('new-admin-pass').value = '';
  showToast('Contraseña actualizada y guardada en la nube');
}

function exportStoreBackup() {
  const data = {
    config: STORE_STATE.config,
    salesCatalogs: STORE_STATE.salesCatalogs,
    categories: STORE_STATE.categories,
    projects: STORE_STATE.projects,
    activeJobs: STORE_STATE.activeJobs,
    paymentReports: STORE_STATE.paymentReports,
    coupons: STORE_STATE.coupons,
    sponsors: STORE_STATE.sponsors,
    catalog: STORE_STATE.catalog,
    paymentAccounts: STORE_STATE.paymentAccounts,
    paymentPlans: STORE_STATE.paymentPlans
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'respaldo-astro-store.json';
  a.click();
  URL.revokeObjectURL(a.href);
}

function importStoreBackup(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      const parsed = JSON.parse(ev.target.result);
      if (parsed.config) { STORE_STATE.config = { ...DEFAULT_STORE_CONFIG, ...parsed.config }; saveToStorage(STORE_STORAGE_KEYS.CONFIG, STORE_STATE.config); }
      if (Array.isArray(parsed.salesCatalogs)) { STORE_STATE.salesCatalogs = parsed.salesCatalogs; saveToStorage(STORE_STORAGE_KEYS.SALES_CATALOGS, STORE_STATE.salesCatalogs); }
      if (Array.isArray(parsed.categories)) { STORE_STATE.categories = parsed.categories; saveToStorage(STORE_STORAGE_KEYS.CATEGORIES, STORE_STATE.categories); }
      if (Array.isArray(parsed.projects)) { STORE_STATE.projects = parsed.projects; saveToStorage(STORE_STORAGE_KEYS.PROJECTS, STORE_STATE.projects); }
      if (Array.isArray(parsed.activeJobs)) { STORE_STATE.activeJobs = parsed.activeJobs; saveToStorage(STORE_STORAGE_KEYS.ACTIVE_JOBS, STORE_STATE.activeJobs); }
      if (Array.isArray(parsed.paymentReports)) { STORE_STATE.paymentReports = parsed.paymentReports; saveToStorage(STORE_STORAGE_KEYS.PAYMENT_REPORTS, STORE_STATE.paymentReports); }
      if (Array.isArray(parsed.coupons)) { STORE_STATE.coupons = parsed.coupons; saveToStorage(STORE_STORAGE_KEYS.COUPONS, STORE_STATE.coupons); }
      if (Array.isArray(parsed.sponsors)) { STORE_STATE.sponsors = parsed.sponsors; saveToStorage(STORE_STORAGE_KEYS.SPONSORS, STORE_STATE.sponsors); }
      if (Array.isArray(parsed.catalog)) { STORE_STATE.catalog = parsed.catalog; saveToStorage(STORE_STORAGE_KEYS.CATALOG, STORE_STATE.catalog); }
      if (Array.isArray(parsed.paymentAccounts)) { STORE_STATE.paymentAccounts = parsed.paymentAccounts; saveToStorage(STORE_STORAGE_KEYS.PAYMENT_ACCOUNTS, STORE_STATE.paymentAccounts); }
      if (Array.isArray(parsed.paymentPlans)) { STORE_STATE.paymentPlans = parsed.paymentPlans; saveToStorage(STORE_STORAGE_KEYS.PAYMENT_PLANS, STORE_STATE.paymentPlans); }
      renderAdminView();
      showToast('Respaldo importado con éxito');
    } catch (err) {
      showToast('Archivo de respaldo inválido', 'error');
    }
  };
  reader.readAsText(file);
}

function escapeHtml(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const dot = type === 'error' ? 'bg-rose-400' : 'bg-emerald-400';
  const toast = document.createElement('div');
  toast.className = 'bento-card px-4 py-3 rounded-xl border border-sky-500/40 text-xs sm:text-sm font-semibold text-white shadow-xl animate-fade-in flex items-center gap-2';
  toast.innerHTML = `<span class="w-2 h-2 rounded-full ${dot} shrink-0"></span><span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 2600);
}

// ============================================================================
// MODALES DE DETALLE + CRUD DE PROYECTOS (PORTAFOLIO)
// ============================================================================

function openItemDetailModal(itemId) {
  const item = STORE_STATE.catalog.find(i => i.id === itemId);
  if (!item) return;
  const cfg = STORE_STATE.config;
  const plans = getAllowedPlansForItem(item);
  const priced = hasFixedPrice(item);
  const isQuoteWithPrice = Boolean(priced && item.quoteWithPrice);
  const modeLabel = formatPurchaseModeLabel(item.purchaseMode, item.purchaseDetail);
  const body = document.getElementById('item-detail-modal-body');

  const directWaMsg =
    `¡Hola! Me interesa recibir más información sobre *${item.name}* (${item.type === 'servicio' ? 'Servicio' : 'Producto'} · ${item.category})` +
    (modeLabel ? `\n*Modalidad:* ${modeLabel}` : '') +
    (priced ? `\n*Precio publicado:* ${cfg.currencySymbol}${Number(item.price).toFixed(2)}` : `\n*Precio:* A consultar / Solicito cotización`);

  const isMobileViewport = typeof window !== 'undefined' && window.innerWidth < 1024;
  if (isMobileViewport) {
    const imgs = (Array.isArray(item.images) ? item.images : []).map(normalizeExternalImageUrl);
    if (!STORE_STATE.selectedPlanId && plans.length) STORE_STATE.selectedPlanId = plans[0].id;
    body.innerHTML = `
      <div class="flex flex-col min-h-[calc(100dvh-2rem)] justify-between gap-4 pb-2">
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <button type="button" onclick="closeItemDetailModal()" class="w-10 h-10 rounded-full bg-slate-900 border border-slate-800 text-white flex items-center justify-center">
              <i data-lucide="chevron-left" class="w-5 h-5"></i>
            </button>
            <a href="${buildWhatsAppUrl(directWaMsg, STORE_STATE.config)}" target="_blank" rel="noopener" class="w-10 h-10 rounded-full bg-slate-900 border border-slate-800 text-emerald-400 flex items-center justify-center">
              <i data-lucide="share-2" class="w-4 h-4"></i>
            </a>
          </div>

          <div>
            <h3 class="text-2xl font-extrabold text-white leading-tight">${escapeHtml(item.name)}</h3>
            <p class="text-xs text-slate-400 mt-0.5">${escapeHtml(item.category)} · ${escapeHtml(getSalesCatalogName(item.salesCatalogId))}</p>
            ${item.badge ? `<span class="inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">${escapeHtml(item.badge)}</span>` : ''}
          </div>

          <div class="rounded-3xl bg-gradient-to-br from-emerald-950/60 via-slate-900 to-slate-950 border border-emerald-500/20 p-3">
            ${imgs.length
              ? renderModalGalleryHtml(item.images, item.name)
              : `<div class="h-44 flex items-center justify-center"><i data-lucide="${escapeHtml(item.icon || 'shopping-bag')}" class="w-16 h-16 text-emerald-400"></i></div>`}
          </div>

          <div class="flex items-baseline justify-between gap-2">
            <div>
              <div class="text-[11px] text-slate-400">Precio</div>
              ${priced
                ? `<div class="text-2xl font-extrabold text-emerald-400">${escapeHtml(cfg.currencySymbol)}${Number(item.price).toFixed(2)}</div>`
                : `<div class="text-lg font-extrabold text-amber-300">Bajo Cotización</div>`}
            </div>
            ${priced ? `<span class="text-xs font-bold text-sky-300 bg-sky-500/10 border border-sky-500/25 px-3 py-1 rounded-full">&approx; ${formatBs(item.price, STORE_STATE.bcvRates?.usd)}</span>` : ''}
          </div>

          <div class="space-y-1.5">
            <div class="text-xs font-bold text-white">Descripción</div>
            <p class="text-xs text-slate-300 leading-relaxed">${escapeHtml(item.description)}</p>
            ${item.details ? `<p class="text-xs text-slate-400 leading-relaxed whitespace-pre-line pt-1">${escapeHtml(item.details)}</p>` : ''}
          </div>

          ${priced && plans.length && !isQuoteWithPrice ? `
            <div class="space-y-2">
              <div class="text-xs font-bold text-white">Modalidad de Pago</div>
              <div class="flex flex-wrap gap-2">
                ${plans.map(p => {
                  const sel = STORE_STATE.selectedPlanId === p.id;
                  return `
                    <button type="button" onclick="STORE_STATE.selectedPlanId='${p.id}'; openItemDetailModal('${item.id}');" class="px-3.5 py-2 rounded-xl text-xs font-bold border transition ${sel ? 'bg-emerald-500 text-slate-950 border-emerald-400' : 'bg-slate-900 text-slate-300 border-slate-700'}">
                      ${escapeHtml(p.name)}
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          ` : ''}
        </div>

        <div class="sticky bottom-0 pt-3 bg-slate-950/95 border-t border-slate-800 flex items-center gap-2.5">
          ${isQuoteWithPrice ? `
            <a href="${buildWhatsAppUrl(directWaMsg, STORE_STATE.config)}" target="_blank" rel="noopener" class="flex-1 h-12 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg">
              <i data-lucide="message-circle" class="w-4 h-4"></i>
              <span>Cotizar / Consultar por WhatsApp</span>
            </a>
          ` : (priced ? `
            <button type="button" onclick="openQuoteModal('catalog', '${item.id}')" title="Consultar por WhatsApp" class="w-12 h-12 rounded-2xl bg-slate-900 border border-slate-700 text-emerald-400 flex items-center justify-center shrink-0">
              <i data-lucide="message-circle" class="w-5 h-5"></i>
            </button>
            <button type="button" onclick="addToCart('${item.id}'); closeItemDetailModal();" class="flex-1 h-12 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg">
              <i data-lucide="shopping-cart" class="w-4 h-4"></i>
              <span>Agregar al Carrito</span>
            </button>
            <button type="button" onclick="closeItemDetailModal(); openPasarelaForItem('${item.id}');" class="h-12 px-4 rounded-full bg-sky-600 text-white font-bold text-xs shrink-0">
              Pagar
            </button>
          ` : `
            <a href="${buildWhatsAppUrl(directWaMsg, STORE_STATE.config)}" target="_blank" rel="noopener" class="flex-1 h-12 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2">
              <i data-lucide="message-circle" class="w-4 h-4"></i>
              <span>Solicitar Cotización</span>
            </a>
          `)}
        </div>
      </div>
    `;
    document.getElementById('item-detail-modal').classList.remove('hidden');
    if (window.lucide) window.lucide.createIcons();
    return;
  }

  body.innerHTML = `
    <div class="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
      <div>
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-300 border border-sky-500/30">${item.type === 'servicio' ? 'Servicio' : 'Producto'} · ${escapeHtml(item.category)}</span>
          ${modeLabel ? `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-500/20 text-purple-200 border border-purple-500/30">${escapeHtml(modeLabel)}</span>` : ''}
          ${item.badge ? `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">${escapeHtml(item.badge)}</span>` : ''}
        </div>
        <h3 class="text-xl font-extrabold text-white mt-2">${escapeHtml(item.name)}</h3>
        <div class="text-xs text-indigo-300 font-semibold mt-0.5">${escapeHtml(getSalesCatalogName(item.salesCatalogId))}</div>
      </div>
      <button onclick="closeItemDetailModal()" class="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white"><i data-lucide="x" class="w-5 h-5"></i></button>
    </div>

    ${priced ? `
      <div class="flex flex-wrap items-baseline gap-3">
        <span class="text-3xl font-extrabold text-emerald-400">${escapeHtml(cfg.currencySymbol)}${Number(item.price).toFixed(2)}</span>
        <span class="text-sm font-bold text-sky-300 bg-sky-500/10 border border-sky-500/25 px-3 py-1 rounded-xl">&approx; ${formatBs(item.price, STORE_STATE.bcvRates?.usd)} (BCV)</span>
      </div>
    ` : `
      <div class="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="text-sm font-extrabold text-amber-300">Precio a consultar / Bajo cotización</div>
          <div class="text-xs text-slate-300">Solicita información o pide una cotización personalizada directo por WhatsApp.</div>
        </div>
        <span class="px-2.5 py-1 rounded-lg bg-[#25D366]/20 text-emerald-300 text-[11px] font-bold border border-[#25D366]/30">WhatsApp Directo</span>
      </div>
    `}

    ${renderModalGalleryHtml(item.images, item.name)}

    <div class="space-y-2">
      <div class="text-xs font-bold uppercase tracking-wider text-slate-400">Descripción</div>
      <p class="text-sm text-slate-200 leading-relaxed">${escapeHtml(item.description)}</p>
    </div>

    ${item.details ? `
      <div class="space-y-2 p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
        <div class="text-xs font-bold uppercase tracking-wider text-sky-300">Todo lo que incluye / Detalles</div>
        <div class="text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line">${escapeHtml(item.details)}</div>
      </div>
    ` : ''}

    ${priced && plans.length && !isQuoteWithPrice ? `
      <div class="space-y-2">
        <div class="text-xs font-bold uppercase tracking-wider text-slate-400">Modalidades de pago disponibles</div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          ${plans.map(p => `
            <div class="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs">
              <div class="font-bold text-white">${escapeHtml(p.name)}</div>
              <div class="text-slate-400 mt-0.5">${escapeHtml(p.description)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    ` : ''}

    <div class="pt-3 border-t border-slate-800 flex flex-wrap gap-2.5">
      ${isQuoteWithPrice ? `
        <a href="${buildWhatsAppUrl(directWaMsg, STORE_STATE.config)}" target="_blank" rel="noopener" class="flex-1 py-3 px-4 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5">
          <i data-lucide="message-circle" class="w-4 h-4"></i>
          <span>Cotizar / Consultar por WhatsApp</span>
        </a>
        <button onclick="openQuoteModal('catalog', '${item.id}')" class="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center justify-center gap-1.5">
          <i data-lucide="file-text" class="w-4 h-4"></i>
          <span>Personalizar Mensaje</span>
        </button>
      ` : (priced ? `
        <button onclick="addToCart('${item.id}'); closeItemDetailModal();" class="flex-1 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-700">Agregar al Carrito</button>
        <button onclick="closeItemDetailModal(); openPasarelaForItem('${item.id}');" class="flex-1 py-3 px-4 rounded-xl bg-astro-gradient text-white text-xs font-extrabold">Ir a Pasarela y Pagar</button>
        <button onclick="openQuoteModal('catalog', '${item.id}')" class="w-full py-2.5 px-4 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366]/25 text-emerald-300 border border-[#25D366]/35 text-xs font-bold flex items-center justify-center gap-1.5">
          <i data-lucide="message-circle" class="w-4 h-4"></i>
          <span>Pedir Info / Solicitar Cotización por WhatsApp</span>
        </button>
      ` : `
        <a href="${buildWhatsAppUrl(directWaMsg, STORE_STATE.config)}" target="_blank" rel="noopener" class="flex-1 py-3 px-4 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5">
          <i data-lucide="message-circle" class="w-4 h-4"></i>
          <span>Solicitar Cotización / Info por WhatsApp</span>
        </a>
        <button onclick="openQuoteModal('catalog', '${item.id}')" class="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center justify-center gap-1.5">
          <i data-lucide="file-text" class="w-4 h-4"></i>
          <span>Formulario Rápido</span>
        </button>
      `)}
    </div>
  `;

  document.getElementById('item-detail-modal').classList.remove('hidden');
  if (window.lucide) window.lucide.createIcons();
}

function openQuoteModal(entityType, entityId) {
  const cfg = STORE_STATE.config;
  let title = '';
  let subtitle = '';
  let mode = 'cotizacion';
  let detail = '';
  let priced = false;
  let priceText = 'Precio a consultar / Bajo cotización';
  let targetPhone = cfg.whatsappNumber;

  if (entityType === 'catalog') {
    const item = STORE_STATE.catalog.find(i => i.id === entityId);
    if (!item) return;
    title = item.name;
    subtitle = `${item.type === 'servicio' ? 'Servicio' : 'Producto'} · ${item.category}`;
    mode = item.purchaseMode || 'unidad';
    detail = item.purchaseDetail || '';
    priced = hasFixedPrice(item);
    if (priced) priceText = `${cfg.currencySymbol}${Number(item.price).toFixed(2)} (${formatBs(item.price, STORE_STATE.bcvRates?.usd)})`;
  } else if (entityType === 'sponsor') {
    const s = STORE_STATE.sponsors.find(x => x.id === entityId);
    if (!s) return;
    title = s.name;
    subtitle = `Socio / Aliado · ${s.role}`;
    mode = s.purchaseMode || 'mencion';
    detail = s.purchaseDetail || '';
    priced = hasFixedPrice(s);
    if (priced) priceText = `${cfg.currencySymbol}${Number(s.price).toFixed(2)} (${formatBs(s.price, STORE_STATE.bcvRates?.usd)})`;
    if (s.whatsapp && s.whatsapp.trim()) targetPhone = s.whatsapp.trim();
  } else if (entityType === 'project') {
    const p = STORE_STATE.projects.find(x => x.id === entityId);
    if (!p) return;
    title = p.title;
    subtitle = `Proyecto / Portafolio · ${p.category}`;
    mode = p.purchaseMode || 'cotizacion';
    detail = p.purchaseDetail || '';
    priced = hasFixedPrice(p);
    if (priced) priceText = `Ref. ${cfg.currencySymbol}${Number(p.price).toFixed(2)}`;
  } else {
    return;
  }

  const modeLabel = formatPurchaseModeLabel(mode, detail);
  const meta = PURCHASE_MODE_META[mode] || PURCHASE_MODE_META.cotizacion;
  const quickMsg =
    `¡Hola! Quisiera recibir información y cotización sobre *${title}* (${subtitle}).` +
    (modeLabel ? `\n*Modalidad:* ${modeLabel}` : '') +
    `\n*Precio:* ${priceText}`;
  const customCfg = { ...cfg, whatsappNumber: targetPhone };

  const body = document.getElementById('item-detail-modal-body');
  body.innerHTML = `
    <div class="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
      <div>
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">Cotización / Info WhatsApp</span>
          ${modeLabel ? `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-500/20 text-purple-200 border border-purple-500/30">${escapeHtml(modeLabel)}</span>` : ''}
        </div>
        <h3 class="text-lg sm:text-xl font-extrabold text-white mt-2">${escapeHtml(title)}</h3>
        <div class="text-xs text-slate-400 mt-0.5">${escapeHtml(subtitle)} · <strong class="${priced ? 'text-emerald-400' : 'text-amber-300'}">${escapeHtml(priceText)}</strong></div>
      </div>
      <button onclick="closeItemDetailModal()" class="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white"><i data-lucide="x" class="w-5 h-5"></i></button>
    </div>

    <form onsubmit="submitQuoteToWhatsApp(event)" data-title="${escapeHtml(title)}" data-subtitle="${escapeHtml(subtitle)}" data-mode="${escapeHtml(modeLabel)}" data-price="${escapeHtml(priceText)}" data-phone="${escapeHtml(targetPhone)}" class="space-y-3">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-300 mb-1">Tu nombre *</label>
          <input id="quote-customer-name" type="text" required placeholder="Ej. María González" class="w-full bg-slate-900 text-white text-sm px-3.5 py-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-emerald-400" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-300 mb-1">${escapeHtml(meta.qtyLabel)}</label>
          <input id="quote-qty-info" type="text" placeholder="${escapeHtml(meta.placeholder)}" class="w-full bg-slate-900 text-white text-sm px-3.5 py-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-emerald-400" />
        </div>
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-300 mb-1">¿Qué necesitas cotizar o consultar? (opcional)</label>
        <textarea id="quote-notes" rows="3" placeholder="Indica especificaciones, fechas, dudas o presupuesto estimado..." class="w-full bg-slate-900 text-white text-sm px-3.5 py-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-emerald-400"></textarea>
      </div>

      <div class="flex flex-col sm:flex-row gap-2.5 pt-2">
        <button type="submit" class="flex-1 py-3 px-4 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/20">
          <i data-lucide="send" class="w-4 h-4"></i>
          <span>Enviar Cotización por WhatsApp</span>
        </button>
        <a href="${buildWhatsAppUrl(quickMsg, customCfg)}" target="_blank" rel="noopener" class="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/30 text-xs font-bold text-center flex items-center justify-center gap-1.5">
          <i data-lucide="message-circle" class="w-4 h-4"></i>
          <span>Chat Directo</span>
        </a>
      </div>
    </form>
  `;

  document.getElementById('item-detail-modal').classList.remove('hidden');
  if (window.lucide) window.lucide.createIcons();
}

function submitQuoteToWhatsApp(e) {
  e.preventDefault();
  const form = e.target;
  const title = form.dataset.title || '';
  const subtitle = form.dataset.subtitle || '';
  const modeLabel = form.dataset.mode || '';
  const priceText = form.dataset.price || '';
  const targetPhone = form.dataset.phone || STORE_STATE.config.whatsappNumber;

  const customerName = document.getElementById('quote-customer-name').value.trim();
  const qtyInfo = document.getElementById('quote-qty-info').value.trim();
  const notes = document.getElementById('quote-notes').value.trim();

  const msg =
    `¡Hola! Soy *${customerName}* y solicito información / cotización desde *${STORE_STATE.config.brandName}*:\n\n` +
    `*Artículo / Opción:* ${title}\n` +
    `*Tipo:* ${subtitle}\n` +
    (modeLabel ? `*Modalidad:* ${modeLabel}\n` : '') +
    `*Precio:* ${priceText}\n` +
    (qtyInfo ? `*Cantidad / Plan:* ${qtyInfo}\n` : '') +
    (notes ? `*Detalles:* ${notes}\n` : '') +
    `\nQuedo atento(a) a su respuesta.`;

  const customCfg = { ...STORE_STATE.config, whatsappNumber: targetPhone };
  window.open(buildWhatsAppUrl(msg, customCfg), '_blank', 'noopener');
  closeItemDetailModal();
  showToast('Abriendo solicitud de cotización en WhatsApp');
}

function openProjectDetailModal(projectId) {
  const p = STORE_STATE.projects.find(x => x.id === projectId);
  if (!p) return;
  const body = document.getElementById('item-detail-modal-body');
  const priced = hasFixedPrice(p);
  const modeLabel = formatPurchaseModeLabel(p.purchaseMode, p.purchaseDetail);
  const waMsg = `¡Hola! Vi el proyecto "${p.title}" en tu portafolio y me interesa cotizar algo similar.`;

  body.innerHTML = `
    <div class="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
      <div>
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">${escapeHtml(p.category)} · ${escapeHtml(p.year)}</span>
          ${modeLabel ? `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-500/20 text-purple-200 border border-purple-500/30">${escapeHtml(modeLabel)}</span>` : ''}
        </div>
        <h3 class="text-xl font-extrabold text-white mt-2">${escapeHtml(p.title)}</h3>
        <div class="text-xs text-emerald-400 font-semibold mt-0.5">Cliente: ${escapeHtml(p.client)} · ${escapeHtml(p.status)}${priced ? ` · Ref. ${escapeHtml(STORE_STATE.config.currencySymbol)}${Number(p.price).toFixed(2)}` : ''}</div>
      </div>
      <button onclick="closeItemDetailModal()" class="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white"><i data-lucide="x" class="w-5 h-5"></i></button>
    </div>
    ${renderModalGalleryHtml(p.images, p.title)}
    <p class="text-sm text-slate-200 leading-relaxed">${escapeHtml(p.summary)}</p>
    ${p.details ? `
      <div class="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line">
        ${escapeHtml(p.details)}
      </div>
    ` : ''}
    <div class="flex flex-wrap gap-1.5">
      ${(p.tags || []).map(t => `<span class="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-indigo-300 font-semibold">${escapeHtml(t)}</span>`).join('')}
    </div>
    <div class="pt-3 border-t border-slate-800 flex flex-wrap gap-2.5">
      <button onclick="openQuoteModal('project', '${p.id}')" class="flex-1 py-3 px-4 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-slate-950 text-xs font-extrabold text-center">Solicitar Cotización Similar</button>
      <a href="${buildWhatsAppUrl(waMsg, STORE_STATE.config)}" target="_blank" rel="noopener" class="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/30 text-xs font-bold text-center">WhatsApp Directo</a>
      ${p.url ? `<a href="${escapeHtml(p.url)}" target="_blank" rel="noopener" class="py-3 px-4 rounded-xl bg-indigo-600 text-white text-xs font-bold">Abrir Demo</a>` : ''}
    </div>
  `;

  document.getElementById('item-detail-modal').classList.remove('hidden');
  if (window.lucide) window.lucide.createIcons();
}

function closeItemDetailModal() {
  document.getElementById('item-detail-modal').classList.add('hidden');
}

function renderAdminProjectsList() {
  const el = document.getElementById('admin-projects-list');
  if (!el) return;
  el.innerHTML = STORE_STATE.projects.map(p => {
    const modeLabel = formatPurchaseModeLabel(p.purchaseMode, p.purchaseDetail);
    return `
      <div class="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/20 text-indigo-300">${escapeHtml(p.category)}</span>
            <span class="font-bold text-white text-sm">${escapeHtml(p.title)}</span>
            <span class="text-xs text-emerald-400 font-semibold">${escapeHtml(p.year)}</span>
            ${hasFixedPrice(p) ? `<span class="text-xs text-emerald-400 font-bold">Ref. ${escapeHtml(STORE_STATE.config.currencySymbol)}${Number(p.price).toFixed(2)}</span>` : `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-300">Cotizable</span>`}
            ${modeLabel ? `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/20 text-purple-200">${escapeHtml(modeLabel)}</span>` : ''}
          </div>
          <p class="text-xs text-slate-400 truncate mt-0.5">${escapeHtml(p.client)} · ${escapeHtml(p.summary)}</p>
        </div>
        <div class="flex gap-2 shrink-0">
          <button onclick="editProject('${p.id}')" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-sky-300">Editar</button>
          <button onclick="deleteProject('${p.id}')" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/15 text-rose-300">Eliminar</button>
        </div>
      </div>
    `;
  }).join('');
}

function handleSaveProject(e) {
  e.preventDefault();
  const pendingPrjImg = document.getElementById('prj-image-url-input');
  if (pendingPrjImg && pendingPrjImg.value.trim()) {
    STORE_STATE.draftProjectImages.push(normalizeExternalImageUrl(pendingPrjImg.value.trim()));
    pendingPrjImg.value = '';
  }

  const tagsRaw = document.getElementById('prj-tags').value.trim();
  const rawPrice = document.getElementById('prj-price')?.value.trim() || '';
  const parsedPrice = rawPrice !== '' && Number.isFinite(parseFloat(rawPrice)) ? parseFloat(rawPrice) : null;

  const data = {
    title: document.getElementById('prj-title').value.trim(),
    client: document.getElementById('prj-client').value.trim(),
    year: document.getElementById('prj-year').value.trim(),
    category: document.getElementById('prj-category').value.trim(),
    status: document.getElementById('prj-status').value.trim() || 'Completado',
    tags: tagsRaw ? tagsRaw.split(',').map(s => s.trim()).filter(Boolean) : [],
    price: parsedPrice,
    priceOnRequest: parsedPrice === null,
    purchaseMode: document.getElementById('prj-purchase-mode')?.value || '',
    purchaseDetail: document.getElementById('prj-purchase-detail')?.value.trim() || '',
    url: document.getElementById('prj-url').value.trim(),
    summary: document.getElementById('prj-summary').value.trim(),
    details: document.getElementById('prj-details').value.trim(),
    images: [...STORE_STATE.draftProjectImages]
  };

  if (STORE_STATE.editingProjectId) {
    const idx = STORE_STATE.projects.findIndex(p => p.id === STORE_STATE.editingProjectId);
    if (idx !== -1) STORE_STATE.projects[idx] = { ...STORE_STATE.projects[idx], ...data };
  } else {
    STORE_STATE.projects.unshift({ id: 'prj-' + Date.now(), ...data });
  }
  saveToStorage(STORE_STORAGE_KEYS.PROJECTS, STORE_STATE.projects);
  cancelEditProject();
  renderAdminProjectsList();
  showToast('Proyecto guardado en portafolio');
}

function editProject(id) {
  const p = STORE_STATE.projects.find(x => x.id === id);
  if (!p) return;
  STORE_STATE.editingProjectId = id;
  document.getElementById('admin-prj-form-title').textContent = 'Editar Proyecto Realizado';
  document.getElementById('admin-prj-cancel-edit').classList.remove('hidden');
  document.getElementById('prj-title').value = p.title;
  document.getElementById('prj-client').value = p.client;
  document.getElementById('prj-year').value = p.year;
  document.getElementById('prj-category').value = p.category;
  document.getElementById('prj-status').value = p.status;
  document.getElementById('prj-tags').value = (p.tags || []).join(', ');
  if (document.getElementById('prj-price')) document.getElementById('prj-price').value = hasFixedPrice(p) ? p.price : '';
  if (document.getElementById('prj-purchase-mode')) document.getElementById('prj-purchase-mode').value = p.purchaseMode || '';
  if (document.getElementById('prj-purchase-detail')) document.getElementById('prj-purchase-detail').value = p.purchaseDetail || '';
  document.getElementById('prj-url').value = p.url || '';
  document.getElementById('prj-summary').value = p.summary;
  document.getElementById('prj-details').value = p.details || '';
  STORE_STATE.draftProjectImages = Array.isArray(p.images) ? [...p.images] : [];
  renderDraftImagesPreview('project');
  scrollToCardForm('admin-prj-form-card');
}

function cancelEditProject() {
  STORE_STATE.editingProjectId = null;
  STORE_STATE.draftProjectImages = [];
  document.getElementById('admin-prj-form-title').textContent = 'Agregar Trabajo / Proyecto Realizado';
  document.getElementById('admin-prj-cancel-edit').classList.add('hidden');
  ['prj-title', 'prj-client', 'prj-year', 'prj-category', 'prj-tags', 'prj-price', 'prj-purchase-detail', 'prj-url', 'prj-summary', 'prj-details'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  if (document.getElementById('prj-purchase-mode')) document.getElementById('prj-purchase-mode').value = '';
  document.getElementById('prj-status').value = 'Completado';
  renderDraftImagesPreview('project');
}

function deleteProject(id) {
  STORE_STATE.projects = STORE_STATE.projects.filter(p => p.id !== id);
  saveToStorage(STORE_STORAGE_KEYS.PROJECTS, STORE_STATE.projects);
  renderAdminProjectsList();
  showToast('Proyecto eliminado');
}

// ============================================================================
// GESTIÓN DE MÚLTIPLES FOTOGRAFÍAS (COMPRESIÓN + GALERÍA EN MODAL)
// ============================================================================

function compressImageFile(file, maxWidth = 900, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = ev.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function handleImageFilesUpload(e, target) {
  const files = Array.from(e.target.files || []);
  if (!files.length) return;
  const arr = target === 'item' ? STORE_STATE.draftItemImages : STORE_STATE.draftProjectImages;
  for (const file of files) {
    try {
      const compressed = await compressImageFile(file);
      const finalUrl = window.storeCloud
        ? await window.storeCloud.uploadImageToConfiguredCloud(file, compressed)
        : compressed;
      arr.push(finalUrl);
    } catch (err) {}
  }
  e.target.value = '';
  renderDraftImagesPreview(target);
  showToast(`${files.length} foto(s) cargada(s)`);
}

function handleAddImageUrl(target) {
  const inputId = target === 'item' ? 'item-image-url-input' : 'prj-image-url-input';
  const input = document.getElementById(inputId);
  const rawUrl = input ? input.value.trim() : '';
  if (!rawUrl) return;
  const url = normalizeExternalImageUrl(rawUrl);
  const arr = target === 'item' ? STORE_STATE.draftItemImages : STORE_STATE.draftProjectImages;
  arr.push(url);
  input.value = '';
  renderDraftImagesPreview(target);
}

function handleAddMultipleImageUrls(target) {
  const inputId = target === 'item' ? 'item-multiple-urls-input' : 'prj-multiple-urls-input';
  const textarea = document.getElementById(inputId);
  if (!textarea) return;
  const rawText = textarea.value.trim();
  if (!rawText) return;

  const lines = rawText.split(/[\r\n,]+/).map(s => s.trim()).filter(Boolean);
  if (!lines.length) return;

  const arr = target === 'item' ? STORE_STATE.draftItemImages : STORE_STATE.draftProjectImages;
  let addedCount = 0;
  for (const line of lines) {
    if (line.startsWith('http://') || line.startsWith('https://')) {
      arr.push(normalizeExternalImageUrl(line));
      addedCount++;
    }
  }
  textarea.value = '';
  renderDraftImagesPreview(target);
  if (addedCount > 0) {
    showToast(`Se agregaron ${addedCount} foto(s) de Google Drive / Nube`, 'success');
  } else {
    showToast('Pega enlaces válidos que comiencen con http/https', 'error');
  }
}

function removeDraftImage(target, idx) {
  const arr = target === 'item' ? STORE_STATE.draftItemImages : STORE_STATE.draftProjectImages;
  arr.splice(idx, 1);
  renderDraftImagesPreview(target);
}

function renderDraftImagesPreview(target) {
  const el = document.getElementById(target === 'item' ? 'item-images-preview' : 'prj-images-preview');
  if (!el) return;
  const arr = target === 'item' ? STORE_STATE.draftItemImages : STORE_STATE.draftProjectImages;
  if (!arr.length) {
    el.innerHTML = `<span class="text-[11px] text-slate-500">Sin fotografías cargadas.</span>`;
    return;
  }
  el.innerHTML = arr.map((src, i) => `
    <div class="relative w-16 h-16 rounded-xl overflow-hidden border ${i === 0 ? 'border-amber-400 ring-2 ring-amber-400/30' : 'border-slate-700'} group shrink-0">
      <img src="${src}" alt="Foto ${i + 1}" class="w-full h-full object-cover" />
      ${i === 0 ? `<span class="absolute bottom-0 inset-x-0 bg-amber-500 text-slate-950 font-extrabold text-[9px] text-center leading-tight py-0.5">Portada</span>` : `<span class="absolute bottom-0 inset-x-0 bg-slate-900/80 text-sky-300 font-bold text-[9px] text-center leading-tight py-0.5">Foto ${i + 1}</span>`}
      <button type="button" onclick="removeDraftImage('${target}', ${i})" title="Eliminar foto" class="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center shadow">&times;</button>
    </div>
  `).join('');
}

function renderModalGalleryHtml(images, title) {
  const imgs = (Array.isArray(images) ? images : []).map(normalizeExternalImageUrl);
  if (!imgs.length) return '';
  STORE_STATE.galleryImages = imgs;
  STORE_STATE.galleryIndex = 0;

  return `
    <div class="space-y-2.5">
      <div class="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center p-2 sm:p-3">
        <img id="modal-gallery-bg" src="${imgs[0]}" alt="" aria-hidden="true" class="absolute inset-0 w-full h-full object-cover blur-2xl scale-110 opacity-35 pointer-events-none" />
        <img id="modal-gallery-main" src="${imgs[0]}" alt="${escapeHtml(title)}" onclick="window.open(this.src, '_blank', 'noopener')" title="Toca o haz clic para ver en tamaño completo" class="relative z-10 w-auto max-w-full max-h-[72vh] h-auto object-contain rounded-xl shadow-2xl cursor-zoom-in mx-auto block" />
        <a id="modal-gallery-open" href="${imgs[0]}" target="_blank" rel="noopener" class="absolute bottom-3 right-3 z-20 px-2.5 py-1 rounded-lg bg-slate-950/80 hover:bg-slate-900 text-[11px] font-semibold text-sky-300 border border-white/15 backdrop-blur-sm flex items-center gap-1">
          <i data-lucide="maximize-2" class="w-3.5 h-3.5"></i>
          <span>Tamaño real</span>
        </a>
        ${imgs.length > 1 ? `
          <button type="button" onclick="stepModalGallery(-1)" class="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-slate-950/75 hover:bg-slate-900 text-white flex items-center justify-center border border-white/15">&lsaquo;</button>
          <button type="button" onclick="stepModalGallery(1)" class="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-slate-950/75 hover:bg-slate-900 text-white flex items-center justify-center border border-white/15">&rsaquo;</button>
        ` : ''}
      </div>
      ${imgs.length > 1 ? `
        <div class="flex gap-2 overflow-x-auto hover-scroll-x pb-1">
          ${imgs.map((src, i) => `
            <button type="button" onclick="setModalGalleryIndex(${i})" class="w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 transition bg-slate-950 ${i === 0 ? 'border-sky-400' : 'border-slate-800 opacity-70 hover:opacity-100'}" id="gal-thumb-${i}">
              <img src="${src}" class="w-full h-full object-contain" />
            </button>
          `).join('')}
        </div>
      ` : ''}
    </div>
  `;
}

function setModalGalleryIndex(idx) {
  const imgs = STORE_STATE.galleryImages;
  if (!imgs.length) return;
  STORE_STATE.galleryIndex = (idx + imgs.length) % imgs.length;
  const currentSrc = imgs[STORE_STATE.galleryIndex];
  const main = document.getElementById('modal-gallery-main');
  const bg = document.getElementById('modal-gallery-bg');
  const openLink = document.getElementById('modal-gallery-open');
  if (main) main.src = currentSrc;
  if (bg) bg.src = currentSrc;
  if (openLink) openLink.href = currentSrc;
  imgs.forEach((_, i) => {
    const th = document.getElementById(`gal-thumb-${i}`);
    if (th) th.className = `w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 transition bg-slate-950 ${i === STORE_STATE.galleryIndex ? 'border-sky-400' : 'border-slate-800 opacity-70 hover:opacity-100'}`;
  });
}

function stepModalGallery(delta) {
  setModalGalleryIndex(STORE_STATE.galleryIndex + delta);
}

// ============================================================================
// MÓDULO TRABAJOS Y SERVICIOS ACTIVOS (SEGUIMIENTO + ADMIN CRUD)
// ============================================================================

function computeJobDeadlineInfo(contractDateStr, dueDateStr, status) {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const due = dueDateStr ? new Date(dueDateStr + 'T00:00:00') : null;
  if (!due || isNaN(due.getTime())) {
    return { label: 'Sin fecha', badgeCls: 'bg-slate-800 text-slate-300' };
  }
  const diffDays = Math.round((due - now) / (1000 * 60 * 60 * 24));
  if (status === 'Completado') {
    return { label: 'Entregado', badgeCls: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' };
  }
  if (status === 'Vencido / Cancelado' || diffDays < 0) {
    return { label: `Vencido hace ${Math.abs(diffDays)} día(s)`, badgeCls: 'bg-rose-500/20 text-rose-300 border border-rose-500/30' };
  }
  if (diffDays === 0) {
    return { label: 'Vence hoy', badgeCls: 'bg-amber-500/20 text-amber-300 border border-amber-500/30' };
  }
  if (diffDays <= 3) {
    return { label: `Quedan ${diffDays} día(s)`, badgeCls: 'bg-amber-500/20 text-amber-300 border border-amber-500/30' };
  }
  return { label: `Quedan ${diffDays} días`, badgeCls: 'bg-sky-500/20 text-sky-300 border border-sky-500/30' };
}

function formatJobDate(dateStr) {
  if (!dateStr) return '--';
  const d = new Date(dateStr + 'T00:00:00');
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('es-VE', { day: '2-digit', month: 'short', year: 'numeric' });
}

function handleJobSearch(val) {
  STORE_STATE.jobSearchQuery = val.trim().toLowerCase();
  renderTrabajosModule();
}

function setJobStatusFilter(status) {
  STORE_STATE.jobStatusFilter = status;
  ['todos', 'En progreso', 'Esperando abono', 'Completado'].forEach(st => {
    const btn = document.getElementById(`job-filter-${st}`);
    if (!btn) return;
    btn.className = st === status
      ? 'px-3.5 py-1.5 rounded-full text-xs font-bold bg-sky-600 text-white whitespace-nowrap'
      : 'px-3.5 py-1.5 rounded-full text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap';
  });
  renderTrabajosModule();
}

function isJobAuthorizedForDevice(job) {
  if (!job || !job.code) return false;
  const myKeys = typeof loadMyJobKeys === 'function' ? loadMyJobKeys() : [];
  const jCode = String(job.code).trim().toUpperCase();
  const jPin = String(job.accessPin || '').trim();
  return myKeys.some(k => {
    const kCode = String(k.code || '').trim().toUpperCase();
    const kPin = String(k.pin || '').trim();
    if (kCode !== jCode) return false;
    // Si el trabajo aún no tiene PIN (trabajos viejos antes de la actualización), basta con el código guardado
    return !jPin || kPin === jPin;
  });
}

async function handleLookupPrivateJob(e) {
  e.preventDefault();
  const codeEl = document.getElementById('job-lookup-code');
  const pinEl = document.getElementById('job-lookup-pin');
  const code = (codeEl ? codeEl.value : '').trim().toUpperCase();
  const pin = (pinEl ? pinEl.value : '').trim();
  if (!code || !pin) return;

  let found = null;
  if (window.storeCloud && window.storeCloud.isConnected) {
    const res = await window.storeCloud.pullAuthorizedJobs([{ code, pin }]);
    if (res.supported && res.jobs.length) {
      found = res.jobs[0];
    }
  }

  if (!found) {
    found = (STORE_STATE.activeJobs || []).find(j =>
      String(j.code || '').trim().toUpperCase() === code &&
      (!j.accessPin || String(j.accessPin).trim() === pin)
    );
  }

  if (!found) {
    showToast(`No se encontró ningún pedido con el código "${code}" y ese PIN privado`, 'error');
    return;
  }

  if (typeof registerMyJobKey === 'function') registerMyJobKey(code, pin);
  if (!STORE_STATE.activeJobs.some(j => j.id === found.id)) {
    STORE_STATE.activeJobs.unshift(found);
  }
  if (codeEl) codeEl.value = '';
  if (pinEl) pinEl.value = '';
  renderTrabajosModule();
  if (window.lucide) window.lucide.createIcons();
  showToast(`Pedido ${code} desbloqueado en este dispositivo`, 'success');
}

function renderTrabajosModule() {
  const grid = document.getElementById('active-jobs-grid');
  if (!grid) return;

  const sym = STORE_STATE.config.currencySymbol;
  const usdRate = STORE_STATE.bcvRates?.usd || 0;

  const authorizedJobs = (STORE_STATE.activeJobs || []).filter(j => isJobAuthorizedForDevice(j));

  const filtered = authorizedJobs.filter(j => {
    const matchesStatus = STORE_STATE.jobStatusFilter === 'todos' || j.status === STORE_STATE.jobStatusFilter;
    const q = STORE_STATE.jobSearchQuery;
    const sName = (j.serviceName || j.serviceTitle || j.title || '').toLowerCase();
    const matchesSearch = !q ||
      (j.code && j.code.toLowerCase().includes(q)) ||
      (j.clientName && j.clientName.toLowerCase().includes(q)) ||
      sName.includes(q);
    return matchesStatus && matchesSearch;
  });

  if (!filtered.length) {
    grid.innerHTML = `<div class="col-span-full bento-card p-8 text-center text-slate-400 text-sm">${authorizedJobs.length ? 'No hay trabajos propios con ese filtro.' : 'No tienes pedidos o servicios desbloqueados en este dispositivo. Si realizaste una compra desde otro equipo, ingresa tu Código y PIN arriba.'}</div>`;
    return;
  }

  grid.innerHTML = filtered.map(j => {
    const cDate = j.contractDate || j.startDate;
    const dDate = j.dueDate || j.endDate;
    const sName = j.serviceName || j.serviceTitle || j.title || 'Servicio';
    const timeInfo = computeJobDeadlineInfo(cDate, dDate, j.status);
    const hasPrice = !j.priceOnRequest && j.totalAmount !== null && j.totalAmount !== undefined && j.totalAmount !== '' && Number(j.totalAmount) > 0;
    const total = hasPrice ? Number(j.totalAmount || 0) : 0;
    const paid = hasPrice ? Number(j.paidAmount || 0) : 0;
    const pending = hasPrice ? Math.max(0, total - paid) : 0;
    const pct = Math.min(100, Math.max(0, Number(j.progress || (j.isFreeBenefit ? 25 : 0))));

    const statusBadgeCls = j.status === 'Completado'
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
      : j.status === 'Esperando abono'
      ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
      : j.status === 'Vencido / Cancelado'
      ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
      : 'bg-sky-500/15 text-sky-300 border-sky-500/30';

    const waMsg = `¡Hola! Consulto sobre mi trabajo activo *${j.code}* (${sName} - Cliente: ${j.clientName}).`;

    return `
      <article class="bento-card bento-card-hover p-5 flex flex-col justify-between gap-4">
        <div class="space-y-3">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-slate-800 text-sky-300 border border-slate-700">${escapeHtml(j.code)}</span>
            <div class="flex items-center gap-1.5 flex-wrap">
              ${j.isFreeBenefit ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">🎁 Beneficio Especial</span>` : ''}
              <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${statusBadgeCls}">${escapeHtml(j.status)}</span>
            </div>
          </div>

          <div>
            <h3 class="font-bold text-white text-base leading-snug">${escapeHtml(sName)}</h3>
            <div class="text-xs text-slate-400 mt-0.5">Cliente: <strong class="text-slate-200">${escapeHtml(j.clientName)}</strong></div>
          </div>

          <!-- Fechas de Contrato y Vencimiento -->
          <div class="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-slate-900/90 border border-slate-800 text-xs">
            <div>
              <div class="text-[10px] text-slate-400">Fecha de inicio / contrato</div>
              <div class="font-bold text-white mt-0.5">${formatJobDate(cDate)}</div>
            </div>
            <div>
              <div class="text-[10px] text-slate-400">Plazo / Vence</div>
              <div class="font-bold text-amber-300 mt-0.5">${formatJobDate(dDate)}</div>
            </div>
            <div class="col-span-2 pt-2 border-t border-slate-800 flex items-center justify-between">
              <span class="text-[11px] text-slate-400">Tiempo restante:</span>
              <span class="px-2 py-0.5 rounded-md text-[10px] font-bold ${timeInfo.badgeCls}">${j.durationDays ? (j.durationDays + ' días de vigencia') : timeInfo.label}</span>
            </div>
          </div>

          <!-- Barra de avance -->
          <div>
            <div class="flex items-center justify-between text-xs mb-1">
              <span class="text-slate-400 font-semibold">Avance del trabajo</span>
              <span class="font-extrabold text-sky-300">${pct}%</span>
            </div>
            <div class="w-full h-2.5 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
              <div class="h-full bg-astro-gradient rounded-full transition-all duration-300" style="width: ${pct}%"></div>
            </div>
          </div>

          <!-- Estado de pago -->
          <div class="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 text-xs space-y-1">
            <div class="flex justify-between">
              <span class="text-slate-400">Modalidad:</span>
              <span class="text-slate-200 font-semibold">${escapeHtml(j.paymentMode || 'Acordado')}</span>
            </div>
            ${hasPrice ? `
              <div class="flex justify-between">
                <span class="text-slate-400">Pagado / Abonado:</span>
                <span class="text-emerald-400 font-bold">${escapeHtml(sym)}${paid.toFixed(2)} de ${escapeHtml(sym)}${total.toFixed(2)}</span>
              </div>
              ${pending > 0 ? `
                <div class="flex justify-between">
                  <span class="text-slate-400">Saldo pendiente:</span>
                  <span class="text-amber-300 font-bold">${escapeHtml(sym)}${pending.toFixed(2)} (&approx; ${formatBs(pending, usdRate)})</span>
                </div>
              ` : `<div class="text-emerald-400 font-bold text-right">Pago completado 100%</div>`}
            ` : `
              <div class="flex justify-between">
                <span class="text-slate-400">Monto:</span>
                <span class="text-amber-300 font-bold">Por cotizar / Consultar</span>
              </div>
            `}
          </div>

          ${j.notes ? `<p class="text-[11px] text-slate-300 leading-relaxed">${escapeHtml(j.notes)}</p>` : ''}
        </div>

        <div class="pt-3 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
          <button onclick="openJobViewerModal('${j.id}')" class="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs font-bold border border-slate-700 transition flex items-center justify-center gap-1.5">
            <i data-lucide="eye" class="w-4 h-4"></i>
            <span>Ver Avances (${(j.deliverables || []).length})</span>
          </button>
          ${hasPrice && pending > 0 ? `
            <button onclick="openAbonoModal('${j.id}')" class="flex-1 py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold transition flex items-center justify-center gap-1.5">
              <i data-lucide="wallet" class="w-4 h-4"></i>
              <span>Reportar Abono</span>
            </button>
          ` : `
            <a href="${buildWhatsAppUrl(waMsg, STORE_STATE.config)}" target="_blank" rel="noopener" class="flex-1 py-2.5 px-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-slate-950 text-xs font-extrabold text-center transition flex items-center justify-center gap-1.5">
              <i data-lucide="message-circle" class="w-4 h-4"></i>
              <span>${hasPrice ? 'Consultar' : 'Pedir Info / Cotizar'}</span>
            </a>
          `}
        </div>
      </article>
    `;
  }).join('');

  if (window.lucide) window.lucide.createIcons();
}

function copyJobTrackingLink(code, pin) {
  const baseUrl = window.location.origin.startsWith('http')
    ? `${window.location.origin}/index.html`
    : 'https://creative-store.mm913346.workers.dev';
  const url = `${baseUrl}?trabajo=${encodeURIComponent(code)}&pin=${encodeURIComponent(pin || '')}`;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(() => showToast(`Enlace privado copiado (${code} · PIN: ${pin})`));
  } else {
    showToast(`Código: ${code} | PIN: ${pin}`);
  }
}

let ADMIN_JOB_FILTER = 'todos';

function setAdminJobFilter(filterKey) {
  ADMIN_JOB_FILTER = filterKey || 'todos';
  ['todos', 'En progreso', 'pendientes', 'Completado', 'Vencido / Cancelado'].forEach(k => {
    const btn = document.getElementById(`adm-job-filter-${k}`);
    if (!btn) return;
    btn.className = k === ADMIN_JOB_FILTER
      ? 'px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-600 text-white transition'
      : 'px-3 py-1.5 rounded-xl text-xs font-medium text-slate-300 hover:text-white transition';
  });
  renderAdminJobsList();
}

function quickChangeAdminJobStatus(id, newStatus) {
  const j = STORE_STATE.activeJobs.find(x => x.id === id);
  if (!j) return;
  j.status = newStatus;
  if (newStatus === 'Completado') j.progress = 100;
  saveToStorage(STORE_STORAGE_KEYS.ACTIVE_JOBS, STORE_STATE.activeJobs);
  renderAdminJobsList();
  renderAdminNotificationsCenter();
  showToast(`Trabajo ${j.code} actualizado a "${newStatus}"`);
}

function renderAdminJobsList() {
  const el = document.getElementById('admin-jobs-list');
  const statsEl = document.getElementById('admin-jobs-stats');
  if (!el) return;
  const sym = STORE_STATE.config.currencySymbol;
  const usdRate = STORE_STATE.bcvRates?.usd || 0;
  const allJobs = Array.isArray(STORE_STATE.activeJobs) ? STORE_STATE.activeJobs : [];

  const countTotal = allJobs.length;
  const countActive = allJobs.filter(j => j.status === 'En progreso').length;
  const countPending = allJobs.filter(j => j.status === 'Esperando abono' || j.status === 'Por entregar').length;
  const countDone = allJobs.filter(j => j.status === 'Completado').length;
  const countCancelled = allJobs.filter(j => j.status === 'Vencido / Cancelado').length;

  if (statsEl) {
    statsEl.innerHTML = `
      <button type="button" onclick="setAdminJobFilter('todos')" class="text-left p-3 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-slate-600 transition">
        <div class="text-[11px] text-slate-400 font-semibold">Total Trabajos</div>
        <div class="text-xl font-extrabold text-white mt-0.5">${countTotal}</div>
      </button>
      <button type="button" onclick="setAdminJobFilter('En progreso')" class="text-left p-3 rounded-2xl bg-slate-900/90 border border-sky-500/30 hover:border-sky-400 transition">
        <div class="text-[11px] text-sky-300 font-semibold">Activos</div>
        <div class="text-xl font-extrabold text-sky-400 mt-0.5">${countActive}</div>
      </button>
      <button type="button" onclick="setAdminJobFilter('pendientes')" class="text-left p-3 rounded-2xl bg-slate-900/90 border border-amber-500/30 hover:border-amber-400 transition">
        <div class="text-[11px] text-amber-300 font-semibold">Pendientes</div>
        <div class="text-xl font-extrabold text-amber-400 mt-0.5">${countPending}</div>
      </button>
      <button type="button" onclick="setAdminJobFilter('Completado')" class="text-left p-3 rounded-2xl bg-slate-900/90 border border-emerald-500/30 hover:border-emerald-400 transition">
        <div class="text-[11px] text-emerald-300 font-semibold">Terminados</div>
        <div class="text-xl font-extrabold text-emerald-400 mt-0.5">${countDone}</div>
      </button>
      <button type="button" onclick="setAdminJobFilter('Vencido / Cancelado')" class="col-span-2 sm:col-span-1 text-left p-3 rounded-2xl bg-slate-900/90 border border-rose-500/30 hover:border-rose-400 transition">
        <div class="text-[11px] text-rose-300 font-semibold">Cancelados</div>
        <div class="text-xl font-extrabold text-rose-400 mt-0.5">${countCancelled}</div>
      </button>
    `;
  }

  const searchQ = (document.getElementById('admin-jobs-search')?.value || '').trim().toLowerCase();
  const filtered = allJobs.filter(j => {
    const matchesStatus = ADMIN_JOB_FILTER === 'todos'
      ? true
      : ADMIN_JOB_FILTER === 'pendientes'
      ? (j.status === 'Esperando abono' || j.status === 'Por entregar')
      : j.status === ADMIN_JOB_FILTER;

    const sName = (j.serviceName || j.serviceTitle || '').toLowerCase();
    const matchesSearch = !searchQ ||
      (j.code && j.code.toLowerCase().includes(searchQ)) ||
      (j.clientName && j.clientName.toLowerCase().includes(searchQ)) ||
      (j.clientPhone && j.clientPhone.toLowerCase().includes(searchQ)) ||
      (j.accessPin && String(j.accessPin).includes(searchQ)) ||
      sName.includes(searchQ);

    return matchesStatus && matchesSearch;
  });

  if (!filtered.length) {
    el.innerHTML = `<p class="text-xs text-slate-400 py-4 text-center">${allJobs.length ? 'No hay trabajos con ese filtro o búsqueda.' : 'No hay trabajos activos registrados.'}</p>`;
    return;
  }

  el.innerHTML = filtered.map(j => {
    const hasPrice = !j.priceOnRequest && j.totalAmount !== null && j.totalAmount !== undefined && j.totalAmount !== '' && Number(j.totalAmount) > 0;
    const total = hasPrice ? Number(j.totalAmount || 0) : 0;
    const paid = hasPrice ? Number(j.paidAmount || 0) : 0;
    const pending = hasPrice ? Math.max(0, total - paid) : 0;
    const pct = Math.min(100, Math.max(0, Number(j.progress || 0)));
    const cDate = j.contractDate || j.startDate;
    const dDate = j.dueDate || j.endDate;
    const timeInfo = computeJobDeadlineInfo(cDate, dDate, j.status);
    const deliverables = Array.isArray(j.deliverables) ? j.deliverables : [];

    const statusBadgeCls = j.status === 'Completado'
      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
      : j.status === 'Esperando abono' || j.status === 'Por entregar'
      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
      : j.status === 'Vencido / Cancelado'
      ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
      : 'bg-sky-500/20 text-sky-300 border-sky-500/40';

    return `
      <div class="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
        <div class="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
          <div class="min-w-0 space-y-1.5 flex-1">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="px-2.5 py-0.5 rounded-lg text-[11px] font-mono font-extrabold bg-sky-500/20 text-sky-300 border border-sky-500/30">${escapeHtml(j.code)}</span>
              ${j.accessPin ? `<span class="px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">PIN: ${escapeHtml(j.accessPin)}</span>` : ''}
              <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${statusBadgeCls}">${escapeHtml(j.status)}</span>
              ${j.isFreeBenefit ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">🎁 Cupón: ${escapeHtml(j.couponCode || 'Beneficio')}</span>` : ''}
              <span class="px-2 py-0.5 rounded-md text-[10px] font-bold ${timeInfo.badgeCls}">${j.durationDays ? `${j.durationDays} días` : timeInfo.label}</span>
            </div>

            <div class="font-extrabold text-white text-sm sm:text-base leading-snug">${escapeHtml(j.serviceName || j.serviceTitle || 'Servicio')}</div>
            <div class="text-xs text-slate-300 flex flex-wrap gap-x-4 gap-y-1">
              <span><strong class="text-slate-400">Cliente:</strong> ${escapeHtml(j.clientName)}</span>
              ${j.clientPhone ? `<span><strong class="text-slate-400">Tel:</strong> <span class="font-mono text-emerald-300">${escapeHtml(j.clientPhone)}</span></span>` : ''}
              <span><strong class="text-slate-400">Modalidad:</strong> ${escapeHtml(j.paymentMode || 'Acordado')}</span>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-1.5 shrink-0">
            <select onchange="quickChangeAdminJobStatus('${j.id}', this.value)" title="Cambiar estado rápido" class="bg-slate-950 text-white text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border border-slate-700">
              ${['En progreso', 'Esperando abono', 'Por entregar', 'Completado', 'Vencido / Cancelado'].map(st => `<option value="${st}" ${j.status === st ? 'selected' : ''}>${st}</option>`).join('')}
            </select>
            ${j.accessPin ? `<button onclick="copyJobTrackingLink('${escapeHtml(j.code)}', '${escapeHtml(j.accessPin)}')" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">Copiar Link</button>` : ''}
            <button onclick="editActiveJob('${j.id}')" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-sky-300">Editar</button>
            <button onclick="deleteActiveJob('${j.id}')" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/15 text-rose-300">Eliminar</button>
          </div>
        </div>

        <!-- Barra de Progreso + Datos Financieros y Fechas -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-800/80 text-xs">
          <div class="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-1.5">
            <div class="flex justify-between items-center">
              <span class="text-slate-400">Avance:</span>
              <span class="font-extrabold text-sky-300">${pct}%</span>
            </div>
            <div class="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
              <div class="h-full bg-astro-gradient rounded-full" style="width: ${pct}%"></div>
            </div>
            <div class="text-[11px] text-slate-400 pt-0.5">Entregables adjuntos: <strong class="text-white">${deliverables.length}</strong></div>
          </div>

          <div class="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-1">
            <div><span class="text-slate-400">Inicio / Contrato:</span> <strong class="text-white">${formatJobDate(cDate)}</strong></div>
            <div><span class="text-slate-400">Vence / Entrega:</span> <strong class="text-amber-300">${formatJobDate(dDate)}</strong></div>
            ${j.createdAt ? `<div class="text-[10px] text-slate-500">Registrado: ${new Date(j.createdAt).toLocaleString()}</div>` : ''}
          </div>

          <div class="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-1">
            ${hasPrice ? `
              <div><span class="text-slate-400">Total:</span> <strong class="text-white">${escapeHtml(sym)}${total.toFixed(2)}</strong> <span class="text-[10px] text-slate-400">(${formatBs(total, usdRate)})</span></div>
              <div><span class="text-slate-400">Pagado:</span> <strong class="text-emerald-400">${escapeHtml(sym)}${paid.toFixed(2)}</strong></div>
              <div><span class="text-slate-400">Pendiente:</span> <strong class="${pending > 0 ? 'text-amber-300' : 'text-emerald-400'}">${escapeHtml(sym)}${pending.toFixed(2)}</strong></div>
            ` : `<div class="text-amber-300 font-semibold">${j.isFreeBenefit ? 'Beneficio Gratuito (Canje)' : 'Por cotizar / Sin monto fijo'}</div>`}
          </div>
        </div>

        ${j.notes ? `<div class="text-[11px] text-slate-300 bg-slate-950/60 border border-slate-800/70 rounded-xl p-2.5"><strong class="text-slate-400">Notas:</strong> ${escapeHtml(j.notes)}</div>` : ''}
      </div>
    `;
  }).join('');
}

function handleSaveActiveJob(e) {
  e.preventDefault();
  const rawTotal = document.getElementById('job-total').value.trim();
  const rawPaid = document.getElementById('job-paid').value.trim();
  const rawPin = document.getElementById('job-access-pin')?.value.trim() || '';
  const priceOnRequest = rawTotal === '';
  const data = {
    code: document.getElementById('job-code').value.trim(),
    accessPin: rawPin || String(Math.floor(1000 + Math.random() * 9000)),
    clientName: document.getElementById('job-client').value.trim(),
    serviceName: document.getElementById('job-service').value.trim(),
    contractDate: document.getElementById('job-contract-date').value,
    dueDate: document.getElementById('job-due-date').value,
    progress: Math.min(100, Math.max(0, parseInt(document.getElementById('job-progress').value, 10) || 0)),
    status: document.getElementById('job-status').value,
    paymentMode: document.getElementById('job-payment-mode').value.trim() || 'Acordado',
    priceOnRequest,
    totalAmount: priceOnRequest ? 0 : (parseFloat(rawTotal) || 0),
    paidAmount: rawPaid === '' ? 0 : (parseFloat(rawPaid) || 0),
    notes: document.getElementById('job-notes').value.trim(),
    deliverables: [...STORE_STATE.draftJobDeliverables]
  };

  if (STORE_STATE.editingJobId) {
    const idx = STORE_STATE.activeJobs.findIndex(j => j.id === STORE_STATE.editingJobId);
    if (idx !== -1) STORE_STATE.activeJobs[idx] = { ...STORE_STATE.activeJobs[idx], ...data };
  } else {
    STORE_STATE.activeJobs.unshift({ id: 'job-' + Date.now(), ...data });
  }
  saveToStorage(STORE_STORAGE_KEYS.ACTIVE_JOBS, STORE_STATE.activeJobs);
  cancelEditActiveJob();
  renderAdminJobsList();
  showToast('Trabajo activo guardado');
}

function editActiveJob(id) {
  const j = STORE_STATE.activeJobs.find(x => x.id === id);
  if (!j) return;
  STORE_STATE.editingJobId = id;
  document.getElementById('admin-job-form-title').textContent = 'Editar Trabajo / Servicio Activo';
  document.getElementById('admin-job-cancel-edit').classList.remove('hidden');
  document.getElementById('job-code').value = j.code;
  if (document.getElementById('job-access-pin')) document.getElementById('job-access-pin').value = j.accessPin || '';
  document.getElementById('job-client').value = j.clientName;
  document.getElementById('job-service').value = j.serviceName;
  document.getElementById('job-contract-date').value = j.contractDate;
  document.getElementById('job-due-date').value = j.dueDate;
  document.getElementById('job-progress').value = j.progress;
  document.getElementById('job-status').value = j.status;
  document.getElementById('job-payment-mode').value = j.paymentMode || '';
  document.getElementById('job-total').value = j.priceOnRequest ? '' : j.totalAmount;
  document.getElementById('job-paid').value = j.priceOnRequest ? '' : j.paidAmount;
  document.getElementById('job-notes').value = j.notes || '';
  STORE_STATE.draftJobDeliverables = Array.isArray(j.deliverables) ? [...j.deliverables] : [];
  renderDraftJobDeliverablesPreview();
  scrollToCardForm('admin-job-form-card');
}

function cancelEditActiveJob() {
  STORE_STATE.editingJobId = null;
  STORE_STATE.draftJobDeliverables = [];
  if (document.getElementById('job-access-pin')) document.getElementById('job-access-pin').value = '';
  document.getElementById('admin-job-form-title').textContent = 'Registrar / Actualizar Trabajo o Servicio Activo';
  document.getElementById('admin-job-cancel-edit').classList.add('hidden');
  ['job-code', 'job-client', 'job-service', 'job-contract-date', 'job-due-date', 'job-payment-mode', 'job-total', 'job-paid', 'job-notes'].forEach(id => {
    document.getElementById(id).value = '';
  });
  document.getElementById('job-progress').value = '0';
  document.getElementById('job-status').value = 'En progreso';
  renderDraftJobDeliverablesPreview();
}

function deleteActiveJob(id) {
  STORE_STATE.activeJobs = STORE_STATE.activeJobs.filter(j => j.id !== id);
  saveToStorage(STORE_STORAGE_KEYS.ACTIVE_JOBS, STORE_STATE.activeJobs);
  renderAdminJobsList();
  showToast('Trabajo eliminado');
}

// ============================================================================
// ENTREGABLES DE TRABAJOS (ADMIN UPLOAD/NUBE + VISOR PROTEGIDO SOLO VER)
// ============================================================================

async function handleJobDeliverablesUpload(e) {
  const files = Array.from(e.target.files || []);
  if (!files.length) return;
  const allowDownload = Boolean(document.getElementById('job-ext-allow-download')?.checked);

  for (const file of files) {
    try {
      if (file.type === 'application/pdf') {
        const dataUrl = await new Promise((resolve, reject) => {
          const r = new FileReader();
          r.onload = ev => resolve(ev.target.result);
          r.onerror = reject;
          r.readAsDataURL(file);
        });
        STORE_STATE.draftJobDeliverables.push({
          id: 'del-' + Date.now() + Math.random(),
          kind: 'pdf',
          title: file.name,
          url: dataUrl,
          allowDownload
        });
      } else if (file.type.startsWith('image/')) {
        const compressed = await compressImageFile(file, 1000, 0.8);
        const finalUrl = window.storeCloud
          ? await window.storeCloud.uploadImageToConfiguredCloud(file, compressed)
          : compressed;
        STORE_STATE.draftJobDeliverables.push({
          id: 'del-' + Date.now() + Math.random(),
          kind: 'image',
          title: file.name,
          url: finalUrl,
          allowDownload
        });
      }
    } catch (err) {}
  }

  e.target.value = '';
  renderDraftJobDeliverablesPreview();
  showToast(`${files.length} archivo(s) adjuntado(s)`);
}

function handleAddJobDeliverableUrl() {
  const kind = document.getElementById('job-ext-kind').value;
  const titleInput = document.getElementById('job-ext-title');
  const urlInput = document.getElementById('job-ext-url');
  const allowDownload = Boolean(document.getElementById('job-ext-allow-download')?.checked);

  const url = urlInput.value.trim();
  if (!url) return;
  const title = titleInput.value.trim() || (kind === 'pdf' ? 'Documento PDF' : kind === 'image' ? 'Imagen de Avance' : 'Archivo en Nube Externa');

  STORE_STATE.draftJobDeliverables.push({
    id: 'del-' + Date.now(),
    kind,
    title,
    url,
    allowDownload
  });

  titleInput.value = '';
  urlInput.value = '';
  renderDraftJobDeliverablesPreview();
}

function removeDraftJobDeliverable(idx) {
  STORE_STATE.draftJobDeliverables.splice(idx, 1);
  renderDraftJobDeliverablesPreview();
}

function renderDraftJobDeliverablesPreview() {
  const el = document.getElementById('job-deliverables-preview');
  if (!el) return;
  if (!STORE_STATE.draftJobDeliverables.length) {
    el.innerHTML = `<span class="text-[11px] text-slate-500">Sin archivos de avance adjuntos.</span>`;
    return;
  }
  el.innerHTML = STORE_STATE.draftJobDeliverables.map((d, idx) => `
    <div class="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2 text-xs">
      <div class="min-w-0 flex items-center gap-2">
        <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase ${d.kind === 'pdf' ? 'bg-rose-500/20 text-rose-300' : d.kind === 'image' ? 'bg-sky-500/20 text-sky-300' : 'bg-indigo-500/20 text-indigo-300'}">${escapeHtml(d.kind)}</span>
        <span class="font-semibold text-white truncate">${escapeHtml(d.title)}</span>
        <span class="text-[10px] px-2 py-0.5 rounded-full ${d.allowDownload ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}">${d.allowDownload ? 'Descargable' : 'Solo Ver'}</span>
      </div>
      <button type="button" onclick="removeDraftJobDeliverable(${idx})" class="text-rose-400 hover:text-rose-300 font-bold px-2">&times;</button>
    </div>
  `).join('');
}

function toEmbedPreviewUrl(url) {
  if (!url) return '';
  // Convierte enlaces de Google Drive (/view o /open?id=) a /preview para solo visualizar
  const driveFileMatch = url.match(/drive\.google\.com\/file\/d\/([^/]+)/i);
  if (driveFileMatch) {
    return `https://drive.google.com/file/d/${driveFileMatch[1]}/preview`;
  }
  const driveIdMatch = url.match(/drive\.google\.com\/open\?id=([^&]+)/i);
  if (driveIdMatch) {
    return `https://drive.google.com/file/d/${driveIdMatch[1]}/preview`;
  }
  return url;
}

function openJobViewerModal(jobId) {
  const j = STORE_STATE.activeJobs.find(x => x.id === jobId);
  if (!j) return;
  const items = Array.isArray(j.deliverables) ? j.deliverables : [];
  const body = document.getElementById('item-detail-modal-body');

  const deliverablesHtml = items.length ? items.map(d => {
    const previewUrl = toEmbedPreviewUrl(d.url);
    const isEmbeddableCloud = previewUrl.includes('drive.google.com/file/d/') && previewUrl.includes('/preview');

    let mediaHtml = '';
    if (d.kind === 'image') {
      mediaHtml = `
        <div oncontextmenu="return false;" class="protected-view-box rounded-2xl bg-slate-950 border border-slate-800 h-64 flex items-center justify-center">
          <img src="${d.url}" alt="${escapeHtml(d.title)}" draggable="false" class="protected-view-media max-h-full max-w-full object-contain" />
          <div class="protected-watermark">SOLO VISTA PREVIA · ${escapeHtml(j.code)}</div>
        </div>
      `;
    } else if (d.kind === 'pdf') {
      const pdfSrc = d.url.startsWith('data:') ? `${d.url}#toolbar=0&navpanes=0` : `${previewUrl}#toolbar=0&navpanes=0`;
      mediaHtml = `
        <div oncontextmenu="return false;" class="protected-view-box rounded-2xl bg-slate-950 border border-slate-800 h-72">
          <iframe src="${pdfSrc}" class="w-full h-full border-0"></iframe>
        </div>
      `;
    } else if (isEmbeddableCloud) {
      mediaHtml = `
        <div oncontextmenu="return false;" class="protected-view-box rounded-2xl bg-slate-950 border border-slate-800 h-72">
          <iframe src="${previewUrl}" class="w-full h-full border-0" allow="autoplay"></iframe>
        </div>
      `;
    } else {
      mediaHtml = `
        <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300">
          ${d.allowDownload
            ? 'Archivo alojado en nube externa listo para descargar.'
            : 'Vista protegida: el administrador aún no habilitó la descarga directa de este enlace externo.'}
        </div>
      `;
    }

    return `
      <div class="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <div class="flex items-center gap-2">
            <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-sky-500/20 text-sky-300">${escapeHtml(d.kind)}</span>
            <span class="font-bold text-white text-sm">${escapeHtml(d.title)}</span>
          </div>
          <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${d.allowDownload ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}">
            ${d.allowDownload ? 'Descarga habilitada' : 'Solo Ver (Protegido)'}
          </span>
        </div>

        ${mediaHtml}

        ${d.allowDownload ? `
          <a href="${escapeHtml(d.url)}" target="_blank" rel="noopener" download="${escapeHtml(d.title)}" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold transition">
            <i data-lucide="download" class="w-3.5 h-3.5"></i>
            <span>Descargar Archivo</span>
          </a>
        ` : ''}
      </div>
    `;
  }).join('') : `<div class="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 text-center text-xs text-slate-400">Aún no hay archivos de avance cargados para este trabajo.</div>`;

  body.innerHTML = `
    <div class="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
      <div>
        <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-300 border border-sky-500/30">${escapeHtml(j.code)} · ${escapeHtml(j.status)}</span>
        <h3 class="text-xl font-extrabold text-white mt-2">${escapeHtml(j.serviceName)}</h3>
        <div class="text-xs text-slate-400 mt-0.5">Cliente: <strong class="text-slate-200">${escapeHtml(j.clientName)}</strong> · Avance: <strong class="text-emerald-400">${j.progress}%</strong></div>
      </div>
      <button onclick="closeItemDetailModal()" class="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white"><i data-lucide="x" class="w-5 h-5"></i></button>
    </div>

    <div oncontextmenu="return false;" class="space-y-3">
      ${deliverablesHtml}
    </div>
  `;

  document.getElementById('item-detail-modal').classList.remove('hidden');
  if (window.lucide) window.lucide.createIcons();
}

// ============================================================================
// REPORTAR ABONO DESDE TRABAJOS + CONFIRMACIÓN ADMIN (LIBERA EL TRABAJO)
// ============================================================================

let draftAbonoReceiptDataUrl = '';

function openAbonoModal(jobId) {
  const j = STORE_STATE.activeJobs.find(x => x.id === jobId);
  if (!j) return;
  draftAbonoReceiptDataUrl = '';
  const sym = STORE_STATE.config.currencySymbol;
  const usdRate = STORE_STATE.bcvRates?.usd || 0;
  const pending = Math.max(0, Number(j.totalAmount || 0) - Number(j.paidAmount || 0));
  const activeAccounts = STORE_STATE.paymentAccounts.filter(a => a.active !== false);
  const body = document.getElementById('item-detail-modal-body');

  body.innerHTML = `
    <div class="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
      <div>
        <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">${escapeHtml(j.code)} · Abono</span>
        <h3 class="text-lg font-extrabold text-white mt-2">Reportar Abono / Pago Pendiente</h3>
        <p class="text-xs text-slate-400">${escapeHtml(j.serviceName)} · Saldo pendiente: <strong class="text-amber-300">${escapeHtml(sym)}${pending.toFixed(2)} (${formatBs(pending, usdRate)})</strong></p>
      </div>
      <button onclick="closeItemDetailModal()" class="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white"><i data-lucide="x" class="w-5 h-5"></i></button>
    </div>

    <form onsubmit="submitAbonoReport(event, '${j.id}')" class="space-y-3">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs text-slate-300 font-semibold mb-1">Monto que estás abonando (${escapeHtml(sym)}) *</label>
          <input id="abono-amount" type="number" step="0.01" min="1" max="${pending.toFixed(2)}" value="${pending.toFixed(2)}" required class="w-full bg-slate-900 text-white text-sm px-3.5 py-2.5 rounded-xl border border-slate-700" />
        </div>
        <div>
          <label class="block text-xs text-slate-300 font-semibold mb-1">Cuenta a donde pagaste *</label>
          <select id="abono-account" class="w-full bg-slate-900 text-white text-sm px-3.5 py-2.5 rounded-xl border border-slate-700">
            ${activeAccounts.map(a => `<option value="${escapeHtml(a.method + ' (' + a.bank + ')')}">${escapeHtml(a.method)} — ${escapeHtml(a.accountInfo)}</option>`).join('')}
          </select>
        </div>
      </div>

      <input id="abono-reference" type="text" required placeholder="Nro. de referencia / comprobante *" class="w-full bg-slate-900 text-white text-sm px-3.5 py-2.5 rounded-xl border border-slate-700" />

      <div class="flex flex-wrap items-center gap-2">
        <label class="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5">
          <i data-lucide="upload" class="w-4 h-4"></i>
          <span>Subir Captura del Abono</span>
          <input type="file" accept="image/*" onchange="handleAbonoReceiptFile(event)" class="hidden" />
        </label>
        <span id="abono-receipt-status" class="text-[11px] text-slate-400">Opcional, recomendada</span>
      </div>

      <button type="submit" class="uiverse-pay-btn">
        <span>Registrar Abono y Enviar por WhatsApp</span>
        <svg class="uiverse-pay-icon" viewBox="0 0 576 512"><path d="M512 80c8.8 0 16 7.2 16 16v32H48V96c0-8.8 7.2-16 16-16H512zm16 144V416c0 8.8-7.2 16-16 16H64c-8.8 0-16-7.2-16-16V224H528zM64 32C28.7 32 0 60.7 0 96V416c0 35.3 28.7 64 64 64H512c35.3 0 64-28.7 64-64V96c0-35.3-28.7-64-64-64H64zm56 304c-13.3 0-24 10.7-24 24s10.7 24 24 24h48c13.3 0 24-10.7 24-24s-10.7-24-24-24H120zm128 0c-13.3 0-24 10.7-24 24s10.7 24 24 24H360c13.3 0 24-10.7 24-24s-10.7-24-24-24H248z"></path></svg>
      </button>
    </form>
  `;

  document.getElementById('item-detail-modal').classList.remove('hidden');
  if (window.lucide) window.lucide.createIcons();
}

let draftAbonoLocalDataUrl = '';

async function handleAbonoReceiptFile(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  try {
    const compressed = await compressImageFile(file, 900, 0.8);
    draftAbonoLocalDataUrl = compressed;
    draftAbonoReceiptDataUrl = window.storeCloud
      ? await window.storeCloud.uploadImageToConfiguredCloud(file, compressed)
      : compressed;
    const st = document.getElementById('abono-receipt-status');
    if (st) {
      st.textContent = `Adjunto: ${file.name}`;
      st.className = 'text-[11px] text-emerald-400 font-semibold';
    }
  } catch (err) {}
}

async function submitAbonoReport(e, jobId) {
  e.preventDefault();
  const j = STORE_STATE.activeJobs.find(x => x.id === jobId);
  if (!j) return;

  const amount = parseFloat(document.getElementById('abono-amount').value) || 0;
  const account = document.getElementById('abono-account').value;
  const reference = document.getElementById('abono-reference').value.trim();
  const sym = STORE_STATE.config.currencySymbol;
  const usdRate = STORE_STATE.bcvRates?.usd || 0;

  const newAbonoId = 'pay-' + Date.now();
  STORE_STATE.paymentReports.unshift({
    id: newAbonoId,
    jobId: j.id,
    jobCode: j.code,
    customerName: j.clientName,
    serviceName: j.serviceName,
    planName: `Abono (${j.paymentMode || 'Acordado'})`,
    totalAmount: Number(j.totalAmount || 0),
    amountReported: Number(amount.toFixed(2)),
    accountMethod: account,
    reference,
    receiptDataUrl: draftAbonoReceiptDataUrl || '',
    status: 'Pendiente',
    createdAt: new Date().toISOString()
  });
  saveToStorage(STORE_STORAGE_KEYS.PAYMENT_REPORTS, STORE_STATE.paymentReports);

  saveToStorage(STORE_STORAGE_KEYS.LAST_CUSTOMER_PAYMENT, {
    reportId: newAbonoId,
    jobId: j.id,
    jobCode: j.code,
    accessPin: j.accessPin || '',
    notifiedConfirmed: false
  });

  closeItemDetailModal();
  showToast('Abono registrado y PDF descargado para confirmación');

  const pdfResult = await generateAndDeliverPdfReport({
    docType: 'REPORTE DE ABONO',
    fileName: `Abono_${j.code}_${Date.now()}.pdf`,
    code: j.code,
    pin: j.accessPin || '',
    customerName: j.clientName,
    customerPhone: j.clientPhone || '',
    planName: `Abono (${j.paymentMode || 'Acordado'})`,
    accountMethod: account,
    reference,
    items: [{ name: j.serviceName, qty: 1, subtotal: j.totalAmount || amount }],
    totalAmount: Number(j.totalAmount || 0),
    payNow: amount,
    remaining: Math.max(0, Number(j.totalAmount || 0) - Number(j.paidAmount || 0) - amount),
    receiptDataUrl: draftAbonoReceiptDataUrl || '',
    localReceiptDataUrl: draftAbonoLocalDataUrl || draftAbonoReceiptDataUrl || '',
    notes: 'Abono reportado por el cliente. Esperando confirmación.'
  });

  const msg =
    `*REPORTE DE ABONO — ${STORE_STATE.config.brandName}*\n\n` +
    `*Cliente:* ${j.clientName}\n` +
    `*Trabajo:* ${j.code}${j.accessPin ? ` (PIN: ${j.accessPin})` : ''}\n` +
    `*Servicio:* ${j.serviceName}\n\n` +
    `*Detalle del Abono:*\n` +
    `• Monto abonado: ${sym}${amount.toFixed(2)} (${formatBs(amount, usdRate)})\n` +
    `• Cuenta: ${account}\n` +
    `• Referencia: ${reference}\n\n` +
    (pdfResult?.pdfUrl
      ? `*Ver PDF del Abono (con capture):*\n${pdfResult.pdfUrl}\n\n`
      : `*Comprobante PDF:* ${pdfResult?.fileName || 'Abono.pdf'} (descargado para adjuntar)\n\n`) +
    `Quedo atento(a) a la confirmación.`;

  STORE_STATE.checkoutCustomerName = '';
  STORE_STATE.checkoutReference = '';
  STORE_STATE.checkoutCustomerPhone = '';
  STORE_STATE.checkoutReceipt = null;
  window.open(buildWhatsAppUrl(msg, STORE_STATE.config), '_blank', 'noopener');
  renderPasarelaModule();
}

function handleAdminReceiptsSearch(val) {
  STORE_STATE.receiptsSearch = String(val || '').trim().toLowerCase();
  renderAdminPaymentReportsList();
}

function setAdminReceiptsFilter(filterKey) {
  STORE_STATE.receiptsFilter = filterKey || 'todos';
  ['todos', 'con_capture', 'pendientes'].forEach(k => {
    const btn = document.getElementById(`rcp-filter-${k}`);
    if (!btn) return;
    btn.className = k === STORE_STATE.receiptsFilter
      ? 'px-2.5 py-1 rounded-lg text-[11px] font-bold bg-sky-600 text-white'
      : 'px-2.5 py-1 rounded-lg text-[11px] font-medium text-slate-300';
  });
  renderAdminPaymentReportsList();
}

function toggleAdminReceiptsGroupByClient() {
  STORE_STATE.receiptsGroupByClient = !STORE_STATE.receiptsGroupByClient;
  const btn = document.getElementById('rcp-group-btn');
  if (btn) {
    btn.textContent = STORE_STATE.receiptsGroupByClient ? 'Agrupado por Cliente' : 'Vista Cronológica';
    btn.className = STORE_STATE.receiptsGroupByClient
      ? 'px-3 py-2 rounded-xl text-[11px] font-bold bg-indigo-600 text-white transition'
      : 'px-3 py-2 rounded-xl text-[11px] font-bold bg-slate-800 text-slate-300 border border-slate-700 transition';
  }
  renderAdminPaymentReportsList();
}

function renderSinglePaymentReportCardHtml(r, sym, usdRate) {
  const stCls = r.status === 'Confirmado'
    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
    : r.status === 'Rechazado'
    ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
    : 'bg-amber-500/20 text-amber-300 border-amber-500/30';

  const dateStr = r.createdAt
    ? new Date(r.createdAt).toLocaleString('es-VE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
    : '';

  return `
    <div class="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div class="flex items-start gap-3 min-w-0">
        ${r.receiptDataUrl ? `
          <div onclick="previewAdminReceipt('${r.id}')" title="Toca para ver completo y hacer zoom" class="relative w-16 h-16 rounded-xl overflow-hidden border border-sky-500/40 cursor-pointer shrink-0 group bg-slate-950">
            <img src="${r.receiptDataUrl}" alt="Capture" class="w-full h-full object-cover group-hover:scale-105 transition" />
            <span class="absolute bottom-0 inset-x-0 bg-slate-950/85 text-sky-300 text-[9px] font-extrabold text-center py-0.5">Ver / Zoom</span>
          </div>
        ` : `
          <div class="w-16 h-16 rounded-xl bg-slate-950 border border-slate-800 flex flex-col items-center justify-center text-slate-500 text-[9px] font-semibold shrink-0 text-center p-1">
            <span>Sin capture</span>
          </div>
        `}
        <div class="min-w-0 text-xs space-y-0.5">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 font-bold">${escapeHtml(r.jobCode)}</span>
            <span class="font-bold text-white text-sm">${escapeHtml(r.customerName)}</span>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${stCls}">${escapeHtml(r.status)}</span>
            ${dateStr ? `<span class="text-[10px] text-slate-500">${escapeHtml(dateStr)}</span>` : ''}
          </div>
          <div class="text-slate-300 truncate">${escapeHtml(r.serviceName)} · <strong class="text-emerald-400">${escapeHtml(sym)}${Number(r.amountReported).toFixed(2)}</strong> (${formatBs(r.amountReported, usdRate)})</div>
          <div class="text-slate-400">Cuenta: ${escapeHtml(r.accountMethod)} · Ref: <strong class="text-white select-all">${escapeHtml(r.reference || 'N/A')}</strong>${r.customerPhone ? ` · Tel: <strong class="text-emerald-300 font-mono">${escapeHtml(r.customerPhone)}</strong>` : ''}</div>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-1.5 shrink-0">
        ${r.receiptDataUrl ? `
          <button type="button" onclick="previewAdminReceipt('${r.id}')" class="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/30 transition flex items-center gap-1">
            <i data-lucide="zoom-in" class="w-3.5 h-3.5"></i>
            <span>Ver / Zoom</span>
          </button>
          <button type="button" onclick="downloadPaymentReceipt('${r.id}')" class="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/30 transition flex items-center gap-1">
            <i data-lucide="download" class="w-3.5 h-3.5"></i>
            <span>Descargar</span>
          </button>
          <button type="button" onclick="deleteReceiptImageOnly('${r.id}')" title="Borra únicamente la foto para ahorrar espacio en la nube, conservando el pago" class="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 transition">
            Borrar Capture
          </button>
        ` : ''}
        <button type="button" onclick="downloadPaymentReportPdf('${r.id}')" title="Descargar reporte detallado en PDF" class="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/30 transition flex items-center gap-1">
          <i data-lucide="file-down" class="w-3.5 h-3.5"></i>
          <span>Descargar PDF</span>
        </button>
        ${r.status === 'Pendiente' ? `
          <button type="button" onclick="confirmPaymentReport('${r.id}')" class="px-3.5 py-1.5 rounded-xl text-xs font-extrabold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition">Confirmar Pago</button>
          <button type="button" onclick="rejectPaymentReport('${r.id}')" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 transition">Rechazar</button>
        ` : ''}
        <button type="button" onclick="deletePaymentReport('${r.id}')" class="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold bg-slate-800 text-slate-400 hover:text-rose-300">Eliminar</button>
      </div>
    </div>
  `;
}

function renderAdminPaymentReportsList() {
  const el = document.getElementById('admin-payment-reports-list');
  const badge = document.getElementById('admin-pending-payments-badge');
  const cloudBadge = document.getElementById('admin-receipts-cloud-badge');
  if (!el) return;

  const sym = STORE_STATE.config.currencySymbol;
  const usdRate = STORE_STATE.bcvRates?.usd || 0;
  const allReports = Array.isArray(STORE_STATE.paymentReports) ? STORE_STATE.paymentReports : [];
  const pendingCount = allReports.filter(r => r.status === 'Pendiente').length;
  const withCaptureCount = allReports.filter(r => Boolean(r.receiptDataUrl)).length;

  if (badge) badge.textContent = `${pendingCount} pendiente${pendingCount === 1 ? '' : 's'}`;
  if (cloudBadge) cloudBadge.textContent = `${withCaptureCount} capture${withCaptureCount === 1 ? '' : 's'} en nube`;

  if (!allReports.length) {
    el.innerHTML = `<p class="text-xs text-slate-400">Aún no hay pagos o abonos reportados por clientes.</p>`;
    return;
  }

  const q = STORE_STATE.receiptsSearch || '';
  const flt = STORE_STATE.receiptsFilter || 'todos';

  const filtered = allReports.filter(r => {
    if (flt === 'con_capture' && !r.receiptDataUrl) return false;
    if (flt === 'pendientes' && r.status !== 'Pendiente') return false;
    if (!q) return true;
    return (
      (r.customerName || '').toLowerCase().includes(q) ||
      (r.jobCode || '').toLowerCase().includes(q) ||
      (r.reference || '').toLowerCase().includes(q) ||
      (r.serviceName || '').toLowerCase().includes(q)
    );
  });

  if (!filtered.length) {
    el.innerHTML = `<p class="text-xs text-slate-400">No hay comprobantes que coincidan con ese filtro o búsqueda.</p>`;
    return;
  }

  if (STORE_STATE.receiptsGroupByClient) {
    const groupsMap = new Map();
    filtered.forEach(r => {
      const clientKey = (r.customerName || 'Cliente sin nombre').trim();
      if (!groupsMap.has(clientKey)) groupsMap.set(clientKey, []);
      groupsMap.get(clientKey).push(r);
    });

    el.innerHTML = Array.from(groupsMap.entries()).map(([clientName, list]) => {
      const totalAmt = list.reduce((acc, item) => acc + Number(item.amountReported || 0), 0);
      const capturesInGroup = list.filter(item => Boolean(item.receiptDataUrl)).length;
      return `
        <div class="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
            <div class="flex items-center gap-2">
              <div class="w-7 h-7 rounded-xl bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-300 text-xs font-extrabold">
                ${escapeHtml(clientName.charAt(0).toUpperCase())}
              </div>
              <div>
                <div class="text-sm font-extrabold text-white">${escapeHtml(clientName)}</div>
                <div class="text-[11px] text-slate-400">${list.length} pago(s) · ${capturesInGroup} capture(s) · Total reportado: <strong class="text-emerald-400">${escapeHtml(sym)}${totalAmt.toFixed(2)}</strong></div>
              </div>
            </div>
          </div>
          <div class="space-y-2">
            ${list.map(r => renderSinglePaymentReportCardHtml(r, sym, usdRate)).join('')}
          </div>
        </div>
      `;
    }).join('');
  } else {
    el.innerHTML = filtered.map(r => renderSinglePaymentReportCardHtml(r, sym, usdRate)).join('');
  }

  if (window.lucide) window.lucide.createIcons();
}

function setReceiptZoom(deltaOrReset) {
  if (deltaOrReset === 'reset') {
    STORE_STATE.receiptZoomLevel = 1;
  } else {
    const next = Number((STORE_STATE.receiptZoomLevel + deltaOrReset).toFixed(2));
    STORE_STATE.receiptZoomLevel = Math.min(4, Math.max(0.5, next));
  }
  const img = document.getElementById('admin-receipt-zoom-img');
  const lbl = document.getElementById('admin-receipt-zoom-label');
  if (img) {
    img.style.width = `${Math.round(STORE_STATE.receiptZoomLevel * 100)}%`;
    img.style.maxWidth = STORE_STATE.receiptZoomLevel > 1 ? 'none' : '100%';
  }
  if (lbl) lbl.textContent = `${Math.round(STORE_STATE.receiptZoomLevel * 100)}%`;
}

function previewAdminReceipt(reportId) {
  const r = STORE_STATE.paymentReports.find(x => x.id === reportId);
  if (!r || !r.receiptDataUrl) return;
  STORE_STATE.receiptZoomLevel = 1;
  const sym = STORE_STATE.config.currencySymbol;
  const body = document.getElementById('item-detail-modal-body');
  body.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
      <div>
        <div class="text-sm font-extrabold text-white">Comprobante · ${escapeHtml(r.jobCode)} — ${escapeHtml(r.customerName)}</div>
        <div class="text-[11px] text-slate-400">Monto: <strong class="text-emerald-400">${escapeHtml(sym)}${Number(r.amountReported).toFixed(2)}</strong> · Cuenta: ${escapeHtml(r.accountMethod)} · Ref: <strong class="text-white select-all">${escapeHtml(r.reference || 'N/A')}</strong></div>
      </div>
      <button onclick="closeItemDetailModal()" class="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white"><i data-lucide="x" class="w-5 h-5"></i></button>
    </div>

    <!-- Barra de Herramientas de Zoom, Descarga y Limpieza -->
    <div class="flex flex-wrap items-center justify-between gap-2 bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
      <div class="flex items-center gap-1.5">
        <button type="button" onclick="setReceiptZoom(-0.5)" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-700">- Zoom</button>
        <button type="button" onclick="setReceiptZoom('reset')" id="admin-receipt-zoom-label" class="px-2.5 py-1.5 rounded-lg bg-slate-950 text-sky-300 text-xs font-extrabold border border-slate-800">100%</button>
        <button type="button" onclick="setReceiptZoom(0.5)" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-700">+ Zoom</button>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" onclick="downloadPaymentReceipt('${r.id}')" class="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition flex items-center gap-1.5">
          <i data-lucide="download" class="w-3.5 h-3.5"></i>
          <span>Descargar Capture</span>
        </button>
        <button type="button" onclick="deleteReceiptImageOnly('${r.id}', true)" class="px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 text-xs font-bold transition flex items-center gap-1.5">
          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
          <span>Eliminar Capture de la Nube</span>
        </button>
      </div>
    </div>

    <!-- Contenedor con desplazamiento táctil y Zoom -->
    <div class="w-full h-[65vh] overflow-auto rounded-2xl bg-slate-950 border border-slate-800 p-2 flex items-start justify-center">
      <img id="admin-receipt-zoom-img" src="${r.receiptDataUrl}" alt="Comprobante" class="w-full h-auto object-contain rounded-xl transition-all duration-150 mx-auto" />
    </div>
  `;
  document.getElementById('item-detail-modal').classList.remove('hidden');
  if (window.lucide) window.lucide.createIcons();
}

async function downloadPaymentReceipt(reportId) {
  const r = STORE_STATE.paymentReports.find(x => x.id === reportId);
  if (!r || !r.receiptDataUrl) {
    showToast('Este reporte no tiene imagen adjunta', 'error');
    return;
  }
  const safeClient = String(r.customerName || 'cliente').replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeCode = String(r.jobCode || 'pago').replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `Comprobante_${safeCode}_${safeClient}.jpg`;

  if (window.AndroidAdminBridge && typeof window.AndroidAdminBridge.saveImageToDownloads === 'function') {
    window.AndroidAdminBridge.saveImageToDownloads(r.receiptDataUrl, fileName);
    return;
  }

  try {
    let href = r.receiptDataUrl;
    if (!href.startsWith('data:')) {
      const resp = await fetch(href);
      const blob = await resp.blob();
      href = URL.createObjectURL(blob);
    }
    const a = document.createElement('a');
    a.href = href;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (!r.receiptDataUrl.startsWith('data:')) {
      setTimeout(() => URL.revokeObjectURL(href), 4000);
    }
    showToast(`Descargando ${fileName}`, 'success');
  } catch (e) {
    window.open(r.receiptDataUrl, '_blank', 'noopener');
  }
}

async function tryRemoveCloudStorageImage(imageUrl) {
  if (!imageUrl || imageUrl.startsWith('data:')) return;
  try {
    const m = imageUrl.match(/\/storage\/v1\/object\/public\/([^/]+)\/(.+)$/);
    if (m && window.storeCloud && window.storeCloud.client) {
      const bucket = m[1];
      const filePath = decodeURIComponent(m[2]);
      await window.storeCloud.client.storage.from(bucket).remove([filePath]);
    }
  } catch (e) {}
}

async function deleteReceiptImageOnly(reportId, closeModalAfter = false) {
  const r = STORE_STATE.paymentReports.find(x => x.id === reportId);
  if (!r || !r.receiptDataUrl) return;
  await tryRemoveCloudStorageImage(r.receiptDataUrl);
  r.receiptDataUrl = '';
  saveToStorage(STORE_STORAGE_KEYS.PAYMENT_REPORTS, STORE_STATE.paymentReports);
  if (closeModalAfter) closeItemDetailModal();
  renderAdminPaymentReportsList();
  showToast('Imagen del comprobante eliminada de la nube (espacio liberado)', 'success');
}

async function purgeConfirmedReceiptImages() {
  const targets = (STORE_STATE.paymentReports || []).filter(r => r.status === 'Confirmado' && Boolean(r.receiptDataUrl));
  if (!targets.length) {
    showToast('No hay captures pendientes por limpiar en pagos confirmados');
    return;
  }
  for (const r of targets) {
    await tryRemoveCloudStorageImage(r.receiptDataUrl);
    r.receiptDataUrl = '';
  }
  saveToStorage(STORE_STORAGE_KEYS.PAYMENT_REPORTS, STORE_STATE.paymentReports);
  renderAdminPaymentReportsList();
  showToast(`Se eliminaron ${targets.length} capture(s) de pagos confirmados en la nube`, 'success');
}

function confirmPaymentReport(reportId) {
  const r = STORE_STATE.paymentReports.find(x => x.id === reportId);
  if (!r || r.status === 'Confirmado') return;

  r.status = 'Confirmado';
  saveToStorage(STORE_STORAGE_KEYS.PAYMENT_REPORTS, STORE_STATE.paymentReports);

  // Buscar el trabajo vinculado y actualizar saldo + liberar archivos si llega al 100%
  const job = STORE_STATE.activeJobs.find(j => j.id === r.jobId || j.code === r.jobCode);
  let liberated = false;
  if (job) {
    job.paidAmount = Number((Number(job.paidAmount || 0) + Number(r.amountReported || 0)).toFixed(2));
    if (job.paidAmount >= Number(job.totalAmount || 0)) {
      job.paidAmount = Number(job.totalAmount || job.paidAmount);
      job.status = 'Completado';
      job.progress = 100;
      if (Array.isArray(job.deliverables) && job.deliverables.length > 0) {
        job.deliverables = job.deliverables.map(d => ({ ...d, allowDownload: true }));
        liberated = true;
      }
      job.notes = 'Pago confirmado al 100%. Trabajo completado y entregables liberados.';
    } else {
      job.status = 'En progreso';
      job.notes = `Pago parcial confirmado (${STORE_STATE.config.currencySymbol}${job.paidAmount}/${job.totalAmount}).`;
    }
    saveToStorage(STORE_STORAGE_KEYS.ACTIVE_JOBS, STORE_STATE.activeJobs);
  }

  renderAdminPaymentReportsList();
  renderAdminJobsList();
  renderAdminReceivablesManager();
  showToast(liberated
    ? 'Pago confirmado al 100%: trabajo y archivos protegidos LIBERADOS automáticamente'
    : 'Pago confirmado y abonado al trabajo activo');
}

function rejectPaymentReport(reportId) {
  const r = STORE_STATE.paymentReports.find(x => x.id === reportId);
  if (!r) return;
  r.status = 'Rechazado';
  saveToStorage(STORE_STORAGE_KEYS.PAYMENT_REPORTS, STORE_STATE.paymentReports);
  renderAdminPaymentReportsList();
  showToast('Reporte de pago marcado como rechazado', 'error');
}

async function deletePaymentReport(reportId) {
  const r = STORE_STATE.paymentReports.find(x => x.id === reportId);
  if (r && r.receiptDataUrl) {
    await tryRemoveCloudStorageImage(r.receiptDataUrl);
  }
  STORE_STATE.paymentReports = STORE_STATE.paymentReports.filter(x => x.id !== reportId);
  saveToStorage(STORE_STORAGE_KEYS.PAYMENT_REPORTS, STORE_STATE.paymentReports);
  renderAdminPaymentReportsList();
  showToast('Reporte y comprobante eliminados de la nube');
}

// ============================================================================
// PANTALLA DE ESPERA + NOTIFICACIÓN EMERGENTE AL CONFIRMAR PAGO
// ============================================================================

function clearPendingWaitScreen() {
  localStorage.removeItem(STORE_STORAGE_KEYS.LAST_CUSTOMER_PAYMENT);
}

function startAnotherOrderFromWait() {
  clearPendingWaitScreen();
  renderPasarelaModule();
}

function checkCustomerPaymentStatus(manualCheck = false) {
  const lastPay = loadFromStorage(STORE_STORAGE_KEYS.LAST_CUSTOMER_PAYMENT, null);
  if (!lastPay || !lastPay.reportId) return;

  const reports = loadPaymentReports();
  const rep = reports.find(r => r.id === lastPay.reportId);
  if (!rep) return;

  if (rep.status === 'Confirmado' && !lastPay.notifiedConfirmed) {
    lastPay.notifiedConfirmed = true;
    saveToStorage(STORE_STORAGE_KEYS.LAST_CUSTOMER_PAYMENT, lastPay);
    const jobs = loadActiveJobs();
    const job = jobs.find(j => j.id === rep.jobId || j.code === rep.jobCode);
    showCustomerPaymentConfirmedPopup(rep, job);
    if (STORE_STATE.currentView === 'public' && STORE_STATE.publicTab === 'pasarela') {
      renderPasarelaModule();
    }
  } else if (manualCheck) {
    if (rep.status === 'Pendiente') {
      showToast('Aún está pendiente de confirmación por el administrador');
    } else if (rep.status === 'Rechazado') {
      showToast('El reporte fue marcado como rechazado. Contáctanos por WhatsApp.', 'error');
    }
  }
}

function showCustomerPaymentConfirmedPopup(report, job) {
  const sym = STORE_STATE.config.currencySymbol;
  const hasDeliverables = job && Array.isArray(job.deliverables) && job.deliverables.length > 0;
  const isCompleted = job && job.status === 'Completado';
  const waMsg = `¡Hola! Mi pago del pedido *${report.jobCode}* (${report.serviceName}) ya fue confirmado. Quedo atento para recibir/retirar mi servicio o producto.`;
  const body = document.getElementById('item-detail-modal-body');

  body.innerHTML = `
    <div class="text-center space-y-4 py-2">
      <div class="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400 mx-auto">
        <i data-lucide="check-circle-2" class="w-9 h-9"></i>
      </div>
      <div>
        <span class="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
          ¡Pago Confirmado! · ${escapeHtml(report.jobCode)}
        </span>
        <h3 class="text-2xl font-extrabold text-white mt-3">Tu pago ha sido aprobado</h3>
        <p class="text-xs sm:text-sm text-slate-300 mt-1 max-w-md mx-auto">
          ${isCompleted
            ? 'Tu pago se completó al 100%. Ya puedes descargar tus archivos o coordinar la entrega/retiro de tu producto o servicio.'
            : `Confirmamos tu pago de <strong>${escapeHtml(sym)}${Number(report.amountReported).toFixed(2)}</strong>. Tu trabajo ya está activo en progreso.`}
        </p>
      </div>

      <div class="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 text-left text-xs space-y-1">
        <div class="text-slate-400">Servicio / Producto: <strong class="text-white">${escapeHtml(report.serviceName)}</strong></div>
        <div class="text-slate-400">Monto confirmado: <strong class="text-emerald-400">${escapeHtml(sym)}${Number(report.amountReported).toFixed(2)}</strong></div>
      </div>

      <div class="flex flex-col sm:flex-row gap-2.5 pt-2">
        ${hasDeliverables ? `
          <button onclick="closeItemDetailModal(); openJobViewerModal('${job.id}');" class="flex-1 py-3 px-4 rounded-xl font-extrabold text-white bg-astro-gradient">
            Ver / Descargar Entregables
          </button>
        ` : ''}
        <button onclick="closeItemDetailModal(); switchPublicTab('trabajos');" class="flex-1 py-3 px-4 rounded-xl font-bold bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700">
          Ver en Mis Trabajos
        </button>
        <a href="${buildWhatsAppUrl(waMsg, STORE_STATE.config)}" target="_blank" rel="noopener" class="flex-1 py-3 px-4 rounded-xl font-extrabold text-slate-950 bg-[#25D366] hover:bg-[#1ebe5d] text-center">
          Recibir / Buscar por WhatsApp
        </a>
      </div>
    </div>
  `;

  document.getElementById('item-detail-modal').classList.remove('hidden');
  if (window.lucide) window.lucide.createIcons();
}

// ============================================================================
// ADMIN: CUPONES, CÓDIGOS ESPECIALES Y PATROCINADORES / SOCIOS
// ============================================================================

function generateRandomCouponCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'CREATIVE-';
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  const el = document.getElementById('cpn-code');
  if (el) el.value = code;
}

function toggleCouponKindFields() {
  const kind = document.getElementById('cpn-kind') ? document.getElementById('cpn-kind').value : 'asesoria';
  const discWrap = document.getElementById('cpn-discount-wrap');
  const durWrap = document.getElementById('cpn-duration-wrap');
  if (discWrap) discWrap.classList.toggle('hidden', kind !== 'descuento');
  if (durWrap) durWrap.classList.toggle('hidden', kind === 'descuento');
}

function renderCouponScopeOptions() {
  const typeEl = document.getElementById('cpn-scope-type');
  const wrap = document.getElementById('cpn-scope-selector-wrap');
  const listEl = document.getElementById('cpn-scope-options-list');
  if (!typeEl || !wrap || !listEl) return;

  const scopeType = typeEl.value || 'all';
  if (scopeType === 'all') {
    wrap.classList.add('hidden');
    listEl.innerHTML = '';
    return;
  }

  wrap.classList.remove('hidden');
  let options = [];
  if (scopeType === 'items') {
    options = (STORE_STATE.catalog || []).map(i => ({ value: i.id, label: `${i.name} (${i.category})` }));
  } else if (scopeType === 'categories') {
    options = (STORE_STATE.categories || []).map(c => ({ value: c, label: c }));
  } else if (scopeType === 'tags') {
    options = getAllPrivateTagsInCatalog().map(t => ({ value: t, label: `🔒 ${t}` }));
  }

  if (!options.length) {
    listEl.innerHTML = `<span class="text-xs text-slate-400">No hay elementos registrados para esta opción todavía.</span>`;
    return;
  }

  listEl.innerHTML = options.map(opt => `
    <label class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-200 cursor-pointer select-none hover:border-purple-400 transition">
      <input type="checkbox" name="cpn-scope-val" value="${escapeHtml(opt.value)}" class="accent-purple-500 w-3.5 h-3.5 rounded" />
      <span>${escapeHtml(opt.label)}</span>
    </label>
  `).join('');
}

function renderAdminCouponsList() {
  const el = document.getElementById('admin-coupons-list');
  if (!el) return;
  if (!STORE_STATE.coupons.length) {
    el.innerHTML = `<p class="text-xs text-slate-400">No hay cupones ni códigos especiales creados.</p>`;
    return;
  }
  el.innerHTML = STORE_STATE.coupons.map(c => {
    const isDescuento = c.kind === 'descuento';
    const isAsesoria = c.kind === 'asesoria';
    const isTrabajo = c.kind === 'trabajo_gratis';

    let kindLabel = 'Beneficio Especial';
    let kindBg = 'bg-purple-500/20 text-purple-300 border-purple-500/40';
    if (isDescuento) {
      kindLabel = c.discountType === 'fixed' ? `-$${c.discountValue}` : `-${c.discountValue}%`;
      kindBg = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
    } else if (isAsesoria) {
      kindLabel = `Asesoría (${c.durationDays || 8} días)`;
      kindBg = 'bg-sky-500/20 text-sky-300 border-sky-500/40';
    } else if (isTrabajo) {
      kindLabel = `Trabajo Gratis (${c.durationDays || 8} días)`;
      kindBg = 'bg-amber-500/20 text-amber-300 border-amber-500/40';
    }

    const maxUses = c.maxUses !== null && c.maxUses !== undefined ? Number(c.maxUses) : null;
    const usedCount = Number(c.usedCount || 0);
    const isExhausted = maxUses !== null && usedCount >= maxUses;
    const isExpired = c.expires && new Date(c.expires + 'T23:59:59') < new Date();
    const isActive = c.active !== false && !isExhausted && !isExpired;

    const usesLabel = maxUses !== null ? `${usedCount}/${maxUses} usados` : `${usedCount} canjes (Ilimitado)`;
    const redemptions = Array.isArray(c.redemptions) ? c.redemptions : [];

    return `
      <div class="p-4 rounded-2xl bg-slate-900/90 border ${isExhausted ? 'border-rose-500/30 bg-rose-950/10' : 'border-slate-800'} space-y-3 text-xs">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div class="min-w-0 flex items-center gap-2 flex-wrap">
            <span class="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-sky-300 font-mono font-extrabold text-sm tracking-wider">${escapeHtml(c.code)}</span>
            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${kindBg}">${kindLabel}</span>
            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold ${isExhausted ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' : (isActive ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30' : 'bg-slate-800 text-slate-400')}">
              ${isExhausted ? 'Agotado' : (isExpired ? 'Vencido' : (isActive ? 'Activo' : 'Inactivo'))} · ${usesLabel}
            </span>
            ${c.expires ? `<span class="text-amber-300 font-semibold text-[11px]">Vence: ${escapeHtml(c.expires)}</span>` : ''}
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button onclick="toggleCouponActive('${c.id}')" class="px-2.5 py-1 rounded-lg font-bold ${c.active !== false ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'}">
              ${c.active !== false ? 'Activo' : 'Inactivo'}
            </button>
            ${maxUses !== null ? `
              <button onclick="resetCouponUses('${c.id}')" title="Restablecer contador a 0 para que se pueda volver a usar" class="px-2.5 py-1 rounded-lg font-bold bg-amber-500/20 text-amber-300 hover:bg-amber-500/30">
                Reiniciar
              </button>
            ` : ''}
            <button onclick="deleteCoupon('${c.id}')" class="px-2.5 py-1 rounded-lg font-semibold bg-rose-500/15 text-rose-300 hover:bg-rose-500/25">
              Eliminar
            </button>
          </div>
        </div>

        <p class="text-slate-300 text-xs leading-relaxed"><strong class="text-white">Especificaciones:</strong> ${escapeHtml(c.specifications || 'Sin detalle')}</p>
        ${c.scopeType && c.scopeType !== 'all' ? `
          <div class="text-[11px] text-purple-300 bg-purple-500/10 border border-purple-500/25 rounded-xl px-3 py-1.5">
            <strong>Alcance (${c.scopeType === 'tags' ? '🔒 Etiquetas privadas' : (c.scopeType === 'categories' ? 'Áreas' : 'Productos')}):</strong>
            ${c.scopeType === 'tags' ? escapeHtml((c.scopeValues || []).join(', ') + ' → ') : ''}
            <span class="text-emerald-300">${escapeHtml(formatCouponPublicScopeSummary(c))}</span>
          </div>
        ` : ''}

        ${redemptions.length ? `
          <div class="pt-2 border-t border-slate-800/80">
            <div class="text-[11px] font-bold text-slate-400 mb-1.5">Historial de Personas que Canjearon este Código:</div>
            <div class="space-y-1">
              ${redemptions.map(r => `
                <div class="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-950 border border-slate-800/70 text-[11px]">
                  <div class="flex items-center gap-2">
                    <span class="font-bold text-white">${escapeHtml(r.clientName || 'Cliente')}</span>
                    <span class="text-emerald-400 font-mono">${escapeHtml(r.clientPhone || '')}</span>
                    ${r.jobCode ? `<span class="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono text-[10px]">Trabajo: ${escapeHtml(r.jobCode)}</span>` : ''}
                  </div>
                  <span class="text-slate-500">${escapeHtml(r.dateFormatted || r.redeemedAt || '')}</span>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }).join('');
}

function handleSaveCoupon(e) {
  e.preventDefault();
  const code = document.getElementById('cpn-code').value.trim().toUpperCase();
  const kind = document.getElementById('cpn-kind').value;
  const maxUsesRaw = document.getElementById('cpn-max-uses') ? document.getElementById('cpn-max-uses').value : '1';
  const maxUses = maxUsesRaw === 'ilimitado' ? null : Number(maxUsesRaw || 1);
  const durationDays = parseInt(document.getElementById('cpn-duration-days') ? document.getElementById('cpn-duration-days').value : 8) || 8;
  const discountType = document.getElementById('cpn-discount-type') ? document.getElementById('cpn-discount-type').value : 'percent';
  const discountValue = parseFloat(document.getElementById('cpn-discount-val') ? document.getElementById('cpn-discount-val').value : 0) || 0;
  const expires = document.getElementById('cpn-expires') ? document.getElementById('cpn-expires').value : '';
  const specifications = document.getElementById('cpn-specs').value.trim();
  const scopeType = document.getElementById('cpn-scope-type') ? document.getElementById('cpn-scope-type').value : 'all';
  const scopeValues = scopeType === 'all'
    ? []
    : Array.from(document.querySelectorAll('input[name="cpn-scope-val"]:checked')).map(cb => cb.value);
  if (!code) return;

  if (scopeType !== 'all' && !scopeValues.length) {
    showToast('Selecciona al menos un producto, área o etiqueta para el alcance del cupón', 'error');
    return;
  }

  STORE_STATE.coupons.unshift({
    id: 'cpn-' + Date.now(),
    code,
    kind,
    maxUses,
    usedCount: 0,
    durationDays,
    discountType,
    discountValue,
    expires: expires || null,
    specifications,
    scopeType,
    scopeValues,
    active: true,
    redemptions: []
  });

  saveToStorage(STORE_STORAGE_KEYS.COUPONS, STORE_STATE.coupons);
  ['cpn-code', 'cpn-expires', 'cpn-specs'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  if (document.getElementById('cpn-scope-type')) {
    document.getElementById('cpn-scope-type').value = 'all';
    renderCouponScopeOptions();
  }
  renderAdminCouponsList();
  renderAdminNotificationsCenter();
  showToast(`Código ${code} creado exitosamente`, 'success');
}

function resetCouponUses(id) {
  const c = STORE_STATE.coupons.find(x => x.id === id);
  if (!c) return;
  c.usedCount = 0;
  c.active = true;
  saveToStorage(STORE_STORAGE_KEYS.COUPONS, STORE_STATE.coupons);
  renderAdminCouponsList();
  renderAdminNotificationsCenter();
  showToast(`Contador del código ${c.code} reiniciado a 0 usos`, 'success');
}

function toggleCouponActive(id) {
  const c = STORE_STATE.coupons.find(x => x.id === id);
  if (!c) return;
  c.active = c.active === false;
  saveToStorage(STORE_STORAGE_KEYS.COUPONS, STORE_STATE.coupons);
  renderAdminCouponsList();
  renderAdminNotificationsCenter();
}

function deleteCoupon(id) {
  STORE_STATE.coupons = STORE_STATE.coupons.filter(x => x.id !== id);
  saveToStorage(STORE_STORAGE_KEYS.COUPONS, STORE_STATE.coupons);
  renderAdminCouponsList();
  renderAdminNotificationsCenter();
}

function renderCanjeModule() {
  const box = document.getElementById('canje-result-box');
  if (box) box.classList.add('hidden');
}

async function handleRedeemPublicSpecialCode(e) {
  e.preventDefault();
  const codeInput = document.getElementById('canje-code-input');
  const nameInput = document.getElementById('canje-name-input');
  const phoneInput = document.getElementById('canje-phone-input');
  const resultBox = document.getElementById('canje-result-box');

  const rawCode = codeInput ? codeInput.value.trim().toUpperCase() : '';
  const clientName = nameInput ? nameInput.value.trim() : '';
  const clientPhone = phoneInput ? phoneInput.value.trim() : '';

  if (!rawCode || !clientName || !clientPhone) {
    showCouponNoticeModal({
      title: 'Campos incompletos',
      subtitle: 'Formulario de canje',
      tone: 'warning',
      bodyHtml: '<p>Por favor completa tu código, nombre completo y WhatsApp antes de validar.</p>'
    });
    return;
  }

  const alreadyRedeemed = sessionStorage.getItem('astro_redeemed_code_v1');
  if (alreadyRedeemed && alreadyRedeemed !== rawCode) {
    showCouponNoticeModal({
      title: 'Solo puedes canjear 1 código',
      subtitle: 'Límite de canje por sesión',
      tone: 'warning',
      bodyHtml: `
        <p>Ya canjeaste el código <strong class="text-white font-mono">${escapeHtml(alreadyRedeemed)}</strong> en esta sesión.</p>
        <div class="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200">
          Por seguridad y control de cupos, solo se permite canjear <strong>1 código por cliente/sesión</strong>.
        </div>
      `
    });
    return;
  }

  if (window.storeCloud && window.storeCloud.isConnected) {
    await syncAllFromSupabase(false);
  }

  const c = STORE_STATE.coupons.find(x => x.code.toUpperCase() === rawCode);
  if (!c) {
    showCouponNoticeModal({
      title: 'Código no encontrado',
      subtitle: `Código: ${rawCode}`,
      tone: 'error',
      bodyHtml: `<p>El código <strong class="text-white font-mono">${escapeHtml(rawCode)}</strong> no existe o fue escrito incorrectamente.</p>`
    });
    return;
  }

  if (c.active === false) {
    showCouponNoticeModal({
      title: 'Código inactivo o usado',
      subtitle: `Código: ${rawCode}`,
      tone: 'error',
      bodyHtml: `<p>El código <strong class="text-white font-mono">${escapeHtml(rawCode)}</strong> ya fue utilizado o se encuentra inactivo.</p>`
    });
    return;
  }

  if (c.expires && new Date(c.expires + 'T23:59:59') < new Date()) {
    showCouponNoticeModal({
      title: 'Código vencido',
      subtitle: `Venció el ${c.expires}`,
      tone: 'error',
      bodyHtml: `<p>El código <strong class="text-white font-mono">${escapeHtml(rawCode)}</strong> venció el <strong>${escapeHtml(c.expires)}</strong>.</p>`
    });
    return;
  }

  const maxUses = c.maxUses !== null && c.maxUses !== undefined ? Number(c.maxUses) : null;
  const currentUses = Number(c.usedCount || 0);

  if (maxUses !== null && currentUses >= maxUses) {
    c.active = false;
    saveToStorage(STORE_STORAGE_KEYS.COUPONS, STORE_STATE.coupons);
    showCouponNoticeModal({
      title: 'Cupos agotados',
      subtitle: `Código: ${rawCode}`,
      tone: 'error',
      bodyHtml: `<p>El código <strong class="text-white font-mono">${escapeHtml(rawCode)}</strong> ya alcanzó su límite de usos.</p>`
    });
    return;
  }

  c.usedCount = currentUses + 1;
  if (maxUses !== null && c.usedCount >= maxUses) {
    c.active = false;
  }

  if (!Array.isArray(c.redemptions)) c.redemptions = [];
  const now = new Date();
  const dateStr = now.toLocaleDateString();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const redemption = {
    id: 'red-' + Date.now(),
    clientName,
    clientPhone,
    redeemedAt: now.toISOString(),
    dateFormatted: `${dateStr} a las ${timeStr}`,
    jobCode: null
  };

  let linkedJob = null;
  const isFreeService = c.kind === 'asesoria' || c.kind === 'trabajo_gratis' || c.kind === 'especial';

  if (isFreeService) {
    const nextNum = 101 + STORE_STATE.activeJobs.length + Math.floor(Math.random() * 10);
    const jobCode = `SRV-${nextNum}`;
    const days = Number(c.durationDays || 8);
    const endDate = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

    const servText = `${c.kind === 'asesoria' ? 'Asesoría Gratuita' : 'Trabajo Bonificado'}: ${c.specifications}`;
    const accessPin = String(Math.floor(1000 + Math.random() * 9000));
    linkedJob = {
      id: 'job-' + Date.now(),
      code: jobCode,
      accessPin,
      clientName,
      clientPhone,
      serviceName: servText,
      serviceTitle: servText,
      status: 'En progreso',
      durationDays: days,
      startDate: dateStr,
      endDate: endDate.toLocaleDateString(),
      contractDate: dateStr,
      dueDate: endDate.toLocaleDateString(),
      totalAmount: 0,
      paidAmount: 0,
      priceOnRequest: false,
      purchaseMode: 'gratis',
      purchaseDetail: `${days} días de vigencia activa`,
      isFreeBenefit: true,
      couponCode: c.code,
      deliverables: [],
      createdAt: now.toISOString()
    };

    STORE_STATE.activeJobs.unshift(linkedJob);
    saveToStorage(STORE_STORAGE_KEYS.ACTIVE_JOBS, STORE_STATE.activeJobs);
    if (typeof registerMyJobKey === 'function') registerMyJobKey(jobCode, accessPin);
    if (window.storeCloud && window.storeCloud.isConnected) {
      window.storeCloud.registerPrivateJob(linkedJob);
    }
    redemption.jobCode = jobCode;
  }

  c.redemptions.unshift(redemption);
  saveToStorage(STORE_STORAGE_KEYS.COUPONS, STORE_STATE.coupons);
  sessionStorage.setItem('astro_redeemed_code_v1', c.code);

  const scopeSummary = formatCouponPublicScopeSummary(c);
  const pdfResult = await generateAndDeliverPdfReport({
    docType: 'COMPROBANTE DE CANJE DE CÓDIGO',
    fileName: `Canje_${c.code}_${linkedJob ? linkedJob.code : Date.now()}.pdf`,
    code: linkedJob ? linkedJob.code : c.code,
    pin: linkedJob ? linkedJob.accessPin : '',
    customerName: clientName,
    customerPhone: clientPhone,
    planName: isFreeService ? `Beneficio Activo (${c.durationDays || 8} días)` : 'Código Promocional',
    accountMethod: 'Canje Directo',
    reference: c.code,
    items: [{ name: c.specifications || c.code, qty: 1, subtotal: 0 }],
    couponText: `${c.code} (${scopeSummary})`,
    totalAmount: 0,
    payNow: 0,
    notes: `${c.specifications}${c.scopeType && c.scopeType !== 'all' ? ' | ' + scopeSummary : ''}`
  });

  const waMsg = isFreeService
    ? `*CANJE DE CÓDIGO ESPECIAL — ${STORE_STATE.config.brandName}*\n\n` +
      `*Titular:* ${clientName}\n` +
      `*Teléfono:* ${clientPhone}\n` +
      `*Código Canjeado:* ${c.code}\n` +
      `*Beneficio:* ${c.specifications}\n\n` +
      `*Código de Servicio:* ${redemption.jobCode || 'N/A'}\n` +
      (linkedJob?.accessPin ? `*PIN Privado:* ${linkedJob.accessPin}\n` : '') +
      `*Vigencia:* ${c.durationDays || 8} días\n\n` +
      (pdfResult?.pdfUrl
        ? `*Ver PDF del Canje:*\n${pdfResult.pdfUrl}\n\n`
        : `*Comprobante PDF:* ${pdfResult?.fileName || 'Canje.pdf'} (descargado para adjuntar)\n\n`) +
      `Quedo atento(a) para comenzar.`
    : `*VALIDACIÓN DE CÓDIGO — ${STORE_STATE.config.brandName}*\n\n` +
      `*Titular:* ${clientName}\n` +
      `*Teléfono:* ${clientPhone}\n` +
      `*Código:* ${c.code}\n` +
      `*Detalle:* ${c.specifications}\n\n` +
      (pdfResult?.pdfUrl
        ? `*Ver PDF del Canje:*\n${pdfResult.pdfUrl}`
        : `*Comprobante PDF:* ${pdfResult?.fileName || 'Canje.pdf'} (descargado para adjuntar)`);

  const waUrl = buildWhatsAppUrl(waMsg, STORE_STATE.config);

  showCouponNoticeModal({
    title: `¡Código ${c.code} canjeado!`,
    subtitle: 'Comprobante PDF descargado en tu dispositivo',
    tone: 'success',
    bodyHtml: `
      <p><strong class="text-white">Beneficio:</strong> <span class="text-indigo-300 font-bold">${escapeHtml(c.specifications)}</span></p>
      ${c.scopeType && c.scopeType !== 'all' ? `<div class="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 font-semibold">${escapeHtml(scopeSummary)}</div>` : ''}
      ${linkedJob ? `<p>Tu código de seguimiento es <strong class="text-sky-300 font-mono">${escapeHtml(linkedJob.code)}</strong> y tu PIN privado es <strong class="text-amber-300 font-mono">${escapeHtml(linkedJob.accessPin)}</strong>.</p>` : ''}
    `
  });

  if (resultBox) {
    resultBox.classList.remove('hidden');
    resultBox.innerHTML = `
      <div class="flex items-center gap-2 text-emerald-400 font-extrabold text-sm sm:text-base">
        <i data-lucide="check-circle" class="w-5 h-5"></i>
        <span>¡Código Canjeado con Éxito!</span>
      </div>
      <div class="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5 text-xs">
        <div><strong class="text-white">Beneficio:</strong> <span class="text-indigo-300 font-bold">${escapeHtml(c.specifications)}</span></div>
        ${c.scopeType && c.scopeType !== 'all' ? `<div><strong class="text-white">Productos / Áreas afectadas:</strong> <span class="text-emerald-300 font-semibold">${escapeHtml(formatCouponPublicScopeSummary(c))}</span></div>` : ''}
        ${linkedJob ? `
          <div><strong class="text-white">Código de Trabajo / Servicio:</strong> <span class="text-sky-300 font-mono font-bold">${linkedJob.code}</span> · <strong class="text-white">PIN privado:</strong> <span class="text-amber-300 font-mono font-bold">${linkedJob.accessPin}</span></div>
          <div><strong class="text-white">Duración Asignada:</strong> <span class="text-amber-300 font-bold">${linkedJob.durationDays} días</span> (Inicia: ${linkedJob.startDate} · Culmina: ${linkedJob.endDate})</div>
        ` : ''}
        <div><strong class="text-white">Titular:</strong> <span class="text-slate-200">${escapeHtml(clientName)} (${escapeHtml(clientPhone)})</span></div>
      </div>
      <div class="flex flex-col sm:flex-row gap-2 pt-2">
        <a href="${waUrl}" target="_blank" rel="noopener" class="flex-1 py-3 px-4 rounded-xl font-extrabold text-slate-950 bg-[#25D366] hover:bg-[#1ebe5d] transition text-center flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20">
          <i data-lucide="message-circle" class="w-4 h-4"></i>
          <span>Coordinar Servicio por WhatsApp</span>
        </a>
        ${linkedJob ? `
          <button onclick="switchPublicTab('trabajos')" class="py-3 px-4 rounded-xl font-bold bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 transition">
            Ver en Trabajos Activos
          </button>
        ` : ''}
      </div>
    `;
    if (window.lucide) window.lucide.createIcons();
  }

  showToast('¡Código canjeado y activado exitosamente!', 'success');
}

function renderAdminNotificationsCenter() {
  const listEl = document.getElementById('admin-notifications-list');
  const countBadge = document.getElementById('admin-notif-count-badge');
  const headerBadge = document.getElementById('admin-header-notif-badge');
  if (!listEl) return;

  const alerts = [];
  const now = new Date();

  const jobs = Array.isArray(STORE_STATE.activeJobs) ? STORE_STATE.activeJobs : [];
  jobs.forEach(j => {
    if (j.status !== 'Completado' && j.durationDays && (j.createdAt || j.startDate)) {
      const start = j.createdAt ? new Date(j.createdAt) : new Date(j.startDate);
      const totalMs = Number(j.durationDays) * 24 * 60 * 60 * 1000;
      const end = new Date(start.getTime() + totalMs);
      const diffMs = end.getTime() - now.getTime();
      const diffDays = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
      const elapsedDays = Math.max(1, Math.floor((now.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)) + 1);

      if (diffDays <= 0) {
        alerts.push({
          type: 'danger',
          title: `⏳ Plazo Culminado: ${escapeHtml(j.clientName)}`,
          message: `El servicio "${escapeHtml(j.serviceTitle)}" cumplió su plazo de ${j.durationDays} días (${j.endDate || 'Vencido'}).`,
          clientPhone: j.clientPhone,
          waReminder: `¡Hola ${j.clientName}! Te escribimos de Creative Store para notificarte que el plazo de ${j.durationDays} días de tu servicio "${j.serviceTitle}" ha culminado hoy. ¿Deseas coordinar entregables o renovar?`
        });
      } else if (diffDays <= 2) {
        alerts.push({
          type: 'warning',
          title: `⚠️ Por Vencer en ${diffDays} día(s): ${escapeHtml(j.clientName)}`,
          message: `El servicio "${escapeHtml(j.serviceTitle)}" está en su Día ${elapsedDays} de ${j.durationDays}. Vence el ${j.endDate || 'pronto'}.`,
          clientPhone: j.clientPhone,
          waReminder: `¡Hola ${j.clientName}! Te escribimos de Creative Store para recordarte que a tu servicio "${j.serviceTitle}" le quedan ${diffDays} día(s) de vigencia activa.`
        });
      }
    }
  });

  const coupons = Array.isArray(STORE_STATE.coupons) ? STORE_STATE.coupons : [];
  coupons.forEach(c => {
    const redemptions = Array.isArray(c.redemptions) ? c.redemptions : [];
    redemptions.slice(0, 3).forEach(r => {
      alerts.push({
        type: 'info',
        title: `🎁 Canje de Código: ${escapeHtml(c.code)}`,
        message: `${escapeHtml(r.clientName)} canjeó "${escapeHtml(c.specifications)}" el ${r.dateFormatted || ''} (WhatsApp: ${escapeHtml(r.clientPhone)}).`,
        clientPhone: r.clientPhone,
        waReminder: `¡Hola ${r.clientName}! Hemos recibido el canje de tu código ${c.code} en Creative Store.`
      });
    });
  });

  const pendingReports = (STORE_STATE.paymentReports || []).filter(r => r.status === 'pendiente');
  if (pendingReports.length > 0) {
    alerts.push({
      type: 'warning',
      title: `💰 ${pendingReports.length} Pago(s) Reportado(s) Pendiente(s)`,
      message: `Tienes reportes de pago de clientes en espera de verificación en la pestaña Comprobantes y Cobros.`
    });
  }

  const totalCount = alerts.length;
  if (countBadge) countBadge.textContent = `${totalCount} alerta(s)`;
  if (headerBadge) headerBadge.textContent = totalCount;

  if (!alerts.length) {
    listEl.innerHTML = `
      <div class="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400 flex items-center gap-2">
        <i data-lucide="check" class="w-4 h-4 text-emerald-400"></i>
        <span>Todo al día. No hay alertas de vencimiento pendientes en este momento.</span>
      </div>
    `;
    if (window.lucide) window.lucide.createIcons();
    return;
  }

  listEl.innerHTML = alerts.map(a => {
    let borderClass = 'border-amber-500/30 bg-amber-950/20';
    let textClass = 'text-amber-300';
    if (a.type === 'danger') {
      borderClass = 'border-rose-500/40 bg-rose-950/20';
      textClass = 'text-rose-300';
    } else if (a.type === 'info') {
      borderClass = 'border-indigo-500/30 bg-indigo-950/20';
      textClass = 'text-indigo-300';
    }

    return `
      <div class="p-3.5 rounded-xl border ${borderClass} flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div class="space-y-0.5 min-w-0">
          <div class="font-extrabold ${textClass}">${a.title}</div>
          <div class="text-slate-300 text-[11px] leading-relaxed">${a.message}</div>
        </div>
        ${a.clientPhone && a.waReminder ? `
          <a href="${buildWhatsAppUrl(a.waReminder, { whatsappNumber: a.clientPhone.replace(/\D/g, '') })}" target="_blank" rel="noopener" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 font-bold text-[11px] border border-slate-700 shrink-0 flex items-center gap-1.5 self-start sm:self-auto transition">
            <i data-lucide="send" class="w-3 h-3"></i>
            <span>Avisar por WhatsApp</span>
          </a>
        ` : ''}
      </div>
    `;
  }).join('');

  if (window.lucide) window.lucide.createIcons();
}

function renderAdminSponsorsList() {
  const el = document.getElementById('admin-sponsors-list');
  if (!el) return;
  if (!STORE_STATE.sponsors.length) {
    el.innerHTML = `<p class="text-xs text-slate-400">No hay divisiones, socios ni patrocinios registrados.</p>`;
    return;
  }
  el.innerHTML = STORE_STATE.sponsors.map(s => {
    const clsMeta = getSponsorClassificationMeta(s.classification || 'socio');
    const imgSrc = s.imageUrl ? normalizeExternalImageUrl(s.imageUrl) : '';
    return `
      <div class="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div class="flex items-center gap-2.5 min-w-0">
          ${imgSrc ? `<img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(s.name)}" class="w-9 h-9 rounded-lg object-cover border border-slate-700 shrink-0" />` : ''}
          <div class="min-w-0 space-y-0.5">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="px-2 py-0.5 rounded text-[10px] font-bold border ${clsMeta.badgeCls}">${escapeHtml(clsMeta.label)}</span>
              <span class="font-bold text-white">${escapeHtml(s.name)}</span>
              <span class="text-amber-300 font-semibold">${escapeHtml(s.role)}</span>
            </div>
            <div class="text-slate-400 truncate">${escapeHtml(s.description)}${s.url ? ` · <span class="text-sky-400">${escapeHtml(s.url)}</span>` : ''}</div>
          </div>
        </div>
        <div class="flex gap-2 shrink-0">
          <button type="button" onclick="editSponsor('${s.id}')" class="px-2.5 py-1 rounded-lg font-semibold bg-slate-800 text-sky-300">Editar</button>
          <button type="button" onclick="deleteSponsor('${s.id}')" class="px-2.5 py-1 rounded-lg font-semibold bg-rose-500/15 text-rose-300">Eliminar</button>
        </div>
      </div>
    `;
  }).join('');
}

async function handleSponsorLogoFileUpload(event) {
  const file = event.target?.files?.[0];
  if (!file) return;
  try {
    const compressed = await compressImageFile(file, 500, 0.85);
    const finalUrl = window.storeCloud
      ? await window.storeCloud.uploadImageToConfiguredCloud(file, compressed)
      : compressed;
    const input = document.getElementById('spn-image-url');
    if (input) input.value = finalUrl;
    showToast('Logo cargado correctamente', 'success');
  } catch (e) {
    showToast('No se pudo cargar el logo', 'error');
  } finally {
    event.target.value = '';
  }
}

function handleSaveSponsor(e) {
  e.preventDefault();
  const classification = document.getElementById('spn-classification')?.value || 'socio';
  const name = document.getElementById('spn-name').value.trim();
  const role = document.getElementById('spn-role').value.trim();
  const url = document.getElementById('spn-url').value.trim();
  const description = document.getElementById('spn-desc').value.trim();
  const imageUrl = document.getElementById('spn-image-url')?.value.trim() || '';

  const data = {
    classification,
    name,
    role,
    url,
    imageUrl,
    description
  };

  if (STORE_STATE.editingSponsorId) {
    const idx = STORE_STATE.sponsors.findIndex(x => x.id === STORE_STATE.editingSponsorId);
    if (idx !== -1) STORE_STATE.sponsors[idx] = { ...STORE_STATE.sponsors[idx], ...data };
  } else {
    STORE_STATE.sponsors.unshift({ id: 'spn-' + Date.now(), ...data });
  }
  saveToStorage(STORE_STORAGE_KEYS.SPONSORS, STORE_STATE.sponsors);
  cancelEditSponsor();
  renderAdminSponsorsList();
  showToast('Registro guardado en Ecosistema y Divisiones');
}

function editSponsor(id) {
  const s = STORE_STATE.sponsors.find(x => x.id === id);
  if (!s) return;
  STORE_STATE.editingSponsorId = id;
  const titleEl = document.getElementById('admin-spn-form-title');
  const cancelBtn = document.getElementById('admin-spn-cancel-edit');
  if (titleEl) titleEl.textContent = 'Editar Registro (División / Socio / Patrocinio)';
  if (cancelBtn) cancelBtn.classList.remove('hidden');

  if (document.getElementById('spn-classification')) document.getElementById('spn-classification').value = s.classification || 'socio';
  document.getElementById('spn-name').value = s.name || '';
  document.getElementById('spn-role').value = s.role || '';
  document.getElementById('spn-url').value = s.url || '';
  if (document.getElementById('spn-image-url')) document.getElementById('spn-image-url').value = s.imageUrl || '';
  document.getElementById('spn-desc').value = s.description || '';
  scrollToCardForm('admin-spn-form-card');
}

function cancelEditSponsor() {
  STORE_STATE.editingSponsorId = null;
  const titleEl = document.getElementById('admin-spn-form-title');
  const cancelBtn = document.getElementById('admin-spn-cancel-edit');
  if (titleEl) titleEl.textContent = '3. Ecosistema, Divisiones y Alianzas';
  if (cancelBtn) cancelBtn.classList.add('hidden');
  ['spn-name', 'spn-role', 'spn-url', 'spn-image-url', 'spn-desc'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  if (document.getElementById('spn-classification')) document.getElementById('spn-classification').value = 'division';
}

function deleteSponsor(id) {
  STORE_STATE.sponsors = STORE_STATE.sponsors.filter(x => x.id !== id);
  saveToStorage(STORE_STORAGE_KEYS.SPONSORS, STORE_STATE.sponsors);
  if (STORE_STATE.editingSponsorId === id) cancelEditSponsor();
  renderAdminSponsorsList();
}

// ============================================================================
// ADMIN: GESTOR COMPLETO DE PAGOS Y CUENTAS POR COBRAR (QUIÉN ME DEBE Y NO)
// ============================================================================

function setLedgerFilter(filterKey) {
  STORE_STATE.ledgerFilter = filterKey;
  ['todos', 'deben', 'aldia', 'vencidos'].forEach(k => {
    const btn = document.getElementById(`fin-filter-${k}`);
    if (!btn) return;
    btn.className = k === filterKey
      ? 'px-3 py-1 rounded-lg text-[11px] font-bold bg-sky-600 text-white'
      : 'px-3 py-1 rounded-lg text-[11px] font-medium text-slate-300';
  });
  renderAdminReceivablesManager();
}

function handleLedgerSearch(val) {
  STORE_STATE.ledgerSearch = val.trim().toLowerCase();
  renderAdminReceivablesManager();
}

function renderAdminReceivablesManager() {
  const listEl = document.getElementById('admin-receivables-list');
  if (!listEl) return;

  const sym = STORE_STATE.config.currencySymbol;
  const usdRate = STORE_STATE.bcvRates?.usd || 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let totalCollected = 0;
  let totalReceivable = 0;
  let totalCost = 0;
  let debtorsCount = 0;
  let paidUpCount = 0;

  STORE_STATE.activeJobs.forEach(j => {
    const total = Number(j.totalAmount || 0);
    const paid = Number(j.paidAmount || 0);
    const debt = Math.max(0, total - paid);
    totalCollected += paid;
    totalReceivable += debt;
    totalCost += Number(j.costTotal || 0);
    if (debt > 0) debtorsCount += 1;
    else paidUpCount += 1;
  });

  const netProfit = totalCollected - totalCost;
  const resaleItems = (STORE_STATE.catalog || []).filter(i => hasFixedPrice(i) && i.costPrice !== null && i.costPrice !== undefined);
  const potentialMargin = resaleItems.reduce((s, i) => s + (Number(i.price) - Number(i.costPrice)), 0);

  const pendingReports = STORE_STATE.paymentReports.filter(r => r.status === 'Pendiente');
  const pendingAmt = pendingReports.reduce((s, r) => s + Number(r.amountReported || 0), 0);

  const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setTxt('fin-stat-collected', `${sym}${totalCollected.toFixed(2)}`);
  setTxt('fin-stat-collected-bs', formatBs(totalCollected, usdRate));
  setTxt('fin-stat-receivable', `${sym}${totalReceivable.toFixed(2)}`);
  setTxt('fin-stat-receivable-bs', formatBs(totalReceivable, usdRate));
  setTxt('fin-stat-pending-count', pendingReports.length);
  setTxt('fin-stat-pending-amt', `${sym}${pendingAmt.toFixed(2)} reportados`);
  setTxt('fin-stat-clients-ratio', `${debtorsCount} deben · ${paidUpCount} al día`);
  setTxt('fin-stat-cost', `${sym}${totalCost.toFixed(2)}`);
  const netProfitEl = document.getElementById('fin-stat-net-profit');
  if (netProfitEl) {
    netProfitEl.textContent = `${netProfit >= 0 ? '' : '-'}${sym}${Math.abs(netProfit).toFixed(2)}`;
    netProfitEl.className = `text-lg font-extrabold mt-0.5 ${netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`;
  }
  setTxt(
    'fin-stat-catalog-margin',
    resaleItems.length
      ? `${resaleItems.length} producto(s) · Suma margen: +${sym}${potentialMargin.toFixed(2)}`
      : 'Sin productos de reventa registrados'
  );

  const filtered = STORE_STATE.activeJobs.filter(j => {
    const debt = Math.max(0, Number(j.totalAmount || 0) - Number(j.paidAmount || 0));
    const due = j.dueDate ? new Date(j.dueDate + 'T00:00:00') : null;
    const isExpired = Boolean(due && !isNaN(due.getTime()) && due < today && debt > 0);

    if (STORE_STATE.ledgerFilter === 'deben' && debt <= 0) return false;
    if (STORE_STATE.ledgerFilter === 'aldia' && debt > 0) return false;
    if (STORE_STATE.ledgerFilter === 'vencidos' && !isExpired) return false;

    const q = STORE_STATE.ledgerSearch;
    if (q) {
      const hit = j.clientName.toLowerCase().includes(q) ||
        j.code.toLowerCase().includes(q) ||
        j.serviceName.toLowerCase().includes(q);
      if (!hit) return false;
    }
    return true;
  });

  if (!filtered.length) {
    listEl.innerHTML = `<p class="text-xs text-slate-400">No hay registros en esta vista.</p>`;
    return;
  }

  listEl.innerHTML = filtered.map(j => {
    const total = Number(j.totalAmount || 0);
    const paid = Number(j.paidAmount || 0);
    const debt = Math.max(0, total - paid);
    const due = j.dueDate ? new Date(j.dueDate + 'T00:00:00') : null;
    const isExpired = Boolean(due && !isNaN(due.getTime()) && due < today && debt > 0);

    const isQuoteOnly = Boolean(j.priceOnRequest && total <= 0);
    const statusTag = isQuoteOnly
      ? `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">Por cotizar</span>`
      : debt <= 0
      ? `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">Al día (100%)</span>`
      : isExpired
      ? `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">Vencido · Debe ${escapeHtml(sym)}${debt.toFixed(2)}</span>`
      : `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">Debe ${escapeHtml(sym)}${debt.toFixed(2)}</span>`;

    const waReminder = isQuoteOnly
      ? `¡Hola *${j.clientName}*! Te escribimos sobre la cotización de *${j.serviceName}* (${j.code}).`
      : `¡Hola *${j.clientName}*! Te recordamos tu saldo pendiente de *${sym}${debt.toFixed(2)}* (${formatBs(debt, usdRate)}) correspondiente a *${j.serviceName}* (${j.code}), con fecha límite ${formatJobDate(j.dueDate)}.`;

    return `
      <div class="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div class="min-w-0 space-y-1 text-xs">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 font-extrabold">${escapeHtml(j.code)}</span>
            <span class="font-bold text-white text-sm">${escapeHtml(j.clientName)}</span>
            ${statusTag}
          </div>
          <div class="text-slate-300">${escapeHtml(j.serviceName)} · <span class="text-slate-400">Contrato: ${formatJobDate(j.contractDate)} | Vence: ${formatJobDate(j.dueDate)}</span></div>
          ${isQuoteOnly ? `
            <div class="text-amber-300 font-semibold pt-0.5">Sin monto fijo asignado (por cotizar)</div>
          ` : `
            <div class="flex flex-wrap gap-3 pt-0.5">
              <span class="text-slate-400">Total: <strong class="text-white">${escapeHtml(sym)}${total.toFixed(2)}</strong></span>
              <span class="text-slate-400">Pagado: <strong class="text-emerald-400">${escapeHtml(sym)}${paid.toFixed(2)}</strong></span>
              <span class="text-slate-400">Saldo: <strong class="${debt > 0 ? 'text-rose-400' : 'text-emerald-400'}">${escapeHtml(sym)}${debt.toFixed(2)} (${formatBs(debt, usdRate)})</strong></span>
              ${Number(j.costTotal || 0) > 0 ? `<span class="text-amber-300">Costo: <strong>${escapeHtml(sym)}${Number(j.costTotal).toFixed(2)}</strong> · Ganancia: <strong class="${(paid - Number(j.costTotal)) >= 0 ? 'text-emerald-300' : 'text-rose-300'}">${(paid - Number(j.costTotal)) >= 0 ? '+' : '-'}${escapeHtml(sym)}${Math.abs(paid - Number(j.costTotal)).toFixed(2)}</strong></span>` : ''}
            </div>
          `}
        </div>

        <div class="flex flex-wrap items-center gap-2 shrink-0">
          ${isQuoteOnly ? `
            <a href="${buildWhatsAppUrl(waReminder, STORE_STATE.config)}" target="_blank" rel="noopener" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#25D366] hover:bg-[#1ebe5d] text-slate-950 transition">Enviar Cotización WhatsApp</a>
          ` : debt > 0 ? `
            <a href="${buildWhatsAppUrl(waReminder, STORE_STATE.config)}" target="_blank" rel="noopener" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#25D366] hover:bg-[#1ebe5d] text-slate-950 transition">Cobrar WhatsApp</a>
            <button onclick="openManualAbonoModal('${j.id}')" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white transition">+ Abono Manual</button>
            <button onclick="markJobFullyPaidAndRelease('${j.id}')" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition">Saldar 100% y Liberar</button>
          ` : `
            <span class="text-xs font-bold text-emerald-400 px-2">Cuenta saldada</span>
          `}
        </div>
      </div>
    `;
  }).join('');
}

function openManualAbonoModal(jobId) {
  const j = STORE_STATE.activeJobs.find(x => x.id === jobId);
  if (!j) return;
  const sym = STORE_STATE.config.currencySymbol;
  const debt = Math.max(0, Number(j.totalAmount || 0) - Number(j.paidAmount || 0));
  const body = document.getElementById('item-detail-modal-body');

  body.innerHTML = `
    <div class="flex items-center justify-between border-b border-slate-800 pb-3">
      <div>
        <h3 class="text-base font-extrabold text-white">Registrar Abono Manual · ${escapeHtml(j.code)}</h3>
        <p class="text-xs text-slate-400">${escapeHtml(j.clientName)} · Debe: ${escapeHtml(sym)}${debt.toFixed(2)}</p>
      </div>
      <button onclick="closeItemDetailModal()" class="p-2 rounded-xl bg-slate-800 text-slate-300"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <form onsubmit="submitManualAbono(event, '${j.id}')" class="space-y-3">
      <div>
        <label class="block text-xs text-slate-300 font-semibold mb-1">Monto recibido (${escapeHtml(sym)}) *</label>
        <input id="manual-abono-amt" type="number" step="0.01" min="0.01" max="${debt.toFixed(2)}" value="${debt.toFixed(2)}" required class="w-full bg-slate-900 text-white text-sm px-3.5 py-2.5 rounded-xl border border-slate-700" />
      </div>
      <div>
        <label class="block text-xs text-slate-300 font-semibold mb-1">Método / Nota</label>
        <input id="manual-abono-note" type="text" placeholder="Ej. Efectivo / Pago Móvil directo" class="w-full bg-slate-900 text-white text-sm px-3.5 py-2.5 rounded-xl border border-slate-700" />
      </div>
      <button type="submit" class="w-full py-3 rounded-xl font-bold text-white bg-astro-gradient">Guardar Abono</button>
    </form>
  `;
  document.getElementById('item-detail-modal').classList.remove('hidden');
  if (window.lucide) window.lucide.createIcons();
}

function submitManualAbono(e, jobId) {
  e.preventDefault();
  const j = STORE_STATE.activeJobs.find(x => x.id === jobId);
  if (!j) return;
  const amt = parseFloat(document.getElementById('manual-abono-amt').value) || 0;
  const note = document.getElementById('manual-abono-note').value.trim() || 'Registro manual Admin';

  STORE_STATE.paymentReports.unshift({
    id: 'pay-' + Date.now(),
    jobId: j.id,
    jobCode: j.code,
    customerName: j.clientName,
    serviceName: j.serviceName,
    planName: 'Manual Admin',
    totalAmount: Number(j.totalAmount || 0),
    amountReported: Number(amt.toFixed(2)),
    accountMethod: note,
    reference: 'Manual',
    receiptDataUrl: '',
    status: 'Confirmado',
    createdAt: new Date().toISOString()
  });
  saveToStorage(STORE_STORAGE_KEYS.PAYMENT_REPORTS, STORE_STATE.paymentReports);

  j.paidAmount = Number((Number(j.paidAmount || 0) + amt).toFixed(2));
  let liberated = false;
  if (j.paidAmount >= Number(j.totalAmount || 0)) {
    j.paidAmount = Number(j.totalAmount || j.paidAmount);
    j.status = 'Completado';
    j.progress = 100;
    if (Array.isArray(j.deliverables) && j.deliverables.length > 0) {
      j.deliverables = j.deliverables.map(d => ({ ...d, allowDownload: true }));
      liberated = true;
    }
  }
  saveToStorage(STORE_STORAGE_KEYS.ACTIVE_JOBS, STORE_STATE.activeJobs);

  closeItemDetailModal();
  renderAdminPaymentReportsList();
  renderAdminJobsList();
  renderAdminReceivablesManager();
  showToast(liberated ? 'Saldo completado y archivos liberados automáticamente' : 'Abono manual registrado');
}

function markJobFullyPaidAndRelease(jobId) {
  const j = STORE_STATE.activeJobs.find(x => x.id === jobId);
  if (!j) return;
  const remaining = Math.max(0, Number(j.totalAmount || 0) - Number(j.paidAmount || 0));
  if (remaining > 0) {
    STORE_STATE.paymentReports.unshift({
      id: 'pay-' + Date.now(),
      jobId: j.id,
      jobCode: j.code,
      customerName: j.clientName,
      serviceName: j.serviceName,
      planName: 'Saldado por Admin',
      totalAmount: Number(j.totalAmount || 0),
      amountReported: Number(remaining.toFixed(2)),
      accountMethod: 'Confirmado por Admin',
      reference: 'Saldado 100%',
      receiptDataUrl: '',
      status: 'Confirmado',
      createdAt: new Date().toISOString()
    });
    saveToStorage(STORE_STORAGE_KEYS.PAYMENT_REPORTS, STORE_STATE.paymentReports);
  }
  j.paidAmount = Number(j.totalAmount || 0);
  j.status = 'Completado';
  j.progress = 100;
  if (Array.isArray(j.deliverables) && j.deliverables.length > 0) {
    j.deliverables = j.deliverables.map(d => ({ ...d, allowDownload: true }));
  }
  saveToStorage(STORE_STORAGE_KEYS.ACTIVE_JOBS, STORE_STATE.activeJobs);
  renderAdminPaymentReportsList();
  renderAdminJobsList();
  renderAdminReceivablesManager();
  showToast('Cuenta saldada al 100% y trabajo liberado');
}

// ============================================================================
// SINCRONIZACIÓN SUPABASE + CONFIGURACIÓN DE NUBE EXTERNA DE IMÁGENES
// ============================================================================

function refreshUIWithoutDisruptingUser(onlyPaymentCheck = false) {
  if (STORE_STATE.currentView === 'public') {
    checkCustomerPaymentStatus(false);
    if (onlyPaymentCheck) return;

    renderCommonPublicTexts();
    const t = STORE_STATE.publicTab;
    if (t === 'inicio') renderHomeModule();
    else if (t === 'catalogo') {
      if (!isUserInteractingWithForm()) populateCatalogSelectors();
      renderCatalog();
    } else if (t === 'proyectos') {
      renderProjectsModule();
    } else if (t === 'trabajos') {
      renderTrabajosModule();
    } else if (t === 'pasarela') {
      if (!hasFormInputActivityIn('pasarela-content-container')) {
        renderPasarelaModule();
      }
    } else if (t === 'contacto') {
      renderContactoModule();
    }

    if (!hasFormInputActivityIn('cart-drawer')) renderCart();
    if (window.lucide) window.lucide.createIcons();
    return;
  }

  if (STORE_STATE.isAdminAuthenticated) {
    applyStoreThemePalette(STORE_STATE.config?.themeColor || '#10B981');
    renderAdminClassificationUI();
    if (!hasFormInputActivityIn('admin-item-form-card')) {
      renderAdminItemPlansCheckboxes();
      renderAdminItemAccountsSelector();
    }
    renderAdminCatalogList();
    renderAdminProjectsList();
    renderAdminJobsList();
    renderAdminPaymentReportsList();
    renderAdminReceivablesManager();
    renderAdminAccountsList();
    renderAdminPlansList();
    renderAdminCouponsList();
    renderAdminSponsorsList();
    renderAdminNotificationsCenter();
    renderAdminTrustedDevices();
    if (!hasFormInputActivityIn('admin-panel-tienda')) {
      const c = STORE_STATE.config;
      const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
      setVal('cfg-brand-name', c.brandName);
      setVal('cfg-tagline', c.tagline);
      setVal('cfg-wa-number', c.whatsappNumber);
      setVal('cfg-admin-email', c.adminEmail || '');
      setVal('cfg-currency', c.currencySymbol);
      setVal('cfg-hero-greeting', c.heroGreeting);
      setVal('cfg-hero-highlight', c.heroHighlight);
      setVal('cfg-hero-subtitle', c.heroSubtitle);
      setVal('cfg-welcome-msg', c.welcomeMessage);
    }
    if (window.lucide) window.lucide.createIcons();
  }
}

async function syncAllFromSupabase(showFeedback = false, options = {}) {
  if (typeof isSimulatorModeEnabled === 'function' && isSimulatorModeEnabled()) return false;
  if (!window.storeCloud || !window.storeCloud.isConnected) return false;
  const map = await window.storeCloud.pullAllFromCloud();
  if (!map) return false;

  const applyKey = (storageKey, stateSetter) => {
    if (map[storageKey] !== undefined) {
      _baseSaveToStorage(storageKey, map[storageKey]);
      stateSetter(map[storageKey]);
    }
  };

  applyKey(STORE_STORAGE_KEYS.CONFIG, v => {
    STORE_STATE.config = loadStoreConfig();
    if (STORE_STATE.config.adminPassword) {
      localStorage.setItem(STORE_STORAGE_KEYS.ADMIN_PASS, STORE_STATE.config.adminPassword);
    }
    if (!STORE_STATE.isAdminAuthenticated && isCurrentDeviceTrusted() && !sessionStorage.getItem('astro_admin_manual_logout')) {
      STORE_STATE.isAdminAuthenticated = true;
      sessionStorage.setItem(STORE_STORAGE_KEYS.ADMIN_AUTH, 'true');
    }
  });
  applyKey(STORE_STORAGE_KEYS.CATALOG, v => { if (Array.isArray(v)) STORE_STATE.catalog = loadCatalogItems(); });
  applyKey(STORE_STORAGE_KEYS.SALES_CATALOGS, v => { if (Array.isArray(v)) STORE_STATE.salesCatalogs = v; });
  applyKey(STORE_STORAGE_KEYS.CATEGORIES, v => { if (Array.isArray(v)) STORE_STATE.categories = v; });
  applyKey(STORE_STORAGE_KEYS.PROJECTS, v => { if (Array.isArray(v)) STORE_STATE.projects = v; });

  // Capa 2 de seguridad para Trabajos Activos: Admin lee todo por RPC, Público lee solo sus códigos+PIN
  const isAdminCtx = STORE_STATE.isAdminAuthenticated || document.body?.dataset?.page === 'admin';
  let jobsHandledByRpc = false;
  if (isAdminCtx && typeof window.storeCloud.adminPullAllJobs === 'function') {
    const res = await window.storeCloud.adminPullAllJobs();
    if (res.supported) {
      jobsHandledByRpc = true;
      if (res.jobs.length > 0 || !Array.isArray(map[STORE_STORAGE_KEYS.ACTIVE_JOBS]) || map[STORE_STORAGE_KEYS.ACTIVE_JOBS].length === 0) {
        _baseSaveToStorage(STORE_STORAGE_KEYS.ACTIVE_JOBS, res.jobs);
        STORE_STATE.activeJobs = res.jobs;
      } else {
        // Primera migración automática si había trabajos viejos en store_collections
        STORE_STATE.activeJobs = map[STORE_STORAGE_KEYS.ACTIVE_JOBS];
        _baseSaveToStorage(STORE_STORAGE_KEYS.ACTIVE_JOBS, STORE_STATE.activeJobs);
        window.storeCloud.adminSyncAllJobs(STORE_STATE.activeJobs);
      }
    }
  } else if (!isAdminCtx && typeof window.storeCloud.pullAuthorizedJobs === 'function') {
    const myKeys = typeof loadMyJobKeys === 'function' ? loadMyJobKeys() : [];
    const res = await window.storeCloud.pullAuthorizedJobs(myKeys);
    if (res.supported) {
      jobsHandledByRpc = true;
      _baseSaveToStorage(STORE_STORAGE_KEYS.ACTIVE_JOBS, res.jobs);
      STORE_STATE.activeJobs = res.jobs;
    }
  }
  if (!jobsHandledByRpc) {
    applyKey(STORE_STORAGE_KEYS.ACTIVE_JOBS, v => { if (Array.isArray(v)) STORE_STATE.activeJobs = v; });
  }

  const prevReportIds = new Set((STORE_STATE.paymentReports || []).map(r => r.id));
  applyKey(STORE_STORAGE_KEYS.PAYMENT_REPORTS, v => {
    if (Array.isArray(v)) {
      STORE_STATE.paymentReports = v;
      if (isAdminCtx && prevReportIds.size > 0) {
        const newest = v.find(r => r && r.status === 'Pendiente' && !prevReportIds.has(r.id));
        if (newest) {
          showToast(`Nuevo pago reportado: ${newest.customerName} (${newest.jobCode})`);
          if (window.AndroidAdminBridge && typeof window.AndroidAdminBridge.showNativeNotification === 'function') {
            window.AndroidAdminBridge.showNativeNotification(
              `Nuevo pago: ${newest.jobCode}`,
              `${newest.customerName} reportó $${Number(newest.amountReported || 0).toFixed(2)} (${newest.serviceName})`
            );
          }
        }
      }
    }
  });
  applyKey(STORE_STORAGE_KEYS.PAYMENT_ACCOUNTS, v => { if (Array.isArray(v)) STORE_STATE.paymentAccounts = loadPaymentAccounts(); });
  applyKey(STORE_STORAGE_KEYS.PAYMENT_PLANS, v => { if (Array.isArray(v)) STORE_STATE.paymentPlans = v; });
  applyKey(STORE_STORAGE_KEYS.COUPONS, v => { if (Array.isArray(v)) STORE_STATE.coupons = loadCoupons(); });
  applyKey(STORE_STORAGE_KEYS.SPONSORS, v => { if (Array.isArray(v)) STORE_STATE.sponsors = loadSponsors(); });
  if (isAdminCtx) {
    applyKey(STORE_STORAGE_KEYS.CONTRACTS, v => { if (Array.isArray(v)) STORE_STATE.contracts = v; });
  }

  // Actualizar vistas SIN resetear scroll ni interrumpir escritura en formularios
  refreshUIWithoutDisruptingUser(Boolean(options.onlyPaymentCheck));

  if (STORE_STATE.pendingDeepLinkItemId && STORE_STATE.catalog.some(i => i.id === STORE_STATE.pendingDeepLinkItemId)) {
    const deepId = STORE_STATE.pendingDeepLinkItemId;
    STORE_STATE.pendingDeepLinkItemId = null;
    openItemDetailModal(deepId);
  }

  if (showFeedback) showToast('Datos sincronizados con Supabase');
  return true;
}

function renderAdminCloudSettings() {
  const supaCfg = loadSupabaseCfg();
  const imgCfg = loadImageCloudCfg();
  const badge = document.getElementById('supa-status-badge');

  if (document.getElementById('supa-url-input')) document.getElementById('supa-url-input').value = supaCfg.url;
  if (document.getElementById('supa-key-input')) document.getElementById('supa-key-input').value = supaCfg.anonKey;
  if (badge) {
    const ok = window.storeCloud && window.storeCloud.isConnected;
    badge.textContent = ok ? 'Conectado' : 'Modo Local';
    badge.className = ok
      ? 'px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
      : 'px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300';
  }

  if (document.getElementById('cloud-provider-select')) document.getElementById('cloud-provider-select').value = imgCfg.provider;
  if (document.getElementById('cloud-param-1')) document.getElementById('cloud-param-1').value = imgCfg.param1;
  if (document.getElementById('cloud-param-2')) document.getElementById('cloud-param-2').value = imgCfg.param2;
  updateCloudProviderHints();
}

function updateCloudProviderHints() {
  const provider = document.getElementById('cloud-provider-select')?.value || 'local';
  const p1 = document.getElementById('cloud-param-1');
  const p2 = document.getElementById('cloud-param-2');
  if (!p1 || !p2) return;

  if (provider === 'cloudinary') {
    p1.classList.remove('hidden');
    p2.classList.remove('hidden');
    p1.placeholder = 'Cloud Name (Cloudinary)';
    p2.placeholder = 'Upload Preset sin firma (Cloudinary)';
  } else if (provider === 'imgbb') {
    p1.classList.remove('hidden');
    p2.classList.add('hidden');
    p1.placeholder = 'API Key gratuita de ImgBB';
  } else if (provider === 'supabase') {
    p1.classList.remove('hidden');
    p2.classList.add('hidden');
    p1.placeholder = 'Nombre del Bucket público (ej. tienda-fotos)';
  } else {
    p1.classList.add('hidden');
    p2.classList.add('hidden');
  }
}

async function handleSaveSupabaseCfg(e) {
  e.preventDefault();
  const url = document.getElementById('supa-url-input').value.trim();
  const anonKey = document.getElementById('supa-key-input').value.trim();
  _baseSaveToStorage(STORE_STORAGE_KEYS.SUPABASE_CFG, { url, anonKey });
  const ok = window.storeCloud.initClient();
  renderAdminCloudSettings();
  if (ok) {
    await syncAllFromSupabase(true);
  } else {
    showToast('Guardado en modo local (verifica URL y Key)', 'error');
  }
}

async function pushAllLocalToSupabase() {
  if (!window.storeCloud || !window.storeCloud.isConnected) {
    showToast('Primero conecta tu URL y Key de Supabase', 'error');
    return;
  }
  const pairs = [
    [STORE_STORAGE_KEYS.CONFIG, STORE_STATE.config],
    [STORE_STORAGE_KEYS.CATALOG, STORE_STATE.catalog],
    [STORE_STORAGE_KEYS.SALES_CATALOGS, STORE_STATE.salesCatalogs],
    [STORE_STORAGE_KEYS.CATEGORIES, STORE_STATE.categories],
    [STORE_STORAGE_KEYS.PROJECTS, STORE_STATE.projects],
    [STORE_STORAGE_KEYS.ACTIVE_JOBS, STORE_STATE.activeJobs],
    [STORE_STORAGE_KEYS.PAYMENT_REPORTS, STORE_STATE.paymentReports],
    [STORE_STORAGE_KEYS.PAYMENT_ACCOUNTS, STORE_STATE.paymentAccounts],
    [STORE_STORAGE_KEYS.PAYMENT_PLANS, STORE_STATE.paymentPlans],
    [STORE_STORAGE_KEYS.COUPONS, STORE_STATE.coupons],
    [STORE_STORAGE_KEYS.SPONSORS, STORE_STATE.sponsors]
  ];
  for (const [k, v] of pairs) {
    await window.storeCloud.pushCollection(k, v);
  }
  showToast('Todos los datos locales fueron subidos a Supabase');
}

function handleSaveImageCloudCfg(e) {
  e.preventDefault();
  const provider = document.getElementById('cloud-provider-select').value;
  const param1 = document.getElementById('cloud-param-1').value.trim();
  const param2 = document.getElementById('cloud-param-2').value.trim();
  _baseSaveToStorage(STORE_STORAGE_KEYS.IMAGE_CLOUD_CFG, { provider, param1, param2 });
  showToast(`Nube de fotografías configurada: ${provider}`);
}

// ============================================================================
// MODO SIMULADOR (SANDBOX LOCAL)
// ============================================================================
function updateSimulatorUI() {
  const active = typeof isSimulatorModeEnabled === 'function' && isSimulatorModeEnabled();
  const admBanner = document.getElementById('admin-simulator-banner');
  const pubBanner = document.getElementById('public-simulator-banner');
  const badge = document.getElementById('sim-status-badge');
  const btn = document.getElementById('sim-toggle-btn');

  if (admBanner) admBanner.classList.toggle('hidden', !active);
  if (pubBanner) pubBanner.classList.toggle('hidden', !active);
  if (badge) {
    badge.textContent = active ? 'Activo (Sandbox Local)' : 'Desactivado';
    badge.className = active
      ? 'px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 shrink-0'
      : 'px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300 shrink-0';
  }
  if (btn) {
    btn.textContent = active ? 'Desactivar Modo Simulador' : 'Activar Modo Simulador';
    btn.className = active
      ? 'px-4 py-2 rounded-xl font-bold text-white bg-rose-600 hover:bg-rose-500 text-xs transition'
      : 'px-4 py-2 rounded-xl font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 text-xs transition';
  }
}

function toggleSimulatorMode(forceState = null, wipeSandbox = false) {
  const currentlyActive = typeof isSimulatorModeEnabled === 'function' && isSimulatorModeEnabled();
  const nextState = forceState !== null ? Boolean(forceState) : !currentlyActive;

  if (wipeSandbox) {
    if (typeof clearSimulatorSandbox === 'function') clearSimulatorSandbox();
    const prevSimId = localStorage.getItem('astro_sim_preview_id');
    if (prevSimId) {
      localStorage.removeItem('astro_sim_preview_id');
      if (window.storeCloud && window.storeCloud.isConnected && typeof window.storeCloud.deleteSimulatorPreview === 'function') {
        window.storeCloud.deleteSimulatorPreview(prevSimId);
      }
    }
    showToast('Datos del simulador eliminados. Volviendo a datos reales.');
  } else {
    if (typeof setSimulatorModeEnabled === 'function') setSimulatorModeEnabled(nextState);
    showToast(nextState ? 'Modo Simulador ACTIVADO (todo queda en local)' : 'Modo Simulador DESACTIVADO');
  }

  STORE_STATE.config = loadStoreConfig();
  STORE_STATE.catalog = loadCatalogItems();
  STORE_STATE.salesCatalogs = loadSalesCatalogs();
  STORE_STATE.categories = loadCategories();
  STORE_STATE.projects = loadProjects();
  STORE_STATE.activeJobs = loadActiveJobs();
  STORE_STATE.paymentReports = loadPaymentReports();
  STORE_STATE.coupons = loadCoupons();
  STORE_STATE.sponsors = loadSponsors();
  STORE_STATE.paymentAccounts = loadPaymentAccounts();
  STORE_STATE.paymentPlans = loadPaymentPlans();
  STORE_STATE.contracts = typeof loadContracts === 'function' ? loadContracts() : [];

  updateSimulatorUI();
  refreshUIWithoutDisruptingUser(false);
  if (!nextState && window.storeCloud && window.storeCloud.isConnected) {
    syncAllFromSupabase(false, { preserveScroll: true, preserveForms: true });
  }
}

async function openSimulatorPreviewLink() {
  if (typeof isSimulatorModeEnabled === 'function' && !isSimulatorModeEnabled()) {
    toggleSimulatorMode(true, false);
  }
  if (!window.storeCloud || !window.storeCloud.isConnected || typeof window.storeCloud.pushSimulatorPreview !== 'function') {
    showToast('Conecta Supabase primero para generar el enlace de simulación hacia el navegador', 'error');
    return;
  }

  let simId = localStorage.getItem('astro_sim_preview_id');
  if (!simId) {
    simId = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    localStorage.setItem('astro_sim_preview_id', simId);
  }

  const snapshot = {};
  snapshot[STORE_STORAGE_KEYS.CONFIG] = STORE_STATE.config;
  snapshot[STORE_STORAGE_KEYS.CATALOG] = STORE_STATE.catalog;
  snapshot[STORE_STORAGE_KEYS.SALES_CATALOGS] = STORE_STATE.salesCatalogs;
  snapshot[STORE_STORAGE_KEYS.CATEGORIES] = STORE_STATE.categories;
  snapshot[STORE_STORAGE_KEYS.PROJECTS] = STORE_STATE.projects;
  snapshot[STORE_STORAGE_KEYS.ACTIVE_JOBS] = STORE_STATE.activeJobs;
  snapshot[STORE_STORAGE_KEYS.PAYMENT_ACCOUNTS] = STORE_STATE.paymentAccounts;
  snapshot[STORE_STORAGE_KEYS.PAYMENT_PLANS] = STORE_STATE.paymentPlans;
  snapshot[STORE_STORAGE_KEYS.COUPONS] = STORE_STATE.coupons;
  snapshot[STORE_STORAGE_KEYS.SPONSORS] = STORE_STATE.sponsors;

  showToast('Generando enlace de simulación...');
  const ok = await window.storeCloud.pushSimulatorPreview(simId, snapshot);
  if (!ok) {
    showToast('No se pudo publicar la vista previa temporal', 'error');
    return;
  }

  const baseUrl = window.location.origin.startsWith('http')
    ? `${window.location.origin}/index.html`
    : 'https://creative-store.mm913346.workers.dev';
  const simUrl = `${baseUrl}?sim=${encodeURIComponent(simId)}`;

  if (navigator.clipboard && navigator.clipboard.writeText) {
    try { await navigator.clipboard.writeText(simUrl); } catch (e) {}
  }

  if (window.AndroidAdminBridge && typeof window.AndroidAdminBridge.openExternalUrl === 'function') {
    window.AndroidAdminBridge.openExternalUrl(simUrl);
  } else {
    window.open(simUrl, '_blank', 'noopener');
  }
  showToast('Enlace de simulación abierto y copiado al portapapeles');
}

// ============================================================================
// REPORTE SEMANAL / MENSUAL DE TRABAJOS Y GANANCIAS + PDF
// ============================================================================
function getJobsForReportPeriod(period) {
  const all = Array.isArray(STORE_STATE.activeJobs) ? STORE_STATE.activeJobs : [];
  const now = new Date();
  return all.filter(j => {
    const rawDate = j.contractDate || j.startDate || j.createdAt;
    if (!rawDate || period === 'all') return true;
    const d = new Date(rawDate);
    if (Number.isNaN(d.getTime())) return true;

    if (period === 'week') {
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      return d >= weekAgo && d <= now;
    }
    if (period === 'month') {
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    }
    if (period === 'prev_month') {
      const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return d.getFullYear() === prev.getFullYear() && d.getMonth() === prev.getMonth();
    }
    return true;
  });
}

function renderAdminJobsPeriodReport() {
  const sumEl = document.getElementById('admin-jobs-report-summary');
  const tableEl = document.getElementById('admin-jobs-report-table');
  const periodEl = document.getElementById('admin-jobs-report-period');
  if (!sumEl || !tableEl) return;

  const period = periodEl ? periodEl.value : 'month';
  const jobs = getJobsForReportPeriod(period);
  const sym = STORE_STATE.config.currencySymbol || '$';
  const usdRate = STORE_STATE.bcvRates?.usd || 0;

  const totalEarned = jobs.reduce((s, j) => s + Number(j.paidAmount || 0), 0);
  const totalBilled = jobs.reduce((s, j) => s + Number(j.totalAmount || 0), 0);
  const doneCount = jobs.filter(j => j.status === 'Completado').length;

  sumEl.innerHTML = `
    <div class="p-3.5 rounded-2xl bg-slate-950/90 border border-emerald-500/30">
      <div class="text-[11px] text-slate-400">Ganado / Cobrado en Período</div>
      <div class="text-xl font-extrabold text-emerald-400 mt-0.5">${escapeHtml(sym)}${totalEarned.toFixed(2)}</div>
      <div class="text-[11px] text-slate-400">${formatBs(totalEarned, usdRate)}</div>
    </div>
    <div class="p-3.5 rounded-2xl bg-slate-950/90 border border-sky-500/30">
      <div class="text-[11px] text-slate-400">Total Contratado</div>
      <div class="text-xl font-extrabold text-sky-400 mt-0.5">${escapeHtml(sym)}${totalBilled.toFixed(2)}</div>
      <div class="text-[11px] text-slate-400">${formatBs(totalBilled, usdRate)}</div>
    </div>
    <div class="p-3.5 rounded-2xl bg-slate-950/90 border border-indigo-500/30">
      <div class="text-[11px] text-slate-400">Trabajos en Período</div>
      <div class="text-xl font-extrabold text-white mt-0.5">${jobs.length} <span class="text-xs font-semibold text-emerald-400">(${doneCount} terminados)</span></div>
    </div>
  `;

  if (!jobs.length) {
    tableEl.innerHTML = `<p class="text-xs text-slate-400 py-3 text-center">No hay trabajos registrados en este período.</p>`;
    return;
  }

  tableEl.innerHTML = jobs.map(j => `
    <div class="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
      <div class="min-w-0">
        <div class="flex items-center gap-2 flex-wrap">
          <span class="font-mono font-bold text-sky-300">${escapeHtml(j.code)}</span>
          <span class="font-bold text-white">${escapeHtml(j.clientName)}</span>
          <span class="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">${escapeHtml(j.status)}</span>
        </div>
        <div class="text-slate-400 truncate mt-0.5">${escapeHtml(j.serviceName || j.serviceTitle)} · Fecha: ${formatJobDate(j.contractDate || j.startDate)}</div>
      </div>
      <div class="text-right shrink-0 font-bold text-emerald-400">
        ${escapeHtml(sym)}${Number(j.paidAmount || 0).toFixed(2)} <span class="text-slate-500 font-normal">/ ${escapeHtml(sym)}${Number(j.totalAmount || 0).toFixed(2)}</span>
      </div>
    </div>
  `).join('');
}

function downloadAdminJobsPeriodPdf() {
  const periodEl = document.getElementById('admin-jobs-report-period');
  const period = periodEl ? periodEl.value : 'month';
  const periodLabel = periodEl ? periodEl.options[periodEl.selectedIndex].text : 'Reporte';
  const jobs = getJobsForReportPeriod(period);
  const totalEarned = jobs.reduce((s, j) => s + Number(j.paidAmount || 0), 0);
  const totalBilled = jobs.reduce((s, j) => s + Number(j.totalAmount || 0), 0);

  generateAndDeliverPdfReport({
    docType: `REPORTE DE TRABAJOS Y GANANCIAS (${periodLabel})`,
    fileName: `Reporte_Trabajos_${period}_${new Date().toISOString().slice(0, 10)}.pdf`,
    code: period.toUpperCase(),
    customerName: 'Administrador General',
    planName: periodLabel,
    accountMethod: `${jobs.length} trabajos registrados`,
    reference: new Date().toLocaleDateString('es-VE'),
    items: jobs.map(j => ({
      name: `${j.code} - ${j.clientName}: ${j.serviceName || j.serviceTitle} (${j.status})`,
      qty: 1,
      detail: formatJobDate(j.contractDate || j.startDate),
      subtotal: Number(j.paidAmount || 0)
    })),
    totalAmount: totalBilled,
    payNow: totalEarned,
    remaining: Math.max(0, totalBilled - totalEarned),
    notes: `Período: ${periodLabel} | Trabajos: ${jobs.length}`,
    uploadToCloud: false,
    download: true
  });
  showToast('Reporte de ganancias descargado en PDF');
}

// ============================================================================
// CONTRATOS PRIVADOS + PLANTILLA PDF PROPIA + FIRMA TÁCTIL EN PANTALLA
// ============================================================================
function toggleCustomContractSigCoords() {
  const sel = document.getElementById('ctr-sig-position');
  const box = document.getElementById('ctr-sig-custom-box');
  if (!sel || !box) return;
  box.classList.toggle('hidden', sel.value !== 'custom');
}

function updateContractPdfStatusUI() {
  const statusEl = document.getElementById('ctr-pdf-status');
  const clearBtn = document.getElementById('ctr-pdf-clear-btn');
  const draft = STORE_STATE.draftContractPdf;
  if (statusEl) {
    statusEl.innerHTML = draft && draft.dataUrl
      ? `<span class="text-emerald-300 font-bold">Plantilla PDF cargada:</span> <span class="text-white">${escapeHtml(draft.name || 'contrato.pdf')}</span> — la firma se estampará automáticamente en la posición elegida.`
      : 'Sin PDF adjunto — se generará un documento con el texto inferior.';
  }
  if (clearBtn) {
    clearBtn.classList.toggle('hidden', !(draft && draft.dataUrl));
  }
}

function clearContractPdfTemplate() {
  STORE_STATE.draftContractPdf = null;
  const inp = document.getElementById('ctr-pdf-file');
  if (inp) inp.value = '';
  updateContractPdfStatusUI();
}

function handleContractPdfTemplateUpload(e) {
  const file = e.target?.files?.[0];
  if (!file) return;
  if (file.size > 2.5 * 1024 * 1024) {
    showToast('El PDF supera los 2.5 MB permitidos. Comprímelo o usa uno más ligero.', 'error');
    e.target.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    STORE_STATE.draftContractPdf = {
      name: file.name || 'Plantilla_Contrato.pdf',
      dataUrl: String(reader.result || '')
    };
    const titleEl = document.getElementById('ctr-title');
    if (titleEl && !titleEl.value.trim()) {
      titleEl.value = (file.name || '').replace(/\.pdf$/i, '');
    }
    updateContractPdfStatusUI();
    showToast('PDF cargado como plantilla de contrato');
  };
  reader.onerror = () => showToast('No se pudo leer el archivo PDF', 'error');
  reader.readAsDataURL(file);
}

function fillDefaultContractTemplate() {
  const client = document.getElementById('ctr-client')?.value.trim() || '[NOMBRE DEL CLIENTE]';
  const docId = document.getElementById('ctr-doc')?.value.trim() || '[CÉDULA / RIF]';
  const title = document.getElementById('ctr-title')?.value.trim() || '[PROYECTO / SERVICIO]';
  const amount = document.getElementById('ctr-amount')?.value.trim() || '[MONTO Y MODALIDAD]';
  const brand = STORE_STATE.config?.brandName || 'Creative Store';

  const bodyEl = document.getElementById('ctr-body');
  if (bodyEl) {
    bodyEl.value =
      `CONTRATO DE PRESTACIÓN DE SERVICIOS PROFESIONALES\n\n` +
      `Entre ${brand} (en adelante "EL PRESTADOR") y ${client}, portador(a) del documento ${docId} (en adelante "EL CLIENTE"), se acuerda lo siguiente:\n\n` +
      `1. OBJETO: EL PRESTADOR ejecutará el proyecto "${title}" según las especificaciones acordadas.\n` +
      `2. INVERSIÓN Y FORMA DE PAGO: El valor acordado es de ${amount}.\n` +
      `3. ENTREGABLES Y PLAZOS: Los avances y entregas finales se coordinarán por los canales oficiales de ${brand}.\n` +
      `4. CONFORMIDAD: Al estampar su firma digital al pie de este documento, EL CLIENTE manifiesta su total aceptación de los términos aquí descritos.`;
  }
}

function handleSaveContract(e) {
  e.preventDefault();
  const hasPdf = Boolean(STORE_STATE.draftContractPdf && STORE_STATE.draftContractPdf.dataUrl);
  const rawTitle = document.getElementById('ctr-title').value.trim();
  const title = rawTitle || (hasPdf ? STORE_STATE.draftContractPdf.name.replace(/\.pdf$/i, '') : 'Contrato Privado');
  const clientName = document.getElementById('ctr-client').value.trim() || 'Cliente';
  const body = document.getElementById('ctr-body').value.trim();

  if (!hasPdf && !body) {
    showToast('Escribe las cláusulas del contrato o sube un archivo PDF como plantilla', 'error');
    return;
  }

  const data = {
    title,
    clientName,
    clientDoc: document.getElementById('ctr-doc').value.trim(),
    clientPhone: document.getElementById('ctr-phone').value.trim(),
    amountInfo: document.getElementById('ctr-amount').value.trim(),
    date: document.getElementById('ctr-date').value || new Date().toISOString().slice(0, 10),
    body,
    templatePdfName: hasPdf ? STORE_STATE.draftContractPdf.name : '',
    templatePdfDataUrl: hasPdf ? STORE_STATE.draftContractPdf.dataUrl : '',
    sigPosition: document.getElementById('ctr-sig-position')?.value || 'bottom-left',
    sigXPct: Number(document.getElementById('ctr-sig-x-pct')?.value || 10),
    sigYPct: Number(document.getElementById('ctr-sig-y-pct')?.value || 14),
    stampClientInfo: Boolean(document.getElementById('ctr-stamp-client-info')?.checked)
  };

  if (STORE_STATE.editingContractId) {
    const idx = STORE_STATE.contracts.findIndex(c => c.id === STORE_STATE.editingContractId);
    if (idx !== -1) STORE_STATE.contracts[idx] = { ...STORE_STATE.contracts[idx], ...data };
  } else {
    STORE_STATE.contracts.unshift({
      id: 'ctr-' + Date.now(),
      ...data,
      signatureDataUrl: '',
      signedAt: null,
      createdAt: new Date().toISOString()
    });
  }

  saveToStorage(STORE_STORAGE_KEYS.CONTRACTS, STORE_STATE.contracts);
  cancelEditContract();
  renderAdminContractsList();
  showToast('Contrato privado guardado');
}

function editContract(id) {
  const c = STORE_STATE.contracts.find(x => x.id === id);
  if (!c) return;
  STORE_STATE.editingContractId = id;
  document.getElementById('admin-contract-form-title').textContent = 'Editar Contrato Privado';
  document.getElementById('admin-contract-cancel-edit').classList.remove('hidden');
  document.getElementById('ctr-title').value = c.title || '';
  document.getElementById('ctr-client').value = c.clientName || '';
  document.getElementById('ctr-doc').value = c.clientDoc || '';
  document.getElementById('ctr-phone').value = c.clientPhone || '';
  document.getElementById('ctr-amount').value = c.amountInfo || '';
  document.getElementById('ctr-date').value = c.date || '';
  document.getElementById('ctr-body').value = c.body || '';
  STORE_STATE.draftContractPdf = c.templatePdfDataUrl
    ? { name: c.templatePdfName || 'Plantilla.pdf', dataUrl: c.templatePdfDataUrl }
    : null;
  if (document.getElementById('ctr-sig-position')) {
    document.getElementById('ctr-sig-position').value = c.sigPosition || 'bottom-left';
    toggleCustomContractSigCoords();
  }
  if (document.getElementById('ctr-sig-x-pct')) document.getElementById('ctr-sig-x-pct').value = c.sigXPct ?? 10;
  if (document.getElementById('ctr-sig-y-pct')) document.getElementById('ctr-sig-y-pct').value = c.sigYPct ?? 14;
  if (document.getElementById('ctr-stamp-client-info')) document.getElementById('ctr-stamp-client-info').checked = c.stampClientInfo !== false;
  updateContractPdfStatusUI();
}

function cancelEditContract() {
  STORE_STATE.editingContractId = null;
  document.getElementById('admin-contract-form-title').textContent = 'Contratos Privados (Solo Admin)';
  document.getElementById('admin-contract-cancel-edit').classList.add('hidden');
  ['ctr-title', 'ctr-client', 'ctr-doc', 'ctr-phone', 'ctr-amount', 'ctr-date', 'ctr-body'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  if (document.getElementById('ctr-sig-position')) {
    document.getElementById('ctr-sig-position').value = 'bottom-left';
    toggleCustomContractSigCoords();
  }
  if (document.getElementById('ctr-stamp-client-info')) document.getElementById('ctr-stamp-client-info').checked = true;
  clearContractPdfTemplate();
}

function deleteContract(id) {
  STORE_STATE.contracts = STORE_STATE.contracts.filter(c => c.id !== id);
  saveToStorage(STORE_STORAGE_KEYS.CONTRACTS, STORE_STATE.contracts);
  renderAdminContractsList();
  showToast('Contrato eliminado');
}

function shareContractWhatsApp(id) {
  const c = STORE_STATE.contracts.find(x => x.id === id);
  if (!c) return;
  const brand = STORE_STATE.config?.brandName || 'Creative Store';
  const msg =
    `Hola ${c.clientName || ''}, te comparto los datos de tu contrato "${c.title}" con ${brand}.\n` +
    (c.amountInfo ? `Acuerdo: ${c.amountInfo}\n` : '') +
    `Estado: ${c.signatureDataUrl ? 'Firmado digitalmente ✅' : 'Listo para firma / revisión 📄'}`;
  const digits = String(c.clientPhone || '').replace(/\D+/g, '');
  const waUrl = digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`
    : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  window.open(waUrl, '_blank', 'noopener');
}

function renderAdminContractsList() {
  const el = document.getElementById('admin-contracts-list');
  if (!el) return;
  if (!STORE_STATE.contracts.length) {
    el.innerHTML = `<p class="text-xs text-slate-400">No hay contratos privados registrados todavía.</p>`;
    return;
  }

  const posLabels = {
    'bottom-left': 'Abajo Izq.',
    'bottom-center': 'Abajo Centro',
    'bottom-right': 'Abajo Der.',
    'top-right': 'Arriba Der.',
    'custom': 'Personalizada'
  };

  el.innerHTML = STORE_STATE.contracts.map(c => {
    const signed = Boolean(c.signatureDataUrl);
    const hasPdf = Boolean(c.templatePdfDataUrl);
    return `
      <div class="p-4 rounded-2xl bg-slate-900/90 border ${signed ? 'border-emerald-500/35' : 'border-slate-800'} space-y-2.5">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div class="flex items-center gap-2 flex-wrap">
              <span class="font-extrabold text-white text-sm">${escapeHtml(c.title)}</span>
              <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${signed ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'}">
                ${signed ? 'Firmado' : 'Pendiente de firma'}
              </span>
              ${hasPdf ? `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">PDF: ${escapeHtml(c.templatePdfName || 'Plantilla')} (${posLabels[c.sigPosition] || 'Abajo Izq.'})</span>` : ''}
            </div>
            <div class="text-xs text-slate-400 mt-0.5">
              Cliente: <strong class="text-slate-200">${escapeHtml(c.clientName || 'Cliente')}</strong> ${c.clientDoc ? `(${escapeHtml(c.clientDoc)})` : ''} · Fecha: ${escapeHtml(c.date || '')} ${c.amountInfo ? `· ${escapeHtml(c.amountInfo)}` : ''}
            </div>
          </div>
          <div class="flex flex-wrap gap-1.5 shrink-0">
            <button type="button" onclick="openContractSignatureModal('${c.id}')" class="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold">
              ${signed ? 'Volver a Firmar' : 'Firmar en Pantalla'}
            </button>
            <button type="button" onclick="downloadSignedContractPdf('${c.id}')" class="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold">
              PDF
            </button>
            <button type="button" onclick="shareContractWhatsApp('${c.id}')" class="px-3 py-1.5 rounded-xl bg-[#25D366]/20 text-emerald-300 border border-[#25D366]/35 text-xs font-bold">
              WhatsApp
            </button>
            <button type="button" onclick="editContract('${c.id}')" class="px-2.5 py-1.5 rounded-xl bg-slate-800 text-sky-300 text-xs font-semibold">Editar</button>
            <button type="button" onclick="deleteContract('${c.id}')" class="px-2.5 py-1.5 rounded-xl bg-rose-500/15 text-rose-300 text-xs font-semibold">Eliminar</button>
          </div>
        </div>
        ${signed ? `<div class="p-2 rounded-xl bg-white/95 inline-block"><img src="${c.signatureDataUrl}" alt="Firma" class="h-12 object-contain" /></div>` : ''}
      </div>
    `;
  }).join('');
}

let _sigDrawing = false;
let _sigHasInk = false;

function openContractSignatureModal(contractId) {
  const c = STORE_STATE.contracts.find(x => x.id === contractId);
  if (!c) return;
  STORE_STATE.signingContractId = contractId;
  _sigHasInk = false;

  document.getElementById('sig-modal-title').textContent = c.title || 'Contrato';
  document.getElementById('sig-modal-client').textContent = `Cliente: ${c.clientName || 'Cliente'}${c.clientDoc ? ` (${c.clientDoc})` : ''}`;
  document.getElementById('sig-modal-preview').textContent = c.body
    ? c.body
    : (c.templatePdfDataUrl
      ? `Plantilla PDF adjunta: ${c.templatePdfName || 'contrato.pdf'}. Al aceptar, la firma se estampará en la posición configurada.`
      : '');
  document.getElementById('contract-signature-modal').classList.remove('hidden');

  const canvas = document.getElementById('contract-sig-canvas');
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.max(300, rect.width);
  canvas.height = Math.max(200, rect.height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const getPos = (ev) => {
    const r = canvas.getBoundingClientRect();
    const pt = ev.touches ? ev.touches[0] : ev;
    return { x: pt.clientX - r.left, y: pt.clientY - r.top };
  };

  canvas.onpointerdown = (ev) => {
    _sigDrawing = true;
    _sigHasInk = true;
    const p = getPos(ev);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  };
  canvas.onpointermove = (ev) => {
    if (!_sigDrawing) return;
    const p = getPos(ev);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };
  canvas.onpointerup = () => { _sigDrawing = false; };
  canvas.onpointerleave = () => { _sigDrawing = false; };
}

function clearContractSignatureCanvas() {
  const canvas = document.getElementById('contract-sig-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  _sigHasInk = false;
}

function closeContractSignatureModal() {
  document.getElementById('contract-signature-modal').classList.add('hidden');
  STORE_STATE.signingContractId = null;
}

function saveContractSignature() {
  if (!_sigHasInk) {
    showToast('Por favor realiza la firma en el recuadro blanco', 'error');
    return;
  }
  const canvas = document.getElementById('contract-sig-canvas');
  const c = STORE_STATE.contracts.find(x => x.id === STORE_STATE.signingContractId);
  if (!canvas || !c) return;

  c.signatureDataUrl = canvas.toDataURL('image/png');
  c.signedAt = new Date().toISOString();
  saveToStorage(STORE_STORAGE_KEYS.CONTRACTS, STORE_STATE.contracts);
  closeContractSignatureModal();
  renderAdminContractsList();
  showToast('Firma estampada en el contrato');
}

function dataUrlToUint8Array(dataUrl) {
  const base64 = String(dataUrl || '').split(',')[1] || '';
  const bin = atob(base64);
  const len = bin.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function uint8ArrayToBase64(bytes) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function saveRawPdfBytes(bytes, fileName) {
  if (window.AndroidAdminBridge && typeof window.AndroidAdminBridge.savePdfToDownloads === 'function') {
    try {
      const dataUri = 'data:application/pdf;base64,' + uint8ArrayToBase64(bytes);
      window.AndroidAdminBridge.savePdfToDownloads(dataUri, fileName);
      return;
    } catch (e) {}
  }
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

async function downloadSignedContractPdf(contractId) {
  const c = STORE_STATE.contracts.find(x => x.id === contractId);
  if (!c) return;
  const safeName = `Contrato_${(c.clientName || c.title || 'Cliente').replace(/\s+/g, '_')}.pdf`;

  if (c.templatePdfDataUrl) {
    const pdfLib = window.PDFLib;
    if (!pdfLib || !pdfLib.PDFDocument) {
      showToast('Falta conexión para cargar el motor de plantillas PDF (pdf-lib)', 'error');
      return;
    }
    try {
      const pdfBytes = dataUrlToUint8Array(c.templatePdfDataUrl);
      const pdfDoc = await pdfLib.PDFDocument.load(pdfBytes);
      const pages = pdfDoc.getPages();
      const page = pages[pages.length - 1];
      const { width, height } = page.getSize();

      const sigW = Math.min(165, width * 0.34);
      const sigH = sigW * 0.38;
      let sigX = 38;
      let sigY = 58;
      const pos = c.sigPosition || 'bottom-left';
      if (pos === 'bottom-center') {
        sigX = (width - sigW) / 2;
        sigY = 58;
      } else if (pos === 'bottom-right') {
        sigX = width - sigW - 38;
        sigY = 58;
      } else if (pos === 'top-right') {
        sigX = width - sigW - 38;
        sigY = height - sigH - 52;
      } else if (pos === 'custom') {
        sigX = Math.max(12, Math.min(width - sigW - 12, (width * Number(c.sigXPct || 10)) / 100));
        sigY = Math.max(36, Math.min(height - sigH - 12, (height * Number(c.sigYPct || 14)) / 100));
      }

      if (c.signatureDataUrl) {
        const pngBytes = dataUrlToUint8Array(c.signatureDataUrl);
        const sigImage = await pdfDoc.embedPng(pngBytes);
        page.drawImage(sigImage, { x: sigX, y: sigY, width: sigW, height: sigH });
      }
      page.drawLine({
        start: { x: sigX, y: sigY - 4 },
        end: { x: sigX + sigW, y: sigY - 4 },
        thickness: 0.9,
        color: pdfLib.rgb(0.2, 0.25, 0.35)
      });

      const font = await pdfDoc.embedFont(pdfLib.StandardFonts.Helvetica);
      const sanitize = str => String(str || '').replace(/[^\x20-\xFF]/g, '');
      if (c.stampClientInfo !== false) {
        const label = sanitize(`Firma: ${c.clientName || 'Cliente'}${c.clientDoc ? ` (${c.clientDoc})` : ''}`);
        const dateTxt = sanitize(c.signedAt ? `Firmado: ${new Date(c.signedAt).toLocaleString('es-VE')}` : (c.date ? `Fecha: ${c.date}` : 'Pendiente de firma'));
        page.drawText(label, { x: sigX, y: sigY - 14, size: 8.5, font, color: pdfLib.rgb(0.1, 0.14, 0.22) });
        page.drawText(dateTxt, { x: sigX, y: sigY - 24, size: 7.5, font, color: pdfLib.rgb(0.35, 0.4, 0.48) });
      }

      const outBytes = await pdfDoc.save();
      saveRawPdfBytes(outBytes, safeName);
      showToast('PDF del contrato con firma descargado');
      return;
    } catch (err) {
      showToast('Error al estampar firma en la plantilla PDF', 'error');
      return;
    }
  }

  const jspdfLib = window.jspdf && window.jspdf.jsPDF ? window.jspdf.jsPDF : null;
  if (!jspdfLib) return;

  const doc = new jspdfLib({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const brand = STORE_STATE.config?.brandName || 'Creative Store';

  doc.setFillColor(11, 17, 32);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(brand, 14, 13);
  doc.setFontSize(10);
  doc.setTextColor(125, 211, 252);
  doc.text(c.title || 'CONTRATO PRIVADO', 14, 21);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Cliente: ${c.clientName || ''}   |   Doc: ${c.clientDoc || 'N/A'}   |   Tel: ${c.clientPhone || 'N/A'}`, 14, 38);
  doc.text(`Fecha: ${c.date || ''}   |   Acuerdo: ${c.amountInfo || 'Según cláusulas'}`, 14, 44);

  doc.setDrawColor(203, 213, 225);
  doc.line(14, 48, 196, 48);

  const lines = doc.splitTextToSize(c.body || '', 182);
  doc.setFontSize(10);
  doc.text(lines, 14, 56);

  const sigY = Math.min(235, 65 + lines.length * 5.2);
  if (c.signatureDataUrl) {
    try {
      doc.addImage(c.signatureDataUrl, 'PNG', 14, sigY, 65, 25);
    } catch (e) {}
    doc.line(14, sigY + 27, 85, sigY + 27);
    doc.setFontSize(8.5);
    doc.text(`Firma del Cliente: ${c.clientName}`, 14, sigY + 32);
    doc.text(`Firmado digitalmente: ${c.signedAt ? new Date(c.signedAt).toLocaleString('es-VE') : ''}`, 14, sigY + 37);
  } else {
    doc.line(14, sigY + 20, 85, sigY + 20);
    doc.setFontSize(8.5);
    doc.text('Pendiente de firma del cliente', 14, sigY + 25);
  }

  saveJsPdfDocument(doc, safeName);
  showToast('PDF del contrato descargado');
}

// ============================================================================
// GESTOR VISUAL DE ESPACIO EN LA NUBE (SUPABASE + STORAGE)
// ============================================================================
function formatBytesLabel(bytes) {
  const b = Number(bytes || 0);
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

async function renderAdminCloudStorageManager() {
  const barsEl = document.getElementById('admin-cloud-space-bars');
  const filesEl = document.getElementById('admin-supabase-storage-files');
  if (!barsEl) return;

  const collections = [
    { label: 'Catálogo', data: STORE_STATE.catalog },
    { label: 'Trabajos Activos', data: STORE_STATE.activeJobs },
    { label: 'Reportes y Captures', data: STORE_STATE.paymentReports },
    { label: 'Proyectos', data: STORE_STATE.projects },
    { label: 'Contratos', data: STORE_STATE.contracts },
    { label: 'Cupones y Config', data: { coupons: STORE_STATE.coupons, config: STORE_STATE.config } }
  ];

  let totalBytes = 0;
  const rows = collections.map(c => {
    const bytes = new Blob([JSON.stringify(c.data || [])]).size;
    totalBytes += bytes;
    return { ...c, bytes };
  });

  const limitBytes = 500 * 1024 * 1024; // 500 MB plan gratuito Supabase
  const totalPct = Math.min(100, (totalBytes / limitBytes) * 100);

  barsEl.innerHTML = `
    <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
      <div class="flex justify-between text-xs">
        <span class="font-bold text-white">Uso Total en Tablas Supabase</span>
        <span class="font-mono text-sky-300 font-bold">${formatBytesLabel(totalBytes)} / 500 MB (${totalPct.toFixed(3)}%)</span>
      </div>
      <div class="w-full h-2.5 rounded-full bg-slate-900 overflow-hidden">
        <div class="h-full bg-astro-gradient rounded-full" style="width: ${Math.max(2, totalPct)}%"></div>
      </div>
    </div>
    <div class="grid grid-cols-2 gap-2">
      ${rows.map(r => `
        <div class="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80 flex justify-between items-center text-[11px]">
          <span class="text-slate-300 truncate">${escapeHtml(r.label)}</span>
          <span class="font-mono font-bold text-emerald-300 shrink-0">${formatBytesLabel(r.bytes)}</span>
        </div>
      `).join('')}
    </div>
  `;

  if (filesEl && window.storeCloud && typeof window.storeCloud.listSupabaseStorageFiles === 'function') {
    const st = await window.storeCloud.listSupabaseStorageFiles();
    if (!st.enabled) {
      filesEl.innerHTML = `<p class="text-[11px] text-slate-400">Bucket de Supabase Storage no activado (usando modo local/externo).</p>`;
    } else if (!st.files.length) {
      filesEl.innerHTML = `<p class="text-[11px] text-slate-400">El bucket "${escapeHtml(st.bucket)}" está vacío.</p>`;
    } else {
      filesEl.innerHTML = `
        <div class="text-[11px] font-bold text-slate-300 mb-1">Archivos en Storage (${escapeHtml(st.bucket)}):</div>
        ${st.files.map(f => `
          <div class="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-950 border border-slate-800 text-[11px]">
            <span class="text-slate-300 truncate">${escapeHtml(f.path)} (${formatBytesLabel(f.size)})</span>
            <button type="button" onclick="deleteCloudStorageFileItem('${escapeHtml(f.path)}')" class="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold shrink-0">Borrar</button>
          </div>
        `).join('')}
      `;
    }
  }
}

function cleanupOldConfirmedCaptures() {
  let cleaned = 0;
  STORE_STATE.paymentReports = (STORE_STATE.paymentReports || []).map(r => {
    if (r.status === 'Confirmado' && r.receiptDataUrl) {
      cleaned++;
      return { ...r, receiptDataUrl: '' };
    }
    return r;
  });
  saveToStorage(STORE_STORAGE_KEYS.PAYMENT_REPORTS, STORE_STATE.paymentReports);
  renderAdminPaymentReportsList();
  renderAdminCloudStorageManager();
  showToast(`Se liberaron ${cleaned} capture(s) de pagos ya confirmados`);
}

function cleanupCompletedCancelledJobs() {
  const before = (STORE_STATE.activeJobs || []).length;
  STORE_STATE.activeJobs = (STORE_STATE.activeJobs || []).filter(j => j.status !== 'Completado' && j.status !== 'Vencido / Cancelado');
  const removed = before - STORE_STATE.activeJobs.length;
  saveToStorage(STORE_STORAGE_KEYS.ACTIVE_JOBS, STORE_STATE.activeJobs);
  renderAdminJobsList();
  renderAdminJobsPeriodReport();
  renderAdminCloudStorageManager();
  showToast(`Se eliminaron ${removed} trabajo(s) terminados/cancelados`);
}

async function deleteCloudStorageFileItem(filePath) {
  if (!window.storeCloud || typeof window.storeCloud.deleteSupabaseStorageFile !== 'function') return;
  const ok = await window.storeCloud.deleteSupabaseStorageFile(filePath);
  if (ok) {
    showToast('Archivo eliminado de Supabase Storage');
    renderAdminCloudStorageManager();
  } else {
    showToast('No se pudo eliminar el archivo', 'error');
  }
}

// ============================================================================
// PANEL UNIFICADO: CONTROL DEL PORTAL WEB ASTRO TASAS (BD INDEPENDIENTE)
// ============================================================================
let PORTAL_ADMIN_POSTS_CACHE = [];
let PORTAL_EDITING_POST_ID = null;
let PORTAL_ADMIN_MIRRORS_CACHE = [];
let PORTAL_EDITING_MIRROR_ID = null;
let PORTAL_ADMIN_SUBTAB = 'apk';

function switchPortalAdminSubTab(sub) {
  PORTAL_ADMIN_SUBTAB = sub || 'apk';
  ['apk', 'notifs', 'blog', 'comments', 'db'].forEach(k => {
    const panel = document.getElementById(`ptl-subpanel-${k}`);
    const btn = document.getElementById(`ptl-subbtn-${k}`);
    if (panel) panel.classList.toggle('hidden', k !== PORTAL_ADMIN_SUBTAB);
    if (btn) {
      btn.className = k === PORTAL_ADMIN_SUBTAB
        ? 'px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-600 text-white transition'
        : 'px-3 py-1.5 rounded-xl text-xs font-medium text-slate-300 hover:text-white transition';
    }
  });
}

function openPortalPublicWeb() {
  const url = (localStorage.getItem('astro_portal_public_url_v1') || 'https://astrotasas.netlify.app').trim();
  if (window.AndroidAdminBridge && typeof window.AndroidAdminBridge.openExternalUrl === 'function') {
    window.AndroidAdminBridge.openExternalUrl(url);
  } else {
    window.open(url, '_blank', 'noopener');
  }
}

async function loadPortalAdminPanel() {
  if (!window.portalCloud) return;
  switchPortalAdminSubTab(PORTAL_ADMIN_SUBTAB);
  const cfg = window.portalCloud.getConfig();
  const pubUrlEl = document.getElementById('portal-public-url');
  const urlEl = document.getElementById('portal-supa-url');
  const keyEl = document.getElementById('portal-supa-key');
  const badgeEl = document.getElementById('portal-supa-badge');
  if (pubUrlEl) pubUrlEl.value = localStorage.getItem('astro_portal_public_url_v1') || 'https://astrotasas.netlify.app';
  if (urlEl) urlEl.value = cfg.url || '';
  if (keyEl) keyEl.value = cfg.anonKey || '';
  if (badgeEl) {
    badgeEl.textContent = window.portalCloud.isConnected ? 'Conectado (BD Portal)' : 'Desconectado';
    badgeEl.className = window.portalCloud.isConnected
      ? 'px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
      : 'px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300';
  }
  if (!window.portalCloud.isConnected) return;

  const [settings, notifs, posts, comments, mirrors, stats] = await Promise.all([
    window.portalCloud.getSettings(),
    window.portalCloud.getNotifications(),
    window.portalCloud.getPosts(),
    window.portalCloud.getComments(),
    typeof window.portalCloud.getApkMirrors === 'function' ? window.portalCloud.getApkMirrors() : [],
    typeof window.portalCloud.getVerifiedInstallsStats === 'function' ? window.portalCloud.getVerifiedInstallsStats() : null
  ]);

  if (settings) {
    const setV = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
    setV('ptl-app-version', settings.app_version);
    setV('ptl-apk-provider', settings.apk_provider);
    setV('ptl-apk-size', settings.apk_size);
    setV('ptl-apk-updated', settings.apk_updated_at);
    setV('ptl-apk-url', settings.apk_url);
    setV('ptl-telegram-url', settings.telegram_url);
    setV('ptl-apk-changelog', settings.apk_changelog);
  }

  PORTAL_ADMIN_MIRRORS_CACHE = Array.isArray(mirrors) ? mirrors : [];
  renderPortalAdminMirrorsList();

  if (stats) {
    const aEl = document.getElementById('ptl-verified-android');
    const wEl = document.getElementById('ptl-verified-web');
    const bEl = document.getElementById('ptl-verified-brands-summary');
    const dEl = document.getElementById('ptl-verified-devices-list');
    if (aEl) aEl.textContent = stats.androidAppCount || 0;
    if (wEl) wEl.textContent = stats.webVerifiedCount || 0;

    // Mostrar únicamente los teléfonos reales con la App Android instalada y su marca/modelo
    const installedPhones = (stats.recentDevices || []).filter(d => d.apk_provider === 'ANDROID_VERIFIED_INSTALL');
    if (bEl) {
      const brandMap = {};
      installedPhones.forEach(d => {
        const raw = String(d.apk_size || '').trim();
        const brand = raw ? raw.split(/\s+/)[0].toUpperCase() : 'ANDROID';
        brandMap[brand] = (brandMap[brand] || 0) + 1;
      });
      const entries = Object.entries(brandMap);
      bEl.innerHTML = entries.length ? entries.map(([br, cnt]) => `
        <span class="px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-700 text-[11px] font-bold text-sky-300">
          ${escapeHtml(br)}: <span class="text-white">${cnt}</span>
        </span>
      `).join('') : '';
    }

    if (dEl) {
      dEl.innerHTML = installedPhones.length ? installedPhones.map(d => {
        const modelLabel = (d.apk_size && d.apk_size !== 'Multi-cloud') ? d.apk_size : 'Teléfono Android';
        return `
          <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs">
            <div class="min-w-0">
              <div class="font-extrabold text-white truncate">${escapeHtml(modelLabel)}</div>
              <div class="text-[11px] text-slate-400 mt-0.5">Versión instalada: v${escapeHtml(d.app_version || '')}</div>
            </div>
            <span class="text-[11px] text-slate-500 shrink-0">${d.updated_at ? new Date(d.updated_at).toLocaleDateString() : ''}</span>
          </div>
        `;
      }).join('') : '<p class="text-xs text-slate-400">Aún no hay teléfonos registrados con la app instalada.</p>';
    }
  }

  const notifsEl = document.getElementById('portal-admin-notifs-list');
  if (notifsEl) {
    notifsEl.innerHTML = notifs.length ? notifs.map(n => `
      <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs">
        <div class="min-w-0">
          <div class="font-bold text-white">${escapeHtml(n.title)} <span class="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">${escapeHtml(n.type)}</span></div>
          <div class="text-slate-400 truncate">${escapeHtml(n.message)}</div>
        </div>
        <button type="button" onclick="deletePortalNotif(${n.id})" class="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-300 font-bold shrink-0">Eliminar</button>
      </div>
    `).join('') : '<p class="text-xs text-slate-400">Sin notificaciones publicadas.</p>';
  }

  PORTAL_ADMIN_POSTS_CACHE = posts;
  const postsEl = document.getElementById('portal-admin-posts-list');
  if (postsEl) {
    postsEl.innerHTML = posts.length ? posts.map(p => `
      <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs">
        <div class="min-w-0">
          <div class="font-bold text-white">${escapeHtml(p.title)} <span class="text-[10px] text-emerald-400">(${escapeHtml(p.category)})</span></div>
          <div class="text-slate-400 truncate">${escapeHtml(p.summary)}</div>
        </div>
        <div class="flex gap-1.5 shrink-0">
          <button type="button" onclick="editPortalPost(${p.id})" class="px-2.5 py-1 rounded-lg bg-slate-800 text-sky-300 font-bold">Editar</button>
          <button type="button" onclick="deletePortalPost(${p.id})" class="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-300 font-bold">Eliminar</button>
        </div>
      </div>
    `).join('') : '<p class="text-xs text-slate-400">Sin artículos en el blog.</p>';
  }

  const totalBadge = document.getElementById('ptl-comments-total-badge');
  if (totalBadge) totalBadge.textContent = comments.length;
  const commentsEl = document.getElementById('portal-admin-comments-list');
  if (commentsEl) {
    commentsEl.innerHTML = comments.length ? comments.map(c => {
      const avg = c.rating_count ? (Number(c.rating_sum || 5) / Number(c.rating_count || 1)).toFixed(1) : '5.0';
      return `
        <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs">
          <div class="min-w-0">
            <div class="font-bold text-white">${escapeHtml(c.author_name)} <span class="text-[10px] text-sky-300">(${escapeHtml(c.comment_type)})</span> · <span class="text-amber-300">★ ${avg}</span></div>
            <div class="text-slate-300">${escapeHtml(c.content)}</div>
          </div>
          <button type="button" onclick="deletePortalComment(${c.id})" class="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-300 font-bold shrink-0">Eliminar</button>
        </div>
      `;
    }).join('') : '<p class="text-xs text-slate-400">Sin comentarios de usuarios.</p>';
  }
}

function renderPortalAdminMirrorsList() {
  const el = document.getElementById('ptl-admin-mirrors-list');
  if (!el) return;
  if (!PORTAL_ADMIN_MIRRORS_CACHE.length) {
    el.innerHTML = '<p class="text-xs text-slate-400">No hay servidores multinube configurados.</p>';
    return;
  }
  el.innerHTML = PORTAL_ADMIN_MIRRORS_CACHE.map(m => `
    <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs">
      <div class="min-w-0">
        <div class="font-bold text-white">${escapeHtml(m.name)} ${m.badge ? `<span class="text-[10px] px-2 py-0.5 rounded bg-sky-500/20 text-sky-300">${escapeHtml(m.badge)}</span>` : ''}</div>
        <div class="text-slate-400 font-mono truncate">${escapeHtml(m.url)}</div>
      </div>
      <div class="flex gap-1.5 shrink-0">
        <button type="button" onclick="editPortalMirror('${escapeHtml(m.id)}')" class="px-2.5 py-1 rounded-lg bg-slate-800 text-sky-300 font-bold">Editar</button>
        <button type="button" onclick="deletePortalMirror('${escapeHtml(m.id)}')" class="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-300 font-bold">Eliminar</button>
      </div>
    </div>
  `).join('');
}

async function handleSavePortalMirror(e) {
  e.preventDefault();
  if (!window.portalCloud?.isConnected) return;
  const colorSel = document.getElementById('ptl-mirror-color').value;
  const customHex = document.getElementById('ptl-mirror-color-custom').value;
  const color = colorSel === 'custom' ? customHex : colorSel;
  const item = {
    id: PORTAL_EDITING_MIRROR_ID || ('mir-' + Date.now()),
    name: document.getElementById('ptl-mirror-name').value.trim(),
    badge: document.getElementById('ptl-mirror-badge').value.trim(),
    url: document.getElementById('ptl-mirror-url').value.trim(),
    color
  };
  if (PORTAL_EDITING_MIRROR_ID) {
    PORTAL_ADMIN_MIRRORS_CACHE = PORTAL_ADMIN_MIRRORS_CACHE.map(m => m.id === PORTAL_EDITING_MIRROR_ID ? item : m);
  } else {
    PORTAL_ADMIN_MIRRORS_CACHE.push(item);
  }
  await window.portalCloud.saveApkMirrors(PORTAL_ADMIN_MIRRORS_CACHE);
  cancelEditPortalMirror();
  renderPortalAdminMirrorsList();
  showToast('Servidor multinube guardado en Astro Tasas');
}

function editPortalMirror(id) {
  const m = PORTAL_ADMIN_MIRRORS_CACHE.find(x => x.id === id);
  if (!m) return;
  PORTAL_EDITING_MIRROR_ID = id;
  document.getElementById('ptl-mirror-form-title').textContent = 'Editando Servidor de Descarga';
  document.getElementById('ptl-mirror-cancel-btn').classList.remove('hidden');
  document.getElementById('ptl-mirror-submit-btn').textContent = 'Actualizar Servidor';
  document.getElementById('ptl-mirror-name').value = m.name || '';
  document.getElementById('ptl-mirror-badge').value = m.badge || '';
  document.getElementById('ptl-mirror-url').value = m.url || '';
}

function cancelEditPortalMirror() {
  PORTAL_EDITING_MIRROR_ID = null;
  document.getElementById('ptl-mirror-form-title').textContent = 'Agregar Nuevo Servidor de Descarga';
  document.getElementById('ptl-mirror-cancel-btn').classList.add('hidden');
  document.getElementById('ptl-mirror-submit-btn').textContent = 'Agregar Servidor';
  ['ptl-mirror-name', 'ptl-mirror-badge', 'ptl-mirror-url'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
}

async function deletePortalMirror(id) {
  if (!window.portalCloud?.isConnected) return;
  PORTAL_ADMIN_MIRRORS_CACHE = PORTAL_ADMIN_MIRRORS_CACHE.filter(m => m.id !== id);
  await window.portalCloud.saveApkMirrors(PORTAL_ADMIN_MIRRORS_CACHE);
  renderPortalAdminMirrorsList();
  showToast('Servidor eliminado');
}

async function handleSavePortalSupabaseCfg(e) {
  e.preventDefault();
  if (!window.portalCloud) return;
  const pubUrl = (document.getElementById('portal-public-url')?.value || '').trim();
  if (pubUrl) localStorage.setItem('astro_portal_public_url_v1', pubUrl);
  const url = document.getElementById('portal-supa-url').value.trim();
  const key = document.getElementById('portal-supa-key').value.trim();
  window.portalCloud.saveConfig(url, key);
  await loadPortalAdminPanel();
  showToast('Conexión y URL del Portal Astro Tasas actualizadas');
}

async function handleSavePortalSettings(e) {
  e.preventDefault();
  if (!window.portalCloud?.isConnected) return;
  const ok = await window.portalCloud.saveSettings({
    app_version: document.getElementById('ptl-app-version').value.trim(),
    apk_provider: document.getElementById('ptl-apk-provider').value.trim(),
    apk_size: document.getElementById('ptl-apk-size').value.trim(),
    apk_updated_at: document.getElementById('ptl-apk-updated').value.trim(),
    apk_url: document.getElementById('ptl-apk-url').value.trim(),
    telegram_url: document.getElementById('ptl-telegram-url').value.trim(),
    apk_changelog: document.getElementById('ptl-apk-changelog').value.trim()
  });
  showToast(ok ? 'Configuración de Astro Tasas guardada' : 'Error al guardar en Supabase del Portal', ok ? 'success' : 'error');
}

async function handleCreatePortalNotif(e) {
  e.preventDefault();
  if (!window.portalCloud?.isConnected) return;
  const ok = await window.portalCloud.createNotification({
    title: document.getElementById('ptl-notif-title').value.trim(),
    type: document.getElementById('ptl-notif-type').value,
    message: document.getElementById('ptl-notif-msg').value.trim()
  });
  if (ok) {
    e.target.reset();
    await loadPortalAdminPanel();
    showToast('Notificación publicada en el Portal');
  }
}

async function deletePortalNotif(id) {
  if (!window.portalCloud?.isConnected) return;
  if (await window.portalCloud.deleteNotification(id)) {
    await loadPortalAdminPanel();
    showToast('Notificación eliminada');
  }
}

async function handleSavePortalPost(e) {
  e.preventDefault();
  if (!window.portalCloud?.isConnected) return;
  const payload = {
    title: document.getElementById('ptl-post-title').value.trim(),
    category: document.getElementById('ptl-post-category').value.trim() || 'Novedades',
    read_time: document.getElementById('ptl-post-readtime').value.trim() || '3 min',
    summary: document.getElementById('ptl-post-summary').value.trim(),
    content: document.getElementById('ptl-post-content').value.trim()
  };
  const ok = PORTAL_EDITING_POST_ID
    ? await window.portalCloud.updatePost(PORTAL_EDITING_POST_ID, payload)
    : await window.portalCloud.createPost(payload);
  if (ok) {
    cancelEditPortalPost();
    await loadPortalAdminPanel();
    showToast('Artículo guardado en el Portal');
  }
}

function editPortalPost(id) {
  const p = PORTAL_ADMIN_POSTS_CACHE.find(x => x.id === id);
  if (!p) return;
  PORTAL_EDITING_POST_ID = id;
  document.getElementById('ptl-post-form-title').textContent = 'Editando Artículo del Portal';
  document.getElementById('ptl-post-cancel-edit').classList.remove('hidden');
  document.getElementById('ptl-post-title').value = p.title || '';
  document.getElementById('ptl-post-category').value = p.category || '';
  document.getElementById('ptl-post-readtime').value = p.read_time || '';
  document.getElementById('ptl-post-summary').value = p.summary || '';
  document.getElementById('ptl-post-content').value = p.content || '';
}

function cancelEditPortalPost() {
  PORTAL_EDITING_POST_ID = null;
  document.getElementById('ptl-post-form-title').textContent = '3. Artículos del Blog (posts)';
  document.getElementById('ptl-post-cancel-edit').classList.add('hidden');
  ['ptl-post-title', 'ptl-post-summary', 'ptl-post-content'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
}

async function deletePortalPost(id) {
  if (!window.portalCloud?.isConnected) return;
  if (await window.portalCloud.deletePost(id)) {
    await loadPortalAdminPanel();
    showToast('Artículo eliminado del Portal');
  }
}

async function deletePortalComment(id) {
  if (!window.portalCloud?.isConnected) return;
  if (await window.portalCloud.deleteComment(id)) {
    await loadPortalAdminPanel();
    showToast('Comentario eliminado del Portal');
  }
}

document.addEventListener('DOMContentLoaded', initStore);
