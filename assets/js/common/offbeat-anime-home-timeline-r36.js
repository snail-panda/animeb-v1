/* OFFBEAT R36 — move the EXISTING milestones legend to the R35 Week Peek row.
   No clone, no changed text, no new events, no mutations to timeline data. */
(()=>{'use strict';
  const root=document.querySelector('#anime-top.anime09');
  if(!root)return;
  let queued=false;
  function place(){
    queued=false;
    const dash=root.querySelector('.n-season-dashboard.ob-r35-ready');
    const row=dash?.querySelector('#obR35PeekRow');
    const button=row?.querySelector('#obLivePeekToggleR3');
    const foot=dash?.querySelector('#obLivePhaseFootR3');
    const legend=dash?.querySelector('.ob-live-stage-legend');
    // R35 must be ready and all originals intact. Otherwise leave R35 alone.
    if(!dash||!row||!button||!foot||!legend)return;
    if(legend.parentElement!==row)row.append(legend);
    dash.classList.add('ob-r36-legend-moved');
  }
  function schedule(){
    if(queued)return;
    queued=true;requestAnimationFrame(place);
  }
  function init(){
    // Covers R35's async published-checkpoint build and season re-renders.
    // Only child additions/removals, not attribute/style tweaks, are watched.
    new MutationObserver(schedule).observe(root,{childList:true,subtree:true});
    place();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();

/* OFFBEAT Anime Top FINAL R2 — presentation only.
   Week 12 must actually be published for the displayed season; the stamp is
   limited to the current season. No fantasy scoring or ranking data changes. */
(()=>{
  'use strict';
  const root=document.querySelector('#anime-top.anime09');
  if(!root || root.dataset.obFinalVisualR2) return;
  root.dataset.obFinalVisualR2='ready';
  const season=root.querySelector('.n-season');
  if(!season) return;
  const $=s=>season.querySelector(s);
  const seasons={winter:'WINTER',spring:'SPRING',summer:'SUMMER',fall:'FALL','\u51ac':'WINTER','\u6625':'SPRING','\u590f':'SUMMER','\u79cb':'FALL'};
  let queued=false;
  const language=()=>{try{return localStorage.getItem('animeb-weekly-lang')==='ja'?'ja':'en';}catch{return root.lang==='ja'?'ja':'en';}};
  function setText(node,value){if(node.textContent!==value)node.textContent=value;}
  function update(){
    queued=false;
    const year=$('.n-season-name h2 b')?.textContent.trim();
    const name=seasons[$('.n-season-name h2 em')?.textContent.trim().toLowerCase()];
    const nav=$('.n-weeks');
    const number=$('#obLiveCurrentMarkerR3 .ob-live-current-number');
    const finalLink=nav?.querySelector('a.n-milestone-final[href]');
    const link=finalLink?.getAttribute('href')||'';
    const match=link.match(/(?:^|\/)ranking\/(\d{4})\/(winter|spring|summer|fall)\/week12\/index\.html(?:[?#].*)?$/i);
    const complete=!!(name&&match&&year===match[1]&&name===match[2].toUpperCase()&&
      /^WEEK\s+12\s*\/\s*12$/i.test(number?.textContent.trim()||''));
    const current=complete&&finalLink.classList.contains('n-now')&&!season.classList.contains('ob-r16-history');
    season.classList.toggle('ob-final-complete-r2',complete);
    season.classList.toggle('ob-final-current-r2',current);
    if(number){
      const accent=number.querySelector('.ob-final-week-value-r2');
      if(complete&&!accent){
        const m=number.textContent.match(/^(WEEK\s+)(12)(\s*\/\s*12)$/i);
        if(m){
          const span=document.createElement('span');span.className='ob-final-week-value-r2';span.textContent=m[2];
          number.replaceChildren(document.createTextNode(m[1]),span,document.createTextNode(m[3]));
        }
      }else if(!complete&&accent){
        accent.replaceWith(document.createTextNode(accent.textContent));
      }
    }
    const original=$('.n-season-progress .n-progress-intro');
    let label=$('.ob-final-progress-label-r2');
    if(complete&&original){
      if(!label){label=document.createElement('span');label.className='ob-final-progress-label-r2';original.after(label);}
      setText(label,language()==='ja'?'\u30b7\u30fc\u30ba\u30f3\u5b8c\u4e86':'SEASON COMPLETE');
    }else if(label){label.remove();}
    const lockup=$('.ob-live-sow-strip .ob-sow-lockup-r26');
    let stamp=$('.ob-final-round-stamp-r2');
    if(current&&lockup){
      if(!stamp){
        stamp=document.createElement('span');stamp.className='ob-final-round-stamp-r2';
        const edition=document.createElement('small'), title=document.createElement('strong');
        title.textContent='FINAL ROUND';stamp.append(edition,title);lockup.append(stamp);
      }
      setText(stamp.querySelector('small'),name+' '+year);
    }else if(stamp){stamp.remove();}
  }
  function schedule(){if(!queued){queued=true;requestAnimationFrame(update);}}
  // Coalesce season navigation, async published-data rendering and language changes.
  new MutationObserver(schedule).observe(season,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','href','aria-current']});
  new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:['lang','data-ob-live-lang']});
  window.addEventListener('storage',e=>{if(e.key==='animeb-weekly-lang')schedule();});
  document.addEventListener('click',e=>{if(e.target.closest?.('[data-peek-lang]'))setTimeout(schedule,0);},true);
  schedule();
})();
