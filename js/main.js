/*
 * Komponenty pro kawaii těžbu nerostů v kaňonu.
 */

// Sleduje uchopení krumpáče a při jeho přiblížení k nerostu vyvolá událost těžby.
AFRAME.registerComponent('krumpac-tezba', {
  schema: {
    cil: { type: 'selector', default: '#nerost' },
    dosah: { default: 0.26 },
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
    this.posKrumpace = new THREE.Vector3();
    this.posCile = new THREE.Vector3();
    this.offsetPos = new THREE.Vector3(0.26, -0.20, -0.45);
    this.kamQuat = new THREE.Quaternion();
    this.lokQuat = new THREE.Quaternion();
    this.lokEuler = new THREE.Euler();

    this.el.addEventListener('uchopeno', function () {
      self.drzeno = true;
      self.vrDrzeni = true;
    });
    this.el.addEventListener('pusteno', function () {
      self.drzeno = false;
      self.vrDrzeni = false;
    });

    // Na PC bez brýlí lze krumpáč vzít kliknutím myši do ruky před kameru.
    this.el.addEventListener('click', function () {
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

    if (!this.data.cil || cas - this.posledniUder < this.data.odmlka) { return; }

    this.hlava.object3D.getWorldPosition(this.posKrumpace);
    this.data.cil.object3D.getWorldPosition(this.posCile);

    if (this.posKrumpace.distanceTo(this.posCile) <= this.data.dosah) {
      this.posledniUder = cas;
      this.data.cil.emit('tezba');
    }
  }
});

// Reaguje na těžbu jen s drženým krumpáčem, zatřese krystalem a vytvoří nový nugget.
AFRAME.registerComponent('nerost-zdroj', {
  schema: {
    krumpac: { type: 'selector', default: '#krumpac' },
    kontejner: { type: 'selector', default: '#kontejner-nugget' },
    maxNugget: { default: 3 },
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

      var nugget = document.createElement('a-dodecahedron');
      var x = 0.20 + Math.random() * 0.12;
      var z = -0.50 + Math.random() * 0.10;
      nugget.setAttribute('radius', '0.045');
      nugget.setAttribute('color', '#ffd54f');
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
    this.casovac = null;

    function pohlad() {
      var ted = performance.now();
      if (ted - self.posledniHlazeni < self.data.odmlka) { return; }
      self.posledniHlazeni = ted;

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

    el.addEventListener('dotyk', pohlad);
    el.addEventListener('click', pohlad);
  }
});
