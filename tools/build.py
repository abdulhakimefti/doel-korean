"""Join tools/groups.json (words) with tools/lessons/*.txt (title, sentences, question, grammar) into src/content/course*.txt.
Usage: python -X utf8 tools/build.py [first last]   prints the words without a sentence for that range."""
import json,re,sys,glob
G={g['n']:g for g in json.load(open('tools/groups.json',encoding='utf-8'))}
HO=re.compile('[가-힣]');BN=re.compile('[\u0980-\u09ff]')
L='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';V='ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';T=['']+list('ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ')
def sp(c):
    n=ord(c)-0xac00;return L[n//588],V[n%588//28],T[n%28]
def jo(l,v,t):return chr(0xac00+L.index(l)*588+V.index(v)*28+T.index(t))
VM={'ㅣ':'ㅕ','ㅜ':'ㅝ','ㅗ':'ㅘ','ㅡ':'ㅓㅏ','ㅏ':'ㅏㅐ','ㅓ':'ㅓㅐ','ㅚ':'ㅙ'}
def forms(stem):
    """Every shape the stem can take at the start of a conjugated word, as (text, strict)"""
    h,c=stem[:-1],stem[-1];l,v,t=sp(c);out={stem}
    if t=='':
        for x in ['ㄴ','ㄹ','ㅂ','ㅆ','ㅁ']:out.add(h+jo(l,v,x))
        for y in VM.get(v,''):
            for x in ['','ㅆ']:out.add(h+jo(l,y,x))
        if c=='르' and h:
            a,b,z=sp(h[-1])
            if not z:out|={h[:-1]+jo(a,b,'ㄹ')+x for x in('라','러','랐','렀')}
    if t=='ㅂ':out|={h+jo(l,v,'')+x for x in('워','웠','우','운','울','움','와','왔')}
    if t=='ㄷ':out.add(h+jo(l,v,'ㄹ'))
    if t=='ㅅ':out|={h+jo(l,v,'')+x for x in('아','어','았','었','으','은','을')}
    if t=='ㄹ':out|={h+jo(l,v,x) for x in('','ㄴ','ㅂ')}
    if t=='ㅎ':out|={h+jo(l,v,x) for x in('','ㄴ','ㄹ')}|{h+jo(l,'ㅐ',x) for x in('','ㅆ')}
    if c=='하':out|={h+x for x in('해','했','한','할','합','함')}
    return out
END='아어여았었였고지는은을면니습세게던기도자려러며거나네다죠요서야진길음'
JOSA='했해할함합님됐돼된될은는이가을를에의도만와과로으부까께처보하마한이였예입조라랑밖쯤씩들대'
def has(w,line):
    w=re.sub(r'\(.*?\)','',w).strip();toks=re.findall('[가-힣0-9]+',line)
    if ' ' in w:return w in line
    for t in toks:
        if w.endswith('다') and len(w)>1:
            s=w[:-1]
            for f in forms(s):
                if t.startswith(f):
                    r=t[len(f):]
                    if len(s)>1 or not r or r[0] in END:return True
        if t.startswith(w):
            r=t[len(w):]
            if not r or r[0] in JOSA:return True
    return False
R={};cur=None;bad=[]
for p in sorted(glob.glob('tools/lessons/*.txt')):
    for n,l in enumerate(open(p,encoding='utf-8'),1):
        l=l.rstrip('\n')
        if not l.strip():continue
        f=l.split('|')
        if l[0]=='=':
            k=int(f[0][1:])
            if k in R:bad.append(f'{p}:{n} lesson {k} twice')
            cur=R[k]=dict(t=f[1:4],d=[],q=None,g=None,x=[]);
            if len(f)!=4:bad.append(f'{p}:{n} {l}')
            continue
        want={'d':5,'q':6,'g':4,'x':4}.get(f[0])
        if want!=len(f):bad.append(f'{p}:{n} needs {want}: {l}');continue
        if f[0] in 'dx':
            ko,bn,en=f[-3:]
            if not HO.search(ko) or re.search('[a-zA-Z\u0980-\u09ff]',ko) or not BN.search(bn) or HO.search(bn) or HO.search(en) or BN.search(en):bad.append(f'{p}:{n} language: {l}')
        if f[0]=='d':cur['d'].append(l)
        if f[0]=='x':cur['x'].append(l)
        if f[0]=='g':cur['g']=l
        if f[0]=='q':
            cur['q']=l
            if any(' / ' not in o for o in f[3:]) or len({o.split(' / ')[0] for o in f[3:]})<3:bad.append(f'{p}:{n} options: {l}')
rng=(int(sys.argv[1]),int(sys.argv[2])) if len(sys.argv)>2 else None
out={1:[],2:[],3:[],4:[]};used=tot=0
for n in range(31,371):
    if n not in R:break
    r,g=R[n],G[n]
    if not 4<=len(r['d'])<=8 or not r['q'] or (r['g'] and len(r['x'])<2):bad.append(f'lesson {n}: d{len(r["d"])} q{bool(r["q"])} x{len(r["x"])}')
    o=out[g['L']];o.append(f'={n}|'+'|'.join(r['t']));miss=[]
    lines=[('d%d'%(i+1),l.split('|')[2]) for i,l in enumerate(r['d'])]+[('x%d'%(i+1),l.split('|')[1]) for i,l in enumerate(r['x'])]
    for w,bn,en,fam in g['words']:
        hit=[k for k,t in lines if has(w,t)]
        used+=bool(hit);tot+=1
        if not hit:miss.append(w)
        o.append('v|'+'|'.join([w,bn,en,' '.join(fam),hit[0] if hit else '']))
    o+=([r['g']]+r['x'] if r['g'] else [])+r['d']+[r['q']]
    if rng and rng[0]<=n<=rng[1] and len(miss)>7:print(n,len(g['words'])-len(miss),'/',len(g['words']),' '.join(miss))
for k,o in out.items():open(f'src/content/course{k}.txt','w',encoding='utf-8',newline='\n').write('\n'.join(o)+'\n' if o else '')
print('lessons',31,'-',n if n in R else n-1,' words with a sentence',used,'/',tot);print('\n'.join(bad[:40]))
