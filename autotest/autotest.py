"""自动测试：玩一遍游戏，检查有没有坏，把结果发到 Telegram。

  python autotest.py --setup    第一次用：连接 Telegram bot
  python autotest.py            测试一次并汇报
  python autotest.py --watch    一直开着，文件一改就自动测试
  python autotest.py --quiet    只在画面显示，不发 Telegram
"""
import argparse, json, math, os, re, subprocess, sys, time, traceback, urllib.error, urllib.request, uuid
from datetime import datetime
from pathlib import Path

HERE = Path(__file__).resolve().parent
GAME = HERE.parent
CONFIG = HERE / 'config.json'
SHOTS = HERE / 'results'
API = os.environ.get('TELEGRAM_API', 'https://api.telegram.org')
SETTLE = float(os.environ.get('AUTOTEST_SETTLE', 10))   # 停止修改几秒后才开始测试


# ---------- Telegram ----------
class TelegramError(Exception):
    pass

def telegram(token, method, fields=None, photo=None):
    """错误信息里不会出现 token。"""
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
        why = {401: 'token 不对', 404: 'token 不对', 403: '你还没有按 bot 的 Start，或封锁了它', 409: '这个 bot 正被另一个程序使用，请另开一个新 bot'}
        try:
            detail = str(json.load(e).get('description', ''))[:200]
        except (OSError, ValueError, AttributeError):
            detail = ''
        raise TelegramError(f"{why.get(e.code, 'Telegram 拒绝了')}（{method} {e.code} {detail}）".replace(token, '***')) from None
    except (OSError, ValueError, KeyError) as e:
        raise TelegramError(f'连不上 Telegram（{type(e).__name__}）') from None

def load_config():
    try:
        return json.loads(CONFIG.read_text('utf-8'))
    except FileNotFoundError:
        return {}
    except ValueError:
        sys.exit('config.json 坏了，请重新运行 1-setup.bat')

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
        typed = input('在 Telegram 复制 token（或 BotFather 的整段消息），然后回来直接按 Enter：')
        token = find_token(typed) or find_token(clipboard())
        if token:
            print(f'读到了，token 开头是 {token.split(":")[0]}。')
            return token
        print('没有读到 token。它的样子像 1234567890:AAxxxxxxxx，请再复制一次。也可以在这个窗口按鼠标右键贴上。\n')

def setup():
    print('先在 Telegram 找 @BotFather，发 /newbot，照指示做，会得到一串 token。')
    print('token 等于 bot 的密码，不要发给任何人，也不要贴在聊天里。\n')
    token = ask_token()
    try:
        name = telegram(token, 'getMe')['username']
        input(f'\n找到 @{name}。现在到 Telegram 打开它，按 Start，再发一句 hi，然后回来按 Enter。')
        chats = {}
        for u in telegram(token, 'getUpdates'):
            c = (u.get('message') or {}).get('chat') or {}
            if c.get('type') == 'private':
                chats[c['id']] = c.get('first_name', '') + (f" @{c['username']}" if c.get('username') else '')
        for cid, who in reversed(list(chats.items())):
            if input(f'把结果发给「{who}」吗？(y/n) ').strip().lower() == 'y':
                telegram(token, 'sendMessage', {'chat_id': cid, 'text': '✅ 连接成功，以后测试结果会发到这里。'})
                old = load_config()
                old.update(token=token, chat_id=cid)
                old.setdefault('extra_pages', [])
                CONFIG.write_text(json.dumps(old, indent=2, ensure_ascii=False), 'utf-8')
                print('\n完成。看看 Telegram 有没有收到消息。')
                return 0
        print('\n没有找到你的消息。请确认已经发了 hi，再运行一次。')
    except TelegramError as e:
        print(f'\n失败：{e}')
    return 1


# ---------- 测试 ----------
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
    raise RuntimeError('打不开 Edge 或 Chrome')

class Page:
    """打开一个页面，挡掉外部网络（等于没有 Wi-Fi 的摊位），收集错误。"""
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
        raise Fail(f'等了 {secs} 秒，游戏没有进入「{phase}」')
    def tap(self, d):
        b = self.pg.locator('#cv').bounding_box()
        a = -math.pi / 2 + (d - .5) * math.pi / 4
        self.pg.mouse.click(b['x'] + b['width'] * (.5 + .415 * math.cos(a)), b['y'] + b['height'] * (.5 + .415 * math.sin(a)))
    def start(self):
        self.pg.click('#go')
        need(self.state()['g'], '按了 Play，游戏没有开始')
    def finish(self):
        self.pg.evaluate('lastCall.end()')
        self.pg.wait_for_selector('#end', state='visible')

def t_open(P):
    P.pg.wait_for_selector('#go')
    need(P.state(), 'game.js 没有正常运行')
    need(not P.pg.evaluate('document.documentElement.scrollWidth > innerWidth'), '画面太宽，会左右滑动')

def t_right(P):
    P.start()
    for _ in range(3):
        for d in P.wait('dark')['bad']:
            P.tap(d)
        P.wait('show')
    s = P.state()['g']
    need(s['caught'] >= 3 and s['score'] >= 300, f"点对了，但只记到 {s['caught']} 只、{s['score']} 分")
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
    need(g['streak'] == 0 and g['score'] == before, '点错了，但连击没有归零，或分数变了')

def t_idle(P):
    P.start()
    P.wait('dark'); P.wait('show'); P.wait('watch')

def t_keys(P):
    P.start()
    P.pg.keyboard.press(str(P.wait('dark')['bad'][0] + 1))
    need(P.state()['g']['caught'] == 1, '按数字键没有反应')

def t_all_stalls(P):
    P.start()
    seen, end = set(), time.time() + 45
    while len(seen) < 8 and time.time() < end:
        s = P.wait('dark')
        P.pg.evaluate('lastCall.skip(50)')
        d = next((x for x in range(8) if x not in seen), 0)
        P.tap(d)
        got = [p['d'] for p in P.state()['picks']]
        need(got == [d], f'点第 {d + 1} 摊，游戏收到的是 {[x + 1 for x in got] or "没反应"}')
        seen.add(d)
        P.wait('watch')
    need(len(seen) == 8, '45 秒内没有测完 8 个摊位')

def t_score(P):
    P.start()
    P.tap(P.wait('dark')['bad'][0])
    score = P.state()['g']['score']
    P.finish()
    need(P.pg.inner_text('#fs') == str(score), '结束画面的分数不对')
    P.pg.fill('#ini', 'bot'); P.pg.click('#nf button')
    need('BOT' in P.pg.inner_text('#top'), '名字没有进入排行榜')
    P.pg.reload(wait_until='load')
    need(str(score) in P.pg.inner_text('#top'), '重新打开后，排行榜不见了')

def t_last_round(P):
    P.start()
    P.wait('watch')
    P.pg.evaluate('lastCall.skip(0.05)')
    s = P.wait('dark')
    need(s['g']['t'] == 0, '时间没有归零')
    P.tap(s['bad'][0])
    need(P.state()['g']['caught'] == 1, '时间到了，但最后一关不能选摊位')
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
    need(g['early'] == 1 and g['score'] > 150, f"停电前抢答没有加高分（{g['score']} 分）")

def t_cards(P):
    P.start()
    P.wait('dark')
    P.pg.evaluate('lastCall.skip(44)')
    P.wait('cards')
    need(P.pg.locator('#hand button').count() == 3, '没有出现 3 张能力卡')
    before = P.state()['g']['t']
    time.sleep(.5)
    need(P.state()['g']['t'] == before, '选卡时，时间没有暂停')
    P.pg.locator('#hand button').first.click()
    need(len(P.state()['g']['cards']) == 1, '选了卡，但没有拿到')
    P.wait('watch')

def t_night(P):
    bad = P.pg.evaluate('''() => { const L = lastCall, err = [];
      for (let n = 0; n < 25; n++) { L.start(); let i = 0, s;
        while ((s = L.peek()).g && i++ < 9000) {
          if (s.phase === 'cards') L.take(n % 3);
          if (new Set(s.all).size !== s.all.length || (s.phase === 'watch' && !s.bad.length)) err.push('关卡不合理');
          if (s.phase === 'dark' && s.pt > .3) L.pick(Math.random() < .85 ? s.bad.find(d => !s.picks.some(p => p.d === d)) ?? 0 : 0);
          L.step(1 / 30) }
        if (L.peek().g) err.push('第 ' + (n + 1) + ' 局没有结束') }
      return err }''')
    need(not bad, bad[0] if bad else '')

def t_repeat(P):
    P.start()
    for i in range(10):
        P.finish()
        P.pg.click('#again')
        g = P.state()['g']
        need(g and g['score'] == 0 and g['streak'] == 0 and g['t'] > 58, f'第 {i + 2} 位玩家开始时，没有清空上一局')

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
    need(score in board.inner_text('#list'), '第二屏幕 5 秒内没有出现新分数')
    board.click('#clr'); board.click('#clr')
    need(score not in board.inner_text('#list'), '按两次 Clear today，没有清空')

DESK, PHONE = (1280, 800), (390, 780)
TESTS = [('电脑画面能打开', t_open, DESK), ('手机画面能打开', t_open, PHONE), ('点对会加分', t_right, DESK),
         ('点错会断连击', t_wrong, DESK), ('没人按也会继续', t_idle, DESK), ('键盘 1-8 能用', t_keys, DESK),
         ('手机上 8 个摊位都点得到', t_all_stalls, PHONE), ('分数和排行榜会保存', t_score, DESK), ('停电前可以抢答', t_early, DESK), ('能力卡能选，时间会暂停', t_cards, PHONE), ('快速模拟 25 局', t_night, DESK), ('时间到也能玩完最后一关', t_last_round, DESK), ('连续换 10 位玩家', t_repeat, DESK), ('第二屏幕排行榜会更新', t_board, DESK)]

def t_page(P):
    time.sleep(1)
    need(P.pg.evaluate('document.body && (document.body.innerText.trim().length > 0 || !!document.querySelector("canvas,svg,img"))'), '页面是空白的')

def run_all(extra):
    from playwright.sync_api import sync_playwright
    SHOTS.mkdir(exist_ok=True)
    for f in SHOTS.glob('*.png'):
        f.unlink()
    jobs = [(n, f, size, (GAME / 'index.html').as_uri()) for n, f, size in TESTS]
    for x in extra:
        jobs.append((f'额外页面 {Path(x).name or x}', t_page, DESK, x if x.startswith(('http://', 'https://')) else Path(x).resolve().as_uri()))
    out, photo = [], None
    with sync_playwright() as p:
        b = launch(p)
        for i, (name, fn, size, url) in enumerate(jobs):
            P, why = None, ''
            try:
                P = Page(b, url, *size)
                fn(P)
                need(not P.errors, f'程序出错：{P.errors[0] if P.errors else ""}')
            except Exception as e:
                why = str(e).splitlines()[0][:160] if str(e) else type(e).__name__
                if P and P.errors and P.errors[0] not in why:
                    why += f'；程序出错：{P.errors[0][:120]}'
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
            print(f"  {'❌' if why else '✅'} {name}{'：' + why if why else ''}", flush=True)
            if P:
                P.ctx.close()
        b.close()
    return out, photo


# ---------- 汇报 ----------
def once(cfg, quiet, changed=()):
    t = time.time()
    print(f'\n[{datetime.now():%H:%M:%S}] 开始测试……')
    photo = None
    try:
        res, photo = run_all(cfg.get('extra_pages', []))
        bad = [r for r in res if r[1]]
        lines = [f"{'❌ 有 ' + str(len(bad)) + ' 项失败' if bad else '✅ 全部通过'}（{len(res) - len(bad)}/{len(res)}）"]
        lines += [f'❌ {n}：{w}' for n, w in bad]
    except Exception as e:
        traceback.print_exc()
        bad = [1]
        lines = ['⚠️ 测试程序自己跑不起来：' + (str(e).splitlines() or [type(e).__name__])[0][:200]]
    if changed:
        lines.append('改动：' + '、'.join(changed))
    lines.append(f'用时 {time.time() - t:.0f} 秒 · {datetime.now():%m-%d %H:%M}')
    msg = f'🦝 {GAME.name} 测试\n' + '\n'.join(lines)
    print('\n' + msg)
    if not quiet:
        if not cfg.get('token'):
            print('\n还没有连接 Telegram，请先运行 1-setup.bat')
        else:
            to = {'chat_id': cfg['chat_id']}
            try:
                if photo and len(msg) <= 1000:
                    telegram(cfg['token'], 'sendPhoto', {**to, 'caption': msg}, photo)
                else:
                    telegram(cfg['token'], 'sendMessage', {**to, 'text': msg[:4000]})
                print('\n已发到 Telegram。')
            except TelegramError as e:
                print(f'\n发不出去：{e}')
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
    print('正在看着文件夹。改了游戏文件就会自动测试，按 Ctrl+C 停止。')
    tested = last = snapshot()      # 先记录再测试，测试途中的修改才不会漏掉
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
            sys.exit(f'找不到 {GAME / "index.html"}。请把 autotest 文件夹放进 last-call 文件夹里面。')
        if a.watch:
            watch(load_config(), a.quiet)
        sys.exit(once(load_config(), a.quiet))
    except KeyboardInterrupt:
        print('\n已停止。')
