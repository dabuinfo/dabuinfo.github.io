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
            inSheet: Boolean(data.inSheet),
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

  var VIP_I18N = {
    pl: {
      defaultTitle: "Stały klient VIP? Zaloguj się przez Google",
      defaultSub: "Zbieraj +1% rabatu za każde opłacone zamówienie w 2027 r. (max 25%) — nalicza się automatycznie.",
      checking: "Sprawdzam status VIP...",
      activeBadge: "🎟️ Aktywny rabat VIP: {pct}",
      maxReached: "🏆 Osiągnięto maksymalny rabat VIP 25% na 2027 r.!",
      progress: "📈 2027: {n}/25 zamówień • +1% za każde opłacone (max 25%)",
      offline: "Tryb offline — rabat sprawdzimy po połączeniu",
      loggedNoVip: "Zalogowano • {n}/25 zamówień w 2027 r. (+1% za każde opłacone, max 25%)",
      logout: "Wyloguj",
      offlineLogin: "Offline — logowanie chwilowo niedostępne"
    },
    de: {
      defaultTitle: "VIP-Stammkunde? Mit Google anmelden",
      defaultSub: "Sammeln Sie +1% Rabatt für jede bezahlte Bestellung 2027 (max. 25%) — automatisch berechnet.",
      checking: "VIP-Status wird geprüft...",
      activeBadge: "🎟️ Aktiver VIP-Rabatt: {pct}",
      maxReached: "🏆 Maximaler VIP-Rabatt von 25% für 2027 erreicht!",
      progress: "📈 2027: {n}/25 Bestellungen • +1% pro bezahlter (max. 25%)",
      offline: "Offline-Modus — Rabatt wird nach Verbindung geprüft",
      loggedNoVip: "Angemeldet • {n}/25 Bestellungen 2027 (+1% pro bezahlter, max. 25%)",
      logout: "Abmelden",
      offlineLogin: "Offline — Anmeldung derzeit nicht verfügbar"
    },
    en: {
      defaultTitle: "VIP returning customer? Sign in with Google",
      defaultSub: "Earn +1% discount for each paid order in 2027 (max 25%) — applied automatically.",
      checking: "Checking VIP status...",
      activeBadge: "🎟️ Active VIP discount: {pct}",
      maxReached: "🏆 Maximum 25% VIP discount reached for 2027!",
      progress: "📈 2027: {n}/25 orders • +1% per paid order (max 25%)",
      offline: "Offline mode — discount will be checked when online",
      loggedNoVip: "Signed in • {n}/25 orders in 2027 (+1% per paid order, max 25%)",
      logout: "Sign out",
      offlineLogin: "Offline — sign-in temporarily unavailable"
    },
    cs: {
      defaultTitle: "Stálý zákazník VIP? Přihlaste se přes Google",
      defaultSub: "Sbírejte +1% slevu za každou zaplacenou objednávku v roce 2027 (max. 25%) — automaticky.",
      checking: "Kontroluji status VIP...",
      activeBadge: "🎟️ Aktivní VIP sleva: {pct}",
      maxReached: "🏆 Dosažena maximální VIP sleva 25% pro rok 2027!",
      progress: "📈 2027: {n}/25 objednávek • +1% za každou zaplacenou (max. 25%)",
      offline: "Offline režim — slevu ověříme po připojení",
      loggedNoVip: "Přihlášeno • {n}/25 objednávek v 2027 (+1% za zaplacenou, max. 25%)",
      logout: "Odhlásit",
      offlineLogin: "Offline — přihlášení dočasně nedostupné"
    },
    sk: {
      defaultTitle: "Stály zákazník VIP? Prihláste sa cez Google",
      defaultSub: "Zbierajte +1% zľavu za každú zaplatenú objednávku v roku 2027 (max. 25%) — automaticky.",
      checking: "Kontrolujem status VIP...",
      activeBadge: "🎟️ Aktívna VIP zľava: {pct}",
      maxReached: "🏆 Dosiahnutá maximálna VIP zľava 25% na rok 2027!",
      progress: "📈 2027: {n}/25 objednávok • +1% za každú zaplatenú (max. 25%)",
      offline: "Offline režim — zľavu overíme po pripojení",
      loggedNoVip: "Prihlásené • {n}/25 objednávok v 2027 (+1% za zaplatenú, max. 25%)",
      logout: "Odhlásiť",
      offlineLogin: "Offline — prihlásenie dočasne nedostupné"
    },
    hu: {
      defaultTitle: "Törzsvásárló (VIP)? Lépjen be Google-fiókkal",
      defaultSub: "Gyűjtsön +1% kedvezményt minden 2027-ben kifizetett rendelés után (max. 25%) — automatikusan.",
      checking: "VIP státusz ellenőrzése...",
      activeBadge: "🎟️ Aktív VIP kedvezmény: {pct}",
      maxReached: "🏆 Elérte a maximális 25%-os VIP kedvezményt 2027-re!",
      progress: "📈 2027: {n}/25 rendelés • +1% fizetett rendelésenként (max. 25%)",
      offline: "Offline mód — a kedvezményt kapcsolódás után ellenőrizzük",
      loggedNoVip: "Bejelentkezve • {n}/25 rendelés 2027-ben (+1% fizetett után, max. 25%)",
      logout: "Kijelentkezés",
      offlineLogin: "Offline — a bejelentkezés jelenleg nem elérhető"
    },
    ro: {
      defaultTitle: "Client fidel VIP? Conectează-te cu Google",
      defaultSub: "Acumulezi +1% reducere la fiecare comandă plătită în 2027 (max. 25%) — automat.",
      checking: "Verific statusul VIP...",
      activeBadge: "🎟️ Reducere VIP activă: {pct}",
      maxReached: "🏆 Ai atins reducerea VIP maximă de 25% pentru 2027!",
      progress: "📈 2027: {n}/25 comenzi • +1% per comandă plătită (max. 25%)",
      offline: "Mod offline — verificăm reducerea după conectare",
      loggedNoVip: "Conectat • {n}/25 comenzi în 2027 (+1% per plătită, max. 25%)",
      logout: "Deconectare",
      offlineLogin: "Offline — conectarea este momentan indisponibilă"
    },
    bs: {
      defaultTitle: "Stalni VIP klijent? Prijavite se putem Google-a",
      defaultSub: "Skupljajte +1% popusta za svaku plaćenu narudžbu u 2027. (max. 25%) — automatski.",
      checking: "Provjeravam VIP status...",
      activeBadge: "🎟️ Aktivni VIP popust: {pct}",
      maxReached: "🏆 Dostignut maksimalni VIP popust od 25% za 2027.!",
      progress: "📈 2027: {n}/25 narudžbi • +1% po plaćenoj (max. 25%)",
      offline: "Offline način — popust provjeravamo nakon povezivanja",
      loggedNoVip: "Prijavljeni • {n}/25 narudžbi u 2027. (+1% po plaćenoj, max. 25%)",
      logout: "Odjava",
      offlineLogin: "Offline — prijava trenutno nije dostupna"
    },
    uk: {
      defaultTitle: "Постійний клієнт VIP? Увійдіть через Google",
      defaultSub: "Отримуйте +1% знижки за кожне оплачене замовлення у 2027 р. (макс. 25%) — автоматично.",
      checking: "Перевіряю статус VIP...",
      activeBadge: "🎟️ Активна VIP знижка: {pct}",
      maxReached: "🏆 Досягнуто максимальної знижки VIP 25% на 2027 р.!",
      progress: "📈 2027: {n}/25 замовлень • +1% за кожне оплачене (макс. 25%)",
      offline: "Офлайн-режим — знижку перевіримо після підключення",
      loggedNoVip: "Увійшли • {n}/25 замовлень у 2027 (+1% за оплачене, макс. 25%)",
      logout: "Вийти",
      offlineLogin: "Офлайн — вхід тимчасово недоступний"
    },
    bg: {
      defaultTitle: "Редовен VIP клиент? Влезте с Google",
      defaultSub: "Събирайте +1% отстъпка за всяка платена поръчка през 2027 г. (макс. 25%) — автоматично.",
      checking: "Проверявам VIP статуса...",
      activeBadge: "🎟️ Активна VIP отстъпка: {pct}",
      maxReached: "🏆 Достигната максимална VIP отстъпка от 25% за 2027 г.!",
      progress: "📈 2027: {n}/25 поръчки • +1% за всяка платена (макс. 25%)",
      offline: "Офлайн режим — ще проверим отстъпката при връзка",
      loggedNoVip: "Влезли • {n}/25 поръчки през 2027 (+1% за платена, макс. 25%)",
      logout: "Изход",
      offlineLogin: "Офлайн — входът е временно недостъпен"
    },
    tr: {
      defaultTitle: "Daimi VIP müşteri misiniz? Google ile giriş yapın",
      defaultSub: "2027'de ödenen her sipariş için +%1 indirim kazanın (maks. %25) — otomatik uygulanır.",
      checking: "VIP durumu kontrol ediliyor...",
      activeBadge: "🎟️ Aktif VIP indirimi: {pct}",
      maxReached: "🏆 2027 için maksimum %25 VIP indirimine ulaşıldı!",
      progress: "📈 2027: {n}/25 sipariş • ödenen her sipariş +%1 (maks. %25)",
      offline: "Çevrimdışı mod — bağlantı sonrası kontrol edilecek",
      loggedNoVip: "Giriş yapıldı • 2027'de {n}/25 sipariş (+%1 / sipariş, maks. %25)",
      logout: "Çıkış",
      offlineLogin: "Çevrimdışı — giriş geçici olarak kullanılamıyor"
    }
  };

  function resolveVipLang(opts) {
    if (opts && opts.lang && VIP_I18N[opts.lang]) return opts.lang;
    try {
      var saved = localStorage.getItem("dabu_app_lang");
      if (saved && VIP_I18N[saved]) return saved;
    } catch (e) {}
    var langs = (Array.isArray(navigator.languages) && navigator.languages.length)
      ? navigator.languages
      : [navigator.language || navigator.userLanguage || "en"];
    for (var i = 0; i < langs.length; i++) {
      var c = String(langs[i] || "").toLowerCase().slice(0, 2);
      if (VIP_I18N[c]) return c;
      if (c === "hr" || c === "sr") return "bs";
      if (c === "ru" || c === "be") return "uk";
    }
    return "en";
  }

  function renderWidgetInto(host) {
    var el = host.el;
    var opts = host.opts || {};
    if (!el) return;

    var lang = resolveVipLang(opts);
    var T = VIP_I18N[lang] || VIP_I18N.en;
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
              esc(opts.title || T.defaultTitle) +
            '</div>' +
            '<div style="font-size:' + (compact ? '12px' : '13px') + ';color:#94A3B8;margin-top:2px;line-height:1.35;">' +
              esc(opts.subtitle || T.defaultSub) +
            '</div>' +
          '</div>' +
          '<div class="dabu-gsi-slot" style="min-height:40px;display:flex;align-items:center;color-scheme:light;background:transparent;"></div>' +
        '</div>';

      var slot = el.querySelector(".dabu-gsi-slot");
      if (!document.getElementById("dabu-gsi-fix-style")) {
        var st = document.createElement("style");
        st.id = "dabu-gsi-fix-style";
        st.textContent = ".dabu-gsi-slot, .dabu-gsi-slot iframe { color-scheme: light !important; background: transparent !important; }";
        document.head.appendChild(st);
      }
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
          locale: lang
        });
      }).catch(function () {
        if (slot) slot.innerHTML = '<span style="font-size:12px;color:#94A3B8;">' + esc(T.offlineLogin) + '</span>';
      });
      return;
    }
    el.style.display = "";

    var orders2027 = (s.vip && typeof s.vip.ordersCount2027 === "number") ? s.vip.ordersCount2027 : 0;
    var badgeHtml = "";
    if (s.vip && s.vip.loading) {
      badgeHtml = '<span style="display:inline-block;margin-top:4px;font-size:12px;font-weight:700;color:#38BDF8;">' + esc(T.checking) + '</span>';
    } else if (d) {
      badgeHtml = '<span style="display:inline-block;margin-top:4px;padding:3px 9px;border-radius:999px;background:rgba(0,230,118,0.16);border:1px solid rgba(0,230,118,0.55);font-size:12px;font-weight:800;color:#00E676;">' + esc(T.activeBadge.replace("{pct}", formatDiscountLabel(d))) + '</span>';
      if (d.type === "PROCENT") {
        var progressTxt = (d.value >= 25 || orders2027 >= 25)
          ? T.maxReached
          : T.progress.replace("{n}", String(orders2027));
        badgeHtml += '<div style="margin-top:4px;font-size:11.5px;color:#cbd5e1;">' + esc(progressTxt) + '</div>';
      }
    } else if (s.vip && s.vip.offline) {
      badgeHtml = '<span style="display:inline-block;margin-top:4px;font-size:12px;font-weight:700;color:#F59E0B;">' + esc(T.offline) + '</span>';
    } else if (s.vip && (s.vip.found || s.vip.inSheet)) {
      badgeHtml = '<span style="display:inline-block;margin-top:4px;font-size:12px;font-weight:600;color:#94A3B8;">' + esc(T.loggedNoVip.replace("{n}", String(orders2027))) + '</span>';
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
        '<button type="button" class="dabu-vip-logout" style="background:rgba(255,255,255,0.06);border:1px solid rgba(148,163,184,0.35);color:#E2E8F0;border-radius:8px;padding:7px 11px;font-size:12px;font-weight:700;cursor:pointer;">' + esc(T.logout) + '</button>' +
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
