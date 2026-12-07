/* Omikron Elektronik — tarayıcı betiği. Bağımlılık yok, her parça yalnız sayfada ilgili öğe varsa çalışır. */
(function () {
  "use strict";
  var $ = function (s, k) { return (k || document).querySelector(s); };
  var $$ = function (s, k) { return Array.prototype.slice.call((k || document).querySelectorAll(s)); };
  var azHareket = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------ üst şerit çizgisi */
  var ust = $("#ust");
  if (ust) {
    var son = false;
    var kontrol = function () { var k = window.scrollY > 8; if (k !== son) { ust.classList.toggle("kaydi", k); son = k; } };
    window.addEventListener("scroll", kontrol, { passive: true }); kontrol();
  }

  /* ------------------------------------------------ masaüstü açılır menü */
  var acikMenu = null, kapatZaman = null;
  function menuKapat() { if (!acikMenu) return; acikMenu.setAttribute("aria-expanded", "false"); $("#" + acikMenu.getAttribute("aria-controls")).classList.remove("acik"); acikMenu = null; }
  function menuAc(b) { if (acikMenu === b) return; menuKapat(); b.setAttribute("aria-expanded", "true"); $("#" + b.getAttribute("aria-controls")).classList.add("acik"); acikMenu = b; }
  $$(".menu > li > button").forEach(function (b) {
    var li = b.parentNode;
    b.addEventListener("click", function () { acikMenu === b ? menuKapat() : menuAc(b); });
    if (window.matchMedia("(hover: hover)").matches) {
      li.addEventListener("mouseenter", function () { clearTimeout(kapatZaman); menuAc(b); });
      li.addEventListener("mouseleave", function () { kapatZaman = setTimeout(menuKapat, 160); });
    }
  });
  document.addEventListener("click", function (e) { if (acikMenu && !acikMenu.parentNode.contains(e.target)) menuKapat(); });

  /* ------------------------------------------------ mobil menü */
  var mmDugme = $(".menu-ac"), mm = $("#mobil-menu");
  function mmKapat() { if (!mm.classList.contains("acik")) return; mm.classList.remove("acik"); mmDugme.setAttribute("aria-expanded", "false"); mmDugme.setAttribute("aria-label", "Menüyü aç"); document.body.classList.remove("menu-acik"); mm.inert = true; }
  if (mmDugme && mm) {
    mm.inert = true;
    mmDugme.addEventListener("click", function () {
      var ac = !mm.classList.contains("acik");
      if (!ac) return mmKapat();
      mm.inert = false; mm.classList.add("acik"); mmDugme.setAttribute("aria-expanded", "true"); mmDugme.setAttribute("aria-label", "Menüyü kapat"); document.body.classList.add("menu-acik");
    });
    $$("a", mm).forEach(function (a) { a.addEventListener("click", mmKapat); });
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { menuKapat(); if (mm) mmKapat(); } });

  /* ------------------------------------------------ hareketli logo
     Açılış: yörünge çizilir, üç top (R, G, B) çizimin ucunda ilerleyip sırayla yerlerine bırakılır,
     yaylanarak oturur, yazı soldan açılır, en sonda toplar LED gibi sırayla yanar.
     Üzerine gelince: toplar yörüngede geri salınıp döner ve yeniden yanar. */
  function logo(a) {
    var svg = $("svg", a), iz = $(".logo-iz", svg), yazi = $(".logo-yazi", svg);
    if (!svg || !iz || !iz.getTotalLength) return null;
    var L = iz.getTotalLength();
    var toplar = $$(".logo-top", svg).map(function (g, i) {
      return { g: g, k: +g.dataset.kesir, isik: $(".logo-isik", g), i: i, son: g.getAttribute("transform") };
    });
    var calisiyor = false;
    var yumusak = function (x) { x = Math.min(1, Math.max(0, x)); return 1 - Math.pow(1 - x, 3); };
    var gidis = function (x) { x = Math.min(1, Math.max(0, x)); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
    function koy(t, kesir, olcek) {
      var p = iz.getPointAtLength(Math.max(0, Math.min(1, kesir)) * L);
      t.g.setAttribute("transform", "translate(" + p.x.toFixed(1) + " " + p.y.toFixed(1) + ")" + (olcek < 1 ? " scale(" + olcek.toFixed(3) + ")" : ""));
    }
    function parla(t, an) { // 0..1 aralığında tek nabız
      t.isik.setAttribute("opacity", an <= 0 || an >= 1 ? 0 : (Math.sin(an * Math.PI) * .95).toFixed(3));
    }
    function bitir() {
      calisiyor = false;
      iz.style.strokeDashoffset = ""; yazi.style.clipPath = "";
      toplar.forEach(function (t) { t.g.setAttribute("transform", t.son); t.g.style.opacity = ""; t.isik.setAttribute("opacity", 0); });
      document.documentElement.classList.remove("logo-ilk");
    }
    function acilis() {
      if (calisiyor) return; calisiyor = true;
      var bas = performance.now(), CIZ = 1050, TREN = [.075, .04, 0];
      toplar.forEach(function (t) { t.g.style.opacity = 1; });
      document.documentElement.classList.remove("logo-ilk");
      (function kare(simdi) {
        var t = simdi - bas, bas2 = yumusak(t / CIZ);
        iz.style.strokeDashoffset = (1000 * (1 - bas2)).toFixed(1);
        yazi.style.clipPath = "inset(0 " + (100 - 100 * gidis((t - 250) / 800)).toFixed(2) + "% 0 0)";
        var hepsi = true;
        toplar.forEach(function (top) {
          var ilerle = bas2 - TREN[top.i], durma = top.durma;
          if (ilerle < top.k && durma === undefined) { hepsi = false; koy(top, ilerle, Math.min(1, Math.max(0, ilerle / .45))); }
          else {
            if (durma === undefined) durma = top.durma = t;
            var s = t - durma, yay = .018 * Math.exp(-s / 110) * Math.cos(s / 38);
            koy(top, top.k + yay, 1);
            var an = (t - (CIZ + 120 + top.i * 120)) / 420;
            parla(top, an);
            if (an < 1) hepsi = false;
          }
        });
        if (!hepsi && t < 3200) requestAnimationFrame(kare);
        else { toplar.forEach(function (x) { delete x.durma; }); bitir(); }
      })(bas);
    }
    function salin() {
      if (calisiyor) return; calisiyor = true;
      var bas = performance.now(), SURE = 900;
      (function kare(simdi) {
        var t = simdi - bas, bitti = true;
        toplar.forEach(function (top) {
          var yt = (t - top.i * 70) / SURE;
          if (yt < 1) bitti = false;
          var x = Math.min(1, Math.max(0, yt));
          koy(top, top.k - .16 * Math.sin(Math.PI * gidis(x)) * (1 - .25 * top.i), 1);
          parla(top, (t - SURE * .55 - top.i * 110) / 380);
          if ((t - SURE * .55 - top.i * 110) / 380 < 1) bitti = false;
        });
        if (!bitti) requestAnimationFrame(kare); else bitir();
      })(bas);
    }
    return { acilis: acilis, salin: salin };
  }
  $$("[data-logo]").forEach(function (a) {
    var l = logo(a);
    if (!l) { document.documentElement.classList.remove("logo-ilk"); return; }
    if (azHareket) return;
    if (a.dataset.logo === "ust") {
      if (document.documentElement.classList.contains("logo-ilk")) {
        var basla = function () { try { sessionStorage.setItem("omk-logo", "1"); } catch (e) {} setTimeout(l.acilis, 150); };
        var gorseller = $$("image", a).map(function (im) { return new Promise(function (ok) { var i = new Image(); i.onload = i.onerror = ok; i.src = im.getAttribute("href"); }); });
        Promise.all(gorseller).then(basla);
      }
    } else if ("IntersectionObserver" in window) {
      var gozcu = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { l.salin(); gozcu.disconnect(); } }, { threshold: .8 });
      gozcu.observe(a);
    }
    if (window.matchMedia("(hover: hover)").matches) a.addEventListener("mouseenter", l.salin);
  });

  /* ------------------------------------------------ LED yüzey motoru
     Görüntü önce her LED'e bir piksel düşecek küçük bir tuvale çizilir, büyütülür (yumuşatmasız),
     üstüne yuvarlak delikli siyah maske basılır. Kare başına iki çizim; telefonda da hafif.
     Modül sınırları katalogdaki 32 × 16 modül ölçüsüyle çizilir. */
  function ledYuzey(cv, hucreCss) {
    var ctx = cv.getContext("2d"), kucuk = document.createElement("canvas"), kx = kucuk.getContext("2d", { willReadFrequently: true });
    var y = { cols: 0, rows: 0, hucre: 0, desen: null, kucuk: kucuk, kx: kx };
    y.boyut = function (hc) {
      if (hc) hucreCss = hc;
      var dpr = Math.min(window.devicePixelRatio || 1, 2), w = cv.clientWidth * dpr, h = cv.clientHeight * dpr;
      var c = Math.max(2, Math.round(hucreCss * dpr));
      y.hucre = c; y.cols = Math.max(4, Math.ceil(w / c)); y.rows = Math.max(4, Math.ceil(h / c));
      cv.width = y.cols * c; cv.height = y.rows * c; kucuk.width = y.cols; kucuk.height = y.rows;
      var m = document.createElement("canvas"); m.width = m.height = c;
      var mx = m.getContext("2d"); mx.fillStyle = "#060505"; mx.fillRect(0, 0, c, c);
      if (c >= 3) { mx.globalCompositeOperation = "destination-out"; mx.beginPath(); mx.arc(c / 2, c / 2, c * .4, 0, 7); mx.fill(); }
      else { mx.clearRect(0, 0, c, c); }
      y.desen = ctx.createPattern(m, "repeat");
    };
    y.kapla = function (img, hedef, w, h) { // object-fit: cover
      var oran = Math.max(w / img.naturalWidth, h / img.naturalHeight) * 1.05, iw = img.naturalWidth * oran, ih = img.naturalHeight * oran;
      hedef.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
    };
    y.bas = function () {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(kucuk, 0, 0, cv.width, cv.height);
      ctx.fillStyle = y.desen; ctx.fillRect(0, 0, cv.width, cv.height);
      if (y.hucre >= 4) {
        ctx.fillStyle = "rgba(0,0,0,.7)";
        for (var x = 32; x < y.cols; x += 32) ctx.fillRect(x * y.hucre - 1, 0, 2, cv.height);
        for (var r = 16; r < y.rows; r += 16) ctx.fillRect(0, r * y.hucre - 1, cv.width, 2);
      }
    };
    y.kare = function (img) { // görüntüyü küçük tuvale LED renkleriyle hazırla
      var k = document.createElement("canvas"); k.width = y.cols; k.height = y.rows;
      var x = k.getContext("2d"); if ("filter" in x) x.filter = "saturate(1.35) contrast(1.12) brightness(1.08)";
      y.kapla(img, x, y.cols, y.rows); return k;
    };
    return y;
  }
  function gorselYukle(src) { return new Promise(function (ok) { var i = new Image(); i.decoding = "async"; i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; }); }
  function gozle(el, fn) {
    if (!("IntersectionObserver" in window)) return fn(true);
    new IntersectionObserver(function (e) { fn(e[0].isIntersecting); }, { rootMargin: "100px" }).observe(el);
  }

  /* ------------------------------------------------ LED video duvarı (giriş)
     Görüntü LED çözünürlüğünde (≈320 sütun) gerçek zamanlı üretilir, ekrana LED nokta maskesi ve
     ışıma ile basılır. Sahneler: marka, Matlı cephesi, üretim paneli, renk akışı. İmleç/parmak
     ekranda gezdikçe büyüteç LED'leri tek tek gösterir. Yalnız görünürken oynar. */
  $$("[data-led-video]").forEach(function (kap) {
    var cv = $("canvas.lv-ekran", kap), ctx = cv.getContext("2d"), buyutec = $("canvas.lv-buyutec", kap), bx = buyutec.getContext("2d");
    var yazi = $("[data-lv-yazi]", kap), cipler = $$("[data-lv-sahne]", kap), veri = JSON.parse(kap.dataset.ledVideo);
    var K = document.createElement("canvas"), kx = K.getContext("2d", { willReadFrequently: true });
    var O = document.createElement("canvas"), ox = O.getContext("2d"); // önceki sahne (geçiş için)
    var cols = 320, rows = 140, hucre = 4, desen = null, gorunur = false, calisiyor = false, bas = performance.now(), sira = 0, gecisBas = -1, elle = 0;
    var SURE = 7000, GECIS = 700, plazma = null;
    var logoYazi = new Image(), matli = new Image(), yorunge = new Image(); logoYazi.src = veri.yazi; matli.src = veri.matli; yorunge.src = veri.yorunge;
    // yörünge yolu (getPointAtLength için gizli SVG yolu)
    var svgYol = document.createElementNS("http://www.w3.org/2000/svg", "path"); svgYol.setAttribute("d", veri.yol);
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.setAttribute("width", "0"); svg.setAttribute("height", "0"); svg.style.position = "absolute"; svg.appendChild(svgYol); document.body.appendChild(svg);
    var yolUz = svgYol.getTotalLength(), yol2d = new Path2D(veri.yol);

    function boyut() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight;
      var hedefHucre = w < 640 ? 3.2 : 4; // css px — ince piksel aralığı
      cols = Math.round(w / hedefHucre); rows = Math.round(h / hedefHucre);
      hucre = Math.max(2, Math.round(hedefHucre * dpr));
      cv.width = cols * hucre; cv.height = rows * hucre;
      K.width = O.width = cols; K.height = O.height = rows;
      var m = document.createElement("canvas"); m.width = m.height = hucre; var mx = m.getContext("2d");
      mx.fillStyle = "#050404"; mx.fillRect(0, 0, hucre, hucre);
      mx.globalCompositeOperation = "destination-out"; mx.beginPath(); mx.arc(hucre / 2, hucre / 2, hucre * .43, 0, 7); mx.fill();
      desen = ctx.createPattern(m, "repeat"); plazma = kx.createImageData(cols, rows);
    }
    // ---------------------------------------------------------- sahneler (LED çözünürlüğünde çizer)
    function marka(x, t) {
      var g = x.createRadialGradient(cols * .5, rows * .55, 0, cols * .5, rows * .55, cols * .7);
      g.addColorStop(0, "#14100e"); g.addColorStop(1, "#000"); x.fillStyle = g; x.fillRect(0, 0, cols, rows);
      var olc = Math.min(cols * .86 / veri.W, rows * .74 / veri.H), dx = (cols - veri.W * olc) / 2, dy = (rows - veri.H * olc) / 2;
      var giris = Math.min(1, t / 1400);
      x.save(); x.translate(dx, dy); x.scale(olc, olc);
      var dolu = Math.min(1, Math.max(0, (t - 1100) / 500));
      if (dolu < 1) { x.globalAlpha = .9 * (1 - dolu); x.strokeStyle = "#a19d98"; x.lineWidth = 44; x.lineCap = "round"; x.setLineDash([yolUz * giris, yolUz]); x.stroke(yol2d); x.setLineDash([]); }
      if (dolu > 0 && yorunge.complete && yorunge.naturalWidth) { x.globalAlpha = dolu; x.drawImage(yorunge, 0, 0, veri.W, veri.H); }
      x.globalAlpha = 1;
      if (logoYazi.complete && logoYazi.naturalWidth) { x.globalAlpha = Math.min(1, Math.max(0, (t - 500) / 700)); x.drawImage(logoYazi, 0, 0, veri.W, veri.H); x.globalAlpha = 1; }
      x.restore();
      // toplar yörüngede döner, arkalarında ışık izi
      var renk = ["255,60,40", "60,230,90", "70,120,255"], r0 = [101, 90, 130];
      for (var i = 0; i < 3; i++) {
        var hiz = .00011 * (1 + i * .18), f0 = veri.kesir[i];
        for (var iz = 9; iz >= 0; iz--) {
          var f = ((f0 + (t - iz * 28) * hiz * Math.min(1, t / 2500)) % 1 + 1) % 1, p = svgYol.getPointAtLength(f * yolUz);
          var px = dx + p.x * olc, py = dy + p.y * olc, rr = r0[i] * olc * (iz ? .55 - iz * .04 : 1);
          if (rr <= .3) continue;
          var gg = x.createRadialGradient(px - rr * .3, py - rr * .3, 0, px, py, rr);
          gg.addColorStop(0, iz ? "rgba(" + renk[i] + ",.5)" : "#fff"); gg.addColorStop(iz ? 1 : .35, "rgba(" + renk[i] + "," + (iz ? 0 : 1) + ")"); if (!iz) gg.addColorStop(1, "rgba(" + renk[i] + ",.6)");
          x.fillStyle = gg; x.beginPath(); x.arc(px, py, rr, 0, 7); x.fill();
        }
      }
    }
    var sehir = null;
    function cephe(x, t) { // Matlı binası: silindir kafes cephe, renk bütün olarak ve dalga hâlinde değişir
      var d = plazma.data, s = t / 1000, cx = cols / 2, R = Math.min(cols * .3, rows * .62), ust = rows * .3, i = 0;
      if (!sehir || sehir.length !== cols) { sehir = new Float32Array(cols); for (var q = 0; q < cols; q++) sehir[q] = (Math.sin(q * 91.7) * 43758.5) % 1; }
      // renk döngüsü: mor → kırmızı → yeşil → mavi (videodaki sıra)
      var dongu = [[150, 70, 255], [255, 40, 40], [40, 255, 110], [60, 120, 255]], fz = Math.max(0, s / 3.2) % dongu.length, k0 = Math.floor(fz), k1 = (k0 + 1) % dongu.length, ff = fz - k0;
      ff = ff < .7 ? 0 : (ff - .7) / .3;
      var A = dongu[k0], B = dongu[k1];
      for (var y = 0; y < rows; y++) {
        var gok = y / rows;
        for (var xx = 0; xx < cols; xx++, i += 4) {
          var r = 4 + gok * 6, g = 5 + gok * 6, b = 14 + gok * 10;
          // şehir ışıkları (ufkun altında)
          var h = sehir[xx]; if (y > ust + 6 && h > .5 && ((y * 7 + xx * 3) % 11) === 0) { var gl = (h - .5) * 380; r += gl; g += gl * .7; b += gl * .3; }
          var u = (xx - cx) / R;
          if (Math.abs(u) < 1 && y > ust) {
            var th = Math.asin(u), golge = Math.pow(Math.cos(th), .6), vy = (y - ust) / (rows - ust);
            var p1 = (th * 5.2 + vy * 9) % 1, p2 = (th * 5.2 - vy * 9) % 1; p1 = p1 < 0 ? p1 + 1 : p1; p2 = p2 < 0 ? p2 + 1 : p2;
            var cizgi = Math.max(1 - Math.min(p1, 1 - p1) * 14, 1 - Math.min(p2, 1 - p2) * 14, 0);
            var kat = ((vy * 8) % 1) < .07 ? .42 : 0;
            var dal = .55 + .45 * Math.sin(vy * 6 - s * 2.4 + th); // yukarı akan dalga
            var cr = A[0] + (B[0] - A[0]) * ((ff + (1 - vy) * .25 > 1 ? 1 : ff)), cg = A[1] + (B[1] - A[1]) * ff, cb = A[2] + (B[2] - A[2]) * ff;
            var parlak = Math.min(1.25, Math.max(cizgi * dal * 1.35, kat * .8)) * golge;
            r = r * .3 + 18 * golge + cr * parlak + (kat ? 200 * kat * golge : 0); g = g * .3 + 14 * golge + cg * parlak + (kat ? 190 * kat * golge : 0); b = b * .3 + 30 * golge + cb * parlak + (kat ? 230 * kat * golge : 0);
          }
          d[i] = r > 255 ? 255 : r; d[i + 1] = g > 255 ? 255 : g; d[i + 2] = b > 255 ? 255 : b; d[i + 3] = 255;
        }
      }
      x.putImageData(plazma, 0, 0);
      // çatı halkası ve tabela
      x.strokeStyle = "rgba(235,230,255,.9)"; x.lineWidth = 1.2; x.beginPath(); x.ellipse(cx, ust, R, R * .09, 0, 0, Math.PI * 2); x.stroke();
      if (matli.complete && matli.naturalWidth) {
        var w = R * 1.1, h2 = w * matli.naturalHeight / matli.naturalWidth;
        x.save(); x.globalCompositeOperation = "lighter"; x.filter = "brightness(1.8) saturate(1.4)";
        x.drawImage(matli, cx - w / 2, ust - h2 - R * .06, w, h2); x.restore();
      }
    }
    function andon(x, t) { // fabrika üretim paneli
      x.fillStyle = "#000"; x.fillRect(0, 0, cols, rows);
      var sat = rows / 5.2, sol = cols * .05, sag = cols * .95, hedef = 1450, uretilen = Math.min(hedef, 1093 + Math.floor(t / 85)), verim = Math.round(uretilen / hedef * 100);
      x.textBaseline = "middle"; x.font = "700 " + Math.round(sat * .62) + "px Archivo, sans-serif";
      x.fillStyle = "#ffb21e"; x.fillText("HAT-3  MONTAJ", sol, sat * .7);
      x.textAlign = "right"; var d = new Date(); x.fillText(("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2) + ":" + ("0" + d.getSeconds()).slice(-2), sag, sat * .7); x.textAlign = "left";
      x.fillStyle = "#2a1408"; x.fillRect(sol, sat * 1.2, sag - sol, 1);
      var satir = [["HEDEF", hedef, "#ff3d22"], ["ÜRETİLEN", uretilen, "#ff3d22"], ["VERİM %", verim, verim >= 80 ? "#3dff5a" : "#ffb21e"]];
      for (var i = 0; i < 3; i++) {
        var y = sat * (1.95 + i * 1.05);
        x.font = "600 " + Math.round(sat * .5) + "px Archivo, sans-serif"; x.fillStyle = "#d9d3c8"; x.fillText(satir[i][0], sol, y);
        x.font = "700 " + Math.round(sat * .82) + "px 'Plex Mono', monospace"; x.fillStyle = satir[i][2]; x.textAlign = "right"; x.fillText(String(satir[i][1]), sag, y); x.textAlign = "left";
      }
      var by = sat * 4.75, bw = (sag - sol) * uretilen / hedef; x.fillStyle = "#1d0a06"; x.fillRect(sol, by, sag - sol, sat * .28);
      x.fillStyle = verim >= 80 ? "#3dff5a" : "#ffb21e"; x.fillRect(sol, by, bw, sat * .28);
    }
    var PALET = [[8, 6, 40], [70, 20, 140], [200, 30, 120], [255, 110, 40], [255, 210, 120], [40, 180, 255], [8, 6, 40]];
    function palet(v) { v = (v % 1 + 1) % 1 * (PALET.length - 1); var k = Math.floor(v), f = v - k, a = PALET[k], b = PALET[k + 1]; f = f * f * (3 - 2 * f); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }
    function renkAkisi(x, t) { // akışkan renk alanı, üstünden geçen ışık çizgileri
      var d = plazma.data, s = t / 1000, i = 0, oran = cols / rows;
      for (var y = 0; y < rows; y++) {
        var ny = y / rows;
        for (var xx = 0; xx < cols; xx++, i += 4) {
          var nx = xx / cols * oran;
          var v = .5 * Math.sin(nx * 1.6 + s * .35) + .35 * Math.sin(ny * 2.4 - s * .28 + Math.sin(nx * 1.3 + s * .2)) + .25 * Math.sin((nx - ny) * 2.2 + s * .45);
          var c = palet(v * .5 + .5 + s * .03), isik = Math.pow(Math.max(0, Math.sin(nx * 3 - ny * 1.4 - s * 1.2)), 24) * 120;
          d[i] = Math.min(255, c[0] + isik); d[i + 1] = Math.min(255, c[1] + isik); d[i + 2] = Math.min(255, c[2] + isik); d[i + 3] = 255;
        }
      }
      x.putImageData(plazma, 0, 0);
    }
    var SAHNE = [marka, cephe, andon, renkAkisi];
    // ---------------------------------------------------------- çizim
    function bas2(t) {
      var st = Math.max(0, t - bas); // rAF zamanı tıklama anından biraz eski olabilir
      if (st > SURE && !elle) { ox.drawImage(K, 0, 0); gecisBas = t; bas = t; st = 0; sira = (sira + 1) % SAHNE.length; isaretle(); }
      if (elle && t > elle) elle = 0;
      SAHNE[sira](kx, st);
      if (gecisBas >= 0) { // LED tazeleme gibi yukarıdan aşağı
        var p = (t - gecisBas) / GECIS;
        if (p >= 1) gecisBas = -1;
        else { var k = Math.floor(p * rows); kx.drawImage(O, 0, k, cols, rows - k, 0, k, cols, rows - k); kx.fillStyle = "rgba(255,255,255,.35)"; kx.fillRect(0, k, cols, 1); }
      }
      ctx.imageSmoothingEnabled = false; ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
      ctx.drawImage(K, 0, 0, cv.width, cv.height);
      ctx.fillStyle = desen; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.imageSmoothingEnabled = true; ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = .22; // ışıma
      ctx.drawImage(K, 0, 0, cv.width, cv.height); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
      if (isaret.aktif) buyut();
    }
    var isaret = { aktif: false, x: 0, y: 0 };
    function buyut() { // büyüteç: imlecin altındaki 15 × 15 LED
      var N = 15, D = buyutec.width, c = D / N, sx = Math.round(isaret.x * cols - N / 2), sy = Math.round(isaret.y * rows - N / 2);
      bx.fillStyle = "#050404"; bx.fillRect(0, 0, D, D);
      var v = kx.getImageData(Math.max(0, sx), Math.max(0, sy), N, N).data;
      for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) {
        var gx = sx + i, gy = sy + j; if (gx < 0 || gy < 0 || gx >= cols || gy >= rows) continue;
        var o = ((gy - Math.max(0, sy)) * N + (gx - Math.max(0, sx))) * 4, r = v[o], g = v[o + 1], b = v[o + 2];
        var cx = (i + .5) * c, cy = (j + .5) * c, gr = bx.createRadialGradient(cx - c * .12, cy - c * .12, 0, cx, cy, c * .44);
        gr.addColorStop(0, "rgb(" + Math.min(255, r + 70) + "," + Math.min(255, g + 70) + "," + Math.min(255, b + 70) + ")"); gr.addColorStop(.7, "rgb(" + r + "," + g + "," + b + ")"); gr.addColorStop(1, "rgba(" + (r >> 1) + "," + (g >> 1) + "," + (b >> 1) + ",1)");
        bx.fillStyle = "#151210"; bx.fillRect(i * c + 1, j * c + 1, c - 2, c - 2);
        bx.fillStyle = gr; bx.beginPath(); bx.arc(cx, cy, c * .4, 0, 7); bx.fill();
      }
    }
    function dongu(t) { if (!calisiyor) return; requestAnimationFrame(dongu); try { bas2(t); } catch (e) { if (window.console) console.error(e); } }
    function baslat() { if (calisiyor || !gorunur || document.hidden) return; calisiyor = true; requestAnimationFrame(dongu); }
    function isaretle() {
      cipler.forEach(function (c, i) { c.setAttribute("aria-pressed", i === sira ? "true" : "false"); });
      if (yazi) yazi.textContent = cipler[sira] ? cipler[sira].dataset.yazi : "";
    }
    cipler.forEach(function (c, i) { c.addEventListener("click", function () { if (i === sira) return; ox.drawImage(K, 0, 0); gecisBas = performance.now(); bas = performance.now(); sira = i; elle = performance.now() + 14000; isaretle(); if (!calisiyor) bas2(performance.now()); }); });
    function konum(e) {
      var b = cv.getBoundingClientRect(); isaret.x = (e.clientX - b.left) / b.width; isaret.y = (e.clientY - b.top) / b.height; isaret.aktif = true;
      buyutec.style.transform = "translate(" + (e.clientX - b.left) + "px," + (e.clientY - b.top) + "px)"; kap.classList.add("buyutuyor");
    }
    cv.addEventListener("pointermove", konum); cv.addEventListener("pointerdown", konum);
    cv.addEventListener("pointerleave", function () { isaret.aktif = false; kap.classList.remove("buyutuyor"); });
    cv.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") { isaret.aktif = false; kap.classList.remove("buyutuyor"); } });
    var fontlar = document.fonts && document.fonts.load ? Promise.all([document.fonts.load("700 20px Archivo"), document.fonts.load("500 20px 'Plex Mono'")]) : Promise.resolve();
    fontlar.then(function () {
      boyut(); isaretle(); kap.classList.add("hazir");
      if (azHareket) { bas = performance.now() - 2600; bas2(performance.now()); return; }
      gozle(cv, function (g) { gorunur = g; g ? baslat() : (calisiyor = false); });
    });
    document.addEventListener("visibilitychange", function () { document.hidden ? (calisiyor = false) : baslat(); });
    var rz, eskiW = 0; window.addEventListener("resize", function () { if (cv.clientWidth === eskiW) return; eskiW = cv.clientWidth; clearTimeout(rz); rz = setTimeout(function () { boyut(); if (!calisiyor) bas2(performance.now()); }, 120); }, { passive: true });
  });

  /* ------------------------------------------------ etkileşimli LED panel (kayan yazı deneme)
     Yazı gerçek fonttan LED çözünürlüğüne indirilir (her nokta bir LED). Ziyaretçi yazıyı, rengi ve
     gösterimi seçer; imlecin ya da parmağın gezdiği yerde LED'ler yanar. Yalnız görünürken çizer. */
  $$("[data-led-pano]").forEach(function (kap) {
    var cv = $("canvas", kap), ctx = cv.getContext("2d"), giris = $("[data-pano-metin]", kap), teklif = $("[data-pano-teklif]", kap);
    var RENK = { kirmizi: [255, 52, 28], amber: [255, 166, 24], yesil: [54, 240, 84], mavi: [58, 118, 255], beyaz: [255, 244, 226] };
    var AD = { kirmizi: "Kırmızı", amber: "Amber", yesil: "Yeşil", mavi: "Mavi", beyaz: "Beyaz", rgb: "RGB" };
    var SATIR = 26, hucre = 8, cols = 0, izgara = null, sprite = {}, gorunur = false, calisiyor = false, isik = { x: -99, y: -99, g: 0 };
    var d = { metin: "", renk: "kirmizi", efekt: "kay" }, akis = null, akisBas = 0, sira = 0, hiz = 26;
    function iki(n) { return (n < 10 ? "0" : "") + n; }
    function liste() {
      var t = new Date();
      return [["OMİKRON ELEKTRONİK", "kirmizi"], ["İŞ KAZASIZ GEÇEN GÜN 104", "kirmizi"], ["HEDEF 11450  BUGÜN 5000  %44", "amber"],
        ["17/A  PANAYIR – S.GARAJ", "amber"], ["SAAT " + iki(t.getHours()) + ":" + iki(t.getMinutes()) + "   " + iki(t.getDate()) + "." + iki(t.getMonth() + 1) + "." + t.getFullYear(), "yesil"],
        ["MESAJINIZI AŞAĞIYA YAZIN", "rgb"]];
    }
    function boyut() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr);
      hucre = cv.height / SATIR; cols = Math.floor(cv.width / hucre); sprite = {};
      izgara = document.createElement("canvas"); izgara.width = cv.width; izgara.height = cv.height;
      var x = izgara.getContext("2d"), ox = (cv.width - cols * hucre) / 2;
      x.fillStyle = "#070505"; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = "#211210";
      for (var c = 0; c < cols; c++) for (var r = 0; r < SATIR; r++) { x.beginPath(); x.arc(ox + (c + .5) * hucre, (r + .5) * hucre, hucre * .34, 0, 6.3); x.fill(); }
      // modül sınırları (32 × 16)
      x.fillStyle = "rgba(0,0,0,.55)";
      for (c = 32; c < cols; c += 32) x.fillRect(ox + c * hucre - 1, 0, 2, cv.height);
      izgara.ox = ox; hiz = Math.max(24, cols / 4.2);
      var ilk = !akis; yeniAkis(true);
      if (ilk) akisBas = performance.now() - (cols - 3) / hiz * 1000; // ilk yazı panelin solundan başlasın
    }
    function spr(rgb) {
      var k = rgb.join(","); if (sprite[k]) return sprite[k];
      var s = Math.ceil(hucre * 2.2), c = document.createElement("canvas"); c.width = c.height = s;
      var x = c.getContext("2d"), m = s / 2, g = x.createRadialGradient(m, m, 0, m, m, m);
      var r = rgb[0], gg = rgb[1], b = rgb[2];
      g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.1, "rgba(" + Math.min(255, r + 120) + "," + Math.min(255, gg + 120) + "," + Math.min(255, b + 120) + ",1)");
      g.addColorStop(.15, "rgba(" + r + "," + gg + "," + b + ",1)"); g.addColorStop(.18, "rgba(" + r + "," + gg + "," + b + ",.55)");
      g.addColorStop(.42, "rgba(" + r + "," + gg + "," + b + ",.12)"); g.addColorStop(1, "rgba(" + r + "," + gg + "," + b + ",0)");
      x.fillStyle = g; x.fillRect(0, 0, s, s);
      return (sprite[k] = c);
    }
    function bitmap(metin, olcek) { // yazıyı LED çözünürlüğünde siyah-beyaz maskeye çevir
      olcek = olcek || .7;
      var c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true }), px = Math.round(SATIR * olcek);
      var font = "700 " + px + "px Archivo, 'Arial Narrow', sans-serif";
      x.font = font; if ("fontStretch" in x) x.fontStretch = "condensed"; if ("letterSpacing" in x) x.letterSpacing = "1px";
      var w = Math.max(1, Math.ceil(x.measureText(metin).width) + 2);
      c.width = w; c.height = SATIR;
      x.font = font; if ("fontStretch" in x) x.fontStretch = "condensed"; if ("letterSpacing" in x) x.letterSpacing = "1px";
      x.fillStyle = "#fff"; x.textBaseline = "alphabetic"; x.fillText(metin, 1, Math.round(SATIR / 2 + px * .36));
      var v = x.getImageData(0, 0, w, SATIR).data, bit = new Uint8Array(w * SATIR);
      for (var i = 0; i < bit.length; i++) bit[i] = v[i * 4 + 3] > 120 ? 1 : 0;
      return { w: w, bit: bit };
    }
    function yeniAkis(boyutDegisti) {
      var metin, renk;
      if (d.metin) { metin = d.metin; renk = d.renk; }
      else { var l = liste(), m = l[sira % l.length]; metin = m[0]; renk = d.renkSecildi ? d.renk : m[1]; }
      akis = bitmap(metin);
      if (d.efekt !== "kay") { // sabit gösterimde yazı panele sığana kadar küçülür
        for (var o = .62; akis.w > cols - 4 && o >= .4; o -= .06) akis = bitmap(metin, o);
      }
      akis.renk = renk; akis.metin = metin;
      if (!boyutDegisti) akisBas = performance.now();
    }
    function renkAl(col, t) {
      if (akis.renk !== "rgb") return RENK[akis.renk];
      var h = ((col * 5 + t * .06) % 360) / 60, i = Math.floor(h) % 6, f = h - Math.floor(h), q = Math.round(255 * (1 - f)), u = Math.round(255 * f);
      var c = [[255, u, 0], [q, 255, 0], [0, 255, u], [0, q, 255], [u, 0, 255], [255, 0, q]][i];
      return [Math.max(40, c[0]), Math.max(40, c[1]), Math.max(40, c[2])].map(function (v) { return Math.round(v / 16) * 16 > 255 ? 255 : Math.round(v / 16) * 16; });
    }
    function ciz(t) {
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
      ctx.drawImage(izgara, 0, 0);
      ctx.globalCompositeOperation = "lighter";
      var s = Math.ceil(hucre * 2.2), yar = s / 2, ox = izgara.ox, gecen = t - akisBas;
      var efekt = azHareket && d.efekt === "kay" ? "sabit" : d.efekt;
      var sigar = akis.w <= cols - 2, bas, gorunsun = true;
      if (efekt === "kay" || !sigar) {
        var yol = Math.floor(gecen / 1000 * hiz); bas = cols - yol;
        if (bas < -akis.w - 4) { if (!d.metin) sira++; yeniAkis(); bas = cols; }
      } else {
        bas = Math.floor((cols - akis.w) / 2);
        if (efekt === "yan") gorunsun = Math.floor(gecen / 550) % 2 === 0;
      }
      if (gorunsun) {
        var c0 = Math.max(0, bas), c1 = Math.min(cols, bas + akis.w);
        for (var c = c0; c < c1; c++) {
          var kx = c - bas, rgb = renkAl(c, t), im = spr(rgb);
          for (var r = 0; r < SATIR; r++) if (akis.bit[r * akis.w + kx]) ctx.drawImage(im, ox + (c + .5) * hucre - yar, (r + .5) * hucre - yar);
        }
      }
      if (isik.g > .01) { // dokunulan yerde LED'ler yanar
        var R = 4.5, rgb2 = akis.renk === "rgb" ? renkAl(Math.round(isik.x), t) : RENK[akis.renk], im2 = spr(rgb2);
        for (var cc = Math.floor(isik.x - R); cc <= isik.x + R; cc++) for (var rr = Math.floor(isik.y - R); rr <= isik.y + R; rr++) {
          if (cc < 0 || rr < 0 || cc >= cols || rr >= SATIR) continue;
          var mesafe = Math.hypot(cc - isik.x, rr - isik.y) / R; if (mesafe >= 1) continue;
          ctx.globalAlpha = (1 - mesafe) * (1 - mesafe) * .7 * isik.g;
          ctx.drawImage(im2, ox + (cc + .5) * hucre - yar, (rr + .5) * hucre - yar);
        }
        ctx.globalAlpha = 1;
      }
    }
    function dongu(t) {
      if (!calisiyor) return;
      if (isik.birak) isik.g = Math.max(0, isik.g - .04);
      ciz(t); requestAnimationFrame(dongu);
    }
    function baslat() { if (calisiyor || !gorunur || document.hidden) return; calisiyor = true; requestAnimationFrame(dongu); }
    function durdur() { calisiyor = false; }
    function teklifGuncelle() {
      if (!teklif) return;
      var yazi = d.metin || "(henüz yazmadım)";
      teklif.href = "https://wa.me/" + teklif.dataset.wa + "?text=" + encodeURIComponent("Merhaba, LED panel / kayan yazı için teklif almak istiyorum.\nPanelde görünecek yazı: " + yazi + "\nRenk: " + AD[d.renk] + "\nÖlçü ve adet: ");
    }
    // olaylar
    giris.addEventListener("input", function () { d.metin = giris.value.replace(/\s+/g, " ").trim(); yeniAkis(); teklifGuncelle(); });
    $$("[data-pano-renk]", kap).forEach(function (r) { r.addEventListener("change", function () { d.renk = r.value; d.renkSecildi = true; akis.renk = r.value; teklifGuncelle(); }); });
    $$("[data-pano-efekt]", kap).forEach(function (r) { r.addEventListener("change", function () { d.efekt = r.value; yeniAkis(); }); });
    function nokta(e) {
      var b = cv.getBoundingClientRect(), sx = cv.width / b.width;
      isik.x = ((e.clientX - b.left) * sx - izgara.ox) / hucre - .5; isik.y = (e.clientY - b.top) * sx / hucre - .5; isik.g = 1; isik.birak = false;
    }
    cv.addEventListener("pointermove", nokta); cv.addEventListener("pointerdown", nokta);
    cv.addEventListener("pointerleave", function () { isik.birak = true; }); cv.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") isik.birak = true; });
    var hazir = document.fonts && document.fonts.load ? document.fonts.load("700 20px Archivo") : Promise.resolve();
    hazir.then(function () { boyut(); teklifGuncelle(); kap.classList.add("hazir"); gozle(cv, function (g) { gorunur = g; g ? baslat() : durdur(); }); if (azHareket) ciz(performance.now()); });
    document.addEventListener("visibilitychange", function () { document.hidden ? durdur() : baslat(); });
    var rz, eskiW = 0; window.addEventListener("resize", function () { if (cv.clientWidth === eskiW) return; eskiW = cv.clientWidth; clearTimeout(rz); rz = setTimeout(boyut, 120); }, { passive: true });
  });

  /* Matlı filmi: YouTube yalnız tıklanınca yüklenir */
  $$("[data-film]").forEach(function (b) {
    b.addEventListener("click", function () {
      var f = document.createElement("iframe");
      f.src = "https://www.youtube-nocookie.com/embed/" + b.dataset.film + "?autoplay=1&rel=0&playsinline=1";
      f.title = b.getAttribute("aria-label") || "Film"; f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen = true;
      b.parentNode.replaceChild(f, b);
    });
  });

  /* piksel aralığı gezgini: seçilen aralıkta 2 m genişliğinde bir ekranın görüntüsü */
  $$("[data-piksel]").forEach(function (kap) {
    var cv = $("canvas", kap), y = ledYuzey(cv, 6), img, ciktilar = $$("[data-piksel-cikti]", kap), dugmeler = $$("[data-aralik]", kap);
    var GENISLIK_MM = 2000;
    gorselYukle(kap.dataset.piksel).then(function (i) { img = i; if (img) { kap.classList.add("hazir"); sec(dugmeler.find(function (d) { return d.getAttribute("aria-pressed") === "true"; }) || dugmeler[0], true); } });
    function sec(d, ilk) {
      if (!img) return;
      dugmeler.forEach(function (x) { x.setAttribute("aria-pressed", x === d ? "true" : "false"); });
      var mm = parseFloat(d.dataset.aralik), sutun = Math.round(GENISLIK_MM / mm), satir = Math.round(sutun * 9 / 16);
      y.boyut(cv.clientWidth / sutun);
      var yeni = y.kare(img);
      ciktilar.forEach(function (o) {
        var k = o.dataset.pikselCikti;
        o.textContent = k === "cozunurluk" ? sutun + " × " + satir + " piksel" : k === "mesafe" ? "≈ " + String(Math.max(2, Math.round(mm))).replace(".", ",") + " m" : k === "kod" ? d.dataset.kod : k === "yer" ? d.dataset.yer : "";
        if (k === "kod" && o.tagName === "A") o.href = d.dataset.url;
      });
      if (ilk || azHareket) { y.kx.drawImage(yeni, 0, 0); y.bas(); return; }
      var bas = performance.now();
      (function kare(t) {
        var p = Math.min(1, (t - bas) / 500), k = Math.floor(p * (y.rows + 2));
        y.kx.fillStyle = "#000"; y.kx.fillRect(0, k, y.cols, y.rows);
        y.kx.drawImage(yeni, 0, 0, y.cols, Math.min(k, y.rows), 0, 0, y.cols, Math.min(k, y.rows));
        y.bas(); if (p < 1) requestAnimationFrame(kare);
      })(bas);
    }
    dugmeler.forEach(function (d) { d.addEventListener("click", function () { sec(d); }); });
    var rz; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { var d = dugmeler.find(function (x) { return x.getAttribute("aria-pressed") === "true"; }); if (d) sec(d, true); }, 150); }, { passive: true });
  });

  /* ------------------------------------------------ yatay şerit kontrolleri */
  var serit = $("#sahada");
  if (serit) {
    var dugmeler = $$("[data-serit]");
    var guncelle = function () {
      dugmeler[0].disabled = serit.scrollLeft < 8;
      dugmeler[1].disabled = serit.scrollLeft + serit.clientWidth > serit.scrollWidth - 8;
    };
    dugmeler.forEach(function (b) { b.addEventListener("click", function () { serit.scrollBy({ left: +b.dataset.serit * serit.clientWidth * .75, behavior: azHareket ? "auto" : "smooth" }); }); });
    serit.addEventListener("scroll", guncelle, { passive: true }); guncelle();
  }

  /* ------------------------------------------------ ürün galerisi */
  var anaKap = $("#galeri-ana");
  if (anaKap) {
    var anaImg = $("img", anaKap);
    $$(".galeri-kucuk button").forEach(function (b) {
      b.addEventListener("click", function () {
        $$(".galeri-kucuk button").forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
        var yeni = new Image();
        yeni.sizes = anaImg.sizes; yeni.srcset = b.dataset.srcset;
        anaImg.classList.add("yukleniyor");
        var bitti = function () { anaImg.srcset = b.dataset.srcset; anaImg.classList.toggle("foto", b.dataset.foto === "1"); anaImg.classList.remove("yukleniyor"); };
        yeni.decode ? yeni.decode().then(bitti, bitti) : (yeni.onload = bitti);
      });
    });
  }

  /* ------------------------------------------------ sipariş kodu */
  $$("form.kodla").forEach(function (f) {
    var cikti = $("output", f), durum = $(".durum", f), kod = f.dataset.kod;
    var gruplar = $$("fieldset", f), teklif = $("[data-teklif]", f), wa = $("[data-teklif-wa]", f);
    function hesapla() {
      var parca = [], eksik = 0, ek = "";
      gruplar.forEach(function (g) {
        var s = $("input[type=radio]:checked", g);
        if ($("input[data-ek]:checked", g)) ek += $("input[data-ek]", g).value;
        if (s) parca.push({ t: s.value }); else { parca.push({ t: g.dataset.segment, bos: true }); eksik++; }
      });
      var duz = kod + parca.map(function (p) { return "-" + p.t; }).join("") + ek;
      cikti.innerHTML = "";
      cikti.appendChild(document.createTextNode(kod));
      parca.forEach(function (p) {
        cikti.appendChild(document.createTextNode("-"));
        if (p.bos) { var i = document.createElement("i"); i.textContent = p.t; cikti.appendChild(i); } else cikti.appendChild(document.createTextNode(p.t));
      });
      if (ek) cikti.appendChild(document.createTextNode(ek));
      durum.textContent = eksik ? eksik + " gruptan seçim bekleniyor" : "Kod hazır";
      durum.classList.toggle("tamam", !eksik);
      var metin = "Merhaba, " + kod + " (" + f.dataset.ad + ") için teklif almak istiyorum.\nSipariş kodu: " + duz + (eksik ? " (eksik gruplar var)" : "");
      teklif.href = "mailto:" + f.dataset.eposta + "?subject=" + encodeURIComponent("Teklif isteği: " + duz) + "&body=" + encodeURIComponent(metin + "\n\nAdet:\nProje / şehir:\nAd soyad:\nTelefon:\n");
      wa.href = "https://wa.me/" + f.dataset.wa + "?text=" + encodeURIComponent(metin + "\nAdet: ");
      f.dataset.sonuc = duz;
    }
    f.addEventListener("change", hesapla);
    $("[data-kopyala-kod]", f).addEventListener("click", function () {
      kopyala(f.dataset.sonuc || kod, function (ok) { durum.textContent = ok ? "Kopyalandı: " + (f.dataset.sonuc || kod) : "Kopyalanamadı, kodu elle seçin"; });
    });
    hesapla();
  });

  function kopyala(metin, sonra) {
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(metin).then(function () { sonra(true); }, function () { sonra(false); });
    else {
      var t = document.createElement("textarea"); t.value = metin; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (e) {} t.remove(); sonra(ok);
    }
  }
  $$("[data-kopya]").forEach(function (b) {
    var ilk = b.textContent;
    b.addEventListener("click", function () { kopyala(b.dataset.kopya, function (ok) { b.textContent = ok ? "Kopyalandı" : "Olmadı"; setTimeout(function () { b.textContent = ilk; }, 1600); }); });
  });

  /* ------------------------------------------------ mobil hızlı çubuk */
  var hizli = $(".hizli");
  if (hizli) {
    var esik = function () { hizli.classList.toggle("gorunur", window.scrollY > 320); };
    window.addEventListener("scroll", esik, { passive: true }); esik();
    var kodBolum = $("#kod");
    if (kodBolum && "IntersectionObserver" in window) new IntersectionObserver(function (e) { hizli.style.visibility = e[0].isIntersecting ? "hidden" : ""; }).observe(kodBolum);
  }

  /* ------------------------------------------------ önce / sonra */
  $$(".once-sonra").forEach(function (k) {
    var r = $("input", k);
    r.addEventListener("input", function () { k.style.setProperty("--konum", r.value + "%"); });
  });

  /* ------------------------------------------------ harita (tıklayınca yüklenir) */
  var hy = $("[data-harita-yukle]");
  if (hy) hy.addEventListener("click", function () {
    var h = $("#harita"), f = document.createElement("iframe");
    f.src = h.dataset.src; f.title = "Omikron Elektronik konumu"; f.loading = "lazy"; f.referrerPolicy = "no-referrer-when-downgrade";
    h.innerHTML = ""; h.appendChild(f);
  });

  /* ------------------------------------------------ görsel büyütme */
  var kutu = $("#buyut");
  if (kutu) {
    var liste = [], sira = 0, onceki = null, kImg = $("img", kutu), kYazi = $("p", kutu), kSayac = $(".sayac", kutu), dokunX = null;
    function goster(i) {
      sira = (i + liste.length) % liste.length;
      var b = liste[sira];
      kImg.src = b.dataset.buyut; kImg.alt = b.dataset.alt || ""; kYazi.textContent = b.dataset.alt || "";
      kSayac.textContent = (sira + 1) + " / " + liste.length;
      $("[data-onceki]", kutu).style.visibility = $("[data-sonraki]", kutu).style.visibility = liste.length > 1 ? "" : "hidden";
    }
    function kapat() { kutu.classList.remove("acik"); document.body.classList.remove("menu-acik"); setTimeout(function () { kutu.hidden = true; kImg.removeAttribute("src"); }, 220); if (onceki) onceki.focus(); }
    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-buyut]");
      if (!b) return;
      var grup = b.closest("[data-galeri]") || document;
      liste = $$("[data-buyut]", grup); onceki = b;
      kutu.hidden = false; goster(liste.indexOf(b));
      requestAnimationFrame(function () { kutu.classList.add("acik"); });
      document.body.classList.add("menu-acik"); $("[data-kapat]", kutu).focus();
    });
    $("[data-kapat]", kutu).addEventListener("click", kapat);
    $("[data-onceki]", kutu).addEventListener("click", function () { goster(sira - 1); });
    $("[data-sonraki]", kutu).addEventListener("click", function () { goster(sira + 1); });
    kutu.addEventListener("click", function (e) { if (e.target === kutu || e.target.tagName === "FIGURE") kapat(); });
    document.addEventListener("keydown", function (e) {
      if (kutu.hidden) return;
      if (e.key === "Escape") kapat(); else if (e.key === "ArrowLeft") goster(sira - 1); else if (e.key === "ArrowRight") goster(sira + 1);
    });
    kutu.addEventListener("touchstart", function (e) { dokunX = e.touches[0].clientX; }, { passive: true });
    kutu.addEventListener("touchend", function (e) { if (dokunX === null) return; var d = e.changedTouches[0].clientX - dokunX; if (Math.abs(d) > 50) goster(sira + (d < 0 ? 1 : -1)); dokunX = null; });
  }
})();
