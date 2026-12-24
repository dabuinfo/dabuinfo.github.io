/**
 * Dabu-Info — wspólny moduł logowania Google (VIP / Stali Klienci)
 * Współdzielony pomiędzy: index.html oraz /app/ (PWA)
 *
 * KONFIGURACJA:
 * 1. Utwórz darmowy identyfikator klienta OAuth 2.0 (Typ: Aplikacja internetowa)
 *    w Google Cloud Console -> APIs & Services -> Credentials.
 * 2. W "Autoryzowane źródła JavaScript" dodaj:
 *    - https://dabu-info.com
 *    - https://www.dabu-info.com
 * 3. Wklej swój Client ID poniżej (ten sam wpisz w obu skryptach Google Apps Script!).
 */
(function (global) {
  "use strict";

  var CONFIG = {
    GOOGLE_CLIENT_ID: "562287858328-m7cjokacj46748v061iq13eblhlbcejf.apps.googleusercontent.com",
    ORDERS_GAS_URL: "https://script.google.com/macros/s/AKfycbzPgIdADbokUR4ww2B6AytMt4B3JNQgmxamU5-VW5asuDk8TDMDWV5yzIT34XemPKf0HA/exec",
    PIN_GAS_URL: "https://script.google.com/macros/s/AKfycbxMppkJLz3yBZyquq-GDNjqBOz4JNw0g5VroIQEg61PdUqGpv8KjbqS31XljwNpx00S/exec",
    STORAGE_KEY: "dabu_vip_session_v1"
  };

  var listeners = [];
  var gsiLoading = null;
  var widgetHosts = [];
  var gsiInitialized = false;

  function isConfigured() {
    return Boolean(
      CONFIG.GOOGLE_CLIENT_ID &&
      CONFIG.GOOGLE_CLIENT_ID.indexOf("TU_WKLEJ") === -1 &&
      CONFIG.GOOGLE_CLIENT_ID.indexOf(".apps.googleusercontent.com") !== -1
    );
  }

  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function decodeJwtPayload(token) {
    try {
      var parts = String(token || "").split(".");
      if (parts.length !== 3) return null;
      var b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      while (b64.length % 4) b64 += "=";
      var bin = atob(b64);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return JSON.parse(new TextDecoder("utf-8").decode(bytes));
    } catch (e) {
      return null;
    }
  }

  function readSession() {
    try {
      var raw = localStorage.getItem(CONFIG.STORAGE_KEY);
      if (!raw) return null;
      var obj = JSON.parse(raw);
      if (!obj || !obj.idToken || !obj.email) return null;
      if (obj.exp && Date.now() >= obj.exp * 1000 - 30000) {
        localStorage.removeItem(CONFIG.STORAGE_KEY);
        return null;
      }
      return obj;
    } catch (e) {
      return null;
    }
  }

  function writeSession(obj) {
    try {
      if (obj) localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(obj));
      else localStorage.removeItem(CONFIG.STORAGE_KEY);
    } catch (e) {}
  }

  function getSession() {
    return readSession();
  }

  function getDiscount() {
    var s = readSession();
    if (!s || !s.vip || !s.vip.found) return null;
    var val = Number(s.vip.discountValue || 0);
    if (!val || val <= 0) return null;
    return {
      clientId: String(s.vip.clientId || ""),
      clientName: String(s.vip.clientName || s.name || ""),
      type: String(s.vip.discountType || "PROCENT").toUpperCase(),
      value: val
    };
  }

  function applyDiscount(baseAmount) {
    var amount = Number(baseAmount || 0);
    var d = getDiscount();
    if (!d || amount <= 0) return { amount: amount, deduction: 0, discount: null };
    var deduction = 0;
    if (d.type === "KWOTA") {
      deduction = Math.min(amount, d.value);
    } else {
      deduction = Math.round(amount * (d.value / 100) * 100) / 100;
    }
    var finalAmount = Math.max(0, Math.round((amount - deduction) * 100) / 100);
    return { amount: finalAmount, deduction: deduction, discount: d };
  }

  function formatDiscountLabel(d) {
    if (!d) return "";
    return d.type === "KWOTA" ? ("-" + d.value + " PLN/EUR") : ("-" + d.value + "%");
  }

  function notify() {
    var s = readSession();
    var d = getDiscount();
    renderAllWidgets();
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](s, d); } catch (e) {}
    }
  }

  function onChange(cb) {
    if (typeof cb === "function") listeners.push(cb);
  }

  function loadGsi() {
    if (global.google && global.google.accounts && global.google.accounts.id) {
      return Promise.resolve();
    }
    if (gsiLoading) return gsiLoading;
    gsiLoading = new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = function () { resolve(); };
      script.onerror = function () { gsiLoading = null; reject(new Error("Nie udało się wczytać logowania Google.")); };
      document.head.appendChild(script);
    });
    return gsiLoading;
  }

  function initGsiOnce() {
    if (gsiInitialized || !isConfigured()) return;
    if (!(global.google && global.google.accounts && global.google.accounts.id)) return;
    global.google.accounts.id.initialize({
      client_id: CONFIG.GOOGLE_CLIENT_ID,
      callback: handleCredentialResponse,
      auto_select: false,
      cancel_on_tap_outside: true
    });
    gsiInitialized = true;
  }

  function verifyVipWithServer(idToken, baseSession) {
    var url = CONFIG.ORDERS_GAS_URL + "?action=checkGoogleVip&idToken=" + encodeURIComponent(idToken);
    return fetch(url, { method: "GET" })
      .then(function (res) { return res.json(); })
      .then(function (data) {
        var cur = readSession() || baseSession;
        if (!cur || cur.idToken !== idToken) return cur;
        if (data && data.authenticated) {
          cur.email = data.email || cur.email;
          cur.name = data.name || cur.name;
          cur.picture = data.picture || cur.picture;
          cur.vip = {
            checked: true,
            found: Boolean(data.found),
            clientId: data.clientId || "",
            clientName: data.clientName || "",
            discountType: data.discountType || "PROCENT",
            discountValue: Number(data.discountValue || 0),
            ordersCount2027: Number(data.ordersCount2027 || 0)
          };
          cur.vipCheckedAt = Date.now();
          writeSession(cur);
          notify();
        } else if (data && data.status === "AUTH_ERROR") {
          writeSession(null);
          notify();
        }
        return cur;
      })
      .catch(function () {
        var cur = readSession() || baseSession;
        if (cur && !cur.vip) {
          cur.vip = { checked: false, offline: true, found: false };
          writeSession(cur);
          notify();
        }
        return cur;
      });
  }

  function handleCredentialResponse(response) {
    if (!response || !response.credential) return;
    var token = response.credential;
    var payload = decodeJwtPayload(token);
    if (!payload || !payload.email) return;
    var session = {
      idToken: token,
      email: String(payload.email).toLowerCase(),
      name: String(payload.name || payload.email),
      picture: String(payload.picture || ""),
      exp: Number(payload.exp || 0),
      vip: { checked: false, loading: true, found: false }
    };
    writeSession(session);
    notify();
    verifyVipWithServer(token, session);
  }

  function signOut() {
    var s = readSession();
    writeSession(null);
    if (global.google && global.google.accounts && global.google.accounts.id) {
      try {
        global.google.accounts.id.disableAutoSelect();
        if (s && s.email) global.google.accounts.id.revoke(s.email, function () {});
      } catch (e) {}
    }
    notify();
  }

  function fetchMyOrders() {
    var s = readSession();
    if (!s || !s.idToken) return Promise.resolve({ ok: false, orders: [], message: "Brak aktywnego logowania." });
    var url = CONFIG.PIN_GAS_URL + "?action=my_orders&idToken=" + encodeURIComponent(s.idToken);
    return fetch(url, { method: "GET" })
      .then(function (r) { return r.text(); })
      .then(function (txt) {
        var json = JSON.parse(txt.replace(/^\uFEFF/, "").trim());
        return json;
      })
      .catch(function (err) {
        return { ok: false, orders: [], message: err && err.message ? err.message : "Błąd połączenia." };
      });
  }

  function renderWidgetInto(host) {
    var el = host.el;
    var opts = host.opts || {};
    if (!el) return;

    var s = readSession();
    var d = getDiscount();
    var compact = Boolean(opts.compact);

    if (!s) {
      if (!isConfigured()) {
        el.innerHTML = "";
        el.style.display = "none";
        return;
      }
      el.style.display = "";
      el.innerHTML =
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;' +
          'background:rgba(15,23,42,0.72);border:1px solid rgba(56,189,248,0.38);border-radius:12px;padding:' + (compact ? '10px 12px' : '14px') + ';">' +
          '<div style="flex:1;min-width:190px;">' +
            '<div style="font-size:' + (compact ? '13.5px' : '15px') + ';font-weight:800;color:#F8FAFC;">' +
              esc(opts.title || "Stały klient VIP? Zaloguj się przez Google") +
            '</div>' +
            '<div style="font-size:' + (compact ? '12px' : '13px') + ';color:#94A3B8;margin-top:2px;line-height:1.35;">' +
              esc(opts.subtitle || "Zbieraj +1% rabatu za każde opłacone zamówienie w 2027 r. (max 25%) — rabat naliczy się automatycznie.") +
            '</div>' +
          '</div>' +
          '<div class="dabu-gsi-slot" style="min-height:40px;display:flex;align-items:center;"></div>' +
        '</div>';

      var slot = el.querySelector(".dabu-gsi-slot");
      loadGsi().then(function () {
        initGsiOnce();
        if (!slot || !global.google || !global.google.accounts) return;
        slot.innerHTML = "";
        global.google.accounts.id.renderButton(slot, {
          type: "standard",
          theme: "filled_black",
          size: compact ? "medium" : "large",
          text: "signin_with",
          shape: "pill",
          locale: "pl"
        });
      }).catch(function () {
        if (slot) slot.innerHTML = '<span style="font-size:12px;color:#94A3B8;">Offline — logowanie chwilowo niedostępne</span>';
      });
      return;
    }
    el.style.display = "";

    var orders2027 = (s.vip && typeof s.vip.ordersCount2027 === "number") ? s.vip.ordersCount2027 : 0;
    var badgeHtml = "";
    if (s.vip && s.vip.loading) {
      badgeHtml = '<span style="display:inline-block;margin-top:4px;font-size:12px;font-weight:700;color:#38BDF8;">Sprawdzam status VIP...</span>';
    } else if (d) {
      badgeHtml = '<span style="display:inline-block;margin-top:4px;padding:3px 9px;border-radius:999px;background:rgba(0,230,118,0.16);border:1px solid rgba(0,230,118,0.55);font-size:12px;font-weight:800;color:#00E676;">🎟️ Aktywny rabat VIP: ' + esc(formatDiscountLabel(d)) + '</span>';
      if (d.type === "PROCENT") {
        var progressTxt = (d.value >= 25 || orders2027 >= 25)
          ? "🏆 Osiągnięto maksymalny rabat VIP 25% na 2027 r.!"
          : ("📈 2027: " + orders2027 + "/25 zamówień • +1% za każde opłacone (max 25%)");
        badgeHtml += '<div style="margin-top:4px;font-size:11.5px;color:#cbd5e1;">' + esc(progressTxt) + '</div>';
      }
    } else if (s.vip && s.vip.offline) {
      badgeHtml = '<span style="display:inline-block;margin-top:4px;font-size:12px;font-weight:700;color:#F59E0B;">Tryb offline — rabat sprawdzimy po połączeniu</span>';
    } else {
      badgeHtml = '<span style="display:inline-block;margin-top:4px;font-size:12px;font-weight:600;color:#94A3B8;">Zalogowano • ' + orders2027 + '/25 zamówień w 2027 r. (+1% za każde opłacone, max 25%)</span>';
    }

    var avatarHtml = s.picture
      ? '<img src="' + esc(s.picture) + '" alt="" referrerpolicy="no-referrer" style="width:36px;height:36px;border-radius:50%;border:1px solid rgba(0,230,118,0.5);flex-shrink:0;">'
      : '<div style="width:36px;height:36px;border-radius:50%;background:rgba(0,230,118,0.2);color:#00E676;display:flex;align-items:center;justify-content:center;font-weight:900;flex-shrink:0;">' + esc((s.name || s.email || "?").charAt(0).toUpperCase()) + '</div>';

    el.innerHTML =
      '<div style="display:flex;align-items:center;gap:11px;flex-wrap:wrap;' +
        'background:rgba(15,23,42,0.82);border:1px solid ' + (d ? 'rgba(0,230,118,0.55)' : 'rgba(56,189,248,0.35)') + ';border-radius:12px;padding:' + (compact ? '10px 12px' : '12px 14px') + ';">' +
        avatarHtml +
        '<div style="flex:1;min-width:160px;">' +
          '<div style="font-size:' + (compact ? '13.5px' : '14.5px') + ';font-weight:800;color:#F8FAFC;word-break:break-word;">' + esc(s.name) + '</div>' +
          '<div style="font-size:12px;color:#94A3B8;word-break:break-all;">' + esc(s.email) + '</div>' +
          badgeHtml +
        '</div>' +
        '<button type="button" class="dabu-vip-logout" style="background:rgba(255,255,255,0.06);border:1px solid rgba(148,163,184,0.35);color:#E2E8F0;border-radius:8px;padding:7px 11px;font-size:12px;font-weight:700;cursor:pointer;">Wyloguj</button>' +
      '</div>';

    var btnOut = el.querySelector(".dabu-vip-logout");
    if (btnOut) btnOut.addEventListener("click", signOut);
  }

  function renderAllWidgets() {
    for (var i = 0; i < widgetHosts.length; i++) {
      renderWidgetInto(widgetHosts[i]);
    }
  }

  function mountWidget(target, opts) {
    var el = typeof target === "string" ? document.getElementById(target) : target;
    if (!el) return;
    var existing = null;
    for (var i = 0; i < widgetHosts.length; i++) {
      if (widgetHosts[i].el === el) { existing = widgetHosts[i]; break; }
    }
    if (!existing) {
      existing = { el: el, opts: opts || {} };
      widgetHosts.push(existing);
    } else {
      existing.opts = opts || existing.opts;
    }
    renderWidgetInto(existing);
  }

  // Synchronizacja sesji pomiędzy kartami tej samej domeny (np. / i /app/)
  global.addEventListener("storage", function (ev) {
    if (ev && ev.key === CONFIG.STORAGE_KEY) {
      notify();
    }
  });

  // Ciche odświeżenie statusu VIP po wejściu na stronę
  var bootSession = readSession();
  if (bootSession && isConfigured()) {
    if (!bootSession.vipCheckedAt || (Date.now() - bootSession.vipCheckedAt > 300000)) {
      verifyVipWithServer(bootSession.idToken, bootSession);
    }
  }

  global.DabuVipAuth = {
    config: CONFIG,
    isConfigured: isConfigured,
    getSession: getSession,
    getDiscount: getDiscount,
    applyDiscount: applyDiscount,
    formatDiscountLabel: formatDiscountLabel,
    mountWidget: mountWidget,
    onChange: onChange,
    signOut: signOut,
    fetchMyOrders: fetchMyOrders,
    refreshVip: function () {
      var s = readSession();
      if (!s) return Promise.resolve(null);
      return verifyVipWithServer(s.idToken, s);
    }
  };
})(window);
