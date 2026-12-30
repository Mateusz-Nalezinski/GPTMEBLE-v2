"""Build the bundled GTV Lite previews from local GTV1 conversions, never from project data.
Run python scripts/gtv-lite.py original.zip GPTMEBLE-Lite-v2.zip (Python 3 + NumPy).
Inputs stay outside the repository. Review changes in the asset manifest before committing.
"""
from pathlib import Path
import gzip, hashlib, io, re, struct, sys, zipfile
import numpy as np

def require(ok, msg):
    if not ok: raise ValueError(msg)

def pieces(data):
    require(data[:4]==b'GTV1','invalid GTV1')
    pos=8
    for _ in range(struct.unpack_from('<I',data,4)[0]):
        n,m=struct.unpack_from('<II',data,pos)
        pos+=8
        xyz=np.frombuffer(data,'<f4',3*n,pos).reshape(-1,3)
        pos+=12*n
        triangles=np.frombuffer(data,'<u4',3*m,pos).reshape(-1,3)
        pos+=12*m
        require(np.isfinite(xyz).all() and triangles.max()<n,'invalid part')
        yield xyz,triangles
    require(pos==len(data),'trailing bytes')

def compact(v,t):
    # No rounding. Share identical points within a single part, keeping creases.
    # Split by surface orientation so perpendicular sheet edges never get blended.
    a,b,c=v[t].transpose(1,0,2).astype(float)
    normals=np.cross(b-a,c-a)
    sums=np.zeros(v.shape)
    for i in range(3):np.add.at(sums,t[:,i],normals)
    sums/=np.maximum(np.linalg.norm(sums,axis=1)[:,None],1e-14)
    groups=np.rint(sums*3).astype('<i4')
    ids=np.column_stack((v.view('<u4'),groups.view('<u4')))
    _,keep,inv=np.unique(ids.view('V24').ravel(),return_index=True,return_inverse=True)
    order=keep.argsort()
    points=v[keep[order]]
    tri=order.argsort()[inv.ravel()[t]].astype('<u4')
    require(np.array_equal(v[t],points[tri]),'triangle changed')
    return points,tri

def planes(data):
    return data.view('u1').reshape(len(data),-1).T.tobytes()

def build(data):
    buf=io.BytesIO()
    raw=bytearray(data[:8])
    buf.write(b'GML1'+data[4:8])
    counts=np.zeros(3,dtype=int)
    for v,t in pieces(data):
        pts,faces=compact(v,t)
        # One exact XYZ per position, even on hard edges. Keep split normal indices.
        _,first,rev=np.unique(pts.view('V12').ravel(),return_index=True,return_inverse=True)
        order=first.argsort()
        pool=pts[first[order]]
        ids=order.argsort()[rev.ravel()]
        require(np.array_equal(pool[ids],pts),'pool mismatch')
        n,m,k=len(pts),len(faces),len(pool)
        raw+=struct.pack('<II',n,m)+pts.tobytes()+faces.tobytes()
        buf.write(struct.pack('<III',n,m,k))
        buf.write(planes(pool))
        for values,limit in ((ids,k),(faces.ravel(),n)):
            delta=np.diff(values.astype('<u4'),prepend=np.uint32(0))
            buf.write(planes(delta.astype('<u2' if limit<=65536 else '<u4')))
        counts+=[len(v),n,k]
    return gzip.compress(buf.getvalue(),compresslevel=7,mtime=0),raw,counts

def main(original,lite):
    base=Path(__file__).resolve().parents[1]/'app'
    lib=base/'gtv-library.js'
    keys=re.findall(r"\['([^']+)',\['[a-f0-9]{10}'",lib.read_text())
    target=base/'gtv'
    require(len(keys)==len(set(keys)) and len(keys)>=214,'check catalogue')
    target.mkdir(exist_ok=True)
    previous={target/(k+'-'+h+'.bin') for k,h in re.findall(r"\['([^']+)',\['([a-f0-9]{10})'",lib.read_text())}
    total=np.zeros(6,dtype=int)
    rows=[]
    with zipfile.ZipFile(original) as src,zipfile.ZipFile(lite) as v2:
        for key in sorted(keys):
            if key=='PB-AXISPRO-KPL500D':continue # C-height STEP, pending verification
            matches=[p for p in src.namelist() if re.fullmatch(re.escape(key)+r'(?:_(?:[A-D]?\d+|KPL))*(?: \(\d+\))?\.gtv',p) or ('KPL69-' in key and p==key[:-3]+'_1.gtv')]
            require(len(matches)==1,key)
            ref=src.read(matches[0])
            data=ref
            if key.startswith('PB-AXISPRO-'):
                data=v2.read(key+'.gtv')
                for (v,t),(w,f) in zip(pieces(ref),pieces(data),strict=True):
                    if v.tobytes()==w.tobytes() and t.tobytes()==f.tobytes():continue
                    require(np.array_equal(v.min(0),w.min(0)) and np.array_equal(v.max(0),w.max(0)),key)
                    require(np.allclose(sorted(np.ptp(v,axis=0)),[7.5,7.5,14.5],atol=.03),key)
                    require(len(f)<len(t) and np.isin(w.view('V12'),v.view('V12')).all(),key)
            blob,raw,counts=build(data)
            digest=hashlib.sha256(blob).hexdigest()[:10]
            filename=key+'-'+digest+'.bin'
            (target/filename).write_bytes(blob)
            previous.discard(target/filename)
            rows.append(f"   ['{key}',['{digest}',{len(raw)},{len(gzip.decompress(blob))}]]")
            total+=list(counts)+[sum(len(t) for v,t in pieces(ref)),sum(len(t) for v,t in pieces(data)),len(blob)]
            print(key,*counts,len(blob),flush=True)
    s=lib.read_text()
    lib.write_text(s[:s.index(' const assets=')]+ " const assets=new Map([\n"+',\n'.join(rows)+"\n"+s[s.index(' ]);'):])
    for obsolete in previous:obsolete.unlink(missing_ok=True)
    print('models, vertices before weld, after, pool, triangles in/out, bytes',len(rows),*total)
if __name__=='__main__':main(*sys.argv[1:])
