/*
 * Komponenty pro kawaii těžbu nerostů v kaňonu.
 */

var audioCtx = null;

// Vrátí sdílený Web Audio kontext a případně ho odemkne po interakci hráče.
function ziskejAudio() {
  var Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) { return null; }
  if (!audioCtx) { audioCtx = new Ctx(); }
  if (audioCtx.state === 'suspended') { audioCtx.resume(); }
  return audioCtx;
}

// Přehraje veselou kawaii fanfáru při dosažení cíle.
function zahrajFanfaru() {
  var ctx = ziskejAudio();
  if (!ctx) { return; }
  var ted = ctx.currentTime;
  var noty = [
    { frekv: 523.25, start: 0.00, delka: 0.14 },
    { frekv: 659.25, start: 0.13, delka: 0.14 },
    { frekv: 783.99, start: 0.26, delka: 0.14 },
    { frekv: 1046.50, start: 0.40, delka: 0.55 },
    { frekv: 783.99, start: 0.40, delka: 0.55 },
    { frekv: 523.25, start: 0.40, delka: 0.55 }
  ];

  for (var i = 0; i < noty.length; i++) {
    var n = noty[i];
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(n.frekv, ted + n.start);

    gain.gain.setValueAtTime(0.001, ted + n.start);
    gain.gain.linearRampToValueAtTime(0.14, ted + n.start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, ted + n.start + n.delka);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ted + n.start);
    osc.stop(ted + n.start + n.delka + 0.02);
  }
}

// Přehraje jemné mňouknutí kočky.
function zahrajMnau() {
  var ctx = ziskejAudio();
  if (!ctx) { return; }
  var ted = ctx.currentTime;
  var osc = ctx.createOscillator();
  var filtr = ctx.createBiquadFilter();
  var gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(540, ted);
  osc.frequency.linearRampToValueAtTime(790, ted + 0.09);
  osc.frequency.exponentialRampToValueAtTime(430, ted + 0.34);

  filtr.type = 'lowpass';
  filtr.frequency.setValueAtTime(1800, ted);

  gain.gain.setValueAtTime(0.001, ted);
  gain.gain.linearRampToValueAtTime(0.14, ted + 0.04);
  gain.gain.linearRampToValueAtTime(0.10, ted + 0.16);
  gain.gain.exponentialRampToValueAtTime(0.001, ted + 0.35);

  osc.connect(filtr);
  filtr.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ted);
  osc.stop(ted + 0.37);
}

// Přehraje měkké předení kočky při hlazení.
function zahrajPredeni(zpozdeni) {
  var ctx = ziskejAudio();
  if (!ctx) { return; }
  var start = ctx.currentTime + (zpozdeni || 0);
  var delka = 1.15;

  var osc1 = ctx.createOscillator();
  var osc2 = ctx.createOscillator();
  var lfo = ctx.createOscillator();
  var lfoGain = ctx.createGain();
  var filtr = ctx.createBiquadFilter();
  var obalka = ctx.createGain();
  var lfoHloubka = ctx.createGain();

  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(62, start);
  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(124, start);

  // Rytmické vrnění zhruba 24 Hz typické pro kočičí předení.
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(24, start);
  lfoHloubka.gain.setValueAtTime(0.45, start);
  lfoGain.gain.setValueAtTime(0.55, start);

  filtr.type = 'lowpass';
  filtr.frequency.setValueAtTime(240, start);

  obalka.gain.setValueAtTime(0.001, start);
  obalka.gain.linearRampToValueAtTime(0.13, start + 0.12);
  obalka.gain.setValueAtTime(0.13, start + delka - 0.25);
  obalka.gain.exponentialRampToValueAtTime(0.001, start + delka);

  lfo.connect(lfoHloubka);
  lfoHloubka.connect(lfoGain.gain);

  osc1.connect(lfoGain);
  osc2.connect(lfoGain);
  lfoGain.connect(filtr);
  filtr.connect(obalka);
  obalka.connect(ctx.destination);

  osc1.start(start);
  osc2.start(start);
  lfo.start(start);
  osc1.stop(start + delka + 0.02);
  osc2.stop(start + delka + 0.02);
  lfo.stop(start + delka + 0.02);
}

// Sleduje uchopení krumpáče a při jeho přiblížení k libovolné rudě vyvolá událost těžby.
AFRAME.registerComponent('krumpac-tezba', {
  schema: {
    cile: { default: '.ruda' },
    dosah: { default: 0.24 },
    odmlka: { default: 600 }
  },
  init: function () {
    var self = this;
    this.drzeno = false;
    this.vrDrzeni = false;
    this.posledniUder = -1000;
    this.uholMachu = -25;
    this.hlava = this.el.querySelector('.hlava-krumpace') || this.el;
    this.kamera = document.querySelector('#kamera');
    this.cile = [];
    this.posKrumpace = new THREE.Vector3();
    this.posCile = new THREE.Vector3();
    this.offsetPos = new THREE.Vector3(0.26, -0.20, -0.45);
    this.kamQuat = new THREE.Quaternion();
    this.lokQuat = new THREE.Quaternion();
    this.lokEuler = new THREE.Euler();

    this.el.sceneEl.addEventListener('loaded', function () {
      self.cile = self.el.sceneEl.querySelectorAll(self.data.cile);
    });

    this.el.addEventListener('uchopeno', function () {
      ziskejAudio();
      self.drzeno = true;
      self.vrDrzeni = true;
    });
    this.el.addEventListener('pusteno', function () {
      self.drzeno = false;
      self.vrDrzeni = false;
    });

    // Na PC bez brýlí lze krumpáč vzít kliknutím myši do ruky před kameru.
    this.el.addEventListener('click', function () {
      ziskejAudio();
      if (self.el.sceneEl.is('vr-mode') || self.drzeno) { return; }
      self.drzeno = true;
      self.vrDrzeni = false;
    });

    // Krátké máchnutí krumpáčem při těžbě na PC.
    this.el.addEventListener('machni', function () {
      if (self.vrDrzeni || !self.drzeno) { return; }
      self.uholMachu = -65;
      setTimeout(function () {
        self.uholMachu = -25;
      }, 150);
    });
  },
  tick: function (cas) {
    if (!this.drzeno) { return; }

    // Na PC držíme krumpáč plynule před kamerou bez přepojování v DOM.
    if (!this.vrDrzeni && this.kamera) {
      this.kamera.object3D.updateMatrixWorld();
      this.el.object3D.position.copy(this.offsetPos).applyMatrix4(this.kamera.object3D.matrixWorld);
      this.kamera.object3D.getWorldQuaternion(this.kamQuat);
      this.lokEuler.set(
        THREE.MathUtils.degToRad(this.uholMachu),
        THREE.MathUtils.degToRad(10),
        THREE.MathUtils.degToRad(15)
      );
      this.lokQuat.setFromEuler(this.lokEuler);
      this.el.object3D.quaternion.copy(this.kamQuat).multiply(this.lokQuat);
      return;
    }

    if (cas - this.posledniUder < this.data.odmlka) { return; }
    if (!this.cile || !this.cile.length) {
      this.cile = this.el.sceneEl.querySelectorAll(this.data.cile);
    }

    this.hlava.object3D.getWorldPosition(this.posKrumpace);
    for (var i = 0; i < this.cile.length; i++) {
      this.cile[i].object3D.getWorldPosition(this.posCile);
      if (this.posKrumpace.distanceTo(this.posCile) <= this.data.dosah) {
        this.posledniUder = cas;
        this.cile[i].emit('tezba');
        break;
      }
    }
  }
});

// Reaguje na těžbu jen s drženým krumpáčem, zatřese krystalem a vytvoří low-poly nugget.
AFRAME.registerComponent('nerost-zdroj', {
  schema: {
    krumpac: { type: 'selector', default: '#krumpac' },
    kontejner: { type: 'selector', default: '#kontejner-nugget' },
    barvaNuggetu: { default: '#ffd54f' },
    maxNugget: { default: 4 },
    odmlka: { default: 600 }
  },
  init: function () {
    var self = this;
    var el = this.el;
    this.posledniTezba = -1000;

    function jeKrumpacDrzeny() {
      var krumpac = self.data.krumpac;
      var komp = krumpac && krumpac.components['krumpac-tezba'];
      return !!(komp && komp.drzeno);
    }

    function upozorniNaKrumpac() {
      var krumpac = self.data.krumpac;
      if (!krumpac) { return; }
      krumpac.setAttribute('scale', '1.2 1.2 1.2');
      setTimeout(function () {
        krumpac.setAttribute('scale', '1 1 1');
      }, 180);
    }

    function vytez() {
      if (!jeKrumpacDrzeny()) {
        upozorniNaKrumpac();
        return;
      }

      var ted = performance.now();
      if (ted - self.posledniTezba < self.data.odmlka) { return; }
      self.posledniTezba = ted;

      if (self.data.krumpac) {
        self.data.krumpac.emit('machni');
      }

      // Krátký kawaii otřes krystalu při zásahu
      el.setAttribute('scale', '1.18 0.84 1.18');
      setTimeout(function () {
        el.setAttribute('scale', '1 1 1');
      }, 130);

      var kontejner = self.data.kontejner;
      if (!kontejner || kontejner.children.length >= self.data.maxNugget) { return; }

      var nugget = document.createElement('a-octahedron');
      var x = 0.35 + Math.random() * 0.10;
      var z = -0.47 + Math.random() * 0.10;
      nugget.setAttribute('radius', '0.045');
      nugget.setAttribute('color', self.data.barvaNuggetu);
      nugget.setAttribute('class', 'clickable');
      nugget.setAttribute('grabbable', '');
      nugget.setAttribute('dotyk', '');
      nugget.setAttribute('nugget-sber', '');
      nugget.setAttribute('position', x.toFixed(3) + ' 0.855 ' + z.toFixed(3));
      nugget.setAttribute('animation', 'property: scale; from: 0.1 0.1 0.1; to: 1 1 1; dur: 250; easing: easeOutBack');
      kontejner.appendChild(nugget);
    }

    el.addEventListener('tezba', vytez);
    el.addEventListener('click', vytez);
    el.addEventListener('dotyk', vytez);
  }
});

// Po uchopení, dotyku či kliknutí odstraní nugget a oznámí sebrání počítadlu.
AFRAME.registerComponent('nugget-sber', {
  schema: {
    pocitadlo: { type: 'selector', default: '#skore' }
  },
  init: function () {
    var self = this;
    var el = this.el;
    this.sebrano = false;

    function seber() {
      if (self.sebrano) { return; }
      self.sebrano = true;

      if (self.data.pocitadlo) {
        self.data.pocitadlo.emit('nugget-sebran');
      }
      if (el.parentNode) {
        el.parentNode.removeChild(el);
      }
    }

    el.addEventListener('uchopeno', seber);
    el.addEventListener('dotyk', seber);
    el.addEventListener('click', seber);
  }
});

// Počítá sebrané nuggety (0 / 25) a po dosažení cíle zobrazí výherní zprávu.
AFRAME.registerComponent('pocitadlo-nugget', {
  schema: {
    cil: { default: 25 }
  },
  init: function () {
    var self = this;
    var el = this.el;
    this.pocet = 0;

    el.setAttribute('value', 'Nuggety: 0 / ' + this.data.cil);

    el.addEventListener('nugget-sebran', function () {
      if (self.pocet >= self.data.cil) { return; }
      self.pocet += 1;

      if (self.pocet >= self.data.cil) {
        el.setAttribute('value', 'Hotovo! ' + self.pocet + ' / ' + self.data.cil + ' nugget!');
        el.setAttribute('color', '#ffd54f');
        zahrajFanfaru();
      } else {
        el.setAttribute('value', 'Nuggety: ' + self.pocet + ' / ' + self.data.cil);
      }
    });
  }
});

// Reaguje na pohlazení kočky prstem nebo kliknutím a zobrazí srdíčko s mňouknutím.
AFRAME.registerComponent('kocka-hlazeni', {
  schema: {
    reakce: { type: 'selector', default: '#kocka-reakce' },
    ocas: { type: 'selector', default: '#kocka-ocas' },
    odmlka: { default: 400 }
  },
  init: function () {
    var self = this;
    var el = this.el;
    this.posledniHlazeni = -1000;
    this.posledniPredeni = -2000;
    this.casovac = null;

    function pohlad() {
      var ted = performance.now();
      if (ted - self.posledniHlazeni < self.data.odmlka) { return; }
      self.posledniHlazeni = ted;

      zahrajMnau();
      if (ted - self.posledniPredeni >= 1000) {
        self.posledniPredeni = ted;
        zahrajPredeni(0.22);
      }

      el.setAttribute('scale', '1.12 0.92 1.12');
      setTimeout(function () {
        el.setAttribute('scale', '1 1 1');
      }, 180);

      if (self.data.ocas) {
        self.data.ocas.setAttribute('rotation', '25 0 -35');
        setTimeout(function () {
          self.data.ocas.setAttribute('rotation', '25 0 25');
        }, 200);
      }

      if (self.data.reakce) {
        self.data.reakce.setAttribute('visible', true);
        if (self.casovac) { clearTimeout(self.casovac); }
        self.casovac = setTimeout(function () {
          self.data.reakce.setAttribute('visible', false);
        }, 1200);
      }
    }

    // Kočka občas sama tiše zamňouká, jakmile hráč odemkne zvuk interakcí.
    this.intervalMnau = setInterval(function () {
      if (audioCtx && audioCtx.state === 'running' && performance.now() - self.posledniHlazeni > 5000) {
        zahrajMnau();
      }
    }, 12000);

    el.addEventListener('dotyk', pohlad);
    el.addEventListener('click', pohlad);
  },
  remove: function () {
    if (this.intervalMnau) { clearInterval(this.intervalMnau); }
  }
});
