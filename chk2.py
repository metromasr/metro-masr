import glob, re, json

for p in glob.glob('/tmp/mm/dist/**/*.html', recursive=True):
    if '/test/' in p:
        continue
    h = open(p, encoding='utf-8', errors='replace').read()
    m = re.search(r'<title>(.*?)</title>', h)
    t = m.group(1) if m else ''
    if t in ('مترو مصر | أخبار مصر .. أسرع وأقرب لك', 'أخبار عاجلة | مترو مصر'):
        print(t[:34], '<-', p.replace('/tmp/mm/dist', ''))

d = json.load(open('/tmp/mm/public/wire/items.json'))
its = [i for i in d['items'] if i.get('status') == 'approved']
no_body = [i for i in its if not i.get('body')]
no_sum = [i for i in its if not i.get('summary')]
print('approved', len(its), '| no body:', len(no_body), '| no summary:', len(no_sum))
print('sample keys:', sorted(its[0].keys()))
# what does the article page use as dek?
