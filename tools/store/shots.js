// 使い方: OUT=<出力先> node tools/store/shots.js en 1-summit … 場面を 1 つ作って止め、20 言語で撮る(リポジトリを http://localhost:8099 で配信しておく)
const {chromium}=require('playwright');(async()=>{const L=process.argv[2],b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:{width:960,height:445},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:L==='ja'?'ja-JP':'en-US'});
const which=process.argv.slice(3);for(const k of which){const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{const r=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>window.__hold?(window.__f=f,1):r(f)});
const T={'1-summit':['winter,morning,clear',24,8],'2-jump':['winter,noon,clear','ramp',0],'3-lake':['autumn,sunset,clear','lake',0],'5-town':['winter,night,clear',8810,14],'4-avalanche':['spring,morning,clear','av',0],'6-sky':['summer,dawn,sea',1050,10]}[k];
await p.goto('http://localhost:8099/?scene='+T[0]);await p.waitForFunction(()=>document.body.dataset.ready,{timeout:60000});await p.evaluate(()=>{window.__hold=1});await p.waitForFunction(()=>window.__f);
await p.evaluate(([at,nf])=>{Game.play();const P=Game.P;let n=performance.now()+100;const fr=k=>{for(let i=0;i<k;i++){n+=33;window.__f(n)}};const put=(s,v)=>{const o=W.pos(s,W.line(s)),g=(W.P(s+6)-W.P(s-6))/12;P.s=s;P.pos.set(o.x,W.ground(o.x,o.z),o.z);P.vel.set(o.tx*v,g*v,o.tz*v);P.yaw=Math.atan2(o.tx,-o.tz);P.gate=V.G.gates.findIndex(g=>g.s>s);P.cp=s>4250?2:s>1530?1:0;P.avOn=false;P.combo=9;P.bonus=s*3.1|0;P.alt=P.pos.y;for(let i=0;i<40&&V.terrain(P.pos,200);i++);V.objects(P.pos)};
 const key=(c,d)=>dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c}));
 if(at===0){fr(nf);document.getElementById('toast').className=''}
 else if(at==='ramp'){const r=W.ramps[5];put(r.s-36,33);const o=W.pos(r.s-36,r.off);P.pos.set(o.x,W.ground(o.x,o.z),o.z);let g=0;while(P.s<r.s-7&&g++<900)Game.step(1/120);g=0;while(P.s<r.s-.5&&g++<40)fr(1);g=0;while(g++<27){if(g>17)key('ArrowLeft',1);fr(1)}key('ArrowLeft',0)}
 else if(at==='lake'){const w=W.waters.find(w=>w.lake&&Math.abs(w.s-4265)<30)||W.waters.find(w=>w.lake);put(w.s-w.a-26,19);let g=0;while(!P.water&&g++<90)fr(1);key('ArrowLeft',1);fr(9);key('ArrowLeft',0)}
 else if(at==='av'){put(640,30);P.avOn=true;P.av=P.s-62;P.avS=1;fr(10)}
 else{put(at,at<99?9:17);fr(6);key('ArrowRight',1);fr(nf-6);key('ArrowRight',0)}},T.slice(1));
const T4={1:TX=>0};const base=await p.evaluate(()=>{const t=document.getElementById('toast');return LANGS[LANG][1].slice()});
const tk={'3-lake':'n_water','4-avalanche':'n_aval'}[k];for(const l of await p.evaluate(()=>Object.keys(LANGS))){await p.evaluate(([l,tk])=>{setLang(l);const t=document.getElementById('toast');if(!tk){t.className='';t.textContent='';return}t.textContent='';const b=document.createElement('b');b.textContent=TX[tk]+(tk==='fflip'?'  1.6 s':'');t.append(b);if(tk==='fflip'){const s=document.createElement('span');s.textContent='+620';t.append(s)}t.className=(tk==='fflip'?'':'warn ')+'on'},[l,tk]);await p.waitForTimeout(350);await p.screenshot({path:process.env.OUT+'/'+l+'-'+k+'.png',timeout:40000})}
console.log(L,k,await p.evaluate(()=>Game.state+' '+Game.P.cause+' '+(Game.P.s|0)));await p.close()}await b.close()})()
