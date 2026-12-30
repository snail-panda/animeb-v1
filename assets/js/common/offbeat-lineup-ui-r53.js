/* OFFBEAT Anime Home R95 — main-season grouping and performance history.
 * Uses R52 published weekly snapshots and the existing R3 poster and modal DOM.
 * Genre owns the hidden attribute; performance filtering uses a separate class.
 */
(() => {
'use strict';
const engine=window.OFFBEAT_LINEUP_DATA_R52;
const grid=document.getElementById('obLineupGridR3');
if(!engine || !grid)return;
const parent=grid.parentElement;
const seasonalRoot=document.getElementById('obSeasonExperienceR3');
if(!parent||!seasonalRoot)return;
const KEY='offbeat-lineup-r95-2026-fall';
const state={order:'fixed',show:true,week:0,group:'all',form:'all'};
try{const saved=JSON.parse(localStorage.getItem(KEY)||'{}');
 if(saved.order==='grouped')state.order='grouped';
 if(typeof saved.show==='boolean')state.show=saved.show;
 if(Number.isInteger(saved.week)&&saved.week>=1&&saved.week<=12)state.week=saved.week;
 if(engine.groups.includes(saved.group))state.group=saved.group;
 if(engine.tags.includes(saved.form))state.form=saved.form;
}catch(_){}
const ui=document.createElement('div');ui.className='ob-r53-controls';ui.id='obLineupControlsR53';ui.hidden=true;
const weekWrap=document.createElement('label');weekWrap.className='ob-r53-week-wrap';
const weekText=document.createElement('span');weekText.className='ob-r53-caption';
const weekSelect=document.createElement('select');weekSelect.id='obR53LineupWeek';weekSelect.setAttribute('aria-label','Lineup week');
weekWrap.append(weekText,weekSelect);
const orderWrap=document.createElement('div');orderWrap.className='ob-r53-control-group';
const orderText=document.createElement('span');orderText.className='ob-r53-caption';
const fixed=document.createElement('button');fixed.type='button';fixed.dataset.r53Order='fixed';
const grouped=document.createElement('button');grouped.type='button';grouped.dataset.r53Order='grouped';
orderWrap.append(orderText,fixed,grouped);
const viewWrap=document.createElement('div');viewWrap.className='ob-r53-control-group';
const viewText=document.createElement('span');viewText.className='ob-r53-caption';
const on=document.createElement('button');on.type='button';on.dataset.r53Show='true';
const off=document.createElement('button');off.type='button';off.dataset.r53Show='false';
viewWrap.append(viewText,on,off);
const groupNames={leading:['Leading Titles','トップランナー'],contenders:['Contenders','有力作品'],chasing:['Chasing Pack','追走集団'],struggling:['Struggling Titles','苦戦中'],lower:['Lower Tier','下位グループ'],unrated:['No Rating Recorded','評価記録なし'],dropped:['Dropped','ドロップ'],halted:['Season Halted','シーズン中断']};
const tagNames={'in-form':['In Form','好調'],rising:['Rising','上昇傾向'],cooling:['Cooling Down','下降傾向'],consistent:['Consistent','安定'],volatile:['Volatile','浮き沈みが大きい'],breakthrough:['Seeking a Breakthrough','突破口を模索中'],winner:['Weekly Winner','週間1位経験']};
function makeFilter(id){const wrap=document.createElement('label');wrap.className='ob-r53-week-wrap';const caption=document.createElement('span');caption.className='ob-r53-caption';const select=document.createElement('select');select.id=id;wrap.append(caption,select);return {wrap,caption,select};}
const groupFilter=makeFilter('obR95Group'),formFilter=makeFilter('obR95Form');
const rankNote=document.createElement('p');rankNote.className='ob-r95-rank-note';
ui.append(weekWrap,orderWrap,viewWrap,groupFilter.wrap,formFilter.wrap,rankNote);
const headings=new Map();
for(const group of engine.groups){const h=document.createElement('h4');h.className='ob-r95-group-head';headings.set(group,h);}
const empty=document.createElement('div');empty.className='ob-r95-no-results';empty.hidden=true;
const expand=document.getElementById('obLineupExpandR3');
const overlay=document.getElementById('obSeasonOverlayR3');
const panel=document.createElement('section');panel.className='ob-r95-performance';panel.hidden=true;overlay?.querySelector('.ob-season-dialog-r3')?.append(panel);
function node(tag,cl,text){const x=document.createElement(tag);if(cl)x.className=cl;if(text!=null)x.textContent=text;return x;}
function groupLabel(g){return l(groupNames[g]?.[1]||g,groupNames[g]?.[0]||g);}
function tagLabel(t){return l(tagNames[t]?.[1]||t,tagNames[t]?.[0]||t);}
function filterOptions(control,values,labels,caption,all,selected){control.caption.textContent=caption;control.select.setAttribute('aria-label',caption);const opts=[new Option(all,'all'),...values.map(v=>new Option(labels(v),v))];control.select.replaceChildren(...opts);control.select.value=selected;}
let stats=new Map();
function currentWeek(){return state.week||season?.weeks.at(-1)||0;}
function numeric(v,d=1){return v==null?'—':v.toFixed(d);}
// Display native weekly WRP here only. The R52 engine and grouping thresholds stay on ×10.
function wrpText(v){
 if(!Number.isFinite(v))return '—';
 const magnitude=Math.round((Math.abs(v)+1e-10)*100)/100;
 return (v<0&&magnitude!==0?'-':'')+magnitude.toFixed(2);
}
function nativeWRP(v){return v==null?'—':wrpText(v/10);}
function signedWRP(v){const text=nativeWRP(v);return v>0&&text!=='0.00'?'+'+text:text;}
function weekName(w){return 'W'+String(w).padStart(2,'0');}

const info=document.createElement('p');info.className='ob-r53-readout';info.id='obLineupReadoutR53';info.hidden=true;
// Place controls under the existing genre bar (regardless of which script mounts first).
grid.before(ui);grid.after(info);
function positionControls(){
 const genre=document.getElementById('obLiveLineupExploreR4');
 if(genre&&genre.parentElement===parent&&genre.nextElementSibling!==ui)genre.after(ui);
}
new MutationObserver(positionControls).observe(parent,{childList:true});
positionControls();
function locale(){return seasonalRoot.lang==='ja'?'ja':'en';}
function l(ja,en){return locale()==='ja'?ja:en;}
let season=null,byWeek=new Map(),masterOrder=new Map(),busy=false,renderQueued=false;
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch(_){}}
function translate(){
 weekText.textContent=l('週','WEEK');orderText.textContent=l('並び順','ORDER');viewText.textContent=l('状態表示','STATUS');
 fixed.textContent=l('元の順','Fixed');grouped.textContent=l('グループ順','Grouped');
 on.textContent='ON';off.textContent='OFF';
 rankNote.textContent=l('順位バッジは選択週の順位を表示しています。',"Rank badges show the selected week's rankings.");rankNote.hidden=!state.show;
 for(const [b,active] of [[fixed,state.order==='fixed'],[grouped,state.order==='grouped'],[on,state.show],[off,!state.show]]){
  b.setAttribute('aria-pressed',String(active));
 }
 weekSelect.setAttribute('aria-label',l('ラインナップの対象週','Lineup snapshot week'));
 if(season){weekSelect.options[0].textContent=l('最新','Latest')+' · '+weekName(season.weeks.at(-1));}
 filterOptions(groupFilter,engine.groups,groupLabel,l('グループ','GROUP'),l('すべて','All groups'),state.group);
 filterOptions(formFilter,engine.tags,tagLabel,l('傾向・特徴','FORM'),l('すべて','All forms'),state.form);
}
function cardList(){return Array.from(grid.children).filter(v=>v.classList.contains('ob-lineup-item'));}
function effectiveRec(kv,snap){return snap?.records?.[kv]||null;}
function classFor(rec){
 if(!rec)return 'none';
 if(rec.droppedAfterWeek!=null && rec.droppedAfterWeek<=currentWeek())return 'dropped';
 if(rec.broadcast?.status==='season_halted')return 'halted';
 if(rec.broadcast?.status==='no_air')return 'no-air';
 if(Number.isFinite(rec.rank))return rec.rank<=10?'top10':'ranked';
 return 'unrated';
}
function orderKey(b){
 const k=b.dataset.obLineupKv||'',a=stats.get(k);
 return [engine.groups.indexOf(a?.group),-(a?.mean??-1),masterOrder.get(k)??999];
}
function matches(b){const a=stats.get(b.dataset.obLineupKv);return (state.group==='all'||a?.group===state.group)&&(state.form==='all'||a?.features.includes(state.form));}
function filteredView(){return state.order==='grouped'||state.group!=='all'||state.form!=='all';}
function genreSelect(){return document.getElementById('obLiveGenreR4');}
function setExpanded(open){
 grid.classList.toggle('is-expanded',open);
 if(!expand)return;
 expand.hidden=false;
 expand.setAttribute('aria-expanded',String(open));
 if(open){const caption=l('閉じる','Show less');if(expand.textContent!==caption)expand.textContent=caption;}
 else{
  const n=masterOrder.size,parts=l(['全','作品を見る'],['View all ',' titles']);
  const caption=parts[0]+n+parts[1];
  if(expand.textContent!==caption||!expand.querySelector('.ob-r4-accent-number'))expand.replaceChildren(document.createTextNode(parts[0]),node('strong','ob-r4-accent-number',String(n)),document.createTextNode(parts[1]));
 }
}
function closeLineup(){
 state.order='fixed';state.group='all';state.form='all';
 const genre=genreSelect();
 if(genre&&genre.value!=='all'){genre.value='all';genre.dispatchEvent(new Event('change',{bubbles:true}));}
 save();setExpanded(false);render();
 // Once the tall grid collapses, return to its own heading, below the sticky mast.
 requestAnimationFrame(()=>{
  const head=document.getElementById('obLineupTitleR3')?.closest('.ob-study-head');
  if(!head||grid.classList.contains('is-expanded'))return;
  const rect=document.getElementById('greenNav')?.getBoundingClientRect();
  const offset=rect&&rect.bottom>0&&rect.top<innerHeight?rect.bottom:0;
  const top=head.getBoundingClientRect().top;
  if(top<offset+10||top>innerHeight-80)window.scrollTo({top:Math.max(0,scrollY+top-offset-10),behavior:'instant'});
 });
}
function updateGroupCounts(){
 const cards=cardList(), counts=new Map();let shown=0;
 for(const b of cards)if(!b.hidden&&!b.classList.contains('ob-r95-filtered')){const group=stats.get(b.dataset.obLineupKv)?.group;counts.set(group,(counts.get(group)||0)+1);shown++;}
 for(const [g,h] of headings){const n=counts.get(g)||0;h.hidden=!n;const name=groupLabel(g),range={leading:'85–100',contenders:'80–<85',chasing:'74–<80',struggling:'70–<74',lower:'<70'}[g],count=(range?range+' · ':'')+l(`${n}作品`,`${n} ${n===1?'title':'titles'}`);const label=node('span','',name),detail=node('span','ob-r95-group-count',count);if(h.textContent!==name+count)h.replaceChildren(label,detail);}
 empty.textContent=l('条件に一致する作品がありません。','No titles match these filters.');empty.hidden=shown!==0;
}
function applyCard(b,snap){
 const kv=b.dataset.obLineupKv||'',rec=effectiveRec(kv,snap);
 b.classList.remove('ob-r53-top10','ob-r53-ranked','ob-r53-dropped','ob-r53-no-air','ob-r53-halted','ob-r53-status-off');
 b.querySelectorAll(':scope > .ob-r53-mark').forEach(n=>n.remove());
 const base=b.querySelector('img')?.alt||b.getAttribute('aria-label')||'';
 const type=classFor(rec);
 if(!state.show){b.classList.add('ob-r53-status-off');b.title=base;return;}
 if(type==='dropped'){
  b.classList.add('ob-r53-dropped');
  const mark=document.createElement('span');mark.className='ob-r53-mark ob-r53-x';mark.textContent='×';mark.setAttribute('aria-hidden','true');b.append(mark);
  b.title=`${base} · ${l('W'+String(rec.droppedAfterWeek).padStart(2,'0')+'にドロップを決定','Dropped after W'+String(rec.droppedAfterWeek).padStart(2,'0'))}`;
 }else if(type==='no-air'||type==='halted'){
  b.classList.add(type==='no-air'?'ob-r53-no-air':'ob-r53-halted');
  const mark=document.createElement('span');mark.className='ob-r53-mark ob-r53-flag';mark.textContent=type==='no-air'?'PAUSE':'HALT';mark.setAttribute('aria-hidden','true');b.append(mark);
  b.title=base+' · '+(type==='no-air'?l('今週放送なし','No air this week'):l('シーズン中断','Season halted'));
 }else if(type==='top10'||type==='ranked'){
  b.classList.add(type==='top10'?'ob-r53-top10':'ob-r53-ranked');
  const mark=document.createElement('span');mark.className='ob-r53-mark ob-r53-rank';const pound=document.createElement('span');pound.className='ob-r53-pound';pound.textContent='#';mark.append(pound,String(rec.rank));mark.setAttribute('aria-hidden','true');b.append(mark);
  b.title=base+' · W'+String(currentWeek()).padStart(2,'0')+' #'+rec.rank;
 }else b.title=base;
}
function updateInfo(snap){
 if(!snap){info.hidden=true;return;}
 const ranked=Object.values(snap.records).filter(x=>x.rank!=null).length;
 const drops=Object.values(snap.records).filter(x=>x.droppedAfterWeek!=null && x.droppedAfterWeek<=currentWeek()).length;
 const noAir=Number(snap.status?.noAir)||0;
 const known=Object.values(snap.records).filter(x=>x.broadcast?.status==='no_air').length;
 const unavailable=noAir>known;
 const text=l(`W${String(currentWeek()).padStart(2,'0')} · 評価記録 ${ranked}作品 · ドロップ決定済み ${drops}作品`,
             `W${String(currentWeek()).padStart(2,'0')} · ${ranked} ranked · ${drops} dropped (decisions included)`);
 let tail='';
 if(Number.isInteger(snap.status?.droppedTotal)&&snap.status.droppedTotal!==drops)tail+=l(` · 公式ドロップ累計 ${snap.status.droppedTotal}作品（確認済み ${drops}）`,` · ${snap.status.droppedTotal} total drops (${drops} identified)`);
 if(unavailable) tail+=l(` · 放送なし ${noAir}作品（作品別情報未登録）`,` · ${noAir} no-air titles (identities not yet registered)`);
 const mode=state.order==='grouped'||state.group!=='all'||state.form!=='all'?l(' · 本戦の平均WRPで分類（予選除外）',' · Groups by main-season average WRP (PRELIM excluded)'):'';
 if(season.missingWeeks?.length||season.weeks.filter(w=>w<=currentWeek()).length<currentWeek()||season.snapshots.some(s=>s.week<=currentWeek()&&!s.hasFullRankingReference))tail+=l(' · 一部の週のデータが不足しています',' · Some weekly data is incomplete');
 // Only the readout's week and counts use the more legible numeral face.
 const readout=text+tail+mode;
 const parts=readout.split(/(W\d{2}|\d+)/g);
 info.replaceChildren(...parts.filter(Boolean).map(part=>
  /^(?:W\d{2}|\d+)$/.test(part)?node('span','ob-r95-readout-number',part):document.createTextNode(part)));
 info.hidden=false;
}
function render(){
 positionControls();
 if(!season||busy)return;
 const snap=byWeek.get(currentWeek());
 if(!snap)return;
 const cards=cardList();
 if(cards.length!==masterOrder.size)return; // waiting for R3's asynchronous re-render
 busy=true;
 try{
  // Never derive card identity from its position: KV is added by R52.
  if(cards.some(b=>!masterOrder.has(b.dataset.obLineupKv)))throw Error('A poster is missing its master KV');
  stats=new Map(season.keys.map(k=>[k,engine.analyze(season.histories[k],currentWeek())]));
  const sorted=cards.slice().sort((a,b)=>{
   if(state.order==='fixed')return masterOrder.get(a.dataset.obLineupKv)-masterOrder.get(b.dataset.obLineupKv);
   const ak=orderKey(a),bk=orderKey(b);
   for(let i=0;i<ak.length;i++)if(ak[i]!==bk[i])return ak[i]-bk[i];
   return 0;
  });
  const expanded=grid.classList.contains('is-expanded')||filteredView()||(genreSelect()?.value||'all')!=='all';
  const desired=[];
  if(state.order==='grouped'){
   for(const g of engine.groups){const members=sorted.filter(b=>stats.get(b.dataset.obLineupKv)?.group===g);if(members.length)desired.push(headings.get(g),...members);}
  }else desired.push(...sorted);
  desired.push(empty);
  setExpanded(expanded);
  grid.classList.toggle('ob-r95-grouped',state.order==='grouped');
  const children=[...grid.children];
  if(desired.length!==children.length||desired.some((v,i)=>v!==children[i])){
   for(const h of headings.values())if(h.parentElement===grid&&!desired.includes(h))h.remove();
   grid.append(...desired);
  }
  for(const b of sorted){b.classList.toggle('ob-r95-filtered',!matches(b));applyCard(b,snap);}
  translate();updateInfo(snap);updateGroupCounts();renderPerformance();
 }catch(error){console.warn('OFFBEAT R53 lineup controls disabled to protect original layout:',error);ui.hidden=true;info.hidden=true;}
 finally{busy=false;}
}
function schedule(){if(renderQueued)return;renderQueued=true;queueMicrotask(()=>{renderQueued=false;render();});}
const observer=new MutationObserver(mutations=>{if(busy)return; if(mutations.some(m=>m.type==='childList'))schedule();});
observer.observe(grid,{childList:true});
const visibilityObserver=new MutationObserver(m=>{if(m.some(x=>x.target.classList.contains('ob-lineup-item')))updateGroupCounts();});
visibilityObserver.observe(grid,{subtree:true,attributes:true,attributeFilter:['hidden']});
const localeObserver=new MutationObserver(()=>schedule());
localeObserver.observe(seasonalRoot,{attributes:true,attributeFilter:['lang']});
function change(fn){fn();save();render();}
fixed.addEventListener('click',()=>change(()=>state.order='fixed'));
grouped.addEventListener('click',()=>change(()=>state.order='grouped'));
// R3 still owns the fallback toggle before the published data is ready.
// Once ready, intercept the button once so R3 cannot toggle it a second time.
expand?.addEventListener('click',event=>{
 if(!season||ui.hidden||cardList().length!==masterOrder.size)return;
 event.preventDefault();event.stopImmediatePropagation();
 if(grid.classList.contains('is-expanded'))closeLineup();
 else{setExpanded(true);render();}
},true);
// The existing genre service expands its grid and owns the hidden attributes.
// Synchronize the caption and allow the same close path for that filter too.
parent.addEventListener('change',event=>{if(event.target===genreSelect())render();});
on.addEventListener('click',()=>change(()=>state.show=true));
off.addEventListener('click',()=>change(()=>state.show=false));
weekSelect.addEventListener('change',()=>change(()=>state.week=Number(weekSelect.value)));
groupFilter.select.addEventListener('change',()=>change(()=>state.group=groupFilter.select.value));
formFilter.select.addEventListener('change',()=>change(()=>state.form=formFilter.select.value));
if(overlay)new MutationObserver(()=>renderPerformance()).observe(overlay,{attributes:true,attributeFilter:['hidden','lang','data-ob-lineup-kv']});
function chart(a,kind){
 const score=kind==='score',label=score?l('週間WRP','Weekly WRP'):l('週間順位','Weekly rank');
 const box=node('div','ob-r95-chart');box.append(node('h5','',label));
 const NS='http://www.w3.org/2000/svg',svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 320 126');svg.setAttribute('role','img');svg.setAttribute('aria-label',label);
 function draw(tag,attrs,text){const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text!=null)e.textContent=text;svg.append(e);return e;}
 const top=12,bottom=96,left=26,right=306, maxRank=Math.max(2,...a.records.map(r=>r.participantCount||r.rank||0));
 const x=w=>left+(right-left)*(w-1)/11;
 const scoreMax=Math.max(10,Math.ceil(Math.max(0,...a.records.map(r=>Number.isFinite(r.wrp_score)?r.wrp_score:0))));
 const y=v=>score?bottom-(bottom-top)*v/scoreMax:top+(bottom-top)*(v-1)/(maxRank-1);
 const ticks=score?(scoreMax>10?[scoreMax,8,6,4,2,0]:[10,7.5,5,2.5,0]):[1,Math.round((maxRank+1)/2),maxRank];
 for(const t of [...new Set(ticks)]){draw('line',{x1:left,x2:right,y1:y(t),y2:y(t),class:'ob-r95-gridline'});draw('text',{x:left-5,y:y(t)+3,'text-anchor':'end',class:'ob-r95-chart-label'},t);}
 for(let w=1;w<=12;w++)draw('text',{x:x(w),y:110,'text-anchor':'middle',class:'ob-r95-chart-label'},String(w).padStart(2,'0'));
 let last=null;
 for(const r of a.records){const v=score?(Number.isFinite(r.wrp_score)?r.wrp_score:null):r.rank;if(v==null){last=null;continue;}const next={w:r.week,v};if(last&&last.w+1===next.w)draw('line',{x1:x(last.w),y1:y(last.v),x2:x(next.w),y2:y(next.v),class:'ob-r95-series'});const dot=draw('circle',{cx:x(next.w),cy:y(next.v),r:3,class:'ob-r95-point'});const title=document.createElementNS(NS,'title');title.textContent=weekName(r.week)+' · '+(score?wrpText(v):'#'+v+(r.participantCount?' / '+r.participantCount:''));dot.append(title);last=next;}
 box.append(svg);return box;
}
function renderPerformance(){
 if(!overlay||overlay.hidden||!season)return;
 const a=stats.get(overlay.dataset.obLineupKv);if(!a){panel.hidden=true;return;}
 panel.replaceChildren();panel.hidden=false;
 const header=node('div','ob-r95-performance-head');header.append(node('h4','',l('今期の成績','Season Performance')),node('span','',l('本戦 W01〜','Main season W01–')+weekName(currentWeek())));panel.append(header);
 const w=String(currentWeek()).padStart(2,'0');
 panel.append(node('div','ob-r95-scale-note',l('WRP（Weekly Ranking Points）＝週間ランキングポイント。原則10点満点（最大11点）。','WRP = Weekly Ranking Points. Normally out of 10 (maximum 11).')));
 const summary=node('div','ob-r95-summary');
 const ex=engine.extremes(a.records);
 const metrics=[
  [l('平均WRP','Average WRP'),nativeWRP(a.mean),a.mean==null?null:'×10: '+numeric(a.mean,2)],
  [l('最高WRP','Highest WRP'),wrpText(ex.highestWRP)],
  [l('最低WRP','Lowest WRP'),wrpText(ex.lowestWRP)],
  [l(`第${w}週の順位`,`Week ${w} Rank`),a.current?.rank==null?'—':'#'+a.current.rank+(a.current.participantCount?' / '+a.current.participantCount:'')],
  [l('最高順位','Best Rank'),ex.bestRank==null?'—':'#'+ex.bestRank],
  [l('最低順位','Worst Rank'),ex.worstRank==null?'—':'#'+ex.worstRank],
  [l('TOP 3入り回数','Top 3 Finishes'),String(a.top3)],
  [l('直近2回の平均WRP','Last 2 WRP Avg.'),nativeWRP(a.recent)],
  [l('直近の平均WRPの変化','Recent Avg. WRP Change'),signedWRP(a.change)]
 ];
 for(const [name,value,converted] of metrics){
  const metric=node('div','ob-r95-metric');metric.append(node('span','',name),node('strong','',value));
  if(converted)metric.append(node('span','ob-r95-converted',converted));
  summary.append(metric);
 }  const validRanks = Array.isArray(a.records) ? a.records.filter(r => Number.isInteger(r?.rank) && r.rank > 0) : [];
  const averageRank = validRanks.length ? validRanks.reduce((sum,r) => sum + r.rank, 0) / validRanks.length : null;
  const rankMetric = node('div','ob-r95-metric');
  rankMetric.append(node('span','',l('平均順位','Average Rank')),node('strong','',averageRank == null ? '—' : l(averageRank.toFixed(1) + '位',averageRank.toFixed(1))));
  summary.append(rankMetric);
  panel.append(summary);
 const badges=node('div','ob-r95-tags');badges.append(node('span','ob-r95-tag ob-r95-primary',groupLabel(a.group)));for(const t of a.features)badges.append(node('span','ob-r95-tag',tagLabel(t)));panel.append(badges);
 if(a.current?.rank==null&&a.current?.droppedAfterWeek==null&&!a.current?.broadcast)panel.append(node('div','ob-r95-detail-note',l('選択週の評価・個別の放送状況は未記録。過去の評価に基づく分類です。','Selected week has no rating or title-specific broadcast record. Group is based on earlier ratings.')));
 panel.append(node('div','ob-r95-detail-note',l(`本戦で${a.n}回評価（予選を除く）`,`${a.n} main-season ${a.n===1?'rating':'ratings'} (PRELIM excluded)`)));
 if(a.comparison!=null)panel.append(node('div','ob-r95-detail-note',l('相対順位の変化：','Relative rank change: ')+(a.comparison>0?'+':'')+numeric(a.comparison*100)+' '+l('ポイント','pp')));
 const help=node('details','ob-r95-metric-help');help.append(node('summary','',l('成績データの見方','About These Numbers')));
 const notes=node('dl','ob-r95-metric-definitions');
 for(const [term,definition] of [
  [l('平均WRP','Average WRP'),l('選択週までの本戦で、評価記録がある回のWRPの平均。予選や未評価の回は含みません。','Mean WRP of all rated main-season rounds through the selected week. PRELIM and unrated rounds are excluded.')],
  [l('最高・最低WRP','Highest / Lowest WRP'),l('選択週までの本戦で記録されたWRPの最高値・最低値。未評価の週は含みません。','Highest and lowest recorded main-season WRP through the selected week. Unrated weeks are excluded.')],
  [l('最高・最低順位','Best / Worst Rank'),l('選択週までの本戦で記録された順位の最上位・最下位。順位未記録の週は含みません。','Best and worst recorded main-season ranks through the selected week. Unranked weeks are excluded.')],
     [l('平均順位','Average Rank'),l('選択週までの本戦で順位が記録された回だけの単純平均。予選・順位未記録の週は含みません。','Arithmetic mean of recorded main-season ranks through the selected week. PRELIM and unranked weeks are excluded.')],
   [l('選択週の順位・評価数','Week rank / field'),l('第'+w+'週の順位と、その週のランキング評価作品数。順位の記録がなければ「—」を表示します。','Rank in Week '+w+' and the number of titles ranked that week. A dash means no rank was recorded.')],
  [l('直近2回の平均WRP','Last 2 WRP Avg.'),l('最後に評価した2回分のWRPの平均。放送休止などで評価がなかった週は数えません。','Mean WRP of the two most recent rated rounds, skipping weeks without a rating.')],
  [l('直近の平均WRPの変化','Recent Avg. WRP Change'),l('直近2回の平均WRPから、その前の2回の平均WRPを引いた値。算出には4回分の評価が必要です。','The latest two-rated-round mean minus the previous two-rated-round mean. At least four ratings are required.')],
  [l('相対順位の変化','Relative rank change'),l('各週の評価作品数を考慮した順位の位置（1位＝100％、最下位＝0％）。直近2回とその前の2回の平均位置の差をパーセントポイントで示します。算出に必要な順位・評価数がそろった場合のみ表示します。','Rank position adjusted for the size of the weekly field (first = 100%, last = 0%). The change is the difference between the latest two and previous two rated-round mean positions, in percentage points (pp), shown only when enough ranking data is available.')],
  [l('グループ分類とシーズン総合評価','Groups and final season score'),l('ラインナップの成績グループは平均WRPを10倍した数値を基準に分類します。この換算値は別途算出する正式なシーズン総合評価とは異なります。','Lineup score groups use the average WRP multiplied by 10. This converted average is not the final season ranking score, which is calculated separately.')]
 ]){notes.append(node('dt','',term),node('dd','',definition));}
 help.append(notes);panel.append(help);
 if(a.n){const charts=node('div','ob-r95-charts');charts.append(chart(a,'score'),chart(a,'rank'));panel.append(charts);}
 const table=node('table','ob-r95-history');const thead=node('thead'),hr=node('tr');for(const name of [l('週','Week'),l('順位 / 評価数','Rank / field'),'WRP',l('状態','Status')])hr.append(node('th','',name));thead.append(hr);table.append(thead);const tbody=node('tbody');
 for(let w=1;w<=currentWeek();w++){const r=a.records.find(x=>x.week===w),tr=node('tr');const status=!r?l('データなし','Data missing'):r.dropDecidedThisWeek?l('ドロップ決定','Drop decided'):r.droppedAfterWeek!=null?l('ドロップ','Dropped'):r.broadcast?.status==='no_air'?l('放送なし','No air'):r.broadcast?.status==='season_halted'?l('中断','Halted'):r.rank!=null?l('評価済み','Rated'):l('評価記録なし','No rating recorded');const rankClass=engine.extremeClass(r?.rank,ex.bestRank,ex.worstRank),scoreClass=engine.extremeClass(r?.wrp_score,ex.highestWRP,ex.lowestWRP);tr.append(node('td','',weekName(w)),node('td',rankClass,r?.rank!=null?'#'+r.rank+(r.participantCount?' / '+r.participantCount:''):'—'),node('td',r?.rank!=null?scoreClass:'',wrpText(r?.wrp_score)),node('td','',status));tbody.append(tr);}table.append(tbody);panel.append(table);
 engine.renderPeriodDetails?.(panel,season.periods,season.histories[overlay.dataset.obLineupKv],currentWeek(),overlay.lang==='ja');
}

translate();
engine.loadPublishedSeason({year:2026,season:'Fall'}).then(result=>{
 if(!result.weeks?.length||result.keys.length!==34)throw Error('Incomplete published lineup data');
 season=result;byWeek=new Map(result.snapshots.map(s=>[s.week,s]));
 masterOrder=new Map(result.keys.map((k,i)=>[k,i]));
 if(state.week&&!byWeek.has(state.week))state.week=0;
 weekSelect.replaceChildren(new Option('Latest','0'),...result.weeks.map(w=>new Option('W'+String(w).padStart(2,'0'),String(w))));
 weekSelect.value=String(state.week);
 save();ui.hidden=false;render();
 if(result.warnings.length)console.warn('OFFBEAT R53 snapshot data warnings:',result.warnings);
}).catch(err=>{console.warn('OFFBEAT R53 disabled; original 34-poster lineup remains intact.',err);ui.hidden=true;info.hidden=true;});
})();
