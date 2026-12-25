// Geometry engine. Canonical unit: feet; axis-aligned concept zoning only.
export const TYPES={Bedroom:{minW:9,minD:10,area:120,color:'#d7c7ae'},Bathroom:{minW:5,minD:6,area:45,color:'#a6c9c8'},Kitchen:{minW:8,minD:8,area:100,color:'#b8cbaa'},Lounge:{minW:10,minD:11,area:180,color:'#d8c5a1'},Dining:{minW:8,minD:9,area:100,color:'#d0b6a7'},Office:{minW:8,minD:9,area:100,color:'#b9c0d5'},Shop:{minW:10,minD:10,area:180,color:'#c6b8d4'},Storage:{minW:4,minD:4,area:30,color:'#bfc4ca'}};
export const defaults=()=>({name:'Residence 01',width:40,length:60,unit:'ft',type:'Residential',road:'South',front:5,back:4,left:3,right:3,corridor:4,wall:.5,count:4,rooms:[{type:'Bedroom',qty:3,minW:9,minD:10,area:120},{type:'Bathroom',qty:2,minW:5,minD:6,area:45},{type:'Kitchen',qty:1,minW:8,minD:8,area:100},{type:'Lounge',qty:1,minW:10,minD:11,area:180}]});
export function bounds(p){return {x:p.left,y:p.back,w:p.width-p.left-p.right,h:p.length-p.front-p.back}}
const near=(a,b)=>Math.abs(a-b)<.001;
export function validate(p,rooms){
 const b=bounds(p),issues=[],c=rooms.find(r=>r.type==='Circulation');
 if(!c)issues.push('Missing circulation route.');
 if(new Set(rooms.map(r=>r.id)).size!==rooms.length)issues.push('Duplicate room identifiers.');
 for(const req of p.rooms||[]){if(rooms.filter(r=>r.type===req.type).length!==req.qty)issues.push(req.type+': room count does not match brief.');}
 if(rooms.filter(r=>r.type==='Circulation').length!==1)issues.push('Expected one continuous hall.');
 const wall=p.wall||0;
 for(const r of rooms){
  if(![r.x,r.y,r.w,r.h].every(Number.isFinite)||r.w<=0||r.h<=0||r.x<b.x-.001||r.y<b.y-.001||r.x+r.w>b.x+b.w+.001||r.y+r.h>b.y+b.h+.001)issues.push(r.name+': outside buildable boundary.');
  if(r.type==='Circulation'){if(r.w+0.001<p.corridor+wall)issues.push('Corridor is narrower than required.');if(!near(r.y+r.h,b.y+b.h))issues.push('Corridor does not reach entrance.');continue}
  if(![r.minW,r.minD,r.area].every(Number.isFinite)||r.w-wall+0.001<r.minW||r.h-wall+0.001<r.minD)issues.push(r.name+': below minimum clear dimensions.');
  if(c&&!( (near(r.x+r.w,c.x)||near(r.x,c.x+c.w))&&Math.min(r.y+r.h,c.y+c.h)-Math.max(r.y,c.y)>=Math.min(3+p.wall,r.h)-.001))issues.push(r.name+': no direct corridor access.');
 }
 for(let i=0;i<rooms.length;i++)for(let j=i+1;j<rooms.length;j++){let a=rooms[i],b=rooms[j];if(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>.001&&Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>.001)issues.push(a.name+' overlaps '+b.name+'.')}
 return [...new Set(issues)];
}
// Geometry-only proposal metrics; these are not compliance or daylight assessments.
export function metrics(p,rooms){
 const rs=rooms.filter(r=>r.type!=='Circulation'),c=rooms.find(r=>r.type==='Circulation');
 const foot=rooms.reduce((n,r)=>n+r.w*r.h,0),plot=p.width*p.length;
 let fit=0,shape=0,privacy=0;
 for(const r of rs){let w=r.w-p.wall,h=r.h-p.wall,actual=w*h;fit+=Math.min(actual/r.area,r.area/actual);shape+=Math.min(w,h)/Math.max(w,h);if(r.type==='Bedroom')privacy+=1-(r.y+r.h/2-bounds(p).y)/bounds(p).h}
 const bedrooms=rs.filter(r=>r.type==='Bedroom').length;
 return {fit:Math.round(fit/rs.length*100),shape:Math.round(shape/rs.length*100),privacy:bedrooms?Math.round(100*privacy/bedrooms):null,circulation:Math.round(100*(1-(c?c.w*c.h/foot:1))),footprint:foot,open:plot-foot,coverage:100*foot/plot};
}
function score(p,rooms){let m=metrics(p,rooms);return Math.round(.58*m.fit+.22*m.shape+.15*m.circulation+.05*(m.privacy??80))}
function category(t){return t.type==='Bedroom'?0:t.type==='Bathroom'?1:2;}
export function generate(p){
 const b=bounds(p),wall=p.wall,cw=p.corridor+wall,raw=[];
 if(![p.width,p.length,p.front,p.back,p.left,p.right,p.wall,p.corridor,p.count].every(Number.isFinite)||p.width<=0||p.length<=0||Math.min(p.front,p.back,p.left,p.right,p.wall)<0||p.corridor<=0||b.w<=cw||b.h<=0)return {plans:[],reason:'Check plot dimensions, setbacks and corridor clearance.'};
 let ids=new Set();
 for(const t of p.rooms){
  if(!TYPES[t.type]||ids.has(t.type)||![t.qty,t.minW,t.minD,t.area].every(Number.isFinite)||!Number.isInteger(t.qty)||t.qty<0||t.qty>30||t.minW<=0||t.minD<=0||t.area<=0)return {plans:[],reason:'Use unique room types, whole quantities and positive dimensions.'};
  ids.add(t.type);
  for(let i=0;i<t.qty;i++)raw.push({...t,name:t.type+' '+String(i+1).padStart(2,'0'),id:t.type+'-'+i});
 }
 if(!raw.length||raw.length>30)return {plans:[],reason:'Add 1–30 rooms for this prototype.'};
 const usable=b.w-cw, candidates=[],seen=new Set();
 let seed=173;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 const tries=raw.length<=12?2**raw.length:1000;
 const minWidth=g=>Math.max(0,...g.map(t=>t.minW+wall));
 const optimalWidth=g=>g.length?Math.max(minWidth(g),g.reduce((a,t)=>a+Math.sqrt(t.area),0)/g.length+wall):0;
 for(let mask=0;mask<tries;mask++){
  let l=[],r=[];
  raw.forEach((room,i)=>(raw.length<=12?((mask>>i)&1):rand()>.5)?l.push(room):r.push(room));
  if((!l.length||!r.length)&&raw.length>1)continue;
  let lm=minWidth(l),rm=minWidth(r);
  if(lm+rm>usable+.00001||[l,r].some(a=>a.reduce((s,t)=>s+t.minD+wall,0)>b.h+.00001))continue;
  let optL=optimalWidth(l),optR=optimalWidth(r);
  const widths=[lm+rm,Math.min(usable,optL+optR),usable,Math.min(usable,(optL+optR+usable)/2)];
  for(const span of widths)for(const ratio of [.5,.4,.6,optL/(optL+optR)]){
   let lw=!l.length?0:!r.length?span:Math.min(span-rm,Math.max(lm,span*ratio)),rw=span-lw;
   const key=l.map(x=>x.type).join(',')+'|'+r.map(x=>x.type).join(',')+'|'+lw.toFixed(2)+'|'+rw.toFixed(2);
   if(seen.has(key))continue;seen.add(key);
   let rooms=[],hallTop=b.y+b.h, x0=b.x+(b.w-span-cw)/2;
   let feasible=true;
   for(const [group,x,w] of [[l,x0,lw],[r,x0+lw+cw,rw]]){
    if(!group.length)continue;
    group.sort((a,b)=>category(a)-category(b));
    let min=group.map(t=>t.minD+wall),target=group.map((t,i)=>Math.max(min[i],t.area/(w-wall)+wall));
    let minTotal=min.reduce((a,b)=>a+b,0),targetTotal=target.reduce((a,b)=>a+b,0);
    if(minTotal>b.h+.001){feasible=false;break;}
    let factor=targetTotal>b.h?Math.max(0,(b.h-minTotal)/(targetTotal-minTotal)):1;
    let depths=target.map((d,i)=>min[i]+(d-min[i])*factor);
    let y=b.y+b.h-depths.reduce((a,b)=>a+b,0);hallTop=Math.min(hallTop,y);
    group.forEach((t,i)=>{rooms.push({...t,x,y,w,h:depths[i]});y+=depths[i]});
   }
   if(!feasible)continue;
   rooms.push({id:'corridor',type:'Circulation',name:'Hall / circulation',x:x0+lw,y:hallTop,w:cw,h:b.y+b.h-hallTop});
   if(!validate(p,rooms).length)candidates.push({rooms,score:score(p,rooms)});
  }
 }
 candidates.sort((a,b)=>b.score-a.score);
 let plans=[], signatures=new Set();
 const limit=Math.min(20,Math.max(1,Math.floor(p.count)));
 // Prefer different room-type arrangements before varying dimensions.
 for(const c of candidates){
  let cX=c.rooms.at(-1).x;let sides=[c.rooms.filter(x=>x.type!=='Circulation'&&x.x<cX).map(x=>x.type).join(','),c.rooms.filter(x=>x.type!=='Circulation'&&x.x>cX).map(x=>x.type).join(',')];let signature=sides.sort().join('|');
  if(signatures.has(signature))continue;
  signatures.add(signature);plans.push(c);if(plans.length>=limit)break;
 }
 if(plans.length<limit)for(const c of candidates){if(!plans.includes(c))plans.push(c);if(plans.length>=limit)break}
 plans=plans.map((c,i)=>({...c,id:'p'+i,name:i===0?'Best fit':'Alternative layout'}));
 return {plans,reason:plans.length?'':'No feasible corridor layout. Enlarge the plot, reduce minima or decrease room count.'};
}
export function updateScore(p,plan){return score(p,plan.rooms)}
// Shared boundaries are edited as transactions, never leaving overlaps.
export function sharedPartitions(rooms,id){
 let r=rooms.find(x=>x.id===id);if(!r||r.type==='Circulation')return [];
 return rooms.filter(t=>t.id!==id&&t.type!=='Circulation'&&near(t.x,r.x)&&near(t.w,r.w)&&(near(t.y+t.h,r.y)||near(r.y+r.h,t.y)));
}
export function resizePartition(p,rooms,id,otherId,newDepth){
 let next=structuredClone(rooms),r=next.find(x=>x.id===id),t=next.find(x=>x.id===otherId);
 if(!Number.isFinite(newDepth)||!sharedPartitions(next,id).some(x=>x.id===otherId))return {issues:['Select an adjacent room and valid depth.']};
 let delta=newDepth-r.h;
 if(near(r.y+r.h,t.y)){r.h+=delta;t.y+=delta;t.h-=delta}else{r.y-=delta;r.h+=delta;t.h-=delta}
 let issues=validate(p,next);return {rooms:next,issues};
}
export function swapRooms(p,rooms,id,otherId){
 let next=structuredClone(rooms),r=next.find(x=>x.id===id),t=next.find(x=>x.id===otherId);
 if(!r||!t||r===t||r.type==='Circulation'||t.type==='Circulation')return {issues:['Select two rooms.']};
 let geom=x=>({x:x.x,y:x.y,w:x.w,h:x.h}),a=geom(r),b=geom(t);
 Object.assign(r,b);Object.assign(t,a);
 return {rooms:next,issues:validate(p,next)};
}
