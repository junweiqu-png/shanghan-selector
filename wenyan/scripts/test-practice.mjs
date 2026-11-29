/* 考试原题和真题考点拆解有可核查试卷来源；原创模拟只来自发布正文已注释单字、原句和译文。 */
import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import {assertPublishedWorks,songTitles} from "./published-baseline.mjs";
const root="wenyan/",win={};
for(const file of ["data-basic.js","data-classic.js","data-extra.js","data-junior.js","data-junior-batch2a.js","data-junior-batch2b.js","data-junior-batch2c.js","data-chushi-full.js","practice-data.js"])
 vm.runInNewContext(fs.readFileSync(root+file,"utf8"),{window:win},{filename:file});
const works=[...(win.WENYAN_DATA_1||[]),...(win.WENYAN_DATA_2||[]),...(win.WENYAN_DATA_3||[]),...(win.WENYAN_DATA_4||[])],bank=win.WENYAN_PRACTICE_BANK;
assertPublishedWorks(works);
const addedMocks=works.filter(w=>songTitles.includes(w.title)).reduce((n,w)=>n+(w.terms||[]).filter(([c,pos,meaning])=>[...c].length===1&&/^\p{Script=Han}$/u.test(c)&&pos&&meaning&&w.lines.reduce((m,l)=>m+l[0].split(c).length-1,0)===1).length,0);
assert.equal(works.find(w=>w.title==="出师表")?.lines?.length,25,"full 出师表 must feed its mock questions and exam practice");
assert.equal(bank.reverse.length,24,"require 24 vetted school-text reverse-translation prompts");
assert.equal(bank.exam.length,378+addedMocks,"retain all original exam prompts and add only source-anchored Song mocks");
assert.equal(new Set(bank.reverse.concat(bank.exam).map(q=>q.id)).size,402+addedMocks,"all mock, source-based and reverse question IDs unique");
const seen=new Set(),topics=new Set();
for(const q of bank.reverse){
 const work=works.find(w=>w.title===q.work),line=work?.lines?.[q.lineIndex];
 assert(work&&line,"source lesson missing "+q.id);
 assert.equal(q.modern,line[1],"modern prompt must be the original reviewed translation "+q.id);
 assert.equal(q.answer,line[0],"reference answer must equal the published original "+q.id);
 assert(line[0].length>=6&&line[1].length>=6,"avoid a too-short or empty exercise "+q.id);
 assert(!seen.has(q.work+"#"+q.lineIndex),"same original line not repeated");
 seen.add(q.work+"#"+q.lineIndex);topics.add(q.topic);
 assert(line[2]===q.topic||line[2]?.includes(q.topic),"grammar label must correspond to source original "+q.id+" "+line[2]);
}
assert(topics.size>=8,"must cover at least 8 different reviewed grammar categories");
const realSources=new Set(bank.exam.filter(q=>!q.isMock).map(q=>q.source));
assert.equal(realSources.size,12,"must cover 2024 local exam sources and 2025 national exam points");
assert.equal(bank.exam.filter(q=>!q.isMock&&!q.isAdapted).length,10,"existing original exam baseline remains");
assert.equal(bank.exam.filter(q=>q.isAdapted).length,22,"adapted points must be visibly distinct from original questions");
const mocks=bank.exam.filter(q=>q.isMock);
assert.equal(mocks.filter(q=>!songTitles.includes(q.work)).length,346,"preserve all 346 existing source-anchored mock exercises");
assert.equal(mocks.length,346+addedMocks,"include every eligible single-character Song note exactly once");
const workSet=new Set(),mockAnchorSet=new Set();
for(const q of mocks){
 const w=works.find(x=>x.title===q.work),line=w?.lines[q.lineIndex],annotation=w?.terms.find(x=>x[0]===q.focus);
 assert(w&&line&&annotation,"mock must anchor to published article and single-character teaching note "+q.id);
 assert.equal(q.q,line[0],"mock must quote exact original sentence "+q.id);
 assert.equal(q.translation,line[1],"mock must show exact original reviewed line translation "+q.id);
 assert.equal(q.answer,annotation[2],"mock answer is taken only from original one-character annotation "+q.id);
 assert.equal([...q.focus].length,1,"mock focus is one character "+q.id);
 assert.equal(w.lines.reduce((n,l)=>n+l[0].split(q.focus).length-1,0),1,"avoid polysemy from multiple positions in same work "+q.id);
 assert(q.level==="中考"&&q.sourceMeta?.url&&(q.sourceMeta.label||"").includes(q.work),"mock must be labeled, not mistaken for official question");
 const key=q.work+"|"+q.focus;assert(!mockAnchorSet.has(key),"duplicate mock in a single work "+key);mockAnchorSet.add(key);workSet.add(q.work);
}
assert.equal(workSet.size,54,"mock exercises must span all published 54 articles");
for(const q of bank.exam.filter(q=>!q.isMock)){
 assert([2024,2025].includes(q.sourceMeta?.year)&&/^https:\/\//.test(q.sourceMeta.url),"exam points must carry checkable original source "+q.id);
 assert(/^202[45]/.test(q.sourceMeta.label)&&q.part&&q.focus,"missing year or exam subquestion "+q.id);
 if(q.isAdapted)assert(q.part.includes("拆解")&&!q.options,"adapted practice must not masquerade as an original question: "+q.id);
 if(q.options)assert(q.options.length===4&&Number.isInteger(q.answerIndex)&&q.answerIndex>=0&&q.answerIndex<4,"four original choices and verified answer required");
 else assert(q.answer?.length&&q.accept?.length>=1,"real single-character exam item must have its validated answer");
}
assert(bank.exam.find(q=>q.id==="gk-a-11").answerIndex===0);
assert(bank.exam.find(q=>q.id==="gk-i-11").answerIndex===2);
assert(bank.exam.find(q=>q.id==="gk-ii-11").answerIndex===0);
const page=fs.readFileSync(root+"practice.html","utf8"),
 controller=fs.readFileSync(root+"practice.js","utf8"),
 styles=fs.readFileSync(root+"practice.css","utf8"),
 homepage=fs.readFileSync(root+"index.html","utf8"),app=fs.readFileSync(root+"app.js","utf8");
for(const name of ["practice-data.js","practice.js","practice.css","data-basic.js","data-junior-batch2c.js"])assert(page.includes(name),"exercise missing imported file "+name);
assert(homepage.includes('id="practiceTab"')&&app.includes('location.href="practice.html"'),"main site must have a working practice entry");
assert(controller.includes('function withHighlights(')&&controller.includes('window.WENYAN_PRACTICE_DEBUG'),"reverse grading must show source-by-character comparison");
assert(controller.includes('data.states')&&controller.includes('localStorage.setItem')&&controller.includes('弱')===false,"retries should persist without unsupported claims");
assert(controller.includes('q.sourceMeta.url')&&controller.includes('q.sourceMeta.label'),"exam source links must be visible");
assert(page.includes('id="weakOnly"')&&styles.includes(".answer-field"),"review and accessible controls missing");
assert(page.includes('id="shuffleBatch"')&&page.includes('id="batchInfo"'),"random batch control and status missing");
assert(page.includes('id="questionType"')&&page.includes('id="questionTypeWrap"'),"mock/original filter missing");
assert(controller.includes("questionCategory(")&&controller.includes("isMock"),"mock questions must be clearly labeled and filtered");
assert(page.includes("20261115-mock1"),"new mock dataset must invalidate previous JS cache");
assert(controller.includes("function pickBatch(")&&controller.includes("BATCH_SIZE=10")&&controller.includes("data.examDecks"),"no persistent non-repeating batch shuffle");
assert(controller.includes("isAdapted")&&controller.includes("真题考点拆解"),"adapted exam questions must be visibly labeled");
for(const f of ["practice.js","practice-data.js","app.js"])new vm.Script(fs.readFileSync(root+f,"utf8"),{filename:f});
console.log(JSON.stringify({ok:true,lessons:works.length,reverse:bank.reverse.length,exam:bank.exam.length,topics:[...topics],examSourceCount:realSources.size,authenticOriginalExamItems:10,adaptedExamPoints:22,originalMockExercises:mocks.length,mockLessonCount:workSet.size}));

