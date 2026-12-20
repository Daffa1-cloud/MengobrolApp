(function () {
  var done = false, busy = false, tries = 0;
  function say(t) {
    var x = document.createElement('div');
    x.textContent = t;
    x.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#222;color:#fff;padding:10px 16px;border-radius:12px;font:14px sans-serif;z-index:99999;max-width:88%;text-align:center';
    document.body.appendChild(x);
    setTimeout(function () { x.remove(); }, 4000);
  }
  function plugin() {
    var c = window.Capacitor;
    if (!c) return null;
    if (c.Plugins && c.Plugins.PushNotifications) return c.Plugins.PushNotifications;
    if (c.registerPlugin) return c.registerPlugin('PushNotifications');
    return null;
  }
  async function save(id, token) {
    var db = await window.claude.use('db');
    var ref = db.doc('fcm/' + id);
    var s = await ref.get();
    var d = (s.exists && s.data()) || {};
    var t = (d.tokens || []).filter(function (x) { return x !== token; });
    t.push(token);
    if (t.length > 5) t = t.slice(-5);
    await ref.set({ tokens: t, ts: Date.now() });
  }
  async function start(id) {
    var P = plugin();
    if (!P || busy || done) return;
    busy = true;
    tries++;
    try {
      var perm = await P.requestPermissions();
      if (perm.receive !== 'granted') {
        say('Izin notifikasi ditolak. Aktifkan di Pengaturan HP.');
        done = true; busy = false; return;
      }
      try {
        await P.createChannel({
          id: 'pesan', name: 'Pesan', description: 'Pesan masuk',
          importance: 5, visibility: 1, vibration: true, lights: true
        });
      } catch (e) {}
      P.addListener('registration', async function (t) {
        try { await save(id, t.value); done = true; say('Notifikasi aktif ✓'); }
        catch (e) { say('Gagal menyimpan: ' + (e && e.message || e)); }
      });
      P.addListener('registrationError', function (e) {
        say('Notifikasi gagal: ' + JSON.stringify(e));
      });
      await P.register();
    } catch (e) {
      say('Notifikasi gagal: ' + (e && e.message || e));
      if (tries >= 3) done = true;
    }
    busy = false;
  }
  setInterval(function () {
    if (window.MG_USER && !done) start(window.MG_USER);
  }, 1500);
})();
