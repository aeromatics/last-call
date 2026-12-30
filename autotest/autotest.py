"""Automatic tests: play the game, check that nothing is broken, and send the result to Telegram.

  python autotest.py --setup    first use: connect a Telegram bot
  python autotest.py            test once and report
  python autotest.py --watch    stay open and test after every file change
  python autotest.py --quiet    show the result here only, send nothing
"""
import argparse, json, math, os, re, subprocess, sys, time, traceback, urllib.error, urllib.request, uuid
from datetime import datetime
from pathlib import Path

HERE = Path(__file__).resolve().parent
GAME = HERE.parent
CONFIG = HERE / 'config.json'
SHOTS = HERE / 'results'
API = os.environ.get('TELEGRAM_API', 'https://api.telegram.org')
SETTLE = float(os.environ.get('AUTOTEST_SETTLE', 10))   # seconds without a change before testing starts


# ---------- Telegram ----------
class TelegramError(Exception):
    pass

def telegram(token, method, fields=None, photo=None):
    """Error messages never contain the token."""
    fields = {k: str(v) for k, v in (fields or {}).items()}
    url = f'{API}/bot{token}/{method}'
    if photo:
        b = uuid.uuid4().hex
        body = b''.join(f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode() for k, v in fields.items())
        body += f'--{b}\r\nContent-Disposition: form-data; name="photo"; filename="shot.png"\r\nContent-Type: image/png\r\n\r\n'.encode()
        body += Path(photo).read_bytes() + f'\r\n--{b}--\r\n'.encode()
        req = urllib.request.Request(url, body, {'Content-Type': f'multipart/form-data; boundary={b}'})
    elif fields:
        req = urllib.request.Request(url, json.dumps(fields).encode(), {'Content-Type': 'application/json'})
    else:
        req = urllib.request.Request(url)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.load(r)['result']
    except urllib.error.HTTPError as e:
        why = {401: 'the token is wrong', 404: 'the token is wrong', 403: 'you have not pressed Start in the bot, or you blocked it', 409: 'another program is using this bot, please make a new one'}
        try:
            detail = str(json.load(e).get('description', ''))[:200]
        except (OSError, ValueError, AttributeError):
            detail = ''
        raise TelegramError(f"{why.get(e.code, 'Telegram refused')} ({method} {e.code} {detail})".replace(token, '***')) from None
    except (OSError, ValueError, KeyError) as e:
        raise TelegramError(f'Cannot reach Telegram ({type(e).__name__})') from None

def load_config():
    try:
        return json.loads(CONFIG.read_text('utf-8'))
    except FileNotFoundError:
        return {}
    except ValueError:
        sys.exit('config.json is damaged, please run 1-setup.bat again')

def clipboard():
    try:
        return subprocess.run(['powershell', '-NoProfile', '-Command', 'Get-Clipboard -Raw'], capture_output=True, text=True, errors='replace', timeout=20).stdout or ''
    except (OSError, subprocess.SubprocessError):
        return ''

def find_token(text):
    m = re.search(r'(?<!\d)\d{6,12}:[A-Za-z0-9_-]{30,}', text)
    return m.group(0) if m else ''

def ask_token():
    while True:
        typed = input('Copy the token (or the whole BotFather message) in Telegram, come back here and press Enter: ')
        token = find_token(typed) or find_token(clipboard())
        if token:
            print(f'Got it. The token starts with {token.split(":")[0]}.')
            return token
        print('No token found. It looks like 1234567890:AAxxxxxxxx. Please copy it again, or right-click in this window to paste it.\n')

def setup():
    print('In Telegram, open @BotFather, send /newbot and follow the steps to get a token.')
    print('The token is the password of the bot. Never send it to anyone or paste it in a chat.\n')
    token = ask_token()
    try:
        name = telegram(token, 'getMe')['username']
        input(f'\nFound @{name}. Open it in Telegram, press Start, send it "hi", then come back and press Enter.')
        chats = {}
        for u in telegram(token, 'getUpdates'):
            c = (u.get('message') or {}).get('chat') or {}
            if c.get('type') == 'private':
                chats[c['id']] = c.get('first_name', '') + (f" @{c['username']}" if c.get('username') else '')
        for cid, who in reversed(list(chats.items())):
            if input(f'Send the results to "{who}"? (y/n) ').strip().lower() == 'y':
                telegram(token, 'sendMessage', {'chat_id': cid, 'text': '✅ Connected. Test results will arrive here.'})
                old = load_config()
                old.update(token=token, chat_id=cid)
                old.setdefault('extra_pages', [])
                CONFIG.write_text(json.dumps(old, indent=2, ensure_ascii=False), 'utf-8')
                print('\nDone. Check that the message arrived in Telegram.')
                return 0
        print('\nYour message was not found. Make sure you sent "hi", then run this again.')
    except TelegramError as e:
        print(f'\nFailed: {e}')
    return 1


# ---------- tests ----------
class Fail(Exception):
    pass

def need(ok, why):
    if not ok:
        raise Fail(why)

def launch(p):
    exe = os.environ.get('AUTOTEST_BROWSER')
    if exe:
        return p.chromium.launch(executable_path=exe, args=['--no-sandbox'])
    for ch in ('msedge', 'chrome'):
        try:
            return p.chromium.launch(channel=ch)
        except Exception:
            pass
    raise RuntimeError('Cannot open Edge or Chrome')

class Page:
    """Open a page with outside network access blocked (a booth without Wi-Fi) and collect errors."""
    def __init__(self, browser, url, w, h):
        self.ctx = browser.new_context(viewport={'width': w, 'height': h})
        self.errors = []
        self.pg = self.ctx.new_page()
        self.pg.set_default_timeout(8000)
        if url.startswith('file:'):
            self.pg.route(lambda u: u.startswith('http'), lambda r: r.abort())
        self.pg.on('pageerror', lambda e: self.errors.append(str(e).splitlines()[0]))
        self.url = url
        self.pg.goto(url, wait_until='load')
    def state(self):
        return self.pg.evaluate('window.lastCall ? lastCall.peek() : null')
    def wait(self, phase, secs=8):
        end = time.time() + secs
        while time.time() < end:
            s = self.state()
            if s and s['phase'] == phase and s['g']:
                return s
            time.sleep(.03)
        raise Fail(f'waited {secs} seconds, but the game never reached "{phase}"')
    def tap(self, d):
        s = self.state()
        while s.get('moves') and s['phase'] == 'dark' and s['pt'] < 1:
            time.sleep(.03)
            s = self.state()
        b, (x, y) = self.pg.locator('#cv').bounding_box(), s['where'][d]
        self.pg.mouse.click(b['x'] + b['width'] * x, b['y'] + b['height'] * y)
    def start(self):
        self.pg.click('#go')
        if self.pg.locator('#skip').is_visible():
            self.pg.click('#skip')
        need(self.state()['g'], 'pressed Play, but the game did not start')
    def finish(self):
        self.pg.evaluate('lastCall.end()')
        self.pg.wait_for_selector('#end', state='visible')

def t_open(P):
    P.pg.wait_for_selector('#go')
    need(P.state(), 'game.js did not run')
    need(not P.pg.evaluate('document.documentElement.scrollWidth > innerWidth'), 'the page is too wide and scrolls sideways')

def t_right(P):
    P.start()
    for _ in range(3):
        for d in P.wait('dark')['bad']:
            P.tap(d)
        P.wait('show')
    s = P.state()['g']
    need(s['caught'] >= 3 and s['score'] >= 300, f"right taps, but only {s['caught']} caught and {s['score']} points")
    P.shot = SHOTS / 'play.png'
    P.wait('watch'); time.sleep(1.2)
    P.pg.screenshot(path=str(P.shot))

def t_wrong(P):
    P.start()
    s = P.wait('dark')
    P.tap(s['bad'][0]); P.wait('show')
    s = P.wait('dark')
    before = s['g']['score']
    P.tap(next(d for d in range(8) if d not in s['bad']))
    g = P.wait('show')['g']
    need(g['streak'] == 0 and g['score'] == before, 'a wrong tap did not reset the streak, or it changed the score')

def t_idle(P):
    P.start()
    P.wait('dark'); P.wait('show'); P.wait('watch')

def t_keys(P):
    P.start()
    P.pg.keyboard.press(str(P.wait('dark')['bad'][0] + 1))
    need(P.state()['g']['caught'] == 1, 'the number keys did nothing')

def t_all_stalls(P):
    P.start()
    seen, end = set(), time.time() + 45
    while len(seen) < 8 and time.time() < end:
        s = P.wait('dark')
        P.pg.evaluate('lastCall.skip(50)')
        d = next((x for x in range(8) if x not in seen), 0)
        P.tap(d)
        got = [p['d'] for p in P.state()['picks']]
        need(got == [d], f'tapped stall {d + 1}, but the game received {[x + 1 for x in got] or "nothing"}')
        seen.add(d)
        P.wait('watch')
    need(len(seen) == 8, 'could not test all 8 stalls in 45 seconds')

def t_score(P):
    P.start()
    P.tap(P.wait('dark')['bad'][0])
    score = P.state()['g']['score']
    P.finish()
    need(P.pg.inner_text('#fs') == str(score), 'the score on the end screen is wrong')
    P.pg.fill('#ini', 'bot'); P.pg.click('#nf button')
    need('BOT' in P.pg.inner_text('#top'), 'the name did not reach the score list')
    P.pg.reload(wait_until='load')
    need(str(score) in P.pg.inner_text('#top'), 'the score list was gone after reopening')

def t_last_round(P):
    P.start()
    P.wait('watch')
    P.pg.evaluate('lastCall.skip(0.05)')
    s = P.wait('dark')
    need(s['g']['t'] == 0, 'the clock did not reach zero')
    P.tap(s['bad'][0])
    need(P.state()['g']['caught'] == 1, 'time was up, but the last round did not accept a tap')
    P.pg.wait_for_selector('#end', state='visible')

def t_early(P):
    P.start()
    end = time.time() + 6
    while time.time() < end:
        s = P.state()
        if s['phase'] == 'watch' and s['pt'] > .7:
            break
        time.sleep(.02)
    P.tap(s['bad'][0])
    g = P.state()['g']
    need(g['early'] == 1 and g['score'] > 150, f"an early call did not pay more ({g['score']} points)")

def t_cards(P):
    P.start()
    P.wait('dark')
    P.pg.evaluate('lastCall.skip(44)')
    P.wait('cards')
    need(P.pg.locator('#hand button').count() == 3, 'three cards did not appear')
    before = P.state()['g']['t']
    time.sleep(.5)
    need(P.state()['g']['t'] == before, 'the clock did not stop while choosing a card')
    P.pg.locator('#hand button').first.click()
    need(len(P.state()['g']['cards']) == 1, 'chose a card but did not receive it')
    P.wait('watch')

def t_night(P):
    bad = P.pg.evaluate('''() => { const L = lastCall, err = [];
      for (let n = 0; n < 25; n++) { L.start(); let i = 0, s;
        while ((s = L.peek()).g && i++ < 9000) {
          if (s.phase === 'cards') L.take(n % 3);
          if (new Set(s.all).size !== s.all.length || (s.phase === 'watch' && !s.bad.length)) err.push('impossible round');
          if (s.phase === 'dark' && s.pt > .3) L.pick(Math.random() < .85 ? s.bad.find(d => !s.picks.some(p => p.d === d)) ?? 0 : 0);
          L.step(1 / 30) }
        if (L.peek().g) err.push('game ' + (n + 1) + ' did not end') }
      return err }''')
    need(not bad, bad[0] if bad else '')

def t_repeat(P):
    P.start()
    for i in range(10):
        P.finish()
        P.pg.click('#again')
        g = P.state()['g']
        need(g and g['score'] == 0 and g['streak'] == 0 and g['t'] > 58, f'player {i + 2} started with data left from the last game')

def t_board(P):
    board = P.ctx.new_page()
    board.route(lambda u: u.startswith('http'), lambda r: r.abort())
    board.goto((GAME / 'scores.html').as_uri(), wait_until='load')
    P.pg.bring_to_front()
    P.start()
    P.tap(P.wait('dark')['bad'][0])
    score = str(P.state()['g']['score'])
    P.finish()
    P.pg.fill('#ini', 'tv'); P.pg.click('#nf button')
    end = time.time() + 5
    while score not in board.inner_text('#list') and time.time() < end:
        time.sleep(.1)
    need(score in board.inner_text('#list'), 'the new score did not reach the second screen within 5 seconds')
    board.click('#clr'); board.click('#clr')
    need(score not in board.inner_text('#list'), 'pressing Clear today twice did not clear the list')

DESK, PHONE = (1280, 800), (390, 780)
TESTS = [('Opens on a computer', t_open, DESK), ('Opens on a phone', t_open, PHONE), ('A right tap scores', t_right, DESK),
         ('A wrong tap resets the streak', t_wrong, DESK), ('Continues when nobody taps', t_idle, DESK), ('Keys 1 to 8 work', t_keys, DESK),
         ('All 8 stalls can be tapped on a phone', t_all_stalls, PHONE), ('Scores and the list are saved', t_score, DESK), ('Early calls work', t_early, DESK), ('Cards can be chosen and the clock stops', t_cards, PHONE), ('25 fast simulated nights', t_night, DESK), ('The last round can be finished after time is up', t_last_round, DESK), ('10 players in a row', t_repeat, DESK), ('The second screen updates', t_board, DESK)]

def t_page(P):
    time.sleep(1)
    need(P.pg.evaluate('document.body && (document.body.innerText.trim().length > 0 || !!document.querySelector("canvas,svg,img"))'), 'the page is blank')

def run_all(extra):
    from playwright.sync_api import sync_playwright
    SHOTS.mkdir(exist_ok=True)
    for f in SHOTS.glob('*.png'):
        f.unlink()
    jobs = [(n, f, size, (GAME / 'index.html').as_uri()) for n, f, size in TESTS]
    for x in extra:
        jobs.append((f'Extra page {Path(x).name or x}', t_page, DESK, x if x.startswith(('http://', 'https://')) else Path(x).resolve().as_uri()))
    out, photo = [], None
    with sync_playwright() as p:
        b = launch(p)
        for i, (name, fn, size, url) in enumerate(jobs):
            P, why = None, ''
            try:
                P = Page(b, url, *size)
                fn(P)
                need(not P.errors, f'script error: {P.errors[0] if P.errors else ""}')
            except Exception as e:
                why = str(e).splitlines()[0][:160] if str(e) else type(e).__name__
                if P and P.errors and P.errors[0] not in why:
                    why += f'; script error: {P.errors[0][:120]}'
                try:
                    shot = SHOTS / f'fail-{i + 1}.png'
                    P.pg.screenshot(path=str(shot))
                    if not any(w for _, w in out):
                        photo = shot
                except Exception:
                    pass
            if not why and getattr(P, 'shot', None) and not photo:
                photo = P.shot
            out.append((name, why))
            print(f"  {'❌' if why else '✅'} {name}{': ' + why if why else ''}", flush=True)
            if P:
                P.ctx.close()
        b.close()
    return out, photo


# ---------- report ----------
def once(cfg, quiet, changed=()):
    t = time.time()
    print(f'\n[{datetime.now():%H:%M:%S}] Testing...')
    photo = None
    try:
        res, photo = run_all(cfg.get('extra_pages', []))
        bad = [r for r in res if r[1]]
        lines = [f"{'❌ ' + str(len(bad)) + ' failed' if bad else '✅ All passed'} ({len(res) - len(bad)}/{len(res)})"]
        lines += [f'❌ {n}: {w}' for n, w in bad]
    except Exception as e:
        traceback.print_exc()
        bad = [1]
        lines = ['⚠️ The test program could not run: ' + (str(e).splitlines() or [type(e).__name__])[0][:200]]
    if changed:
        lines.append('Changed: ' + ', '.join(changed))
    lines.append(f'{time.time() - t:.0f} seconds · {datetime.now():%m-%d %H:%M}')
    msg = f'🦝 {GAME.name} test\n' + '\n'.join(lines)
    print('\n' + msg)
    if not quiet:
        if not cfg.get('token'):
            print('\nTelegram is not connected yet. Please run 1-setup.bat first.')
        else:
            to = {'chat_id': cfg['chat_id']}
            try:
                if photo and len(msg) <= 1000:
                    telegram(cfg['token'], 'sendPhoto', {**to, 'caption': msg}, photo)
                else:
                    telegram(cfg['token'], 'sendMessage', {**to, 'text': msg[:4000]})
                print('\nSent to Telegram.')
            except TelegramError as e:
                print(f'\nCould not send: {e}')
    return 1 if bad else 0

def snapshot():
    out = {}
    for f in GAME.rglob('*'):
        rel = f.relative_to(GAME)
        if f.suffix in ('.html', '.js', '.css') and not {'node_modules', '.git', '.idea', HERE.name} & set(rel.parts):
            try:
                out[rel.as_posix()] = f.read_bytes()
            except OSError:
                pass
    return out

def watch(cfg, quiet):
    print('Watching the folder. Tests start after a game file changes. Press Ctrl+C to stop.')
    tested = last = snapshot()      # take the snapshot before testing, so a change made during a test is not missed
    once(cfg, quiet)
    since = None
    while True:
        time.sleep(2)
        now = snapshot()
        if now != last:
            last, since = now, time.time()
        elif since and time.time() - since >= SETTLE:
            since = None
            changed = sorted(k for k in now.keys() | tested.keys() if now.get(k) != tested.get(k))
            if changed:
                tested = now
                once(cfg, quiet, changed)

if __name__ == '__main__':
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    a = argparse.ArgumentParser()
    for f in ('--setup', '--watch', '--quiet'):
        a.add_argument(f, action='store_true')
    a = a.parse_args()
    try:
        if a.setup:
            sys.exit(setup())
        if not (GAME / 'index.html').exists():
            sys.exit(f'Cannot find {GAME / "index.html"}. Put the autotest folder inside the last-call folder.')
        if a.watch:
            watch(load_config(), a.quiet)
        sys.exit(once(load_config(), a.quiet))
    except KeyboardInterrupt:
        print('\nStopped.')
