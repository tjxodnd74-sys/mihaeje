# 12/5 spiral reel real-SFX mix (run inside Higgsfield sandbox, ~/rl/es)
# inputs: silent.mp4 + Epidemic Sound: amb heart gulp riser sensor squeal horn sigh (.mp3) + ~/rl/mon/sfx/whoosh_snap.wav
# timeline: amb whole | heart 1.9~ (x1.3 tempo from 5.8, cut 12.6) | gulp 2.2 | riser(stretched 0.6) peaks 8.3 |
#           sensor beeps 3.3~7.3 then solid tone 7.3~10.3 | squeal 5.75 | scrape(squeal pitched 0.75) 6.9 | horn 8.3 | sigh 12.8 | whoosh at cuts
S=~/rl/mon/sfx/whoosh_snap.wav
ffmpeg -y -v error -i amb.mp3 -i heart.mp3 -i gulp.mp3 -i riser.mp3 -i sensor.mp3 -i squeal.mp3 -i horn.mp3 -i sigh.mp3 -i $S -filter_complex "
[0]atrim=3:18.5,asetpts=N/SR/TB,volume=0.55,afade=t=in:d=0.6,afade=t=out:st=14.8:d=0.7[amb];
[1]asplit[h1s][h2s];
[h1s]atrim=0.4:4.3,asetpts=N/SR/TB,volume='0.35+0.12*t':eval=frame,afade=t=in:d=0.4,adelay=1900:all=1[h1];
[h2s]atrim=4.3:13.0,asetpts=N/SR/TB,atempo=1.3,volume=1.0,afade=t=out:st=6.3:d=0.4,adelay=5800:all=1[h2];
[2]volume=1.3,adelay=2200:all=1[gulp];
[3]atrim=0:3.05,asetpts=N/SR/TB,atempo=0.6,volume=0.9,adelay=3250:all=1[ris];
[4]asplit[sa][sb];
[sa]atrim=6.2:10.2,asetpts=N/SR/TB,volume=3.2,afade=t=in:d=0.3,adelay=3300:all=1[s1];
[sb]atrim=0.5:3.5,asetpts=N/SR/TB,volume=2.6,afade=t=out:st=2.3:d=0.7,adelay=7300:all=1[s2];
[5]asplit[qa][qb];
[qa]atrim=0.2:1.8,asetpts=N/SR/TB,volume=1.8,afade=t=out:st=1.1:d=0.5,adelay=5750:all=1[sq];
[qb]atrim=0.6:2.2,asetpts=N/SR/TB,asetrate=44100*0.75,aresample=44100,volume=1.2,afade=t=in:d=0.15,afade=t=out:st=1.0:d=0.6,adelay=6900:all=1[scr];
[6]atrim=0:1.0,asetpts=N/SR/TB,volume=1.2,afade=t=out:st=0.85:d=0.15,adelay=8300:all=1[horn];
[7]atrim=0:2.6,asetpts=N/SR/TB,volume=2.2,afade=t=out:st=2.2:d=0.4,adelay=12800:all=1[sigh];
[8]asplit=4[w1][w2][w3][w4];
[w1]volume=0.7,adelay=1950:all=1[x1];[w2]volume=0.7,adelay=5750:all=1[x2];[w3]volume=0.8,adelay=8250:all=1[x3];[w4]volume=0.6,adelay=12550:all=1[x4];
[amb][h1][h2][gulp][ris][s1][s2][sq][scr][horn][sigh][x1][x2][x3][x4]amix=inputs=15:normalize=0,atrim=0:15.5,aformat=sample_rates=48000:channel_layouts=stereo,loudnorm=I=-14:TP=-1.5:LRA=11[a]" -map "[a]" mix.wav
ffmpeg -y -v error -i silent.mp4 -i mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -movflags +faststart -shortest spiral_es_final.mp4
