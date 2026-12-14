# Baut das Rig einer Figur aus Foxys eigenen Einzelteilen (werkzeug/rig/teile/<figur>/*.png, alle so groß wie das Gesamtbild).
# Was keines seiner Teile abdeckt (z. B. Schwanz, Schritt hinter den Beinen), kommt aus dem Gesamtbild als hintere Ebene.
import os,sys,json,numpy as np,cv2
from PIL import Image,ImageDraw
from scipy import ndimage
HIER=os.path.dirname(os.path.abspath(__file__));FIG=os.path.join(HIER,'..','..','img','figuren')
# Dateiname -> (Teil im Spiel, Eltern-Teil, Ebene z, Gelenkpunkt)
CFG={'otto':{
  'koerper':('torso',None,40,(190,370)),'kopf':('kopf','torso',60,(190,160)),
  'oberarm_links':('armL_o','torso',55,(112,198)),'unterarm_links':('armL_u','armL_o',56,(92,305)),'hand_links':('handL','armL_u',57,(78,402)),
  'oberarm_rechts':('armR_o','torso',55,(272,198)),'unterarm_rechts':('armR_u','armR_o',56,(300,302)),'hand_rechts':('handR','armR_u',57,(318,400)),
  'oberschenkel_links':('beinL_o','torso',30,(145,395)),'unterschenkel_links':('beinL_u','beinL_o',28,(145,520)),'fuss_links':('fussL','beinL_u',29,(140,625)),
  'oberschenkel_rechts':('beinR_o','torso',30,(255,395)),'unterschenkel_rechts':('beinR_u','beinR_o',28,(252,520)),'fuss_rechts':('fussR','beinR_u',29,(258,622)),
  '_schwanz':{'poly':[(0,520),(150,520),(150,700),(0,700)],'piv':(205,515)}}}
def bauen(k):
  c=CFG[k];o=np.asarray(Image.open(f'{FIG}/{k}.png').convert('RGBA'));H,W=o.shape[:2];vis=o[...,3]>20
  L={};parts={};U=np.zeros((H,W),bool)
  for f,(n,par,z,piv) in [(f,v) for f,v in c.items() if not f.startswith('_')]:
    a=np.asarray(Image.open(f'{HIER}/teile/{k}/{f}.png').convert('RGBA')).copy();a[...,3]=np.where(a[...,3]<8,0,a[...,3])
    L[n]=a;U|=a[...,3]>20;parts[n]={'px':piv[0],'py':piv[1],'par':par,'z':z}
  rest=vis&~U;yy,xx=np.mgrid[0:H,0:W]
  sf=f'{HIER}/teile/{k}/schwanz.png'
  if os.path.exists(sf):   # Foxys eigener Schwanz
    a=np.asarray(Image.open(sf).convert('RGBA')).copy();a[...,3]=np.where(a[...,3]<8,0,a[...,3]);L['schwanz']=a
    S=c.get('_schwanz',{'piv':(W//2,H//2)});parts['schwanz']={'px':S['piv'][0],'py':S['piv'][1],'par':'torso','z':10};rest&=~(a[...,3]>20)
  elif '_schwanz' in c:
    S=c['_schwanz'];m=Image.new('L',(W,H));ImageDraw.Draw(m).polygon(S['poly'],fill=255);tail=rest&(np.asarray(m)>0)
    lab,nl=ndimage.label(tail);sz=ndimage.sum(tail,lab,range(1,nl+1));tail=lab==(1+int(np.argmax(sz)))
    rest&=~tail
    # Schwanz unter den Beinen etwas weitermalen, damit beim Schwingen keine Lücke entsteht
    cover=np.zeros((H,W),bool)
    for n,a in L.items():
      if n.startswith(('bein','fuss')):cover|=a[...,3]>20
    ext=ndimage.binary_dilation(tail,iterations=20)&(cover|rest)&~tail
    rgb=np.ascontiguousarray(o[...,:3][:,:,::-1]).copy();rgb[~tail]=0
    out=cv2.inpaint(rgb,(~tail).astype(np.uint8)*255,5,cv2.INPAINT_TELEA)[:,:,::-1]
    t=np.zeros_like(o);t[...,:3]=np.where(tail[...,None],o[...,:3],out);t[...,3]=np.where(tail,o[...,3],np.where(ext,255,0))
    L['schwanz']=t;parts['schwanz']={'px':S['piv'][0],'py':S['piv'][1],'par':'torso','z':10}
  if rest.sum()>0:
    r=o.copy();r[...,3]=np.where(rest,o[...,3],0);L['hinten']=r;parts['hinten']={'px':W//2,'py':H//2,'par':'torso','z':5}
  # Atlas packen
  boxes={}
  for n,a in L.items():
    ys,xs=np.nonzero(a[...,3]>0);boxes[n]=(xs.min(),ys.min(),xs.max()+1,ys.max()+1)
  order=sorted(L,key=lambda n:-(boxes[n][3]-boxes[n][1]));AW=1024;x=y=rh=0;pos={}
  for n in order:
    w=boxes[n][2]-boxes[n][0];h=boxes[n][3]-boxes[n][1]
    if x+w>AW:x=0;y+=rh+2;rh=0
    pos[n]=(x,y);x+=w+2;rh=max(rh,h)
  at=np.zeros((y+rh,AW,4),np.uint8)
  for n in order:
    x0,y0,x1,y1=boxes[n];ax,ay=pos[n];at[ay:ay+y1-y0,ax:ax+x1-x0]=L[n][y0:y1,x0:x1]
    parts[n].update({'x':int(x0),'y':int(y0),'w':int(x1-x0),'h':int(y1-y0),'ax':int(ax),'ay':int(ay)})
  Image.fromarray(at).save(f'{FIG}/{k}/rig.webp',quality=92,method=6)
  M={'W':W,'H':H,'parts':parts};json.dump(M,open(f'{FIG}/{k}/rig.json','w'),separators=(',',':'))
  # Ruhepose mit dem Original vergleichen
  comp=np.zeros((H,W,4),np.float32)
  for n in sorted(L,key=lambda n:parts[n]['z']):
    a=L[n].astype(np.float32)/255;al=a[...,3:4];comp[...,:3]=a[...,:3]*al+comp[...,:3]*(1-al);comp[...,3:4]=al+comp[...,3:4]*(1-al)
  d=np.abs(comp[...,:3]*255-o[...,:3])[vis].mean();print(k,'Teile',len(L),'Abweichung Ruhepose',round(float(d),2))
for k in sys.argv[1:] or CFG:bauen(k)
