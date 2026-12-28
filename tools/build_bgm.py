#!/usr/bin/env python3
"""tools/bgm.html の楽譜を Chromium で鳴らして audio/*.mp3 に書き出す。 pip install lameenc、Node の playwright が必要"""
import base64, json, os, subprocess, lameenc
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
js = "const{chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage();p.on('pageerror',e=>console.error(e.message));await p.goto('file://%s/tools/bgm.html');process.stdout.write(JSON.stringify(await p.evaluate(()=>renderAll())));await b.close()})()" % ROOT
out = json.loads(subprocess.run(['node', '-e', js], capture_output=True, check=True, text=True).stdout)
os.makedirs(ROOT + '/audio', exist_ok=True)
for k, (d, peak) in out.items():
    e = lameenc.Encoder(); e.set_bit_rate(96); e.set_in_sample_rate(32000); e.set_channels(2); e.set_quality(2); e.silence()
    m = e.encode(base64.b64decode(d)) + e.flush(); open(f'{ROOT}/audio/{k}.mp3', 'wb').write(m); print(k, 'peak %.2f' % peak, len(m))
