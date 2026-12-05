const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');const sandbox={window:{}};vm.createContext(sandbox);for(const file of ['course.js','tasks.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),sandbox);
const course=sandbox.window.COURSE,tasks=sandbox.window.TASKS,core=require('../core.js');
assert.equal(course.chapters.length,21);assert.equal(Object.values(tasks).flat().length,105);
const katex=require('../vendor/katex/katex.js');let formulas=0;for(const c of [course.intro,...course.chapters])for(const b of c.blocks){if(b.type==='formula'){katex.renderToString(b.text,{throwOnError:true,strict:'ignore'});formulas++;}if(b.type==='figure')assert.ok(fs.existsSync(path.join(root,b.src)));}
assert.equal(formulas,181);
let auto=0,self=0;for(const [chapter,list] of Object.entries(tasks)){
  assert.equal(list.length,5,'5 tasks for '+chapter);for(const t of list){let a={};
    if(t.type==='number')a.values=t.fields.map(f=>String(f.answer));
    if(t.type==='choice')a.selected=Array.from(t.correct);
    if(t.type==='slots')a.values=t.slots.map(s=>String(s.answer));
    if(t.type==='order')a.order=t.items.map((_,i)=>i);
    if(t.type==='diagram')a={blocks:Array.from(t.blocks),feedback:t.feedback,sign:'−'};
    if(t.type==='tune')a={T:.25,d:.7};
    if(t.type==='roots')a={x:-2,y:1};
    if(t.type==='draw'){a={hasDrawing:true,criteria:t.criteria.map((_,i)=>i)};self++;}else auto++;
    assert.ok(core.grade(t,a).passed,`${t.id} canonical answer`);assert.ok(!core.grade(t,{}).passed,`${t.id} blank fails`);
    if(t.type==='number'){const wrong={values:t.fields.map(f=>String(f.answer+10+Math.abs(f.answer)))};assert.ok(!core.grade(t,wrong).passed);}
    if(t.type==='draw')assert.ok(!core.grade(t,{criteria:t.criteria.map((_,i)=>i),hasDrawing:false}).passed,'Drawing is required');
    if(t.type==='diagram')assert.ok(!core.grade(t,{...a,sign:'+'}).passed,'Feedback sign matters');
    if(t.figure)assert.ok(fs.existsSync(path.join(root,'assets/figures',t.figure+'.png')));
  }
}
assert.equal(core.number('0,25'),.25);assert.equal(core.number('2/3'),2/3);assert.ok(Number.isNaN(core.number('1/0')));assert.ok(Number.isNaN(core.number('alert(1)')));
assert.ok(!core.grade(tasks[8].find(t=>t.type==='roots'),{x:.2,y:.5}).passed);assert.ok(!core.grade(tasks[8].find(t=>t.type==='roots'),{x:-2,y:0}).passed);
assert.ok(!core.grade(tasks[6].find(t=>t.type==='tune'),{T:.8,d:.2}).passed);
for(const d of [.3,1,1.5]){assert.ok(Math.abs(core.response(1,d,0))<1e-8);assert.ok(Math.abs(core.response(1,d,100)-1)<1e-8);}
console.log(`PASS: 21 topics, ${formulas} formulas, 105 tasks (${auto} auto + ${self} self-check), correct/incorrect/blank checks, assets and math parsing.`);
