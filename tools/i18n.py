#!/usr/bin/env python3
"""Languages of phmn-solutions.com.
  i18n.py pages          write the page stubs of every language (home, contact, games) from _data/langs.yml + games.yml
  i18n.py check [code]   compare each language with English: shape, holes, emojis, numbers, links, dashes, missing pages
Texts: _data/i18n/<code>.json (en.json = the source). Doc pages (docs with loc: true): /<code>/<Game>/<doc>.md, whole text.
"""
import json, os, re, sys
import yaml
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
LANGS = [l['code'] for l in yaml.safe_load(open(R + '_data/langs.yml')) if l['code'] != 'en']
GAMES = yaml.safe_load(open(R + '_data/games.yml'))
NUM = re.compile(r'\d+')


def write(path, text):
    os.makedirs(os.path.dirname(R + path), exist_ok=True)
    open(R + path, 'w', encoding='utf-8').write(text)


def pages():
    for c in LANGS:
        write(f'{c}/index.html', f'---\nlayout: home\nlang: {c}\ni18n: true\n---\n')
        write(f'{c}/contact/index.html', f'---\nlayout: contact\nlang: {c}\ni18n: true\n---\n')
        for g in GAMES:
            if c in g['langs']:
                write(f"{c}{g['url']}index.html", f"---\nlayout: game\nlang: {c}\ngame: {g['key']}\nog_image: {g['banner']}\n---\n")


def expected(en, c):
    """English cut to what this language needs: a game it does not speak only has its card (short, coming)."""
    out = json.loads(json.dumps(en))
    for g in GAMES:
        if c not in g['langs']:
            out['games'][g['key']] = {k: v for k, v in en['games'][g['key']].items() if k in ('short', 'coming')}
    return out


def walk(a, b, path, err, warn):
    if type(a) is not type(b):
        return err.append(f'{path}: missing or wrong type')
    if isinstance(a, dict):
        for k in a:
            walk(a[k], b.get(k), f'{path}.{k}', err, warn)
        for k in set(b) - set(a):
            err.append(f'{path}.{k}: not in English')
    elif isinstance(a, list):
        if len(a) != len(b):
            return err.append(f'{path}: {len(b)} items, English has {len(a)}')
        for i, (x, y) in enumerate(zip(a, b)):
            walk(x, y, f'{path}[{i}]', err, warn)
    else:
        text(a, b, path, err, warn)
        if path.endswith('.emo') and a != b:
            err.append(f'{path}: emoji changed')
        if a == b and len(a) > 12 and not path.endswith('.emo'):
            warn.append(f'{path}: same as English: {b[:60]}')


def text(a, b, path, err, warn):
    if not b.strip():
        err.append(f'{path}: empty')
    if sorted(re.findall(r'\{\w+\}', a)) != sorted(re.findall(r'\{\w+\}', b)):
        err.append(f'{path}: holes differ')
    if '—' in b or '–' in b:
        err.append(f'{path}: long dash')
    if sorted(NUM.findall(a)) != sorted(NUM.findall(b)):
        warn.append(f'{path}: numbers {NUM.findall(a)} -> {NUM.findall(b)}')


def body(path):
    s = open(R + path, encoding='utf-8').read()
    m = re.match(r'---\n(.*?)---\n', s, re.S)
    return (yaml.safe_load(m.group(1)) or {}, s[m.end():]) if m else ({}, s)


def links(s):
    return re.findall(r'\]\(([^)\s]+)\)|href="([^"]+)"', s)


def doc(c, g, d, err, warn):
    path = f"{c}{g['url']}{d['file']}.md"
    if not os.path.exists(R + path):
        return err.append(f'{path}: missing')
    _, a = body(f"{g['url'][1:]}{d['file']}.md")
    front, b = body(path)
    want = dict(layout='doc', lang=c, game=g['key'])
    if any(front.get(k) != v for k, v in want.items()):
        err.append(f'{path}: front matter needs {want}')
    # the "English version applies" line of a translated policy links the English page on purpose
    if d['file'] == 'privacy-policy':
        original = f"]({g['url']}{d['file']})"
        if original not in b: err.append(f'{path}: no link to the English version')
        b = b.replace(original, ']', 1)
    plain = lambda s: sorted((x or y).replace(f'/{c}/', '/', 1) if (x or y).startswith('/') else (x or y) for x, y in links(s))
    if plain(a) != plain(b):
        err.append(f'{path}: links differ {sorted(set(plain(a)) ^ set(plain(b)))}')
    for x, y in links(b):
        u = x or y
        if u.startswith('/'):
            f = u.split('/')[-1]
            loc = any(e['file'] == f and e.get('loc') for e in g['docs'])
            if u.startswith(f'/{c}/') != loc:
                err.append(f'{path}: {u} should {"" if loc else "not "}start with /{c}/')
    for tag in ('<div', '<section', '<b>', '<h3', '\n## ', '\n- ', '**'):
        if a.count(tag) != b.count(tag):
            (warn if tag in ('**', '<b>') else err).append(f'{path}: {a.count(tag)}x {tag.strip()!r} in English, {b.count(tag)}x here')
    if '—' in b or '–' in b:
        err.append(f'{path}: long dash')
    if sorted(NUM.findall(a)) != sorted(NUM.findall(b)):
        warn.append(f'{path}: numbers differ')


def check(codes):
    en = json.load(open(R + '_data/i18n/en.json', encoding='utf-8'))
    bad = 0
    for c in codes:
        err, warn = [], []
        p = R + f'_data/i18n/{c}.json'
        if os.path.exists(p):
            walk(expected(en, c), json.load(open(p, encoding='utf-8')), c, err, warn)
        else:
            err.append(f'_data/i18n/{c}.json: missing')
        for g in GAMES:
            if c in g['langs']:
                for d in g['docs']:
                    if d.get('loc'):
                        doc(c, g, d, err, warn)
        bad += len(err)
        print(f'{c}: {len(err)} errors, {len(warn)} warnings')
        for e in err: print('  ERROR', e)
        for w in warn: print('  warn ', w)
    return bad


if __name__ == '__main__':
    if sys.argv[1:2] == ['pages']:
        pages()
    elif sys.argv[1:2] == ['check']:
        sys.exit(1 if check(sys.argv[2:] or LANGS) else 0)
    else:
        print(__doc__)
