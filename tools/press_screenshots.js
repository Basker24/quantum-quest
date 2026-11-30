// Скриншоты для витрины: node tools/press_screenshots.js <папка> 1280 800 (RU и EN, 7 кадров)
const {chromium}=require('playwright');
const OUT=process.argv[2], W=+process.argv[3], H=+process.argv[4];
const ROOT='file:///home/user/quantum-quest/game/index.html';
(async()=>{
const b=await chromium.launch();
for (const lang of ['ru','en']){
  const ctx=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:1}); const p=await ctx.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  await p.goto(ROOT+'?lang='+lang); await p.waitForTimeout(800);
  // богатая мета: часть жизней прожита
  await p.evaluate(()=>{
    const G=window.GRAPH.scenes, v={};
    for (const id of Object.keys(G)) if (/^(Т-|В1-|В3-|В7-|Я-|Ф-01|Ф-03|⊣К-02|⊣К-04|✝В3|✝В1|✝В7)/.test(id)) v[id]=1;
    const j={}; for (const id of Object.keys(v)) if (id.startsWith('✝')) j[id]=1;
    localStorage.setItem('qq_meta_v1',JSON.stringify({visited:v,journal:j,lives:4,root:true,consent:'no',shown:{},taken:{},extra:{},guide:{},seenBlocks:{}}));
    localStorage.setItem('qq_consent','no');
  });
  const shot=async(n)=>{await p.waitForTimeout(1600); await p.screenshot({path:`${OUT}/${lang}_${n}.png`});};
  const toScene=async(sid)=>{
    await p.evaluate((sid)=>{
      const pr=window.DEV&&window.DEV.presets[sid]; const tid=pr&&Object.keys(pr)[0]; const pp=tid?pr[tid]:null;
      const C=window.GRAPH.config; const st={}; for(const[k,v] of Object.entries(C.vars)) st[k]=v.start; for(const k of Object.keys(C.flags)) st[k]=null;
      if(pp) Object.assign(st,pp.st);
      const trail=pp?pp.tr.map(([scene,choice,flags])=>({scene,choice,flags})):[];
      localStorage.setItem('qq_save_v1',JSON.stringify({scene:sid,st,stack:[],trail,lifeSeen:{},lifeBlocks:{},awake:null,ghost:null,year:null,replay:false,past:{},rootShown:true}));
    },sid);
    await p.goto(ROOT+'?lang='+lang); await p.waitForTimeout(1200);
    await p.evaluate(()=>document.getElementById('btn-continue').click()); await p.waitForTimeout(2200);
    await p.evaluate(()=>window.scrollTo(0,0));
  };
  const clickText=async(t)=>{for(const x of await p.$$('button')){const s=((await x.textContent())||'').trim(); if(s===t && await x.isVisible()){await x.click();return true;}} return false;};
  await p.reload(); await p.waitForTimeout(1500);
  await clickText(lang==='en'?'Not now':'Не сейчас'); await clickText(lang==='en'?'To the menu':'В меню');
  await shot('01_menu');
  await toScene('Т-01'); await shot('02_1996');
  await toScene('В3-02'); await shot('03_choice');
  await p.evaluate(()=>{const n=document.getElementById('choices'); const r=n.getBoundingClientRect(); window.scrollBy(0, r.bottom-window.innerHeight+40);}); await shot('03b_choices');
  // смерть: первый смертельный вариант
  const dead=await p.$$('#choices button, nav button');
  let died=false;
  for(const x of dead){const t=((await x.textContent())||''); if(/кедр|cedar/i.test(t)){await x.click(); died=true; break;}}
  if(died){await p.waitForTimeout(7000); await p.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight)); await p.waitForTimeout(800); await p.evaluate(()=>{const tb=[...document.querySelectorAll('.tomb')].pop(); if(tb) tb.scrollIntoView({block:'center'});}); await shot('04_death');}
  await p.goto(ROOT+'?lang='+lang); await p.waitForTimeout(1500);
  await p.evaluate(()=>document.getElementById('btn-flow').click()); await p.waitForTimeout(1200); await clickText('−'); await p.waitForTimeout(400); await p.evaluate(()=>{const n=document.querySelector('[data-id="В2-01"]'); if(n) n.scrollIntoView({block:'center',inline:'center'});}); await shot('05_mylife');
  await p.goto(ROOT+'?lang='+lang); await p.waitForTimeout(1500);
  await p.evaluate(()=>document.getElementById('btn-journal').click()); await shot('06_journal');
  console.log(lang,'errors:',errs.length?errs.slice(0,3):'none');
  await ctx.close();
}
await b.close();})();
