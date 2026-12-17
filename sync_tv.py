"""Build bounded, silent previews from MRAK8 public creator embeds."""
from pathlib import Path
import html, json, os, re, subprocess, sys, tempfile
from urllib.parse import urlsplit

out = Path(sys.argv[1]) / 'clips'
out.mkdir(parents=True, exist_ok=True)
manifest = out / 'feed.json'
feeds = json.loads(manifest.read_text()) if manifest.exists() else {}
ffmpeg = os.environ.get('FFMPEG','ffmpeg')

def get(url, ref, dest=None):
    cmd=['curl','-fsL','--proto','=https','--max-time','25','--max-filesize','45000000','-e',ref,url]
    if dest: cmd.extend(['-o',str(dest)])
    return subprocess.check_output(cmd).decode().replace(r'\"','"')

def sources(name):
    if name=='Instagram':
        profile=get('https://www.instagram.com/mrak8.merch/embed/','https://www.instagram.com/')
        for code in dict.fromkeys(re.findall(r'"GraphVideo","id":"\d+","shortcode":"([\w-]+)"',profile)):
            yield code,'https://www.instagram.com/reel/'+code+'/',None
    else:
        profile=get('https://www.tiktok.com/embed/@mrak8_merch','https://www.tiktok.com/')
        for match in re.finditer(r'"playAddr":"(https:[^"]+)"',profile):
            ids=re.findall(r'"id":"(\d{19})"',profile[:match.start()])
            if ids and '/video/'+ids[-1] in profile:
                yield ids[-1],'https://www.tiktok.com/@mrak8_merch/video/'+ids[-1],match[1]

def preview(post,url,target):
    if not url:
        body=get(post+'embed/',post)
        url=re.search(r'"video_url":"(https:[^"]+)"',body)[1]
    url=html.unescape(url.replace(chr(92)*3+'/', '/').replace(r'\/','/').replace(chr(92)*2+'u0026','&').replace(r'\u0026','&'))
    host=urlsplit(url).hostname or ''
    if not host.endswith(('.cdninstagram.com','.fbcdn.net','.tiktokcdn.com','.tiktokcdn-eu.com','.tiktokcdn-us.com')): raise ValueError('unsupported host '+host)
    with tempfile.TemporaryDirectory() as tmp:
        raw=Path(tmp)/'video.mp4'
        get(url,'https://www.tiktok.com/' if 'tiktok' in post else 'https://www.instagram.com/',raw)
        # Keep the entire vertical frame, with diffuse monochrome wings.
        graph='[0:v]fps=15,format=yuv420p,hue=s=0,split=2[a][b];[a]scale=432:320:force_original_aspect_ratio=increase,crop=432:320,boxblur=14:2,eq=brightness=-0.16[bg];[b]scale=432:320:force_original_aspect_ratio=decrease[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2'
        subprocess.run([ffmpeg,'-loglevel','error','-y','-protocol_whitelist','file','-f','mov','-t','10','-i',str(raw),'-filter_complex',graph,'-an','-c:v','libx264','-preset','fast','-crf','24','-maxrate','300k','-bufsize','360k','-movflags','+faststart',str(target)],check=True,timeout=60)

def signature(path):
    return subprocess.check_output([ffmpeg,'-loglevel','error','-i',str(path),'-vf','fps=2,crop=180:320,scale=12:16','-pix_fmt','gray','-f','rawvideo','-'],timeout=15)

def duplicate(a,b):
    return sum(abs(x-y) for x,y in zip(a,b)) < 14*min(len(a),len(b))

seen=[]
for name in ('Instagram','TikTok'):
    old=feeds.get(name,[])
    result=[]
    try:
        for code,post,url in list(sources(name))[:6]:
            target=out/(name+'-'+code+'.mp4')
            if not target.exists():
                try: preview(post,url,target)
                except Exception as e:
                    target.unlink(missing_ok=True)
                    print(name,code,type(e).__name__,getattr(e,'returncode',''),str(e)[:70] if isinstance(e,ValueError) else '')
                    continue
            key=signature(target)
            if not key or any(duplicate(key,k) for k in seen): continue
            seen.append(key)
            result.append(dict(src='studio/clips/'+target.name,post=post))
            if len(result)==3: break
    except Exception as e: print(name,type(e).__name__)
    for row in old:
        if len(result)>=3: break
        if row in result: continue
        key=signature(out/Path(row['src']).name)
        if any(duplicate(key,k) for k in seen): continue
        result.append(row)
        seen.append(key)
    feeds[name]=result or old
    print(name,len(feeds[name]))
manifest.write_text(json.dumps(feeds,indent=2))
keep={row['src'].split('/')[-1] for rows in feeds.values() for row in rows}
for f in out.glob('*.mp4'):
    if re.fullmatch(r'(Instagram|TikTok)-[\w-]+\.mp4',f.name) and f.name not in keep:f.unlink()
