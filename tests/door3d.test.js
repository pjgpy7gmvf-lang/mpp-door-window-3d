// ทดสอบเว็บ: node tests/door3d.test.js
// ถ้าเครื่องเข้า CDN ไม่ได้ ให้ตั้ง THREE_DIR เป็นโฟลเดอร์ node_modules/three (รุ่น 0.187.0)
const {chromium}=require('playwright'),path=require('path'),assert=require('assert');
(async()=>{
  const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']}),errs=[],t0=Date.now();
  const open=async(width=1100,height=660)=>{
    const p=await b.newPage({viewport:{width,height}});p.setDefaultTimeout(15000);
    p.on('pageerror',e=>errs.push(e.message));
    p.on('console',m=>m.type()==='error'&&!/Failed to load resource/.test(m.text())&&errs.push(m.text()));
    if(process.env.THREE_DIR)await p.route('**/npm/three@*/**',r=>r.fulfill({path:process.env.THREE_DIR+r.request().url().split(/three@[\d.]+/)[1],contentType:'text/javascript'}));
    await p.goto('file://'+path.resolve(__dirname,'../index.html'));await p.waitForSelector('canvas');return p};
  const T=p=>p.$eval('#t',e=>+e.value);

  async function basics(){ // เล่น หยุด แตะโมเดล เปิดมุ้ง ด้วยการคลิกจริง
    const p=await open(),a=await T(p);await p.waitForTimeout(900);assert(await T(p)!==a,'เล่นอัตโนมัติแล้วแถบต้องขยับ');
    for(const q of['#contact a','#quick a'])assert.deepEqual(await p.$$eval(q,a=>a.map(x=>x.href)),['tel:0933202678','https://line.me/ti/p/~0933202678'],'ช่องทางติดต่อ '+q);
    await p.click('#play');const c=await T(p);await p.waitForTimeout(300);assert.equal(await T(p),c,'กดหยุดแล้วต้องนิ่ง');
    await p.selectOption('#screen','safe');await p.selectOption('#div','half');assert.match(await p.textContent('#parts'),/ลูกฟักทึบ/);await p.click('#sopen');assert.equal(await p.textContent('#sopen'),'ปิดมุ้ง');
    await p.click('#back');await p.click('#explode');await p.click('[data-m=wood]');assert(await p.isHidden('#series'),'ไม้ไม่มีชุดยูโร');await p.click('[data-c=dark]');
    assert.equal(await p.textContent('#colorname'),'สีน้ำตาลเข้ม');
    await p.click('#list [data-id=door-folding]');await p.waitForTimeout(200);
    assert.equal(await p.inputValue('#screen'),'pleat');
    await p.selectOption('#screen','none');assert(await p.isHidden('#sopen'));await p.selectOption('#screen','pleat');await p.click('#sopen');
    await p.click('#explode');await p.click('#list [data-id=door-single]');await p.waitForTimeout(1500);
    await p.$eval('#t',e=>{e.value=0;e.dispatchEvent(new Event('input'))});await p.waitForTimeout(300);
    await p.locator('#stage canvas').click();await p.waitForTimeout(200);
    assert.equal(await p.locator('#parts [aria-pressed=true]').count(),1,'แตะโมเดลแล้วเลือกชิ้นส่วน');
    assert(await p.isHidden('#near'));await p.selectOption('#sys','finger');assert.equal(await p.inputValue('#screen'),'none');assert.equal(await p.getAttribute('#near','aria-pressed'),'true');
    await p.$eval('#t',e=>{e.value=80;e.dispatchEvent(new Event('input'))});assert.match(await p.textContent('#step'),/ลายนิ้วมือ/);await p.click('#near');assert.equal(await p.inputValue('#glass'),'clear','ล่างทึบยังมีกระจกบน');await p.selectOption('#div','none');assert.equal(await p.inputValue('#glass'),'none','บานทึบไม่มีกระจก');
    await p.click('#list [data-id=door-sliding]');await p.selectOption('#sys','auto');await p.selectOption('#glass','ttea');assert.match(await p.textContent('#parts'),/เทมเปอร์ชา/);assert(await p.isHidden('#near'));
    await p.click('#list [data-id=win-fixed]');await p.waitForSelector('#list [data-id=win-fixed][aria-current=true]');assert(await p.isHidden('#sysbox'),'หน้าต่างไม่มีระบบเปิด');
    await p.close()}

  async function combos(ids){ // ทุกชนิด ทุกวัสดุ สี ชุด และมุ้ง: ป้ายครบ พิกัดไม่เพี้ยน
    const p=await open(700,240);await p.click('#names');let n=0;
    for(const id of ids)n+=await p.evaluate(async id=>{
      const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];
      const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const ok=(v,m)=>{if(!v)throw Error(id+' '+m)};
      const keys=(q,k)=>$$(q).filter(e=>!e.disabled&&!e.closest('[hidden]')).map(e=>e.dataset[k]);
      let n=0;
      const check=async w=>{await frame();const rows=$$('#parts button').length;
        ok($$('#tags button').length===rows&&$$('#wires circle').length===rows,w+' ป้ายไม่ครบ');
        ok(!/NaN|Infinity/.test($('#wires').innerHTML),w+' พิกัดเพี้ยน');n++};
      location.hash=id;await new Promise(r=>setTimeout(r,80));
      ok($(`#list [data-id=${id}]`).getAttribute('aria-current')==='true','เลือกไม่ติด');
      if($('#play').textContent==='หยุด')$('#play').click();
      for(const m of keys('[data-m]','m')){$(`[data-m=${m}]`).click();
        for(const c of keys('[data-c]','c')){$(`[data-c=${c}]`).click();ok($(`[data-c=${c}]`).getAttribute('aria-pressed')==='true','สี '+c);await check(m+' '+c)}}
      $('[data-m=alu]').click();
      if(!$('#series').hidden){$('[data-s=std]').click();for(const c of keys('[data-c]','c')){$(`[data-c=${c}]`).click();await check('ชุดธรรมดา '+c)}$('[data-s=euro]').click();ok(keys('[data-c]','c').length===12&&/Alumet/.test($('#about').textContent),'ชุด Alumet')}
      const ss=keys('[data-s]','s'),menu=q=>[...$(q).options].map(o=>o.value),choose=(q,v)=>{$(q).value=v;$(q).dispatchEvent(new Event('change'))},ns=menu('#screen'),ds=menu('#div');
      for(const s of ss.length?ss:[0])for(const k of ns){
        if(s)$(`[data-s=${s}]`).click();choose('#screen',k);if(!$('#sopen').hidden)$('#sopen').click();await check(s+' '+k)}
      if(!$('#sopen').hidden&&$('#sopen').textContent==='ปิดมุ้ง')$('#sopen').click();
      for(const m of keys('[data-m]','m')){$(`[data-m=${m}]`).click();for(const d of ds){choose('#div',d);await check(m+' ซอย '+d)}}
      choose('#div','none');$('[data-m=alu]').click();
      if(!$('#glass').disabled)for(const g of menu('#glass')){choose('#glass',g);await check('กระจก '+g)}
      if(!$('#sysbox').hidden)for(const y of menu('#sys').slice(1)){choose('#sys',y);if($('#play').textContent==='หยุด')$('#play').click();
        for(const m of keys('[data-m]','m')){$(`[data-m=${m}]`).click();const seen=new Set();for(const v of[0,110,230,600,1000]){$('#t').value=v;$('#t').dispatchEvent(new Event('input'));seen.add($('#step').textContent);await check(y+' '+m+' '+v)}ok(seen.size>=4,'จังหวะ '+y)}
        $('[data-m=alu]').click();choose('#sys','hand');if($('#play').textContent==='หยุด')$('#play').click()}
      const steps=new Set();
      for(const v of[0,250,500,750,1000]){$('#t').value=v;$('#t').dispatchEvent(new Event('input'));steps.add($('#step').textContent);await check('ระยะ '+v)}
      ok(steps.size>=3,'คำบรรยายจังหวะ');return n},id);
    await p.close();return n}

  const p=await open(),ids=await p.$$eval('#list [data-id]',x=>x.map(e=>e.dataset.id));await p.close();assert.equal(ids.length,14);
  const [,...n]=await Promise.all([basics(),...[0,1,2,3].map(async()=>{let n=0,id;while(id=ids.shift())n+=await combos([id]);return n})]);
  assert.deepEqual(errs,[]);
  console.log(`ผ่านทั้ง 14 ชนิด ${n.reduce((a,b)=>a+b)} แบบ ใน ${Math.round((Date.now()-t0)/1000)} วินาที`);await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
