'''Overture Maps (OpenStreetMap ほか) からツェルマット周辺の建物・川・道路を ov_*.parquet に保存する。pip install pyarrow'''
import pyarrow.compute as pc,sys,urllib.request,re,time,pyarrow.parquet as pq,io,os
from concurrent.futures import ThreadPoolExecutor
import pyarrow as pa
H='https://overturemaps-us-west-2.s3.amazonaws.com/'
L=re.findall(r'<Prefix>(release/\d[^<]*)</Prefix>',urllib.request.urlopen(H+'?list-type=2&prefix=release/&delimiter=/').read().decode());rel=L[-1];print(rel)
class F(io.RawIOBase):
    def __init__(s,k,size): s.k=k;s.n=size;s.p=0
    def readable(s):return True
    def seekable(s):return True
    def tell(s):return s.p
    def seek(s,o,w=0): s.p=o if w==0 else s.p+o if w==1 else s.n+o; return s.p
    def read(s,n=-1):
        if n<0:n=s.n-s.p
        if n==0:return b''
        for i in range(4):
            try:
                b=urllib.request.urlopen(urllib.request.Request(H+s.k,headers={'Range':f'bytes={s.p}-{s.p+n-1}'}),timeout=60).read();break
            except Exception as e: time.sleep(1+i)
        s.p+=len(b);return b
    def readinto(s,b):
        d=s.read(len(b));b[:len(d)]=d;return len(d)
W,S,E,N=7.64,45.965,7.775,46.035
def go(th,ty):
    ks=[];tok=''
    while 1:
        import urllib.parse
        t=urllib.request.urlopen(H+'?list-type=2&prefix='+urllib.parse.quote(f'{rel}theme={th}/type={ty}/')+(('&continuation-token='+urllib.parse.quote(tok)) if tok else '')).read().decode()
        ks+=[(a,int(b)) for a,b in re.findall(r'<Key>([^<]*)</Key>.*?<Size>(\d+)</Size>',t)]
        m=re.search(r'<NextContinuationToken>([^<]*)<',t)
        if not m:break
        tok=m[1]
    def one(k):
        try:
            f=pq.ParquetFile(F(*k));md=f.metadata;ix={md.row_group(0).column(j).path_in_schema:j for j in range(md.num_columns)};o=[]
            for i in range(md.num_row_groups):
                g=md.row_group(i);s=lambda c:g.column(ix['bbox.'+c]).statistics
                if s('xmin').min<=E and s('xmax').max>=W and s('ymin').min<=N and s('ymax').max>=S:o.append(i)
            if not o:return None
            t=f.read_row_groups(o);b=t['bbox'];q=lambda c:pc.struct_field(b,c)
            return t.filter(pc.and_(pc.and_(pc.less(q('xmin'),E),pc.greater(q('xmax'),W)),pc.and_(pc.less(q('ymin'),N),pc.greater(q('ymax'),S))))
        except Exception as e: print('ERR',k,repr(e)[:200])
    with ThreadPoolExecutor(24) as ex: r=[x for x in ex.map(one,ks) if x is not None and len(x)]
    t=pa.concat_tables(r,promote_options='permissive');pq.write_table(t,f'ov_{ty}.parquet');print(ty,len(ks),len(t),flush=True)
for a in (('base','water'),('transportation','segment'),('buildings','building')): 
    if not os.path.exists(f'ov_{a[1]}.parquet'): go(*a)
