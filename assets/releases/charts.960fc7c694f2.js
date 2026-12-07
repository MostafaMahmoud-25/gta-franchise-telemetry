/* Native D3 report. All numerical inputs come from the original CSV bundle. */
window.Dashboard = (() => {
  "use strict";
  const d3 = window.d3, source = window.REPORT_DATA;
  if (!d3 || !source) throw new Error("Report data or D3 did not load. Refresh to retry.");
  const T = source.tables;
  const titles = T.dim_title.map(d => ({...d, release_year:+d.release_year, sort_order:+d.sort_order}));
  const units = T.fact_title_units.map(d => ({...d, units_m:+d.units_m}));
  const regional = T.fact_regional_sales.map(d => ({...d, units_m:+d.units_m}));
  const franchise = T.fact_franchise_milestones.map(d => ({...d, units_m:+d.units_m})).sort((a,b)=>a.date.localeCompare(b.date));
  const milestones = T.fact_gtav_milestones.map(d => ({...d, units_m:+d.units_m})).sort((a,b)=>a.date.localeCompare(b.date));
  const launch = T.fact_launch_metrics.map(d => ({...d, value:+d.value}));
  const C = {pink:'#ff4fa3',cyan:'#2de2e6',violet:'#9b7bff',gold:'#ffb347',green:'#5be37d',blue:'#32b5ff',red:'#ff646d'};
  const regionColors = {EU:C.cyan,JP:C.gold,NA:C.pink,Other:C.violet};
  const motion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const metric = key => launch.find(d=>d.metric_key===key)?.value ?? null;
  const titleUnits = (id,type) => { const rows=units.filter(d=>d.title_id===id && d.source_type===type);return rows.length?d3.sum(rows,d=>d.units_m):null; };
  const latestV = milestones.at(-1).units_m, latestF = franchise.at(-1).units_m;
  const m = (n,d=1) => n==null?'n/a':`${d3.format(`,.${d}f`)(n + 1e-9)}M`;
  const percent = n => n==null?'n/a':d3.format('.1%')(n + 1e-12);
  const measures = {
    'GTA V Latest Units (M)': [latestV,m(latestV,0)],
    'Franchise Latest Units (M)': [latestF,m(latestF,0)],
    'GTA V Share of Franchise %': [latestV/latestF,d3.format('.0%')(latestV/latestF)],
    'VI Day-one Retail ($B)': [metric('vi_day1_retail_usd_m')/1000,`$${(metric('vi_day1_retail_usd_m')/1000).toFixed(2)}B`],
    'VI Pre-release Units (M)': [metric('vi_prerelease_units'),m(metric('vi_prerelease_units'))],
    'V Day-one Revenue ($M)': [metric('v_day1_usd_m'),`$${m(metric('v_day1_usd_m'))}`],
    'V Day-one Units (M)': [metric('v_day1_units'),m(metric('v_day1_units'),2)],
    'VI Week 1 Units (M, est.)': [metric('vi_week1_units'),m(metric('vi_week1_units'))],
    'VI Week 1 PS5 Share %': [metric('vi_week1_ps5_pct')/100,percent(metric('vi_week1_ps5_pct')/100)],
    'VI Week-1 Revenue ($B)': [metric('vi_week1_usd_m')/1000,`$${(metric('vi_week1_usd_m')/1000).toFixed(2)}B`],
    'VI Metacritic Score': [metric('vi_metacritic'),`${metric('vi_metacritic')}/100`],
    'VI Peak Stream Viewers (M)': [metric('vi_peak_stream_viewers')/1e6,m(metric('vi_peak_stream_viewers')/1e6,2)],
    'VI Weekend Units (M)': [metric('vi_weekend_units'),m(metric('vi_weekend_units'))]
  };
  function el(tag,cls,parent,text) {const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;if(parent)parent.appendChild(n);return n;}
  function visual(page,type,title) {return source.pages[page].visuals.find(v=>v.type===type && (!title||v.title.includes(title)));}
  function panel(parent,title,subtitle,cls='') {
    const p=el('article',`viz-panel ${cls}`,parent);el('h3','',p,title);if(subtitle)el('p','viz-subtitle',p,subtitle);return p;
  }
  function fromVisual(parent,v,cls='') {return panel(parent,v.title,v.subtitle,cls);}
  function kpi(parent,label,value,note,color=C.pink,raw=null) {
    const p=el('article','viz-panel kpi',parent);p.style.setProperty('--accent',color);
    el('h3','kpi-label',p,label);const v=el('div','kpi-value',p,value);if(raw!=null)v.dataset.value=raw;
    el('p','kpi-note',p,note);return p;
  }
  function cards(parent,page) {
    const v=visual(page,'cardVisual');const props=v.query.queryState.Data.projections;
    const group=el('div',`kpi-grid kpi-count-${props.length}`,parent);
    const colors=page===0?[C.pink,C.cyan,C.violet,C.gold,C.green]:page===3?[C.pink,C.violet,C.gold,C.green]:[C.green,C.gold,C.violet,C.cyan,C.pink,C.gold,C.blue,C.red];
    const prefix=page===0?'OV Note ':page===3?'V Note ':'Note ';
    props.forEach((p,i)=>{const key=p.field.Measure.Property;const measure=measures[key];if(!measure)throw new Error(`Unmapped measure: ${key}`);kpi(group,p.displayName||p.nativeQueryRef,measure[1],source.notes[prefix+(i+1)]||'',colors[i],measure[0]);});
  }
  let tooltip;
  function tip(selection,format,onClick) {
    if(!tooltip){tooltip=el('div','chart-tooltip',document.body);tooltip.setAttribute('role','tooltip');tooltip.hidden=true;}
    const show=(event,d)=>{tooltip.textContent=format(d);tooltip.hidden=false;const rect=event.currentTarget.getBoundingClientRect();const x=event.clientX||rect.left+rect.width/2,y=event.clientY||rect.top;tooltip.style.left=Math.max(8,Math.min(x+12,innerWidth-tooltip.offsetWidth-12))+'px';tooltip.style.top=Math.max(8,Math.min(y+12,innerHeight-tooltip.offsetHeight-12))+'px';};
    selection.attr('tabindex',0).attr('role',onClick?'button':'img').attr('aria-label',format)
      .on('pointerenter focus',show).on('pointermove',show).on('pointerleave blur',()=>tooltip.hidden=true);
    if(onClick)selection.on('click',(e,d)=>{tooltip.hidden=true;onClick(d,e);}).on('keydown',(e,d)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tooltip.hidden=true;onClick(d,e);}});
  }
  function legend(p,items) {const l=el('div','chart-legend',p);items.forEach(([label,color])=>{const x=el('span','',l);const dot=el('i','',x);dot.style.background=color;x.append(document.createTextNode(label));});}
  function wrapText(selection,width,center=false) {
    selection.each(function(){
      const text=d3.select(this),words=text.text().split(/\s+/),x=text.attr('x')||0;
      text.text(null).attr('dy',null);let line=[],lines=[];
      const measure=text.append('tspan').attr('x',x);
      for(const word of words){line.push(word);measure.text(line.join(' '));if(measure.node().getComputedTextLength()>width && line.length>1){line.pop();lines.push(line.join(' '));line=[word];}}
      if(line.length)lines.push(line.join(' '));measure.remove();
      lines.forEach((value,i)=>text.append('tspan').attr('x',x).attr('dy',i?'1.25em':center?`${-(lines.length-1)*.625+.32}em`:'1.5em').text(value));
    });
  }
  function fitChartLabels(node) {
    const width=+node.dataset.width,height=+node.dataset.height;
    node.setAttribute('viewBox',`0 0 ${width} ${height}`);
    const rendered=Math.max(node.getBoundingClientRect().width,1);
    node.style.setProperty('--chart-label-size',`${14*width/rendered}px`);
    let left=0,top=0,right=width,bottom=height;
    const inverse=node.getScreenCTM()?.inverse();if(!inverse)return;
    node.querySelectorAll('text').forEach(text=>{
      const box=text.getBBox(),matrix=inverse.multiply(text.getScreenCTM());
      for(const [x,y] of [[box.x,box.y],[box.x+box.width,box.y+box.height]]){
        const point=new DOMPoint(x,y).matrixTransform(matrix);
        left=Math.min(left,point.x-14);right=Math.max(right,point.x+14);top=Math.min(top,point.y-14);bottom=Math.max(bottom,point.y+14);
      }
    });
    node.setAttribute('viewBox',`${left} ${top} ${right-left} ${bottom-top}`);
  }
  const chartResize = 'ResizeObserver' in window ? new ResizeObserver(entries=>entries.forEach(entry=>fitChartLabels(entry.target))) : null;
  function svg(p,width,height) {
    const wrap=el('div','chart-scroll',p);
    const s=d3.select(wrap).append('svg').attr('viewBox',`0 0 ${width} ${height}`).attr('data-width',width).attr('data-height',height).attr('role','img').attr('aria-label',p.querySelector('h3').textContent);
    s.style('--chart-label-size',`${14}px`);
    s.append('title').text(p.querySelector('h3').textContent);
    requestAnimationFrame(()=>{if(s.node().isConnected){fitChartLabels(s.node());chartResize?.observe(s.node());}});
    return s;
  }
  const chartRedraws = new WeakMap();
  const panelResize = 'ResizeObserver' in window ? new ResizeObserver(entries=>entries.forEach(({target})=>{
    const state=chartRedraws.get(target),width=target.clientWidth;
    if(state && Math.abs(width-state.width)>2){state.width=width;state.draw();}
  })) : null;
  function responsive(p,draw){
    if(!chartRedraws.has(p))panelResize?.observe(p);
    chartRedraws.set(p,{width:p.clientWidth,draw:()=>{p.querySelectorAll('.chart-scroll').forEach(n=>n.remove());draw();}});
  }
  function chartWidth(p,max){const style=getComputedStyle(p);return Math.max(220,Math.min(max,p.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)));}
  function drawGrid(s,axis,transform) {const g=s.append('g').attr('class','chart-grid').attr('transform',transform).call(axis);g.select('.domain').remove();return g;}
  function lineChart(p,rows,area=false,onSelect=null,selected=null) {
    responsive(p,()=>lineChart(p,rows,area,onSelect,selected));
    const W=chartWidth(p,900),H=440,M={l:46,r:24,t:36,b:rows.length>6||W<500?110:70},w=W-M.l-M.r,h=H-M.t-M.b;
    const s=svg(p,W,H);const g=s.append('g').attr('transform',`translate(${M.l},${M.t})`);
    const x=d3.scalePoint().domain(rows.map(d=>d.date)).range([0,w]).padding(.4), y=d3.scaleLinear().domain(area?[400,500]:[0,250]).range([h,0]);
    drawGrid(g,d3.axisLeft(y).ticks(5).tickSize(-w),'translate(0,0)');
    g.append('g').attr('class','chart-axis').attr('transform',`translate(0,${h})`).call(d3.axisBottom(x).tickSize(0).tickFormat(d=>{const row=rows.find(r=>r.date===d);return area?d3.utcFormat('%B %Y')(new Date(d)):row.period_label;})).selectAll('text').each(function(){if(rows.length>6||W<500)d3.select(this).attr('transform','rotate(-55)').attr('text-anchor','end').attr('dx',-7).attr('dy',12);else d3.select(this).call(wrapText,x.step()*.85);});
    const curve=d3.curveMonotoneX;
    if(area)g.append('path').datum(rows).attr('class','chart-area').attr('fill',C.pink).attr('fill-opacity',.18).attr('d',d3.area().x(d=>x(d.date)).y0(h).y1(d=>y(d.units_m)).curve(curve));
    g.append('path').datum(rows).attr('class','chart-line').attr('fill','none').attr('stroke',C.pink).attr('stroke-width',3).attr('d',d3.line().x(d=>x(d.date)).y(d=>y(d.units_m)).curve(curve));
    const pts=g.selectAll('circle').data(rows).join('circle').attr('cx',d=>x(d.date)).attr('cy',d=>y(d.units_m)).attr('r',d=>selected===d.date?7:4.5).attr('fill',C.cyan).attr('stroke',d=>selected===d.date?'white':'none');
    tip(pts,d=>`${d.period_label}: ${m(d.units_m)} · ${d.qualifier} · ${d.figure_type} · ${d.source}${d.confidence?' · Confidence: '+d.confidence:''}`,onSelect);
    g.selectAll('.point-value').data(rows).join('text').attr('class','point-value').attr('x',d=>x(d.date)).attr('y',d=>y(d.units_m)-14).attr('text-anchor','middle').text(d=>d.units_m);
  }
  function bars(p,rows,{series=['value'],colors=[C.cyan],format=v=>m(v),onSelect=null,selected=null,label=d=>d.label,height=540,left=185}={}) {
    responsive(p,()=>bars(p,rows,{series,colors,format,onSelect,selected,label,height,left}));
    const W=chartWidth(p,780),labelWidth=Math.min(left,W*.42),H=Math.max(330,rows.length*(series.length>1?(W<500?92:62):42)+90),M={l:labelWidth,r:76,t:24,b:60},w=W-M.l-M.r,h=H-M.t-M.b;
    const s=svg(p,W,H);const g=s.append('g').attr('transform',`translate(${M.l},${M.t})`);
    if(!rows.length){g.append('text').attr('x',0).attr('y',40).text('No data for this selection');return;}
    const max=d3.max(rows,d=>d3.max(series,k=>d[k]??0));const x=d3.scaleLinear().domain([0,max||1]).nice().range([0,w]);
    const y=d3.scaleBand().domain(rows.map(label)).range([0,h]).padding(.25),sub=d3.scaleBand().domain(series).range([0,y.bandwidth()]).padding(.1);
    drawGrid(g,d3.axisBottom(x).ticks(4).tickSize(-h).tickFormat(v=>format(v)),`translate(0,${h})`);
    g.append('g').attr('class','chart-axis').call(d3.axisLeft(y).tickSize(0).tickPadding(10)).selectAll('text').call(wrapText,labelWidth-18,true);
    series.forEach((key,i)=>{
      const data=rows.filter(d=>d[key]!=null);
      const rects=g.selectAll(`.bar-${i}`).data(data).join('rect').attr('class',`chart-bar bar-${i}`).attr('x',0).attr('y',d=>y(label(d))+sub(key)).attr('height',sub.bandwidth()).attr('width',d=>x(d[key])).attr('fill',colors[i]);
      tip(rects,d=>`${label(d)} · ${key}: ${format(d[key])}${d.source?' · '+d.source:''}`,onSelect);
      g.selectAll(`.bar-value-${i}`).data(data).join('text').attr('class','bar-value').attr('x',d=>x(d[key])+7).attr('y',d=>y(label(d))+sub(key)+sub.bandwidth()/2+4).text(d=>format(d[key]));
    });
  }
  function pie(p,rows,{donut=false,colors,onSelect=null}={}) {
    responsive(p,()=>{p.querySelector('.chart-legend')?.remove();pie(p,rows,{donut,colors,onSelect});});
    const W=chartWidth(p,760),compact=W<560,r=compact?Math.min(135,W*.38):160,H=compact?r*2+70+rows.length*54:560,cx=W/2,cy=compact?r+22:H/2;const s=svg(p,W,H);const g=s.append('g').attr('transform',`translate(${cx},${cy})`);const total=d3.sum(rows,d=>d.value);
    const data=d3.pie().sort(null).value(d=>d.value)(rows);const arc=d3.arc().innerRadius(donut?r*.8:0).outerRadius(r);
    const paths=g.selectAll('path').data(data).join('path').attr('class','chart-slice').attr('d',arc).attr('fill',(d,i)=>colors?.[d.data.label]||[C.pink,C.cyan,C.violet,C.gold][i]).attr('stroke','#ece8ff').attr('stroke-width',1);
    paths.each(function(){this.arcGenerator=arc;});
    tip(paths,d=>`${d.data.label}: ${m(d.data.value,2)} (${percent(d.data.value/total)})${d.data.source?' · '+d.data.source:''}`,onSelect?d=>onSelect(d.data):null);
    // Separate left/right label lanes prevent callouts from crossing the circle.
    const outer=d3.arc().innerRadius(r+14).outerRadius(r+14);
    const labels=data.map(d=>{const point=outer.centroid(d);return {slice:d,side:point[0]>=0?1:-1,y:point[1]};});
    for(const side of [-1,1]){
      const lane=labels.filter(d=>d.side===side).sort((a,b)=>a.y-b.y);
      lane.forEach((d,i)=>{d.y=Math.max(-200,Math.min(190,d.y));if(i)d.y=Math.max(d.y,lane[i-1].y+54);});
      for(let i=lane.length-1;i>=0;i--)lane[i].y=Math.min(lane[i].y,190-(lane.length-1-i)*54);
    }
    if(compact)labels.forEach((d,i)=>{d.side=0;d.y=r+50+i*54;});
    const callouts=g.selectAll('.pie-callout').data(labels).join('g').attr('class','pie-callout');
    callouts.filter(()=>!compact).append('polyline').attr('class','pie-leader').attr('points',d=>[arc.centroid(d.slice).map(v=>v*(donut?1.12:1.95)),outer.centroid(d.slice),[d.side*195,d.y]].map(p=>p.join(',')).join(' '));
    const text=callouts.append('text').attr('class','pie-value').attr('text-anchor',d=>compact?'middle':d.side>0?'start':'end').attr('x',d=>d.side*204).attr('y',d=>d.y-6);
    text.append('tspan').attr('class','pie-category').attr('x',d=>d.side*204).text(d=>donut?(d.slice.data.label.includes('PS5')?'PS5':'Xbox Series'):d.slice.data.label);
    text.append('tspan').attr('x',d=>d.side*204).attr('dy','1.35em').text(d=>`${d3.format('.2f')(d.slice.data.value)} (${d3.format('.2%')(d.slice.data.value/total)})`);
    if(donut)g.append('text').attr('text-anchor','middle').attr('dy','.35em').attr('class','donut-total').text(d3.format('.1f')(total));
    legend(p,rows.map((d,i)=>[d.label,colors?.[d.label]||[C.pink,C.cyan,C.violet,C.gold][i]]));
  }
  function columns(p,rows,{max=60,format=v=>d3.format('.1f')(v),groups=null,normalized=false}={}) {
    responsive(p,()=>columns(p,rows,{max,format,groups,normalized}));
    const W=chartWidth(p,720),H=500,M={l:42,r:20,t:32,b:130},w=W-M.l-M.r,h=H-M.t-M.b;
    const s=svg(p,W,H);const g=s.append('g').attr('transform',`translate(${M.l},${M.t})`);
    const labels=[...new Set(rows.map(d=>d.label))],x=d3.scaleBand().domain(labels).range([0,w]).padding(.3);
    const sub=d3.scaleBand().domain(groups||['value']).range([0,x.bandwidth()]).padding(.12),y=d3.scaleLinear().domain([0,max]).range([h,0]);
    if(!normalized)drawGrid(g,d3.axisLeft(y).ticks(6).tickSize(-w),'translate(0,0)');
    const marks=g.selectAll('rect').data(rows).join('rect').attr('class','chart-column').attr('x',d=>x(d.label)+sub(groups?d.group:'value')).attr('y',d=>y(d.plot??d.value)).attr('width',sub.bandwidth()).attr('height',d=>h-y(d.plot??d.value)).attr('fill',d=>d.color||C.cyan);
    tip(marks,d=>`${d.label} · ${d.group||''}: ${d.display||format(d.value)}${d.source?' · '+d.source:''}`);
    g.selectAll('.column-value').data(rows).join('text').attr('class','column-value').attr('text-anchor','middle').attr('x',d=>x(d.label)+sub(groups?d.group:'value')+sub.bandwidth()/2).attr('y',d=>y(d.plot??d.value)-10).text(d=>d.display||format(d.value));
    const a=g.append('g').attr('class','chart-axis').attr('transform',`translate(0,${h})`).call(d3.axisBottom(x).tickSize(0));
    a.selectAll('text').call(wrapText,x.step()*.88);
  }
  function paragraphs(p,paras) {
    paras.forEach(para=>{const text=para.textRuns?.map(r=>r.value||'').join('');if(!text?.trim())return;const block=el('p','method-paragraph',p);para.textRuns.forEach(run=>{const span=el('span','',block,run.value);if(run.textStyle?.fontWeight==='bold')span.style.fontWeight='700';});});
  }
  function overview(host) {
    cards(host,0);const grid=el('div','report-grid overview-grid',host);
    const p=fromVisual(grid,visual(0,'areaChart'));lineChart(p,franchise,true);
    const v=visual(0,'textbox','Data Scope');const scope=fromVisual(grid,v,'scope-panel');paragraphs(scope,v.paragraphs);
  }
  function titlePage(host) {
    const controls=el('div','title-controls',host),filters=el('div','type-filters',controls);filters.setAttribute('aria-label','Filter by release type');
    const selected=el('div','selection-summary',controls);el('span','',selected,'ACTIVE TITLE SELECTION');const summary=el('strong','',selected,'All GTA titles');
    const grid=el('div','report-grid titles-grid',host),chart=fromVisual(grid,visual(1,'clusteredBarChart')),ledger=fromVisual(grid,visual(1,'tableEx'));
    const reset=el('button','filter-reset',controls,'Clear selection');reset.type='button';
    let type=null,selection=null,sortKey='release_year',ascending=true;
    const select=id=>{selection=selection===id?null:id;render();};
    const buttons=['All',...new Set(titles.map(d=>d.type).sort())].map(name=>{const b=el('button','filter-chip',filters,name);b.type='button';b.addEventListener('click',()=>{type=name==='All'?null:name;selection=null;render();});return b;});
    reset.addEventListener('click',()=>{type=null;selection=null;render();});
    function render() {
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===(type||'All'))));
      summary.textContent=selection?titles.find(t=>t.title_id===selection).short_name:'All GTA titles';
      chart.querySelectorAll('.chart-scroll,.chart-legend').forEach(n=>n.remove());
      const rows=titles.filter(t=>!type||t.type===type).map(t=>({...t,id:t.title_id,label:t.short_name,Reported:titleUnits(t.title_id,'Reported'),VGChartz:titleUnits(t.title_id,'VGChartz')}));
      legend(chart,[['Reported Units (M)',C.pink],['VGChartz Units (M)',C.cyan]]);
      bars(chart,rows.filter(d=>d.Reported!=null||d.VGChartz!=null),{series:['Reported','VGChartz'],colors:[C.pink,C.cyan],height:660,left:240,onSelect:d=>select(d.id),selected:selection});
      chart.querySelectorAll('rect').forEach(n=>{if(selection && n.__data__.id!==selection)n.style.opacity='.25';});
      ledger.querySelector('.table-scroll')?.remove();const wrap=el('div','table-scroll',ledger),table=el('table','data-table',wrap),head=el('thead','',table),hr=el('tr','',head);
      const cols=[['title','Title'],['release_year','Year'],['Reported','Reported'],['VGChartz','VGChartz'],['coverage','VG Share']];
      cols.forEach(([key,name])=>{const th=el('th','',hr);if(key===sortKey)th.setAttribute('aria-sort',ascending?'ascending':'descending');const btn=el('button','sort-button',th,name+(key===sortKey?(ascending?' ↑':' ↓'):''));btn.type='button';btn.onclick=()=>{ascending=key===sortKey?!ascending:true;sortKey=key;render();};});
      const body=el('tbody','',table);
      const data=rows.filter(d=>!selection||d.id===selection).map(d=>({...d,coverage:d.Reported!=null&&d.VGChartz!=null?d.VGChartz/d.Reported:null})).sort((a,b)=>{const av=a[sortKey],bv=b[sortKey];return (typeof av==='string'?av.localeCompare(bv):((av??-Infinity)-(bv??-Infinity)))*(ascending?1:-1);});
      data.forEach(d=>{const row=el('tr',selection===d.id?'selected':'',body);const first=el('td','',row);const b=el('button','table-select',first,d.title);b.type='button';b.setAttribute('aria-pressed',String(selection===d.id));b.onclick=()=>select(d.id);el('td','',row,d.release_year);el('td','',row,m(d.Reported));el('td','',row,m(d.VGChartz));el('td','',row,percent(d.coverage));});
    }
    render();
  }
  function regionPage(host) {
    const controls=el('div','regional-controls',host),filter=panel(controls,'FILTER BY TITLE (PRE-2017 COVERAGE)','');
    const select=el('select','title-select',filter);select.setAttribute('aria-label','Filter regional charts by title');el('option','',select,'All Tracked Titles').value='';
    // Match the original slicer's VGChartz nonblank filter, even though the
    // raw regional table contains two additional titles.
    titles.filter(t=>titleUnits(t.title_id,'VGChartz')!=null).forEach(t=>el('option','',select,t.short_name).value=t.title_id);
    const stats=el('div','kpi-grid region-kpis',controls),grid=el('div','report-grid regions-grid',host);
    const piePanel=fromVisual(grid,visual(2,'pieChart')),platformPanel=fromVisual(grid,visual(2,'clusteredBarChart')),mixPanel=fromVisual(grid,visual(2,'hundredPercentStackedBarChart'));
    const reset=el('button','filter-reset',filter,'Clear selection');reset.type='button';let chosenRegion=null,chosenPlatform=null,chosenTitle=null;
    function render(){
      const title=select.value||chosenTitle;const data=regional.filter(d=>(!title||d.title_id===title)&&(!chosenRegion||d.region_code===chosenRegion)&&(!chosenPlatform||d.platform===chosenPlatform));
      stats.replaceChildren();const tracked=d3.sum(units.filter(d=>d.source_type==='VGChartz'&&(!title||d.title_id===title)),d=>d.units_m);
      kpi(stats,'TRACKED PHYSICAL UNITS',m(tracked),'VGChartz Est. | Pre-2017 Retail',C.violet,tracked);
      kpi(stats,'TRACKED PLATFORMS',new Set(data.map(d=>d.platform)).size,source.notes['RP Note 2'],C.green);
      kpi(stats,'REPORTING REGIONS',new Set(data.map(d=>d.region_code)).size,source.notes['RP Note 3'],C.gold);
      for(const p of [piePanel,platformPanel,mixPanel])p.querySelectorAll('.chart-scroll,.chart-legend').forEach(n=>n.remove());
      const regions=d3.rollups(data,v=>d3.sum(v,d=>d.units_m),d=>d.region_code).map(([label,value])=>({label,value})).sort((a,b)=>b.value-a.value);
      pie(piePanel,regions,{colors:regionColors,onSelect:d=>{chosenRegion=chosenRegion===d.label?null:d.label;render();}});
      const platforms=d3.rollups(data,v=>d3.sum(v,d=>d.units_m),d=>d.platform).map(([label,value])=>({label,value})).sort((a,b)=>b.value-a.value);
      bars(platformPanel,platforms,{format:v=>d3.format('.1f')(v + 1e-9),height:640,left:65,onSelect:d=>{chosenPlatform=chosenPlatform===d.label?null:d.label;render();}});
      legend(mixPanel,Object.entries(regionColors));const ids=titles.filter(t=>data.some(d=>d.title_id===t.title_id));
      responsive(mixPanel,render);
      const W=chartWidth(mixPanel,900),H=Math.max(500,ids.length*(W<500?100:62)+70),M={l:Math.min(330,W*.48),r:20,t:24,b:54},w=W-M.l-M.r,h=H-M.t-M.b;
      const s=svg(mixPanel,W,H),g=s.append('g').attr('transform',`translate(${M.l},${M.t})`),x=d3.scaleLinear().domain([0,1]).range([0,w]),y=d3.scaleBand().domain(ids.map(d=>d.title_id)).range([0,h]).padding(.35);
      drawGrid(g,d3.axisBottom(x).tickValues([0,.5,1]).tickFormat(d3.format('.0%')).tickSize(-h),`translate(0,${h})`);
      g.append('g').attr('class','chart-axis').call(d3.axisLeft(y).tickSize(0).tickFormat(id=>titles.find(t=>t.title_id===id).short_name)).selectAll('text').call(wrapText,M.l-25,true);
      ids.forEach(t=>{const rows=data.filter(d=>d.title_id===t.title_id),total=d3.sum(rows,d=>d.units_m);let offset=0;Object.keys(regionColors).forEach(region=>{const value=d3.sum(rows.filter(d=>d.region_code===region),d=>d.units_m),share=total?value/total:0;const rect=g.append('rect').datum({title:t.short_name,id:t.title_id,region,value,share}).attr('class','chart-bar').attr('x',x(offset)).attr('y',y(t.title_id)).attr('width',x(share)).attr('height',y.bandwidth()).attr('fill',regionColors[region]);tip(rect,d=>`${d.title} · ${d.region}: ${m(d.value,2)} (${percent(d.share)})`,d=>{chosenTitle=chosenTitle===d.id?null:d.id;render();});if(share>.17)g.append('text').attr('class','stack-value').attr('text-anchor','middle').attr('x',x(offset+share/2)).attr('y',y(t.title_id)+y.bandwidth()/2+4).text(d3.format('.2%')(share));offset+=share;});});
      reset.textContent=chosenRegion||chosenPlatform||chosenTitle?'Clear chart selection':'Clear selection';
    }
    select.onchange=()=>{chosenRegion=chosenPlatform=chosenTitle=null;render();};reset.onclick=()=>{select.value='';chosenRegion=chosenPlatform=chosenTitle=null;render();};render();
  }
  function gtaVPage(host) {
    cards(host,3);const grid=el('div','report-grid gtav-grid',host),line=fromVisual(grid,visual(3,'lineChart')),inc=fromVisual(grid,visual(3,'clusteredBarChart'));let selection=null;
    const added=milestones.slice(1).map((d,i)=>({...d,label:d.period_label,id:d.date,value:d.units_m-milestones[i].units_m}));
    const reset=el('button','filter-reset',host,'Clear milestone selection');reset.type='button';
    const render=()=>{[line,inc].forEach(p=>p.querySelectorAll('.chart-scroll').forEach(n=>n.remove()));lineChart(line,milestones,false,d=>{selection=selection===d.date?null:d.date;render();},selection);bars(inc,added,{height:540,left:100,format:v=>'+'+m(v),onSelect:d=>{selection=selection===d.date?null:d.date;render();}});if(selection)inc.querySelectorAll('rect').forEach(r=>r.style.opacity=r.__data__.date===selection?'1':'.25');};reset.onclick=()=>{selection=null;render();};render();
  }
  function gtaVIPage(host) {
    cards(host,4);const grid=el('div','report-grid launch-grid',host),p=fromVisual(grid,visual(4,'clusteredColumnChart','Cumulative'));
    legend(p,[['Estimate',C.cyan],['Official',C.pink]]);
    const keys=['vi_digital_preorders_units','vi_prerelease_units','vi_weekend_units','vi_to22nov_units','vi_week1_units'];
    columns(p,keys.map(k=>{const d=launch.find(d=>d.metric_key===k);return {...d,label:d.metric,color:d.figure_group==='Official'?C.pink:C.cyan};}));
    const donut=fromVisual(grid,visual(4,'donutChart'));pie(donut,['vi_week1_ps5_units','vi_week1_xbox_units'].map(k=>{const d=launch.find(d=>d.metric_key===k);return {label:d.metric,value:d.value,source:d.source};}),{donut:true});
    const leap=fromVisual(grid,visual(4,'clusteredColumnChart','Generational'));legend(leap,[['GTA V (2013)',C.cyan],['GTA VI (2026)',C.pink]]);
    // The original custom PlotValue normalizes revenue to billions and units
    // to tens of millions, with raw-unit labels and no shared numeric axis.
    columns(leap,[
      {label:'Launch Revenue',group:'GTA V',value:metric('v_day1_usd_m'),plot:metric('v_day1_usd_m')/1000,display:'$'+m(metric('v_day1_usd_m')),color:C.cyan},
      {label:'Launch Revenue',group:'GTA VI',value:metric('vi_day1_retail_usd_m'),plot:metric('vi_day1_retail_usd_m')/1000,display:'$'+m(metric('vi_day1_retail_usd_m'),0),color:C.pink},
      {label:'Launch Units',group:'GTA V',value:metric('v_day1_units'),plot:metric('v_day1_units')/10,display:m(metric('v_day1_units'),2),color:C.cyan},
      {label:'Launch Units',group:'GTA VI',value:metric('vi_prerelease_units'),plot:metric('vi_prerelease_units')/10,display:m(metric('vi_prerelease_units')),color:C.pink}
    ],{max:4,groups:['GTA V','GTA VI'],normalized:true});
  }
  function aboutPage(host) {
    const grid=el('div','report-grid methodology-grid',host);
    const sections=[
      ['01 | Data Sources & Hierarchy',C.green,[
        ['Official Take-Two Disclosures:','Investor earnings releases, 10-K/10-Q filings, and official press statements covering franchise lifetime sell-in (480M+), GTA V cumulative units (235M+), and GTA VI pre-release sell-in (32.5M) & Day-1 retail estimate ($3.79B).'],
        ['Historical Regional & Platform Telemetry:','VGChartz pre-2017 physical retail estimates (157.3M tracked units across 10 releases, 11 platforms, and 4 reporting regions: North America, Europe, Japan, and Other).'],
        ['GTA VI Launch Trackers:','Third-party telemetry from Alinea Analytics (17.0M digital pre-orders, 44.9M launch weekend, 53.0M Week-1 units, $4.70B Week-1 revenue), Sensor Tower (47.8M copies through Nov 22), Metacritic (99/100 across 153 critic reviews), and Streams Charts (7.92M peak concurrent viewers).']]],
      ['02 | Methodology & Double-Counting Safeguards',C.cyan,[
        ['Strict Source Isolation:','Official Take-Two lifetime totals (480M), VGChartz pre-2017 physical estimates (157.3M), and GTA VI launch trackers (53.0M) represent distinct measurement scopes and are never summed together in DAX.'],
        ['Overlapping Cumulative Milestones:','GTA VI launch progression (17.0M → 32.5M → 44.9M → 47.8M → 53.0M) reflects cumulative point-in-time snapshots from digital pre-orders through Week 1 (Nov 19–25, 2026), modeled strictly as non-additive milestones.'],
        ['Historical Scope Boundaries:','Regional and platform breakdowns capture pre-2017 physical retail only, excluding GTA V’s post-2016 digital/PC tail and GTA VI.']]],
      ['03 | Semantic Model & DAX Architecture',C.violet,[
        ['Star Schema Design:','Five specialized fact tables (fact_franchise_trajectory, fact_title_sales, fact_region_platform, fact_gtav_benchmarks, fact_launch_metrics) linked to conformed dimensions (dim_title, dim_platform, dim_region, dim_source) via single-direction relationships.'],
        ['Decoupled Measure Tables:','Dedicated _Measures table for explicit business calculations and _LabelMeasure (engineered via TMDL) for dynamic KPI card provenance captions without cluttering numeric fields.'],
        ['Provenance Tagging:','Every metric is explicitly classified as Official (Take-Two disclosed) or Estimate (third-party tracker) to preserve executive transparency across visuals.']]],
      ['04 | Disclaimers & Reporting Limitations',C.gold,[
        ['Official Disclosures vs. Market Estimates:','Take-Two figures represent reported sell-in/shipments; Alinea Analytics, Sensor Tower, and VGChartz figures represent third-party estimates subject to methodology revisions.'],
        ['Platform & Currency Notes:','GTA VI Week-1 console split (75.7% PS5 vs. 24.3% Xbox Series X|S) reflects console-only launch availability prior to PC release; all dollar figures are stated in nominal USD without inflation adjustment.'],
        ['Portfolio Attribution:','Created by Mostafa Mahmoud and Mark Abdou for analytics showcase purposes; Grand Theft Auto and Take-Two Interactive are trademarks of their respective owners.']]]
    ];
    sections.forEach(([title,color,items])=>{const p=panel(grid,title,'','method-panel');p.style.setProperty('--accent',color);const list=el('ul','',p);items.forEach(([bold,text])=>{const li=el('li','',list);el('strong','',li,bold+' ');li.append(document.createTextNode(text));});});
  }
  const renderers=[overview,titlePage,regionPage,gtaVPage,gtaVIPage,aboutPage];
  function renderPage(i,host) {
    const page=source.pages[i],heading=page.visuals.find(v=>v.type==='textbox'&&v.position.y===0);
    host.replaceChildren();host.classList.add('native-report');const h=el('header','report-title',host);el('h2','',h,heading.title);el('p','',h,heading.subtitle);renderers[i](host);
  }
  function animatePanel(panel) {
    const root=d3.select(panel);
    root.selectAll('.chart-line').each(function(){
      const path=d3.select(this),length=this.getTotalLength();
      path.attr('stroke-dasharray',`${length} ${length}`).attr('stroke-dashoffset',length).transition().duration(1200).ease(d3.easeCubicOut).attr('stroke-dashoffset',0);
    });
    root.selectAll('.chart-bar').each(function(d,i){
      const mark=d3.select(this),width=+mark.attr('width');
      mark.attr('width',0).transition().delay(Math.min(i*35,400)).duration(950).ease(d3.easeCubicOut).attr('width',width);
    });
    root.selectAll('.chart-column').each(function(d,i){
      const mark=d3.select(this),height=+mark.attr('height'),y=+mark.attr('y');
      mark.attr('y',y+height).attr('height',0).transition().delay(i*85).duration(1000).ease(d3.easeCubicOut).attr('y',y).attr('height',height);
    });
    root.selectAll('.chart-slice').each(function(d,i){
      const mark=d3.select(this),arc=this.arcGenerator;
      mark.attr('d',arc({...d,endAngle:d.startAngle})).transition().delay(i*100).duration(1100).ease(d3.easeCubicOut).attrTween('d',()=>{
        const angle=d3.interpolateNumber(d.startAngle,d.endAngle);
        return t=>arc({...d,endAngle:angle(t)});
      });
    });
    root.selectAll('.pie-callout,.point-value,.bar-value,.column-value,.stack-value,.donut-total')
      .style('opacity',0).transition().delay(650).duration(500).style('opacity',1);
  }
  function activateAnimations() {
    const panels=document.querySelectorAll('.viz-panel');
    if(motion||!('IntersectionObserver' in window)){panels.forEach(p=>p.classList.add('revealed'));return;}
    const observer=new IntersectionObserver(entries=>entries.forEach(e=>{
      if(!e.isIntersecting)return;
      e.target.classList.add('revealed');observer.unobserve(e.target);animatePanel(e.target);
    }),{threshold:.12});
    panels.forEach(p=>{p.classList.add('will-reveal');observer.observe(p);});
  }
  return {renderPage,activateAnimations};
})();
