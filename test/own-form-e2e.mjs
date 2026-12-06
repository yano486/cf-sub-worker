import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { launch } from '../scripts/cdp.mjs'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(),'cfsub-form-')),'demo.html')
execFileSync(process.execPath,[path.join(root,'scripts/build-demo.mjs')],{env:{...process.env,DEMO_OUT:out},stdio:'inherit'})
const browser = await launch()
let passed = 0
const check = async (name, code) => {
  const result = await browser.run(code)
  assert.equal(result,true,name + ': ' + JSON.stringify(result))
  passed++; console.log('PASS ' + name)
}
try {
  await browser.viewport(1100,900)
  await browser.open(pathToFileURL(out).href + '#node')
  await browser.run(`
    window.until=async f=>{const end=Date.now()+5000;while(Date.now()<end){if(f())return true;await new Promise(r=>setTimeout(r,30))}throw Error('Condition timed out')};
    window.topForm=()=>[...document.querySelectorAll('.bd:not(.out) .md')].pop();
    window.choose=async(id,value)=>{const f=topForm();f.querySelector('#'+id+' .selb').click();document.querySelector('.selp.portal .selo[data-v="'+value+'"]').click();await until(()=>f.querySelector('#'+id).dataset.v===value);await new Promise(r=>setTimeout(r,40))};
    editOwn(null);await until(topForm);
  `)
  await check('new VLESS starts with TLS and does not require an invented Reality key',`const f=topForm();return f.querySelector('#osecurity').dataset.v==='tls'&&f.querySelector('#oflow').dataset.v===''&&f.querySelector('#fr').hidden`)
  await check('protocol leads the basic form and import stays optional',`const f=topForm();return !!f.querySelector('.own-basic')&&f.querySelector('.own-basic .sel').id==='ot'&&!f.querySelector('#ownadvanced').open&&!f.querySelector('#ownimport').open&&!!f.querySelector('#ownreset')`)
  await check('required field failures focus the actual name, address, port and credential inputs',`
    const f=topForm(),results=[];
    for(const id of ['on','os','op','ou']){
      f.querySelector('[data-ok]').click();await until(()=>f.querySelector('.ferr'));
      results.push(document.activeElement===f.querySelector('#'+id)&&f.querySelector('#'+id).getAttribute('aria-invalid')==='true');
      if(id==='on')f.querySelector('#on').value='Required form';if(id==='os'){f.querySelector('#os').value='safe.example';f.querySelector('#op').value='0'}if(id==='op')f.querySelector('#op').value='443';
    }
    return results.every(Boolean);
  `)
  await check('TLS fragments save, reload and preserve their actual outbound parameters',`
    const f=topForm();f.querySelector('#on').value='Fragment form';f.querySelector('#os').value='safe.example';f.querySelector('#ou').value='11111111-2222-3333-4444-555555555555';f.querySelector('#ownadvanced').open=true;
    f.querySelector('#ofragment').click();f.querySelector('#ofragmentdelay').value='650ms';f.querySelector('[data-ok]').click();await until(()=>!f.isConnected);await until(()=>OWN&&Object.values(OWN.own).some(n=>n.name==='Fragment form'));
    window.savedKey=Object.keys(OWN.own).find(k=>OWN.own[k].name==='Fragment form');const saved=OWN.own[savedKey];
    editOwn(savedKey);await until(topForm);return saved.clientOptions.singbox.tls.fragment===true&&saved.clientOptions.singbox.tls.fragment_fallback_delay==='650ms'&&topForm().querySelector('#ofragment').checked&&topForm().querySelector('#ofragmentdelay').value==='650ms';
  `)
  await check('reset restores the entry values without writing storage',`
    const f=topForm(),before=JSON.stringify(OWN.own);f.querySelector('#on').value='Unsaved';f.querySelector('#ofragmentdelay').value='900ms';f.querySelector('#ownreset').click();
    return f.querySelector('#on').value==='Fragment form'&&f.querySelector('#ofragmentdelay').value==='650ms'&&JSON.stringify(OWN.own)===before;
  `)
  await check('protocol drafts isolate TLS settings and reset only the selected draft',`
    const f=topForm();f.querySelector('#on').value='VLESS draft';await choose('ot','ss');const ss=!f.querySelector('#fcipher').hidden&&f.querySelector('#fvtls').hidden;f.querySelector('#on').value='SS draft';f.querySelector('#ownreset').click();await choose('ot','vless');
    return ss&&f.querySelector('#on').value==='VLESS draft'&&f.querySelector('#ofragment').checked&&f.querySelector('#ofragmentdelay').value==='650ms';
  `)
  await check('enabling ECH without configuration fails visibly and keeps the draft',`
    const f=topForm();f.querySelector('#ownadvanced').open=true;f.querySelector('#oechenabled').click();f.querySelector('[data-ok]').click();await until(()=>f.querySelector('.ferr'));
    return f.isConnected&&f.querySelector('#oech').getAttribute('aria-invalid')==='true'&&f.querySelector('#on').value==='VLESS draft';
  `)
  await check('ECH switches retain typed content and only save it while enabled',`
    const f=topForm(),input=f.querySelector('#oech');input.value='ech.safe.example';input.dispatchEvent(new Event('input',{bubbles:true}));f.querySelector('#oechenabled').click();const retained=input.value==='ech.safe.example'&&f.querySelector('#oechfields').hidden;f.querySelector('#oechenabled').click();
    return retained&&!f.querySelector('#oechfields').hidden&&input.value==='ech.safe.example';
  `)
  await check('failure to save retains the current form and configuration',`
    const f=topForm(),before=JSON.stringify(OWN.own),real=window.fetch;window.fetch=(url,init)=>url==='/api/own'&&init?.method==='POST'?Promise.resolve(new Response(JSON.stringify({ok:false,msg:'Synthetic save failure'}),{headers:{'Content-Type':'application/json'}})):real(url,init);
    f.querySelector('[data-ok]').click();await until(()=>[...f.querySelectorAll('.ferr')].some(e=>e.textContent.includes('Synthetic save failure')));window.fetch=real;
    return f.isConnected&&f.querySelector('#oech').value==='ech.safe.example'&&JSON.stringify(OWN.own)===before;
  `)
  await check('disabled ECH and fragment inputs survive protocol changes as drafts',`
    const f=topForm();f.querySelector('#oechenabled').click();f.querySelector('#ofragmentdelay').value='900ms';f.querySelector('#ofragment').click();
    await choose('ot','ss');await choose('ot','vless');
    const kept=!f.querySelector('#oechenabled').checked&&f.querySelector('#oech').value==='ech.safe.example'&&!f.querySelector('#ofragment').checked&&f.querySelector('#ofragmentdelay').value==='900ms';
    f.querySelector('#ownreset').click();return kept;
  `)
  await check('TLS removal reports the incompatible fragment on a visible field',`
    const f=topForm();await choose('osecurity','none');f.querySelector('[data-ok]').click();await until(()=>f.querySelector('.ferr'));
    const errors=[...f.querySelectorAll('.ferr')],visible=errors.some(e=>e.getBoundingClientRect().height>0&&e.closest('.fg')?.querySelector('#osecurity'));
    await choose('osecurity','tls');return visible;
  `)
  await check('existing HY2 fragmentation remains inspectable in client JSON',`
    const f=topForm();f.querySelector('#ownreset').click();f.querySelector('#ownjson').click();await until(()=>topForm()!==f);const json=topForm();
    json.querySelector('#ownjsontext').value=JSON.stringify({name:'HY2-fragment',type:'hysteria2',s:'safe.example',p:443,u:'synthetic',security:'tls',clientOptions:{singbox:{tls:{fragment:true,record_fragment:true}}}});
    json.querySelector('[data-ok]').click();await until(()=>topForm()===f&&!f.inert);
    const input=f.querySelector('#oclientoptions');return !f.querySelector('#fclientoptions').hidden&&JSON.parse(input.value).singbox.tls.fragment===true;
  `)
  for (const [w,dark] of [[390,false],[390,true],[780,false]]) {
    await browser.viewport(w,844,{mobile:w===390,dark})
    await check('usable form and fixed footer at '+w+'px '+(dark?'dark':'light'),`
      const f=topForm(),ct=f.querySelector('.ct');ct.scrollTop=ct.scrollHeight;const footer=f.querySelector('.ft').getBoundingClientRect(),rect=f.getBoundingClientRect();
      return f.scrollWidth<=f.clientWidth+1&&ct.scrollWidth<=ct.clientWidth+1&&footer.bottom<=visualViewport.height+1&&rect.right<=visualViewport.width+1&&footer.top>=rect.top&&f.querySelector('[data-ok]').getBoundingClientRect().width>40;
    `)
  }
  await check('legacy TCP VLESS keeps its effective Vision flow when reopened',`
    const f=topForm();f.querySelector('[data-close]').click();await until(()=>!f.isConnected);
    OWN.own.formLegacy={name:'Legacy form',type:'vless',s:'safe.example',p:443,u:'11111111-2222-3333-4444-555555555555',net:'tcp',pk:'A'.repeat(43),sid:'0123'};
    editOwn('formLegacy');await until(topForm);const legacy=topForm(),kept=legacy.querySelector('#oflow').dataset.v==='xtls-rprx-vision'&&legacy.querySelector('#osecurity').dataset.v==='reality';
    legacy.querySelector('[data-close]').click();delete OWN.own.formLegacy;return kept;
  `)
  assert.deepEqual(browser.errors,[])
  console.log(passed+' form checks passed; no browser errors')
} finally { browser.close() }
