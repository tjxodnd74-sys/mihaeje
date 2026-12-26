import json,subprocess,numpy as np
cuts=[(3.45,.35),(7.25,.55),(10.05,.55),(14.08,.25),(16.07,.55),(19.6,.3),(22.05,.5)]
sr=44100
a=subprocess.run(['ffmpeg','-v','error','-i','raw.wav','-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout
x=np.frombuffer(a,dtype=np.float32)
out=[];p=0
for t,g in cuts:
  i=int(t*sr);out+=[x[p:i],np.zeros(int(g*sr),np.float32)];p=i
out.append(x[p:]);y=np.concatenate(out)
y.astype(np.float32).tofile('n.f32')
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','1','-i','n.f32','narr.wav'])
def mp(t):
  s=0
  for c,g in cuts:
    if t>=c: s+=g
  return round(t+s,2)
W=json.load(open('w_raw.json'))
json.dump([[mp(a),w,mp(b)] for a,w,b in W],open('words.json','w'),ensure_ascii=False)
print(len(y)/sr)
for a,w,b in json.load(open('words.json')): print(a,w,b,end=' | ')
