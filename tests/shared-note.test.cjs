const fs=require('fs'),assert=require('assert/strict');
const {chromium}=require('playwright');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true});
let rows=[{id:2,'日時':new Date().toISOString(),'内容':'通常の連絡'}],fail=false,delay=0;
try{
for(const width of [390,320,1280]){
const context=await browser.newContext({viewport:{width,height:844}});
await context.route('**/*',async r=>{
const u=new URL(r.request().url());
if(u.hostname==='app.test'){const f=u.pathname==='/'?'index.html':u.pathname.slice(1);return r.fulfill({status:fs.existsSync(f)?200:404,body:fs.existsSync(f)?fs.readFileSync(f):'',contentType:f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html'});}
if(u.hostname==='script.google.com'){
if(r.request().method()==='POST'){const p=new URLSearchParams(r.request().postData());if(delay) await new Promise(resolve=>setTimeout(resolve,delay));if(!fail) rows.push({id:rows.length+2,'日時':new Date().toISOString(),'内容':p.get('detail')});return r.fulfill({json:{success:!fail}});}
return r.fulfill({json:u.searchParams.get('sheetName')==='伝達事項'?rows:[]});
}return r.abort();
});
await context.addInitScript(()=>{sessionStorage.setItem('arena_is_unlocked','true');sessionStorage.setItem('arena_unlocked_at',String(Date.now()));sessionStorage.setItem('arena_passcode','test');});
const p=await context.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto('https://app.test');
await p.locator('#shared-note-input').waitFor();
await p.waitForFunction(()=>!document.querySelector('#shared-note-input').disabled);
assert.equal(await p.locator('#shared-note-save').count(),0);
const before=rows.length;
await p.locator('#shared-note-input').dispatchEvent('compositionstart');
await p.locator('#shared-note-input').fill('変換中');
await p.waitForTimeout(1200);
assert.equal(rows.length,before,'IME composition must not autosave');
await p.locator('#shared-note-input').dispatchEvent('compositionend');
await p.locator('#shared-note-input').fill('本日の共有\nテスト <script>文字として表示</script>');

await p.waitForFunction(()=>document.querySelector('#shared-note-status').textContent.includes('保存しました'));
const other=await context.newPage();await other.goto('https://app.test');await other.waitForFunction(()=>!document.querySelector('#shared-note-input').disabled);
assert.equal(await other.locator('#shared-note-input').inputValue(),'本日の共有\nテスト <script>文字として表示</script>');
assert.equal(await other.locator('#memo-textarea').inputValue(),'通常の連絡');
delay=1500;
await p.locator('#shared-note-input').fill('保存中の旧内容');
await p.waitForFunction(()=>document.querySelector('#shared-note-status').textContent==='保存中…');
await p.locator('#shared-note-input').fill('保存中に追記した最新内容');
await p.waitForFunction(()=>document.querySelector('#shared-note-status').textContent==='保存しました');
assert(JSON.parse(rows.at(-1)['内容'].replace('[ARENA_SHARED_NOTE_V1]','')).text==='保存中に追記した最新内容');
delay=0;
await p.reload();await p.waitForFunction(()=>!document.querySelector('#shared-note-input').disabled);
await p.screenshot({path:'shared-note-'+width+'.png'});
fail=true;await p.locator('#shared-note-input').fill('失敗時の入力');await p.waitForFunction(()=>document.querySelector('#shared-note-status').textContent.includes('保存できません'));
assert.equal(await p.locator('#shared-note-input').inputValue(),'失敗時の入力');
fail=false;await p.locator('#shared-note-input').fill('');await p.waitForFunction(()=>document.querySelector('#shared-note-status').textContent.includes('保存しました'));
await other.reload();await other.waitForFunction(()=>!document.querySelector('#shared-note-input').disabled);assert.equal(await other.locator('#shared-note-input').inputValue(),'');
assert.deepEqual(errors,[]);console.log('PASS shared note '+width+': cross-page sharing, reload, plain text, normal memo separation, failure, clear');
await context.close();
}
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});



