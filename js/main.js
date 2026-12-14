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
    this.posledniUder = -1000;
    this.hlava = this.el.querySelector('.hlava-krumpace') || this.el;
    this.posKrumpace = new THREE.Vector3();
    this.posCile = new THREE.Vector3();

    this.el.addEventListener('uchopeno', function () {
      self.drzeno = true;
    });
    this.el.addEventListener('pusteno', function () {
      self.drzeno = false;
    });
  },
  tick: function (cas) {
    if (!this.drzeno || !this.data.cil) { return; }
    if (cas - this.posledniUder < this.data.odmlka) { return; }

    this.hlava.object3D.getWorldPosition(this.posKrumpace);
    this.data.cil.object3D.getWorldPosition(this.posCile);

    if (this.posKrumpace.distanceTo(this.posCile) <= this.data.dosah) {
      this.posledniUder = cas;
      this.data.cil.emit('tezba');
    }
  }
});

// Reaguje na těžbu (i click a dotyk), zatřese krystalem a vytvoří nový nugget na skalce.
AFRAME.registerComponent('nerost-zdroj', {
  schema: {
    kontejner: { type: 'selector', default: '#kontejner-nugget' },
    maxNugget: { default: 3 },
    odmlka: { default: 600 }
  },
  init: function () {
    var self = this;
    var el = this.el;
    this.posledniTezba = -1000;

    function vytez() {
      var ted = performance.now();
      if (ted - self.posledniTezba < self.data.odmlka) { return; }
      self.posledniTezba = ted;

      // Krátký otřes krystalu při zásahu
      el.setAttribute('scale', '1.15 0.85 1.15');
      setTimeout(function () {
        el.setAttribute('scale', '1 1 1');
      }, 120);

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
