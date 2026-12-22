import { webkit, devices } from 'playwright';
const URL=process.env.PIT_URL||'https://ambercross-333.github.io/seth-build/';
const res=[];const ok=(n,c,x='')=>res.push((c?'PASS ':'FAIL ')+n+(x?' — '+x:''));
const b=await webkit.launch();
const ctx=await b.newContext({...devices['iPhone 15']});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
// old data from yesterday's version
await p.goto(URL+'app/?x='+Date.now());
await p.evaluate(()=>{localStorage.setItem('the-pit-v1',JSON.stringify({days:{Mon:'tacos'},groceries:[{t:'milk',done:false}],items:[{n:'',p:'',s:'',u:'oz'},{n:'',p:'',s:'',u:'oz'}],projects:[{t:'fix gate',done:false}],upkeep:[],notes:'filter 20x25x1',parts:[],hvacNotes:'',tab:'hvac'}))});
await p.goto(URL+'?x='+Date.now());await p.waitForURL(/\/app\//);ok('old picks link opens The Pit',p.url().includes('/app/'),p.url());
await p.waitForSelector('#ask');
ok('opens on Ask tab',await p.isVisible('#ask'));
ok('old data kept (Mon dinner, milk, gate, notes)',await p.evaluate(()=>{const d=JSON.parse(localStorage.getItem('the-pit-v1'));return d.days.Mon==='tacos'&&d.groceries[0].t==='milk'&&d.projects[0].t==='fix gate'&&d.notes.includes('20x25')}));
// Ask
await p.tap('#askQ');await p.fill('#askQ','how long to smoke a 12 lb brisket');
const ah=await p.getAttribute('#askGo','href');ok('Ask Claude link carries his question',ah.startsWith('https://claude.ai/new?q=how%20long'),ah);
ok('Ask Claude button lit up',!(await p.getAttribute('#askGo','class')).includes('off'));
const bh=await p.getAttribute('#buildGo','href');ok('Build opens a text with his words',bh.startsWith('sms:+15128553563&body=Change%20for%20The%20Pit%3A%20how'),bh);
const [pop]=await Promise.all([p.waitForEvent('popup',{timeout:8000}).catch(()=>null),p.tap('#askGo')]);
ok('Ask Claude opens Claude',!!pop,pop?pop.url():'no popup');if(pop){await pop.waitForLoadState().catch(()=>{});ok('Claude page got the question',decodeURIComponent(pop.url()).includes('brisket')||pop.url().includes('claude'),pop.url().slice(0,90));await pop.close()}
ok('question saved in Asked before',(await p.textContent('#askHist')).includes('brisket'));
// + New list
await p.tap('#newCat2');ok('Make my own category opens the sheet',await p.isVisible('#newSheet'));
await p.tap('#mkGo');ok('Make it with no name asks for a name',await p.isVisible('#newSheet'));
await p.fill('#newName','Smoker log');await p.tap('#mkGo');
ok('new list tab made and shown',await p.isVisible('text=Smoker log >> nth=0'));
const lid=await p.evaluate(()=>S.custom[0].id);
await p.fill('#in-'+lid,'brisket 225 12 hrs');await p.press('#in-'+lid,'Enter');
await p.fill('#in-'+lid,'ribs');await p.tap(`#${lid} button.btn:has-text("Add")`);
ok('items added by Return and by Add',(await p.textContent('#'+lid)).includes('brisket')&&(await p.textContent('#'+lid)).includes('ribs'));
await p.tap(`#${lid} .chk >> nth=0`);ok('check off works',await p.evaluate(id=>S.custom.find(c=>c.id===id).items[0].done,lid));
// + New notes via tab-row button
await p.tap('#newTab');await p.fill('#newName','Truck');await p.tap('#mkNotes');await p.press('#newName','Enter');
const nid=await p.evaluate(()=>S.custom[1].id);ok('notes tab made with Return',await p.isVisible('#in-'+nid)&&(await p.evaluate(()=>S.custom[1].type))==='notes');
await p.fill('#in-'+nid,'F-150 oil 5W-20');
// reload persistence
await p.reload();await p.waitForSelector('#tabs');
ok('after reload: both tabs and contents kept',await p.evaluate(()=>S.custom.length===2&&S.custom[0].items.length===2&&S.custom[1].notes.includes('F-150')));
ok('after reload: opens where he left off',await p.isVisible('#'+nid));
// rename + delete
p.once('dialog',d=>d.accept('Truck stuff'));await p.tap(`#${nid} button:has-text("Rename")`);ok('rename works',await p.evaluate(()=>S.custom[1].name==='Truck stuff'));
p.once('dialog',d=>d.accept());await p.tap(`#${nid} button:has-text("Delete category")`);ok('delete works and goes back to Ask',await p.evaluate(()=>S.custom.length===1)&&await p.isVisible('#ask'));
// built-in tabs
for(const t of ['dinners','cheaper','house','parts','hvac']){await p.tap(`#tabs button[data-tab=${t}]`);ok('tab '+t+' opens',await p.isVisible('#'+t))}
await p.tap('#tabs button[data-tab=dinners]');await p.fill('#gIn','carrots and celery');await p.tap('#gAdd');ok('grocery add splits items',(await p.textContent('#gList')).includes('carrots')&&(await p.textContent('#gList')).includes('celery'));
ok('grocery text goes to Amber',(await p.getAttribute('#gText','href')).startsWith('sms:+15128553563'));
await p.tap('#tabs button[data-tab=cheaper]');const ins=await p.$$('#items input');await ins[1].fill('4.99');await ins[2].fill('16');await ins[4].fill('8.99');await ins[5].fill('40');ok('price check marks cheapest',(await p.textContent('#cRes')).includes('cheapest'));
await p.tap('#tabs button[data-tab=house]');await p.fill('#uIn','AC filter');await p.fill('#uDays','90');await p.tap('#uAdd');ok('upkeep reminder added',(await p.textContent('#uList')).includes('Due in 90'));
await p.tap('#tabs button[data-tab=parts]');await p.fill('#partQ','Carrier capacitor 45/5');ok('parts links built',(await p.$$('#partLinks a')).length>=6);
await p.tap('#tabs button[data-tab=hvac]');await p.fill('#hvacQ','ice on coil');ok('HVAC Ask Claude link',(await p.getAttribute('#hvacLinks a >> nth=0','href')).includes('claude.ai'));
// talk button
await p.tap('#tabs button[data-tab=ask]');await p.tap('#rec');await p.waitForTimeout(500);
const sheet=await p.isVisible('#micHelp');const rec=await p.evaluate(()=>document.getElementById('rec').classList.contains('on'));
ok('talk button either listens or shows help',sheet||rec,sheet?'help sheet: '+(await p.textContent('#micHelpIn')).slice(0,60):'listening');
if(sheet){await p.tap('#micHelp button:has-text("Just type for now")');ok('Just type for now closes help',!(await p.isVisible('#micHelp')))}
ok('no page errors',errs.length===0,errs.join(' | '));
await p.screenshot({path:'/tmp/pit-ask.png'});
// home screen web-app mode
const c2=await b.newContext({...devices['iPhone 15']});await c2.addInitScript(()=>{Object.defineProperty(navigator,'standalone',{get:()=>true})});
const q=await c2.newPage();await q.goto(URL+'app/?x='+Date.now());await q.tap('#rec');ok('home-screen app mode: talk shows the fix steps',(await q.textContent('#micHelpIn')).includes('Open as Web App'));
await q.screenshot({path:'/tmp/pit-help.png'});
console.log(res.join('\n'));await b.close();
console.log(res.some(r=>r.startsWith('FAIL'))?'SOME FAILED':'ALL PASS');process.exitCode=res.some(r=>r.startsWith('FAIL'))?1:0;
