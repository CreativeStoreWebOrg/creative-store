// ============================================================================
// CONFIGURACIÓN, CATÁLOGO (CON PLANES DE PAGO POR ÍTEM) Y PASARELA DE PAGOS
// ============================================================================

const STORE_STORAGE_KEYS = {
  CONFIG: 'astro_store_config_prod_v1',
  CATALOG: 'astro_store_catalog_prod_v1',
  SALES_CATALOGS: 'astro_store_sales_catalogs_prod_v1',
  CATEGORIES: 'astro_store_categories_prod_v1',
  PROJECTS: 'astro_store_projects_prod_v1',
  ACTIVE_JOBS: 'astro_store_active_jobs_prod_v1',
  MY_JOBS_KEYS: 'astro_store_my_jobs_keys_prod_v1',
  PAYMENT_REPORTS: 'astro_store_payment_reports_prod_v1',
  LAST_CUSTOMER_PAYMENT: 'astro_store_last_customer_payment_prod_v1',
  COUPONS: 'astro_store_coupons_prod_v1',
  SPONSORS: 'astro_store_sponsors_prod_v1',
  CONTRACTS: 'astro_store_contracts_prod_v1',
  SIMULATOR_MODE: 'astro_store_simulator_mode_v1',
  SUPABASE_CFG: 'astro_store_supabase_cfg_prod_v1',
  PORTAL_SUPA_CFG: 'astro_portal_supa_cfg_v1',
  IMAGE_CLOUD_CFG: 'astro_store_image_cloud_cfg_prod_v1',
  PAYMENT_ACCOUNTS: 'astro_store_pay_accounts_prod_v1',
  PAYMENT_PLANS: 'astro_store_pay_plans_prod_v1',
  CART: 'astro_store_cart_prod_v1',
  ADMIN_AUTH: 'astro_store_admin_auth_prod_v1',
  ADMIN_PASS: 'astro_store_admin_pass_prod_v1',
  BCV_RATES_CACHE: 'astro_store_bcv_rates_prod_v1'
};

// Proyectos / Trabajos Realizados (Portafolio) — vacío hasta que el Admin agregue reales
const DEFAULT_PROJECTS = [];

// Trabajos y Servicios Activos — vacío hasta que el Admin o clientes registren reales
const DEFAULT_ACTIVE_JOBS = [];

// Catálogos de Ventas configurables desde el Panel Admin
const DEFAULT_SALES_CATALOGS = [];

// Categorías de Productos y Servicios configurables desde el Panel Admin
const DEFAULT_CATEGORIES = [];

const DEFAULT_STORE_CONFIG = {
  brandName: 'Creative Store',
  tagline: 'Tienda Digital & Servicios Creativos',
  heroGreeting: 'Bienvenido a',
  heroHighlight: 'Creative Store',
  heroSubtitle: 'Explora productos, servicios y recursos creativos, canjea tus códigos especiales o coordina tu proyecto directo por WhatsApp.',
  whatsappNumber: '584147966697',
  adminEmail: '',
  currencySymbol: '$',
  welcomeMessage: '¡Hola! Vengo desde Creative Store y me gustaría más información.'
};

// Cuentas / Destinos de Pago — vacío hasta que el Admin agregue sus cuentas reales
const DEFAULT_PAYMENT_ACCOUNTS = [];

// Modalidades / Tipos de Pago controlados desde el Panel Admin
const DEFAULT_PAYMENT_PLANS = [
  {
    id: 'plan-contado',
    mode: 'contado', // 'contado' | 'partes' | 'abonos'
    name: 'Pago al Contado (100%)',
    initialPercent: 100,
    deadlineDays: 0,
    description: 'Se paga el 100% del monto total en una sola exhibición para iniciar o entregar de inmediato.',
    active: true
  },
  {
    id: 'plan-partes',
    mode: 'partes',
    name: 'Pago en 2 Partes (50% / 50%)',
    initialPercent: 50,
    deadlineDays: 0,
    description: 'Pagas un porcentaje inicial para comenzar el trabajo y el resto al finalizar y entregar.',
    active: true
  },
  {
    id: 'plan-abonos',
    mode: 'abonos',
    name: 'Acreditando Fondos (Abonos)',
    initialPercent: 25,
    deadlineDays: 15,
    description: 'Puedes ir abonando dentro del plazo establecido. Si no se completa en ese tiempo, el trabajo/servicio se cancela.',
    active: true
  }
];

// Catálogo inicial vacío (solo datos reales subidos por el Admin)
const DEFAULT_CATALOG_ITEMS = [];

function isSimulatorModeEnabled() {
  try {
    return localStorage.getItem(STORE_STORAGE_KEYS.SIMULATOR_MODE) === 'true';
  } catch (e) {
    return false;
  }
}

function setSimulatorModeEnabled(enabled) {
  try {
    if (enabled) {
      localStorage.setItem(STORE_STORAGE_KEYS.SIMULATOR_MODE, 'true');
    } else {
      localStorage.removeItem(STORE_STORAGE_KEYS.SIMULATOR_MODE);
    }
  } catch (e) {}
}

function clearSimulatorSandbox() {
  try {
    Object.values(STORE_STORAGE_KEYS).forEach(k => {
      localStorage.removeItem('sim_' + k);
    });
    localStorage.removeItem(STORE_STORAGE_KEYS.SIMULATOR_MODE);
  } catch (e) {}
}

function loadFromStorage(key, fallback) {
  try {
    if (isSimulatorModeEnabled()) {
      const simSaved = localStorage.getItem('sim_' + key);
      if (simSaved) return JSON.parse(simSaved);
    }
    const saved = localStorage.getItem(key);
    if (saved) return JSON.parse(saved);
  } catch (e) {}
  return Array.isArray(fallback) ? fallback.map(i => ({ ...i })) : { ...fallback };
}

function saveToStorage(key, value) {
  const targetKey = isSimulatorModeEnabled() ? ('sim_' + key) : key;
  localStorage.setItem(targetKey, JSON.stringify(value));
}

function loadStoreConfig() {
  const merged = { ...DEFAULT_STORE_CONFIG, ...loadFromStorage(STORE_STORAGE_KEYS.CONFIG, DEFAULT_STORE_CONFIG) };
  if (merged.brandName === 'Astro Store') merged.brandName = 'Creative Store';
  if (merged.heroHighlight === 'Astro Store') merged.heroHighlight = 'Creative Store';
  if (typeof merged.welcomeMessage === 'string' && merged.welcomeMessage.includes('Astro Store')) {
    merged.welcomeMessage = merged.welcomeMessage.replace(/Astro Store/g, 'Creative Store');
  }
  return merged;
}

function loadCatalogItems() {
  const data = loadFromStorage(STORE_STORAGE_KEYS.CATALOG, DEFAULT_CATALOG_ITEMS);
  if (!Array.isArray(data)) return [];
  return data.map(item => {
    const rawPrice = item.price;
    const isMissingPrice = rawPrice === null || rawPrice === undefined || rawPrice === '';
    const priceOnRequest = Boolean(item.priceOnRequest || isMissingPrice);
    const parsedPrice = priceOnRequest ? null : (Number.isFinite(Number(rawPrice)) ? Number(rawPrice) : null);
    const quoteWithPrice = Boolean(item.quoteWithPrice && !priceOnRequest && parsedPrice !== null);
    const rawCost = item.costPrice;
    const costPrice = (rawCost !== null && rawCost !== undefined && rawCost !== '' && Number.isFinite(Number(rawCost)))
      ? Number(rawCost)
      : null;
    return {
      ...item,
      price: parsedPrice,
      costPrice,
      costSource: String(item.costSource || '').trim(),
      priceOnRequest: priceOnRequest || parsedPrice === null,
      quoteWithPrice,
      privateLinkOnly: Boolean(item.privateLinkOnly),
      purchaseMode: item.purchaseMode || 'unidad',
      purchaseDetail: item.purchaseDetail || '',
      salesCatalogId: item.salesCatalogId || '',
      defaultAccountId: item.defaultAccountId || '',
      allowedAccountIds: Array.isArray(item.allowedAccountIds) ? item.allowedAccountIds : [],
      allowedPlanIds: Array.isArray(item.allowedPlanIds) && item.allowedPlanIds.length
        ? item.allowedPlanIds
        : (priceOnRequest || quoteWithPrice ? [] : ['plan-contado'])
    };
  });
}

function loadSalesCatalogs() {
  const data = loadFromStorage(STORE_STORAGE_KEYS.SALES_CATALOGS, DEFAULT_SALES_CATALOGS);
  return Array.isArray(data) ? data : [];
}

function loadCategories() {
  const data = loadFromStorage(STORE_STORAGE_KEYS.CATEGORIES, DEFAULT_CATEGORIES);
  return Array.isArray(data) ? data : [];
}

function loadProjects() {
  const data = loadFromStorage(STORE_STORAGE_KEYS.PROJECTS, DEFAULT_PROJECTS);
  return Array.isArray(data) ? data : [];
}

function loadActiveJobs() {
  const data = loadFromStorage(STORE_STORAGE_KEYS.ACTIVE_JOBS, DEFAULT_ACTIVE_JOBS);
  return Array.isArray(data) ? data : [];
}

function loadMyJobKeys() {
  const data = loadFromStorage(STORE_STORAGE_KEYS.MY_JOBS_KEYS, []);
  return Array.isArray(data) ? data : [];
}

function registerMyJobKey(code, pin) {
  const cleanCode = String(code || '').trim().toUpperCase();
  const cleanPin = String(pin || '').trim();
  if (!cleanCode || !cleanPin) return loadMyJobKeys();
  const list = loadMyJobKeys().filter(k => String(k.code || '').toUpperCase() !== cleanCode);
  list.unshift({ code: cleanCode, pin: cleanPin });
  _baseSaveToStorage(STORE_STORAGE_KEYS.MY_JOBS_KEYS, list.slice(0, 50));
  return list;
}

function loadPaymentReports() {
  const data = loadFromStorage(STORE_STORAGE_KEYS.PAYMENT_REPORTS, []);
  return Array.isArray(data) ? data : [];
}

const DEFAULT_COUPONS = [];

const DEFAULT_SPONSORS = [];

function loadCoupons() {
  const data = loadFromStorage(STORE_STORAGE_KEYS.COUPONS, DEFAULT_COUPONS);
  if (!Array.isArray(data)) return [];
  return data.map(c => ({
    ...c,
    kind: c.kind || 'descuento',
    maxUses: c.maxUses !== undefined && c.maxUses !== null ? (c.maxUses === '' ? null : Number(c.maxUses)) : (c.singleUse ? 1 : null),
    usedCount: Number(c.usedCount || 0),
    durationDays: c.durationDays ? Number(c.durationDays) : 0,
    redemptions: Array.isArray(c.redemptions) ? c.redemptions : []
  }));
}

function loadSponsors() {
  const data = loadFromStorage(STORE_STORAGE_KEYS.SPONSORS, DEFAULT_SPONSORS);
  if (!Array.isArray(data)) return [];
  return data.map(s => {
    const rawPrice = s.price;
    const hasPrice = rawPrice !== null && rawPrice !== undefined && rawPrice !== '' && Number.isFinite(Number(rawPrice));
    return {
      ...s,
      classification: s.classification || 'socio',
      price: s.priceOnRequest ? null : (hasPrice ? Number(rawPrice) : null),
      priceOnRequest: Boolean(s.priceOnRequest || !hasPrice),
      purchaseMode: s.purchaseMode || 'mencion',
      purchaseDetail: s.purchaseDetail || '',
      whatsapp: s.whatsapp || '',
      imageUrl: s.imageUrl || '',
      allowQuote: s.allowQuote !== false
    };
  });
}

// ============================================================================
// CAPA HÍBRIDA SUPABASE + NUBE EXTERNA DE IMÁGENES (CLOUDINARY / IMGBB / STORAGE)
// ============================================================================

const DEFAULT_SUPABASE_CFG = {
  url: 'https://hbuthwbjhiyxprnnwutb.supabase.co',
  anonKey: 'sb_publishable_2m6DrtifjgnhcMzKPl1Vxw_D7SkNgo_'
};

const DEFAULT_IMAGE_CLOUD_CFG = {
  provider: 'local', // 'local' | 'cloudinary' | 'imgbb' | 'supabase'
  param1: '',        // Cloud Name / ImgBB API Key / Bucket Name
  param2: ''         // Upload Preset (Cloudinary)
};

function loadSupabaseCfg() {
  const saved = loadFromStorage(STORE_STORAGE_KEYS.SUPABASE_CFG, DEFAULT_SUPABASE_CFG);
  return {
    url: (saved && saved.url) ? saved.url : DEFAULT_SUPABASE_CFG.url,
    anonKey: (saved && saved.anonKey) ? saved.anonKey : DEFAULT_SUPABASE_CFG.anonKey
  };
}

function loadImageCloudCfg() {
  return { ...DEFAULT_IMAGE_CLOUD_CFG, ...loadFromStorage(STORE_STORAGE_KEYS.IMAGE_CLOUD_CFG, DEFAULT_IMAGE_CLOUD_CFG) };
}

class StoreCloudService {
  constructor() {
    this.client = null;
    this.isConnected = false;
    this.initClient();
  }

  initClient() {
    const cfg = loadSupabaseCfg();
    if (cfg.url && cfg.anonKey && window.supabase && typeof window.supabase.createClient === 'function') {
      try {
        this.client = window.supabase.createClient(cfg.url.trim(), cfg.anonKey.trim());
        this.isConnected = true;
        return true;
      } catch (e) {}
    }
    this.client = null;
    this.isConnected = false;
    return false;
  }

  subscribeLiveUpdates(onChangeCallback) {
    if (!this.client || this._liveChannel) return false;
    try {
      this._liveChannel = this.client
        .channel('store-live-sync')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'store_collections' }, () => {
          if (typeof onChangeCallback === 'function') onChangeCallback();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'private_jobs' }, () => {
          if (typeof onChangeCallback === 'function') onChangeCallback();
        })
        .subscribe();
      return true;
    } catch (e) {}
    return false;
  }

  async uploadPdfBlobToConfiguredCloud(pdfBlob, fileName) {
    const cfg = loadImageCloudCfg();
    if (!pdfBlob || !this.client) return null;
    if (cfg.provider === 'supabase' && cfg.param1) {
      try {
        const bucket = cfg.param1.trim();
        const safeName = String(fileName || `Reporte_${Date.now()}.pdf`).replace(/[^a-zA-Z0-9._-]/g, '_');
        const filePath = `reports/${Date.now()}_${safeName}`;
        const { error } = await this.client.storage.from(bucket).upload(filePath, pdfBlob, {
          contentType: 'application/pdf',
          upsert: true
        });
        if (!error) {
          const { data: pub } = this.client.storage.from(bucket).getPublicUrl(filePath);
          if (pub?.publicUrl) return pub.publicUrl;
        }
      } catch (e) {}
    }
    return null;
  }

  async listSupabaseStorageFiles() {
    const cfg = loadImageCloudCfg();
    if (!this.client || cfg.provider !== 'supabase' || !cfg.param1) {
      return { enabled: false, bucket: '', files: [] };
    }
    const bucket = cfg.param1.trim();
    const collected = [];
    for (const folder of ['uploads', 'reports']) {
      try {
        const { data, error } = await this.client.storage.from(bucket).list(folder, { limit: 100 });
        if (!error && Array.isArray(data)) {
          data.forEach(f => {
            if (f.name && f.name !== '.emptyFolderPlaceholder') {
              collected.push({
                path: `${folder}/${f.name}`,
                name: f.name,
                folder,
                size: f.metadata?.size || 0,
                createdAt: f.created_at || f.updated_at || ''
              });
            }
          });
        }
      } catch (e) {}
    }
    return { enabled: true, bucket, files: collected };
  }

  async deleteSupabaseStorageFile(filePath) {
    const cfg = loadImageCloudCfg();
    if (!this.client || cfg.provider !== 'supabase' || !cfg.param1 || !filePath) return false;
    try {
      const { error } = await this.client.storage.from(cfg.param1.trim()).remove([filePath]);
      return !error;
    } catch (e) {
      return false;
    }
  }

  async pushSimulatorPreview(simId, payload) {
    if (!this.client || !simId) return false;
    try {
      const { error } = await this.client
        .from('store_collections')
        .upsert({ key: `sim_preview_${simId}`, data: payload, updated_at: new Date().toISOString() }, { onConflict: 'key' });
      return !error;
    } catch (e) {
      return false;
    }
  }

  async pullSimulatorPreview(simId) {
    if (!this.client || !simId) return null;
    try {
      const { data, error } = await this.client
        .from('store_collections')
        .select('data')
        .eq('key', `sim_preview_${simId}`)
        .maybeSingle();
      if (!error && data && data.data) return data.data;
    } catch (e) {}
    return null;
  }

  async deleteSimulatorPreview(simId) {
    if (!this.client || !simId) return false;
    try {
      const { error } = await this.client
        .from('store_collections')
        .delete()
        .eq('key', `sim_preview_${simId}`);
      return !error;
    } catch (e) {
      return false;
    }
  }

  async pullAllFromCloud(options = {}) {
    if (!this.client) return null;
    try {
      const { data, error } = await this.client.from('store_collections').select('key, data');
      if (error || !Array.isArray(data)) return null;
      const map = {};
      data.forEach(row => {
        // En vista pública, no exponemos etiquetas privadas si vinieran en catálogo (solo se usan en admin)
        map[row.key] = row.data;
      });
      return map;
    } catch (e) {
      return null;
    }
  }

  async registerPrivateJob(job) {
    if (!this.client || !job) return false;
    try {
      const { data, error } = await this.client.rpc('register_private_job', { p_job: job });
      if (!error && data === true) return true;
    } catch (e) {}
    return false;
  }

  async pullAuthorizedJobs(queries) {
    if (!this.client) return { supported: false, jobs: [] };
    try {
      const { data, error } = await this.client.rpc('get_authorized_jobs', { p_queries: Array.isArray(queries) ? queries : [] });
      if (!error && Array.isArray(data)) {
        return { supported: true, jobs: data };
      }
    } catch (e) {}
    return { supported: false, jobs: [] };
  }

  async adminPullAllJobs() {
    if (!this.client) return { supported: false, jobs: [] };
    try {
      const { data, error } = await this.client.rpc('admin_get_all_jobs');
      if (!error && Array.isArray(data)) {
        return { supported: true, jobs: data };
      }
    } catch (e) {}
    return { supported: false, jobs: [] };
  }

  async adminSyncAllJobs(jobs) {
    if (!this.client || !Array.isArray(jobs)) return false;
    try {
      const { data, error } = await this.client.rpc('admin_sync_all_jobs', { p_jobs: jobs });
      if (!error && data === true) return true;
    } catch (e) {}
    return false;
  }

  async pushCollection(key, value) {
    if (!this.client) return false;
    try {
      const { error } = await this.client
        .from('store_collections')
        .upsert({ key, data: value, updated_at: new Date().toISOString() }, { onConflict: 'key' });
      return !error;
    } catch (e) {
      return false;
    }
  }

  async uploadImageToConfiguredCloud(file, fallbackDataUrl) {
    const cfg = loadImageCloudCfg();
    if (!file || cfg.provider === 'local') return fallbackDataUrl;

    try {
      if (cfg.provider === 'cloudinary' && cfg.param1 && cfg.param2) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('upload_preset', cfg.param2.trim());
        const res = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cfg.param1.trim())}/image/upload`, {
          method: 'POST',
          body: fd
        });
        if (res.ok) {
          const json = await res.json();
          if (json.secure_url) return json.secure_url;
        }
      } else if (cfg.provider === 'imgbb' && cfg.param1) {
        const fd = new FormData();
        fd.append('image', fallbackDataUrl.split(',')[1] || '');
        const res = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(cfg.param1.trim())}`, {
          method: 'POST',
          body: fd
        });
        if (res.ok) {
          const json = await res.json();
          if (json?.data?.url) return json.data.url;
        }
      } else if (cfg.provider === 'supabase' && this.client && cfg.param1) {
        const bucket = cfg.param1.trim();
        const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
        const filePath = `uploads/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${ext}`;
        const { error } = await this.client.storage.from(bucket).upload(filePath, file, { upsert: true });
        if (!error) {
          const { data: pub } = this.client.storage.from(bucket).getPublicUrl(filePath);
          if (pub?.publicUrl) return pub.publicUrl;
        }
      }
    } catch (e) {}

    return fallbackDataUrl;
  }
}

window.storeCloud = new StoreCloudService();

// Override de saveToStorage para sincronizar automáticamente con Supabase si está conectado
const _baseSaveToStorage = saveToStorage;
saveToStorage = function (key, value) {
  _baseSaveToStorage(key, value);
  if (isSimulatorModeEnabled()) return; // En Modo Simulador todo queda aislado localmente, nunca sube a Supabase
  const syncable = [
    STORE_STORAGE_KEYS.CONFIG,
    STORE_STORAGE_KEYS.CATALOG,
    STORE_STORAGE_KEYS.SALES_CATALOGS,
    STORE_STORAGE_KEYS.CATEGORIES,
    STORE_STORAGE_KEYS.PROJECTS,
    STORE_STORAGE_KEYS.ACTIVE_JOBS,
    STORE_STORAGE_KEYS.PAYMENT_REPORTS,
    STORE_STORAGE_KEYS.PAYMENT_ACCOUNTS,
    STORE_STORAGE_KEYS.PAYMENT_PLANS,
    STORE_STORAGE_KEYS.COUPONS,
    STORE_STORAGE_KEYS.SPONSORS,
    STORE_STORAGE_KEYS.CONTRACTS
  ];
  if (syncable.includes(key) && window.storeCloud && window.storeCloud.isConnected) {
    if (key === STORE_STORAGE_KEYS.ACTIVE_JOBS) {
      const isAdminPage = typeof document !== 'undefined' && document.body?.dataset?.page === 'admin';
      if (isAdminPage || (typeof STORE_STATE !== 'undefined' && STORE_STATE.isAdminAuthenticated)) {
        window.storeCloud.adminSyncAllJobs(value).then(ok => {
          if (!ok) window.storeCloud.pushCollection(key, value);
        });
      }
      return;
    }
    window.storeCloud.pushCollection(key, value);
  }
};

function loadContracts() {
  const data = loadFromStorage(STORE_STORAGE_KEYS.CONTRACTS, []);
  return Array.isArray(data) ? data : [];
}

function loadPaymentAccounts() {
  const data = loadFromStorage(STORE_STORAGE_KEYS.PAYMENT_ACCOUNTS, DEFAULT_PAYMENT_ACCOUNTS);
  const list = Array.isArray(data) ? data : DEFAULT_PAYMENT_ACCOUNTS.map(i => ({ ...i }));
  return list.map(a => {
    const vis = a.visibility || (a.active === false ? 'oculta' : 'general');
    return {
      ...a,
      alias: a.alias || '',
      visibility: vis,
      active: vis !== 'oculta'
    };
  });
}

function loadPaymentPlans() {
  const data = loadFromStorage(STORE_STORAGE_KEYS.PAYMENT_PLANS, DEFAULT_PAYMENT_PLANS);
  return Array.isArray(data) ? data : DEFAULT_PAYMENT_PLANS.map(i => ({ ...i }));
}

function normalizeWhatsAppPhone(rawPhone) {
  let digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = '58' + digits.slice(1);
  }
  return digits || '584147966697';
}

function buildWhatsAppUrl(message, configOverride = null) {
  const cfg = configOverride || loadStoreConfig();
  const cleanPhone = normalizeWhatsAppPhone(cfg.whatsappNumber);
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

// ============================================================================
// SERVICIO GRATUITO DE TASAS OFICIALES DEL BANCO CENTRAL DE VENEZUELA (BCV)
// ============================================================================

function loadCachedBcvRates() {
  try {
    const raw = localStorage.getItem(STORE_STORAGE_KEYS.BCV_RATES_CACHE);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return {
    usd: 46.85,
    eur: 50.60,
    updatedAt: null,
    isLive: false,
    source: 'Caché local'
  };
}

async function fetchLiveBcvRates() {
  let usd = 0;
  let eur = 0;
  let apiTimestamp = null;

  // 1. Dólar Oficial BCV (API gratuita ve.dolarapi.com)
  try {
    const resUsd = await fetch('https://ve.dolarapi.com/v1/dolares/oficial', { cache: 'no-store' });
    if (resUsd.ok) {
      const json = await resUsd.json();
      usd = Number(json.promedio || json.venta || json.compra || 0);
      if (json.fechaActualizacion) apiTimestamp = json.fechaActualizacion;
    }
  } catch (e) {}

  // 2. Euro Oficial BCV (API gratuita ve.dolarapi.com)
  try {
    const resEur = await fetch('https://ve.dolarapi.com/v1/euros/oficial', { cache: 'no-store' });
    if (resEur.ok) {
      const json = await resEur.json();
      eur = Number(json.promedio || json.venta || json.compra || 0);
    }
  } catch (e) {}

  // Respaldo gratuito para Euro si el endpoint de euros no responde
  if (eur <= 0 && usd > 0) {
    try {
      const resEr = await fetch('https://open.er-api.com/v6/latest/USD');
      if (resEr.ok) {
        const erJson = await resEr.json();
        const eurPerUsd = Number(erJson?.rates?.EUR || 0);
        if (eurPerUsd > 0) eur = usd / eurPerUsd;
      }
    } catch (e) {}
    if (eur <= 0) eur = usd * 1.08;
  }

  const cached = loadCachedBcvRates();
  const finalUsd = usd > 0 ? usd : cached.usd;
  const finalEur = eur > 0 ? eur : (usd > 0 ? usd * 1.08 : cached.eur);

  const result = {
    usd: Number(finalUsd.toFixed(2)),
    eur: Number(finalEur.toFixed(2)),
    updatedAt: apiTimestamp || new Date().toISOString(),
    isLive: usd > 0,
    source: usd > 0 ? 'BCV Oficial (ve.dolarapi.com)' : 'Caché Offline'
  };

  try {
    localStorage.setItem(STORE_STORAGE_KEYS.BCV_RATES_CACHE, JSON.stringify(result));
  } catch (e) {}

  return result;
}

function formatBs(amountUsd, usdRate) {
  const bs = (Number(amountUsd) || 0) * (Number(usdRate) || 0);
  return 'Bs. ' + bs.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// ============================================================================
// CLIENTE SUPABASE INDEPENDIENTE PARA PORTAL WEB ASTRO TASAS (SIN UNIFICAR BD)
// ============================================================================
const DEFAULT_PORTAL_SUPABASE_CFG = {
  url: 'https://kxilovoovnbecneyjnkk.supabase.co',
  anonKey: 'sb_publishable_6hQqAvYT4zaLutnbC5EFZA_EhER44HG'
};

class PortalTasasCloudService {
  constructor() {
    this.client = null;
    this.isConnected = false;
    this.initClient();
  }

  getConfig() {
    try {
      const raw = localStorage.getItem(STORE_STORAGE_KEYS.PORTAL_SUPA_CFG);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.url && parsed.anonKey) return parsed;
      }
    } catch (e) {}
    return { ...DEFAULT_PORTAL_SUPABASE_CFG };
  }

  saveConfig(url, anonKey) {
    const cleanUrl = String(url || '').trim().replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '');
    const cleanKey = String(anonKey || '').trim();
    localStorage.setItem(STORE_STORAGE_KEYS.PORTAL_SUPA_CFG, JSON.stringify({ url: cleanUrl, anonKey: cleanKey }));
    return this.initClient();
  }

  initClient() {
    const cfg = this.getConfig();
    if (cfg.url && cfg.anonKey && window.supabase && typeof window.supabase.createClient === 'function') {
      try {
        this.client = window.supabase.createClient(cfg.url.trim(), cfg.anonKey.trim());
        this.isConnected = true;
        return true;
      } catch (e) {}
    }
    this.client = null;
    this.isConnected = false;
    return false;
  }

  async getSettings() {
    if (!this.client) return null;
    const { data, error } = await this.client.from('app_settings').select('*').eq('id', 1).maybeSingle();
    return !error ? data : null;
  }

  async saveSettings(settings) {
    if (!this.client) return false;
    const { error } = await this.client.from('app_settings').upsert({ id: 1, ...settings, updated_at: new Date().toISOString() });
    return !error;
  }

  async getNotifications() {
    if (!this.client) return [];
    const { data, error } = await this.client.from('notifications').select('*').order('created_at', { ascending: false });
    return !error && Array.isArray(data) ? data : [];
  }

  async createNotification(notif) {
    if (!this.client) return false;
    const { error } = await this.client.from('notifications').insert([notif]);
    return !error;
  }

  async deleteNotification(id) {
    if (!this.client) return false;
    const { error } = await this.client.from('notifications').delete().eq('id', id);
    return !error;
  }

  async getPosts() {
    if (!this.client) return [];
    const { data, error } = await this.client.from('posts').select('*').order('created_at', { ascending: false });
    return !error && Array.isArray(data) ? data : [];
  }

  async createPost(post) {
    if (!this.client) return false;
    const { error } = await this.client.from('posts').insert([post]);
    return !error;
  }

  async updatePost(id, post) {
    if (!this.client) return false;
    const { error } = await this.client.from('posts').update(post).eq('id', id);
    return !error;
  }

  async deletePost(id) {
    if (!this.client) return false;
    const { error } = await this.client.from('posts').delete().eq('id', id);
    return !error;
  }

  async getComments() {
    if (!this.client) return [];
    const { data, error } = await this.client.from('comments').select('*').order('created_at', { ascending: false });
    return !error && Array.isArray(data) ? data : [];
  }

  async deleteComment(id) {
    if (!this.client) return false;
    const { error } = await this.client.from('comments').delete().eq('id', id);
    return !error;
  }

  async getApkMirrors() {
    if (!this.client) return [];
    try {
      const { data, error } = await this.client.from('app_settings').select('apk_url').eq('id', 2).maybeSingle();
      if (!error && data && data.apk_url) {
        const parsed = JSON.parse(data.apk_url);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return [];
  }

  async saveApkMirrors(mirrorsList) {
    if (!this.client) return false;
    const { error } = await this.client.from('app_settings').upsert({
      id: 2,
      app_version: '2.5.6',
      apk_provider: 'MIRRORS_CONFIG',
      apk_url: JSON.stringify(Array.isArray(mirrorsList) ? mirrorsList : []),
      apk_size: 'Multi-cloud',
      apk_updated_at: 'Actualizado',
      apk_changelog: 'Lista dinámica de nubes de descarga',
      telegram_url: 'https://t.me/+A6xwBk-NT_Y1NGRh',
      updated_at: new Date().toISOString()
    }, { onConflict: 'id' });
    return !error;
  }

  async getVerifiedInstallsStats() {
    if (!this.client) return { totalCount: 0, androidAppCount: 0, webVerifiedCount: 0, recentDevices: [] };
    try {
      const { data, error } = await this.client
        .from('app_settings')
        .select('id, app_version, apk_provider, apk_url, apk_size, updated_at')
        .gt('id', 1)
        .in('apk_provider', ['ANDROID_VERIFIED_INSTALL', 'VERIFIED_DEVICE_DOWNLOAD'])
        .order('updated_at', { ascending: false });
      if (!error && Array.isArray(data)) {
        return {
          totalCount: data.length,
          androidAppCount: data.filter(r => r.apk_provider === 'ANDROID_VERIFIED_INSTALL').length,
          webVerifiedCount: data.filter(r => r.apk_provider === 'VERIFIED_DEVICE_DOWNLOAD').length,
          recentDevices: data.slice(0, 15)
        };
      }
    } catch (e) {}
    return { totalCount: 0, androidAppCount: 0, webVerifiedCount: 0, recentDevices: [] };
  }
}

window.portalCloud = new PortalTasasCloudService();
