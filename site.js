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
     Açılış, her aşamada durarak: 1) klasik tek renk iri nokta, "OMİKRON" yazısı; 2) RGB LED ekran,
     yazı Omikron logosuna döner (yörünge çizilir, RGB toplar döner); 3) ince aralık, noktalar küçülür,
     ardından video başlar; 4) nokta dokusu kaybolur, kanvas çekilir, <video> kendi kalitesinde oynar.
     WebGL'de tek gölgelendirici. Aşama düğmeleri ekranı o hâle götürür. Yalnız görünürken oynar. */
  $$("[data-led-video]").forEach(function (kap) {
    var ekran = $(".lv-ekran", kap), video = $("video", kap), cv = $("canvas.lv-led", kap);
    var yazi = $("[data-lv-yazi]", kap), cipler = $$("[data-lv-asama]", kap), tekrar = $("[data-lv-tekrar]", kap), veri = JSON.parse(kap.dataset.ledVideo);
    video.src = window.matchMedia("(min-width: 48rem) and (min-resolution: 1.5dppx), (min-width: 80rem)").matches ? veri.v1080 : veri.v720;
    var gl = null;
    try { gl = cv.getContext("webgl", { alpha: false, antialias: false, premultipliedAlpha: false }); } catch (e) { gl = null; }
    var etiketNo = -1;
    function isaretle(a) {
      if (a === etiketNo) return; etiketNo = a;
      cipler.forEach(function (c, i) { c.setAttribute("aria-pressed", i === a ? "true" : "false"); });
      if (yazi && cipler[a]) yazi.textContent = cipler[a].dataset.yazi;
    }
    var gorunur = false, videoGerek = false;
    function oynat() { if (videoGerek && gorunur && !document.hidden) { var p = video.play(); if (p && p.catch) p.catch(function () {}); } else video.pause(); }
    if (!gl) { // WebGL yoksa doğrudan video
      cv.remove(); isaretle(3); cipler.forEach(function (c) { c.disabled = true; }); if (tekrar) tekrar.hidden = true;
      videoGerek = !azHareket; gozle(ekran, function (g) { gorunur = g; oynat(); }); kap.classList.add("hazir"); return;
    }
    var VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
    var FS = [
      "precision highp float;",
      "uniform sampler2D uVid,uSahne;uniform vec2 uRes,uOlc;uniform float uHucre,uKarisim,uRenk,uMaske,uVar;",
      "void main(){",
      " vec2 px=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);",
      " vec2 m=(floor(px/uHucre)+.5)*uHucre;",               // hücrenin ortası: LED'in örneklediği nokta
      " vec2 uv=m/uRes;",
      " vec3 v=texture2D(uVid,(uv-.5)*uOlc+.5).rgb*uVar;",
      " vec3 c=mix(texture2D(uSahne,uv).rgb,v,uKarisim);",
      " float l=dot(c,vec3(.299,.587,.114));",
      " vec3 tek=vec3(1.,.2,.08)*step(.42,l);",                // klasik panel: LED ya yanar ya söner
      " vec3 kaynak=mix(tek,c,uRenk);",
      " float d=length(px-m)/uHucre;",
      " float a=1.-smoothstep(.40-.7/uHucre,.40+.7/uHucre,d);", // yuvarlak LED, kenarı bir piksel yumuşak
      " vec3 sonuk=vec3(.07,.055,.05)*a*(1.-uRenk*.6);",         // yanmayan LED gövdesi
      " vec3 led=kaynak*a*mix(1.,1.35,uRenk)+sonuk+kaynak*.07;", // parlaklık telafisi + hafif ışıma
      " gl_FragColor=vec4(mix(kaynak,led,uMaske),1.);",
      "}"].join("\n");
    function golge(tur, kaynak) { var s = gl.createShader(tur); gl.shaderSource(s, kaynak); gl.compileShader(s); return s; }
    var pr = gl.createProgram(); gl.attachShader(pr, golge(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, golge(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); isaretle(3); videoGerek = !azHareket; gozle(ekran, function (g) { gorunur = g; oynat(); }); kap.classList.add("hazir"); return; }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var ap = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
    var U = {}; ["uVid", "uSahne", "uRes", "uOlc", "uHucre", "uKarisim", "uRenk", "uMaske", "uVar"].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    function doku(birim) {
      var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + birim); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
      return t;
    }
    var tVid = doku(0), tSahne = doku(1); gl.uniform1i(U.uVid, 0); gl.uniform1i(U.uSahne, 1);

    // ---------------------------------------------------------- sahne kanvası: klasik yazı ve logo animasyonu
    var S = document.createElement("canvas"), sx = S.getContext("2d");
    var logoYazi = new Image(), yorunge = new Image(); logoYazi.src = veri.yazi; yorunge.src = veri.yorunge;
    var svgYol = document.createElementNS("http://www.w3.org/2000/svg", "path"); svgYol.setAttribute("d", veri.yol);
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.setAttribute("width", "0"); svg.setAttribute("height", "0"); svg.style.position = "absolute"; svg.appendChild(svgYol); document.body.appendChild(svg);
    var yolUz = svgYol.getTotalLength(), yol2d = new Path2D(veri.yol);
    function klasikYazi(x, W, H) {
      x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle";
      var boy = H * .42; x.font = "800 " + boy + "px Archivo, sans-serif";
      var w = x.measureText("OMİKRON").width; if (w > W * .84) { boy *= W * .84 / w; x.font = "800 " + boy + "px Archivo, sans-serif"; }
      x.fillText("OMİKRON", W / 2, H / 2 + boy * .04);
    }
    function marka(x, t, W, H) { // logo: yörünge çizilir, yazı açılır, RGB toplar yörüngede döner
      var olc = Math.min(W * .84 / veri.W, H * .72 / veri.H), dx = (W - veri.W * olc) / 2, dy = (H - veri.H * olc) / 2;
      x.save(); x.translate(dx, dy); x.scale(olc, olc);
      var cizim = Math.min(1, t / 1400), dolu = Math.min(1, Math.max(0, (t - 1100) / 500));
      if (dolu < 1) { x.globalAlpha = .9 * (1 - dolu); x.strokeStyle = "#a19d98"; x.lineWidth = 44; x.lineCap = "round"; x.setLineDash([yolUz * cizim, yolUz]); x.stroke(yol2d); x.setLineDash([]); }
      if (dolu > 0 && yorunge.complete && yorunge.naturalWidth) { x.globalAlpha = dolu; x.drawImage(yorunge, 0, 0, veri.W, veri.H); }
      if (logoYazi.complete && logoYazi.naturalWidth) { x.globalAlpha = Math.min(1, Math.max(0, (t - 500) / 700)); x.drawImage(logoYazi, 0, 0, veri.W, veri.H); }
      x.globalAlpha = 1; x.restore();
      var renk = ["255,60,40", "60,230,90", "70,120,255"], r0 = [101, 90, 130];
      for (var i = 0; i < 3; i++) {
        var hiz = .00011 * (1 + i * .18), f0 = veri.kesir[i];
        for (var iz = 9; iz >= 0; iz--) { // arkada ışık izi
          var f = ((f0 + (t - iz * 28) * hiz * Math.min(1, t / 2500)) % 1 + 1) % 1, p = svgYol.getPointAtLength(f * yolUz);
          var px = dx + p.x * olc, py = dy + p.y * olc, rr = r0[i] * olc * (iz ? .55 - iz * .04 : 1);
          if (rr <= .3) continue;
          var gg = x.createRadialGradient(px - rr * .3, py - rr * .3, 0, px, py, rr);
          gg.addColorStop(0, iz ? "rgba(" + renk[i] + ",.5)" : "#fff"); gg.addColorStop(iz ? 1 : .35, "rgba(" + renk[i] + "," + (iz ? 0 : 1) + ")"); if (!iz) gg.addColorStop(1, "rgba(" + renk[i] + ",.6)");
          x.fillStyle = gg; x.beginPath(); x.arc(px, py, rr, 0, 7); x.fill();
        }
      }
    }
    var logoBas = 0;
    function sahneCiz(t, y) { // y: 0 klasik yazı, 1 logo
      var W = S.width, H = S.height;
      sx.globalAlpha = 1; sx.fillStyle = "#000"; sx.fillRect(0, 0, W, H);
      if (y < 1) { sx.globalAlpha = 1 - y; klasikYazi(sx, W, H); }
      if (y > 0) { sx.globalAlpha = y; marka(sx, Math.max(0, t - logoBas), W, H); }
      sx.globalAlpha = 1;
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tSahne); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, S);
    }

    // ---------------------------------------------------------- boyut ve aşamalar
    var dpr = 1, klasik = 12;
    function boyut() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(ekran.clientWidth * dpr); cv.height = Math.round(ekran.clientHeight * dpr);
      gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U.uRes, cv.width, cv.height);
      S.width = 960; S.height = Math.round(960 * cv.height / cv.width) || 420;
      klasik = Math.max(7, Math.min(16, ekran.clientWidth / 80)); // klasik panelde ≈80 sütun
      olcek();
    }
    function olcek() { // video "cover" kırpması
      var va = (video.videoWidth || 16) / (video.videoHeight || 9), ea = cv.width / cv.height;
      gl.uniform2f(U.uOlc, ea > va ? 1 : ea / va, ea > va ? va / ea : 1);
    }
    // h: hücre (css px), r: tek renk → RGB, y: yazı → logo, k: sahne → video, m: nokta dokusu
    function asama(i, logolu) {
      var ince = Math.max(3 / dpr, klasik * .26);
      return [{ h: klasik, r: 0, y: 0, k: 0, m: 1 }, { h: klasik * .55, r: 1, y: 1, k: 0, m: 1 }, { h: ince, r: 1, y: 1, k: logolu ? 0 : 1, m: 1 }, { h: 1 / dpr, r: 1, y: 1, k: 1, m: 0 }][i];
    }
    // açılış zaman çizelgesi (sn): her aşamada durur
    function cizelge() {
      return [[0, asama(0), 0], [2.4, asama(0), 0], [3.9, asama(1), 1], [7.6, asama(1), 1], [9.0, asama(2, true), 2], [10.2, asama(2, true), 2],
        [11.4, asama(2), 2], [13.2, asama(2), 2], [14.6, asama(3), 3]];
    }
    var LOGO_BAS = 2.4, VIDEO_BAS = 10.2;
    var d = asama(0), an = null, sira = null, bitis = 0, calisiyor = false, suAn = 0, videoVar = false;
    function karis(a, b, t) { var o = {}; for (var k in a) o[k] = k === "h" ? Math.exp(Math.log(a.h) + (Math.log(b.h) - Math.log(a.h)) * t) : a[k] + (b[k] - a[k]) * t; return o; }
    function yumusak(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    function videoBaslat() { if (!videoGerek) { videoGerek = true; try { video.currentTime = 0; } catch (e) {} oynat(); } }
    function git(i) { // düğme: i aşamasına geç
      sira = null; suAn = i; isaretle(i);
      if (i === 1) logoBas = performance.now() - 2000; // logo hazır, toplar dönerken gelsin
      var hedef = asama(i); if (hedef.k > 0) videoBaslat();
      an = { a: d, b: hedef, bas: performance.now(), sure: azHareket ? 1 : 900 };
      kap.classList.remove("tv"); bitis = 0; baslat();
    }
    function ciz(t) {
      if (sira) {
        var g = (t - sira.bas) / 1000, c = sira.c, j = 0;
        if (g >= LOGO_BAS && !sira.logo) { sira.logo = true; logoBas = t; }
        if (g >= VIDEO_BAS && !sira.video) { sira.video = true; videoBaslat(); }
        while (j < c.length - 1 && g >= c[j + 1][0]) j++;
        if (j >= c.length - 1) { d = c[c.length - 1][1]; sira = null; suAn = 3; isaretle(3); }
        else { var u = (g - c[j][0]) / (c[j + 1][0] - c[j][0]); d = karis(c[j][1], c[j + 1][1], yumusak(Math.max(0, u))); isaretle(u > .5 ? c[j + 1][2] : c[j][2]); }
      } else if (an) {
        var u2 = Math.min(1, (t - an.bas) / an.sure); d = karis(an.a, an.b, yumusak(u2)); if (u2 >= 1) an = null;
      }
      if (d.k < 1) sahneCiz(t, d.y);
      if (d.k > 0 && videoVar && video.readyState >= 2) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tVid); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video); }
      gl.uniform1f(U.uHucre, Math.max(1, d.h * dpr)); gl.uniform1f(U.uKarisim, d.k); gl.uniform1f(U.uRenk, d.r); gl.uniform1f(U.uMaske, d.m); gl.uniform1f(U.uVar, videoVar ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // son aşamada kanvas çekilir, video kendi kalitesinde görünür; yarım saniye sonra çizim durur
      if (!sira && !an && suAn === 3) { if (!bitis) { bitis = t; kap.classList.add("tv"); } else if (t - bitis > 500) calisiyor = false; } else bitis = 0;
    }
    function dongu(t) { if (!calisiyor) return; requestAnimationFrame(dongu); try { ciz(t); } catch (e) { if (window.console) console.error(e); } }
    function baslat() { if (calisiyor || !gorunur || document.hidden || (!sira && !an && suAn === 3 && bitis)) return; calisiyor = true; requestAnimationFrame(dongu); }
    function acilis() {
      if (azHareket) { d = asama(3); suAn = 3; isaretle(3); kap.classList.add("tv"); return; }
      videoGerek = false; video.pause(); kap.classList.remove("tv"); bitis = 0; an = null;
      d = asama(0); suAn = 0; isaretle(0); sira = { bas: performance.now(), c: cizelge() }; baslat();
    }
    video.addEventListener("loadeddata", function () { videoVar = true; olcek(); });
    video.addEventListener("error", function () { videoVar = false; });
    cipler.forEach(function (c, i) { c.addEventListener("click", function () { git(i); }); });
    if (tekrar) tekrar.addEventListener("click", acilis);
    gozle(ekran, function (g) { gorunur = g; oynat(); g ? baslat() : (calisiyor = false); });
    document.addEventListener("visibilitychange", function () { oynat(); document.hidden ? (calisiyor = false) : baslat(); });
    var fontlar = document.fonts && document.fonts.load ? document.fonts.load("800 40px Archivo") : Promise.resolve();
    fontlar.then(function () {
      boyut(); kap.classList.add("hazir");
      if (!azHareket) { video.preload = "auto"; video.load(); } // açılış sürerken video yüklenir
      acilis();
    });
    var rz, eskiW = 0; window.addEventListener("resize", function () { if (ekran.clientWidth === eskiW) return; eskiW = ekran.clientWidth; clearTimeout(rz); rz = setTimeout(function () { boyut(); if (sira) sira.c = cizelge(); if (!sira && !an) d = asama(suAn); bitis = 0; calisiyor = false; baslat(); }, 120); }, { passive: true });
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
    function bitmap(metin, olcek) { // yazıyı LED çözünürlüğünde siyah-beyaz maskeye çevir; metin dizi ise alt alta satırlar
      olcek = olcek || .7;
      var satirlar = typeof metin === "string" ? [metin] : metin, n = satirlar.length;
      var c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true }), px = Math.round(SATIR * olcek);
      var font = "700 " + px + "px Archivo, 'Arial Narrow', sans-serif";
      function ayarla() { x.font = font; if ("fontStretch" in x) x.fontStretch = "condensed"; if ("letterSpacing" in x) x.letterSpacing = "1px"; }
      ayarla();
      var gen = satirlar.map(function (m) { return Math.ceil(x.measureText(m).width); }), w = Math.max(1, Math.max.apply(null, gen) + 2);
      c.width = w; c.height = SATIR; ayarla();
      x.fillStyle = "#fff"; x.textBaseline = "alphabetic";
      var ara = SATIR / n;
      satirlar.forEach(function (m, i) { x.fillText(m, 1 + Math.floor((w - 2 - gen[i]) / 2), Math.round(ara * (i + .5) + px * .36)); });
      var v = x.getImageData(0, 0, w, SATIR).data, bit = new Uint8Array(w * SATIR);
      for (var i = 0; i < bit.length; i++) bit[i] = v[i * 4 + 3] > 120 ? 1 : 0;
      return { w: w, bit: bit };
    }
    function sayfalar(metin) { // sabit gösterim: tek satır → iki satır → sayfa sayfa (gerçek panellerdeki gibi)
      var sig = cols - 4, b;
      for (var o = .7; o >= .5; o -= .05) { b = bitmap(metin, o); if (b.w <= sig) return [b]; }
      var IKI = .44, kel = metin.split(" "), en = null;
      for (var k = 1; k < kel.length; k++) { b = bitmap([kel.slice(0, k).join(" "), kel.slice(k).join(" ")], IKI); if (b.w <= sig && (!en || b.w < en.w)) en = b; }
      if (en) return [en];
      var sonuc = [], satir = [], sayfa = [];
      function sigarMi(m) { return bitmap(m, IKI).w <= sig; }
      kel.forEach(function (k2) {
        var dene = satir.concat(k2).join(" ");
        if (!satir.length || sigarMi(dene)) satir.push(k2);
        else { sayfa.push(satir.join(" ")); satir = [k2]; if (sayfa.length === 2) { sonuc.push(bitmap(sayfa, IKI)); sayfa = []; } }
      });
      if (satir.length) sayfa.push(satir.join(" "));
      if (sayfa.length) sonuc.push(bitmap(sayfa, IKI));
      return sonuc;
    }
    function yeniAkis(boyutDegisti) {
      var metin, renk;
      if (d.metin) { metin = d.metin; renk = d.renk; }
      else { var l = liste(), m = l[sira % l.length]; metin = m[0]; renk = d.renkSecildi ? d.renk : m[1]; }
      akis = d.efekt === "kay" && !azHareket ? bitmap(metin) : { sayfalar: sayfalar(metin) }; // hareket azaltmada kayma yok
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
      var s = Math.ceil(hucre * 2.2), yar = s / 2, ox = izgara.ox, gecen = Math.max(0, t - akisBas); // rAF zamanı seçim anından eski olabilir
      var efekt = azHareket && d.efekt === "kay" ? "sabit" : d.efekt;
      var bas, gorunsun = true, sb = akis;
      if (!akis.sayfalar) {
        var yol = Math.floor(gecen / 1000 * hiz); bas = cols - yol;
        if (bas < -akis.w - 4) { if (!d.metin) sira++; yeniAkis(); bas = cols; }
      } else {
        var SURE = efekt === "yan" ? 3300 : 3000, no = Math.floor(gecen / SURE);
        if (no >= akis.sayfalar.length) { // sayfalar bitti: hazır mesajlarda sıradakine geç, ziyaretçi yazısını baştan göster
          if (!d.metin) { sira++; yeniAkis(); } else akisBas = t;
          gecen = Math.max(0, t - akisBas); no = 0;
        }
        sb = akis.sayfalar[no]; bas = Math.floor((cols - sb.w) / 2);
        if (efekt === "yan") gorunsun = Math.floor((gecen % SURE) / 550) % 2 === 0;
      }
      if (gorunsun) {
        var c0 = Math.max(0, bas), c1 = Math.min(cols, bas + sb.w);
        for (var c = c0; c < c1; c++) {
          var kx = c - bas, rgb = renkAl(c, t), im = spr(rgb);
          for (var r = 0; r < SATIR; r++) if (sb.bit[r * sb.w + kx]) ctx.drawImage(im, ox + (c + .5) * hucre - yar, (r + .5) * hucre - yar);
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
      requestAnimationFrame(dongu); try { ciz(t); } catch (e) { if (window.console) console.error(e); }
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
