/* Konfigurasi Proyek Terpadu GIO910 — RCOS v8.5.3 Full Integrated Ecosystem (7 PT · 51 COA PSAK 65/71 · 128/128 FORCE RLS · 160 Aset · 259 SDM · 11 Multi-Geofence · 4-Mode POS · Period Lock · 1-Pintu API & SSO) */
window.__KAI_UNIFIED_VERSION__ = '2026.12.01-v853-full-integrated';
window.__KAI_GATEWAY_BASE__ = '/api';
window.__KAI_AUTH_API__ = '/api/auth';
window.__KAI_OPS_API__ = '/api/ops';
window.__KAI_INVEST_API__ = '/api/invest';
window.__KAI_HUB_API__ = '/api/hub';
window.__KAI_PARAMS_API__ = '/api/params';
window.__KAI_STORE_API__ = '/api/store';
window.__KAI_CAREER_API__ = '/api/career';
window.__KAI_CONNECTORS_API__ = '/api/connectors';
window.__KAI_GATEWAY_REGISTRY__ = '/api/gateway';
window.__KAI_COMMERCE_OPS_API__ = '/api/commerce';
window.__KAI_POS_URL__ = '/pos.html';
window.__KAI_SUPABASE_URL__ = window.__KAI_SUPABASE_URL__ || 'https://dttclgkjfiwcovvqrckw.supabase.co';
window.__KAI_SUPABASE_API_URL__ = window.__KAI_SUPABASE_API_URL__ || 'https://dttclgkjfiwcovvqrckw.supabase.co/functions/v1/gio910-api';
window.__KAI_SUPABASE_OPS_URL__ = window.__KAI_SUPABASE_OPS_URL__ || 'https://dttclgkjfiwcovvqrckw.supabase.co/functions/v1/gio910-ops';
window.__KAI_SUPABASE_INVEST_URL__ = window.__KAI_SUPABASE_INVEST_URL__ || 'https://dttclgkjfiwcovvqrckw.supabase.co/functions/v1/gio910-investment';
window.__KAI_SUPABASE_AUTH_URL__ = window.__KAI_SUPABASE_AUTH_URL__ || 'https://dttclgkjfiwcovvqrckw.supabase.co/functions/v1/gio910-auth';
window.__KAI_SUPABASE_HUB_URL__ = window.__KAI_SUPABASE_HUB_URL__ || 'https://dttclgkjfiwcovvqrckw.supabase.co/functions/v1/gio910-hub';
window.__KAI_SUPABASE_ANON_KEY__ = '';
window.__KAI_VERCEL_URL__ = window.__KAI_VERCEL_URL__ || (typeof location !== 'undefined' && /vercel\.app|gio910\.biz\.id/.test(location.hostname) ? location.origin : 'https://gio910.biz.id');
window.__KAI_RCOS_FLAGS__ = {
  version: '2026.12.01-v853-full-integrated',
  engine: 'rcos-v8.5.3-full-integrated',
  ssoMode: 'biometric-ekyc-zero-downgrade-v853',
  sharedVercelEnvVars: 8,
  entitiesCount: 7,
  coaCount: 51,
  assetsUniverseCount: 160,
  headcountProvisioned: 259,
  divisionsQuotaTracked: 25,
  geofencePointsCount: 11,
  rlsCoveragePct: 100,
  rlsTablesCount: 128,
  forceRlsTablesCount: 128,
  migrationsCount: 56,
  securityAdvisorDefects: 0,
  unindexedForeignKeys: 0,
  accountingPeriodLock: true,
  web3Mode: 'sandbox_paused',
  copyHubTokenMode: 'per_order_unique_hashed_token',
  authProxyBase: '/api/auth',
  opsProxyBase: '/api/ops',
  investProxyBase: '/api/invest',
  hubProxyBase: '/api/hub',
  paramsProxyBase: '/api/params',
  storeProxyBase: '/api/store',
  careerProxyBase: '/api/career',
  commerceOpsUrl: '/api/commerce',
  gatewayEndpoint: '/api/gateway',
  commandCenterPath: '/rcos.html',
  investmentOsPath: '/investasi.html',
  posTerminalPath: '/pos.html',
  geraiStorePath: '/gerai.html',
  careerPortalPath: '/karir.html',
  parameterHubPath: '/parameter.html',
  primaryDomain: 'https://gio910.biz.id',
  fleetDomains: ['https://gio910.biz.id', 'https://gio910gerai.vercel.app', 'https://gio910-jv38.vercel.app'],
  wordpressSites: {
    gerai: 'https://gio910gerai.wordpress.com',
    blog: 'https://gio910blog.wordpress.com',
    reserved: 'https://gio910.wordpress.com',
    restApiGerai: 'https://public-api.wordpress.com/wp/v2/sites/gio910gerai.wordpress.com/posts',
    restApiBlog: 'https://public-api.wordpress.com/wp/v2/sites/gio910blog.wordpress.com/posts'
  },
  liveWebhooks: ['vercel', 'copyhub_payment']
};
window.__KAI_CONNECTORS__ = window.__KAI_CONNECTORS__ || {
  proxyEndpoint: '/api/connectors',
  totalConnectors: 14,
  activeCount: 13,
  activeSlugs: ['figma', 'gmail', 'google_calendar', 'google_docs', 'google_drive', 'google_sheets', 'google_slides', 'linear', 'notion', 'supabase', 'vercel', 'wordpress', 'github'],
  pausedSlugs: ['dropbox'],
  figmaFileKey: 'oiSuDVXhzfUzi0nSO7FFyB',
  linearProjectKey: 'GIO',
  wordpressPrimarySite: 'gio910gerai.wordpress.com',
  wordpressBlogSite: 'gio910blog.wordpress.com'
};
window.__KAI_HUB_PARAMS__ = window.__KAI_HUB_PARAMS__ || {
  supabaseUrl: window.__KAI_SUPABASE_URL__,
  supabaseApiUrl: window.__KAI_SUPABASE_API_URL__,
  supabaseOpsUrl: window.__KAI_SUPABASE_OPS_URL__,
  supabaseInvestUrl: window.__KAI_SUPABASE_INVEST_URL__,
  supabaseAuthUrl: window.__KAI_SUPABASE_AUTH_URL__,
  supabaseHubUrl: window.__KAI_SUPABASE_HUB_URL__,
  supabaseAnonKey: '',
  vercelUrl: window.__KAI_VERCEL_URL__,
  primaryDomain: 'https://gio910.biz.id',
  wordpressUrl: 'https://gio910gerai.wordpress.com',
  wordpressBlogUrl: 'https://gio910blog.wordpress.com',
  authProxy: '/api/auth',
  opsProxy: '/api/ops',
  investProxy: '/api/invest',
  paramsProxy: '/api/params',
  storeProxy: '/api/store',
  careerProxy: '/api/career',
  connectorsProxy: '/api/connectors',
  gatewayRegistry: '/api/gateway',
  mapsKey: '',
  freenameDomain: 'geraiinovasiolahan.gio910',
  ensSpace: 'gio910gerai.eth',
  daoDomain: 'gio910gerai.dao',
  chainId: '8453'
};
window.__GAS_MAPS_KEY__ = window.__GAS_MAPS_KEY__ || window.__KAI_HUB_PARAMS__.mapsKey || '';
window.__KAI_UNIFIED_MODULES__ = [
  { id: 'portal', label: 'Portal Kantor AI', path: 'portal.html', desc: 'Portal utama 4 Lantai (42 Ruang · 277 Meja), 14 layar kerja & Pusat Akuntansi Live' },
  { id: 'rcos', label: 'RCOS v8.5.3 Command Center', path: 'rcos.html', desc: 'Pusat Kendali Enterprise: 7 PT, 51 COA, Kunci Periode Akuntansi, Ops 4 Anak Usaha, 11 Multi-Geofence GPS & HR 259 SDM' },
  { id: 'investasi', label: 'Investment OS (160 Aset)', path: 'investasi.html', desc: 'IPS Engine, Skrining 160 Aset, Valuasi DCF/Multiple, 8 Agen Kuantitatif, Komite Investasi & NAV↔GL PSAK 71' },
  { id: 'pos', label: 'Multi-Outlet POS v8.5.3 (4 Mode)', path: '/pos.html', desc: 'Terminal Kasir Internal Ritel, F&B Meja/Split-Pay, Jasa/Booking, Grosir/B2B + Shift Kasir + Void + Transfer Multi-Gudang' },
  { id: 'parameter', label: 'Pusat Parameter 1-Pintu', path: 'parameter.html', desc: 'Shared Env Vercel, Konfigurasi Pajak Non-PKP/PKP, Plafon Kredit 259 Karyawan, Kuota 25 Divisi & Konektor' },
  { id: 'ekosistem', label: 'Pusat Ekosistem Terpadu', path: 'ekosistem.html', desc: 'Diagnostik Unified Gateway, 3-Project Fleet Vercel, 128/128 FORCE RLS & Matriks 14 Konektor' },
  { id: 'gerai', label: 'Toko Publik PT Gerai & WP', path: 'gerai.html', desc: 'E-Commerce Publik 5 Kategori, Vending 24/7, PUDO Dropbox 0 Ongkir, Feed WordPress gio910gerai & Affiliate' },
  { id: 'karir', label: 'Karir 25 Divisi & Trading Sim', path: 'karir.html', desc: 'Kuota Lowongan 25 Divisi, Kuis Penempatan Adaptif & Live Candlestick Trading Simulator Rp 100 Jt' },
  { id: 'copyhub', label: 'Copy Hub · 5 Mode (SSO)', path: 'copy-hub.html', desc: 'Panduan 5 mode & Token Lisensi Unik Per-Pesanan HMAC-SHA256 (dilindungi SSO)' },
  { id: 'mobile', label: 'Mobile Portal', path: 'gas-mobile/Index.html', desc: 'Portal Kantor AI responsif untuk perangkat seluler (native Vercel + Supabase)' },
  { id: 'daohybrid', label: 'Hybrid DAO (Sandbox)', path: 'dao/hybrid/dao-hybrid-widget.html', desc: 'Mode Sandbox dilindungi SSO hingga Safe Multi-Sig produksi terdaftar' },
  { id: 'daofull', label: 'Full DAO (Sandbox)', path: 'dao/full/dao-full-console.html', desc: 'Mode Sandbox dilindungi SSO — kontrak on-chain menunggu persetujuan Pemilik' },
  { id: 'seo', label: 'Widget SEO & CRM', path: 'seo/widget-ig-freename-kontak.html', desc: 'Video IG Reel, Rujukan Freename & Leads Kontak ke Supabase CRM' }
];
window.__KAI_MEDIA_CONFIG__ = window.__KAI_MEDIA_CONFIG__ || {
  appVersion: 'v2026.12.01-v853-full-integrated',
  appName: 'Portal Kantor AI — Holding Investasi GIO910 (RCOS v8.5.3 Unified Ecosystem)',
  youtubeVideos: [{ title: 'Panduan Portal Kantor AI & RCOS v8.5.3 + Investment OS', url: 'https://www.youtube.com/watch?v=x_rG50E2b2Y' }],
  socialLinks: [
    { label: 'Domain Utama (gio910.biz.id)', url: 'https://gio910.biz.id/' },
    { label: 'RCOS Command Center', url: 'https://gio910.biz.id/rcos.html' },
    { label: 'Investment OS (160 Aset)', url: 'https://gio910.biz.id/investasi.html' },
    { label: 'Toko Publik PT Gerai', url: 'https://gio910.biz.id/gerai.html' },
    { label: 'WordPress PT Gerai (SALIM-SLAMET.IN)', url: 'https://gio910gerai.wordpress.com/' },
    { label: 'WordPress Blog Holding', url: 'https://gio910blog.wordpress.com/' },
    { label: 'GitHub Repo GIO910', url: 'https://github.com/Slam691410/gio910' },
    { label: 'Instagram (@geraiinovasiolahan)', url: 'https://www.instagram.com/geraiinovasiolahan/' }
  ]
};
