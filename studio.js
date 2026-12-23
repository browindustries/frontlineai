// The photo sliders, the studio picker and the walk-around. Each page uses the parts it has.
(function () {
document.querySelectorAll('.switch, .compare input, .spin-bar').forEach(control => control.hidden = false);
var calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
document.querySelectorAll('.compare input').forEach(input => {
  function compare() {
    input.parentNode.style.setProperty('--p', input.value + '%');
    input.setAttribute('aria-valuetext', input.value + '% original, ' + (100 - input.value) + '% studio');
  }
  input.addEventListener('input', compare);
  compare();
});
(function () { // the main photo: one sweep from the lot to the studio, then it's the visitor's
  var stage = document.getElementById('stage');
  if (!stage) return;
  var input = stage.querySelector('input'), lot = stage.querySelector('.lot'), touched = false;
  function set(v) { input.value = v; stage.style.setProperty('--p', v + '%'); input.setAttribute('aria-valuetext', Math.round(v) + '% original, ' + Math.round(100 - v) + '% studio'); }
  ['pointerdown', 'keydown', 'input'].forEach(function (e) { input.addEventListener(e, function (event) { if (event.isTrusted) touched = true; }); });
  function sweep() {
    if (touched) return;
    if (calm) return set(50);
    var from; set(100);
    requestAnimationFrame(function step(now) {
      if (touched) return;
      from = from || now;
      var t = Math.min(1, Math.max(0, now - from - 700) / 2200), e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      set(100 - 68 * e);
      if (t < 1) requestAnimationFrame(step);
    });
  }
  if (lot.complete) sweep(); else lot.addEventListener('load', sweep);
  var name = document.getElementById('roomname'), buttons = document.querySelectorAll('[data-hero]'), wanted = 'grey';
  buttons.forEach(function (b) { b.addEventListener('click', function () {
    var room = wanted = b.dataset.hero, img = stage.querySelector('.room[data-room=' + room + ']');
    if (!img) {
      img = new Image(1800, 1182); img.className = 'room'; img.dataset.room = room;
      img.alt = 'Silver SUV in the ' + b.textContent + ' studio'; img.src = '/img/suv-angle-' + room + '.webp';
      stage.insertBefore(img, lot);
    }
    buttons.forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
    (img.decode ? img.decode() : Promise.resolve()).catch(function () {}).then(function () {
      if (wanted !== room) return;
      stage.querySelectorAll('.room').forEach(function (o) { o.classList.toggle('on', o === img); });
      name.textContent = b.textContent + ' studio';
    });
    document.dispatchEvent(new CustomEvent('frontline', { detail: 'studio_pick' }));
  }); });
})();
(function () { // the walk-around
  var spin = document.getElementById('spin');
  if (!spin) return;
  var bar = document.querySelector('.spin-bar'), range = bar.querySelector('input'), label = document.getElementById('spinname');
  var names = ['Front', 'Front driver side', 'Driver side', 'Rear driver side', 'Rear', 'Rear passenger side', 'Passenger side', 'Front passenger side'];
  var first = spin.querySelector('img'), frames = [first], at = 1, kind = 'studio', touched = false, timer;
  frames = names.map(function (n, k) {
    if (k === 1) return first;
    var f = new Image(1400, 933); f.alt = ''; spin.appendChild(f); return f;
  });
  function load() { frames.forEach(function (f, k) { f.loading = 'eager'; f.src = '/img/spin-' + k + '-' + kind + '.webp'; }); }
  function show(k) {
    at = (k + 8) % 8;
    frames.forEach(function (f, i) { f.classList.toggle('on', i === at); f.alt = i === at ? 'The SUV ' + (kind === 'lot' ? 'on the lot' : 'in the studio') + ', ' + names[i].toLowerCase() : ''; });
    range.value = at; range.setAttribute('aria-valuetext', names[at]); label.textContent = names[at];
  }
  function hold() { if (!touched) { touched = true; clearInterval(timer); document.dispatchEvent(new CustomEvent('frontline', { detail: 'walkaround' })); } }
  range.addEventListener('input', function () { hold(); show(+range.value); });
  bar.querySelectorAll('button').forEach(function (b) { b.addEventListener('click', function () { hold(); show(at + +b.dataset.turn); }); });
  var x = null, start = 0;
  spin.addEventListener('pointerdown', function (e) { hold(); x = e.clientX; start = at; spin.setPointerCapture(e.pointerId); });
  spin.addEventListener('pointermove', function (e) { if (x !== null) show(((start + Math.round((x - e.clientX) / Math.max(40, spin.clientWidth / 12))) % 8 + 8) % 8); });
  ['pointerup', 'pointercancel'].forEach(function (n) { spin.addEventListener(n, function () { x = null; }); });
  spin.addEventListener('dragstart', function (e) { e.preventDefault(); });
  var buttons = document.querySelectorAll('[data-show]');
  buttons.forEach(function (b) { b.addEventListener('click', function () {
    hold(); kind = b.dataset.show; load(); show(at);
    buttons.forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
  }); });
  if (!('IntersectionObserver' in window)) return load();
  new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { o.disconnect(); load(); } }, { rootMargin: '600px' }).observe(spin);
  if (calm) return;
  new IntersectionObserver(function (e, o) { // one lap by itself, so people see that it turns
    if (!e[0].isIntersecting) return;
    o.disconnect();
    var left = 8;
    timer = setInterval(function () { if (touched || !left--) return clearInterval(timer); show(at + 1); }, 650);
  }, { threshold: .5 }).observe(spin);
})();
})();
