/* Portal login for landing / org admin (static pages). */
(function (global) {
  var SESSION_KEY = 'uplus_portal_authenticated';
  var SESSION_USER_KEY = 'uplus_portal_user_email';
  var ACCOUNT_KEY = 'uplus_portal_account';
  var RESET_KEY = 'uplus_portal_password_reset';
  var DEFAULT_EMAIL = 'Admin@novitatestech.com';
  var DEFAULT_PASS = 'Novitates@26';
  var ORG_STORAGE_KEY = 'uplus_organizations';
  var SELECTED_ORG_KEY = 'uplus_selected_org';
  var RESET_TTL_MS = 60 * 60 * 1000;

  function getPortalAccount() {
    try {
      var raw = localStorage.getItem(ACCOUNT_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.email && parsed.password) return parsed;
      }
    } catch (e) {
      /* ignore */
    }
    return { email: DEFAULT_EMAIL, password: DEFAULT_PASS };
  }

  function savePortalAccount(account) {
    try {
      localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
      return true;
    } catch (e) {
      return false;
    }
  }

  function isAuthenticated() {
    try {
      return sessionStorage.getItem(SESSION_KEY) === '1';
    } catch (e) {
      return false;
    }
  }

  function clearOrganizationData() {
    try {
      localStorage.removeItem(ORG_STORAGE_KEY);
      localStorage.removeItem(SELECTED_ORG_KEY);
    } catch (e) {
      /* ignore */
    }
  }

  function login(userId, password) {
    var u = (userId || '').trim();
    var p = password || '';
    var acct = getPortalAccount();
    if (u.toLowerCase() === acct.email.toLowerCase() && p === acct.password) {
      clearOrganizationData();
      try {
        sessionStorage.setItem(SESSION_KEY, '1');
        sessionStorage.setItem(SESSION_USER_KEY, u);
      } catch (e) {
        return false;
      }
      return true;
    }
    return false;
  }

  function logout() {
    try {
      sessionStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_USER_KEY);
    } catch (e) {
      /* ignore */
    }
  }

  function closeSessionMenu() {
    var popup = document.getElementById('portal-session-popup');
    var trigger = document.getElementById('portal-logout');
    if (popup) popup.hidden = true;
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
  }

  function openSessionMenu() {
    var popup = document.getElementById('portal-session-popup');
    var trigger = document.getElementById('portal-logout');
    if (popup) popup.hidden = false;
    if (trigger) trigger.setAttribute('aria-expanded', 'true');
  }

  function performPortalLogout() {
    closeSessionMenu();
    logout();
    setBodyAuthenticated(false);
    global.location.href = landingHref();
  }

  function generateResetToken() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return 'rst-' + Date.now() + '-' + Math.random().toString(36).slice(2, 12);
  }

  function requestPasswordReset(email) {
    var trimmed = (email || '').trim().toLowerCase();
    var acct = getPortalAccount();
    var response = {
      submitted: true,
      message:
        'If an account exists for this email address, you will receive password reset instructions shortly.',
      resetLink: '',
      emailMatched: false,
    };
    if (!trimmed || trimmed !== acct.email.toLowerCase()) {
      return response;
    }
    var token = generateResetToken();
    try {
      localStorage.setItem(
        RESET_KEY,
        JSON.stringify({
          token: token,
          email: acct.email.toLowerCase(),
          expires: Date.now() + RESET_TTL_MS,
        }),
      );
    } catch (e) {
      return { submitted: false, message: 'Could not start reset. Try again.' };
    }
    response.emailMatched = true;
    var path = global.location.pathname.replace(/[^/]+$/, '');
    response.resetLink =
      global.location.origin +
      path +
      'reset-password.html?token=' +
      encodeURIComponent(token);
    return response;
  }

  function validatePasswordResetToken(token) {
    if (!token) return null;
    try {
      var raw = localStorage.getItem(RESET_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || data.token !== token || Date.now() > data.expires) {
        localStorage.removeItem(RESET_KEY);
        return null;
      }
      return { email: data.email };
    } catch (e) {
      return null;
    }
  }

  function completePasswordReset(token, newPassword) {
    var info = validatePasswordResetToken(token);
    if (!info) return false;
    var acct = getPortalAccount();
    if (info.email !== acct.email.toLowerCase()) return false;
    if (!savePortalAccount({ email: acct.email, password: newPassword })) {
      return false;
    }
    try {
      localStorage.removeItem(RESET_KEY);
    } catch (e) {
      /* ignore */
    }
    return true;
  }

  function landingHref() {
    var path = window.location.pathname.replace(/\\/g, '/');
    var idx = path.lastIndexOf('/');
    if (idx <= 0) return './index.html';
    var depth = path.slice(0, idx).split('/').filter(Boolean).length;
    if (depth === 0) return './index.html';
    var up = '';
    for (var i = 0; i < depth; i++) up += '../';
    return up + 'index.html';
  }

  function redirectToLogin() {
    if (global.self !== global.top) return;
    var landing = landingHref();
    var returnUrl = encodeURIComponent(global.location.href);
    var sep = landing.indexOf('?') >= 0 ? '&' : '?';
    global.location.replace(landing + sep + 'return=' + returnUrl);
  }

  function setBodyAuthenticated(on) {
    if (on) {
      document.body.classList.add('portal-authenticated');
    } else {
      document.body.classList.remove('portal-authenticated');
    }
  }

  function bindLoginForm(options) {
    options = options || {};
    var form = document.getElementById('portal-login-form');
    if (!form) return;
    var userInput = document.getElementById('portal-login-user');
    var passInput = document.getElementById('portal-login-password');
    var errEl = document.getElementById('portal-login-error');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (errEl) errEl.hidden = true;
      if (!login(userInput && userInput.value, passInput && passInput.value)) {
        if (errEl) errEl.hidden = false;
        return;
      }
      setBodyAuthenticated(true);
      if (typeof options.onSuccess === 'function') {
        options.onSuccess();
      }
      var params = new URLSearchParams(global.location.search);
      var ret = params.get('return');
      if (ret) {
        try {
          global.location.replace(decodeURIComponent(ret));
          return;
        } catch (e2) {
          /* stay */
        }
      }
    });
  }

  function bindLogout(buttonId) {
    var trigger = document.getElementById(buttonId || 'portal-logout');
    var popup = document.getElementById('portal-session-popup');
    var confirmBtn = document.getElementById('portal-session-logout');
    if (!trigger) return;

    if (!popup) {
      trigger.addEventListener('click', function (e) {
        e.preventDefault();
        performPortalLogout();
      });
      return;
    }

    trigger.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (popup.hidden) {
        openSessionMenu();
      } else {
        closeSessionMenu();
      }
    });

    if (confirmBtn) {
      confirmBtn.addEventListener('click', function (e) {
        e.preventDefault();
        performPortalLogout();
      });
    }

    document.addEventListener('click', function (e) {
      var menu = document.querySelector('.portal-session-menu');
      if (!menu || popup.hidden) return;
      if (!menu.contains(e.target)) {
        closeSessionMenu();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeSessionMenu();
      }
    });
  }

  function setDocumentTitle(title) {
    if (title) {
      document.title = title;
    }
  }

  function initLanding(options) {
    options = options || {};
    var titleLogin = options.titleLogin || 'Log in';
    var titleAuthed = options.titleAuthed || 'Applications';

    function syncTitle() {
      setDocumentTitle(isAuthenticated() ? titleAuthed : titleLogin);
    }

    if (isAuthenticated()) {
      setBodyAuthenticated(true);
      syncTitle();
      if (typeof options.onAuthenticated === 'function') {
        options.onAuthenticated();
      }
    } else {
      setBodyAuthenticated(false);
      syncTitle();
    }
    bindLoginForm({
      onSuccess: function () {
        syncTitle();
        if (typeof options.onAuthenticated === 'function') {
          options.onAuthenticated();
        }
      },
    });
    bindLogout('portal-logout');
  }

  global.UplusAppAuth = {
    isAuthenticated: isAuthenticated,
    login: login,
    logout: logout,
    getPortalAccount: getPortalAccount,
    savePortalAccount: savePortalAccount,
    requestPasswordReset: requestPasswordReset,
    validatePasswordResetToken: validatePasswordResetToken,
    completePasswordReset: completePasswordReset,
    clearOrganizationData: clearOrganizationData,
    landingHref: landingHref,
    redirectToLogin: redirectToLogin,
    setBodyAuthenticated: setBodyAuthenticated,
    bindLoginForm: bindLoginForm,
    bindLogout: bindLogout,
    setDocumentTitle: setDocumentTitle,
    initLanding: initLanding,
    requireAuth: function () {
      if (!isAuthenticated()) {
        redirectToLogin();
        return false;
      }
      setBodyAuthenticated(true);
      return true;
    },
  };
})(window);