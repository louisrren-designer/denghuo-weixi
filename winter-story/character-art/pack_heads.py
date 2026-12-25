"""Build small face meshes from the official CC0 MakeHuman head topology.
Only head and Lina hand vertices appear in output. No MakeHuman source runs in the game."""
from pathlib import Path
import json, base64, sys
import numpy as np

P=Path(__file__).resolve().parent
data=(P/'mh-base.obj').read_text().splitlines()
points=np.array([list(map(float,l.split()[1:4])) for l in data if l.startswith('v ')])
groups={}
current=''
for line in data:
 if line.startswith('g '): current=line.split()[1]
 if line.startswith('f '): groups.setdefault(current,[]).append([int(s.split('/')[0])-1 for s in line.split()[1:]])
def blend(weights):
 v=points.copy()
 for typ,weight in weights:
  for row in (P/'raw'/f'{typ}.target').read_text().splitlines():
   if not row or row.startswith('#'):continue
   row=row.split()
   if len(row)==4:
    i,x,y,z=row
    v[int(i)]+=weight*np.array([x,y,z],dtype=float)
 return v

def packed_delta(seq):
 data=bytearray(); prev=0
 for n in seq:
  n=int(n); d=n-prev; prev=n
  v=(d<<1) if d>=0 else ((-d<<1)-1)
  while v>=128:
   data.append((v&127)|128);v>>=7
  data.append(v)
 return base64.b64encode(data).decode('ascii')
 
def pack(weights,k):
 v=blend(weights)
 names=['helper-l-eye','helper-r-eye']
 iris=[v[sorted(set(i for face in groups[name] for i in face))] for name in names]
 centers=np.array([eye.mean(axis=0) for eye in iris]);ec=centers.mean(axis=0)
 body_indices=sorted(set(i for face in groups['body'] for i in face))
 top=v[body_indices,1].max()
 head=[f for f in groups['body'] if min(v[f,1])>ec[1]-1.34 and max(abs(v[f,0]))<1.45]
 idx=np.array([q for f in head for j in range(1,len(f)-1) for q in [f[0],f[j],f[j+1]]])
 inds,reidx=np.unique(idx,return_inverse=True);where=v[inds]
 sy={'lina':.094,'child':.108,'zhou':.095}[k]
 sx={'lina':.110,'child':.119,'zhou':.111}[k];sz=.111
 scale=np.array([sx,sy,sz]);origin=np.array([0,ec[1],ec[2]-.60])
 pts=(where-origin)*scale
 pivot={'lina':1.532,'child':1.536,'zhou':1.521}[k]
 eye_params=[]
 for e,center in zip(iris,centers):
  xyz=(center-origin)*scale
  # Keep the eyeballs behind the anatomical eyelids.
  mag=np.clip((e.max(0)-e.min(0))*scale*.51,.012,.018)
  back=xyz.copy();back[2]-=.0007
  eye_params.append([[float(round(x,5)) for x in back],[float(round(x,5)) for x in mag]])
 print(k,len(pts),len(reidx)//3,np.round(pts.min(0),4).tolist(),np.round(pts.max(0),4).tolist(),eye_params, file=sys.stderr)
 # exact same signed unit coordinates on all endiannesses supported by DataView.
 return dict(p=[packed_delta(np.rint(pts[:,d]*100000)) for d in range(3)],i=packed_delta(reidx),h=pivot,eyes=eye_params)

def pack_hand(side):
 v=blend([('asian-female-old',.44),('asian-female-young',.56)])
 def joint(key):
  ids=sorted(set(x for f in groups['joint-'+side+'-'+key] for x in f))
  return v[ids].mean(axis=0)
 wrist=joint('hand')
 across=joint('finger-2-1')-joint('finger-5-1')
 down=(joint('finger-3-1')+joint('finger-4-1'))*.5-wrist
 down/=np.linalg.norm(down);across-=np.dot(across,down)*down;across/=np.linalg.norm(across)
 normal=np.cross(across,down)
 axis=np.stack([across,down,normal]).T
 hand=(v-wrist)@axis
 sign=1 if side=='l' else -1
 faces=[f for f in groups['body'] if min(v[f,0]*sign)>3.13 and min(hand[f,1])>-.22 and max(hand[f,1])<2.65]
 idx=np.array([q for f in faces for j in range(1,len(f)-1) for q in [f[0],f[j],f[j+1]]])
 ids,reidx=np.unique(idx,return_inverse=True)
 loc=hand[ids]*.095
 print(side,'hand',len(loc),len(reidx)//3,np.round(loc.min(0),3),np.round(loc.max(0),3),file=sys.stderr)
 return dict(p=[packed_delta(np.rint(loc[:,i]*100000)) for i in range(3)],i=packed_delta(reidx))

child='asian-male-child' if (P/'raw/asian-male-child.target').exists() and (P/'raw/asian-male-child.target').stat().st_size else 'asian-female-child'
result={
 'lina':pack([('asian-female-old',.44),('asian-female-young',.56)],'lina'),
 'child':pack([(child,1)],'child'),
 'zhou':pack([('asian-male-old',.83),('asian-female-young',.17)],'zhou')
}
result['lina']['hands']={side:pack_hand(side) for side in ['l','r']}
(P.parent/'resident-heads.json').write_text(json.dumps(result,separators=(',',':')))
