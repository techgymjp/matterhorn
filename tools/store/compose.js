// 撮った画面(<撮影先>/<言語>-<場面>.png、1920×890)に見出しを付け、docs/store/play/<Play の言語コード>/ に書き出す。
// 使い方: node tools/store/compose.js <撮影先> <スキーヤーの透過 PNG> ja,en,...
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const [SH,SK,LS]=process.argv.slice(2),R=path.join(__dirname,'../..'),B='http://localhost:8099/';
const LOC={ja:'ja-JP',en:'en-US',es:'es-419',pt:'pt-BR',de:'de-DE',fr:'fr-FR',it:'it-IT',ko:'ko-KR','zh-Hant':'zh-TW',id:'id',ru:'ru-RU',vi:'vi',tr:'tr-TR',th:'th',ar:'ar',hi:'hi-IN',bn:'bn-BD',ur:'ur',sw:'sw',ta:'ta-IN'};
const ORDER=['1-summit','2-jump','3-lake','4-avalanche','5-town','6-sky'];
const H=JSON.parse(fs.readFileSync(R+'/docs/store/shot-text/headlines.json')),u=f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64');
const F={ja:'Noto Sans JP',ko:'Noto Sans KR','zh-Hant':'Noto Sans TC',th:'Noto Sans Thai',ar:'Noto Sans Arabic',ur:'Noto Sans Arabic',hi:'Noto Sans Devanagari',bn:'Noto Sans Bengali',ta:'Noto Sans Tamil'};
const fit=()=>{for(const e of document.querySelectorAll('.fit')){let s=parseFloat(getComputedStyle(e).fontSize);while((e.scrollWidth>e.clientWidth||e.scrollHeight>+e.dataset.h)&&s>14)e.style.fontSize=(s-=2)+'px'}};
(async()=>{const b=await chromium.launch(),bg=u(R+'/assets/icon-background.png'),sk=u(SK);
for(const l of LS.split(',')){const rtl=l==='ar'||l==='ur',d=path.join(R,'docs/store/play',LOC[l]),ff=`'${F[l]||'Noto Sans'}','Noto Sans',sans-serif`;fs.mkdirSync(d+'/screenshots',{recursive:true});
const p=await b.newPage({viewport:{width:1920,height:1080}});
for(let i=0;i<6;i++){await p.setContent(`<html lang="${l}" dir="${rtl?'rtl':'ltr'}"><body style="margin:0;width:1920px;height:1080px;overflow:hidden;background:#0f2547"><div style="height:182px;border-bottom:8px solid #d8232a;display:flex;align-items:center;justify-content:center"><div class="fit" data-h="182" style="width:1780px;text-align:center;white-space:nowrap;color:#fff;font:900 100px/1.4 ${ff}">${H[l][i]}</div></div><img src="${u(`${SH}/${l}-${ORDER[i]}.png`)}" style="display:block;width:1920px;height:890px"></body></html>`);
await p.evaluate(()=>document.fonts.ready);await p.evaluate(fit);await p.screenshot({path:`${d}/screenshots/${ORDER[i]}.jpg`,type:'jpeg',quality:88})}
await p.close();const t=JSON.parse(fs.readFileSync(R+'/docs/store/listings/listings.json'))[LOC[l]].title.split(/\s*[〜:：]\s*/).filter(Boolean),q=await b.newPage({viewport:{width:1024,height:500}});
const BR={ja:['マッターホルン大滑降','マッターホルン<br>大滑降'],ko:['마터호른 ','마터호른<br>'],'zh-Hant':['馬特洪峰','馬特洪峰<br>']}[l];if(BR)t[0]=t[0].replace(...BR);
const S=rtl?'right':'left',flip=rtl?'transform:scaleX(-1);':'';
await q.setContent(`<html lang="${l}" dir="${rtl?'rtl':'ltr'}"><body style="margin:0"><div dir="ltr" style="width:1024px;height:500px;overflow:hidden;position:fixed;left:0;top:0;background:#0b3f9c"><div style="position:absolute;inset:0;${flip}"><img src="${bg}" style="position:absolute;width:1024px;top:-110px;left:200px"><div style="position:absolute;inset:0;background:linear-gradient(90deg,#0b3f9c 20%,rgba(11,63,156,0) 62%)"></div><img src="${sk}" style="position:absolute;width:600px;left:450px;top:-40px;filter:drop-shadow(0 14px 12px rgba(10,30,70,.4))"></div>
<div dir="${rtl?'rtl':'ltr'}" style="position:absolute;${S}:56px;top:0;bottom:0;width:480px;display:flex;flex-direction:column;justify-content:center;color:#fff;text-shadow:0 3px 14px rgba(5,25,70,.55)"><div class="fit" data-h="250" style="width:480px;font:900 60px/1.3 ${ff}">${t[0]}</div>${t[1]?`<div class="fit" data-h="120" style="width:480px;white-space:nowrap;font:800 34px/1.4 ${ff}">${t[1]}</div>`:''}<div class="fit" data-h="100" style="width:480px;margin-top:16px;font:700 28px/1.45 ${ff};color:#ffe07a">${H[l][0]}</div></div></div></body></html>`);
await q.evaluate(()=>document.fonts.ready);await q.evaluate(fit);await q.screenshot({path:d+'/feature-graphic.png'});await q.close();console.log(l)}await b.close()})()
