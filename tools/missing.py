"""Print the words that still have no example sentence: python -X utf8 tools/missing.py first last"""
import sys
a,b=int(sys.argv[1]),int(sys.argv[2]);n=0;out=[]
for k in '1234':
    for l in open(f'src/content/course{k}.txt',encoding='utf-8'):
        f=l.rstrip('\n').split('|')
        if l[0]=='=':n=int(f[0][1:]);out.append((n,f[1],[]));last=None
        elif f[0]=='v' and not f[5]:out[-1][2].append([f[1],f[3]])
for n,t,w in out:
    if a<=n<=b and w:print(f'={n} {t}: '+'; '.join(f'{x} [{y}]' for x,y in w))
