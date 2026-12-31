// Anonymous usage analytics for the maths games, same PostHog project and event names as the Hindi games.
// Off unless the build was given POSTHOG_KEY (see build.mjs). Loads after the page so it never delays a game.
{
  const cfg = window.PP_ANALYTICS || {};
  const game = location.pathname.split('/').filter(Boolean)[0] || 'maths';      // ganit | mango | maths | mango-market | hindi | english | aser
  const onPath = game === 'aser' || new URLSearchParams(location.search).get('path') === '1'; // opened through the test-and-games link
  let typed = ''; try { typed = onPath && localStorage.getItem('pp_aser_now') || ''; } catch (e) {} // there, a child with no ?id= types a phone number
  const id = (new URLSearchParams(location.search).get('id') || typed).slice(0, 64); // the bot adds ?id=<student id>
  const vs = /^#(vs|live)=/.test(location.hash);                                    // opened from a friend's challenge link, which carries no id
  const base = { game, child: id || (vs ? '(friend link)' : '(no id)'), test_link: vs ? id === 'test' : !id || id === 'test',
    ...(onPath ? { path: true } : {}) };
  const activity = () => location.hash.slice(1).split('=')[0] || 'menu';                       // hop, race, jodo, shop ...
  const queue = [];
  let ready = false;

  window.ppTrack = (event, props = {}) => {
    if (!cfg.key) return;
    const p = { ...props, activity: props.game || activity(), ...base };          // `game` is always ganit/mango
    ready ? window.posthog.capture(event, p) : queue.push([event, p]);
  };

  if (cfg.key) {
    ppTrack('game_open');
    setInterval(() => document.hidden || ppTrack('game_time', { seconds: 10 }), 10000);
    addEventListener('load', () => {
      const s = document.createElement('script');
      s.src = '../posthog.js';
      s.onload = () => {
        window.posthog.init(cfg.key, {
          api_host: cfg.host, capture_pageview: true, autocapture: false, persistence: 'localStorage+cookie',
          disable_session_recording: true, disable_surveys: true,
        });
        ready = true;
        queue.splice(0).forEach(([e, p]) => window.posthog.capture(e, p));
      };
      document.head.append(s);
    });
  }
}

// Offline Android app only (window.PP_HOME comes from config.js): a button on each menu back to the app's main menu
if (window.PP_HOME) addEventListener('load', () => {
  const a = document.createElement('a');
  a.href = window.PP_HOME; a.textContent = '🏠'; a.setAttribute('aria-label', 'मुख्य मेनू');
  a.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:60;width:50px;height:50px;display:grid;place-items:center;font-size:26px;background:#ffffffee;border-radius:50%;box-shadow:0 3px 0 #0003;text-decoration:none';
  const show = () => { a.style.display = location.hash.length > 1 ? 'none' : 'grid'; };
  addEventListener('hashchange', show); show(); document.body.append(a);
});
