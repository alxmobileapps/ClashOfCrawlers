import json,base64,os,shutil
PRE='src/'
sh=open('src/shell.html').read();g=open('src/game.js').read();sp=open('src/sprites50.json').read()
A={}
for f in sorted(os.listdir('src/assets')):
    if f.endswith('.mp3'):A[f[:-4]]='data:audio/mpeg;base64,'+base64.b64encode(open(PRE+'assets/'+f,'rb').read()).decode()  # short sound clips are inlined
    if f.endswith('.webp'):A[f[:-5]]='data:image/webp;base64,'+base64.b64encode(open('src/assets/'+f,'rb').read()).decode()
out=sh.replace('/*SPRITES*/',sp).replace('/*ASSETS*/',json.dumps(A)).replace('/*GAME*/',g)
os.makedirs('www/music',exist_ok=True);open('www/index.html','w').write(out)
for f in os.listdir('src/music'):shutil.copy('src/music/'+f,'www/music/'+f)  # background music stays as separate files
print(len(out)//1024,'KB')
