"""Score the language channel on labelled dialogue. usage: evaluate.py data.json [--lang zh|en|own] [--show]"""
import argparse
import json
import statistics
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from app.meaning import Line, Meaning, Request  # noqa: E402

NEG = {'anger', 'sad', 'tense', 'shame', 'disgust'}


def polarity(families):
    neg, pos = bool(set(families) & NEG), 'joy' in families
    return 'mixed' if neg and pos else 'negative' if neg else 'positive' if pos else 'neutral' if not families else 'other'


def judge(item, families, irony):
    gold = {'tense' if f == 'fear' else f for f in item['families']}
    got = polarity(families)
    if got == 'other':  # surprise alone carries no direction
        got = item['polarity'] if 'surprise' in gold else 'neutral'
    return dict(polarity=got == item['polarity'], irony=irony == item['irony'],
                family=(not gold and not families) or bool(gold & set(families)), got=got)


def report(items, results):
    n = len(items)
    hits = lambda key: sum(r[key] for r in results)
    tp = sum(i['irony'] and r['said'] for i, r in zip(items, results))
    said, true = sum(r['said'] for r in results), sum(i['irony'] for i in items)
    flat = [r for i, r in zip(items, results) if i['polarity'] == 'neutral']
    felt = [r for i, r in zip(items, results) if i['polarity'] != 'neutral']
    out = dict(items=n, polarity=round(hits('polarity') / n, 3), family=round(hits('family') / n, 3),
               irony_precision=round(tp / said, 3) if said else None, irony_recall=round(tp / true, 3) if true else None,
               neutral_false_alarm=round(sum(r['got'] != 'neutral' for r in flat) / len(flat), 3) if flat else None,
               emotion_missed=round(sum(r['got'] == 'neutral' for r in felt) / len(felt), 3) if felt else None)
    groups = defaultdict(list)
    for i, r in zip(items, results):
        groups[i.get('category', i['lang'])].append(r['polarity'])
    out['by_category'] = {k: f'{sum(v)}/{len(v)}' for k, v in sorted(groups.items())}
    for lang in sorted({i['lang'] for i in items}):
        rows = [r['polarity'] for i, r in zip(items, results) if i['lang'] == lang]
        out[f'polarity_{lang}'] = round(sum(rows) / len(rows), 3)
    return out


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('data')
    p.add_argument('--lang', default='own', choices=['zh', 'en', 'own'], help='analysis language')
    p.add_argument('--show', action='store_true')
    args = p.parse_args()
    items = json.loads(Path(args.data).read_text())
    model = Meaning(ROOT / 'models/semantic')
    results, times, broken = [], [], 0
    for item in items:
        a = model.read(Request(text=item['text'], who=item['who'], lang=item['lang'] if args.lang == 'own' else args.lang,
                               history=[Line(**{k: c[k] for k in ('who', 'text')}) for c in item['context']]))
        times.append(a['ms'])
        broken += not a['ok']
        labels = a.get('labels', [])
        r = judge(item, [x['family'] for x in labels], a.get('manner') == 'irony')
        r['said'] = a.get('manner') == 'irony'
        results.append(r)
        if args.show and not (r['polarity'] and r['irony']):
            print(f"× [{item['polarity']}{' irony' if item['irony'] else ''}] " + ' / '.join(c['text'] for c in item['context'] + [item]))
            print('   ', a.get('outcome'), a.get('event'), '|', a.get('point'), '|', a.get('manner'), '|', '、'.join(x['label'] + '-' + x['family'] for x in labels))
    times.sort()
    print(json.dumps({**report(items, results), 'unparsed': broken, 'ms_p50': statistics.median(times),
                      'ms_p95': times[int(len(times) * .95)]}, ensure_ascii=False, indent=1))
