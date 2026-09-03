from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
from pathlib import Path
import math, random

W,H=640,360
FPS=15
FRAMES=105
OUT=Path('assets/demos')
OUT.mkdir(parents=True,exist_ok=True)

def ease(x):
    x=max(0,min(1,x)); return x*x*(3-2*x)
def phase(t,a,b): return ease((t-a)/(b-a)) if b>a else 0

def bg():
    im=Image.new('RGB',(W,H),(5,7,6)); px=im.load()
    for y in range(H):
        for x in range(W):
            d=((x-W*.52)**2+(y-H*.42)**2)**.5
            glow=max(0,1-d/430)
            px[x,y]=(int(5+8*glow),int(7+10*glow),int(6+7*glow))
    return im

def shadow(im,box,blur=12,alpha=120):
    lay=Image.new('RGBA',im.size); d=ImageDraw.Draw(lay); d.ellipse(box,fill=(0,0,0,alpha)); lay=lay.filter(ImageFilter.GaussianBlur(blur)); im.paste(lay,(0,0),lay)

def ball(im,x,y,r,color,label=None,highlight=True):
    shadow(im,(x-r*.75,y+r*.45,x+r*.9,y+r*1.05),6,130)
    lay=Image.new('RGBA',im.size); d=ImageDraw.Draw(lay)
    for rr in range(int(r),0,-1):
        q=rr/r
        k=.55+.45*(1-q)
        c=tuple(int(min(255,v*k)) for v in color)
        d.ellipse((x-rr,y-rr,x+rr,y+rr),fill=(*c,255))
    if highlight: d.ellipse((x-r*.48,y-r*.55,x-r*.02,y-r*.14),fill=(255,255,255,150))
    if label:
        d.ellipse((x-r*.38,y-r*.38,x+r*.38,y+r*.38),fill=(241,239,229,255))
        d.text((x,y-1),str(label),anchor='mm',fill=(18,18,17,255),stroke_width=0)
    im.paste(lay,(0,0),lay)

def save(frames,name):
    frames[0].save(OUT/name,save_all=True,append_images=frames[1:],duration=int(1000/FPS),loop=0,format='WEBP',quality=84,method=5)

def pool_frame(i):
    t=i/(FRAMES-1); im=bg(); d=ImageDraw.Draw(im)
    # table and wood rail
    d.rounded_rectangle((25,25,615,330),radius=28,fill=(74,42,15),outline=(190,135,55),width=3)
    for k in range(8): d.rounded_rectangle((38+k,38+k,602-k,317-k),radius=20,outline=(116-k*4,77-k*2,28),width=1)
    d.rounded_rectangle((43,43,597,312),radius=18,fill=(7,68,47))
    # cloth gradient and texture
    overlay=Image.new('RGBA',(W,H)); od=ImageDraw.Draw(overlay)
    for r in range(250,0,-8): od.ellipse((320-r*1.8,178-r,320+r*1.8,178+r),fill=(20,128,91,max(0,int(2*(250-r)))))
    for x in range(48,598,7): od.line((x,47,x,308),fill=(255,255,255,4),width=1)
    im.paste(overlay,(0,0),overlay)
    d=ImageDraw.Draw(im)
    pockets=[(43,43),(320,40),(597,43),(43,312),(320,315),(597,312)]
    for x,y in pockets:
        d.ellipse((x-15,y-15,x+15,y+15),fill=(1,2,2),outline=(40,27,11),width=4)
    # shot timing
    strike=phase(t,.18,.31); travel=phase(t,.30,.48); hit=phase(t,.47,.62); reset=phase(t,.88,1)
    cue_x=158+(142*travel)*(1-reset); cue_y=202-35*travel*(1-reset)
    target_x=310+(205*hit)*(1-reset); target_y=165-112*hit*(1-reset)
    # guide
    if t<.31 or reset>.4: d.line((cue_x+12,cue_y-3,310,165),fill=(235,238,220,80),width=1)
    # moving trail
    if .32<t<.54:
        for q in range(1,5):
            a=55-q*10; xx=cue_x-q*14; yy=cue_y+q*3
            d.ellipse((xx-10,yy-10,xx+10,yy+10),fill=(245,242,230,a))
    # cluster scatters after hit
    spread=math.sin(math.pi*min(1,max(0,(t-.47)/.25)))*(1-reset)
    ball(im,348+34*spread,130-18*spread,15,(222,169,30))
    ball(im,355+45*spread,203+29*spread,15,(47,107,174))
    ball(im,343-25*spread,178+36*spread,15,(194,56,45))
    ball(im,369+26*spread,160-6*spread,15,(22,22,22),'8')
    ball(im,target_x,target_y,15,(177,47,43),'11')
    ball(im,cue_x,cue_y,16,(239,237,226))
    # cue aligned into cueball
    pull=(1-strike)*22 if t<.31 else 34
    tipx=cue_x-18-pull; tipy=cue_y+5
    length=210
    ang=math.atan2(cue_y-165,cue_x-310) # visual basis
    d.line((tipx-length,tipy+36,tipx,tipy),fill=(96,54,19),width=9)
    d.line((tipx-length,tipy+34,tipx-12,tipy+1),fill=(210,153,78),width=6)
    d.line((tipx-10,tipy+1,tipx,tipy),fill=(220,231,218),width=5)
    if .46<t<.56:
        rr=8+60*phase(t,.46,.56); a=int(220*(1-phase(t,.46,.56)))
        d.ellipse((310-rr,165-rr,310+rr,165+rr),outline=(255,225,112,a),width=3)
    return im

def draw_pawn(im,x,y,color,scale=1):
    shadow(im,(x-13*scale,y+10*scale,x+13*scale,y+22*scale),5,105)
    lay=Image.new('RGBA',im.size); d=ImageDraw.Draw(lay)
    d.ellipse((x-13*scale,y+4*scale,x+13*scale,y+20*scale),fill=(*color,255),outline=(255,255,255,65),width=1)
    d.polygon([(x-9*scale,y+8*scale),(x-5*scale,y-6*scale),(x+5*scale,y-6*scale),(x+9*scale,y+8*scale)],fill=(*color,255))
    d.ellipse((x-8*scale,y-18*scale,x+8*scale,y-2*scale),fill=tuple(min(255,c+24) for c in color)+(255,))
    d.ellipse((x-4*scale,y-15*scale,x+1*scale,y-10*scale),fill=(255,255,255,115))
    im.paste(lay,(0,0),lay)

def ludo_base():
    im=bg(); d=ImageDraw.Draw(im)
    bx,by,S=175,29,302
    d.rounded_rectangle((bx-8,by-8,bx+S+8,by+S+8),radius=22,fill=(45,42,35),outline=(190,161,97),width=2)
    d.rounded_rectangle((bx,by,bx+S,by+S),radius=16,fill=(239,235,222))
    q=116; colors=[(210,62,59),(54,118,190),(52,145,91),(211,168,39)]
    rects=[(bx+5,by+5,bx+q,by+q),(bx+S-q,by+5,bx+S-5,by+q),(bx+5,by+S-q,bx+q,by+S-5),(bx+S-q,by+S-q,bx+S-5,by+S-5)]
    for rect,c in zip(rects,colors):
        d.rounded_rectangle(rect,radius=11,fill=c)
        x1,y1,x2,y2=rect; d.rounded_rectangle((x1+24,y1+24,x2-24,y2-24),radius=14,fill=(247,242,229))
    # cross path
    d.rectangle((bx+q,by,bx+S-q,by+S),fill=(248,245,235)); d.rectangle((bx,by+q,bx+S,by+S-q),fill=(248,245,235))
    cell=(S-2*q)/3
    for n in range(1,4):
        x=bx+q+n*cell; d.line((x,by,x,by+S),fill=(171,163,147),width=1)
        y=by+q+n*cell; d.line((bx,y,bx+S,y),fill=(171,163,147),width=1)
    for y in range(by,by+S+1,int(cell)): d.line((bx+q,y,bx+S-q,y),fill=(171,163,147),width=1)
    for x in range(bx,bx+S+1,int(cell)): d.line((x,by+q,x,by+S-q),fill=(171,163,147),width=1)
    cx,cy=bx+S//2,by+S//2
    d.polygon([(cx,cy),(bx+q,by+q),(bx+S-q,by+q)],fill=colors[1]);d.polygon([(cx,cy),(bx+S-q,by+q),(bx+S-q,by+S-q)],fill=colors[3]);d.polygon([(cx,cy),(bx+S-q,by+S-q),(bx+q,by+S-q)],fill=colors[2]);d.polygon([(cx,cy),(bx+q,by+S-q),(bx+q,by+q)],fill=colors[0])
    return im

def ludo_frame(i):
    t=i/(FRAMES-1); im=ludo_base(); d=ImageDraw.Draw(im); colors={'r':(210,62,59),'b':(54,118,190),'g':(52,145,91),'y':(211,168,39)}
    # home pawns
    for x,y,c in [(218,82,'r'),(270,82,'r'),(382,82,'b'),(432,82,'b'),(218,280,'g'),(420,280,'y')]: draw_pawn(im,x,y,colors[c],.78)
    roll=phase(t,.08,.28); move=phase(t,.34,.72); reset=phase(t,.9,1)
    path=[(245,115),(278,135),(310,151),(342,151),(374,151),(405,151)]
    seg=move*(len(path)-1); idx=min(len(path)-2,int(seg)); f=seg-idx
    x=path[idx][0]*(1-f)+path[idx+1][0]*f; y=path[idx][1]*(1-f)+path[idx+1][1]*f
    hop=abs(math.sin(move*math.pi*5))*13*(1-reset)
    if reset>0: x=x*(1-reset)+path[0][0]*reset;y=y*(1-reset)+path[0][1]*reset
    d.ellipse((x-12,y+8,x+12,y+15),fill=(0,0,0,80))
    draw_pawn(im,x,y-hop,colors['r'],1.02)
    # 3d dice tile, visibly changes values
    die=Image.new('RGBA',(72,72)); dd=ImageDraw.Draw(die);dd.rounded_rectangle((5,5,67,67),radius=15,fill=(249,246,237),outline=(185,174,151),width=2)
    val=1+int(roll*17)%6; spots={1:[(36,36)],2:[(23,23),(49,49)],3:[(22,22),(36,36),(50,50)],4:[(22,22),(50,22),(22,50),(50,50)],5:[(22,22),(50,22),(36,36),(22,50),(50,50)],6:[(22,20),(50,20),(22,36),(50,36),(22,52),(50,52)]}[val]
    for sx,sy in spots: dd.ellipse((sx-5,sy-5,sx+5,sy+5),fill=(28,28,26))
    angle=(roll*720)%360; die=die.rotate(angle,resample=Image.Resampling.BICUBIC,expand=True)
    im.paste(die,(505-die.width//2,180-die.height//2),die)
    return im

def carrom_base():
    im=bg();d=ImageDraw.Draw(im);x0,y0,x1,y1=165,22,475,332
    d.rounded_rectangle((x0-12,y0-12,x1+12,y1+12),radius=24,fill=(110,59,25),outline=(205,151,76),width=3)
    d.rounded_rectangle((x0,y0,x1,y1),radius=15,fill=(218,181,117),outline=(247,220,164),width=3)
    d.rounded_rectangle((x0+17,y0+17,x1-17,y1-17),radius=8,outline=(120,54,29),width=2)
    for x,y in [(x0+8,y0+8),(x1-8,y0+8),(x0+8,y1-8),(x1-8,y1-8)]: d.ellipse((x-16,y-16,x+16,y+16),fill=(25,13,7),outline=(165,105,55),width=4)
    cx,cy=320,177;d.ellipse((cx-48,cy-48,cx+48,cy+48),outline=(145,48,38),width=3);d.ellipse((cx-16,cy-16,cx+16,cy+16),outline=(145,48,38),width=2)
    for yy in (80,274):
        d.line((220,yy,420,yy),fill=(135,53,31),width=3);d.line((220,yy+9,420,yy+9),fill=(135,53,31),width=1)
        for xx in (235,405): d.ellipse((xx-9,yy-5,xx+9,yy+13),outline=(135,53,31),width=2)
    return im

def carrom_coin(im,x,y,r,color): ball(im,x,y,r,color,highlight=True)
def carrom_frame(i):
    t=i/(FRAMES-1);im=carrom_base();d=ImageDraw.Draw(im);hit=phase(t,.26,.42);scatter=phase(t,.42,.68);reset=phase(t,.9,1)
    # guide
    if t<.42:d.line((320,275,320,177),fill=(114,52,29),width=1)
    sx=320;sy=276-97*hit*(1-reset)
    # coins scatter from cluster
    offsets=[(-18,-8,(33,29,26)),(18,-8,(244,229,197)),(-10,17,(244,229,197)),(12,18,(31,27,24)),(0,-25,(32,28,25))]
    dirs=[(-54,-40),(58,-34),(-40,56),(53,51),(12,-62)]
    for (ox,oy,c),(dx,dy) in zip(offsets,dirs): carrom_coin(im,320+ox+dx*scatter*(1-reset),177+oy+dy*scatter*(1-reset),13,c)
    qx=320+105*scatter*(1-reset);qy=177-108*scatter*(1-reset);carrom_coin(im,qx,qy,14,(190,43,40))
    carrom_coin(im,sx,sy,18,(220,239,239));d.ellipse((sx-11,sy-11,sx+11,sy+11),outline=(43,104,126),width=3)
    if .39<t<.53:
        rr=10+65*phase(t,.39,.53);a=int(200*(1-phase(t,.39,.53)));d.ellipse((320-rr,177-rr,320+rr,177+rr),outline=(255,224,129,a),width=3)
    return im

for name,fn in [('pool.webp',pool_frame),('ludo.webp',ludo_frame),('carrom.webp',carrom_frame)]:
    if (OUT/name).exists():
        print('skip',name)
        continue
    frames=[fn(i) for i in range(FRAMES)]
    save(frames,name)
    print(name,(OUT/name).stat().st_size)


