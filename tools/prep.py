"""Sort the NIKL learner word list (KOGL Type 1) into levels, minus words already taught."""
import re,json,sys
from collections import defaultdict,Counter
t=open('tools/nikl-2003.raw','rb').read().decode('cp949').splitlines()[1:]
rows=[]
for l in t:
    f=l.split('\t')
    if len(f)<5 or not f[1].strip():continue
    m=re.match(r'^(.*?)(\d\d)?$',re.sub(r'\(.*\)','',f[1]).strip())
    rows.append(dict(w=m[1],h=m[2] or '',p=f[2],n=f[3].strip(),lv=f[4].strip(),r=int(f[0]) if f[0].strip().isdigit() else 99999))
taught=set()
for x in('main1','main2','main3'):
    for l in open(f'src/content/{x}.txt',encoding='utf-8'):
        if l.startswith('w|'): taught.update(l.split('|')[1].split(', '))
bases={r['w'] for r in rows if r['p']=='명'}
fam=defaultdict(list);out=[];seen=set()
for r in rows:
    d=re.match(r'^(.{2,})(하다|되다|시키다|스럽다|히)$',r['w'])
    if d and d[1] in bases and r['p'] in('동','형','부'):
        fam[d[1]].append(r['w']+('*' if r['p']=='형' else ''));continue
    if r['w'] in taught or (r['w'],r['h']) in seen:continue
    seen.add((r['w'],r['h']));out.append(r)
B=sorted([r for r in out if r['lv']=='B'],key=lambda r:r['r']);C=sorted([r for r in out if r['lv']=='C'],key=lambda r:r['r'])
for i,r in enumerate(B): r['L']=2 if i<len(B)*.55 else 3
for i,r in enumerate(C): r['L']=3 if i<len(C)*.3 else 4
for r in out: r.setdefault('L',1)
json.dump(dict(words=out,fam=fam),open('tools/words.json','w',encoding='utf-8'),ensure_ascii=False)
cnt=Counter(r['w'] for r in out)
def show(L):
    return ' '.join(r['w']+(f"({r['n']})" if r['n'] and (cnt[r['w']]>1 or len(r['w'])==1) else '')+({'의':'~','보':'#','관':'^'}.get(r['p'],'')) for r in out if r['L']==L)
print(Counter(r['L'] for r in out))
if len(sys.argv)>1: print(show(int(sys.argv[1])))
