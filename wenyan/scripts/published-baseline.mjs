import assert from "node:assert/strict";

export const songTitles=["岳阳楼记","江城子·乙卯正月二十日夜记梦","念奴娇·赤壁怀古"];
const previousTitles=["咏雪","陈太丘与友期行","王戎不取道旁李","杨氏之子","自相矛盾","守株待兔","郑人买履","刻舟求剑","画蛇添足","穿井得一人","管宁割席","荀巨伯远看友人疾","学弈","两小儿辩日","揠苗助长","伯牙鼓琴","书戴嵩画牛","诫子书","孙权劝学","陋室铭","记承天寺夜游","答谢中书书","爱莲说","卖油翁","杞人忧天","狼","智子疑邻","狐假虎威","鹬蚌相争","三峡","黔之驴","湖心亭看雪","河中石兽","曹刿论战","邹忌讽齐王纳谏","桃花源记","滥竽充数","买椟还珠","朝三暮四","叶公好龙","螳螂捕蝉","愚人食盐","画龙点睛","塞翁失马","三重楼喻","晏子使楚","扁鹊见蔡桓公","口技","核舟记","观潮","出师表"];
export const baselineWorks=works=>works.filter(w=>!songTitles.includes(w.title));
export const hanCount=works=>works.reduce((n,w)=>n+w.lines.reduce((m,l)=>m+(l[0].match(/\p{Script=Han}/gu)||[]).length,0),0);
export function assertPublishedWorks(works){
 assert.equal(works.length,54,"51 existing lessons plus three requested Song works");
 assert.equal(new Set(works.map(w=>w.title)).size,54,"each published title occurs exactly once");
 assert.deepEqual(Array.from(baselineWorks(works),w=>w.title),previousTitles,"preserve all previous titles and their order");
 for(const title of songTitles)assert(works.some(w=>w.title===title),"requested work missing: "+title);
 assert.equal(baselineWorks(works).reduce((n,w)=>n+w.lines.length,0),320,"existing translated segments preserved");
 assert.equal(hanCount(baselineWorks(works)),6446,"existing body character positions preserved");
}
