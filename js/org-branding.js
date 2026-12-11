/* Shared org list + branding helpers for static pages (landing, admin). */
(function (global) {
  const ORG_STORAGE_KEY = 'uplus_organizations';
  const SELECTED_ORG_KEY = 'uplus_selected_org';
  const DEFAULT_ORG_ID = '';
  const DEFAULT_ORG_LABEL = '';
  const LEGACY_DEFAULT_ORG_ID = 'uplus';

  const INDUSTRY_SECTOR_SUFFIX = {
    retail_bank: 'Bank',
    commercial_bank: 'Bank',
    comms: 'Comms',
    comms_business: 'Comms',
    insurance: 'Insurance',
    health_payer: 'Health',
    health_provider: 'Health',
    health_care: 'Health',
    health_pharma: 'Pharma',
    gov: 'Gov',
    manufacturing: 'Industries',
    auto: 'Auto',
    wealth: 'Wealth',
    travel: 'Travel',
    energy: 'Energy',
  };

  const INDUSTRY_ACCENT = {
    retail_bank: '#005501',
    commercial_bank: '#005501',
    comms: '#5F247E',
    comms_business: '#5F247E',
    insurance: '#CA0000',
    health_payer: '#0C8487',
    health_provider: '#0C8487',
    health_care: '#0C8487',
    health_pharma: '#0C8487',
    gov: '#076bc9',
    manufacturing: '#333333',
    auto: '#1a1a1a',
    wealth: '#005501',
    travel: '#076bc9',
    energy: '#e6a700',
  };

  function slugify(label) {
    return label
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  function normalizeIndustryKey(industry) {
    if (!industry) return '';
    var key = String(industry).trim().toLowerCase();
    if (key === 'enery') return 'energy';
    return key.replace(/-/g, '_');
  }

  function normalizeOrgId(id) {
    if (!id || id === LEGACY_DEFAULT_ORG_ID) return '';
    return id;
  }

  function isOrgEnabled(org) {
    return org && org.enabled !== false;
  }

  function isKnownOrgId(id) {
    if (!id) return false;
    var list = getCustomOrganizations();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id && isOrgEnabled(list[i])) return true;
    }
    return false;
  }

  function getCustomOrganizations() {
    try {
      const raw = localStorage.getItem(ORG_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCustomOrganizations(organizations) {
    const list = Array.isArray(organizations) ? organizations : [];
    try {
      localStorage.setItem(ORG_STORAGE_KEY, JSON.stringify(list));
      return true;
    } catch (e) {
      return false;
    }
  }

  function getOrganizations() {
    return getCustomOrganizations().filter(isOrgEnabled);
  }

  function setOrganizationEnabled(id, enabled) {
    var list = getCustomOrganizations();
    var next = list.map(function (o) {
      if (o.id !== id) return o;
      var copy = {};
      for (var key in o) {
        if (Object.prototype.hasOwnProperty.call(o, key)) copy[key] = o[key];
      }
      copy.enabled = !!enabled;
      return copy;
    });
    if (!saveCustomOrganizations(next)) return false;
    if (!enabled && getSelectedOrgId() === id) {
      setSelectedOrgId('');
    }
    return true;
  }

  function updateOrganization(id, patch) {
    if (!id || !patch) return false;
    var list = getCustomOrganizations();
    var found = false;
    var next = list.map(function (o) {
      if (o.id !== id) return o;
      found = true;
      var copy = {};
      for (var key in o) {
        if (Object.prototype.hasOwnProperty.call(o, key)) copy[key] = o[key];
      }
      if (patch.label != null) {
        var label = String(patch.label).trim();
        if (!label) return o;
        copy.label = label;
      }
      if (patch.logoDataUrl != null) {
        copy.logoDataUrl = patch.logoDataUrl;
      }
      return copy;
    });
    if (!found) return false;
    return saveCustomOrganizations(next);
  }

  function getOrganizationById(id) {
    if (!id) return { id: '', label: '' };
    var custom = getCustomOrganizations();
    for (var i = 0; i < custom.length; i++) {
      if (custom[i].id === id) return custom[i];
    }
    return { id: '', label: '' };
  }

  function getSelectedOrgId() {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get('org');
    if (fromUrl) {
      const id = normalizeOrgId(fromUrl);
      if (isKnownOrgId(id)) {
        localStorage.setItem(SELECTED_ORG_KEY, id);
        return id;
      }
    }
    const stored = localStorage.getItem(SELECTED_ORG_KEY);
    if (stored) {
      const id = normalizeOrgId(stored);
      if (isKnownOrgId(id)) return id;
      localStorage.removeItem(SELECTED_ORG_KEY);
    }
    return '';
  }

  function setSelectedOrgId(id) {
    const normalized = normalizeOrgId(id);
    if (!normalized || !isKnownOrgId(normalized)) {
      localStorage.removeItem(SELECTED_ORG_KEY);
      return;
    }
    localStorage.setItem(SELECTED_ORG_KEY, normalized);
  }

  function brandImageBase(orgId, industry) {
    var folder = normalizeIndustryKey(industry);
    if (!orgId) return './' + folder + '/img';
    return './brands/' + orgId + '/' + folder;
  }

  function brandHeroPaths(orgId, industry) {
    const base = brandImageBase(orgId, industry);
    return { heroSvg: base + '/hero-1.svg', heroWebp: base + '/Hero.webp' };
  }

  function brandLogoPath(orgId, industry) {
    return brandImageBase(orgId, industry) + '/u+-logo.svg';
  }

  function orgMarkLogoPath(orgId) {
    if (!orgId) return '';
    return './brands/' + orgId + '/logo.png';
  }

  function resolveOrgMarkLogoUrl(orgId) {
    if (!orgId) return '';
    var org = getOrganizationById(orgId);
    if (org && org.logoDataUrl) return org.logoDataUrl;
    return '';
  }

  function industrySectorSuffix(industry) {
    return INDUSTRY_SECTOR_SUFFIX[normalizeIndustryKey(industry)] || '';
  }

  function industrySectorColor(industry) {
    return INDUSTRY_ACCENT[normalizeIndustryKey(industry)] || '#295ed9';
  }

  function escapeXml(s) {
    return s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function dynamicLogoDataUri(orgLabel, industry) {
    var key = normalizeIndustryKey(industry);
    const suffix = INDUSTRY_SECTOR_SUFFIX[key] || '';
    const accent = INDUSTRY_ACCENT[key] || '#295ed9';
    const title = suffix ? orgLabel + ' ' + suffix : orgLabel;
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="220" height="58" viewBox="0 0 220 58"><text x="8" y="38" font-family="Inter,Arial,sans-serif" font-size="22" font-weight="600" fill="' +
      accent +
      '">' +
      escapeXml(title) +
      '</text></svg>';
    return 'data:image/svg+xml,' + encodeURIComponent(svg);
  }

  function appendOrgQuery(href, orgId) {
    if (!href || !orgId) return href;
    try {
      const url = new URL(href, window.location.href);
      url.searchParams.set('org', orgId);
      return url.pathname + url.search + url.hash;
    } catch {
      const sep = href.indexOf('?') >= 0 ? '&' : '?';
      return href + sep + 'org=' + encodeURIComponent(orgId);
    }
  }

  function getBrandTextReplacements(orgLabel) {
    return [
      ['Uplus Application', orgLabel + ' Application'],
      ['Uplus application', orgLabel + ' application'],
      ['Uplus Assistance', orgLabel + ' Assistance'],
      ['Uplus OTP', orgLabel + ' OTP'],
      ['from Uplus', 'from ' + orgLabel],
      ['U+Bank', orgLabel + ' Bank'],
      ['U+Comms', orgLabel + ' Comms'],
      ['U+ Insurance', orgLabel + ' Insurance'],
      ['U+Insurance', orgLabel + ' Insurance'],
      ['U+ Health', orgLabel + ' Health'],
      ['U+Health', orgLabel + ' Health'],
      ['U+ Gov', orgLabel + ' Gov'],
      ['U+Gov', orgLabel + ' Gov'],
      ['U+', orgLabel + ' '],
      ['Uplus', orgLabel],
    ];
  }

  function applyBrandToString(str, orgLabel) {
    if (typeof str !== 'string' || !orgLabel) return str;
    var out = str;
    var rules = getBrandTextReplacements(orgLabel);
    for (var r = 0; r < rules.length; r++) {
      if (out.indexOf(rules[r][0]) >= 0) {
        out = out.split(rules[r][0]).join(rules[r][1]);
      }
    }
    return out;
  }

  function applyBrandToLandingPage(orgLabel) {
    var O = global.__uplusLandingOriginals;
    if (!O || !orgLabel) return;
    var h1 = document.querySelector('.page-header h1');
    if (h1) h1.textContent = applyBrandToString(O.h1, orgLabel);
    var desc = document.querySelector('.description');
    if (desc) desc.innerHTML = applyBrandToString(O.description, orgLabel);
    O.aria.forEach(function (item) {
      item.el.setAttribute('aria-label', applyBrandToString(item.value, orgLabel));
    });
    document.querySelectorAll('meta[content]').forEach(function (meta) {
      var key = meta.getAttribute('name') || meta.getAttribute('property') || '';
      if (O.meta[key]) {
        meta.setAttribute('content', applyBrandToString(O.meta[key], orgLabel));
      }
    });
  }

  function restoreLandingOriginals() {
    var O = global.__uplusLandingOriginals;
    if (!O) return;
    var h1 = document.querySelector('.page-header h1');
    if (h1) h1.textContent = O.h1;
    var desc = document.querySelector('.description');
    if (desc) desc.innerHTML = O.description;
    O.aria.forEach(function (item) {
      item.el.setAttribute('aria-label', item.value);
    });
    Object.keys(O.meta).forEach(function (key) {
      var node = document.querySelector(
        'meta[name="' + key + '"], meta[property="' + key + '"]',
      );
      if (node) node.setAttribute('content', O.meta[key]);
    });
  }

  function captureLandingOriginals() {
    if (global.__uplusLandingOriginals) return;
    var h1 = document.querySelector('.page-header h1');
    var desc = document.querySelector('.description');
    var meta = {};
    document.querySelectorAll('meta[content]').forEach(function (m) {
      var key = m.getAttribute('name') || m.getAttribute('property');
      if (key) meta[key] = m.getAttribute('content');
    });
    var aria = [];
    document.querySelectorAll('[aria-label]').forEach(function (el) {
      aria.push({ el: el, value: el.getAttribute('aria-label') });
    });
    global.__uplusLandingOriginals = {
      title: document.title,
      h1: h1 ? h1.textContent : '',
      description: desc ? desc.innerHTML : '',
      meta: meta,
      aria: aria,
    };
  }

  global.UplusOrg = {
    ORG_STORAGE_KEY: ORG_STORAGE_KEY,
    SELECTED_ORG_KEY: SELECTED_ORG_KEY,
    DEFAULT_ORG_ID: DEFAULT_ORG_ID,
    DEFAULT_ORG_LABEL: DEFAULT_ORG_LABEL,
    INDUSTRY_SECTOR_SUFFIX: INDUSTRY_SECTOR_SUFFIX,
    slugify: slugify,
    normalizeIndustryKey: normalizeIndustryKey,
    normalizeOrgId: normalizeOrgId,
    isKnownOrgId: isKnownOrgId,
    isOrgEnabled: isOrgEnabled,
    setOrganizationEnabled: setOrganizationEnabled,
    updateOrganization: updateOrganization,
    getCustomOrganizations: getCustomOrganizations,
    saveCustomOrganizations: saveCustomOrganizations,
    getOrganizations: getOrganizations,
    getOrganizationById: getOrganizationById,
    getSelectedOrgId: getSelectedOrgId,
    setSelectedOrgId: setSelectedOrgId,
    brandImageBase: brandImageBase,
    brandHeroPaths: brandHeroPaths,
    brandLogoPath: brandLogoPath,
    orgMarkLogoPath: orgMarkLogoPath,
    resolveOrgMarkLogoUrl: resolveOrgMarkLogoUrl,
    industrySectorSuffix: industrySectorSuffix,
    industrySectorColor: industrySectorColor,
    INDUSTRY_ACCENT: INDUSTRY_ACCENT,
    dynamicLogoDataUri: dynamicLogoDataUri,
    appendOrgQuery: appendOrgQuery,
    applyBrandToString: applyBrandToString,
    applyBrandToLandingPage: applyBrandToLandingPage,
    captureLandingOriginals: captureLandingOriginals,
    restoreLandingOriginals: restoreLandingOriginals,
  };
})(typeof window !== 'undefined' ? window : globalThis);