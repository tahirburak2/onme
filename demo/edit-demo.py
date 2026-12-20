from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import subprocess

root=Path(__file__).resolve().parent
font='/System/Library/Fonts/Supplemental/Arial Bold.ttf'
labels=[
 ('Student verification',14,19),
 ('Administrator approval',27,32),
 ('Wishlist request',50,56),
 ('Support pledge',80,85),
 ('User-reported progress',94,99),
 ('Student receipt confirmation',108,113),
]
for index,(text,_,_) in enumerate(labels):
    image=Image.new('RGBA',(1920,1080),(0,0,0,0));draw=ImageDraw.Draw(image)
    left,top,right,bottom=740,38,1180,98
    draw.rounded_rectangle((left+2,top+5,right+2,bottom+5),radius=17,fill=(30,30,30,35))
    draw.rounded_rectangle((left,top,right,bottom),radius=17,fill=(255,255,255,243))
    draw.rounded_rectangle((left,top,left+10,bottom),radius=5,fill=(245,134,8,255))
    face=ImageFont.truetype(font,26)
    bounds=draw.textbbox((0,0),text,font=face)
    draw.text(((1920-(bounds[2]-bounds[0]))/2,top+15),text,font=face,fill=(38,38,38,255))
    image.save(root/f'label-{index:02}.png')
cmd=['ffmpeg','-y','-i',str(root/'onme-browser-recording.webm')]
for index in range(len(labels)):
    cmd+=['-loop','1','-framerate','25','-i',str(root/f'label-{index:02}.png')]
filters=['[0:v]crop=1920:994:0:0,scale=1920:1080:flags=lanczos,format=yuv420p[base]']
current='base'
for index,(_,start,end) in enumerate(labels):
    label=f'overlay{index}'
    nxt=f'v{index}'
    filters.append(f'[{index+1}:v]format=rgba,fade=t=in:st={start}:d=0.35:alpha=1,fade=t=out:st={end-0.35}:d=0.35:alpha=1[{label}]')
    filters.append(f'[{current}][{label}]overlay=0:0:enable=between(t\\,{start}\\,{end}):eof_action=pass[{nxt}]')
    current=nxt
cmd+=['-filter_complex',';'.join(filters),'-map',f'[{current}]','-an','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',str(root/'onme-demo-final.mp4')]
subprocess.run(cmd,check=True)
