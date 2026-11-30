const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const {test}=require('node:test');
const code=fs.readFileSync('app.js','utf8');
const start=code.indexOf('    if (lockScreen) {');
const end=code.indexOf('    // 個別ログイン検証処理',start);
for(const [label,age,valid] of [['13 hours',13*3600000,true],['23h59m',24*3600000-60000,true],['24 hours',24*3600000,false],['25 hours',25*3600000,false],['future',-1000,false],['invalid',NaN,false]]){
 test(label,()=>{
 let removed=false;
 const values=new Map([['arena_is_unlocked','true'],['arena_unlocked_at',String(Date.now()-age)],['arena_passcode','test']]);
 vm.runInNewContext(code.slice(start,end),{lockScreen:{remove(){removed=true}},sessionStorage:{getItem:k=>values.get(k),removeItem:k=>values.delete(k)},Date,Number,parseInt,window:{},HOME_PREVIEW_KEY:'preview',setTimeout:()=>{}});
 assert.equal(removed,valid);if(!valid)assert.equal(values.has('arena_passcode'),false);
 });
}


