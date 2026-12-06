# 12/7 공감형 "빨간불 맨 앞인데 뒤차가 빵빵" real-SFX mix (run inside Higgsfield sandbox, ~/rl/honk)
# inputs: silent.mp4 + Epidemic Sound: amb horns(hearse various honks) horn2(double tap) heart sigh scr1 scr2 pass pull gulp (.mp3)
#         + ~/rl/mon/sfx/whoosh_snap.wav (shot cuts)
# timeline: amb whole | pass 0.0 (cross traffic) | scribble at doodles 0.2 0.6 3.1 7.85 8.8 11.4 |
#   honk1 5.0 (빵~ long) + 5.72 double tap | heart 5.0~ (x1.35 from 9.6, cut 11.4) | gulp 6.4 |
#   honk2 7.8 long 1.6s | pass 8.3 | honk3 9.75 / 10.2 double taps + 10.65 short | pull away 11.7 | sigh 12.5 | whoosh at cuts
S=~/rl/mon/sfx/whoosh_snap.wav
ffmpeg -y -v error -i amb.mp3 -i horns.mp3 -i horn2.mp3 -i heart.mp3 -i sigh.mp3 -i scr1.mp3 -i scr2.mp3 -i pass.mp3 -i pull.mp3 -i gulp.mp3 -i $S -filter_complex "
[0]atrim=2:17.5,asetpts=N/SR/TB,volume=0.6,afade=t=in:d=0.4,afade=t=out:st=14.4:d=0.6[amb];
[1]asplit=3[ha][hb][hc];
[ha]atrim=4.30:5.08,asetpts=N/SR/TB,volume=1.0,afade=t=out:st=0.66:d=0.12,adelay=5000:all=1[h1];
[hb]atrim=10.45:12.2,asetpts=N/SR/TB,volume=1.0,afade=t=out:st=1.45:d=0.3,adelay=7800:all=1[h2];
[hc]atrim=1.68:2.14,asetpts=N/SR/TB,volume=1.0,afade=t=out:st=0.36:d=0.1,adelay=10650:all=1[h3];
[2]asplit=3[da][db][dc];
[da]volume=1.0,adelay=5720:all=1[d1];[db]volume=1.0,adelay=9750:all=1[d2];[dc]volume=1.0,adelay=10200:all=1[d3];
[3]asplit[ka][kb];
[ka]atrim=0:4.6,asetpts=N/SR/TB,volume='0.45+0.1*t':eval=frame,afade=t=in:d=0.3,adelay=5000:all=1[k1];
[kb]atrim=4.6:7.0,asetpts=N/SR/TB,atempo=1.35,volume=1.1,afade=t=out:st=1.55:d=0.2,adelay=9600:all=1[k2];
[4]atrim=0:3.9,asetpts=N/SR/TB,volume=1.8,afade=t=out:st=3.3:d=0.6,adelay=12500:all=1[sigh];
[5]asplit=3[sa][sb][sc];[6]asplit=3[sd][se][sf];
[sa]volume=0.55,adelay=200:all=1[s1];[sd]volume=0.5,adelay=600:all=1[s2];[sb]volume=0.55,adelay=3100:all=1[s3];
[se]volume=0.5,adelay=7850:all=1[s4];[sc]volume=0.55,adelay=8800:all=1[s5];[sf]volume=0.5,adelay=11400:all=1[s6];
[7]asplit[pa][pb];[pa]volume=0.7,adelay=0:all=1[p1];[pb]volume=0.55,adelay=8300:all=1[p2];
[8]atrim=0:3.3,asetpts=N/SR/TB,volume=0.8,afade=t=in:d=0.1,afade=t=out:st=2.6:d=0.7,adelay=11700:all=1[pull];
[9]atrim=0:0.4,asetpts=N/SR/TB,volume=1.4,adelay=6400:all=1[gulp];
[10]asplit=9[w1][w2][w3][w4][w5][w6][w7][w8][w9];
[w1]volume=0.35,adelay=1550:all=1[x1];[w2]volume=0.35,adelay=2750:all=1[x2];[w3]volume=0.35,adelay=3850:all=1[x3];[w4]volume=0.35,adelay=4850:all=1[x4];[w5]volume=0.35,adelay=6250:all=1[x5];[w6]volume=0.35,adelay=7550:all=1[x6];[w7]volume=0.35,adelay=9550:all=1[x7];[w8]volume=0.35,adelay=10950:all=1[x8];[w9]volume=0.35,adelay=12250:all=1[x9];
[amb][h1][h2][h3][d1][d2][d3][k1][k2][sigh][s1][s2][s3][s4][s5][s6][p1][p2][pull][gulp][x1][x2][x3][x4][x5][x6][x7][x8][x9]amix=inputs=29:normalize=0,atrim=0:15,aformat=sample_rates=48000:channel_layouts=stereo,loudnorm=I=-14:TP=-2.5:LRA=11,alimiter=limit=0.75:level=false[a]" -map "[a]" mix.wav
ffmpeg -y -v error -i silent.mp4 -i mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -movflags +faststart -shortest final.mp4
