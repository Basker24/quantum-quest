"""Парсит pdftotext -layout карточек «Вершители истории» в cards.json."""
import json, re, sys
src, out = sys.argv[1], sys.argv[2]
pages = [p for p in open(src, encoding='utf-8').read().split('ВЕРШИТЕЛИ ИСТОРИИ') if p.strip()]
def lines(p): return [l.strip() for l in p.splitlines() if l.strip()]
def join(ls): return re.sub(r'\s+', ' ', ' '.join(ls)).strip()
cards = {}
for p in pages:
    L = lines(p)
    L = [l for l in L if l != '30 РЕШЕНИЙ, ИЗМЕНИВШИХ МИР' and not l.startswith('Выберите вариант')]
    m = re.match(r'№ (\d+) · (ВОПРОС|РАЗВЯЗКА)\s+(.+?) · (.+)$', L[0])
    n, kind, region, year = int(m[1]), m[2], m[3].strip(), m[4].strip()
    c = cards.setdefault(n, {'n': n, 'region': region, 'year': year})
    rest = L[1:]
    if kind == 'ВОПРОС':
        i = rest.index('ИСТОРИЧЕСКИЙ ЭКСКУРС'); j = rest.index('ВАШ ХОД')
        c['title'] = join(rest[:i]); c['intro'] = join(rest[i+1:j])
        opts, cur = [], None
        for l in rest[j+1:]:
            mm = re.match(r'^([АБВГ]) (.+)$', l)
            if mm: cur = [mm[1], [mm[2]]]; opts.append(cur)
            else: cur[1].append(l)
        c['options'] = [{'key': k, 'text': join(t)} for k, t in opts]
    else:
        i = next(k for k, l in enumerate(rest) if l.startswith('КАК БЫЛО НА САМОМ ДЕЛЕ'))
        c['answer'] = rest[i].split('·')[-1].strip()
        j = rest.index('ПОСЛЕДСТВИЯ'); k = rest.index('КОММЕНТАРИЙ ИЗ XXI ВЕКА')
        c['fact'] = join(rest[i+1:j]); c['result'] = join(rest[j+1:k]); c['joke'] = join(rest[k+1:])
res = [cards[k] for k in sorted(cards)]
for c in res:
    assert c['answer'] in [o['key'] for o in c['options']], c
    c['img'] = 'img/%02d.jpg' % c['n']
json.dump(res, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(res), 'cards')
