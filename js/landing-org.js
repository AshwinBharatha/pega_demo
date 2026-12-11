function uplusInitLandingOrg() {
  const Org = window.UplusOrg;
  if (!Org) {
    console.error('UplusOrg not loaded; organization dropdown will stay empty.');
    return;
  }

  const selectEl = document.getElementById('org-select');
  if (!selectEl) return;

  const servicesCta = document.getElementById('org-services-cta');
  if (servicesCta) {
    servicesCta.addEventListener('click', function () {
      selectEl.focus();
    });
  }

  if (Org.captureLandingOriginals) {
    Org.captureLandingOriginals();
  }

  function populateDropdown() {
    const orgs = Org.getOrganizations();
    const selected = Org.getSelectedOrgId();
    selectEl.innerHTML = '';
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Select organization';
    if (!selected) placeholder.selected = true;
    selectEl.appendChild(placeholder);
    orgs.forEach(function (org) {
      const opt = document.createElement('option');
      opt.value = org.id;
      opt.textContent = org.label;
      if (org.id === selected) {
        opt.selected = true;
        placeholder.selected = false;
      }
      selectEl.appendChild(opt);
    });
  }

  function ensureCardBrandRow(anchor) {
    var row = anchor.querySelector('.card-brand');
    if (row) {
      if (!row.querySelector('.card-brand-suffix')) {
        var missingSuffix = document.createElement('span');
        missingSuffix.className = 'card-brand-suffix';
        row.appendChild(missingSuffix);
      }
      if (!row.querySelector('.card-brand-mark')) {
        var missingImg = document.createElement('img');
        missingImg.className = 'card-brand-mark';
        row.insertBefore(missingImg, row.firstChild);
      }
      return row;
    }
    var img = anchor.querySelector('img');
    if (!img) {
      img = document.createElement('img');
      img.className = 'card-brand-mark';
    } else {
      img.className = 'card-brand-mark';
    }
    row = document.createElement('div');
    row.className = 'card-brand';
    var suffix = document.createElement('span');
    suffix.className = 'card-brand-suffix';
    row.appendChild(img);
    row.appendChild(suffix);
    anchor.insertBefore(row, anchor.firstChild);
    return row;
  }

  function industryLogoPath(industry) {
    return './' + industry + '/img/u+-logo.svg';
  }

  function applySectorSuffix(suffix, industry) {
    if (!suffix) return '';
    var sector = Org.industrySectorSuffix
      ? Org.industrySectorSuffix(industry)
      : '';
    suffix.textContent = sector || '';
    if (Org.industrySectorColor) {
      suffix.style.color = Org.industrySectorColor(industry);
    }
    return sector;
  }

  function showCombinedCardLogo(img, suffix, label, industry) {
    if (!img || !Org.dynamicLogoDataUri) return false;
    img.classList.remove('card-brand-mark--org');
    img.classList.add('card-brand-mark--wide');
    img.style.display = '';
    img.onerror = null;
    img.src = Org.dynamicLogoDataUri(label, industry);
    if (suffix) suffix.textContent = '';
    return true;
  }

  function showMarkLogo(img, suffix, src, industry, onFail, options) {
    if (!img) return;
    options = options || {};
    img.classList.remove('card-brand-mark--wide');
    if (options.orgMark) {
      img.classList.add('card-brand-mark--org');
    } else {
      img.classList.remove('card-brand-mark--org');
    }
    img.style.display = '';
    applySectorSuffix(suffix, industry);
    img.onerror = function () {
      img.onerror = null;
      if (typeof onFail === 'function') {
        onFail();
        return;
      }
      if (!showCombinedCardLogo(img, suffix, 'U+', industry)) {
        img.style.display = 'none';
      }
    };
    img.src = src;
  }

  function resetCardToUplus(anchor, industry) {
    var imagePanel = anchor.querySelector('.image');
    var row = ensureCardBrandRow(anchor);
    var img = row ? row.querySelector('.card-brand-mark') : anchor.querySelector('img');
    var suffix = row ? row.querySelector('.card-brand-suffix') : null;
    if (img) {
      img.alt = '';
      showMarkLogo(img, suffix, industryLogoPath(industry), industry, function () {
        showCombinedCardLogo(img, suffix, 'U+', industry);
      });
    }
    if (imagePanel) {
      imagePanel.style.backgroundImage = '';
      imagePanel.style.backgroundPosition = '';
      imagePanel.style.backgroundRepeat = '';
      var inner = imagePanel.querySelector('div');
      if (inner) inner.style.background = '';
    }
    var base = anchor.getAttribute('data-href');
    if (!base) {
      base = (anchor.getAttribute('href') || '').split('?')[0];
      anchor.setAttribute('data-href', base);
    }
    anchor.setAttribute('href', base);
  }

  function setCardBrand(anchor, orgLabel, industry, markSrc) {
    var row = ensureCardBrandRow(anchor);
    if (!row) return;
    var img = row.querySelector('.card-brand-mark');
    var suffix = row.querySelector('.card-brand-suffix');
    var sector = applySectorSuffix(suffix, industry);
    img.alt = (orgLabel || '') + (sector ? ' ' + sector : '');
    img.classList.remove('card-brand-mark--wide');
    img.classList.add('card-brand-mark--org');
    img.onload = null;
    img.onerror = null;

    if (!markSrc) {
      img.style.display = 'none';
      img.removeAttribute('src');
      return;
    }

    img.onerror = function () {
      img.onerror = null;
      img.style.display = 'none';
    };
    img.style.display = '';
    if (img.getAttribute('src') !== markSrc) {
      img.setAttribute('src', markSrc);
    }
  }

  function paintOrgCardGrid(orgId, orgLabel, markSrc) {
    document.querySelectorAll('.card-grid li a[data-industry]').forEach(
      function (anchor) {
        var industry = anchor.getAttribute('data-industry');
        var imagePanel = anchor.querySelector('.image');
        setCardBrand(anchor, orgLabel, industry, markSrc);
        if (imagePanel) applyHeroPanel(imagePanel, orgId, industry);
        var baseHref = anchor.getAttribute('data-href') || anchor.getAttribute('href');
        if (!anchor.getAttribute('data-href')) {
          anchor.setAttribute('data-href', baseHref.split('?')[0]);
        }
        anchor.setAttribute(
          'href',
          Org.appendOrgQuery(anchor.getAttribute('data-href'), orgId),
        );
      },
    );
  }

  function applyHeroPanel(imagePanel, orgId, industry) {
    const heroes = Org.brandHeroPaths(orgId, industry);
    const defaultSvg = "url('" + industryLogoPath(industry).replace('u+-logo.svg', 'hero-1.svg') + "')";
    const defaultWebp =
      "url('./" + industry + "/img/Hero.webp') 100% 100% / contain no-repeat";
    imagePanel.style.backgroundImage = "url('" + heroes.heroSvg + "')";
    imagePanel.style.backgroundPosition = '100% 0';
    imagePanel.style.backgroundRepeat = 'no-repeat';
    imagePanel.style.backgroundSize = 'contain';
    const inner = imagePanel.querySelector('div');
    if (!inner) return;
    inner.style.background =
      "url('" + heroes.heroWebp + "') 100% 100% / contain no-repeat";
    const testImg = new Image();
    testImg.onerror = function () {
      imagePanel.style.backgroundImage = defaultSvg;
      imagePanel.style.backgroundPosition = '100% 0';
      imagePanel.style.backgroundRepeat = 'no-repeat';
      imagePanel.style.backgroundSize = 'contain';
      inner.style.background = defaultWebp;
    };
    testImg.src = heroes.heroWebp;
  }

  function landingHeadingBase() {
    var O = window.__uplusLandingOriginals;
    return O && O.h1 ? O.h1 : 'Applications';
  }

  function setLandingPageHeading(orgId) {
    var h1 = document.querySelector('.page-header h1');
    if (!h1) return;
    var base = landingHeadingBase();
    if (!orgId) {
      h1.textContent = base;
      return;
    }
    var org = Org.getOrganizationById(orgId);
    h1.textContent =
      org && org.label ? org.label + ' ' + base : base;
  }

  function setLandingDocumentTitle(orgId) {
    if (!orgId) {
      document.title = 'Applications';
      setLandingPageHeading('');
      return;
    }
    var org = Org.getOrganizationById(orgId);
    document.title =
      org && org.label ? org.label + ' Applications' : 'Applications';
    setLandingPageHeading(orgId);
  }

  function resetLandingBranding() {
    document.documentElement.removeAttribute('data-org');
    if (Org.restoreLandingOriginals) {
      Org.restoreLandingOriginals();
    }
    setLandingDocumentTitle('');
    document.querySelectorAll('.card-grid li a[data-industry]').forEach(function (anchor) {
      resetCardToUplus(anchor, anchor.getAttribute('data-industry'));
    });
  }

  function applyBranding(orgId) {
    if (!orgId) {
      resetLandingBranding();
      return;
    }
    const org = Org.getOrganizationById(orgId);
    if (!org || !org.id) {
      resetLandingBranding();
      return;
    }
    document.documentElement.setAttribute('data-org', orgId);
    if (Org.applyBrandToLandingPage) {
      Org.applyBrandToLandingPage(org.label);
    }
    setLandingDocumentTitle(orgId);

    var markSrc = Org.resolveOrgMarkLogoUrl
      ? Org.resolveOrgMarkLogoUrl(orgId)
      : '';
    if (!markSrc) {
      paintOrgCardGrid(orgId, org.label, '');
      return;
    }
    var probe = new Image();
    probe.onload = function () {
      var ok = probe.naturalWidth > 0;
      paintOrgCardGrid(orgId, org.label, ok ? markSrc : '');
    };
    probe.onerror = function () {
      paintOrgCardGrid(orgId, org.label, '');
    };
    probe.src = markSrc;
  }

  populateDropdown();
  applyBranding(Org.getSelectedOrgId());

  selectEl.addEventListener('change', function () {
    const value = selectEl.value;
    if (value) {
      Org.setSelectedOrgId(value);
    } else {
      Org.setSelectedOrgId('');
    }
    applyBranding(value);
  });

  window.addEventListener('pageshow', function () {
    populateDropdown();
    applyBranding(Org.getSelectedOrgId());
  });
}