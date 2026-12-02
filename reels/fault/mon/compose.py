import subprocess,json
# segments: (clip, src_start, src_dur, out_dur)
SEG=[('v0',0,4.0,4.0),('v1',0,5.0,7.2),('v2',0,5.0,3.2),('v3',0,5.0,6.1),('v4',0,5.0,2.35),('v5',0,5.0,6.55),('v6',0,5.0,3.0),('v7',0,5.0,7.1),('v8',0,5.0,3.45)]
parts=[]
for i,(c,ss,sd,od) in enumerate(SEG):
    f=sd/od
    subprocess.run(['ffmpeg','-v','error','-y','-ss',str(ss),'-t',str(sd),'-i',f'vid/{c}.mp4','-vf',f'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setpts=PTS/{f},fps=30','-an','-t',str(od),'-c:v','libx264','-crf','17','-pix_fmt','yuv420p',f'seg{i}.mp4'],check=True)
    parts.append(f'seg{i}.mp4')
# ending: last frame of v8 held with slow zoom 3.85s
subprocess.run(['ffmpeg','-v','error','-y','-sseof','-0.1','-i','vid/v8.mp4','-frames:v','1','-update','1','end.png'],check=True)
subprocess.run(['ffmpeg','-v','error','-y','-loop','1','-i','end.png','-vf',"scale=1188:2112,zoompan=z='1+0.0008*on':d=1:s=1080x1920:fps=30",'-t','3.85','-c:v','libx264','-crf','17','-pix_fmt','yuv420p','seg9.mp4'],check=True)
parts.append('seg9.mp4')
open('lb.txt','w').write(''.join(f'file {p}\n' for p in parts))
subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-i','lb.txt','-c','copy','bg.mp4'],check=True)
subprocess.run(['ffmpeg','-v','error','-y','-i','bg.mp4','-i','ov.mov','-filter_complex','[0:v][1:v]overlay=0:0:format=auto,format=yuv420p[v]','-map','[v]','-t','46.8','-c:v','libx264','-crf','19','-preset','medium','-r','30','mon_silent.mp4'],check=True)
print('ok')
