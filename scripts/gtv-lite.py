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


# Validated STEP conversions, in original part order. Never apply part indices
# to a different assembly. Exclude only the enclosed linkage in HORIZON.
fronts={
    'PD-MDLIFT-P2-D-PZ':('3b0f5facd1220a00d48e45f7aa06c2ab76111d526c38088619a4fbdfb3323d15',set()),
    'PD-MDLIFT-P2-D-PO':('c2ef3e04016f71573134bed31f4f9374e0fc7971aa55039f09bdeb69339e80cc',set()),
    'PD-MDLIFT-P1-D-PZ':('6a053c9369b19b1520d6f3339ab9daa34ec2c3fb5c50059b6724c570c8f7155d',set()),
    'PD-MDLIFT-P1-D-PO':('42439ea43c985e057e9503c8d3fa753dabd08c1c7fe64b5e73befb9ade1f0e4a',set()),
    'PD-MD-ZB-01-PZ':('12e4b726c59dce9acccf832968ada2094da0e012b0569415190e55d5a3ab6815',set()),
    'PD-MD-ZB-01-PO':('8f72471ce309ea1c7abf26e5fa072952ca39183e5f500914411dcd4d0e8bac30',set()),
    'PD-H':('a85da779240a1d09f6a9114dbd9e3114068b457c98f66b8c90cdfd3b71f67fba',set(range(27,41))),
    'ZP-SKR-00-80':('2753bb964b803bbd95f4cacc0a85d0d19228af85b1fa1985d6ed64cdc39e975a',set())
}
def front_lite(key,data):
    digest,skip=fronts[key]
    require(hashlib.sha256(data).hexdigest()==digest,key+' source changed')
    src=list(pieces(data))
    kept=[part for i,part in enumerate(src) if i not in skip]
    for reduce in (np.min,np.max):
        span=lambda rows:reduce(np.vstack([v for v,t in rows]),axis=0)
        require(np.array_equal(span(src),span(kept)),key+' envelope changed')
    return struct.pack('<4sI',b'GTV1',len(kept))+b''.join(
        struct.pack('<II',len(v),len(t))+v.tobytes()+t.tobytes() for v,t in kept)

def main(original,lite,front_dir=None):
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
            if key in fronts:
                if not front_dir:
                    old=next(f for f in previous if f.stem.rsplit('-',1)[0]==key)
                    require(old.is_file() and hashlib.sha256(old.read_bytes()).hexdigest()[:10]==old.stem[-10:],key)
                    rows.append(next(line.rstrip(',') for line in lib.read_text().splitlines() if line.startswith(f"   ['{key}',")))
                    previous.remove(old)
                    continue
                ref=(Path(front_dir)/(key+'.gtv')).read_bytes()
                data=front_lite(key,ref)
            else:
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
