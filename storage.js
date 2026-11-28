(function () {
  'use strict';
  var DB = 'jamei-backup', ST = 'kv', KEY = 'snapshot', ready = false, timer = null;
  var ls; try { ls = window.localStorage; } catch (e) { return; }

  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}

  function open() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(ST); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function idbGet() {
    return open().then(function (db) {
      return new Promise(function (res, rej) {
        var q = db.transaction(ST).objectStore(ST).get(KEY);
        q.onsuccess = function () { res(q.result); };
        q.onerror = function () { rej(q.error); };
      });
    });
  }
  function idbSet(v) {
    return open().then(function (db) {
      return new Promise(function (res, rej) {
        var t = db.transaction(ST, 'readwrite');
        t.objectStore(ST).put(v, KEY);
        t.oncomplete = function () { res(); };
        t.onerror = function () { rej(t.error); };
      });
    });
  }
  function snapshot() {
    var o = {};
    for (var i = 0; i < ls.length; i++) { var k = ls.key(i); o[k] = ls.getItem(k); }
    return o;
  }
  function flush() {
    if (!ready) return;
    var s = snapshot();
    if (!Object.keys(s).length) return;
    idbSet(s).catch(function () {});
  }
  function schedule() { if (!ready) return; clearTimeout(timer); timer = setTimeout(flush, 400); }

  var _set = Storage.prototype.setItem, _rem = Storage.prototype.removeItem;
  Storage.prototype.setItem = function () { var r = _set.apply(this, arguments); if (this === ls) schedule(); return r; };
  Storage.prototype.removeItem = function () { var r = _rem.apply(this, arguments); if (this === ls) schedule(); return r; };

  addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(); });
  addEventListener('pagehide', flush);

  var empty = ls.getItem('jamei') === null;
  if (!empty) { ready = true; flush(); return; }
  idbGet().then(function (snap) {
    if (snap && snap.jamei != null) {
      Object.keys(snap).forEach(function (k) { _set.call(ls, k, snap[k]); });
      ready = true;
      if (!sessionStorage.getItem('jm_restored')) { sessionStorage.setItem('jm_restored', '1'); location.reload(); }
    } else { ready = true; }
  }).catch(function () { ready = true; });
})();
