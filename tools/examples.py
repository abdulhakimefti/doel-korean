"""Put the sentences of tools/examples/*.txt (word|Korean|Bangla|English under =lesson) into the words of
src/content/course*.txt that have none. Run after tools/build.py: python -X utf8 tools/examples.py"""
import glob,re,io,contextlib,sys
src=open('tools/build.py',encoding='utf-8').read().split('R={};cur=None')[0]
exec(src)
E={};bad=[];seen={}
def used(w,ko):
    # Also counts 으 endings (앉으세요), 적인, honorifics (계세요), numbers (2차) and words written together (반찬거리).
    s=w[:-1]
    return has(w,ko) or w+'인' in ko or re.search(s+'(으|는)',ko) or re.search('\\d'+w,ko) or (w.endswith('시다') and w[:-2]+'세' in ko) or any(x in ko for x in JOINED.get(w,()))
JOINED={'과':['한국어과'],'뿐':['이것뿐'],'듯이':['붓듯이'],'부':['홍보부'],'구속':['구속되'],'달다':['달라고'],'예':['예나 지금이나'],'거리':['반찬거리'],'사고':['사고방식'],'신체':['신체검사'],'상':['법률상'],'억':['오억'],'내외':['국내외']}
BAN=re.compile('[^\u0980-\u09ff\u0964\u200c\u200d\\s0-9,.!?\'"()\\-]')
for p in sorted(glob.glob('tools/examples/*.txt')):
    n=0
    for i,l in enumerate(open(p,encoding='utf-8'),1):
        l=l.rstrip('\n')
        if not l:continue
        if l[0]=='=':n=int(l[1:]);E.setdefault(n,[]);continue
        f=l.split('|');at=f'{p}:{i}'
        if len(f)!=4 or not all(f):bad.append(f'{at} fields: {l}');continue
        w,ko,bn,en=f
        if re.search("[^가-힣0-9\\s,.!?']",ko):bad.append(f'{at} korean: {ko}')
        if BAN.search(bn):bad.append(f'{at} bangla {BAN.findall(bn)}: {bn}')
        if re.search('[^\\x20-\\x7eé]',en):bad.append(f'{at} english: {en}')
        if not used(w,ko):bad.append(f'{at} word not found: {w} / {ko}')
        if ko in seen:bad.append(f'{at} same sentence as {seen[ko]}: {ko}')
        seen[ko]=at;E[n].append(f)
done=left=0;files={}
for k in '1234':
    p=f'src/content/course{k}.txt';out=[];n=0
    for l in open(p,encoding='utf-8'):
        l=l.rstrip('\n');f=l.split('|')
        if l[:1]=='=':n=int(f[0][1:])
        if f[0]=='v' and (not f[5] or len(f)==8):
            hit=next((e for e in E.get(n,[]) if e[0]==f[1]),None)
            if hit:E[n].remove(hit);l='|'.join(f[:5]+hit[1:]);done+=1
            else:left+=1;bad.append(f'lesson {n}: no sentence for {f[1]}')
        out.append(l)
    files[p]='\n'.join(out)+'\n'
bad+=[f'lesson {n}: {e[0]} is not waiting for a sentence' for n,v in E.items() for e in v]
print('sentences added',done,' still without',left,' problems',len(bad));print('\n'.join(bad))
if bad and '--force' not in sys.argv:sys.exit(1)
for p,t in files.items():open(p,'w',encoding='utf-8',newline='\n').write(t)
