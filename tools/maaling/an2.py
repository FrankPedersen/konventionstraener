import json,collections,math
o=json.load(open('res2.json'))
SY=['2/1','Dansk Bridge Standard','Nordisk Standard','Center-system']
def ci(k,n):
    p=k/n; z=1.96; d=1+z*z/n; c=(p+z*z/2/n)/d; h=z*math.sqrt(p*(1-p)/n+z*z/4/n/n)/d
    return f"{100*p:.1f} % ({100*(c-h):.1f}–{100*(c+h):.1f})"
def rep(rs,lab):
    n=len(rs); print(f'\n[{lab}] n={n}')
    for key,l in (('a','a viste spænd'),('b','b fit afklaret'),('hpmodel','c loft')):
        k=sum(r[key]==r['truth'] for r in rs)
        im={'a':'imp_a','b':'imp_b','hpmodel':'imp_c'}[key]
        print(f'  {l}: {ci(k,n)}  IMP-tab/giv {sum(r[im] for r in rs)/n:.2f}')
for s in SY:
    rs=[r for r in o if r['sys']==s]; cv=[r for r in rs if r['cov']]
    print('\n##',s,'åbn',len(rs),'dækket',len(cv)); rep(cv,'eget udsnit')
    c=collections.Counter((r['truth'],r['b']) for r in cv); print('  forvekslinger b:',dict(sorted(c.items())))
# snitflade: samme giv+åbner+åbningsmelding i alle fire og alle dækket
by=collections.defaultdict(dict)
for r in o: by[r['deal']][r['sys']]=r
sh=[]
for d,m in by.items():
    if len(m)==4 and all(x['cov'] for x in m.values()) and len({(x['opener'],x['op']) for x in m.values()})==1:
        sh.append(d)
print('\nSnitflade: giv',len(sh))
for s in SY: rep([by[d][s] for d in sh],'snit '+s)
# sammenligning parvis 2/1 vs de andre på snit: forskel i rigtig-andel (b) med McNemar
import itertools
for a,b in itertools.combinations(SY,2):
    x=sum(1 for d in sh if by[d][a]['b']==by[d][a]['truth'] and by[d][b]['b']!=by[d][b]['truth'])
    y=sum(1 for d in sh if by[d][a]['b']!=by[d][a]['truth'] and by[d][b]['b']==by[d][b]['truth'])
    z=(x-y)/math.sqrt(x+y) if x+y else 0
    print(f'{a} vs {b}: kun {a} rigtig {x}, kun {b} rigtig {y}, z={z:.2f}')
