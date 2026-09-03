import math, os, sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0,os.path.join(ROOT,'.media-tools'))
import imageio.v2 as imageio
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
W,H,FPS,SECONDS=1920,1080,24,9
OUT=os.path.join(ROOT,'assets','demos','checkers-fhd-v3.mp4')
BOARD=780; BX,BY=(W-BOARD)//2,150; CELL=BOARD//8
RED=(218,57,61); IVORY=(243,225,181)
def ease(t):
 t=max(0,min(1,t)); return t*t*(3-2*t)
def center(s):
 r,c=s; return BX+c*CELL+CELL//2,BY+r*CELL+CELL//2
def tween(a,b,t,jump=False):
 x1,y1=center(a);x2,y2=center(b);q=ease(t);x=x1+(x2-x1)*q;y=y1+(y2-y1)*q
 if jump:y-=math.sin(math.pi*q)*58
 return x,y
def piece(layer,xy,color,king=False,alpha=255,scale=1):
 d=ImageDraw.Draw(layer,'RGBA');x,y=xy;r=int(CELL*.35*scale);dark=tuple(max(0,c-55) for c in color)
 d.ellipse((x-r+8,y-r+14,x+r+8,y+r+14),fill=(0,0,0,int(90*alpha/255)))
 d.ellipse((x-r,y-r,x+r,y+r),fill=(*dark,alpha),outline=(255,255,255,int(55*alpha/255)),width=3)
 d.ellipse((x-r+5,y-r+3,x+r-5,y+r-7),fill=(*color,alpha));d.ellipse((x-r+13,y-r+11,x+r-13,y+r-15),outline=(255,255,255,int(60*alpha/255)),width=3)
 if king:
  pts=[];rr=r*.48
  for i in range(10):
   a=-math.pi/2+i*math.pi/5;rad=rr if i%2==0 else rr*.43;pts.append((x+math.cos(a)*rad,y+math.sin(a)*rad))
  d.polygon(pts,fill=(255,205,67,alpha),outline=(255,243,180,alpha))
def make_frame(frame):
 t=frame/FPS;img=Image.new('RGBA',(W,H),(6,6,8,255));bg=ImageDraw.Draw(img)
 bg.ellipse((250,-120,1670,1300),fill=(19,14,9,255))
 shadow=Image.new('RGBA',(W,H));sd=ImageDraw.Draw(shadow);sd.rounded_rectangle((BX-42,BY-35,BX+BOARD+42,BY+BOARD+48),38,fill=(0,0,0,180));shadow=shadow.filter(ImageFilter.GaussianBlur(28));img=Image.alpha_composite(img,shadow)
 d=ImageDraw.Draw(img,'RGBA');d.rounded_rectangle((BX-25,BY-25,BX+BOARD+25,BY+BOARD+25),30,fill=(74,43,23,255),outline=(238,188,91,90),width=3)
 for r in range(8):
  for c in range(8):d.rectangle((BX+c*CELL,BY+r*CELL,BX+(c+1)*CELL,BY+(r+1)*CELL),fill=(235,210,158,255) if (r+c)%2==0 else (82,56,42,255))
 d.rounded_rectangle((BX-2,BY-2,BX+BOARD+2,BY+BOARD+2),8,outline=(255,225,154,110),width=4)
 reds={(7,0),(7,2),(7,4),(6,1),(6,3),(5,0),(5,4),(1,6)};ivories={(0,1),(0,3),(0,5),(1,0),(1,2),(2,3),(2,5),(3,6)};moving=None;captured=None;king=False
 if 1<=t<2.2:moving=('r',(5,0),(4,1),(t-1)/1.2,False);reds.remove((5,0))
 elif t>=2.2:reds.remove((5,0));reds.add((4,1))
 if 2.7<=t<3.9:moving=('i',(2,3),(3,2),(t-2.7)/1.2,False);ivories.remove((2,3))
 elif t>=3.9:ivories.remove((2,3));ivories.add((3,2))
 if 4.25<=t<5.65:moving=('r',(4,1),(2,3),(t-4.25)/1.4,True);reds.remove((4,1));captured=(3,2);ivories.discard((3,2))
 elif t>=5.65:reds.discard((4,1));reds.add((2,3));ivories.discard((3,2))
 if 6<=t<7.25:moving=('r',(1,6),(0,7),(t-6)/1.25,False);reds.remove((1,6))
 elif t>=7.25:reds.discard((1,6));reds.add((0,7));king=True
 layer=Image.new('RGBA',(W,H));
 for s in ivories:piece(layer,center(s),IVORY)
 for s in reds:piece(layer,center(s),RED,king and s==(0,7))
 if captured:
  fade=max(0,1-(t-4.25)/1.2);piece(layer,center(captured),IVORY,alpha=int(255*fade),scale=1-.25*(1-fade))
 if moving:
  side,a,b,q,j=moving;piece(layer,tween(a,b,q,j),RED if side=='r' else IVORY)
 if 7.25<=t<8.4:
  pulse=(math.sin((t-7.25)*math.pi*3)+1)/2;glow=Image.new('RGBA',(W,H));gd=ImageDraw.Draw(glow);x,y=center((0,7));rr=70+18*pulse;gd.ellipse((x-rr,y-rr,x+rr,y+rr),outline=(255,207,73,150),width=8);layer=Image.alpha_composite(layer,glow.filter(ImageFilter.GaussianBlur(8)))
 img=Image.alpha_composite(img,layer);return np.asarray(img.convert('RGB'))
os.makedirs(os.path.dirname(OUT),exist_ok=True)
w=imageio.get_writer(OUT,fps=FPS,codec='libx264',quality=8,macro_block_size=None,ffmpeg_log_level='error')
for i in range(FPS*SECONDS):w.append_data(make_frame(i))
w.close();print(OUT,os.path.getsize(OUT))
