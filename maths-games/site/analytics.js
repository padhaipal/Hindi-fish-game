// Anonymous usage analytics for the maths games, same PostHog project and event names as the Hindi games.
// Off unless the build was given POSTHOG_KEY (see build.mjs). Loads after the page so it never delays a game.
{
  const cfg = window.PP_ANALYTICS || {};
  const game = location.pathname.split('/').filter(Boolean)[0] || 'maths';      // ganit | mango
  const id = (new URLSearchParams(location.search).get('id') || '').slice(0, 64); // the bot adds ?id=<student id>
  const vs = /^#(vs|live)=/.test(location.hash);                                    // opened from a friend's challenge link, which carries no id
  const base = { game, child: id || (vs ? '(friend link)' : '(no id)'), test_link: vs ? id === 'test' : !id || id === 'test' };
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
