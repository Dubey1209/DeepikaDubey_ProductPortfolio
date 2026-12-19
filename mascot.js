// About-section mascot: looks towards the cursor, reacts to what the visitor
// does, blinks on her own, and now and then a breeze lifts her hair.
//
// Plain-JS take on the page-mascot idea (github.com/nilbuild/page-mascot),
// which is a React component; this site has no React and no build step. The
// two sheets are 3x3 grids built by tools/build-mascot.mjs:
//
//   directions  row = up / level / down, column = left / centre / right
//   reactions   0 blink   1 wink      2 grin
//               3 gasp    4 giggle    5 shy
//               6 angry   7 thinking  8 unimpressed
//   reactions-2 9 love    10 laugh    11 sleepy
//               12 excited 13 puppy   14 smug
//               15 confused 16 sad    17 playful (tongue out)
//   reactions-3 18 plead  19 downcast 20 drama pout (eyes shut)
//               21 hopeful 22 guilt (side-eye) 23 brave "I'm fine"
//               24 sulk   25 pretty please 26 touched
//
// What triggers each reaction:
//   pointer arrives on her      grin (at most every 15s)
//   pointer rests on her face   shy
//   pointer scrubs over her     giggle (tickled)
//   click / Enter / Space       a face that suits where she was touched; keep
//                               going and she says something about it
//   cursor resting on the page  she keeps watching it and, now and then, has
//                               a little moment (a tilt, hearts, a smile)
//   nobody moving for ~22s      she dozes off facing front, eyes shut,
//                               breathing, z's; any movement startles her
//                               awake with a line about it
//
// The cursor comes first: wherever it goes she looks, and a mood she was
// having to herself ends the moment it moves.
//
// One character, not a slideshow:
//   - An expression changes only her face. The reaction faces are drawn on
//     separate layers, each through a mask traced from the skin of the face
//     (mascots/deepika-face-mask.png), and the build aligns each one onto the
//     centre direction frame's face. Her hair, outline and sweater never
//     change for an expression, so nothing flickers around the edges and she
//     reads as the same drawing. The faces look straight out, so while she is
//     turned away a feeling shows as body language (a nod, a blush, a hop)
//     instead of turning her to the front and then changing the face.
//   - Turning her head does swap the whole drawing, so that is a cross-fade
//     on overlapping curves, over 260ms, during which both frames slide so
//     their faces stay on the same spot (FOLLOW, FACE_OFFSET): the face glides
//     from where it was to where it lands instead of showing twice. A change
//     that arrives mid-fade starts from what is on screen at that moment.
//   - She only turns once the cursor has settled on a new direction for
//     140ms, and the closer the cursor, the further it has to move before she
//     turns. Near her, small movements sweep through every angle, which used to
//     flip her head back and forth.
//   - The lean towards the cursor is a spring, not a CSS transition. Turning
//     her head and being poked each give it a small push, so she sways into a
//     turn and flinches from a poke instead of only changing frame.
//   - She tilts only while moving, from the spring's velocity, and only by
//     a degree. Every move pivots at her neck and stays small; swung from
//     the bottom edge she rocked like a cut-out pinned at the base.
//
// The markup works without this script: CSS shows the centre direction frame.

// The reaction sheet (atelier.css, --mascot-react) loads once the page has,
// so it doesn't compete with the fonts and the direction sheet for first
// paint; .has-reactions switches it on everywhere (here and the lock door).
// The second and third reaction sheets (--mascot-react-2, -3) follow the
// first and set .has-reactions-2 / -3; until then their faces stand in with a
// first-sheet one.
(function () {
  var root = document.documentElement;
  function fetchSheet(prop, cls, then) {
    var done = false;
    var ready = function () {
      if (done) return;
      done = true;
      root.classList.add(cls);
      if (then) then();
    };
    var match = /url\(["']?([^"')]+)["']?\)/.exec(getComputedStyle(root).getPropertyValue(prop));
    if (!match) return ready();
    var img = new Image();
    img.onload = ready;
    img.onerror = ready;
    img.src = match[1];
    if (img.decode) img.decode().then(ready, function () {});
  }
  function load() {
    fetchSheet('--mascot-react', 'has-reactions', function () {
      fetchSheet('--mascot-react-2', 'has-reactions-2', function () {
        fetchSheet('--mascot-react-3', 'has-reactions-3');
      });
    });
  }
  function soon() {
    if (window.requestIdleCallback) window.requestIdleCallback(load, { timeout: 1500 });
    else setTimeout(load, 300);
  }
  if (document.readyState === 'complete') soon();
  else window.addEventListener('load', soon, { once: true });
})();

(function () {
  'use strict';

  var el = document.querySelector('.atelier-mascot');
  if (!el) return;

  var layerA = el.querySelector('.atelier-mascot-look');
  var layerB = el.querySelector('.atelier-mascot-react');
  if (!layerA || !layerB) return;

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lastPointerMove = 0;

  var BLINK = 0;
  var WINK = 1;
  var GRIN = 2;
  var GASP = 3;
  var GIGGLE = 4;
  var SHY = 5;
  // Cell 6 was star eyes, which read as blurry, oversized sparkles, so the
  // cell holds her angry pout; "excited" moments use EXCITED below.
  var ANGRY = 6;
  var THINKING = 7;
  var UNIMPRESSED = 8;
  // The second reaction sheet, numbered on from the first (index - 9 is its
  // cell). Same face masks idea, its own mask file.
  var LOVE = 9;
  var LAUGH = 10;
  var SLEEPY = 11;
  var EXCITED = 12;
  var PUPPY = 13;
  var SMUG = 14;
  var CONFUSED = 15;
  // Cell 16 has tears, which read as too much; sad uses the downcast face.
  var SAD = 19;
  var PLAYFUL = 17;
  var STARRY = EXCITED;
  // The third sheet: cute, emotional, a little manipulative (index - 18).
  // No tears on any of them: soft, sad eyes are enough.
  var PLEAD = 18;
  var DOWNCAST = 19;
  var DRAMA_POUT = 20;
  var HOPEFUL = 21;
  var GUILT = 22;
  var BRAVE = 23;
  var SULK = 24;
  var PRETTY_PLEASE = 25;
  var TOUCHED = 26;
  // While a later sheet is still on its way, the nearest first-sheet face.
  var STAND_IN = [
    SHY, GIGGLE, BLINK, GRIN, SHY, WINK, UNIMPRESSED, UNIMPRESSED, GIGGLE,
    SHY, UNIMPRESSED, BLINK, GRIN, UNIMPRESSED, GRIN, UNIMPRESSED, GIGGLE, GIGGLE,
  ];
  var CENTRE = 4;
  // Reactions whose drawing reaches outside the face (her hand), so they
  // replace the whole figure rather than only the face.
  var WHOLE = [THINKING];

  var visible = true;
  var pointer = null;
  var lookIndex = CENTRE;
  var reacting = -1;
  var reactTimer = 0;
  var faceDelay = 0;
  var blinkTimer = 0;
  var breezeTimer = 0;

  function now() {
    return Date.now();
  }

  // ---- frames ---------------------------------------------------------------

  function makeLayer() {
    var layer = document.createElement('span');
    layer.className = 'atelier-mascot-layer atelier-mascot-face';
    layer.setAttribute('aria-hidden', 'true');
    el.insertBefore(layer, layerB.nextSibling);
    return layer;
  }

  function paint(layer, sheet, index) {
    // Until the reaction sheet has arrived, a reaction holds the centre frame
    // rather than fading to an empty layer.
    var html = document.documentElement;
    if (sheet === 'react' && index >= 18 && !html.classList.contains('has-reactions-3')) index = STAND_IN[index - 9];
    if (sheet === 'react' && index >= 9 && index < 18 && !html.classList.contains('has-reactions-2')) index = STAND_IN[index - 9];
    if (sheet === 'react' && !html.classList.contains('has-reactions')) {
      sheet = 'look';
      index = CENTRE;
    }
    // Which reaction sheet: 1, 2 or 3, nine faces each.
    var page = sheet === 'react' ? Math.floor(index / 9) + 1 : 0;
    index %= 9;
    var position = (index % 3) * 50 + '% ' + Math.floor(index / 3) * 50 + '%';
    layer.classList.toggle('is-look', sheet === 'look');
    layer.classList.toggle('is-react', page === 1);
    layer.classList.toggle('is-react2', page === 2);
    layer.classList.toggle('is-react3', page === 3);
    layer.style.backgroundPosition = position;
    // Face layers have one mask per reaction, laid out like the sheet.
    layer.style.webkitMaskPosition = position;
    layer.style.maskPosition = position;
    if (sheet === 'look' && layer.earrings) hangEarrings(layer.earrings, index);
  }

  // ---- earrings -------------------------------------------------------------
  //
  // Her drop earrings swing. tools/build-earrings.mjs lifts them out of every
  // direction frame into a sheet of their own, plus a cover that paints the
  // drawn ones out; each body layer carries a cover and two drops, so they
  // cross-fade with her head. Per frame, [left, right]: the drop's box in the
  // cell (x, y, w, h) and its stud within that box (x, y).
  var EARRINGS = [
    [[0.2412, 0.4675, 0.0353, 0.0225, 0.5, 0.1111], [0.6647, 0.475, 0.0412, 0.055, 0.5, 0.0455]],
    [[0.2897, 0.4738, 0.0426, 0.0563, 0.5, 0.0444], [0.725, 0.4537, 0.0353, 0.04, 0.5, 0.0625]],
    [[0.2985, 0.475, 0.0412, 0.055, 0.5, 0.0455], [0.7279, 0.4675, 0.0368, 0.0225, 0.5, 0.1111]],
    [[0.2471, 0.4713, 0.0368, 0.0362, 0.5, 0.069], [0.6662, 0.4788, 0.0412, 0.0525, 0.5, 0.0476]],
    [[0.2779, 0.4775, 0.0412, 0.0512, 0.5, 0.0488], [0.7176, 0.48, 0.0397, 0.0425, 0.5, 0.0588]],
    [[0.2956, 0.4788, 0.0412, 0.0525, 0.5, 0.0476], [0.7191, 0.4713, 0.0382, 0.0362, 0.5, 0.069]],
    [[0.2426, 0.4775, 0.0368, 0.035, 0.5, 0.0714], [0.6574, 0.4838, 0.0412, 0.0525, 0.5, 0.0476]],
    [[0.2971, 0.4825, 0.0412, 0.0512, 0.5, 0.0488], [0.7191, 0.4763, 0.0382, 0.0375, 0.5, 0.0667]],
    [[0.3044, 0.4838, 0.0412, 0.0525, 0.5, 0.0476], [0.7235, 0.4763, 0.0368, 0.0362, 0.5, 0.069]],
  ];

  function dressEarrings(layer) {
    var make = function (cls) {
      var span = document.createElement('span');
      span.className = 'atelier-mascot-ear ' + cls;
      layer.appendChild(span);
      return span;
    };
    layer.earrings = { cover: make('is-cover'), drops: [make('is-drop is-left'), make('is-drop is-right')] };
  }

  function hangEarrings(set, index) {
    var col = index % 3;
    var row = Math.floor(index / 3);
    set.cover.style.backgroundPosition = col * 50 + '% ' + row * 50 + '%';
    set.drops.forEach(function (drop, side) {
      var b = EARRINGS[index][side];
      var s = drop.style;
      s.left = b[0] * 100 + '%';
      s.top = b[1] * 100 + '%';
      s.width = b[2] * 100 + '%';
      s.height = b[3] * 100 + '%';
      s.backgroundSize = 300 / b[2] + '% ' + 300 / b[3] + '%';
      s.backgroundPosition = ((col + b[0]) / (3 - b[2])) * 100 + '% ' + ((row + b[1]) / (3 - b[3])) * 100 + '%';
      s.transformOrigin = b[4] * 100 + '% ' + b[5] * 100 + '%';
    });
  }

  // Only once both sheets have decoded: the cover alone would take her
  // earrings off. Still, they would never move, so reduced motion keeps the
  // drawn ones.
  // A third body layer, so a turn that arrives mid-fade never repaints a
  // frame that is still showing (see Pair). Before layerB in the DOM: at an
  // equal z-index the face and lids, which come later, stay on top.
  var layerC = document.createElement('span');
  layerC.className = 'atelier-mascot-layer';
  layerC.setAttribute('aria-hidden', 'true');
  el.insertBefore(layerC, layerB);

  if (!reducedMotion) {
    dressEarrings(layerA);
    dressEarrings(layerB);
    dressEarrings(layerC);
    var earSheets = [layerA.earrings.cover, layerA.earrings.drops[0]].map(function (span) {
      var match = /url\(["']?([^"')]+)["']?\)/.exec(getComputedStyle(span).backgroundImage);
      if (!match) return Promise.reject();
      var img = new Image();
      img.src = match[1];
      return img.decode ? img.decode() : new Promise(function (ok, fail) { img.onload = ok; img.onerror = fail; });
    });
    Promise.all(earSheets).then(function () {
      el.classList.add('has-earrings');
    }, function () {});
  }

  // Layers that cross-fade between frames. `key` is the frame showing, or ''
  // when hidden.
  //
  // A change never jumps. It used to: a new frame finished the running fade
  // on the spot, so a second poke mid-fade snapped one face off and the next
  // on in a single frame (measured 0.99 -> 0 and 0 -> 1 between two frames).
  // Now every fade starts from where the layers are at that moment, and the
  // new frame is painted on whichever layer is least visible, so nothing that
  // can be seen is ever repainted. Faces get three layers: with two, a third
  // expression arriving mid-fade still had to repaint one that showed.
  function Pair(layers, z, key) {
    this.layers = layers;
    this.front = layers[0];
    this.z = z;
    this.key = key;
    this.running = null;
    this._hiding = false;
    layers.forEach(function (layer, i) {
      layer.style.opacity = key && i === 0 ? '1' : '0';
    });
  }

  // Stop the running fade where it is, keeping what is on screen.
  Pair.prototype.freeze = function () {
    this._hiding = false;
    var running = this.running;
    if (!running) return;
    this.running = null;
    var now = this.layers.map(function (layer) {
      return getComputedStyle(layer).opacity;
    });
    running.forEach(function (a) {
      a.cancel();
    });
    this.layers.forEach(function (layer, i) {
      layer.style.opacity = now[i];
    });
  };

  Pair.prototype.show = function (sheet, index, ms) {
    var key = sheet + ':' + index;
    if (key === this.key) return;
    this.freeze();
    var self = this;
    var incoming = null;
    this.layers.forEach(function (layer) {
      if (layer === self.front && self.key) return;
      if (!incoming || +layer.style.opacity < +incoming.style.opacity) incoming = layer;
    });
    // A fourth overlapping show can land on a layer that is still visible.
    // Snap that layer to 0 before painting so the old face is not replaced in place.
    if (incoming && (+incoming.style.opacity || 0) > 0.05) {
      incoming.style.opacity = '0';
    }
    var previous = this.key ? this.front : null;
    this.front = incoming;
    this.key = key;
    paint(incoming, sheet, index);
    incoming.faceKey = key;
    // Newest on top, the one it replaces just below, anything older beneath.
    this.layers.forEach(function (layer) {
      layer.style.zIndex = String(layer === incoming ? self.z + 2 : layer === previous ? self.z + 1 : self.z);
    });
    this.fade(incoming, ms);
  };

  Pair.prototype.hide = function (ms) {
    if (this._hiding) return;
    this.freeze();
    if (!this.key) return;
    this._hiding = true;
    this.key = '';
    this.fade(null, ms);
  };

  // The incoming frame rises over the first ~60% of the time and the others
  // fall over the last ~60%, so in the middle the old one is still there
  // under the new: no dip in density showing the frame beneath, and no edge
  // left to vanish at the end.
  Pair.prototype.fade = function (incoming, ms) {
    var outgoing = this.layers.filter(function (layer) {
      return layer !== incoming && +layer.style.opacity > 0.001;
    });
    var animate = !reducedMotion && ms && typeof el.animate === 'function';
    var anims = [];
    var swap = incoming && outgoing.length;
    // One expression into another goes the way a face does: the old one
    // relaxes first and the new one forms as it goes, passing through her
    // plain face (the frame beneath) instead of a double exposure of two
    // mouths and two pairs of eyes.
    var through = swap && this.through;
    var span = swap ? ms * 0.62 : ms;
    var inSpan = through ? ms * 0.7 : span;
    if (incoming) {
      var from = +incoming.style.opacity || 0;
      incoming.style.opacity = '1';
      if (animate && from < 1) {
        anims.push(incoming.animate([{ opacity: from }, { opacity: 1 }], {
          duration: inSpan * (1 - from),
          delay: through ? ms - inSpan : 0,
          easing: 'cubic-bezier(0.25, 0.1, 0.15, 1)',
          fill: 'backwards',
        }));
      }
    }
    outgoing.forEach(function (layer) {
      var from = +layer.style.opacity;
      layer.style.opacity = '0';
      if (!animate) return;
      anims.push(layer.animate([{ opacity: from }, { opacity: 0 }], {
        duration: through ? ms * 0.55 : span,
        delay: incoming && !through ? ms - span : 0,
        easing: 'cubic-bezier(0.4, 0, 0.55, 0.95)',
        fill: 'backwards',
      }));
    });

    if (!anims.length) {
      this._hiding = false;
      return;
    }

    var self = this;
    this.running = anims;
    Promise.all(anims.map(function (a) { return a.finished; })).then(function () {
      if (self.running === anims) {
        self.running = null;
        self._hiding = false;
      }
    }, function () {});
  };

  var body = new Pair([layerA, layerB, layerC], 1, 'look:' + CENTRE);
  layerA.faceKey = 'look:' + CENTRE;
  var face = new Pair([makeLayer(), makeLayer(), makeLayer()], 3, '');
  face.through = true;
  paint(layerA, 'look', CENTRE);

  // ---- reactions ------------------------------------------------------------

  // Expressions are eased in and out slowly enough to read as a feeling
  // passing over her face; at the old 180ms they flickered like a slideshow.
  // Blinks stay quick, as real ones are.
  var FACE_IN_MS = 520;
  var FACE_OUT_MS = 740;
  var TO_FRONT_MS = 540;

  // Whether the running reaction is one she started herself (idle, a passing
  // mood). Those give way the moment the visitor points somewhere else.
  var reactAuto = false;

  // Where her cheeks sit in each direction frame, relative to the centre one
  // (% of the box, measured off the sheet), so the blush turns with her.
  var FACE_OFFSET = [
    [-3.3, -3.6], [2.2, -3.8], [2.5, -3.6],
    [-4, 0.2], [0, 0], [3.1, 0.1],
    [-5, 2.4], [2.7, 1.8], [3.7, 2.4],
  ];

  function setFaceOffset(index) {
    var at = FACE_OFFSET[index] || FACE_OFFSET[CENTRE];
    el.style.setProperty('--face-dx', at[0] + '%');
    el.style.setProperty('--face-dy', at[1] + '%');
  }

  // The reaction faces are drawn looking straight out. With the cursor off
  // to one side, turning to the front for one would mean looking away from
  // it, so she keeps her eyes on it and shows the feeling another way: a
  // blush, a nod, a hop, a thought mark.
  function heldReaction(index, ms) {
    if (index === SHY) {
      blushFor(ms || 2400);
      moveBody('tilt');
    } else if (index === LOVE) {
      blushFor(ms || 2400);
      moveBody('hop');
      burst('heart');
    } else if (index === GRIN || index === WINK || index === SMUG || index === PLAYFUL) {
      moveBody('nod');
    } else if (index === GIGGLE || index === LAUGH) {
      moveBody('squish');
    } else if (index === GASP || index === EXCITED) {
      moveBody('jump');
    } else if (index === SLEEPY) {
      moveBody('doze');
      burst('zzz');
    } else if (index === PLEAD || index === HOPEFUL || index === PRETTY_PLEASE) {
      blushFor(ms || 2400);
      moveBody('lean');
    } else if (index === TOUCHED) {
      moveBody('hop');
      burst('heart');
    } else if (index === DRAMA_POUT || index === DOWNCAST) {
      moveBody('shiver');
    } else if (index === PUPPY || index === SAD || index === GUILT || index === BRAVE || index === SULK) {
      moveBody('tilt');
    } else if (index === THINKING || index === UNIMPRESSED || index === CONFUSED) {
      moveBody('tilt');
      burst('ask');
    }
  }

  function cursorAside() {
    return !!pointer && wantLook !== CENTRE;
  }

  // force: a big moment (the theme flipping) is worth turning to face the
  // visitor for, wherever the cursor is.
  function react(index, ms, auto, force) {
    // Turned away (following the cursor, or glancing round on her own), a
    // reaction would mean swapping the whole drawing to face front and then
    // the face on top: two picture changes for one feeling.
    if (!force && (cursorAside() || (index !== BLINK && wantLook !== CENTRE))) {
      if (faceBusy()) endReaction(LET_GO_MS);
      if (index !== BLINK) heldReaction(index, ms);
      return;
    }
    // A new feeling moves her a little: the head lifts as it arrives. A face
    // changing on a perfectly still head read as a slide being swapped.
    if (index !== BLINK && reacting !== index) nudge(0, -0.16);
    reacting = index;
    reactAuto = !!auto;
    clearTimeout(faceDelay);
    clearTimeout(reactTimer);
    if (ms) reactTimer = setTimeout(endReaction, ms);
    // Dozing off, the lids sink slowly from sleepy to shut, straight across
    // rather than through her open-eyed face.
    var faceIn = asleep ? 1100 : index === BLINK ? 180 : FACE_IN_MS;
    face.through = !asleep;

    if (WHOLE.indexOf(index) >= 0) {
      face.hide(260);
      body.show('react', index, TO_FRONT_MS);
      return;
    }
    // The faces look straight out, so she turns to the front first. Coming
    // out of a whole-figure pose (thinking) is not a turn: the face comes in
    // with the body, or her plain face flashed between the two expressions.
    var turning = body.key.indexOf('look:') === 0 && body.key !== 'look:' + CENTRE;
    if (turning) jiggleEarrings((1 - (+body.key.slice(5) % 3)) * 36 || 14);
    else if (index !== BLINK) jiggleEarrings((Math.random() < 0.5 ? -1 : 1) * 9);
    body.show('look', CENTRE, TO_FRONT_MS);
    if (turning) {
      faceDelay = setTimeout(function () {
        faceDelay = 0;
        if (!visible || reacting !== index) return;
        face.show('react', index, faceIn);
      }, TO_FRONT_MS * 0.7);
    } else {
      face.show('react', index, faceIn);
    }
  }

  function endReaction(ms) {
    clearTimeout(reactTimer);
    clearTimeout(faceDelay);
    // And settles as it passes.
    if (reacting > BLINK) nudge(0, 0.08);
    letGoUntil = Date.now() + (ms || FACE_OUT_MS);
    reacting = -1;
    reactAuto = false;
    face.hide(ms || FACE_OUT_MS);
    // Back to wherever the cursor is now, not where it was when she started.
    lookIndex = wantLook;
    if (body.key !== 'look:' + lookIndex) jiggleEarrings(((lookIndex % 3) - 1) * 36 || 12);
    body.show('look', lookIndex, ms || FACE_OUT_MS);
    setFaceOffset(lookIndex);
  }

  function scheduleBlink() {
    clearTimeout(blinkTimer);
    if (reducedMotion) return;
    blinkTimer = setTimeout(function () {
      // Now and then a double blink, which reads as more alive than a
      // metronome. The second starts only once the first has fully opened;
      // overlapping, or a flutter of three, looked twitchy.
      if (blink() && Math.random() < 0.14) doubleBlink();
      scheduleBlink();
    }, 3800 + Math.random() * 4200);
  }

  function doubleBlink() {
    setTimeout(function () { blink(true); }, BLINK_TOTAL_MS + 200);
  }

  // A soft, unhurried blink: the lids come down, rest a beat and lift a
  // little slower than they fell. Facing front it is the drawn blink face;
  // turned any other way, the lids drawn for that frame
  // (tools/build-blinks.mjs) are laid over her eyes, so she can blink while
  // she keeps looking at the cursor.
  var lids = document.createElement('span');
  lids.className = 'atelier-mascot-layer atelier-mascot-lids';
  lids.setAttribute('aria-hidden', 'true');
  lids.style.zIndex = '3';
  lids.style.opacity = '0';
  el.insertBefore(lids, layerB.nextSibling);

  var LID_DOWN_MS = 160;
  var LID_REST_MS = 130;
  var LID_UP_MS = 520;
  var BLINK_TOTAL_MS = LID_DOWN_MS + LID_REST_MS + LID_UP_MS;

  // Facing front, a blink is sometimes a happy one: eyes closing into a
  // little smile for a beat, the head dipping with it.
  var HAPPY_BLINK = 0.1;
  var HAPPY_MS = [260, 640, 480];

  // Blinks come from her own timer and from what she does at rest, so they
  // all pass one gate: never two within BLINK_GAP_MS, except the second of a
  // deliberate double, and never one over another still under way.
  var BLINK_GAP_MS = 2600;
  var lastBlinkAt = 0;
  var blinkBusyUntil = 0;
  var BLINK_REACTING = -99;

  function faceBusy() {
    return reacting >= 0 || reacting === BLINK_REACTING;
  }

  // Returns whether she blinked.
  function blink(second) {
    var t = now();
    if (t < blinkBusyUntil || (second !== true && t - lastBlinkAt < BLINK_GAP_MS)) return false;
    if (!visible || faceBusy() || body.running || body.key !== 'look:' + lookIndex) return false;
    var front = lookIndex === CENTRE;
    if (!front && (!document.documentElement.classList.contains('has-reactions') || typeof lids.animate !== 'function')) return false;
    var happy = front && second !== true && Math.random() < HAPPY_BLINK;
    lastBlinkAt = t;
    blinkBusyUntil = t + (happy ? HAPPY_MS[1] + HAPPY_MS[2] : BLINK_TOTAL_MS) + 80;
    // The head dips a touch as the lids fall, the way a soft blink does.
    nudge(0, 0.06);
    var prevReacting = reacting;
    reacting = BLINK_REACTING;
    if (front) {
      face.show('react', happy ? GIGGLE : BLINK, happy ? HAPPY_MS[0] : LID_DOWN_MS);
    setTimeout(function () {
        if (reacting === BLINK_REACTING) {
          face.hide(happy ? HAPPY_MS[2] : LID_UP_MS);
          reacting = prevReacting;
        }
      }, happy ? HAPPY_MS[1] : LID_DOWN_MS + LID_REST_MS);
      return true;
    }
    lids.style.backgroundPosition = (lookIndex % 3) * 50 + '% ' + Math.floor(lookIndex / 3) * 50 + '%';
    // The lid is uncovered from the top down and covered again from the
    // bottom up, so it falls over the eye and lifts off it like a real one;
    // a plain fade showed an open and a closed eye at once halfway through.
    var band = LID_BAND[Math.floor(lookIndex / 3)];
    var open = band[0] + '%';
    var shut = band[1] + '%';
    var total = BLINK_TOTAL_MS;
    lids.animate(
      [
        { opacity: 1, '--lid-y': open, easing: 'cubic-bezier(0.5, 0, 0.75, 0.45)' },
        { opacity: 1, '--lid-y': shut, offset: LID_DOWN_MS / total },
        { opacity: 1, '--lid-y': shut, offset: (LID_DOWN_MS + LID_REST_MS) / total, easing: 'cubic-bezier(0.25, 0.55, 0.35, 1)' },
        { opacity: 1, '--lid-y': open },
      ],
      { duration: total }
    );
    setTimeout(function () {
      if (reacting === BLINK_REACTING) reacting = prevReacting;
    }, total);
    return true;
  }

  // The eyes' vertical band in each row of the sheet (% of the box), with the
  // lids' soft edges: looking up the eyes sit higher, looking down lower.
  var LID_BAND = [[27.5, 40.5], [33.5, 47.5], [39.5, 51]];

  // ---- gaze -----------------------------------------------------------------

  var col = 1;
  var row = 1;
  var nearFace = true;
  var faceSince = 0;
  var target = { x: 0, y: 0 };

  // Thresholds with hysteresis: a frame is entered past ENTER and kept until
  // the cursor comes back past LEAVE, so a cursor sitting on a boundary does
  // not flick between two frames.
  // ENTER is about 25 degrees off an axis, so each of the eight directions
  // owns a fair slice of the circle; at 30 degrees she kept staring straight
  // ahead at a cursor that was clearly up and to one side.
  var ENTER = 0.42;
  var LEAVE = 0.22;
  // She settles on a direction only once the cursor has held it this long,
  // about a person's reaction time. At 30ms every flick of the mouse swapped
  // the drawing, which read as a slideshow.
  var SETTLE_MS = 140;
  // A head turn is one cross-fade straight to the frame the cursor is in,
  // with the face gliding between the two (FOLLOW). At 120ms it was about
  // seven frames, which the eye reads as a cut. Only a turn right across
  // (left to right, up to down) passes through the middle, in two
  // overlapping steps, or both heads showed at once.
  var TURN_MS = 380;
  var STEP_MS = 260;
  // Letting go of an expression to follow the cursor. At TURN_MS the face
  // snapped off (0.86 -> 0.44 between two frames); a feeling fades slower
  // than a glance moves.
  var LET_GO_MS = 460;
  var letGoUntil = 0;

  function axis(current, v) {
    if (current === 0) return v < -LEAVE ? 0 : v > ENTER ? 2 : 1;
    if (current === 2) return v > LEAVE ? 2 : v < -ENTER ? 0 : 1;
    return v < -ENTER ? 0 : v > ENTER ? 2 : 1;
  }

  var wantLook = CENTRE;
  var lookTimer = 0;

  function requestLook(index) {
    if (index === wantLook) return;
    wantLook = index;
    // Where the cursor is comes first: a face she is pulling lets go the
    // moment it points somewhere else, and she turns straight to it. Except
    // when she is angry: she keeps glaring at you until it passes.
    // The rest of a moment goes too: its next beat brought the face back
    // after she had turned away.
    // Waking from a nap holds too: the move that wakes her points elsewhere.
    if (faceBusy() && reacting !== ANGRY && now() >= holdFaceUntil && index !== CENTRE && pointer) {
      momentTimers.forEach(clearTimeout);
      momentTimers = [];
      endReaction(LET_GO_MS);
      return;
    }
    clearTimeout(lookTimer);
    if (index !== lookIndex) lookTimer = setTimeout(commitLook, SETTLE_MS);
  }

  function commitLook() {
    if (wantLook === lookIndex) return;
    var c = lookIndex % 3;
    var r = Math.floor(lookIndex / 3);
    var dc = (wantLook % 3) - c;
    var dr = Math.floor(wantLook / 3) - r;
    var across = Math.abs(dc) > 1 || Math.abs(dr) > 1;
    var turnX = across ? Math.sign(dc) : dc;
    var turnY = across ? Math.sign(dr) : dr;
    lookIndex = (r + turnY) * 3 + c + turnX;
    if (!faceBusy()) {
      // A glance doesn't cut short an expression still fading off her.
      var easing = letGoUntil - Date.now();
      body.show('look', lookIndex, Math.max(across ? STEP_MS : TURN_MS, easing));
      // The head leads with a slight dip, and the body follows through.
      nudge(Math.sign(turnX) * 0.32, Math.sign(turnY) * 0.18 + 0.1);
      // The earrings are left behind by the turn and swing after it.
      jiggleEarrings(turnX ? turnX * 60 : (Math.random() < 0.5 ? -1 : 1) * 18);
    }
    setFaceOffset(lookIndex);
    clearTimeout(lookTimer);
    if (lookIndex !== wantLook) lookTimer = setTimeout(commitLook, STEP_MS * 0.6);
  }

  function aim() {
    if (!pointer || !visible) return;
    var rect = el.getBoundingClientRect();
    var dx = pointer.x - (rect.left + rect.width / 2);
    // Aim at the face, which sits in the upper part of the figure.
    var dy = pointer.y - (rect.top + rect.height * 0.4);
    var dist = Math.sqrt(dx * dx + dy * dy);
    var nx = dist ? dx / dist : 0;
    var ny = dist ? dy / dist : 0;

    // Close to the face she looks straight out rather than flicking between
    // frames as the cursor crosses the centre.
    nearFace = dist < rect.width * (nearFace ? 0.34 : 0.28);
    if (nearFace) {
      col = 1;
      row = 1;
    } else {
      // Direction scaled down inside a radius around her: far away only the
      // angle matters, close by it takes a real move to turn her head.
      var reach = Math.max(dist, rect.width * 0.7);
      col = axis(col, dx / reach);
      row = axis(row, dy / reach);
    }
    requestLook(row * 3 + col);

    // The nine frames are steps; the lean is the continuous part. It grows
    // with distance so a cursor resting near her face barely moves her.
    var pull = Math.min(1, dist / (rect.width * 1.6));
    target.x = nx * pull;
    target.y = ny * pull;
    wakeSpring();

    if (!nearFace) {
      faceSince = 0;
    } else if (!faceSince) {
      faceSince = now();
    } else if (now() - faceSince > 1400 && !faceBusy()) {
      react(SHY, 2600, true);
      faceSince = now() + 4000;
    }
  }

  // ---- lean spring ----------------------------------------------------------
  //
  // Critically damped: she eases into a lean and settles without the little
  // bounce back an under-damped spring gave, which read as a toy on a spring.

  var STIFFNESS = 28;
  var DAMPING = 11;
  var SHIFT_X = 5;
  var SHIFT_Y = 3;
  var TILT = 0.003;
  var MAX_TILT = 1;

  var pos = { x: 0, y: 0 };
  var vel = { x: 0, y: 0 };
  var springOn = false;
  var lastT = 0;

  function setLean(x, y, tilt) {
    el.style.setProperty('--mascot-tx', x.toFixed(3) + 'px');
    el.style.setProperty('--mascot-ty', y.toFixed(3) + 'px');
    el.style.setProperty('--mascot-tilt', tilt.toFixed(3) + 'deg');
  }

  function wakeSpring() {
    lastPointerMove = Date.now();
    if (reducedMotion || springOn) return;
    springOn = true;
    lastT = 0;
    requestAnimationFrame(stepSpring);
  }

  // A push to the spring's velocity: the sway of a head turn, a flinch.
  function nudge(x, y) {
    if (reducedMotion) return;
    vel.x += x * 0.45;
    vel.y += y * 0.45;
    wakeSpring();
  }

  // Standing still she still breathes and sways a touch, on slow incommensurate
  // waves so it never repeats like a loop; perfectly motionless between
  // gestures she read as a cut-out.
  // Breathing is slow (a breath every ~4.5s) and mostly a rise and fall; the
  // side-to-side drift is slower still and barely there.
  function sway(t) {
    return {
      x: 0.05 * Math.sin(t / 3900) + 0.025 * Math.sin(t / 2700 + 1.3),
      y: 0.13 * Math.sin(t / 720) + 0.03 * Math.sin(t / 1900 + 0.7),
    };
  }

  function stepSpring(t) {
    var SPRING_IDLE_THRESHOLD = 0.05;
    var pointerIdle = Date.now() - lastPointerMove > 2000;
    var isSettled = (
      Math.abs(vel.x) < SPRING_IDLE_THRESHOLD &&
      Math.abs(vel.y) < SPRING_IDLE_THRESHOLD &&
      Math.abs(pos.x - target.x) < SPRING_IDLE_THRESHOLD &&
      Math.abs(pos.y - target.y) < SPRING_IDLE_THRESHOLD
    );
    var dt = lastT ? Math.min(0.034, (t - lastT) / 1000) : 0.016;
    lastT = t;
    // Idle: drop the breath/sway so the spring can actually settle and the
    // rAF loop can stop. While the pointer is active, sway stays on.
    var drift = pointerIdle ? { x: 0, y: 0 } : sway(t);
    ['x', 'y'].forEach(function (k) {
      var force = STIFFNESS * (target[k] + drift[k] - pos[k]) - DAMPING * vel[k];
      vel[k] += force * dt;
      pos[k] += vel[k] * dt;
    });

    var px = pos.x * SHIFT_X;
    var py = pos.y * SHIFT_Y;
    var speed = vel.x * SHIFT_X;
    var tilt = Math.max(-MAX_TILT, Math.min(MAX_TILT, speed * TILT * 60));

    if (!visible || document.hidden) {
      var dpr = window.devicePixelRatio || 1;
      pos.x = target.x;
      pos.y = target.y;
      vel.x = 0;
      vel.y = 0;
      lastVelX = 0;
      earrings.forEach(function (ear, side) {
        ear.angle = ear.spin = ear.shown = 0;
        el.style.setProperty(side ? '--ear-b' : '--ear-a', '0deg');
      });
      setLean(Math.round(target.x * SHIFT_X * dpr) / dpr, Math.round(target.y * SHIFT_Y * dpr) / dpr, 0);
      springOn = false;
      return;
    }
    // Moved by fractions of a pixel, smoothly. Snapping to the pixel grid
    // kept her sharp but made every breath a one-pixel jump, which read as
    // a machine ticking.
    var lean = Math.abs(tilt) < TILT_DEAD ? 0 : tilt - Math.sign(tilt) * TILT_DEAD;
    setLean(px, py, lean);
    swingEarrings(dt, lean);
    isSettled = (
      Math.abs(vel.x) < SPRING_IDLE_THRESHOLD &&
      Math.abs(vel.y) < SPRING_IDLE_THRESHOLD &&
      Math.abs(pos.x - target.x) < SPRING_IDLE_THRESHOLD &&
      Math.abs(pos.y - target.y) < SPRING_IDLE_THRESHOLD
    );
    if (isSettled && Date.now() - lastPointerMove > 2000) {
      springOn = false;
      return;
    }
    requestAnimationFrame(stepSpring);
  }

  var TILT_DEAD = 0.15;

  // Each drop is a lightly damped pendulum, in degrees, CSS-clockwise (its
  // bottom swings left). Gravity holds it plumb, so it leans against her
  // tilt; her head's sideways acceleration leaves it behind; turns and moves
  // give it a kick. About 1.5 swings a second, dying away over two or so, and
  // the two ears a touch out of tune so they never swing in lockstep.
  var EAR_HZ = 1.45;
  var EAR_DAMPING = 0.12;
  var EAR_DRAG = 3.2;
  var EAR_MAX = 11;
  var earrings = [
    { angle: 0, spin: 0, tune: 1, shown: 0 },
    { angle: 0, spin: 0, tune: 1.09, shown: 0 },
  ];
  var lastVelX = 0;

  function swingEarrings(dt, lean) {
    var accel = ((vel.x - lastVelX) * SHIFT_X) / dt;
    lastVelX = vel.x;
    earrings.forEach(function (ear, side) {
      var w = 2 * Math.PI * EAR_HZ * ear.tune;
      var force = -w * w * (ear.angle + lean) - 2 * EAR_DAMPING * w * ear.spin + accel * EAR_DRAG;
      ear.spin += force * dt;
      ear.angle = Math.max(-EAR_MAX, Math.min(EAR_MAX, ear.angle + ear.spin * dt));
      if (Math.abs(ear.angle - ear.shown) < 0.02) return;
      ear.shown = ear.angle;
      el.style.setProperty(side ? '--ear-b' : '--ear-a', ear.angle.toFixed(2) + 'deg');
    });
  }

  function jiggleEarrings(spin) {
    if (reducedMotion || !earrings) return;
    earrings[0].spin += spin;
    earrings[1].spin += spin * (0.8 + Math.random() * 0.3);
    wakeSpring();
  }

  // ---- speech bubble --------------------------------------------------------
  //
  // Words drift in one after another, softly, the way a thought forms, and
  // the note floats away when she is done.

  var SVG_NS = 'http://www.w3.org/2000/svg';
  function svgNode(tag, cls) {
    var node = document.createElementNS(SVG_NS, tag);
    if (cls) node.setAttribute('class', cls);
    return node;
  }

  var bubble = document.createElement('span');
  bubble.className = 'atelier-mascot-bubble';
  bubble.setAttribute('aria-live', 'polite');
  bubble.setAttribute('aria-atomic', 'true');
  var cloud = document.createElement('span');
  cloud.className = 'atelier-mascot-cloud';
  var cloudSvg = svgNode('svg', 'atelier-mascot-cloud-art');
  cloudSvg.setAttribute('aria-hidden', 'true');
  var cloudShade = svgNode('path', 'atelier-mascot-cloud-shade');
  var cloudLine = svgNode('path', 'atelier-mascot-cloud-line');
  var puffs = [svgNode('g', 'atelier-mascot-puff is-near'), svgNode('g', 'atelier-mascot-puff is-far')];
  puffs.forEach(function (puff) {
    puff.appendChild(svgNode('circle', 'atelier-mascot-cloud-shade'));
    puff.appendChild(svgNode('circle', 'atelier-mascot-cloud-line'));
    cloudSvg.appendChild(puff);
  });
  cloudSvg.appendChild(cloudShade);
  cloudSvg.appendChild(cloudLine);
  var bubbleText = document.createElement('span');
  bubbleText.className = 'atelier-mascot-bubble-text';
  cloud.appendChild(cloudSvg);
  cloud.appendChild(bubbleText);
  bubble.appendChild(cloud);
  el.appendChild(bubble);
  var bubbleTimer = 0;

  // A cloud drawn around the line's box: points spaced evenly round a rounded
  // rectangle (a superellipse), joined by arcs that bulge outward. The bumps
  // vary a little, seeded by the text so the same line keeps the same cloud.
  function cloudPath(w, h, text) {
    text = text || '';
    var seed = 7;
    for (var c = 0; c < text.length; c += 1) seed = (seed * 31 + text.charCodeAt(c)) % 233280;
    function rand() {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    }
    var a = w / 2, b = h / 2, n = 3.2, steps = 240;
    var pts = [], lens = [0];
    for (var i = 0; i <= steps; i += 1) {
      var t = (i / steps) * Math.PI * 2 + 2.2;
      var cos = Math.cos(t), sin = Math.sin(t);
      pts.push([
        a + a * (cos < 0 ? -1 : 1) * Math.pow(Math.abs(cos), 2 / n),
        b + b * (sin < 0 ? -1 : 1) * Math.pow(Math.abs(sin), 2 / n),
      ]);
      if (i) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    }
    var total = lens[steps];
    var count = Math.max(7, Math.round(total / 36));
    var step = total / count;
    var marks = [];
    for (var k = 0, j = 0; k < count; k += 1) {
      var at = k * step + (k ? (rand() - 0.5) * step * 0.3 : 0);
      while (j < steps && lens[j + 1] < at) j += 1;
      var f = (at - lens[j]) / (lens[j + 1] - lens[j] || 1);
      marks.push([pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f]);
    }
    var d = 'M' + marks[0][0].toFixed(1) + ' ' + marks[0][1].toFixed(1);
    for (var m = 1; m <= count; m += 1) {
      var p = marks[m % count], q = marks[m - 1];
      var r = Math.hypot(p[0] - q[0], p[1] - q[1]) * (0.53 + rand() * 0.12);
      d += 'A' + r.toFixed(1) + ' ' + r.toFixed(1) + ' 0 0 1 ' + p[0].toFixed(1) + ' ' + p[1].toFixed(1);
    }
    return d + 'Z';
  }
  window.atelierCloudPath = cloudPath;

  function drawCloud(text) {
    var w = cloud.offsetWidth, h = cloud.offsetHeight;
    var d = cloudPath(w, h, text);
    cloudShade.setAttribute('d', d);
    cloudLine.setAttribute('d', d);
    // Two small puffs trail from the cloud's edge towards the top of her
    // head, like a thought, wherever the page puts the cloud; when the cloud
    // already sits on her head there's no gap to bridge and they hide. Rects
    // are divided by the cloud's own scale so the pop-in doesn't skew them.
    var box = el.getBoundingClientRect(), at = cloud.getBoundingClientRect();
    var k = at.width / w || 1;
    var cx = w / 2, cy = h / 2;
    var leftOfHer = at.left + at.width / 2 < box.left + box.width / 2;
    var hx = box.left + box.width * (leftOfHer ? 0.42 : 0.58);
    var vx = (hx - at.left) / k - cx;
    var vy = ((box.top + box.height * 0.14) - at.top) / k - cy;
    var len = Math.hypot(vx, vy) || 1;
    vx /= len; vy /= len;
    var edge = 1 / Math.pow(Math.pow(Math.abs(vx) / cx, 3.2) + Math.pow(Math.abs(vy) / cy, 3.2), 1 / 3.2);
    var room = Math.max(0, len - edge);
    var near = Math.min(12, room * 0.35), far = Math.min(25, room * 0.75);
    var show = room > 10;
    var spots = [
      [cx + vx * (edge + near), cy + vy * (edge + near), show ? 5.5 : 0],
      [cx + vx * (edge + far), cy + vy * (edge + far), show ? 3.4 : 0]
    ];
    puffs.forEach(function (puff, i) {
      Array.prototype.forEach.call(puff.childNodes, function (circle) {
        circle.setAttribute('cx', spots[i][0].toFixed(1));
        circle.setAttribute('cy', spots[i][1].toFixed(1));
        circle.setAttribute('r', String(spots[i][2]));
      });
    });
  }

  // A new line while one is showing: the old cloud shrinks away for a moment
  // and the new one pops in, rather than the words and the cloud's shape
  // jumping in a single frame.
  var swapTimer = 0;
  function say(text, hold) {
    clearTimeout(bubbleTimer);
    clearTimeout(swapTimer);
    if (bubble.classList.contains('is-in') && !reducedMotion) {
      bubble.classList.add('is-swap');
      swapTimer = setTimeout(function () {
        bubble.classList.remove('is-swap');
        fillBubble(text, hold);
      }, 150);
      return;
    }
    bubble.classList.remove('is-swap');
    fillBubble(text, hold);
  }

  // Small words ride with the word after them, and a short last word with the
  // one before, so a line never ends on "a" or "my" and never leaves one
  // word alone at the bottom. Glued words share a no-break space.
  var GLUE = ['a', 'an', 'the', 'i', 'i’m', 'i’ll', 'my', 'your', 'to', 'of', 'in', 'on', 'at', 'for', 'and', 'or', 'but', 'so', 'no', 'is', 'it’s', 'that’s', 'you’re'];
  // Glued runs stay under this many characters, so one never outgrows the
  // narrow phone bubble.
  var GLUE_MAX = 22;

  // Joins word onto the last run; if the run would get too long, only the
  // run's last word goes with it.
  function glueOn(out, word) {
    var prev = out[out.length - 1];
    if (prev.length + 1 + word.length <= GLUE_MAX) {
      out[out.length - 1] = prev + '\u00a0' + word;
      return true;
    }
    // A small word carried off with the tail would otherwise be left dangling.
    var parts = prev.split('\u00a0');
    var tail = [parts.pop()];
    while (parts.length && GLUE.indexOf(parts[parts.length - 1].toLowerCase()) >= 0) tail.unshift(parts.pop());
    var run = tail.concat(word).join('\u00a0');
    if (!parts.length || run.length > GLUE_MAX) return false;
    out[out.length - 1] = parts.join('\u00a0');
    out.push(run);
    return true;
  }

  function phrases(text) {
    var out = [];
    var words = text.split(' ');
    words.forEach(function (word, i) {
      var prev = out[out.length - 1];
      var last = prev ? prev.split('\u00a0').pop().toLowerCase() : '';
      var glue = prev && GLUE.indexOf(last) >= 0;
      // The last word keeps company with the one before it.
      var lastWord = prev && i === words.length - 1 && words.length > 2;
      if (!(glue || lastWord) || !glueOn(out, word)) out.push(word);
    });
    return out;
  }

  // Balanced lines are often narrower than the bubble's max width, which left
  // the cloud loose round them: shrink it to the widest line.
  function hugText() {
    bubble.style.width = '';
    var spans = bubbleText.children;
    var rows = {};
    Array.prototype.forEach.call(spans, function (s) {
      var row = rows[s.offsetTop] || (rows[s.offsetTop] = { l: Infinity, r: -Infinity });
      row.l = Math.min(row.l, s.offsetLeft);
      row.r = Math.max(row.r, s.offsetLeft + s.offsetWidth);
    });
    var keys = Object.keys(rows);
    var widest = keys.reduce(function (w, k) { return Math.max(w, rows[k].r - rows[k].l); }, 0);
    var cs = getComputedStyle(cloud);
    var pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    bubble.style.width = Math.ceil(widest + pad + 2) + 'px';
    var after = {};
    Array.prototype.forEach.call(spans, function (s) { after[s.offsetTop] = true; });
    if (Object.keys(after).length !== keys.length) bubble.style.width = '';
  }

  function fillBubble(text, hold) {
    bubbleText.textContent = '';
    var words = phrases(text);
    words.forEach(function (word, i) {
      var span = document.createElement('span');
      span.className = 'atelier-mascot-word is-pre';
      span.style.setProperty('--i', String(i));
      span.textContent = word;
      bubbleText.appendChild(span);
      if (i < words.length - 1) bubbleText.appendChild(document.createTextNode(' '));
    });
    hugText();
    drawCloud(text);
    bubble.classList.remove('is-out');
    bubble.classList.add('is-in');
    // Read layout so the words start from their hidden state, then release them.
    void bubble.offsetWidth;
    Array.prototype.forEach.call(bubble.querySelectorAll('.is-pre'), function (span) {
      span.classList.remove('is-pre');
    });
    bubbleTimer = setTimeout(function () {
      bubble.classList.add('is-out');
      bubble.classList.remove('is-in');
    }, hold);
  }

  // ---- being poked ----------------------------------------------------------
  //
  // Where she is touched decides how she reacts, and each thought belongs to
  // the face she is making while she has it: a little cute, a little product
  // manager, and now and then something true about her. A line is a string,
  // shown with the spot's face, or [face, string]. If the poking keeps going
  // she starts teasing back.

  var SPOTS = {
    nose: {
      face: GASP,
      lines: [
        'that’s my nose. noted.',
        'okay, nose toucher. I see you.',
        'bold choice. very bold.',
        'we don’t do that here. and yet.',
        'fascinating. what did you expect to happen?',
        'you and I are going to get along just fine.',
        [GIGGLE, 'of all the things to click you chose the nose. I respect that.'],
        [PLAYFUL, 'bold opener. most people start with the hair.'],
      ],
    },
    eye: {
      face: BLINK,
      lines: [
        [THINKING, 'I see everything. just so you know.'],
        [SMUG, 'yes, I noticed. I always notice.'],
        [CONFUSED, 'are you… checking if I blink?'],
        [WINK, 'one of us is watching the other. it’s me.'],
        [SHY, 'okay, that’s a little close.'],
        [UNIMPRESSED, 'I see you. I see all of this.'],
        [PLAYFUL, 'blink contest? I’ll lose on purpose.'],
        [GIGGLE, 'yes, they’re real. no, you can’t have them.'],
        [SHY, 'okay. hi. that\'s a lot of eye contact.'],
        [WINK, 'I see you too. for the record.'],
      ],
    },
    cheek: {
      face: SHY,
      lines: [
        [SHY, 'okay that’s the blush spot. thanks.'],
        [GIGGLE, 'I didn’t say you could do that.'],
        [TOUCHED, 'that was unexpectedly sweet.'],
        [DRAMA_POUT, 'I’m trying to stay professional here.'],
        [SMUG, 'bold of you. I respect it.'],
        [PLAYFUL, 'do that again and I’ll smile. don’t.'],
        [LOVE, 'okay fine. that one counted.'],
      ],
    },
    mouth: {
      face: GIGGLE,
      lines: [
        [GIGGLE, 'that’s how I say things. carefully.'],
        [SMUG, 'words are my thing. clearly.'],
        [SHY, 'I talk a lot. is it showing?'],
        [PLAYFUL, 'this mouth has opinions. many.'],
        [BRAVE, 'I said what I said.'],
        [WINK, 'charm: 100. subtlety: debatable.'],
        [DRAMA_POUT, 'excuse me, I was mid-thought.'],
        [TOUCHED, 'that’s where the best lines come from.'],
        [GIGGLE, 'that\'s how I say things that matter. carefully.'],
        [BRAVE, 'I talk a lot when I care about something. consider yourself warned.'],
      ],
    },
    // A pat on the top of her head: affection, never the hair complaints.
    head: {
      face: SHY,
      lines: [
        'aww, a head pat! I’ll take it',
        [GIGGLE, 'pat pat. I feel like a very good employee'],
        [TOUCHED, 'a head pat? I didn’t know I needed this'],
        'head pats: the most underrated feature',
        [LOVE, 'okay, head pats are my weakness'],
        [GIGGLE, 'hehe, pat pat, I’m a happy puppy now'],
        [HOPEFUL, 'does this mean I did a good job?'],
        [PRETTY_PLEASE, 'one more? pretty please?'],
        'head pat received. morale: up 200%',
        [SMUG, 'yes, I know, I’m very pat-able'],
        [GRIN, 'pat pat! like a reward after a launch'],
        'aww, that’s the sweetest kind of feedback',
        [PLAYFUL, 'pat me like that and I’ll follow you around'],
        [SHY, 'careful, you’ll make me purr. I’m not a cat. probably.'],
        [GIGGLE, 'gentle! there’s a whole roadmap in there'],
        [LOVE, 'head pats > performance reviews'],
        'processing… processing… still me.',
        'head pat received. logging it.',
        'I’m a designer, not a golden retriever. but okay.',
        'that’s my head. I need that.',
        'are you done? or is there more?',
      ],
    },
    forehead: {
      face: WINK,
      lines: [
        [THINKING, 'this is prime thinking real estate.'],
        [SMUG, 'big brain energy. verified.'],
        [CONFUSED, 'is there something on my forehead?'],
        [BRAVE, 'all the best ideas start here.'],
        [GIGGLE, 'gentle. that’s the idea engine.'],
        [DRAMA_POUT, 'I was mid-thought actually.'],
        [HOPEFUL, 'tap it again. maybe inspiration loads.'],
        [WINK, 'that\'s where the product thinking happens. be careful.'],
        [GIGGLE, 'I was literally just having an idea. you interrupted it. it was a good one.'],
      ],
    },
    hair: {
      face: GRIN,
      lines: [
        [WINK, 'coconut oil is my competitive advantage'],
        'hair this smooth only comes from ignoring bad feedback',
        [SHY, 'you can touch, but only if you have good intentions'],
        'my hair has better flow than most product roadmaps',
        [WINK, 'hands off unless you’re offering a massage or promotion'],
        'every strand represents one survived scope creep',
        [DRAMA_POUT, 'I spent time on this. please.'],
        [SMUG, 'I know. it’s great hair.'],
        [TOUCHED, 'okay, that was actually gentle.'],
        [BRAVE, 'go ahead. I’ve accepted my fate.'],
        [PLAYFUL, 'it has a whole personality. like me.'],
        [DRAMA_POUT, 'I just fixed that.'],
        [GIGGLE, 'every time. it\'s always the hair.'],
        [CONFUSED, 'why is it always the hair. I need to understand this.'],
      ],
    },
    // The third touch of her hair in a row: she minds, nicely.
    hairAgain: {
      face: UNIMPRESSED,
      lines: [
        'great. now that’s one more oil session',
        [SAD, 'I can feel a knot forming. thanks.'],
        [GASP, 'stop! the comb is all the way in my room'],
        'fine, ruffle them. you’re oiling them later',
        'okay, you clearly don’t own a comb',
        [GASP, 'hey! I just fixed them in the mirror'],
        'that’s two touches. the knots are taking notes.',
      ],
    },
    // Fourth to sixth: properly angry, a little more each time.
    hairAngry0: {
      face: ANGRY,
      lines: [
        'ouch! stop pulling my hair, it hurts!',
        'hey! touching them again and again hurts, okay?',
        'I said they’ll tangle! and now it hurts too. hmph!',
        'ow! every pull is a new knot. stop it!',
        'excuse me?! that actually hurt',
      ],
    },
    hairAngry1: {
      face: ANGRY,
      lines: [
        'ouch! now they’re tangled AND my head hurts',
        'stop! do you know how much detangling hurts?!',
        'ow ow ow! these waves are not a stress ball!',
        'it hurts! and now I’ll be combing knots all night',
        'that’s the third pull! my scalp is filing a complaint',
      ],
    },
    hairAngry2: {
      face: ANGRY,
      lines: [
        'enough! it hurts, it’s tangled, and I’m angry. hmph!',
        'ouch! that’s it, I’m tying a bun. no more pulling',
        'it hurts! one more and I’m cutting them short! …kidding.',
        'ow! now I need a whole oil night to fix these knots',
        'stop! my hair hurts. not talking to you for 10 seconds.',
      ],
    },
    // After that she gives up being angry.
    hairCalm: {
      face: SHY,
      lines: [
        'okay fine, I can’t stay angry. they forgive you',
        [GIGGLE, 'hmph… they do look good messy though'],
        [PUPPY, 'truce? you bring the oil, I bring the comb'],
        [GIGGLE, 'okay, I was never really angry. maybe a little.'],
        [PUPPY, 'fine, you win. but next time, ask first'],
        [GIGGLE, 'angry mode lasted 6 seconds. a new record'],
        [BRAVE, 'it’s okay. they’ll untangle… someday'],
        [DOWNCAST, 'say sorry to my hair. it’s very sensitive'],
      ],
    },
    ear: {
      face: STARRY,
      lines: [
        [CONFUSED, 'ears are for listening. hint hint.'],
        [GIGGLE, 'I heard that. all of it.'],
        [SMUG, 'good news: my listening skills are excellent.'],
        [PLAYFUL, 'whisper something. I dare you.'],
        [SHY, 'okay that tickled a little.'],
        [THINKING, 'I absorb information through here. it’s a process.'],
        [WINK, 'everything goes through here first. quality filter.'],
      ],
    },
    chin: {
      face: GIGGLE,
      lines: [
        [THINKING, 'this is where I think. respect the chin.'],
        [SMUG, 'classic thinker pose. you get it.'],
        [GIGGLE, 'I didn’t expect that.'],
        [PLAYFUL, 'tilt it left. go on.'],
        [BRAVE, 'chin up. literally and figuratively.'],
        [DRAMA_POUT, 'that’s my dignity you’re touching.'],
        [WINK, 'this face was hand-crafted. treat it accordingly.'],
        [SMUG, 'classic. everyone goes for the chin eventually.'],
        [WINK, 'this is where I make my most questionable decisions. with confidence.'],
      ],
    },
    neck: {
      face: GIGGLE,
      lines: [
        [SHY, 'okay, personal space?'],
        [GIGGLE, 'that was unexpected.'],
        [CONFUSED, 'why the neck specifically.'],
        [SMUG, 'bold exploration. very bold.'],
        [DRAMA_POUT, 'I didn’t sign up for this.'],
        [PLAYFUL, 'you found the secret spot. congratulations.'],
        [BRAVE, 'fine. I’m fine. totally fine.'],
      ],
    },
    sweater: {
      face: GIGGLE,
      lines: [
        [GIGGLE, 'that’s a good sweater. I picked it myself.'],
        [SMUG, '100% cosy. 0% regrets.'],
        [TOUCHED, 'thank you for appreciating the fit.'],
        [PLAYFUL, 'soft, right? that’s the point.'],
        [LOVE, 'this sweater has seen things. good things.'],
        [SHY, 'I dress for the job I want. which is this.'],
        [BRAVE, 'comfort and style. I refuse to choose.'],
        [LOVE, 'this is my favourite sweater. it has survived three spy thriller marathons.'],
        [GIGGLE, 'I may have been dancing in this exact sweater earlier.'],
      ],
    },
    hello: {
      face: GRIN,
      lines: [
        'hi! you found the easter egg',
        'hello, keyboard friend!',
        'hehe, hi there!',
        [STARRY, 'accessibility win! hello!'],
        'tab, tab, enter… hi!',
        [LOVE, 'a keyboard user! my favourite'],
        'hi! thanks for exploring',
        'hello! I’m Deepika, nice to meet you',
        [WINK, 'hi! the case studies are just below'],
        'hey there! I build, measure and ship',
        [STARRY, 'welcome! make yourself at home'],
        'hi! hiring for product? let’s talk',
        [GRIN, 'hi! hope your day is going nicely'],
        [SMUG, 'hello! you look like someone with great taste'],
        'hey! grab a snack, stay a while',
        [STARRY, 'hi! you just made my day a little brighter'],
        'hello! no mouse needed, I like your style',
        [GRIN, 'hi! drink some water today, okay?'],
        [HOPEFUL, 'hi! I hope you find something you like here'],
        'hey, keyboard explorer! respect',
        [EXCITED, 'hello! you just made the mascot very happy'],
        [TOUCHED, 'that’s the nicest way anyone’s said hello.'],
        [PLAYFUL, 'hi! you found the hello button. gold star.'],
        [SMUG, 'you pressed enter. I’m impressed actually.'],
        [HOPEFUL, 'hello back. stay a while?'],
        [LOVE, 'okay this is my favourite interaction so far.'],
        [LOVE, 'hello from somewhere in India! welcome, wherever you\'re reading from.'],
        [EXCITED, 'hi! I cook, I dance, I build products. not always in that order.'],
        [GIGGLE, 'okay hi! forewarning: I will talk about food at some point.'],
        [HOPEFUL, 'hi! stay a little. there\'s a lot to find.'],
        [LOVE, 'hello! I genuinely hope today is going well for you.'],
      ],
    },
  };

  var TEASE = [
    {
      face: THINKING,
      lines: [
        'hey. that’s my hair.',
        'excuse me?',
        'interesting choice.',
        'I noticed that.',
        [SMUG, 'bold.'],
        'okay then.',
        '…hi.',
        'noted.',
        [PLAYFUL, 'we’re doing this.'],
        [DRAMA_POUT, 'sure, go ahead.'],
      ],
    },
    {
      face: SHY,
      lines: [
        'still going? okay.',
        'I’m not stopping you.',
        [UNIMPRESSED, 'fascinating behavior.'],
        [SMUG, 'you know I can see you, right?'],
        'this is a choice you’re making.',
        'at this point I’m curious too.',
        [TOUCHED, 'I respect the commitment.'],
        [BRAVE, 'keep going. see what happens.'],
        'my hair is not a toy. and yet.',
      ],
    },
    {
      face: STARRY,
      lines: [
        'OKAY I SAID WHAT I SAID.',
        'we are done here.',
        [SULK, 'I will remember this.'],
        [ANGRY, 'you absolute gremlin.'],
        'that’s it. that’s the tweet.',
        'I’m telling everyone.',
        [DRAMA_POUT, 'worth it? was it worth it?'],
      ],
    },
  ];

  // What she thinks about when the pointer rests on her without poking.
  var MUSINGS = {
    face: THINKING,
    lines: [
      'psst… you can tap me, I don’t bite',
      'hmm… what would the user do?',
      'currently prioritising snacks',
      'thinking in user stories…',
      'is this the MVP or the dream?',
      'what problem are we really solving?',
      'hmm… should I oil my hair tonight?',
      'wavy or straight today… wavy wins',
      'one more user interview, then a break',
      'writing a PRD in my head…',
      'who is this for, and why now?',
      'less, but better',
      'hmm, what would delight them?',
      'if it doesn’t earn a place, it doesn’t ship',
      'is the user still in the room?',
      'built it, measured it… now, does it deserve to exist?',
      'hmm, which metric actually matters here?',
      'working MVP beats a pretty slide',
      'hmm… what can we cut and still delight?',
      'thinking about my next hair oil night',
      'are these earrings too much? never.',
      'roadmap, but make it realistic',
      'psst… the case studies are worth a read',
      'hmm, is that a problem or just a wish?',
      'say no to ten things, yes to one',
      'what did the last user interview tell us?',
      'quiet focus mode: on',
      'my love language is a clean backlog',
      'if a feature ships and no one uses it… hmm',
      'scope creep? not on my watch',
      'stakeholder says “quick change”. it never is',
      'my cursor senses are tingling',
      'hmm… snack now or snack later? now.',
      'did I drink water today? …let’s say yes',
      'one more episode? said that three episodes ago',
      'hmm, is it Friday yet?',
      'my to-do list is just vibes at this point',
      'thinking of a reply… 3 business days later',
      'brb, overthinking a text I sent yesterday',
      'hmm, nap or productivity? why not both?',
      '5 minutes of scrolling. it’s been an hour.',
      'what was I doing? …oh, right. nothing.',
      'hmm, is it too early for dinner?',
      'mood: cosy blanket and a good playlist',
      'should I clean my desk? tomorrow. definitely.',
      'hmm, did I save that file? ctrl+s, just in case',
      'counting down to the weekend…',
      'psst… are you also avoiding something right now?',
      'hmm, my phone is at 12%. this is fine.',
      'gentle reminder: you’re doing great',
      'thinking about that one embarrassing thing from 2015',
      'hmm, what if I just… took a little break?',
      'my brain has 37 tabs open and music playing',
      'psst… stretch your shoulders. yes, you.',
      'hmm, good ideas always arrive in the shower',
      'dreaming of a day with zero notifications',
      'what if the onboarding is the product?',
      [CONFUSED, 'why does every app want my notifications?'],
      'a good PRD answers questions before they’re asked',
      [SMUG, 'I can spot a dark pattern from three screens away'],
      'hmm, what would my grandma find confusing here?',
      [LOVE, 'a perfectly aligned button. chef’s kiss'],
      'the user doesn’t care how hard it was to build',
      [SLEEPY, 'one more sprint, then a real holiday. promise.'],
      'if it needs a tooltip, maybe it needs a redesign',
      [PLAYFUL, 'secret: I still say “Jetpack Compose” in a superhero voice'],
      'Kotlin brain and product heart. weird combo, works great',
      [EXCITED, 'new job, new problems to fall in love with'],
      'Parse AI days: prototype fast, learn faster',
      [CONFUSED, 'how do people decide without data? or with too much?'],
      'a feature request is a symptom. what’s the illness?',
      [HOPEFUL, 'maybe today someone reads the whole case study'],
      'good design is invisible. bad design files tickets',
      [SMUG, 'my Figma layers are named. all of them. yes, really.'],
      'what if we asked users before the sprint, not after?',
      [PUPPY, 'psst… my writing section is lonely'],
      'empathy, then pixels, then code. that order.',
      [SAD, 'a beautiful feature with zero adoption… pain'],
      'every “quick fix” has a sequel',
      [GIGGLE, 'I talk to my rubber duck. it gives great feedback'],
      'the best meetings end early',
      [LOVE, 'nothing beats a user saying “oh, that’s nice”'],
      'roadmaps are promises. I keep mine small and real',
      [CONFUSED, 'why is “simple” always the hardest thing to build?'],
      'hmm… is this solving a problem or decorating one?',
      [SMUG, 'I read the release notes. all of them. for fun.'],
      [LOVE, 'hmm… is it weird that I love a clean Figma file?'],
      [CONFUSED, 'why do meetings about saving time take an hour?'],
      [SLEEPY, 'chai first, opinions later'],
      [SMUG, 'pretty sure good UX is just empathy with a grid'],
      'what would this look like for a first-time user?',
      'the best feature is sometimes the one we don’t build',
      [EXCITED, 'ooh, what if onboarding was actually fun?'],
      'hmm… does this button explain itself?',
      [CONFUSED, 'who named this setting? and why?'],
      'note to self: talk to users, not about them',
      [PUPPY, 'psst… have you seen the case studies yet?'],
      'hmm, is this a feature or a workaround in disguise?',
      [PLAYFUL, 'secret: I rename my Figma layers. all of them.'],
      'thinking about the empty state nobody designed',
      [SAD, 'a feature shipped and nobody noticed… it happens'],
      'hmm, what does success look like in a week?',
      [SMUG, 'Ctrl+Z is my favourite feature. no contest'],
      'one clear sentence beats a ten-slide deck',
      [LOVE, 'a user said “that was easy”. best day ever'],
      'hmm, should dark mode be the default? discuss.',
      [SLEEPY, 'my brain at 4pm: buffering…'],
      'what’s the smallest thing we could ship to learn this?',
      [CONFUSED, 'why is the loading spinner always so confident?'],
      [EXCITED, 'new notebook, new ideas, who dis'],
      'if users keep asking, the UI is answering badly',
      'hmm… am I the main character? asking for a friend',
      [WINK, 'you’ve been here a while. I like that about you'],
      'whether dark mode counts as a personality',
      [SHY, 'don’t mind me, just being quietly impressive'],
      'what if the error message was actually kind?',
      [LOVE, 'a good brief is a love letter to the user'],
      'hmm… would I hire me? yes. immediately.',
      [PLAYFUL, 'my Figma file has more layers than my feelings'],
      'the best feature I ever killed: a whole checkout step',
      [WINK, 'you’re still here. that’s very good for my ego'],
      'hmm, what’s the job-to-be-done of a nap?',
      [GIGGLE, 'I once wrote a PRD for my morning routine'],
      'thinking about the user who never reads the tooltip',
      [SMUG, 'my commit messages are actual sentences. you’re welcome'],
      'what if we shipped delight before the feature?',
      [SHY, 'hypothetically… what do you think of me so far?'],
      [SMUG, 'okay but are you judging my work or judging me? both is fine'],
      [SHY, 'I can feel you reading this. hi.'],
      [CONFUSED, 'genuine question: why are you hovering here'],
      [BRAVE, 'I have opinions. many. ask me something.'],
      'this is the part where you scroll down. I’ll wait.',
      [DRAMA_POUT, 'do you hover over all portfolios or am I special'],
      'I’m not staring. you’re staring.',
      'the case studies are literally right there. go on.',
      'I designed that button you’re about to click. you’re welcome.',
      [TOUCHED, 'nobody ever reads this part. yet here you are.'],
      'I know what you’re thinking. go look at the work.',
      [SMUG, 'hover longer, I dare you'],
      [LOVE, 'at this point we’re basically friends'],
      [HOPEFUL, 'okay what do you actually want to know'],
      [PLAYFUL, 'some people scroll. some people poke. which one are you?'],
      [SHY, 'okay full disclosure: I\'m much friendlier in real life. this is my nervous face.'],
      [GIGGLE, 'I make really good aloo paratha. just so you know.'],
      [LOVE, 'dal makhani, chana masala, paneer butter masala — I could go on. and on.'],
      [PLAYFUL, 'I have a whole spy thriller watchlist. ranked. with notes.'],
      [EXCITED, 'if you like spy thrillers too we are already best friends.'],
      [PLAYFUL, 'I literally dance while waiting for builds to finish.'],
      [SHY, 'the dancing is… not always optional. it just happens.'],
      [SMUG, 'my biryani (veg obviously) would change your life. no pressure.'],
      [GIGGLE, 'I have strong opinions about spy thriller plot twists. very strong.'],
      [TOUCHED, 'I promise I\'m the kind of person who remembers your coffee order.'],
      [HOPEFUL, 'somewhere between the work and the mascot is the actual me. stay long enough to find out.'],
      [LOVE, 'I cook when I\'m happy. I cook when I\'m stressed. there\'s always food.'],
      [PLAYFUL, 'light theme = morning Deepika. dark theme = 2am Deepika. both are valid.'],
      [SHY, 'I talk to plants. the plants seem fine with it.'],
      [GIGGLE, 'the case studies are good but have you tried my rajma chawal.'],
      [EXCITED, 'okay but Tinker Tailor Soldier Spy. THAT scene. you know the one.'],
      [BRAVE, 'I will watch any spy movie at any time. this is not negotiable.'],
      [SMUG, 'I danced exactly once today already. it was before 9am.'],
      [TOUCHED, 'if you\'re from somewhere far away — hi! I\'m delighted you\'re here.'],
      [LOVE, 'Indian vegetarian food has 1000 more options than you think. I\'m the proof.'],
      [HOPEFUL, 'I\'d love to know where you\'re reading this from.'],
      [GIGGLE, 'dark theme at midnight hits different. you know it does.'],
      [PLAYFUL, 'I have a whole playlist for coding. it\'s mostly film scores. spy film scores.'],
      [SHY, 'okay I may have danced a little just now. while you were reading.'],
      [SMUG, 'light theme before noon. dark theme after. I have a system.'],
      [CONFUSED, 'wait are you actually reading all of this or just vibing here'],
      [SMUG, 'you paused. I noticed. interesting.'],
      [SHY, 'okay you\'ve been here a while. I like you already.'],
      [GIGGLE, 'no pressure but I think you\'re going to like the case studies'],
      [PLAYFUL, 'go on then. scroll. I\'ll be here.'],
      [LOVE, 'you found the quiet part of the page. this is where the real ones end up.'],
      [EXCITED, 'ooh you\'re still here. excellent taste.'],
      [DRAMA_POUT, 'everyone else just scrolled past. not you though.'],
      [WINK, 'I have a feeling about you. good feeling. carry on.'],
      [TOUCHED, 'thank you for actually looking. genuinely.'],
      [CONFUSED, 'are you deciding something? take your time. I\'m not going anywhere.'],
      [HOPEFUL, 'if you like what you see — the contact form is right there. just saying.'],
      [PLAYFUL, 'I saw you hover over that button. go on. click it.'],
      [SMUG, 'you have good taste in portfolios. scientifically proven just now.'],
      [SHY, 'I get a little nervous when people read this closely. in a good way.'],
      [GIGGLE, 'okay at this point I\'m going to assume we\'re friends.'],
      [BRAVE, 'whatever you\'re looking for — I think it might be here.'],
      [LOVE, 'hi. I\'m glad you stayed.'],
      [WINK, 'tell me honestly: did the mascot make you stay longer? it\'s fine either way.'],
      [DRAMA_POUT, 'I put a lot into this. I hope you can tell.'],
      [CONFUSED, 'you read slowly. I mean that as a compliment.'],
      [SMUG, 'you\'re the kind of person who reads the fine print. I can tell.'],
      [WINK, 'I noticed you went back and re-read something. good instinct.'],
      [THINKING, 'what are you looking for? I genuinely want to know.'],
      [PLAYFUL, 'you hover differently than most people. it\'s a whole vibe.'],
      [SHY, 'I don\'t know who you are yet but I already think you\'re interesting.'],
      [CONFUSED, 'are you here for the work or for the mascot. be honest.'],
      [DRAMA_POUT, 'I had a whole speech prepared. then you scrolled past it.'],
      [GIGGLE, 'I cannot explain why I have opinions about typefaces but I do.'],
      [PLAYFUL, 'somewhere in a parallel universe I\'m a spy. I think about this a lot.'],
      [SMUG, 'I once reorganised my bookmarks for fun. I stand by it.'],
      [GIGGLE, 'I talk to myself when I work. the mascot is basically that.'],
      [DRAMA_POUT, 'I had three different ideas while you were reading that sentence.'],
      [CONFUSED, 'my brain runs approximately six tabs at once. this is one of them.'],
      [PLAYFUL, 'I will make a framework out of anything. it\'s a gift and a curse.'],
      [LOVE, 'I really hope this portfolio feels like meeting a person, not reading a CV.'],
      [TOUCHED, 'if you got this far — thank you. I mean it more than this tiny speech bubble can hold.'],
      [HOPEFUL, 'I built this for people exactly like you. whoever you are.'],
      [SHY, 'I put a little piece of myself in every pixel here. I hope it shows.'],
      [LOVE, 'you being here makes the whole thing worth it. genuinely.'],
      [TOUCHED, 'this is the most honest version of me I know how to make.'],
      [HOPEFUL, 'I hope something here makes you want to reach out.'],
      [THINKING, 'I think in user flows even when I\'m cooking. it\'s fine.'],
      [BRAVE, 'I\'ve shipped things that scared me. those are always the best ones.'],
      [SMUG, 'I write PRDs the way other people write love letters. carefully.'],
      [THINKING, 'every product decision is just a bet. I make thoughtful bets.'],
      [WINK, 'I ask "but why" until someone gives me a real answer.'],
      [BRAVE, 'I\'ve sat in rooms where nobody agreed with me. I\'ve been right.'],
      [SMUG, 'I\'ve turned a user complaint into a roadmap item in under ten minutes.'],
      [SLEEPY, 'this hour has a different quality to it. I notice things more.'],
      [WINK, 'some of my best ideas have come at the exact wrong time of night.'],
      [SHY, 'if you\'re up late reading portfolios — hi. same energy.'],
      [GIGGLE, 'morning people and I have a complicated relationship.'],
      [LOVE, 'there\'s something nice about reading quietly. I\'m glad you\'re here for it.'],
      [LOVE, 'dal tadka on a cold day. that\'s it. that\'s the whole thought.'],
      [GIGGLE, 'I choreograph things in my head while in meetings. the meetings are fine.'],
      [PLAYFUL, 'spy thriller logic: trust nobody, verify everything. also good PM advice.'],
      [LOVE, 'there\'s a version of me that just cooks all day and watches spy films. she\'s thriving.'],
      [GIGGLE, 'I will recommend a spy thriller to anyone who stands still long enough.'],
      [SHY, 'I dance when I think nobody\'s watching. sometimes when they are.'],
      [WINK, 'be honest. you clicked somewhere just to see what I\'d say.'],
      [SMUG, 'I know you\'re reading this and not the case studies. it\'s fine. I\'m flattered.'],
      [PLAYFUL, 'the work is very good. the mascot is also very good. why choose.'],
      [CONFUSED, 'genuine question: what were you expecting when you came here.'],
      [GIGGLE, 'you found the interactive bits before you found the CV. I respect that.'],
      [DRAMA_POUT, 'the case studies are right there. and yet. here we are.'],
      [WINK, 'I designed a whole portfolio and you\'re poking the mascot. I love this.'],
      [SMUG, 'you have now spent more time with me than with the actual work. noted.'],
      [SHY, 'I didn\'t think anyone would find this part. and yet here you are. hi.'],
      [CONFUSED, 'are you exploring or are you procrastinating. I\'m not judging. maybe a little.'],
      [PLAYFUL, 'most people scroll straight to the work. you\'re not most people. I noticed.'],
      [GIGGLE, 'every click tells me something about you. this one was very telling.'],
      [WINK, 'I put easter eggs in here. this might be one of them. might.'],
      [DRAMA_POUT, 'I have a whole portfolio. a WHOLE one. and you\'re here. poking things.'],
      [LOVE, 'honestly? I\'m glad you\'re here and not just skimming. stay weird.'],
      [SMUG, 'you clicked that on purpose. don\'t pretend you didn\'t.'],
      [CONFUSED, 'I genuinely cannot tell if you\'re researching me or avoiding something else.'],
      [PLAYFUL, 'this is not the most efficient way to review a portfolio. I love it though.'],
      [SHY, 'you found the fun part first. that actually tells me a lot about you.'],
      [GIGGLE, 'recruiter or curious human? either way — welcome. pull up a chair.'],
      [WINK, 'I see you doing the thing where you explore before committing. good instinct.'],
      [SMUG, 'you and I both know you\'re going to look at the work eventually. take your time.'],
      [DRAMA_POUT, 'I spent weeks on those case studies. WEEKS. just so you know.'],
      [CONFUSED, 'is this how you read all portfolios or is this a me thing.'],
      [PLAYFUL, 'the mascot has your attention. the portfolio has your next ten minutes. deal?'],
      [LOVE, 'you\'re curious. I love curious people. we\'re going to get along.'],
      [GIGGLE, 'I cannot tell if you\'re testing me or just having fun. the answer can be both.'],
      [WINK, 'every person who finds this corner of the page gets a secret gold star. congrats.'],
      [SHY, 'I made this as an excuse to be a bit weird professionally. is it working.'],
      [SMUG, 'you have officially spent longer on the mascot than the average recruiter spends on a CV.'],
    ],
  };

  // Measured on the centre frame, as fractions of the box: the top of her
  // head at y .06, the crown down to the hairline at y .20, eyes at y
  // .36–.44, the nose tip at (.555, .47), the mouth at y .51, the face centred
  // on .535, the ears and earrings at x .20–.315 and .72–.79 between y .36 and
  // .53, the turtleneck at x .40–.66 from y .58 to .70.
  //
  // The edges of her face (skin, with the bangs over the forehead counted as
  // forehead), [y, left, right]: outside them, beside the face, is her long
  // hair. Hair is only that, the curtains down her sides; the crown is her
  // head, and a touch there is a pat, not a pull. Lumping the crown and the
  // top of the forehead in with hair made a pat on the head set off the
  // tangled-hair lines and, kept up, the angry ones.
  var FACE_EDGE = [
    [0.2, 0.37, 0.69], [0.26, 0.36, 0.7], [0.3, 0.345, 0.715], [0.34, 0.32, 0.73],
    [0.46, 0.315, 0.755], [0.5, 0.34, 0.71], [0.545, 0.375, 0.68],
  ];

  // Below the chin, the two curtains of hair over the sweater, measured off
  // the centre frame: [y, left curtain from, to, right curtain from, to]. The
  // left one falls in front of her shoulder, with the sleeve showing outside
  // it from y .76; the right one is a narrow strip at the edge.
  var HAIR_BELOW = [
    [0.545, 0.11, 0.4, 0.68, 0.88], [0.6, 0.11, 0.4, 0.74, 0.9], [0.65, 0.12, 0.38, 0.75, 0.91],
    [0.72, 0.08, 0.37, 0.8, 0.93], [0.76, 0.15, 0.38, 0.86, 0.94], [0.8, 0.16, 0.39, 0.87, 0.95],
    [1, 0.16, 0.37, 0.88, 0.95],
  ];

  function hairBelow(y) {
    for (var i = 1; i < HAIR_BELOW.length; i += 1) {
      var a = HAIR_BELOW[i - 1];
      var b = HAIR_BELOW[i];
      if (y <= b[0]) {
        var k = Math.max(0, (y - a[0]) / (b[0] - a[0]));
        return [1, 2, 3, 4].map(function (j) { return a[j] + (b[j] - a[j]) * k; });
      }
    }
    return HAIR_BELOW[HAIR_BELOW.length - 1].slice(1);
  }

  function faceEdge(y) {
    for (var i = 1; i < FACE_EDGE.length; i += 1) {
      var a = FACE_EDGE[i - 1];
      var b = FACE_EDGE[i];
      if (y <= b[0]) {
        var k = (y - a[0]) / (b[0] - a[0]);
        return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
      }
    }
    return [FACE_EDGE[FACE_EDGE.length - 1][1], FACE_EDGE[FACE_EDGE.length - 1][2]];
  }

  function spotAt(e) {
    if (!e || typeof e.clientX !== 'number' || (e.clientX === 0 && e.clientY === 0)) return 'hello';
    var rect = el.getBoundingClientRect();
    // Measured facing front; turned, her face sits a little elsewhere.
    var off = FACE_OFFSET[body.key.indexOf('look:') === 0 ? +body.key.slice(5) : CENTRE] || [0, 0];
    var x = (e.clientX - rect.left) / rect.width - off[0] / 100;
    var y = (e.clientY - rect.top) / rect.height - off[1] / 100;
    var fx = x - 0.535;
    if (y > 0.545) {
      if (y < 0.58 && x > 0.36 && x < 0.72) return 'chin';
      if (y < 0.7 && x > 0.4 && x < 0.66) return 'neck';
      // Her hair falls over the sweater in two curtains; around and between
      // them, the shoulders and sleeves at the outer corners included, is
      // sweater. A plain "outer 40% is hair" took the corners of the sweater
      // for hair.
      var curtain = hairBelow(y);
      if ((x > curtain[0] && x < curtain[1]) || (x > curtain[2] && x < curtain[3])) return 'hair';
      return 'sweater';
    }
    if (y > 0.36 && y < 0.53 && ((x > 0.2 && x < 0.315) || (x > 0.72 && x < 0.79))) return 'ear';
    // Above the hairline: the top of her head, except at the far sides,
    // where it is already the hair falling away.
    if (y < 0.2) return x > 0.29 && x < 0.77 ? 'head' : 'hair';
    var edge = faceEdge(y);
    if (x < edge[0] - 0.015 || x > edge[1] + 0.015) return 'hair';
    if (y < 0.345) return 'forehead';
    if (y < 0.445) return Math.abs(fx) < 0.05 ? 'nose' : 'eye';
    if (y < 0.495) return Math.abs(x - 0.555) < 0.045 ? 'nose' : 'cheek';
    return Math.abs(fx) < 0.09 ? 'mouth' : 'cheek';
  }

  // Each list is dealt like a shuffled deck: every line once before any comes
  // round again, and the deck is remembered across visits, so she does not
  // repeat herself to someone who comes back.
  var SAID_KEY = 'mascot-said';
  var said = {};
  try {
    said = JSON.parse(localStorage.getItem(SAID_KEY)) || {};
  } catch (err) {
    said = {};
  }
  var recentLines = [];
  var RECENT_MAX = 5;

  function pickLine(key, step) {
    var text = function (line) {
      return typeof line === 'string' ? line : line[1];
    };
    var used = said[key] || [];
    var options = step.lines.filter(function (line) {
      return used.indexOf(text(line)) < 0 && recentLines.indexOf(text(line)) < 0;
    });
    if (!options.length) {
      used = [];
      options = step.lines.filter(function (line) {
        return recentLines.indexOf(text(line)) < 0;
      });
      if (!options.length) options = step.lines.slice();
    }
    var line = options[Math.floor(Math.random() * options.length)];
    recentLines.push(text(line));
    if (recentLines.length > RECENT_MAX) recentLines.shift();
    used.push(recentLines[recentLines.length - 1] || '');
    said[key] = used;
    try {
      localStorage.setItem(SAID_KEY, JSON.stringify(said));
    } catch (err) {
      // Private mode: she just forgets between visits.
    }
    return { face: typeof line === 'string' ? step.face : line[0], text: recentLines[recentLines.length - 1] || '' };
  }

  // Thoughts that depend on the visitor's own clock: the hour, and whether it
  // is the weekend. Now and then one of these replaces a general thought, so
  // what she says shifts with the time of day and is harder to predict.
  var TIMELY = {
    morning: {
      face: GRIN,
      lines: [
        'good morning! did you have chai yet? I did. twice.',
        [SLEEPY, 'mornings: my brain is still loading'],
        'fresh morning, fresh backlog, fresh optimism',
        [SMUG, 'reading portfolios before 10am? very productive'],
        [SLEEPY, 'shh, my coffee hasn’t reached my eyes yet'],
        'morning standup energy: activated',
        [EXCITED, 'early visitor! you get the first fun fact'],
        'mornings are for deep work. and snacks.',
        [SHY, 'you caught me before I’m fully awake. bold.'],
        'morning people and I have a complicated relationship',
        [WINK, 'early bird gets the best case studies'],
      ],
    },
    afternoon: {
      face: THINKING,
      lines: [
        [SLEEPY, 'post-lunch slump hitting hard…'],
        'afternoon: peak meeting hours. stay strong',
        [CONFUSED, 'how is it only 3pm?'],
        'the 4pm chai is a sacred ritual',
        [SMUG, 'lunch break portfolio scroll? I respect it'],
        'afternoon brain: half roadmap, half samosa',
        [PUPPY, 'is it snack o’clock yet? please say yes'],
        [WINK, 'afternoon visitor: the most underrated kind'],
        '3pm thoughts: what if I just redesigned everything',
        [SHY, 'you came by right when I needed the company'],
      ],
    },
    evening: {
      face: SHY,
      lines: [
        'evening already? where did the day go?',
        [GRIN, 'golden hour, golden ideas'],
        'wrapping up the day with a little portfolio browsing?',
        [SLEEPY, 'evening me: thinking about dinner, mostly'],
        [HOPEFUL, 'end of the day, and you chose to visit me'],
        'sunset mode: calm mind, open tabs',
        [WINK, 'evening light and good portfolios go together'],
        [SHY, 'this time of day makes everything feel a bit softer'],
        'winding down, but not before you read one case study',
      ],
    },
    night: {
      face: SLEEPY,
      lines: [
        'up this late? me too. let’s not tell anyone',
        [SMUG, 'night owls make the best product decisions. allegedly'],
        'midnight ideas hit different',
        [CONFUSED, 'why do the best ideas come when I should be asleep?'],
        [PUPPY, 'drink some water and sleep soon, okay?'],
        'late night scroll? dark mode is on your side',
        [SLEEPY, '*yawn* …I’m awake. I’m always awake.'],
        [LOVE, 'a night-time visitor! cosy.'],
        [SHY, 'it’s late. this feels almost secret.'],
        'night-time visitors feel like finding a hidden level',
        [WINK, 'the best decisions are made after midnight. allegedly'],
      ],
    },
    weekend: {
      face: GIGGLE,
      lines: [
        'reading portfolios on a weekend? dedicated.',
        [SMUG, 'weekend me: zero meetings, full brain'],
        [PLAYFUL, 'shh, it’s the weekend, no Jira allowed'],
        'weekend plan: hair oil, a long nap, maybe a side project',
        [EXCITED, 'weekend visitor! you get bonus cuteness'],
        [SLEEPY, 'weekends are for sleeping in. I’m doing it right now'],
        [SHY, 'you chose a portfolio over a nap. I’m honoured'],
        'weekends are for the people who actually read about me',
        [WINK, 'bonus weekend message: you have excellent taste'],
      ],
    },
  };

  function timeKey() {
    var d = new Date();
    var day = d.getDay();
    if ((day === 0 || day === 6) && Math.random() < 0.5) return 'weekend';
    var h = d.getHours();
    return h >= 5 && h < 12 ? 'morning' : h < 17 ? 'afternoon' : h < 21 ? 'evening' : 'night';
  }

  // A general thought, or about one time in four, one for the hour.
  function pickThought(key, step) {
    if (Math.random() < 0.25) {
      var k = timeKey();
      return pickLine('time:' + k, TIMELY[k]);
    }
    return pickLine(key, step);
  }

  // Long enough to read at an easy pace, never so long she seems stuck.
  function holdFor(text) {
    return Math.min(4800, 2200 + text.length * 45);
  }

  // Little moments: a run of faces with a body move, a small effect and a
  // line, so a tap is never quite predictable. The sheets only hold eighteen
  // faces; it is the sequence, the move and the effect that make each one
  // its own expression. Dealt like the lines, every one before any repeats.
  // steps: [face, ms]; move: a class on her box (see .is-m-* in atelier.css).
  var MOMENTS = [
    { id: 'hum', steps: [[GIGGLE, 900], [BLINK, 900], [GIGGLE, 700]], move: 'dance', fx: 'note', line: 'la la la… don’t mind me' },
    { id: 'aha', steps: [[THINKING, 1000], [GASP, 260], [EXCITED, 1300]], move: 'hop', fx: 'bulb', at: 1000, line: 'ooh! I just had an idea' },
    { id: 'sneeze', steps: [[GASP, 420], [GASP, 380], [BLINK, 260], [GIGGLE, 1100]], move: 'sneeze', at: 800, sayAt: 700, line: 'a-a-achoo! …excuse me' },
    { id: 'shy', steps: [[SHY, 2400]], move: 'tilt', fx: 'heart', blush: true, line: 'stop it, you’re making me blush' },
    { id: 'dizzy', steps: [[GASP, 500], [BLINK, 500], [GIGGLE, 1000]], move: 'dizzy', fx: 'spark', line: 'whee! the page is spinning' },
    { id: 'sleepy', steps: [[SLEEPY, 1700], [GASP, 500], [GRIN, 900]], move: 'doze', fx: 'zzz', sayAt: 1700, line: 'huh? no no, I’m awake!' },
    { id: 'confused', steps: [[THINKING, 1300], [CONFUSED, 1100]], move: 'tilt', fx: 'ask', line: 'wait… what were we doing?' },
    { id: 'proud', steps: [[SMUG, 1600]], move: 'bounce', fx: 'spark', line: 'nailed it, as usual' },
    { id: 'secret', steps: [[WINK, 900], [SHY, 1200]], move: 'lean', blush: true, line: 'psst… I like you already' },
    { id: 'judging', steps: [[UNIMPRESSED, 1300], [SMUG, 1000]], move: 'shake', line: 'hmm. I’ll allow it' },
    { id: 'tickled', steps: [[GIGGLE, 700], [BLINK, 200], [GIGGLE, 900]], move: 'squish', line: 'hehe, that tickles!' },
    { id: 'nervous', steps: [[GASP, 700], [SHY, 1300]], move: 'shiver', fx: 'sweat', line: 'uh oh… was that a bug?' },
    { id: 'aww', steps: [[SHY, 900], [LOVE, 1300]], move: 'hop', fx: 'heart', blush: true, line: 'aww, you’re sweet' },
    { id: 'startled', steps: [[GASP, 900], [GIGGLE, 1000]], move: 'jump', fx: 'bang', line: 'eep! you scared me' },
    { id: 'agree', steps: [[GRIN, 1500]], move: 'nod', line: 'yep, yep, totally agree' },
    { id: 'cool', steps: [[SMUG, 1500]], move: 'tilt', fx: 'spark', line: 'too cool for a bug report' },
    { id: 'yawn', steps: [[SLEEPY, 1300], [BLINK, 700], [GRIN, 600]], move: 'stretch', fx: 'zzz', line: '*yawn*… long design review' },
    { id: 'cheer', steps: [[EXCITED, 800], [LAUGH, 800], [GRIN, 600]], move: 'bounce', fx: 'note', line: 'woohoo! you found me!' },
    { id: 'pout', steps: [[UNIMPRESSED, 1000], [PUPPY, 1200]], move: 'shake', line: 'hmph. fine. one more boop' },
    { id: 'calc', steps: [[THINKING, 1400], [SMUG, 900]], move: 'dance', fx: 'ask', line: 'calculating cuteness… 100%' },
    { id: 'peek', steps: [[BLINK, 900], [WINK, 1000]], move: 'lean', fx: 'heart', line: 'peekaboo!' },
    { id: 'wow', steps: [[GASP, 900], [EXCITED, 1100]], move: 'jump', fx: 'spark', line: 'whoa, you have great taste' },
    { id: 'smitten', steps: [[LOVE, 1800], [SHY, 900]], move: 'tilt', fx: 'heart', blush: true, line: 'okay, I think I have a tiny crush on this page' },
    { id: 'lol', steps: [[LAUGH, 1300], [GIGGLE, 800]], move: 'squish', fx: 'note', line: 'hahaha… wait, what was funny?' },
    { id: 'blep', steps: [[PLAYFUL, 1500]], move: 'nod', line: 'blep! very professional, I know' },
    { id: 'sulk', steps: [[SAD, 1200], [PUPPY, 1100], [GRIN, 800]], move: 'tilt', line: 'nobody read my case studies… kidding, you will' },
    { id: 'please', steps: [[PUPPY, 1600], [SHY, 800]], move: 'lean', blush: true, line: 'pretty please read one case study?' },
    { id: 'lost', steps: [[CONFUSED, 1400], [GIGGLE, 800]], move: 'shake', fx: 'ask', line: 'wait, which tab was I on?' },
    // The emotional ones: a little guilt trip, played for cute.
    { id: 'plead', steps: [[PLEAD, 1700], [HOPEFUL, 1000]], move: 'lean', blush: true, line: 'read just one case study? for me?' },
    { id: 'drama', steps: [[DOWNCAST, 1000], [DRAMA_POUT, 1300], [BRAVE, 1200]], move: 'shiver', line: 'nobody says hi to me anymore… it’s fine. I’m fine.' },
    { id: 'guilt', steps: [[GUILT, 1500], [SULK, 1100]], move: 'tilt', line: 'oh, so you’re just going to scroll past me? okay.' },
    { id: 'pretty', steps: [[PRETTY_PLEASE, 1700]], move: 'bounce', fx: 'heart', blush: true, line: 'pretty pretty please stay a little longer?' },
    { id: 'touched', steps: [[DOWNCAST, 900], [TOUCHED, 1600]], move: 'hop', fx: 'heart', line: 'you tapped me so gently… my heart just melted' },
    { id: 'brave', steps: [[SULK, 1100], [BRAVE, 1500]], move: 'tilt', line: 'no, go ahead, ignore the cute girl. totally fine' },
  ];

  // Cute guilt trips: a face from the third sheet and a line to match.
  var EMOTIONAL = {
    face: PLEAD,
    lines: [
      'wait… you’re leaving? already?',
      [DOWNCAST, 'you didn’t even read my case studies…'],
      [BRAVE, 'it’s okay. I’ll just be here. alone. smiling.'],
      [GUILT, 'leaving without saying bye? bold.'],
      [SULK, 'fine. go. I didn’t want a visitor anyway. (I did.)'],
      [PRETTY_PLEASE, 'one more scroll? pretty please?'],
      [DRAMA_POUT, 'nooo, don’t go, I had more fun facts!'],
      'I made this whole portfolio for you… okay, for recruiters, but still',
      [HOPEFUL, 'if you stay, I’ll show you my best project'],
      [GUILT, 'you’ll come back, right? …right?'],
      [DOWNCAST, 'my metrics say you’re about to bounce… please don’t'],
      [BRAVE, 'bye! don’t worry about me. I’ll survive. probably.'],
      [PLEAD, 'just tell me one thing you liked, then you can go'],
      [SULK, 'and here I was, thinking we had something'],
      [PLEAD, 'the case studies will miss you. I’ll miss you more'],
      [DOWNCAST, 'you didn’t even wave goodbye…'],
      [HOPEFUL, 'bookmark me? so you can come back?'],
      [BRAVE, 'go, go. I’ll be fine. I have my earrings.'],
      [PLEAD, 'wait… did my earrings not win you over?'],
      'I refreshed my work for you… not that you’d know',
      [SULK, 'leaving already? we were just getting to the good part'],
      [HOPEFUL, 'come back when you have fifteen minutes. I’ll be here'],
      [DRAMA_POUT, 'you didn’t even poke my nose. not once.'],
      [DRAMA_POUT, 'you left. I\'m not upset. I\'m just… noting it.'],
      [PLEAD, 'come back whenever. the portfolio will be here. so will I.'],
      [SULK, 'other tab had better content? I doubt it strongly.'],
      [HOPEFUL, 'I\'ll be here. whenever you\'re ready.'],
      [DRAMA_POUT, 'you left mid-scroll. I had things to show you.'],
      [PLEAD, 'come back. I\'ll behave. probably.'],
      [SULK, 'I\'m not dramatic. I just notice when people leave.'],
      [HOPEFUL, 'whenever you\'re back — the portfolio will be exactly where you left it.'],
      [TOUCHED, 'I hope wherever you went, it was worth it. come back after.'],
    ],
  };

  var HAPPY_RETURN = {
    face: TOUCHED,
    lines: [
      'you came back! my whole day just got better',
      [TOUCHED, 'I knew you’d return. I just knew it'],
      [HOPEFUL, 'back so soon? does that mean you liked it?'],
      [PRETTY_PLEASE, 'yay! you’re back! stay this time?'],
      'okay, I missed you. a normal amount. a lot.',
      'you came back for me, didn’t you? admit it',
    ],
  };

  // More words for each moment, beside its own line (see playMoment).
  var MOMENT_LINES = {
    hum: ['♪ shipping features, la la la ♪', 'humming my favourite song. badly.', '♪ do do do… roadmap… do do ♪'],
    aha: ['wait wait wait… I’ve got it!', 'eureka! okay, small eureka', 'idea! writing it down before it escapes'],
    sneeze: ['achoo! sorry, allergic to scope creep', 'a-a-achoo! bless me, I guess', 'achoo! that was a big one'],
    shy: ['eep, why is my face warm?', 'don’t look at me like that, I’ll blush', 'hehe, okay, I’m a little flustered'],
    dizzy: ['wheee… which way is up?', 'too many tabs, my head is spinning', 'okay, the room is doing a little dance'],
    sleepy: ['I was just testing my eyelids', 'not asleep! just… loading', 'mm? yes, I’m listening. totally.'],
    confused: ['hold on, what’s the question again?', 'I had a thought and it left', 'wait, did I already say that?'],
    proud: ['did you see that? flawless', 'pat on my own back, thank you', 'that went better than planned'],
    secret: ['psst… you’re my favourite visitor today', 'secret: I rehearse my pitch in the mirror', 'between us? I love this page too'],
    judging: ['hmm. interesting choice.', 'I see you. I’m not saying anything.', 'okay… bold move.'],
    tickled: ['hehe, stop, that tickles!', 'okay okay, I give up, I’m ticklish', 'hehehe, not fair!'],
    nervous: ['uh… did something just break?', 'gulp. that wasn’t me, I promise', 'nervous laugh… haha… ha'],
    aww: ['aww, that’s so sweet of you', 'you’re making my day, you know', 'stop, you’re too kind'],
    startled: ['whoa! a little warning next time?', 'eek! my heart just skipped', 'you scared the roadmap out of me'],
    agree: ['exactly what I was thinking', 'yes! a hundred percent', 'couldn’t have said it better'],
    cool: ['cool, calm, and slightly caffeinated', 'smooth. very smooth.', 'yeah, I meant to do that'],
    yawn: ['*yawn*… it’s not you, it’s the hour', '*yawn* okay, one more case study', 'sorry! long day of decisions'],
    cheer: ['yay! you’re still here!', 'woohoo! best visitor ever', 'happy dance, happy dance!'],
    pout: ['hmph. okay, but just one more', 'fine. you’re forgiven. barely.', 'pouting… but cutely'],
    calc: ['running the numbers… looks good', 'carry the one… yep, still cute', 'data says: you have great taste'],
    peek: ['boo! did I get you?', 'peek! still here', 'I see you!'],
    wow: ['wow, okay, I’m impressed', 'whoa, that’s really nice of you', 'look at you, exploring everything'],
    smitten: ['is it hot in here, or is it just this page?', 'heart eyes: activated', 'okay, I’m a little in love with this moment'],
    lol: ['hahaha, I can’t stop', 'that was so funny, I don’t know why', 'haha, sorry, laughing at my own thought'],
    blep: ['blep. that’s it. that’s the thought.', 'tongue out, worries out', 'blep! for science'],
    sulk: ['nobody noticed my new earrings… sigh', 'I wrote a whole essay and… okay, I’m fine', 'a little sad, a little dramatic'],
    please: ['just one more scroll? please?', 'please, the good part is just below', 'pretty please with chai on top?'],
    lost: ['where was I going with this?', 'brain left the meeting early', 'hold on, rebooting my train of thought'],
    plead: ['pleeease read one case study?', 'look at these eyes. can you say no?', 'for me? just one more section?'],
    drama: ['hmph… I’m okay. totally okay.', 'no one appreciates a good portfolio anymore…', 'don’t mind me, just being dramatic'],
    guilt: ['you’re not even looking at me, are you?', 'I see how it is', 'scrolling past me? noted. hurtfully.'],
    pretty: ['stay, and I’ll tell you a secret', 'one more minute? I’ll be extra cute', 'please? I made this whole page for you'],
    touched: ['you’re so kind, it’s unfair', 'okay, my heart is officially warm', 'okay, that was really sweet'],
    brave: ['I’m strong. I’m independent. please say hi.', 'it’s fine. I’ll just talk to myself', 'totally okay. smiling through it'],
  };

  var momentTimers = [];
  // A move already under way is allowed to finish: swapping it for another
  // mid-hop snapped her from the top of the jump straight back to the floor.
  var moveUntil = 0;
  var moveTimer = 0;
  function moveBody(name) {
    if (reducedMotion || !name || now() < moveUntil) return;
    Object.keys(MOVE_MS).forEach(function (m) { el.classList.remove('is-m-' + m); });
    void el.offsetWidth;
    el.classList.add('is-m-' + name);
    var ms = MOVE_MS[name] || 1500;
    moveUntil = now() + ms;
    clearTimeout(moveTimer);
    moveTimer = setTimeout(function () { el.classList.remove('is-m-' + name); }, ms + 50);
    (EAR_JOLTS[name] || [[0, 24]]).forEach(function (jolt) {
      setTimeout(function () { jiggleEarrings(jolt[1]); }, jolt[0] * ms);
    });
  }

  // The moves run in CSS, out of the spring's sight, so each one jolts the
  // earrings where it changes direction: [share of the move, kick].
  var EAR_JOLTS = {
    hop: [[0, -26], [0.45, 34]],
    jump: [[0, -30], [0.5, 40]],
    bounce: [[0, 22], [0.35, -24], [0.7, 18]],
    dance: [[0, 30], [0.25, -34], [0.5, 34], [0.75, -28]],
    tilt: [[0, 30], [0.6, -20]],
    lean: [[0, -28], [0.6, 18]],
    shake: [[0, 40], [0.25, -44], [0.5, 38]],
    nod: [[0, 18], [0.4, -14]],
    shiver: [[0, 18], [0.3, -20], [0.6, 16]],
    dizzy: [[0, 36], [0.3, -38], [0.6, 30]],
    doze: [[0.6, 24]],
    sneeze: [[0.45, 50]],
    stretch: [[0.3, -24]],
  };

  // Durations of the .is-m-* animations in atelier.css.
  var MOVE_MS = {
    hop: 1000, jump: 750, bounce: 1300, dance: 2300, tilt: 2300, lean: 2100, shake: 800,
    nod: 1100, squish: 1100, shiver: 900, dizzy: 1800, doze: 2500, sneeze: 1500, stretch: 2400,
  };

  function pickMoment() {
    var used = said.moment || [];
    var options = MOMENTS.filter(function (m) { return used.indexOf(m.id) < 0; });
    if (!options.length) {
      used = [];
      options = MOMENTS.filter(function (m) { return m.id !== lastMoment; });
    }
    var m = options[Math.floor(Math.random() * options.length)];
    lastMoment = m.id;
    used.push(m.id);
    said.moment = used;
    try {
      localStorage.setItem(SAID_KEY, JSON.stringify(said));
    } catch (err) {
      // Private mode: she just forgets between visits.
    }
    return m;
  }
  var lastMoment = '';

  // quiet: no speech bubble, for moments she has on her own at rest.
  // Each beat of a moment is held a little longer than written, so one face
  // has time to land before the next takes over.
  var TEMPO = 1.4;

  // facing: a poke she answers, so she turns to you wherever the cursor is.
  function playMoment(m, quiet, facing) {
    momentTimers.forEach(clearTimeout);
    momentTimers = [];
    var steps = m.steps.map(function (s) {
      return [s[0], s[0] === BLINK ? s[1] : Math.round(s[1] * TEMPO)];
    });
    var total = steps.reduce(function (sum, s) { return sum + s[1]; }, 0);
    var at = 0;
    steps.forEach(function (s, i) {
      var last = i === steps.length - 1;
      momentTimers.push(setTimeout(function () {
        react(s[0], last ? s[1] : s[1] + 200, quiet, facing);
      }, at));
      at += s[1];
    });
    moveBody(m.move);
    if (m.fx) momentTimers.push(setTimeout(function () { burst(m.fx); }, m.at || 120));
    if (m.blush) blushFor(total + 300);
    if (!quiet) {
      // Each moment has a few lines, dealt like the rest, so the same little
      // scene doesn't always end on the same words.
      var text = pickLine('moment:' + m.id, { face: -1, lines: [m.line].concat(MOMENT_LINES[m.id] || []) }).text;
      var hold = Math.max(holdFor(text), total - (m.sayAt || 0));
      momentTimers.push(setTimeout(function () { say(text, hold); }, m.sayAt || 180));
    }
    return total;
  }

  var streak = 0;
  var lastPokeAt = 0;
  var hairStreak = 0;
  var lastHairAt = 0;
  var angryUntil = 0;

  // Touching her hair always gets an answer, a ruffle and a little oiled shine.
  // Keep at it and she minds, then gets properly angry, then forgives you.
  function hairTouch(t, side) {
    // Her angry face holds for a moment, so it can land: touches meanwhile
    // only ruffle her hair.
    if (reacting === ANGRY && t < angryUntil) {
      lastHairAt = t;
      gust(16, side);
      return;
    }
    hairStreak = t - lastHairAt < 4000 ? hairStreak + 1 : 1;
    lastHairAt = t;
    momentTimers.forEach(clearTimeout);
    momentTimers = [];

    var line;
    if (hairStreak === 1) line = pickLine('hair', SPOTS.hair);
    else if (hairStreak === 2) line = { face: GASP, text: 'stop touching them again and again, they’ll tangle!' };
    else if (hairStreak === 3) line = pickLine('hairAgain', SPOTS.hairAgain);
    else if (hairStreak <= 6) line = pickLine('hairAngry' + (hairStreak - 4), SPOTS['hairAngry' + (hairStreak - 4)]);
    else {
      line = pickLine('hairCalm', SPOTS.hairCalm);
      hairStreak = 0;
    }
    var angry = line.face === ANGRY;
    var hold = angry ? Math.max(holdFor(line.text), 3600) + 800 : holdFor(line.text);
    // She turns round to you for these, wherever the cursor is, so the face
    // that goes with the line always shows.
    react(line.face, hold, false, true);
    say(line.text, hold);
    gust(hairStreak === 1 ? 8 : angry ? 16 : 12, side);
    if (hairStreak === 1) burst('spark');
    if (angry) {
      angryUntil = t + 1600;
      burst('bang');
      moveBody('shake');
    }
  }

  function poke(e) {
    var t = now();
    streak = t - lastPokeAt < 1600 ? streak + 1 : 1;
    lastPokeAt = t;

    var spot = spotAt(e);
    var teaseStep = Math.min(streak - 5, TEASE.length - 1);
    var key = streak >= 5 ? 'tease' + teaseStep : spot;
    var step = streak >= 5 ? TEASE[teaseStep] : SPOTS[spot];

    // A small flinch away from the finger.
    var away = Math.random() < 0.5 ? -1 : 1;
    if (e && typeof e.clientX === 'number') {
      var rect = el.getBoundingClientRect();
      away = e.clientX < rect.left + rect.width / 2 ? 1 : -1;
      nudge(away * 0.7, -0.35);
      jiggleEarrings(away * 44);
    }

    if (spot === 'hair') {
      streak = 0;
      hairTouch(t, away);
      return;
    }

    // A pat on the head always gets a pat line: a random moment (a sneeze)
    // there read as her not noticing it.
    var pat = spot === 'head' && streak < 5;
    if (!pat && streak < 5 && Math.random() < 0.5) {
      playMoment(pickMoment(), false, true);
      return;
    }
    momentTimers.forEach(clearTimeout);
    momentTimers = [];
    var line = pickLine(key, step);
    var hold = holdFor(line.text);
    react(line.face, hold, false, true);
    say(line.text, hold);
    if (pat) {
      blushFor(hold);
      moveBody('squish');
    }
    if (streak >= 5 + TEASE.length - 1) streak = 0;
  }

  var lastGreet = 0;

  el.addEventListener('pointerenter', function () {
    if (now() - lastGreet < 15000 || faceBusy()) return;
    lastGreet = now();
    react(Math.random() < 0.3 ? EXCITED : GRIN, 1900, true);
  });

  // A pointer resting on her for a moment gets a passing thought, at most
  // every 20s, and never while she is already reacting.
  var museTimer = 0;
  var lastMuse = 0;

  function waitToMuse() {
    clearTimeout(museTimer);
    museTimer = setTimeout(function () {
      if (faceBusy() || now() - lastMuse < 20000 || now() - lastPokeAt < 4000) return;
      lastMuse = now();
      var line = pickThought('muse', MUSINGS);
      var hold = holdFor(line.text);
      react(line.face, hold, true);
      say(line.text, hold);
    }, 2200);
  }

  el.addEventListener('pointermove', function (e) {
    lastPointerMove = Date.now();
    if (e.pointerType === 'mouse') waitToMuse();
  });
  el.addEventListener('pointerdown', function () {
    clearTimeout(museTimer);
  });
  el.addEventListener('pointerleave', function () {
    clearTimeout(museTimer);
  });

  // Tickle: the pointer reversing direction quickly several times over her.
  var reversals = [];
  var lastDir = 0;
  var tickleCooldown = 0;

  el.addEventListener('pointermove', function (e) {
    if (Math.abs(e.movementX) < 6) return;
    var dir = e.movementX > 0 ? 1 : -1;
    if (dir === lastDir) return;
    lastDir = dir;
    var t = now();
    reversals = reversals.filter(function (r) {
      return t - r < 900;
    });
    reversals.push(t);
    if (reversals.length >= 5) {
      reversals = [];
      if (t < tickleCooldown || faceBusy()) return;
      tickleCooldown = t + 600;
      react(Math.random() < 0.5 ? LAUGH : GIGGLE, 1900, true);
    }
  });

  // ---- tour guide -----------------------------------------------------------
  //
  // While she is on screen, resting the mouse on a nav link, the theme switch
  // or a hero button gets a remark about where it leads. She keeps looking at
  // whatever is hovered (her gaze already follows the pointer), so only the
  // thought appears; no face swap turns her back to the front.

  var GUIDE = {
    home: ['that’s home. you’re already here!', 'P{ }: product, with a little code', 'logo click = teleport to the top'],
    about: ['the short version. I promise it’s short', 'psst… the real me is just below', 'about me? finally, a topic I know well'],
    work: ['ooh, the good stuff. go go go!', 'case studies! problem first, pixels later', 'this is where I show my receipts', 'real problems, real metrics, real shipping'],
    design: ['pretty pixels, but every one has a reason', 'design work! zoom in on the details', 'Figma files with feelings'],
    tech: ['yes, I write code too. engineer brain!', 'warning: actual working code ahead', 'where I break things, then fix them'],
    skills: ['skills: tested in production, not just listed', 'spoiler: saying no is one of them', 'fewer buzzwords, more shipping'],
    certs: ['certificates! proof I did the homework', 'framed in my heart, and on this page', 'yes, I read the whole syllabus'],
    education: ['where curiosity got a syllabus', 'engineering degree, product heart', 'the origin story, academically', 'first division, with distinction. just saying'],
    experience: ['real work, real users, real deadlines', 'where theory met deadlines', 'the part recruiters scroll to first'],
    writing: ['my brain, but in paragraphs', 'words! thoughts with good formatting', 'grab a coffee, I write with feeling'],
    fun: ['ooh, the fun part. I’m in there!', 'fun facts: 100% true, 0% boring', 'click it. you know you want to'],
    story: ['the long version… grab a snack', 'it starts with a very curious kid', 'my whole story? you’re sweet'],
    contact: ['yes! say hi, I reply', 'hiring for product? I can think and ship', 'slide into my inbox, professionally'],
    resume: ['one page. zero fluff. promise', 'my resume: the shippable version of me', 'download me, I’m lightweight'],
    toLight: [
      'lights on? okay, squint time',
      'bright mode, for the brave',
      'switching to daylight? good morning!',
      'sunlight is 8 minutes old when it hits you',
      'click me and grab your sunglasses',
      'fun fact: UV gets through clouds too',
      'sunscreen before sunshine. house rule',
      'light mode: easiest to read in a bright room',
      'bright room? light mode reads better there',
      'about to make it sunny. sunscreen on?',
      'the sun is waiting. no pressure',
    ],
    toDark: [
      'dark mode? my eyes say thank you',
      'lights off? cosy mode incoming',
      'night shift? I’m ready',
      'dark mode: less glare at midnight',
      'on OLED screens, dark mode saves battery',
      'late-night scrolling? dim the lights',
      'click for moon, stars and calm',
      'dark mode, for the 2 a.m. thinkers',
      'your eyes have been working hard. rest them',
      'sunset in one click. no travel needed',
    ],
  };

  var GUIDE_HREFS = {
    '#home': 'home',
    '#about': 'about',
    '#case-studies': 'work',
    '#design-projects': 'design',
    '#technical-projects': 'tech',
    '#skills': 'skills',
    '#certifications': 'certs',
    '#education': 'education',
    '#experience': 'experience',
    '#writing': 'writing',
    '#fun-facts': 'fun',
    'my-story.html': 'story',
    '#contact': 'contact',
  };

  function guideKey(target) {
    if (target.id === 'theme-toggle') return document.body.classList.contains('dark-theme') ? 'toLight' : 'toDark';
    if (target.closest('.home-btns')) return 'resume';
    if (!target.closest('.navbar')) return '';
    return GUIDE_HREFS[target.getAttribute('href')] || '';
  }

  var guideTimer = 0;
  var guideTarget = null;
  var guideSaid = {};

  document.addEventListener('pointerover', function (e) {
    if (e.pointerType !== 'mouse') return;
    var target = e.target.closest && e.target.closest('a, button');
    if (!target || target === guideTarget) return;
    var key = guideKey(target);
    clearTimeout(guideTimer);
    guideTarget = key ? target : null;
    if (!key) return;
    // A short dwell, so sweeping across the nav does not set off every link.
    guideTimer = setTimeout(function () {
      if (!visible || faceBusy() || now() - (guideSaid[key] || 0) < 6000) return;
      guideSaid[key] = now();
      var line = pickLine('guide:' + key, { face: -1, lines: GUIDE[key] });
      say(line.text, holdFor(line.text));
    }, 280);
  });

  document.addEventListener('pointerout', function (e) {
    if (guideTarget && !guideTarget.contains(e.relatedTarget)) {
      clearTimeout(guideTimer);
      guideTarget = null;
    }
  });

  // The theme actually changing gets a face as well as a thought.
  var THEME_SWITCH = {
    dark: {
      face: GIGGLE,
      lines: [
        'ahh, cosy mode. blanket, chai, done',
        'lights off, ideas on',
        'shh… the pixels are sleeping',
        [SMUG, 'dark mode: now I look mysterious'],
        'night shift: fairy lights and focus',
        [SLEEPY, 'finally, my eyes can relax'],
        [GRIN, 'moon’s out. time for big ideas'],
        'no sunscreen needed. moonscreen, maybe',
        'less glare, fewer squints. good UX',
        'why a theme switch? your eyes, your call',
        'UX note: good dark modes aren’t pitch black',
        'dark mode: kinder to tired eyes at night',
        [WINK, 'OLED screens sip less battery in the dark'],
        [SHY, 'the stars came out just for you'],
        'night owl mode: unlocked',
        'text still clears 4.5:1 contrast. UX!',
        [GRIN, 'dark mode and chai. a perfect pair'],
        [SHY, 'dark theme on. spy thriller mode: activated.'],
        [SMUG, 'this is the correct theme for 11pm and overthinking. welcome.'],
        [GIGGLE, '2am Deepika has entered the chat. she cooks at odd hours too.'],
      ],
    },
    light: {
      face: GRIN,
      lines: [
        'aaah! sunscreen. I need sunscreen!',
        'who opened the curtains?! my eyes!',
        'okay sun, I see you. please chill',
        'daylight mode: SPF 50 recommended',
        [GIGGLE, 'so bright… is that my future?'],
        [WINK, 'light mode users are brave. respect'],
        'blinded. by the sun, and my own talent',
        'SPF reminder: reapply every 2 hours!',
        'sunscreen even on cloudy days. UV sneaks in',
        'this light left the sun 8 minutes ago',
        [GIGGLE, 'sunlight = vitamin D. this screen? not so much'],
        'UX note: light mode reads best in daylight',
        'why a theme switch? your room, your call',
        [WINK, 'morning light resets your body clock'],
        'don’t forget sunscreen behind your ears!',
        [GIGGLE, 'SPF 30 blocks about 97% of UVB. nerd fact'],
        'bright, clear, readable. hello, daylight',
        [WINK, 'good morning, sunshine. literally'],
        [EXCITED, 'light theme! morning Deepika is optimistic and has already eaten breakfast.'],
        [LOVE, 'sunshine mode on. I\'m thinking about what to cook today.'],
        [GIGGLE, 'light theme = the version of me that dances before 9am.'],
      ],
    },
  };
  var wasDark = document.body.classList.contains('dark-theme');

  new MutationObserver(function () {
    var dark = document.body.classList.contains('dark-theme');
    if (dark === wasDark) return;
    wasDark = dark;
    if (!visible) return;
    clearTimeout(guideTimer);
    themeMoment(dark);
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  // Lights on: dazzled (a gasp and a little jump as the sun blazes in over
  // her), a squint, then the joke. Lights off: shy and blushing as the moon
  // and a few stars come out, then a cosy giggle.
  function themeMoment(dark) {
    momentTimers.forEach(clearTimeout);
    momentTimers = [];
    var line = pickLine(dark ? 'theme:dark' : 'theme:light', THEME_SWITCH[dark ? 'dark' : 'light']);
    var hold = holdFor(line.text);
    var at = function (fn, ms) { momentTimers.push(setTimeout(fn, ms)); };
    if (dark) {
      react(SHY, 1700, false, true);
      blushFor(hold + 1400);
      burst('moon');
      moveBody('lean');
      at(function () { react(line.face, hold, false, true); }, 1500);
      at(function () { say(line.text, hold); }, 500);
    } else {
      react(GASP, 1000, false, true);
      burst('sun');
      moveBody('jump');
      at(function () { react(BLINK, 650, false, true); }, 850);
      at(function () { react(line.face, hold, false, true); }, 1450);
      at(function () { say(line.text, hold); }, 450);
    }
  }

  // Copying text from the page, and coming back to the tab.
  var COPIED = { face: STARRY, lines: ['copying my lines? I’m flattered', [SMUG, 'ctrl+c? excellent taste'], [GRIN, 'ooh, quote me on that'], [WINK, 'credit the author, okay?'], 'copy-paste is a valid design pattern', [WINK, 'copied! now the scary part — sending.'], [GIGGLE, 'you have my email. the pressure is entirely on you now.'], [HOPEFUL, 'I genuinely look forward to every message. this is not a drill.'], [SMUG, 'bold move. I respect it. send the email.'], [LOVE, 'every good conversation starts somewhere. maybe here.']] };
  var WELCOME_BACK = { face: GRIN, lines: ['oh, you’re back!', [PUPPY, 'missed you. kidding. a little'], [WINK, 'welcome back! I kept your seat warm'], 'hey! I knew you’d come back', [SMUG, 'other tab was boring, right?'], [GRIN, 'back already? the bounce rate thanks you'], [SHY, 'oh. it’s you. hi. I mean… welcome back'], 'back already? I was hoping you would be', [WINK, 'you came back. this is my favourite plot twist'], [LOVE, 'returning visitor energy: the rarest and best kind'], [TOUCHED, 'you came back. that actually means something.'], [LOVE, 'I knew you\'d be back. I didn\'t know. but I hoped.'], [GIGGLE, 'return visitor! the rarest and best kind of person.'], [LOVE, 'you came back and I\'m choosing not to play it cool about that.'], [EXCITED, 'return visitor! this is statistically my favourite kind of person.'], [SHY, 'you were gone and now you\'re here and I don\'t know what to do with that.'], [TOUCHED, 'I saved your spot. not literally. but emotionally.'], [GIGGLE, 'back already? I was going to say something cool. now I\'ve forgotten it.']] };

  document.addEventListener('copy', function () {
    if (!visible || faceBusy()) return;
    var line = pickLine('copy', COPIED);
    var hold = holdFor(line.text);
    react(line.face, hold);
    say(line.text, hold);
  });

  var pageTitle = document.title;
  var leftAt = 0;

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      leftAt = now();
      pageTitle = document.title;
      document.title = 'psst… Deepika is waiting';
      return;
    }
    document.title = pageTitle;
    if (!visible || now() - leftAt < 4000) return;
        setTimeout(function () {
      if (faceBusy()) return;
      // After a guilt trip, coming back gets a touched smile.
      var missed = now() - lastGuilt < 10 * 60000 || Math.random() < 0.25;
      var line = missed ? pickLine('returned', HAPPY_RETURN) : pickLine('back', WELCOME_BACK);
      if (missed) burst('heart');
      var hold = holdFor(line.text);
      react(line.face, hold);
      say(line.text, hold);
    }, 500);
  });

  var aimQueued = false;
  var touchTimer = 0;

  function queueAim() {
    if (aimQueued) return;
    aimQueued = true;
    requestAnimationFrame(function () {
      aimQueued = false;
      aim();
    });
  }

  window.addEventListener(
    'pointermove',
    function (e) {
      lastPointerMove = Date.now();
      pointer = { x: e.clientX, y: e.clientY };
      queueAim();
      // A finger lifts off the glass; there is no cursor left to watch.
      clearTimeout(touchTimer);
      if (e.pointerType === 'touch') touchTimer = setTimeout(function () { pointer = null; }, 2500);
    },
    { passive: true }
  );

  // Scrolling moves her under a cursor that is standing still, so she has to
  // re-aim then too, or she keeps staring where the cursor used to be.
  window.addEventListener('scroll', queueAim, { passive: true });

  // ---- at rest --------------------------------------------------------------
  //
  // Left alone she does not freeze. Once nobody has moved for a few seconds
  // she lives a little on her own: glances about, rolls her eyes up and
  // round, smiles to herself, thinks, hums; and after a long quiet, now and
  // then, says something. Any movement hands her gaze back to the visitor.

  var IDLE_AFTER = 4500;
  var lastActive = now();
  var idling = false;
  var idleTimer = 0;
  var idleSteps = [];
  var lastIdleLine = 0;

  var IDLE_LINES = {
    face: GIGGLE,
    lines: [
      '♪ hmm hm hmm… ♪',
      [PUPPY, 'still there? I’ll wait, no rush'],
      [THINKING, 'what should I build next…'],
      'scroll down, the work is good, I promise',
      [WINK, 'taking a tiny break. same as you?'],
      [THINKING, 'hmm, did I ship that fix?'],
      'is this a meeting that could’ve been an email?',
      [SMUG, 'I’m not idle, I’m “strategically paused”'],
      'your cursor is very calm. teach me',
      [THINKING, 'blinking… in a user-centred way'],
      'staring contest? I never lose. I blink in style',
      [HOPEFUL, 'if you’re reading this, you have great taste'],
      'still here? okay, I’ll tell you a secret: I love this page',
      [CONFUSED, 'are you thinking? I’m thinking too. about snacks.'],
      [PLAYFUL, 'this is my “waiting for a review” face'],
      'quiet visitors are my favourite kind',
      [GIGGLE, 'I just counted my earrings. still two.'],
      [SMUG, 'patience: a core product skill. watch me.'],
      [PUPPY, 'tap me? just once? for science?'],
      [SLEEPY, 'it’s so quiet… I might take a tiny nap'],
      [PUPPY, 'hello? anyone? I’ll be good, promise'],
      [SMUG, 'idle? no. I’m in deep focus mode'],
      [PLAYFUL, 'while you’re away… blep'],
      [CONFUSED, 'did the internet go out, or just you?'],
      [LOVE, 'this cursor and I? we have a thing now'],
      'tip: the Work section is where the good stuff lives',
      [SAD, 'nobody has said hi to me today…'],
      [WINK, 'still here? we should officially be friends'],
      'your patience is impressive. I respect it deeply',
      [SHY, 'I’ve been practicing my “being observed” face'],
      [PLAYFUL, 'psst… click my nose. go on. I dare you'],
      'this is the quietest you’ve ever made me feel seen',
      [LOVE, 'you’re the kind of visitor I make the portfolio for'],
      [SMUG, 'idling with dignity. it’s a skill.'],
      'hmm… what are you thinking about right now?',
      [SULK, 'still here? the case studies aren’t going anywhere'],
      'I’m not saying click something. I’m just saying.',
      'you’ve been quiet. I’ve been patient. now what?',
      'the work section exists. I’m just saying.',
      [UNIMPRESSED, 'waiting for you to do something interesting'],
      [SMUG, 'is this a staring contest? because I will win.'],
      [TOUCHED, 'I’m starting to think you like it here. good.'],
      [DRAMA_POUT, 'at some point one of us has to make a move'],
      'the scroll wheel works, in case you forgot',
      [HOPEFUL, 'I could talk about my work. if you asked.'],
      [GIGGLE, 'just so you know I\'m probably dancing somewhere right now.'],
      [SHY, 'in real life I\'d have already offered you chai. twice.'],
      [LOVE, 'palak paneer is my love language. I said what I said.'],
      [PLAYFUL, 'I\'m mentally replaying a spy thriller scene. it\'s fine. I\'m fine.'],
      [HOPEFUL, 'if you\'re international — hello! the work travels well, I promise.'],
      [TOUCHED, 'the quiet is nice. I make good aloo gobi in the quiet.'],
      [SMUG, 'I switched to dark theme and my productivity went up 40%. correlation? maybe.'],
      [GIGGLE, 'somewhere a spy is doing something dramatic. I appreciate them.'],
      [SHY, 'I\'m friendlier than this. genuinely. ask anyone who\'s had my food.'],
      [LOVE, 'chole bhature on a Sunday morning. that\'s the dream. that\'s all.'],
      [CONFUSED, 'you\'re very still. I\'m very still. this is a moment.'],
      [PLAYFUL, 'I could wait here all day. I have nothing to prove.'],
      [DRAMA_POUT, 'the scroll wheel still works. I checked. just now.'],
      [TOUCHED, 'you know what? the fact that you\'re still here is kind of everything.'],
      [WINK, 'most people leave by now. you\'re not most people.'],
      [SHY, 'I keep thinking you\'re about to click something. no rush.'],
      [HOPEFUL, 'this is the part where you go look at the case studies. I believe in you.'],
      [SMUG, 'ten seconds of you doing nothing and I\'ve already decided I like you.'],
      [GIGGLE, 'you and I are both just hanging out right now and honestly? same.'],
      [LOVE, 'I really hope you find what you came here for.'],
      [CONFUSED, 'you\'ve gone very quiet. I\'ve also gone very quiet. we\'re synced.'],
      [WINK, 'I\'m giving you space to think. I\'m very good at that.'],
      [THINKING, 'take your time. good decisions shouldn\'t be rushed.'],
      [DRAMA_POUT, 'I rewrote my bio four times. four. this is what survived.'],
      [GIGGLE, 'fun fact: I had seventeen browser tabs open while making this.'],
      [PLAYFUL, 'I could explain the whole information architecture. or you could just explore.'],
      [LOVE, 'I hope something on this page makes you smile. even a small one.'],
      [TOUCHED, 'I made this for strangers who might become collaborators. hello.'],
      [HOPEFUL, 'the contact page is there whenever you\'re ready. no pressure. some pressure.'],
      [SMUG, 'everything on this page went through at least three rounds of feedback. including me.'],
      [BRAVE, 'I cut a lot to get here. the stuff that stayed — it earned it.'],
      [THINKING, 'good products and good portfolios have the same secret: ruthless editing.'],
      [WINK, 'still here? I\'m choosing to interpret that as a great sign.'],
      [SMUG, 'you\'re doing that thing where you\'re deciding. I can wait.'],
      [CONFUSED, 'I can\'t tell if you\'re thinking or if the tab just got forgotten. either is valid.'],
      [DRAMA_POUT, 'I have done everything short of a backflip to get your attention. your move.'],
      [GIGGLE, 'the scroll exists. it goes downward. that\'s where the good stuff is.'],
      [PLAYFUL, 'you and I are going to look back on this hover and laugh. probably.'],
      [LOVE, 'no rush. this portfolio is not going anywhere. neither am I.'],
      [SHY, 'I keep thinking you\'re about to do something. the anticipation is real.'],
    ],
  };

  function clearIdleSteps() {
    idleSteps.forEach(clearTimeout);
    idleSteps = [];
  }

  function later(fn, ms) {
    idleSteps.push(setTimeout(fn, ms));
  }

  // Turns her head herself, as a cursor would, so the gaze and the lean stay
  // in step with the frames.
  function gazeTo(index) {
    if (faceBusy() || !idling) return;
    col = index % 3;
    row = Math.floor(index / 3);
    wantLook = index;
    commitLook();
  }

  var blushTimer = 0;
  function blushFor(ms) {
    el.classList.add('is-blushing');
    clearTimeout(blushTimer);
    blushTimer = setTimeout(function () { el.classList.remove('is-blushing'); }, ms);
  }

  var GLANCES = [3, 5, 0, 2, 1, 6, 8];

  // Slow on purpose: a person at rest does one small thing, then nothing for
  // a while. Weights favour the soft, sweet ones.
  var IDLE_ACTS = [
    // A look round the room, sometimes a second one, then back.
    [30, function () {
      var first = GLANCES[Math.floor(Math.random() * GLANCES.length)];
      gazeTo(first);
      var hold = 1700 + Math.random() * 1400;
      if (Math.random() < 0.3) {
        // A neighbour of the first, so the second look is one small turn
        // rather than a sweep across through the middle.
        var near = GLANCES.filter(function (g) {
          return g !== first && Math.abs((g % 3) - (first % 3)) <= 1 && Math.abs(Math.floor(g / 3) - Math.floor(first / 3)) <= 1;
        });
        var second = near.length ? near[Math.floor(Math.random() * near.length)] : first;
        later(function () { gazeTo(second); }, hold);
        hold += 1400 + Math.random() * 1000;
      }
      later(function () { gazeTo(CENTRE); }, hold);
      return hold + 600;
    }],
    // A shy little smile and a blush, to nobody in particular.
    [20, function () {
      react(SHY, 2800, true);
      blushFor(2800);
      return 3300;
    }],
    // A soft smile to herself, eyes closing happily.
    [16, function () {
      react(GIGGLE, 2200, true);
      return 2700;
    }],
    // A warm grin, as if remembering something nice.
    [12, function () {
      react(GRIN, 2200, true);
      return 2700;
    }],
    // A moment of thought, chin on hand.
    [10, function () {
      react(THINKING, 3000, true);
      return 3400;
    }],
    // Drowsy, the lids heavy for a while, then back.
    [8, function () {
      react(SLEEPY, 2600, true);
      burst('zzz');
      return 3100;
    }],
    // A sly little smile, pleased with herself.
    [6, function () {
      react(SMUG, 2000, true);
      return 2500;
    }],
    // An eye roll, unhurried: up and round, a beat, back with a blink.
    [6, function () {
      var path = [3, 0, 1, 2];
      path.forEach(function (index, i) {
        later(function () { gazeTo(index); }, i * 260);
      });
      var back = path.length * 260 + 500;
      later(function () { gazeTo(CENTRE); }, back);
      later(blink, back + 600);
      return back + 1000;
    }],
    // A slow double blink.
    [6, function () {
      if (blink()) later(function () { blink(true); }, BLINK_TOTAL_MS + 200);
      return BLINK_TOTAL_MS * 2 + 500;
    }],
    // Now and then one of her little moments, to herself: humming, dozing
    // off, a sneeze, a happy wiggle.
    [10, function () {
      var quietOnes = ['hum', 'sleepy', 'sneeze', 'shy', 'tickled', 'yawn', 'aha', 'peek', 'blep', 'lost', 'smitten', 'guilt', 'plead'];
      var pick = quietOnes[Math.floor(Math.random() * quietOnes.length)];
      var m = MOMENTS.filter(function (x) { return x.id === pick; })[0];
      return playMoment(m, true) + 400;
    }],
  ];

  // With a mouse resting on the page she keeps her eyes on it: no glancing
  // round the room at someone who is right there. Half of what she does
  // keeps her head turned to the cursor (a little gesture, a thought mark,
  // hearts); the other half is a face, for which she turns to the front,
  // holds it, and turns back to the cursor.
  var WATCH_ACTS = [
    // Just resting her eyes on it: a slow blink, now and then a second.
    [22, function () {
      if (blink() && Math.random() < 0.2) later(function () { blink(true); }, BLINK_TOTAL_MS + 260);
      return BLINK_TOTAL_MS * 2 + 600;
    }],
    // A curious tilt at whatever the cursor is resting on.
    [18, function () {
      moveBody('tilt');
      later(function () { burst('ask'); }, 500);
      return 2600;
    }],
    // A little nod and a hum.
    [14, function () {
      moveBody('nod');
      burst('note');
      return 2400;
    }],
    // Hearts, without looking away.
    [12, function () {
      moveBody('hop');
      burst('heart');
      return 2800;
    }],
    // A warm smile at the visitor.
    [20, function () {
      react(GRIN, 2400, true);
      return 2900;
    }],
    // A soft giggle to herself.
    [14, function () {
      react(GIGGLE, 2200, true);
      return 2700;
    }],
    // Shy, cheeks warming.
    [12, function () {
      react(SHY, 2800, true);
      blushFor(2800);
      return 3300;
    }],
    // A wink, held long enough to read.
    [10, function () {
      react(WINK, 1700, true);
      return 2200;
    }],
    // Heart eyes, briefly, with a blush.
    [8, function () {
      react(LOVE, 2200, true);
      blushFor(2400);
      return 2700;
    }],
    // A cheeky tongue out.
    [6, function () {
      react(PLAYFUL, 1600, true);
      return 2100;
    }],
    // Big hopeful eyes at the visitor.
    [6, function () {
      react(PUPPY, 2000, true);
      return 2500;
    }],
    // Pleading, sparkly eyes, cheeks pink: please keep looking at me.
    [5, function () {
      react(PLEAD, 2200, true);
      blushFor(2400);
      return 2700;
    }],
    // A hopeful little smile.
    [5, function () {
      react(HOPEFUL, 2000, true);
      return 2500;
    }],
  ];

  function pickFrom(acts) {
    var total = acts.reduce(function (sum, act) { return sum + act[0]; }, 0);
    var r = Math.random() * total;
    for (var i = 0; i < acts.length; i += 1) {
      r -= acts[i][0];
      if (r <= 0) return acts[i][1];
    }
    return acts[0][1];
  }

  function pickIdleAct() {
    return pickFrom(pointer ? WATCH_ACTS : IDLE_ACTS);
  }

  // The mouse leaving the window: nothing to look at, so she is free to
  // look round on her own again.
  document.addEventListener('pointerout', function (e) {
    if (e.pointerType === 'mouse' && !e.relatedTarget) {
      pointer = null;
      col = 1;
      row = 1;
      requestLook(CENTRE);
      // Out through the top, towards the tabs and the close button: she
      // tries, cutely, to make you stay.
      if (e.clientY <= 8) guiltTrip();
    }
  });

  var lastGuilt = 0;
  function guiltTrip() {
    if (!visible || asleep || now() - lastGuilt < 45000 || now() - lastPokeAt < 3000) return;
    if (faceBusy() && reacting !== BLINK) return;
    lastGuilt = now();
    momentTimers.forEach(clearTimeout);
    momentTimers = [];
    var line = pickLine('emotional', EMOTIONAL);
    var hold = holdFor(line.text) + 600;
    react(line.face, hold, false, true);
    say(line.text, hold);
    if (line.face === PLEAD || line.face === PRETTY_PLEASE || line.face === HOPEFUL) blushFor(hold);
    moveBody(line.face === DRAMA_POUT || line.face === DOWNCAST ? 'shiver' : 'lean');
  }

  function scheduleIdle(ms) {
    clearTimeout(idleTimer);
    if (reducedMotion) return;
    idleTimer = setTimeout(idleTick, ms || 3500 + Math.random() * 3000);
  }

  // ---- napping --------------------------------------------------------------
  //
  // Left alone long enough she nods off, and it has to read from across the
  // room: she turns to the front, gets drowsy, her eyes sink shut, she
  // breathes slowly with z's floating up, and any movement startles her
  // awake. As a held face behind a turned head it went unnoticed.

  var NAP_AFTER = 22000;
  var asleep = false;
  var snoreTimer = 0;
  var lastNap = 0;
  var holdFaceUntil = 0;
  var wokeTimer = 0;

  var WOKE = {
    face: GRIN,
    lines: [
      [GASP, 'huh? no no, I’m awake!'],
      [GASP, 'I wasn’t sleeping, I was… thinking deeply'],
      [GASP, 'oops, power nap. 10/10 recommend'],
      [CONFUSED, 'I’m up! I’m up! what did I miss?'],
      [CONFUSED, 'just resting my eyes. very strategic'],
      [CONFUSED, 'wait… what year is it?'],
      [GRIN, 'please tell me I didn’t snore'],
      [GRIN, 'caught napping. blep'],
      [GRIN, 'sorry! the cursor was so calm, I drifted off'],
      [EXCITED, 'I dreamt the backlog was empty. beautiful'],
      [EXCITED, 'okay, fully recharged. let’s go!'],
      [EXCITED, 'five more minutes? …no? okay, fine'],
      [WINK, 'did I miss a meeting? please say no'],
      [WINK, 'I was dreaming about a bug-free release'],
      [WINK, 'oh! hi! I was… researching sleep. for a feature.'],
      [WINK, 'that was a very professional nap, I swear'],
      [WINK, 'you saw nothing. this was always the plan'],
      [WINK, 'back! fully operational. what did I miss? everything?'],
      [WINK, 'I was just checking if sleep is a dark pattern'],
      [WINK, 'nap complete. productivity: restored. probably.'],
      [GIGGLE, 'I dreamt I finally cracked the perfect veg biryani recipe. so close.'],
      [PLAYFUL, 'I was choreographing a dance in my head. very productive nap.'],
      [LOVE, 'nap done. now I want rajma chawal. in that order.'],
      [GIGGLE, 'I was not asleep. I was buffering. there\'s a difference.'],
      [SHY, 'you caught me in the middle of a thought. it was a good one.'],
      [PLAYFUL, 'nap complete. I have opinions again. this is normal.'],
      [LOVE, 'oh good, you\'re still here. I was hoping.'],
      [SMUG, 'I was resting my eyes strategically. it\'s a productivity technique.'],
      [GIGGLE, 'okay I was absolutely asleep. but I\'m back and I\'m better.'],
    ],
  };

  function snore() {
    clearTimeout(snoreTimer);
    snoreTimer = setTimeout(function () {
      if (!asleep) return;
      burst('zzz');
      snore();
    }, 2800);
  }

  function fallAsleep() {
    asleep = true;
    lastNap = now();
    momentTimers.forEach(clearTimeout);
    momentTimers = [];
    react(SLEEPY, 0, false, true);
    moveBody('doze');
    later(function () { if (asleep) burst('zzz'); }, 900);
    later(function () {
      if (!asleep) return;
      react(BLINK, 0, false, true);
      el.classList.add('is-asleep');
      snore();
    }, 2700);
  }

  function wakeUp() {
    asleep = false;
    if (visible) scheduleIdle();
    clearTimeout(snoreTimer);
    el.classList.remove('is-asleep');
    var line = pickLine('woke', WOKE);
    var hold = holdFor(line.text);
    holdFaceUntil = now() + 650 + Math.min(hold, 2600);
    react(GASP, 900, false, true);
    moveBody('jump');
    clearTimeout(wokeTimer);
    wokeTimer = setTimeout(function () {
      react(line.face, hold, false, true);
      say(line.text, hold);
    }, 650);
  }

  function idleTick() {
    var quiet = now() - lastActive;
    if (asleep) return;
    if (!visible || faceBusy() || bubble.classList.contains('is-in') || quiet < IDLE_AFTER) {
      scheduleIdle();
      return;
    }
    idling = true;
    if (quiet > NAP_AFTER && now() - lastNap > 60000) {
      clearIdleSteps();
      fallAsleep();
      return;
    }
    var busy;
    if (quiet > 30000 && now() - lastIdleLine > 45000 && Math.random() < 0.4) {
      lastIdleLine = now();
      if (!pointer) gazeTo(CENTRE);
      var line = pickThought('idle', IDLE_LINES);
      var hold = holdFor(line.text);
      react(line.face, hold);
      say(line.text, hold);
      busy = hold;
    } else {
      busy = pickIdleAct()();
    }
    scheduleIdle(busy + 4500 + Math.random() * 5000);
  }

  function wake() {
    lastActive = now();
    if (asleep) {
      idling = false;
      clearIdleSteps();
      wakeUp();
      scheduleIdle();
      return;
    }
    if (!idling) return;
    idling = false;
    clearIdleSteps();
    if (faceBusy() && reactAuto) {
      momentTimers.forEach(clearTimeout);
      momentTimers = [];
      endReaction();
    }
    if (pointer) queueAim();
    else requestLook(CENTRE);
  }

  ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach(function (type) {
    window.addEventListener(type, wake, { passive: true });
  });

  el.addEventListener('click', poke);
  el.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      poke(null);
    }
  });

  // ---- breeze ---------------------------------------------------------------
  //
  // An SVG filter displaces the picture by a noise field. The noise is
  // multiplied by a mask that is zero over the face, crown and body centre, so
  // only the long hair at the sides moves. The noise drifts back and forth and
  // its strength swells and fades, which reads as a gust.

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var MASK =
    'data:image/svg+xml,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">' +
        '<defs>' +
        '<linearGradient id="h" x1="0" x2="1">' +
        '<stop offset="0" stop-color="#fff"/><stop offset=".24" stop-color="#fff"/>' +
        '<stop offset=".38" stop-color="#000"/><stop offset=".62" stop-color="#000"/>' +
        '<stop offset=".76" stop-color="#fff"/><stop offset="1" stop-color="#fff"/>' +
        '</linearGradient>' +
        '<linearGradient id="v" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset=".28" stop-color="#000"/><stop offset=".5" stop-color="#fff"/>' +
        '</linearGradient>' +
        '<mask id="m"><rect width="100" height="100" fill="url(#v)"/></mask>' +
        '</defs>' +
        '<rect width="100" height="100" fill="#000"/>' +
        '<rect width="100" height="100" fill="url(#h)" mask="url(#m)"/>' +
        '</svg>'
    );

  var breeze = null;

  function buildBreeze() {
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.style.position = 'absolute';
    svg.innerHTML =
      '<filter id="mascot-breeze" x="-10%" y="-5%" width="120%" height="110%" color-interpolation-filters="sRGB">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.012 0.035" numOctaves="2" seed="7" result="noise"/>' +
      '<feOffset in="noise" dx="0" dy="0" result="flow"/>' +
      // Opaque noise, so the arithmetic below works on plain colour values.
      '<feColorMatrix in="flow" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0 1" result="solid"/>' +
      '<feImage preserveAspectRatio="none" x="0" y="0" width="340" height="400" result="mask"/>' +
      // map = 0.5 + (noise - 0.5) * mask: neutral (no displacement) where mask is 0.
      '<feComposite in="solid" in2="mask" operator="arithmetic" k1="1" k2="0" k3="-0.5" k4="0.5" result="map"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="map" scale="0" xChannelSelector="R" yChannelSelector="G"/>' +
      '</filter>';
    document.body.appendChild(svg);
    var image = svg.querySelector('feImage');
    image.setAttribute('href', MASK);
    breeze = {
      offset: svg.querySelector('feOffset'),
      image: image,
      displace: svg.querySelector('feDisplacementMap'),
      running: false,
    };
  }

  function gust(power, side) {
    if (!breeze || breeze.running || !visible) return;
    var rect = el.getBoundingClientRect();
    breeze.image.setAttribute('width', rect.width);
    breeze.image.setAttribute('height', rect.height);
    breeze.running = true;
    el.classList.add('is-breezy');

    var DURATION = power ? 1500 : 2600;
    var start = performance.now();
    var strength = power || 7 + Math.random() * 5;
    var dir = side || (Math.random() < 0.5 ? -1 : 1);

    function step(t) {
      var p = (t - start) / DURATION;
      if (p >= 1) {
        breeze.displace.setAttribute('scale', '0');
        el.classList.remove('is-breezy');
        breeze.running = false;
        return;
      }
      var swell = Math.pow(Math.sin(Math.PI * p), 2);
      var phase = (t - start) / 1000;
      breeze.displace.setAttribute('scale', (strength * swell).toFixed(2));
      breeze.offset.setAttribute('dx', (dir * 22 * Math.sin(phase * 4.2)).toFixed(1));
      breeze.offset.setAttribute('dy', (8 * Math.sin(phase * 2.7)).toFixed(1));
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function scheduleBreeze() {
    clearTimeout(breezeTimer);
    if (!breeze) return;
    breezeTimer = setTimeout(function () {
      gust();
      scheduleBreeze();
    }, 8000 + Math.random() * 9000);
  }

  // ---- start / pause --------------------------------------------------------

  if (!reducedMotion) buildBreeze();

  function start() {
    scheduleBlink();
    scheduleBreeze();
    scheduleIdle();
    wakeSpring();
  }

  function stop() {
    clearTimeout(blinkTimer);
    clearTimeout(breezeTimer);
    clearTimeout(idleTimer);
    clearTimeout(snoreTimer);
    clearTimeout(wokeTimer);
    clearTimeout(reactTimer);
    clearTimeout(faceDelay);
    faceDelay = 0;
    clearTimeout(blushTimer);
    blushTimer = 0;
    el.classList.remove('is-blushing');
    clearTimeout(bubbleTimer);
    momentTimers.forEach(clearTimeout);
    momentTimers = [];
    clearIdleSteps();
    idling = false;
    if (faceBusy() || face.key || face._hiding) {
      reacting = -1;
      reactAuto = false;
      face.freeze();
      face.key = '';
      face.layers.forEach(function (layer) {
        layer.style.opacity = '0';
      });
    }
    if (asleep) {
      asleep = false;
      el.classList.remove('is-asleep');
    }
  }

  // The first time she is seen in a visit, once the page has finished its
  // entrance (and the lock screen is gone), she says hello.
  var GREETINGS = {
    face: GRIN,
    lines: [
      'hi! this isn’t just a portfolio, it’s a little gist of my life',
      'hey, welcome in! pull up a chair, I’ll tell you my story',
      [WINK, 'hi! the work is all here, and a little bit of me too'],
      'hello! so glad you found your way here',
      [GRIN, 'hi! I\'m Deepika. the mascot is also me but smaller.'],
      [SHY, 'oh, hello. I wasn\'t expecting someone quite like you.'],
      [EXCITED, 'hi! you found the portfolio. I\'m so glad. stay.'],
      [WINK, 'hello! fair warning: this portfolio has feelings. so do I.'],
    ],
  };
  var GREETED_KEY = 'mascot-greeted';
  var greetTimer = 0;

  function markGreeted() {
    try {
      sessionStorage.setItem(GREETED_KEY, '1');
    } catch (err) {
      // No storage: greet on every visit, which is harmless.
    }
  }

  // ---- welcome --------------------------------------------------------------
  //
  // Someone who has just typed their name on the lock screen is met by name,
  // in three beats: starry-eyed that they came (sparkles), shy and blushing
  // (her cheeks warm, hearts drift up), then a giggle and a welcome in. Only
  // then: a returning session in the same tab gets the ordinary hello.

  var pendingWelcome = '';

  function firstName(name) {
    var first = String(name || '').trim().split(/\s+/)[0] || '';
    if (first.length > 16) first = first.slice(0, 15) + '…';
    return first.charAt(0).toUpperCase() + first.slice(1);
  }

  var blush = document.createElement('span');
  blush.className = 'atelier-mascot-blush';
  blush.setAttribute('aria-hidden', 'true');
  el.appendChild(blush);

  var HEART = '<svg viewBox="0 0 24 24"><path d="M12 20.6 4.3 12.9a4.8 4.8 0 0 1 6.8-6.8l.9.9.9-.9a4.8 4.8 0 0 1 6.8 6.8z"/></svg>';
  // A glint, as light catches it: four long hairline rays, four short ones
  // between them, and a white-hot core.
  var SPARK =
    '<svg viewBox="0 0 24 24">' +
    '<path class="g-ray" d="M12 0C12.5 7.3 16.7 11.5 24 12 16.7 12.5 12.5 16.7 12 24 11.5 16.7 7.3 12.5 0 12 7.3 11.5 11.5 7.3 12 0z"/>' +
    '<path class="g-ray is-short" transform="rotate(45 12 12)" d="M12 5.5C12.3 9.6 14.4 11.7 18.5 12 14.4 12.3 12.3 14.4 12 18.5 11.7 14.4 9.6 12.3 5.5 12 9.6 11.7 11.7 9.6 12 5.5z"/>' +
    '<circle class="g-core" cx="12" cy="12" r="2.2"/>' +
    '</svg>';
  // The theme switch: a sun with turning rays, or a crescent moon.
  var SUN =
    '<svg viewBox="0 0 64 64"><g class="s-rays">' +
    [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(function (a, i) {
      return '<rect x="30.5" y="' + (i % 2 ? 4 : 1) + '" width="3" height="' + (i % 2 ? 8 : 11) + '" rx="1.5" transform="rotate(' + a + ' 32 32)"/>';
    }).join('') +
    '</g><circle class="s-core" cx="32" cy="32" r="13"/></svg>';
  var MOON = '<svg viewBox="0 0 64 64"><path class="m-body" d="M40 8a24 24 0 1 0 16 41A20 20 0 0 1 40 8z"/></svg>';

  // Where the light sits in her pupils on the open-eyed faces (grin, gasp),
  // as fractions of the box, measured off the reaction sheet.
  var EYE_GLINTS = [[43.6, 39.4], [66, 39.6]];

  // Particles in the mascot's own box: hearts rise from her cheeks, sparkles
  // pop around her head. Positions are fractions of the box (see spotAt).
  // One-off marks drawn beside her head: [x %, y %, content], one per mark.
  var DROP = '<svg viewBox="0 0 24 24"><path d="M12 2.5C9 7.5 6.5 10.6 6.5 14a5.5 5.5 0 0 0 11 0c0-3.4-2.5-6.5-5.5-11.5z"/></svg>';
  var BULB = '<svg viewBox="0 0 24 24"><path class="b-glass" d="M12 2.8a6.6 6.6 0 0 0-3.9 11.9c.7.6 1.2 1.4 1.3 2.3h5.2c.1-.9.6-1.7 1.3-2.3A6.6 6.6 0 0 0 12 2.8z"/><path class="b-base" d="M9.6 18.4h4.8M10.2 20.6h3.6"/></svg>';
  var MARKS = {
    note: [[30, 22, '♪'], [74, 16, '♫'], [24, 10, '♫'], [80, 30, '♪']],
    ask: [[75, 14, '?'], [83, 24, '?']],
    bang: [[76, 13, '!'], [30, 15, '!']],
    zzz: [[68, 22, 'z'], [75, 13, 'z'], [83, 4, 'Z']],
    sweat: [[70, 30, DROP]],
    bulb: [[53.5, 3, BULB]],
  };

  function burst(kind) {
    if (reducedMotion) return;
    var wrap = document.createElement('span');
    wrap.className = 'atelier-mascot-burst is-' + kind;
    wrap.setAttribute('aria-hidden', 'true');
    if (kind === 'sun' || kind === 'moon') {
      var sky = document.createElement('span');
      sky.className = 'atelier-mascot-sky';
      sky.innerHTML = kind === 'sun' ? SUN : MOON;
      wrap.appendChild(sky);
      if (kind === 'sun') {
        // Warm light washing over her as the sun comes up.
        var glow = document.createElement('span');
        glow.className = 'atelier-mascot-glare';
        wrap.appendChild(glow);
      } else {
        [[22, 14, 0.5], [84, 30, 0.75], [30, 2, 0.4], [70, 2, 0.6], [14, 30, 0.9]].forEach(function (s, i) {
          var star = document.createElement('span');
          star.className = 'atelier-mascot-star';
          star.style.setProperty('--x', s[0] + '%');
          star.style.setProperty('--y', s[1] + '%');
          star.style.setProperty('--s', s[2]);
          star.style.setProperty('--d', (0.35 + i * 0.22).toFixed(2) + 's');
          star.innerHTML = SPARK;
          wrap.appendChild(star);
        });
      }
      el.appendChild(wrap);
      setTimeout(function () {
        if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
      }, 3600);
      return;
    }
    if (MARKS[kind]) {
      MARKS[kind].forEach(function (mark, i) {
        var m = document.createElement('span');
        m.className = 'atelier-mascot-mark';
        m.style.setProperty('--x', mark[0] + '%');
        m.style.setProperty('--y', mark[1] + '%');
        m.style.setProperty('--d', (i * 0.28).toFixed(2) + 's');
        m.style.setProperty('--r', ((i % 2 ? 1 : -1) * (8 + Math.random() * 10)).toFixed(0) + 'deg');
        m.innerHTML = mark[2];
        wrap.appendChild(m);
      });
      el.appendChild(wrap);
      setTimeout(function () {
        if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
      }, 3200);
      return;
    }
    var count = kind === 'heart' ? 7 : 5;
    for (var i = 0; i < count; i += 1) {
      var p = document.createElement('span');
      var side = i % 2 ? 1 : -1;
      if (kind === 'heart') {
        p.style.setProperty('--x', (53.5 + side * (9 + Math.random() * 9)) + '%');
        p.style.setProperty('--y', (47 + Math.random() * 4) + '%');
        p.style.setProperty('--dx', (side * (14 + Math.random() * 26)) + 'px');
        p.style.setProperty('--rise', -(110 + Math.random() * 90) + 'px');
        p.style.setProperty('--s', (0.7 + Math.random() * 0.6).toFixed(2));
      } else {
        // Strung along an arc over her crown and down past her ears, clear
        // of the face: glints on the hair, not stars in her eyes.
        var a = Math.PI * (1.08 + (i / (count - 1)) * 0.84) + (Math.random() - 0.5) * 0.18;
        p.style.setProperty('--x', (53.5 + Math.cos(a) * (37 + Math.random() * 5)) + '%');
        p.style.setProperty('--y', (30 + Math.sin(a) * (27 + Math.random() * 4)) + '%');
        p.style.setProperty('--s', (i === 1 || i === 3 ? 0.95 : 0.55 + Math.random() * 0.25).toFixed(2));
      }
      p.style.setProperty('--d', (i * 0.16 + Math.random() * 0.12).toFixed(2) + 's');
      p.style.setProperty('--r', (side * (8 + Math.random() * 18)).toFixed(0) + 'deg');
      p.innerHTML = kind === 'heart' ? HEART : SPARK;
      wrap.appendChild(p);
    }
    // Light catching in her eyes, only on a front-facing open-eyed face, and
    // once that face has faded in.
    if (kind === 'spark' && (reacting === GRIN || reacting === GASP)) {
      EYE_GLINTS.forEach(function (at, j) {
        var g = document.createElement('span');
        g.className = 'is-eye';
        g.style.setProperty('--x', at[0] + '%');
        g.style.setProperty('--y', at[1] + '%');
        g.style.setProperty('--d', (0.75 + j * 0.08).toFixed(2) + 's');
        g.innerHTML = SPARK;
        wrap.appendChild(g);
      });
    }
    el.appendChild(wrap);
    setTimeout(function () {
      if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
    }, 3600);
  }

  function welcome(name) {
    pendingWelcome = '';
    var first = firstName(name);
    var beats = [
      { face: GRIN, text: first ? 'hi ' + first + '! so happy you’re here' : 'hi! so happy you’re here', fx: 'spark' },
      { face: SHY, text: 'this isn’t just a portfolio, you know…', fx: 'heart', blush: true },
      { face: WINK, text: 'it’s a little gist of my life: the work, and the girl behind it' },
      { face: GIGGLE, text: first ? 'make yourself at home, ' + first + ' ♡' : 'make yourself at home ♡' },
    ];
    var at = 0;
    beats.forEach(function (beat, i) {
      var hold = holdFor(beat.text);
      var last = i === beats.length - 1;
      momentTimers.push(setTimeout(function () {
        // Each beat outlasts its own words so the next one takes over from
        // it, rather than her flicking back to her normal face in between.
        react(beat.face, last ? hold : hold + 600);
        say(beat.text, hold);
        clearTimeout(blushTimer);
        el.classList.toggle('is-blushing', !!beat.blush);
        if (beat.fx) burst(beat.fx);
      }, at));
      at += hold + 280;
    });
    momentTimers.push(setTimeout(function () {
      el.classList.remove('is-blushing');
    }, at));
  }

  document.addEventListener('portfolio-unlocked', function (e) {
    var name = e && e.detail && e.detail.name;
    if (!name) return;
    markGreeted();
    clearTimeout(greetTimer);
    // After the lock screen has gone and the hero's entrance has played.
    greetTimer = setTimeout(function () {
      if (visible) welcome(name);
      else pendingWelcome = name;
    }, 1900);
  });

  function greetSoon() {
    if (pendingWelcome) {
      welcome(pendingWelcome);
      return;
    }
    try {
      if (sessionStorage.getItem(GREETED_KEY)) return;
    } catch (err) {
      // See markGreeted.
    }
    if (document.body.classList.contains('portfolio-is-locked')) {
      document.addEventListener('portfolio-unlocked', greetSoon, { once: true });
      return;
    }
    clearTimeout(greetTimer);
    greetTimer = setTimeout(function () {
      if (!visible || faceBusy() || now() - lastPokeAt < 4000) return;
      markGreeted();
      var line = pickLine('greet', GREETINGS);
      var hold = holdFor(line.text);
      react(line.face, hold);
      say(line.text, hold);
    }, 2200);
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible) {
        start();
        greetSoon();
      } else {
        clearTimeout(greetTimer);
        stop();
      }
    }).observe(el);
  } else {
    start();
  }
})();
