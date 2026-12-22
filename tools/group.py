"""Split the dictionary into lessons of about 15 words that share a topic. Output: tools/groups.json"""
import json,sys
W=json.load(open('tools/words.json',encoding='utf-8'));fam=W['fam']
rank={}
for r in W['words']: rank.setdefault((r['L'],r['w']),[]).append(r['r'])
T={'a':('사람','মানুষ','People'),'b':('몸과 건강','শরীর ও স্বাস্থ্য','Body and health'),'c':('옷과 색','পোশাক ও রঙ','Clothes and colours'),'d':('집과 생활','ঘর ও দৈনন্দিন জীবন','Home and daily life'),
'e':('공부','পড়াশোনা','Study'),'f':('음식','খাবার','Food'),'g':('사회와 법','সমাজ ও আইন','Society and law'),'h':('문화와 취미','সংস্কৃতি ও শখ','Culture and hobbies'),'i':('방송과 컴퓨터','মিডিয়া ও কম্পিউটার','Media and computers'),
'j':('일과 회사','কাজ ও অফিস','Work and companies'),'k':('수와 양','সংখ্যা ও পরিমাণ','Numbers and amounts'),'l':('말과 글','কথা ও লেখা','Speaking and writing'),'m':('돈과 쇼핑','টাকা ও কেনাকাটা','Money and shopping'),
'n':('자연과 날씨','প্রকৃতি ও আবহাওয়া','Nature and weather'),'o':('움직임','নড়াচড়া ও হাতের কাজ','Movement and actions'),'p':('장소와 방향','জায়গা ও দিক','Places and directions'),'q':('어떤 모습','কেমন দেখতে, কেমন','Describing things'),
'r':('사람 사이','মানুষের সম্পর্ক','Relationships'),'s':('과학과 산업','বিজ্ঞান ও শিল্প','Science and industry'),'t':('시간','সময়','Time'),'u':('마음','মনের অনুভূতি','Feelings'),'v':('생각','চিন্তা ও বিচার','Thinking and judging'),
'w':('교통과 여행','যাতায়াত ও ভ্রমণ','Transport and travel'),'x':('자주 쓰는 말','যে শব্দ বারবার লাগে','Words you always need'),'y':('변화','পরিবর্তন','Change'),'z':('나라와 지역','দেশ ও এলাকা','Countries and regions')}
order='xaftopnldqekmhwrucbyvjigsz'
N=30;out=[];count={}
for L in(1,2,3,4):
    by={}
    for l in open(f'tools/dict/{L}.txt',encoding='utf-8'):
        f=l.rstrip('\n').split('|');by.setdefault(f[1],[]).append(f)
    # tiny topics join a neighbour so that no lesson is too short
    for small,big in(('s','i'),('z','w'),('c','d'),('i','l'),('g','r')):
        if len(by.get(small,[]))<8: by.setdefault(big,[]).extend(by.pop(small,[]))
    chunks=[]
    for t,ws in by.items():
        n=max(1,round(len(ws)/15))
        for k in range(n):
            part=ws[k*len(ws)//n:(k+1)*len(ws)//n]
            chunks.append(((k+.5)/n+order.index(t)*.0001,t,part))
    chunks.sort(key=lambda c:c[0])
    for _,t,part in chunks:
        N+=1;count[t]=count.get(t,0)+1
        out.append(dict(n=N,L=L,t=t,no=count[t],title=T[t],words=[[f[0],f[2],f[3],fam.get(f[0],[])] for f in part]))
json.dump(out,open('tools/groups.json','w',encoding='utf-8'),ensure_ascii=False)
if len(sys.argv)<3:
    print(N,min(len(o['words']) for o in out),max(len(o['words']) for o in out));
    for L in(1,2,3,4):x=[o['n'] for o in out if o['L']==L];print(L,x[0],x[-1],len(x))
else:
    a,b=int(sys.argv[1]),int(sys.argv[2])
    for o in out:
        if a<=o['n']<=b:print(o['n'],o['t'],' '.join(w[0] for w in o['words']))
