// The test-and-games link (/aser/). This file holds what the test page and both Hindi maths games share: which games are open, how long the
// child has played, and when the next test is due. In a game it does nothing unless the page was opened from /aser/ (?path=1).
{
  const q = new URLSearchParams(location.search), onTest = /\/aser\/?(index\.html)?$/.test(location.pathname);
  if (onTest || q.get('path') === '1') {
    // who is playing: ?id= from the bot, else the number typed on /aser/. The number stays out of the address, so a shared link never carries it
    let typed = ''; try { typed = localStorage.getItem('pp_aser_now') || ''; } catch (e) {}
    const ID = (q.get('id') || typed || 'noid').slice(0, 64);
    // Every child has their own purse and levels here, so brothers and sisters on one phone don't open games for each other
    const own = new Set(['padhaipal_maths_v1', 'mango-market']), SP = Storage.prototype, get0 = SP.getItem, set0 = SP.setItem, name = k => own.has(k) ? `${k}@aser:${ID}` : k;
    SP.getItem = function (k) { return get0.call(this, name(k)); };
    SP.setItem = function (k, v) { return set0.call(this, name(k), v); };

    const KEY = 'pp_aser:' + ID, SPEED = ID === 'test' ? Math.max(1, Math.min(600, +q.get('speed') || 1)) : 1; // id=test&speed=60: a minute counts as an hour
    // Games by what the child learns next. 0 can't yet read 1–9 · 1 reads 1–9 · 2 reads 11–99 · 3 subtracts · 4 divides
    // [page, #id, level to reach]. `need` = how many of them must reach that level to open the next group (a test can open it too)
    const STAGES = [
      { need: 3, games: [['ganit', 'ginti', 2], ['ganit', 'bulbule', 2], ['mango', 'chart', 1], ['ganit', 'bus', 1], ['ganit', 'balloons', 1]] },
      { need: 3, games: [['mango', 'tokri', 2], ['ganit', 'hop', 2], ['mango', 'chart', 2], ['mango', 'taraju', 2], ['ganit', 'train', 2], ['ganit', 'ladder', 2], ['ganit', 'bus', 2], ['ganit', 'balloons', 2]] },
      { need: 3, games: [['mango', 'ghatao', 2], ['mango', 'jodo', 2], ['ganit', 'race', 2], ['ganit', 'sport', 2], ['ganit', 'raaz', 2], ['ganit', 'battle', 0]] },
      { need: 3, games: [['ganit', 'guna', 2], ['mango', 'guna', 2], ['ganit', 'bhaag', 2], ['mango', 'bhaag', 2], ['ganit', 'race', 0], ['ganit', 'sport', 0], ['ganit', 'raaz', 0], ['ganit', 'battle', 0]] },
      { need: 9, games: [['ganit', 'race', 0], ['ganit', 'sport', 0], ['ganit', 'battle', 0], ['ganit', 'raaz', 0]] },
    ];
    const DUE = [30, 60, 120, 300, 600, 1200, 3000, 6000, 12000].map(m => m * 60); // minutes of play, counted from the first test
    const read = () => { try { return Object.assign({ play: 0, tests: [], stage: 0, cur: null }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return { play: 0, tests: [], stage: 0, cur: null }; } };
    const write = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };
    const tier = (page, id) => { try { return ((JSON.parse(localStorage.getItem('padhaipal_maths_v1') || '{}').tier || {})[(page === 'mango' ? 'm_' : '') + id]) | 0; } catch (e) { return 0; } };
    const passed = i => STAGES[i].games.filter(([p, id, n]) => n && tier(p, id) >= n).length;
    // the furthest group open to the child. It never goes back down. Groups below the latest test result are closed: the child has passed them.
    const floor = () => { const t = read().tests; return t.length ? t[t.length - 1].level : 0; };
    function stage() {
      const s = read(); let n = s.stage;
      while (n < STAGES.length - 1 && passed(n) >= STAGES[n].need) { n++; window.ppTrack && window.ppTrack('path_unlock', { stage: n, by: 'games', play_minutes: Math.round(s.play / 60) }); }
      if (n !== s.stage) { s.stage = n; write(s); }
      return n;
    }
    const isOpen = (page, id) => STAGES.slice(floor(), stage() + 1).some(g => g.games.some(x => x[0] === page && x[1] === id));
    const nextDue = s => !s.tests.length ? 0 : (last => DUE.find(t => t > last) || (Math.floor(last / 360000) + 1) * 360000)(s.tests[s.tests.length - 1].play);
    const testDue = () => { const s = read(); return !s.tests.length || s.play >= nextDue(s); };
    window.PP_PATH = { ID, fromLink: !!q.get('id'), STAGES, SPEED, read, write, tier, stage, floor, passed, isOpen, nextDue, testDue };

    if (!onTest) {
      const page = location.pathname.split('/').filter(Boolean)[0], FREE = ['shop', 'avatar', 'bag', 'badges'];
      const home = () => { const p = new URLSearchParams(location.search); p.delete('path'); return '../aser/?' + p; };
      const act = () => location.hash.slice(1).split('=')[0];
      const goHome = () => location.replace(home());
      const allowed = () => { const a = act(); return !!a && read().tests.length > 0 && (FREE.includes(a) || isOpen(page, a)); };
      if (!allowed()) goHome(); // the game's own menu is replaced by the one on /aser/
      addEventListener('hashchange', e => { if (!allowed() || (testDue() && !FREE.includes(act()))) { e.stopImmediatePropagation(); goHome(); } }, true);
      addEventListener('load', () => { if (page === 'mango' && stage() === 0) try { LMAX.chart = 0; } catch (e) {} }); // beginners: the 100 chart asks for 1–20 only

      // play time: seconds with a game on screen and a touch in the last minute
      let touched = Date.now(), shown = false; const STEP = 5;
      for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => { touched = Date.now(); }, true);
      const busy = () => { try { return !!LIVE; } catch (e) { return false; } }; // a friend has a live invite open: don't walk out on them
      function call() { // a finished game, or nothing finished for 5 minutes: time for the test
        if (shown || busy() || !testDue()) return; shown = true;
        const d = document.createElement('div');
        d.innerHTML = '<div style="font-size:84px;line-height:1">📝</div><b style="font-size:30px">बहुत अच्छा खेले!</b><span style="font-size:22px">अब कुछ सवाल हल करो,<br>फिर और खेलेंगे</span><a style="background:#ffb703;box-shadow:0 5px 0 #d98e00;border-radius:22px;padding:16px 40px;font-size:28px;font-weight:800;color:#1d3557;text-decoration:none">चलो ▶</a>';
        d.style.cssText = 'position:fixed;inset:0;z-index:999;display:grid;place-content:center;justify-items:center;gap:20px;text-align:center;background:#eaf8fe;color:#1d3557;font-family:"Baloo 2",system-ui,sans-serif';
        d.querySelector('a').href = home(); document.body.append(d);
        try { typeof say === 'function' && say('बहुत अच्छा खेले! अब कुछ सवाल हल करो, फिर और खेलेंगे'); } catch (e) {}
      }
      setInterval(() => {
        if (document.hidden || Date.now() - touched > 60000 || FREE.includes(act()) || shown) return;
        const s = read(); s.play += STEP * SPEED; write(s);
        if (s.tests.length && s.play >= nextDue(s) + 300 * Math.max(1, SPEED / 5)) call();
      }, STEP * 1000);
      const t0 = window.ppTrack;
      window.ppTrack = (e, p) => { // a game (or, in Mango Market, a question) just ended
        t0 && t0(e, p);
        if (['game_complete', 'battle_complete'].includes(e) || (page === 'mango' && e === 'round_complete')) { stage0(); setTimeout(call, 4000); }
      };
      const stage0 = () => setTimeout(stage, 50); // after the game has saved its new level
    }
  }
}
