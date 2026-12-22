import json,sys,re
from collections import Counter
W=json.load(open('tools/words.json',encoding='utf-8'))['words'];L=int(sys.argv[1])
want=Counter(r['w'] for r in W if r['L']==L)
got=Counter();bad=[];mean=Counter()
for n,l in enumerate(open(f'tools/dict/{L}.txt',encoding='utf-8'),1):
    f=l.rstrip('\n').split('|')
    if len(f)==2 and f[1]=='-':got[f[0]]+=1;continue
    if len(f)!=4 or not re.match('^[a-z]$',f[1]) or not re.search('[\u0980-\u09ff]',f[2]) or re.search('[가-힣a-zA-Z]',f[2]) or re.search('[^\x00-\x7fé]',f[3]):bad.append((n,l.strip()));continue
    got[f[0]]+=1;mean[f[2]]+=1
print(L,'want',sum(want.values()),'got',sum(got.values()),'bad',bad[:20])
print('missing',' '.join((want-got).elements()));print('extra',' '.join((got-want).elements()));print('same bn',[k for k,v in mean.items() if v>1])
