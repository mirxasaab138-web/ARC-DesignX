// Geometry engine. Canonical unit: feet; axis-aligned concept zoning only.
export const TYPES={Bedroom:{minW:9,minD:10,area:120,color:'#d7c7ae'},Bathroom:{minW:5,minD:6,area:45,color:'#a6c9c8'},Kitchen:{minW:8,minD:8,area:100,color:'#b8cbaa'},Lounge:{minW:10,minD:11,area:180,color:'#d8c5a1'},Dining:{minW:8,minD:9,area:100,color:'#d0b6a7'},Office:{minW:8,minD:9,area:100,color:'#b9c0d5'},Shop:{minW:10,minD:10,area:180,color:'#c6b8d4'},Storage:{minW:4,minD:4,area:30,color:'#bfc4ca'}};
export const defaults=()=>({name:'Residence 01',width:40,length:60,unit:'ft',type:'Residential',road:'South',front:5,back:4,left:3,right:3,corridor:4,wall:.5,count:4,rooms:[{type:'Bedroom',qty:3,minW:9,minD:10,area:120},{type:'Bathroom',qty:2,minW:5,minD:6,area:45},{type:'Kitchen',qty:1,minW:8,minD:8,area:100},{type:'Lounge',qty:1,minW:10,minD:11,area:180}]});
export function bounds(p){return {x:p.left,y:p.back,w:p.width-p.left-p.right,h:p.length-p.front-p.back}}
const near=(a,b)=>Math.abs(a-b)<.001;
export function validate(p,rooms){
 const b=bounds(p),issues=[],c=rooms.find(r=>r.type==='Circulation');
 if(!c)issues.push('Missing circulation route.');
 const wall=p.wall||0;
 for(const r of rooms){
  if(![r.x,r.y,r.w,r.h].every(Number.isFinite)||r.w<=0||r.h<=0||r.x<b.x-.001||r.y<b.y-.001||r.x+r.w>b.x+b.w+.001||r.y+r.h>b.y+b.h+.001)issues.push(r.name+': outside buildable boundary.');
  if(r.type==='Circulation'){if(r.w+0.001<p.corridor+wall)issues.push('Corridor is narrower than required.');if(!near(r.y+r.h,b.y+b.h))issues.push('Corridor does not reach entrance.');continue}
  if(r.w-wall+0.001<r.minW||r.h-wall+0.001<r.minD)issues.push(r.name+': below minimum clear dimensions.');
  if(c&&!( (near(r.x+r.w,c.x)||near(r.x,c.x+c.w))&&Math.min(r.y+r.h,c.y+c.h)-Math.max(r.y,c.y)>=Math.min(3,r.h)))issues.push(r.name+': no direct corridor access.');
 }
 for(let i=0;i<rooms.length;i++)for(let j=i+1;j<rooms.length;j++){let a=rooms[i],b=rooms[j];if(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>.001&&Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>.001)issues.push(a.name+' overlaps '+b.name+'.')}
 return [...new Set(issues)];
}
function score(p,rooms){let rs=rooms.filter(r=>r.type!=='Circulation'),a=rs.reduce((n,r)=>{let w=r.w-p.wall,h=r.h-p.wall,actual=w*h,fit=Math.min(actual/r.area,r.area/actual),shape=Math.min(w,h)/Math.max(w,h);return n+.7*fit+.3*shape},0)/rs.length;let c=rooms.find(r=>r.type==='Circulation');return Math.round(100*(.7*a+.3*(1-c.w/bounds(p).w)));}
export function generate(p){
 const b=bounds(p),wall=p.wall, cw=p.corridor+wall, raw=[];
 if(![p.width,p.length,p.front,p.back,p.left,p.right,p.wall,p.corridor,p.count].every(Number.isFinite)||p.width<=0||p.length<=0||Math.min(p.front,p.back,p.left,p.right,p.wall,p.corridor)<0||b.w<=cw||b.h<=0)return {plans:[],reason:'Check plot dimensions, setbacks and corridor clearance.'};
 for(const t of p.rooms){if(!TYPES[t.type]||![t.qty,t.minW,t.minD,t.area].every(Number.isFinite)||t.qty<0||t.qty>30||t.minW<=0||t.minD<=0||t.area<=0)return {plans:[],reason:'Room quantities and dimensions must be valid positive values.'};for(let i=0;i<Math.floor(t.qty);i++) raw.push({...t,name:t.type+' '+String(i+1).padStart(2,'0'),id:t.type+'-'+i});}
 if(!raw.length||raw.length>30)return {plans:[],reason:'Add 1–30 rooms for this prototype.'};
 const usable=b.w-cw;let candidates=[],seen=new Set();
 // Enumerate partitions for small briefs, deterministic sample for larger briefs.
 let seed=173; const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 const tries=raw.length<=12?Math.min(2**raw.length,4096):1600;
 for(let mask=0;mask<tries;mask++){
  let l=[],r=[];raw.forEach((room,i)=>(raw.length<=12?((mask>>i)&1):rand()>.5)?l.push(room):r.push(room));
  if((!l.length||!r.length)&&raw.length>1)continue;
  let lm=Math.max(0,...l.map(t=>t.minW+wall)),rm=Math.max(0,...r.map(t=>t.minW+wall));if(lm+rm>usable+.00001)continue;
  if([l,r].some(a=>a.reduce((s,t)=>s+t.minD+wall,0)>b.h+.00001))continue;
  const ratios=[.5,.4,.6,.32,.68,l.reduce((a,t)=>a+t.area,0)/raw.reduce((a,t)=>a+t.area,0)];
  for(const ratio of ratios){
   let lw=!l.length?0:!r.length?usable:Math.min(usable-rm,Math.max(lm,usable*ratio)),rw=usable-lw;
   const key=l.map(x=>x.id).join(',')+'|'+lw.toFixed(2);if(seen.has(key))continue;seen.add(key);
   let rooms=[];
   for(const [group,x,w] of [[l,b.x,lw],[r,b.x+lw+cw,rw]]){
    // Bedrooms toward rear, public rooms toward road. Variation via partitions.
    group.sort((a,b)=>(a.type==='Bedroom'?0:a.type==='Bathroom'?1:2)-(b.type==='Bedroom'?0:b.type==='Bathroom'?1:2));
    let extra=b.h-group.reduce((s,t)=>s+t.minD+wall,0),weights=group.map(t=>Math.max(1,t.area/(w-wall)-t.minD)),sum=weights.reduce((a,b)=>a+b,0),y=b.y;
    group.forEach((t,i)=>{let h=t.minD+wall+extra*weights[i]/sum;rooms.push({...t,x,y,w,h});y+=h});
   }
   rooms.push({id:'corridor',type:'Circulation',name:'Hall / circulation',x:b.x+lw,y:b.y,w:cw,h:b.h});
   if(!validate(p,rooms).length)candidates.push({rooms,score:score(p,rooms)});
  }
 }
 candidates.sort((a,b)=>b.score-a.score);
 let plans=[], signatures=new Set();
 for(const c of candidates){let signature=c.rooms.filter(x=>x.type!=='Circulation').map(x=>x.type+':'+(x.x< c.rooms.at(-1).x?'L':'R')).join('|');if(signatures.has(signature)&&plans.length<Math.min(3,p.count)&&raw.length>1)continue;signatures.add(signature);plans.push({...c,id:'p'+plans.length,name:['Balanced layout','Alternative layout','Spatial variation','Alternative layout'][plans.length%4]});if(plans.length>=Math.min(20,Math.max(1,Math.floor(p.count))))break}
 return {plans,reason:plans.length?'':'No feasible two-sided corridor layout. Try a wider plot, smaller room minima or fewer rooms.'};
}
export function updateScore(p,plan){return score(p,plan.rooms)}
