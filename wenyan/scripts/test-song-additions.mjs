import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import {assertPublishedWorks,songTitles,hanCount} from "./published-baseline.mjs";

const window={},page=fs.readFileSync("wenyan/index.html","utf8"),context={window,document:{getElementById:()=>null,addEventListener:()=>{}},localStorage:{getItem:()=>null},location:{search:""},URLSearchParams};
for(const file of [...page.matchAll(/<script src="([^"?]+)/g)].map(x=>x[1]).filter(x=>!["app.js","study-editor.js"].includes(x)))
 vm.runInNewContext(fs.readFileSync("wenyan/"+file,"utf8"),context,{filename:file});
const works=[1,2,3,4].flatMap(n=>window["WENYAN_DATA_"+n]||[]);
assertPublishedWorks(works);
const han=text=>(text.match(/\p{Script=Han}/gu)||[]).join("");
const originals=[
 "庆历四年春，滕子京谪守巴陵郡。越明年，政通人和，百废具兴。乃重修岳阳楼，增其旧制，刻唐贤今人诗赋于其上，属予作文以记之。予观夫巴陵胜状，在洞庭一湖。衔远山，吞长江，浩浩汤汤，横无际涯；朝晖夕阴，气象万千。此则岳阳楼之大观也，前人之述备矣。然则北通巫峡，南极潇湘，迁客骚人，多会于此，览物之情，得无异乎？若夫淫雨霏霏，连月不开；阴风怒号，浊浪排空；日星隐曜，山岳潜形；商旅不行，樯倾楫摧；薄暮冥冥，虎啸猿啼。登斯楼也，则有去国怀乡，忧谗畏讥，满目萧然，感极而悲者矣。至若春和景明，波澜不惊，上下天光，一碧万顷；沙鸥翔集，锦鳞游泳；岸芷汀兰，郁郁青青。而或长烟一空，皓月千里，浮光跃金，静影沉璧，渔歌互答，此乐何极！登斯楼也，则有心旷神怡，宠辱偕忘，把酒临风，其喜洋洋者矣。嗟夫！予尝求古仁人之心，或异二者之为，何哉？不以物喜，不以己悲；居庙堂之高则忧其民，处江湖之远则忧其君。是进亦忧，退亦忧。然则何时而乐耶？其必曰‘先天下之忧而忧，后天下之乐而乐’乎！噫！微斯人，吾谁与归？时六年九月十五日。",
 "十年生死两茫茫，不思量，自难忘。千里孤坟，无处话凄凉。纵使相逢应不识，尘满面，鬓如霜。夜来幽梦忽还乡，小轩窗，正梳妆。相顾无言，惟有泪千行。料得年年肠断处，明月夜，短松冈。",
 "大江东去，浪淘尽，千古风流人物。故垒西边，人道是，三国周郎赤壁。乱石穿空，惊涛拍岸，卷起千堆雪。江山如画，一时多少豪杰。遥想公瑾当年，小乔初嫁了，雄姿英发。羽扇纶巾，谈笑间，樯橹灰飞烟灭。故国神游，多情应笑我，早生华发。人生如梦，一尊还酹江月。"
];
const additions=songTitles.map(title=>works.find(w=>w.title===title));
let positions=0;
for(const [index,work] of additions.entries()){
 assert.equal(han(work.lines.map(row=>row[0]).join("")),han(originals[index]),"complete original required: "+work.title);
 assert.equal(work.lines.length,[30,6,8][index],"translated reading segments: "+work.title);
 assert(work.notes.length>=8&&work.notes.every(note=>typeof note==="string"&&note.trim()),"background, interpretation and version notes required");
 assert(work.terms.length>=20&&work.missions.length===2,"retain the site's character-note and optional exercise standard");
 for(const [text,translation,label] of work.lines){
  assert(translation.length>=6&&translation!==text&&!/待补|略译|待译/.test(translation)&&label,"every segment needs a real translation and teaching label");
  for(let offset=0;offset<text.length;offset++)if(/\p{Script=Han}/u.test(text[offset])){
   const char=text[offset],origin=window.WENYAN_STUDY_DEBUG.origin(char,{title:work.title,text,offset});
   assert(origin.verified&&origin.meaning&&origin.translation===translation,"student character card missing: "+work.title+"/"+offset);
   const exact=window.WENYAN_LESSON_CHARACTER_GLOSSES.words[char].sources.filter(row=>row[0]===work.title&&row[6]===text&&row[7]===offset);
   assert.equal(exact.length,1,"each new body position has one exact contextual annotation");positions++;
  }
 }
}
assert.equal(positions,538);
assert.equal(hanCount(works),6984);
const meaning=(title,phrase,char)=>{const work=works.find(w=>w.title===title),text=work.lines.find(row=>row[0].includes(phrase))[0];return window.WENYAN_STUDY_DEBUG.origin(char,{title,text,offset:text.indexOf(phrase)+phrase.indexOf(char)}).meaning;};
for(const [title,phrase,char,expected] of [
 [songTitles[0],"去国","国","国都"],[songTitles[0],"春和景明","景","日光"],[songTitles[0],"或长烟","或","有时"],
 [songTitles[0],"微斯人","微","没有"],[songTitles[1],"相顾","顾","看"],
 [songTitles[2],"故国神游","国","古战场"],[songTitles[2],"一尊还酹","酹","洒酒"]
])assert(meaning(title,phrase,char).includes(expected),title+"/"+phrase+" context must retain "+expected);
const reading=(title,phrase,char)=>window.WENYAN_PINYIN.pick(phrase,phrase.indexOf(char),works.find(w=>w.title===title));
for(const [title,phrase,char,expected] of [
 [songTitles[0],"属予","属","zhǔ"],[songTitles[0],"怒号","号","háo"],[songTitles[0],"处江湖","处","chǔ"],
 [songTitles[1],"泪千行","行","háng"],[songTitles[1],"无处","处","chù"],
 [songTitles[2],"雄姿英发","发","fā"],[songTitles[2],"早生华发","发","fà"],[songTitles[2],"羽扇纶巾","纶","guān"]
])assert.equal(reading(title,phrase,char),expected,"context-specific pinyin: "+phrase);

const app=fs.readFileSync("wenyan/app.js","utf8");
for(const id of ["lessonNotes","lessonNotesWhole"])assert(page.includes('id="'+id+'"')&&app.includes('"'+id+'"'),"notes must be accessible in both reader modes");
const notesFunction=app.slice(app.indexOf("function openLessonNotes("),app.indexOf("function setNav("));
let shown,selected=additions[0];
const escape=text=>String(text).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const ui={work:()=>selected,escape,modal:(title,html)=>{shown={title,html};}};
vm.createContext(ui);vm.runInContext(notesFunction,ui);
for(const work of additions){selected=work;vm.runInContext("openLessonNotes()",ui);assert.equal(shown.title,work.title+" · 背景与赏析");for(const note of work.notes)assert(shown.html.includes(escape(note)),"notes must not be truncated");}
selected={title:"自选",notes:["<img src=x onerror=alert(1)>"]};vm.runInContext("openLessonNotes()",ui);
assert(shown.html.includes("&lt;img")&&!shown.html.includes("<img"),"notes are rendered as text");
shown=null;selected={title:"无札记"};vm.runInContext("openLessonNotes()",ui);assert.equal(shown,null,"avoid empty interpretation dialogs");
for(const file of ["index.html","practice.html"])assert(fs.readFileSync("wenyan/"+file,"utf8").includes("data-junior-batch2c.js?build=20261128-song3"),"all reading and exercise entry points must refresh new data");
assert(fs.readFileSync("wenyan/coverage.html","utf8").includes('fetch("evidence/character-coverage-report.json",{cache:"no-store"})'),"coverage page must fetch the current generated report");
console.log(JSON.stringify({ok:true,publishedWorks:works.length,newTranslatedSegments:44,newExplainedPositions:positions,notesAccessibleInBothModes:true,contextualPinyin:true}));
