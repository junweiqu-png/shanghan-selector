(() => {
"use strict";
const $=id=>document.getElementById(id);
const escape=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const base=[...(window.WENYAN_DATA_1||[]),...(window.WENYAN_DATA_2||[]),...(window.WENYAN_DATA_3||[]),...(window.WENYAN_DATA_4||[])];
const KEY="wenyan-recall-v1", tryJSON=(v,f)=>{if(typeof v!=="string"||!v.trim())return f;try{const parsed=JSON.parse(v);return parsed&&typeof parsed==="object"&&!Array.isArray(parsed)?parsed:f}catch{return f}};
const MARK_KEY="wenyan-highlight-v1",highlights=Object.assign(Object.create(null),tryJSON(localStorage.getItem(MARK_KEY),{}));
let stored=tryJSON(localStorage.getItem(KEY),{}), custom=Array.isArray(stored.custom)?stored.custom:[];
let works=()=>[...base,...custom], wi=Math.max(0,Math.min(Number(stored.wi)||0,works().length-1)),si=Number(stored.si)||0, whole=!!stored.whole,show=false;
let visited=new Set(stored.visited||[]), learned=new Set(stored.learned||[]), completions=new Set(stored.completions||[]), missionDone=new Set(stored.missionDone||[]);
function save(){localStorage.setItem(KEY,JSON.stringify({custom,wi,si,whole,show,visited:[...visited],learned:[...learned],completions:[...completions],missionDone:[...missionDone]}));}
function work(){return works()[wi]||works()[0];}
function line(){const w=work();si=Math.max(0,Math.min(si,w.lines.length-1));return w.lines[si];}
// 单字是学生索引的唯一单位，课本中的双字/多字词仅保留作为上下文。
const hanCharacter=c=>/\p{Script=Han}/u.test(c);
function tokensFor(w){
 // 当前阅读正文中的全部汉字都能打开字卡，扩展语料绝不进入正文覆盖分母。
 const out=new Set();
 for(const row of w.lines||[])for(const ch of String(row[0]||""))if(hanCharacter(ch))out.add(ch);
 return out;
}
function defaultHighlights(w){return [...new Set((w.terms||[]).flatMap(t=>[...t[0]].filter(hanCharacter)))];}
function characterPositions(w){
 const out=[];w.lines.forEach(([text],lineIndex)=>{let offset=0;for(const char of text){if(hanCharacter(char))out.push({char,lineIndex,offset,key:lineIndex+":"+offset});offset+=char.length;}});return out;
}
function defaultHighlightPositions(w){const chars=new Set(defaultHighlights(w));return new Set(characterPositions(w).filter(p=>chars.has(p.char)).map(p=>p.key));}
function highlighted(w){
 const saved=highlights[w.title];
 if(Array.isArray(saved)){const chars=new Set(saved);return new Set(characterPositions(w).filter(p=>chars.has(p.char)).map(p=>p.key));}
 if(saved?.version===2&&Array.isArray(saved.positions)&&Array.isArray(saved.lines)){
  const selected=new Set();
  for(const key of saved.positions){
   const match=/^(\d+):(\d+)$/.exec(String(key));if(!match)continue;
   const oldLine=Number(match[1]),offset=Number(match[2]),text=saved.lines[oldLine];if(typeof text!=="string"||!hanCharacter(text[offset]||""))continue;
   const lineIndex=w.lines[oldLine]?.[0]===text?oldLine:w.lines.findIndex(l=>l[0]===text);
   if(lineIndex>=0)selected.add(lineIndex+":"+offset);
  }
  return selected;
 }
 return defaultHighlightPositions(w);
}
function chooseHighlights(title=work().title){
 const w=works().find(x=>x.title===title)||work(),all=characterPositions(w),selected=highlighted(w);
 const html='<p class="help">按原文顺序选择《'+escape(w.title)+'》的虚线字。全文 '+all.length+' 个汉字全部列出，重复字可分别选择。向下滚动可查看全文。</p>'+(window.WENYAN_TRANSLATION_RISKS?.legend()||'')+
 '<div class="row"><button id="markDefaults" type="button">课文默认</button><button id="markAll" type="button">全选</button><button id="markNone" type="button">清空</button></div>'+
 '<p id="markCount" class="help" aria-live="polite"></p><div class="highlight-grid">'+w.lines.map(([text],lineIndex)=>{
  let offset=0,ordinal=0;const passage=[...text].map(char=>{const key=lineIndex+":"+offset;offset+=char.length;
   if(!hanCharacter(char))return escape(char);ordinal++;
   const risk=window.WENYAN_TRANSLATION_RISKS?.classify(w.title,text,offset-char.length);
   return '<label class="highlight-choice"><input type="checkbox" value="'+key+'" data-highlight-char="'+escape(char)+'" aria-label="第'+(lineIndex+1)+'句第'+ordinal+'字：'+escape(char)+'"'+(selected.has(key)?' checked':'')+'><span'+(risk?' class="risk-char '+risk.className+'" title="易错字：'+risk.label+'"':'')+'>'+escape(char)+'</span></label>';
  }).join('');return '<div class="highlight-line"><small>第 '+(lineIndex+1)+' 句</small><div class="highlight-passage">'+passage+'</div></div>';
 }).join('')+'</div>'+
 '<div class="highlight-save"><button id="saveHighlights" type="button">保存虚线字</button><button id="cancelHighlights" type="button">取消</button></div>';
 modal("选择虚线字",html,root=>{
  const inputs=[...root.querySelectorAll('.highlight-choice input')],update=()=>{$("markCount").textContent='已选 '+inputs.filter(x=>x.checked).length+' / '+all.length+' 字';};
  const preset=positions=>{const set=new Set(positions);inputs.forEach(x=>x.checked=set.has(x.value));update();};
  inputs.forEach(x=>x.onchange=update);$("markDefaults").onclick=()=>preset(defaultHighlightPositions(w));$("markAll").onclick=()=>preset(all.map(p=>p.key));$("markNone").onclick=()=>preset([]);
  $("saveHighlights").onclick=()=>{const chosen={version:2,lines:w.lines.map(l=>l[0]),positions:inputs.filter(x=>x.checked).map(x=>x.value)};try{localStorage.setItem(MARK_KEY,JSON.stringify({...highlights,[w.title]:chosen}));highlights[w.title]=chosen;close();render();}catch{ $("markCount").textContent="保存失败，请先导出数据并释放浏览器存储后重试。";}};
  $("cancelHighlights").onclick=close;update();
 });
}
window.WENYAN_HIGHLIGHTS={choose:chooseHighlights,get:title=>{const w=works().find(x=>x.title===title);if(!w)return [];const selected=highlighted(w);return [...new Set(characterPositions(w).filter(p=>selected.has(p.key)).map(p=>p.char))];},getPositions:title=>{const w=works().find(x=>x.title===title);return w?[...highlighted(w)]:[];}};
function marked(text,w,lineIndex=w.lines.findIndex(l=>l[0]===text)){
 const known=tokensFor(w),priority=highlighted(w);let out="",i=0;
 for(const ch of text){
  const shown=window.WENYAN_PINYIN?.span(text,i,w)||escape(ch);
  if(known.has(ch)){
   const risk=window.WENYAN_TRANSLATION_RISKS?.classify(w.title,text,i);
   out+='<span class="token'+(priority.has(lineIndex+":"+i)?" keychar":"")+(risk?' risk-char '+risk.className:'')+'" role="button" tabindex="0" data-term="'+escape(ch)+'" data-study-offset="'+i+'"'+(risk?' title="易错字：'+risk.label+'"':'')+' aria-label="查看“'+escape(ch)+'”的字义和关联古文'+(risk?'（'+risk.label+'）':'')+'">'+shown+'</span>';
  }else out+=shown;
  i+=ch.length;
 }
 return out;
}
function bindTokens(root,w){root.querySelectorAll(".token").forEach(n=>{n.addEventListener("click",e=>{e.stopPropagation();openTerm(n.dataset.term,w)});n.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();e.stopPropagation();n.click();}})});}
// Keep the early reader visible while the remaining annotation files load.
function refreshRiskColors(){
 const w=work(),containers=whole?[...$("wholeBody").querySelectorAll(".wholetext")]:[$("sentence")];
 for(const container of containers){
  const text=container.dataset.plain||"";
  for(const node of container.querySelectorAll("[data-term]")){
   const risk=window.WENYAN_TRANSLATION_RISKS?.classify(w.title,text,Number(node.dataset.studyOffset));
   node.classList.remove("risk-char","risk-ancient","risk-loan","risk-usage","risk-poly");
   if(risk){node.classList.add("risk-char",risk.className);node.title="易错字："+risk.label;}else node.removeAttribute("title");
   node.setAttribute("aria-label","查看“"+node.dataset.term+"”的字义和关联古文"+(risk?"（"+risk.label+"）":""));
  }
 }
 if(whole){for(const para of $("wholeBody").querySelectorAll(".wholepara")){const row=w.lines[Number(para.dataset.i)];if(row)para.querySelector(".wholetranslation").innerHTML=translationMarkup(w,row);}}
 else $("translation").innerHTML=translationMarkup(w,line());
}
window.WENYAN_READER_MARKS={refresh:refreshRiskColors};
function translationMarkup(w,row){return escape(row[1])+(window.WENYAN_TRANSLATION_MISTAKES?.sentenceHTML(w.title,row[0])||"");}
function openLessonNotes(){
 const w=work(),notes=(w.notes||[]).filter(note=>typeof note==="string"&&note.trim());
 if(!notes.length)return;
 modal(w.title+" · 背景与赏析",notes.map(note=>'<p class="help">'+escape(note)+'</p>').join(""));
}
function setNav(active){document.querySelectorAll(".bottom button").forEach(b=>b.classList.remove("active"));$(active).classList.add("active");}
function render(){
 const w=work(),row=line();visited.add(w.title);save();
 for(const id of ["lessonNotes","lessonNotesWhole"]){const button=$(id);if(button)button.hidden=!(w.notes?.some(note=>typeof note==="string"&&note.trim()));}
 for(const id of ["riskLegendSingle","riskLegendWhole"]){const node=$(id);if(node)node.innerHTML=window.WENYAN_TRANSLATION_RISKS?.legend()||"";}
 $("count").textContent=String(wi+1).padStart(2,"0")+" / "+works().length;
 $("mode").textContent=whole?"逐句":"整篇";
 $("single").hidden=whole;$("whole").hidden=!whole;
 if(!whole){
 $("title").textContent=w.title;$("source").textContent=w.source;$("level").textContent=w.level;
 $("progress").textContent="第 "+(si+1)+" / "+w.lines.length+" 句";
 $("sentence").dataset.plain=row[0];$("sentence").innerHTML=marked(row[0],w,si);
 $("translation").innerHTML=translationMarkup(w,row);$("translation").hidden=!show;
 $("tapHelp").textContent="点击汉字查义 · 点下方按钮看译文 · 上滑下一句";
 $("showTranslation").textContent=show?"▾ 收起这句译文":"▸ 查看这句译文";
 $("showTranslation").setAttribute("aria-expanded",String(show));
 $("grammarRow").innerHTML=[...new Set([...(row[2]?[row[2]]:[]),...(window.WENYAN_STUDY_EDITOR?.grammarForText(row[0])||[])])].map(g=>'<button data-pattern="'+escape(g)+'">'+escape(g)+" · 学句式 ↗</button>").join("");
 $("grammarRow").querySelectorAll("button").forEach(b=>b.onclick=()=>openPattern(b.dataset.pattern));
 $("missionLaunch").hidden=!(w.missions?.length);
 $("dots").textContent=(si+1)+" / "+w.lines.length;
 bindTokens($("sentence"),w);
 } else {
 $("wholeTitle").textContent=w.title;$("wholeLevel").textContent=w.level;$("wholeSource").textContent=w.source;
 $("wholeBody").innerHTML=w.lines.map((x,i)=>'<article class="wholepara" data-i="'+i+'"><div class="wholetext" data-plain="'+escape(x[0])+'">'+marked(x[0],w,i)+'</div><button class="reveal-line" type="button" aria-label="显示或隐藏本句译文" aria-expanded="false">▸ 查看译文</button><div class="wholetranslation" hidden>'+translationMarkup(w,x)+'</div></article>').join("");
 $("wholeBody").querySelectorAll(".wholepara").forEach(n=>n.onclick=()=>{const target=n.querySelector(".wholetranslation"),button=n.querySelector(".reveal-line");target.hidden=!target.hidden;button.textContent=target.hidden?"▸ 查看译文":"▾ 收起译文";button.setAttribute("aria-expanded",String(!target.hidden));});
 bindTokens($("wholeBody"),w);
 $("missionLaunchWhole").hidden=!(w.missions?.length);
 }
 setNav("homeTab");
}
function move(d){let w=work();if(si+d>=w.lines.length){completions.add(w.title);if(wi<works().length-1){wi++;si=0;}else si=w.lines.length-1;}else if(si+d<0){if(wi>0){wi--;si=works()[wi].lines.length-1;}else si=0;}else si+=d;show=false;render();}
function select(i){wi=i;si=0;show=false;whole=false;close();render();}
function modal(title,html,after){$("modalTitle").textContent=title;$("modalContent").innerHTML=html;$("overlay").hidden=false;if(after)after($("modalContent"));}
function close(){$("overlay").hidden=true;}
function list(){
 let html='<p class="notice">先挑一个有趣的问题，再读原文寻找证据；难度逐级提升，课本篇目与趣味拓展分开标识。</p><input id="searchWork" class="search" placeholder="搜索篇目、正文或出处"><select id="gradeFilter" class="search" aria-label="按年级筛选"><option value="">全部难度</option><option value="初一">初一起步</option><option value="初二">初二进阶</option><option value="初三">初三挑战</option></select><div id="workItems"></div><div class="wenyan-ad" data-wenyan-ad="library" hidden></div><button id="addWork" class="item">＋ 手动新增文章</button>';
 modal("选择篇目",html,root=>{
 window.WENYAN_SITE?.mountAds(root);
 const renderList=(q="")=>{
  const grade=$("gradeFilter").value;
  $("workItems").innerHTML=works().map((w,i)=>({w,i}))
   .filter(x=>(!grade||String(x.w.level).startsWith(grade))&&
     [x.w.title,x.w.source,x.w.theme||"",x.w.hook||"",...x.w.lines.map(l=>l[0])].join(" ").includes(q))
   .map(({w,i})=>{
     const length=w.lines.map(x=>[...x[0]].filter(hanCharacter).length).reduce((a,b)=>a+b,0);
     const missions=(w.missions?.length||0);
     const completed=missions? w.missions.filter((_,j)=>missionDone.has(w.title+"#"+j)).length:0;
     return '<button class="item '+(i===wi?"current":"")+'" data-i="'+i+'"><b>'+String(i+1).padStart(2,"0")+'　'+escape(w.title)+'</b>'+
      '<small>'+escape(w.level||"自建")+' · 正文'+length+'字 · '+w.lines.length+'句'+(missions?' · 趣味挑战 '+completed+'/'+missions:'')+'</small>'+
      (w.hook?'<span class="work-hook">'+escape(w.hook)+'</span>':'')+'</button>';
   }).join("")||'<p class="notice">本筛选暂无篇目，试试其他年级或清空搜索。</p>';
  $("workItems").querySelectorAll("[data-i]").forEach(b=>b.onclick=()=>select(Number(b.dataset.i)));
 };
 $("searchWork").oninput=e=>renderList(e.target.value.trim());$("gradeFilter").onchange=()=>renderList($("searchWork").value.trim());$("addWork").onclick=showAdd;renderList();
 });
}
function allEvidence(predicate){const out=[];for(let i=0;i<works().length;i++){const w=works()[i];w.lines.forEach((l,j)=>{if(predicate(l,w))out.push({w,i,j,l});});}return out;}
function evidenceMarkup(matches,limit=60){return matches.slice(0,limit).map(x=>'<div class="evidence"><b>'+escape(x.w.title)+'</b><small>'+escape(x.w.source)+' · 第'+(x.j+1)+'句</small><p>'+escape(x.l[0])+'</p><details class="study-reveal study-answer"><summary>查看译文</summary><div class="meaning">'+translationMarkup(x.w,x.l)+'</div></details><button data-go="'+x.i+','+x.j+'">跳到此句 ↗</button></div>').join("")+(matches.length>limit?'<p class="notice">为保持流畅，先显示前 '+limit+' 条；请使用搜索缩小范围。</p>':"");}
function bindEvidence(root){root.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>{const [i,j]=b.dataset.go.split(",").map(Number);wi=i;si=j;whole=false;show=false;close();render()});}
// 不强迫刷题：每篇仅两道“故事推断 + 句式/字义”，答错有线索可重试。
function openMission(n=0){
 const w=work(),missions=w.missions||[];if(!missions.length)return;
 const index=Math.max(0,Math.min(n,missions.length-1)),q=missions[index];
 const completed=missions.filter((_,i)=>missionDone.has(w.title+"#"+i)).length;
 const html='<p class="notice">🎯 '+escape(w.theme||"古文小侦探")+' · 已完成 '+completed+'/'+missions.length+' · 不计时，不扣分</p>'+
 (w.hook?'<p class="mission-hook">'+escape(w.hook)+'</p>':'')+
 '<div class="sectionLabel">第 '+(index+1)+' / '+missions.length+' 问 · '+escape(q.type)+'</div>'+
 '<p class="mission-question">'+escape(q.question)+'</p>'+
 '<blockquote class="mission-quote">'+escape(w.lines[q.line][0])+'</blockquote>'+
 '<div class="mission-options">'+q.options.map((o,i)=>
  '<button type="button" class="item" data-mission-choice="'+i+'">'+escape(o)+'</button>').join("")+'</div>'+
 '<p id="missionResult" class="notice" aria-live="polite"></p>'+
 '<div class="row"><button id="missionBack" type="button">← 上一问</button><button id="missionNext" type="button">'+(index===missions.length-1?'再读一遍':'下一问 →')+'</button></div>'+
 '<p class="help">读原句、猜一猜、再看解释；遇到不会的字，返回正文点击单字。</p>';
 modal("🧩 趣味闯关 · "+w.title,html,root=>{
  root.querySelectorAll("[data-mission-choice]").forEach(btn=>btn.onclick=()=>{
   const choice=Number(btn.dataset.missionChoice),result=$("missionResult");
   if(choice!==q.answer){result.textContent="再试一次：仔细看看上面的原句，找出一处支持答案的证据。";return;}
   missionDone.add(w.title+"#"+index);save();
   result.textContent="✓ 找对了！"+q.explain;
   root.querySelectorAll("[data-mission-choice]").forEach(b=>{b.disabled=true;if(Number(b.dataset.missionChoice)===q.answer)b.classList.add("current")});
  });
  $("missionBack").disabled=index===0;
  $("missionBack").onclick=()=>openMission(index-1);
  $("missionNext").onclick=()=>{if(index===missions.length-1){close();render()}else openMission(index+1)};
  if(missionDone.has(w.title+"#"+index))$("missionResult").textContent="✓ 这道题已通过，仍然可以再挑战一次。";
 });
}
function openTerm(term,w){
 const dict=(w.terms||[]).find(t=>t[0]===term);
 const examples=allEvidence(l=>l[0].includes(term));
 const definitions=works().flatMap(x=>(x.terms||[]).filter(t=>t[0]===term).map(t=>({w:x,t})));
 const html='<p><strong style="font-size:27px">'+escape(term)+'</strong></p><details class="study-reveal study-answer"><summary>查看本篇字义</summary><p class="notice">本篇字义：'+escape(dict?.[2]||"请结合本句语境和字典释义辨析")+'</p></details>'+
 '<div class="row"><button id="markWord">'+(learned.has(term)?"✓ 已掌握":"标记为已掌握")+'</button></div>'+
 '<div class="sectionLabel">全站释义 · '+definitions.length+' 条</div>'+
 (definitions.map(x=>'<div class="evidence"><b>'+escape(x.w.title)+'</b><details class="study-reveal study-answer"><summary>查看字义</summary>'+escape(x.t[1])+'：'+escape(x.t[2])+'</details></div>').join("")||'')+
 '<div class="sectionLabel">跨篇原文应用 · '+examples.length+' 句</div>'+
 '<p class="help">以下是目前收录古文的原文命中，不代表每个例句中的字义都相同。例句不够时可以添加更多古文，不能自动虚构。</p>'+
 (examples.length?evidenceMarkup(examples):'<p>暂无命中。</p>');
 modal("字义 · 单字用法 · 跨篇例句",html,root=>{$("markWord").onclick=()=>{if(learned.has(term))learned.delete(term);else learned.add(term);save();$("markWord").textContent=learned.has(term)?"✓ 已掌握":"标记为已掌握";};bindEvidence(root);});
}
function openPattern(name){
 const matches=allEvidence(l=>l[2]===name);
 const html='<p class="notice">这是按照人工标注的句式类型汇集的原句；并非所有包含同一字的句子都属于同一句式。对于争议句式，请以权威教材讲解为准。</p><h2>'+escape(name)+'</h2><div class="sectionLabel">已标注的古文应用 · '+matches.length+' 句</div>'+evidenceMarkup(matches);
 modal("句式专题 · "+name,html,bindEvidence);
}
function review(){
 const stats='<div class="stats"><div><strong>'+works().length+'</strong><small>收录篇目</small></div><div><strong>'+visited.size+'</strong><small>已学习篇</small></div><div><strong>'+learned.size+'</strong><small>掌握字数</small></div></div>';
 const words=[...new Set([...works().flatMap(w=>(w.terms||[]).flatMap(t=>[...t[0]].filter(hanCharacter))),...(window.WENYAN_STUDY_EDITOR?.indexTerms()||[]).flatMap(t=>[...t].filter(hanCharacter))])].sort((a,b)=>a.localeCompare(b,"zh-CN"));
 let html=stats+'<div class="sectionLabel">单字索引 · '+words.length+' 字</div><input id="wordSearch" class="search" placeholder="按字查释义"><div id="wordList"></div><div class="row"><a class="pill" href="coverage.html" target="_blank" rel="noopener noreferrer">查看全部单字的校译进度 ↗</a></div><div class="sectionLabel">句式专题</div><div class="row"><a class="pill" href="practice.html">✍ 现代汉语写古文 · 专项练习 ↗</a></div><div id="patterns"></div><div class="row"><button id="studyEditReview">＋ 录入新单字释义、句式</button></div>';
 modal("积累 · 单字与句式",html,root=>{
 let draw=(q="")=>{$("wordList").innerHTML=words.filter(s=>s.includes(q)).map(s=>'<button class="pill" data-term="'+escape(s)+'">'+escape(s)+(learned.has(s)?" ✓":"")+'</button>').join("")||"暂无";$("wordList").querySelectorAll("[data-term]").forEach(b=>b.onclick=()=>{let ref=works().find(w=>(w.terms||[]).some(t=>t[0]===b.dataset.term))||works().find(w=>(w.lines||[]).some(line=>String(line[0]||"").includes(b.dataset.term)))||work();openTerm(b.dataset.term,ref);});};
 $("wordSearch").oninput=e=>draw(e.target.value.trim());draw();
 const pats=[...new Set([...works().flatMap(w=>w.lines.map(l=>l[2]).filter(Boolean)),...(window.WENYAN_STUDY_EDITOR?.indexPatterns()||[])])];
 $("patterns").innerHTML=pats.map(p=>'<button class="pill" data-p="'+escape(p)+'">'+escape(p)+'</button>').join("");
 $("patterns").querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>openPattern(b.dataset.p));$("studyEditReview").onclick=()=>window.WENYAN_STUDY_EDITOR?.open();
 });
}
function showAdd(){
 modal("新增古文 · 手工录入",'<p class="notice">逐句一行，原文和翻译用“ || ”分隔；也可以只填原文，之后再补译。填写保存后仅存于当前浏览器。建议保留出处和版本信息，不把未核查内容标作权威资料。</p>'+
 '<div class="form"><label>标题 *</label><input id="newTitle" placeholder="例如：新篇目"><label>出处 / 版本</label><input id="newSource" placeholder="例如：《世说新语·言语》"><label>分类</label><select id="newLevel"><option>基础语感</option><option>经典积累</option><option>我的文章</option></select>'+
 '<label>每句原文 || 译文（每行一组） *</label><textarea id="newLines" placeholder="原文第一句。 || 第一句译文。\n原文第二句。 || 第二句译文。"></textarea>'+
 '<label>单字标注（每行：字 | 类型 | 字义）</label><textarea id="newTerms" placeholder="之 | 虚字 | 代词，指代前文事物"></textarea><button id="saveNew">保存文章并开始背诵</button><div id="formError" class="danger"></div></div>',root=>{
 $("saveNew").onclick=()=>{
 const title=$("newTitle").value.trim(),raw=$("newLines").value.trim();if(!title||!raw){$("formError").textContent="标题和原文不能为空";return;}
 const lines=raw.split(/\n+/).map(s=>{let v=s.split(/\s*\|\|\s*/);return [(v[0]||"").trim(),(v.slice(1).join(" || ")||"").trim(),""]}).filter(x=>x[0]);
 if(!lines.length){$("formError").textContent="请至少输入一句原文";return;}
 const termRows=$("newTerms").value.split(/\n+/).map(s=>s.split("|").map(v=>v.trim())).filter(t=>t.some(Boolean));
 if(termRows.some(t=>t.length!==3||[...t[0]].length!==1||!hanCharacter(t[0]))){$("formError").textContent="单字标注每行只能填写一个汉字；多字表达请拆成多个单字分别标注。";return;}
 const terms=termRows;
 custom.push({title,source:$("newSource").value.trim()||"个人导入（待核查）",level:$("newLevel").value,lines,terms,ruby:{},hint:""});wi=works().length-1;si=0;whole=false;show=false;save();close();render();
 };});
}
function settings(){
 const html='<p class="notice">学习数据、手动添加的文章仅保存在当前浏览器的 localStorage。清理网站数据、换手机、换浏览器可能导致丢失。建议定期导出备份。</p>'+
 '<div class="row"><a class="pill" href="coverage.html" target="_blank" rel="noopener noreferrer">查看所有课内单字校译进度 ↗</a></div><div class="sectionLabel">数据管理</div><div class="row"><button id="add">＋ 新增文章</button><button id="studyEditSettings">＋ 单字释义／句式</button><button id="export">导出全部数据</button></div>'+
 '<label class="item" style="cursor:pointer">导入备份 JSON（将替换当前数据）<input id="import" type="file" accept="application/json,.json" style="display:block;margin-top:9px"></label>'+
 '<div class="sectionLabel">我的文章</div>'+(custom.length?custom.map((w,i)=>'<div class="item"><b>'+escape(w.title)+'</b><small>'+w.lines.length+'句　<button data-remove="'+i+'">删除此自定义篇目</button></small></div>').join(""):'<p class="help">暂无自定义文章。</p>')+
 '<div class="sectionLabel">使用说明</div><p class="help">逐句模式：上滑下一句，下滑上一句；轻点正文空白区域展开译文；点带点线的实词、虚词可看本句释义及跨篇古文；点句式标签查其他古文中的应用。整篇模式可逐句点开译文。学习状态自动保存。</p>'+
 '<p class="help">内置篇目、注释与例句为首版学习底稿，尚非经过出版社审定的权威教材。遇到古籍版本差异，以教材指定版本为准。</p>'+(window.WENYAN_SITE?.adsSettingsHTML()||'')+'<p class="help"><a href="privacy.html" target="_blank" rel="noopener noreferrer">隐私与网站运营统计说明 ↗</a></p>';
 modal("我的 · 添加与备份",html,root=>{
 window.WENYAN_SITE?.bindAdSettings(root);
 $("add").onclick=showAdd;$("studyEditSettings").onclick=()=>window.WENYAN_STUDY_EDITOR?.open();
 $("export").onclick=()=>{const blob=new Blob([JSON.stringify({version:1,data:stored={custom,wi,si,whole,show,visited:[...visited],learned:[...learned],completions:[...completions],missionDone:[...missionDone]},highlights,study:window.WENYAN_STUDY_EDITOR?.data()||null},null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="文言拾句-学习备份-"+new Date().toISOString().slice(0,10)+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);};
 $("import").onchange=async e=>{try{const data=JSON.parse(await e.target.files[0].text());if(data.version!==1||!data.data||!Array.isArray(data.data.custom))throw Error("文件格式不正确");if(!confirm("导入将替换当前学习进度与自定义篇目，确认继续？"))return;localStorage.setItem(KEY,JSON.stringify(data.data));if(data.highlights&&typeof data.highlights==="object"&&!Array.isArray(data.highlights))localStorage.setItem(MARK_KEY,JSON.stringify(data.highlights));if(data.study?.version===1&&data.study.words&&data.study.grammar)localStorage.setItem("wenyan-recall-study-v1",JSON.stringify(data.study));location.reload();}catch(err){alert("导入失败："+err.message)}};
 root.querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>{if(!confirm("确定删除这篇自定义文章？"))return;custom.splice(Number(b.dataset.remove),1);wi=Math.min(wi,works().length-1);si=0;save();settings();});
 });
}
$("card").addEventListener("click",e=>{if(e.target.closest(".token"))return;show=!show;render();});
$("card").addEventListener("keydown",e=>{if(e.target!==$("card"))return;if(e.key==="Enter"||e.key===" "){e.preventDefault();show=!show;render();}});
let start=null;
$("card").addEventListener("touchstart",e=>{start={x:e.touches[0].clientX,y:e.touches[0].clientY,t:Date.now()};},{passive:true});
$("card").addEventListener("touchend",e=>{if(!start){return;}const delta=e.changedTouches[0].clientY-start.y,h=Math.abs(e.changedTouches[0].clientX-start.x);if(Math.abs(delta)>65&&Math.abs(delta)>h*1.2){e.preventDefault();move(delta<0?1:-1);}start=null;},{passive:false});
document.addEventListener("keydown",e=>{if($("overlay").hidden&& !whole && !["INPUT","TEXTAREA"].includes(document.activeElement.tagName)){if(e.key==="ArrowDown"){e.preventDefault();move(1)}if(e.key==="ArrowUp"){e.preventDefault();move(-1)}}if(e.key==="Escape")close();});
$("prev").onclick=()=>move(-1);$("next").onclick=()=>move(1);
 $("showTranslation").onclick=()=>{show=!show;save();render()};
 $("missionLaunch").onclick=()=>openMission();
 $("missionLaunchWhole").onclick=()=>openMission();
 for(const id of ["lessonNotes","lessonNotesWhole"]){const button=$(id);if(button)button.onclick=openLessonNotes;}
$("choose").onclick=list;$("mode").onclick=()=>{whole=!whole;save();render();};$("more").onclick=settings;
$("homeTab").onclick=()=>{close();render()};$("libraryTab").onclick=list;$("reviewTab").onclick=review;$("practiceTab").onclick=()=>{location.href="practice.html";};$("settingsTab").onclick=settings;
$("close").onclick=close;$("overlay").onclick=e=>{if(e.target===$("overlay"))close();};
$("hideAll").onclick=()=>{const nodes=$("wholeBody").querySelectorAll(".wholetranslation");let any=[...nodes].some(n=>!n.hidden);nodes.forEach(n=>{n.hidden=any;const button=n.closest(".wholepara").querySelector(".reveal-line");button.textContent=any?"▸ 查看译文":"▾ 收起译文";button.setAttribute("aria-expanded",String(!any));});$("hideAll").textContent=any?"显示译文":"隐藏译文";};
$("chooseHighlights").onclick=()=>chooseHighlights();$("chooseHighlightsWhole").onclick=()=>chooseHighlights();
window.addEventListener("error",e=>console.error("文言拾句运行错误",e.message));
const requestedView=new URLSearchParams(location.search).get("view");
if(requestedView==="library")list();else if(requestedView==="review")review();else render();
window.WENYAN_SITE?.mountAds(document);
})();

