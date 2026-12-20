'use strict';
const $=id=>document.getElementById(id);
const {lanes,loads}=Flow;
const starts={Morning:[17,4,7,3],Balanced:[8,8,8,8],Evening:[4,7,3,17]};
let adaptive,fixed,rng,initial,custom=null,running=true,handle,requestAt,waits,requests,arrivals;
function reset(){
  initial=(custom||starts[$('load').value]).slice();
  adaptive=Flow.controller(initial,true);fixed=Flow.controller(initial,false);
  rng=Flow.random(2026);requestAt=null;waits=[null,null];requests=[];arrivals=[0,0,0,0];
  Flow.record(adaptive,'Run started · '+lanes[adaptive.lane]+' green');
  $('notice').textContent='Choose a lane to test emergency priority.';
  $('imported').textContent=custom?'Imported starting queues: '+custom.join(' / '):'Using the built-in '+$('load').value.toLowerCase()+' queues.';
  running=true; schedule();render();
}
function schedule(){clearInterval(handle);if(running)handle=setInterval(tick,1000/Number($('speed').value));}
function tick(){
  const adds=loads[$('load').value].map(p=>Number(rng()<p));
  adds.forEach((v,i)=>arrivals[i]+=v);
  [adaptive,fixed].forEach((c,i)=>{Flow.step(c,adds);if(c.cleared!==null)waits[i]=c.time-requestAt;});
  if(adaptive.cleared!==null)$('notice').textContent='Ambulance cleared in '+waits[0]+' simulated seconds. Baseline wait appears in Analytics.';
  render();
}
function timestamp(t){return Math.floor(t/60).toString().padStart(2,'0')+':'+(t%60).toString().padStart(2,'0');}
function draw(){
 const ctx=$('road').getContext('2d'),w=840,h=420;
 ctx.fillStyle='#1b322b';ctx.fillRect(0,0,w,h);
 // Parcel outlines and park trees around the simulated crossing.
 for(let x=8;x<w;x+=60)for(let y=10;y<h;y+=45){
  ctx.fillStyle=(x+y)%3?'#223f34':'#294c3b';ctx.fillRect(x,y,49,33);
  ctx.strokeStyle='#335244';ctx.strokeRect(x,y,49,33);
 }
 ctx.save();ctx.translate(420,210);
 for(let i=0;i<4;i++){
  ctx.save();ctx.rotate(i*Math.PI/2);
  ctx.fillStyle='#70907d';ctx.fillRect(-56,-430,112,430);
  ctx.fillStyle='#34443f';ctx.fillRect(-52,-430,104,430);
  ctx.setLineDash([10,12]);ctx.strokeStyle='#b2beab';ctx.beginPath();ctx.moveTo(0,-430);ctx.lineTo(0,-56);ctx.stroke();ctx.setLineDash([]);
  for(let x=-47;x<50;x+=12){ctx.fillStyle='#9daea0';ctx.fillRect(x,-64,6,12);}
  ctx.restore();
 }
 ctx.fillStyle='#34443f';ctx.fillRect(-52,-52,104,104);
 for(let i=0;i<4;i++){
  ctx.save();ctx.rotate(i*Math.PI/2);
  let color=adaptive.lane===i && adaptive.phase==='Green'?'#b9f479':adaptive.lane===i && adaptive.phase==='Amber'?'#ffcf67':'#ff786c';
  ctx.fillStyle='#142620';ctx.fillRect(51,-84,18,22);ctx.fillStyle=color;ctx.beginPath();ctx.arc(60,-73,5,0,2*Math.PI);ctx.fill();
  const capacity=i%2?18:9;
  for(let n=0;n<Math.min(adaptive.q[i].length,capacity);n++){
   const x=8+(n%2)*21,y=-91-Math.floor(n/2)*25;
   ctx.fillStyle=['#e3dabb','#8bc4b9','#e5aa75','#abc9dc'][(adaptive.q[i][n]+n+i)%4];ctx.fillRect(x,y,13,21);
   ctx.fillStyle='#485b54';ctx.fillRect(x+2,y+5,9,6);
  }
  if(adaptive.priority===i){ctx.fillStyle='white';ctx.fillRect(29,-91,15,23);ctx.fillStyle='#d44440';ctx.fillRect(35,-86,3,12);ctx.fillRect(31,-82,11,4);}
  ctx.restore();
 }
 ctx.restore();
 const labels=[[495,29],[745,150],[495,394],[20,150]];
 ctx.font='bold 15px monospace';labels.forEach(([x,y],i)=>{ctx.fillStyle='#cee9cd';ctx.fillText(lanes[i].toUpperCase(),x,y);});
}
function render(){
 $('pause').textContent=running?'Pause':'Resume';
 $('clock').textContent='T + '+timestamp(adaptive.time);
 $('phase').textContent=(adaptive.phase==='All red'?'All red':lanes[adaptive.lane]+' '+adaptive.phase.toLowerCase())+' · '+adaptive.left+' s left';
 $('register').innerHTML=lanes.map((l,i)=>{const q=adaptive.q[i],s=adaptive.lane===i && adaptive.phase!=='All red'?adaptive.phase:'Red';return '<tr><td>'+l+'</td><td>'+q.length+'</td><td>'+(q.length?adaptive.time-q[0]:0)+' s</td><td><span class="signal '+s+'">'+s+'</span></td></tr>';}).join('');
 $('events').innerHTML=adaptive.log.map(([t,m])=>'<div class="event"><b>'+timestamp(t)+'</b>'+m+'</div>').join('');
 $('metrics').innerHTML=[adaptive,fixed].map((c,i)=>'<tr><td>'+(i?'Fixed':'Adaptive')+'</td><td>'+c.served+'</td><td>'+c.delay.toLocaleString()+'</td><td>'+(c.priority!==null?'Pending':waits[i]===null?'—':waits[i]+' s')+'</td></tr>').join('');
 $('send').disabled=adaptive.priority!==null||fixed.priority!==null;
 draw();
}
$('send').onclick=()=>{
 const lane=$('direction').selectedIndex;requestAt=adaptive.time;requests.push({second:requestAt,lane:lanes[lane]});
 adaptive.priority=fixed.priority=lane;Flow.record(adaptive,lanes[lane]+' ambulance requested');
 $('notice').textContent='Priority requested on the '+lanes[lane].toLowerCase()+' approach.'+(running?'':' Resume to advance.');
 render();
};
$('pause').onclick=()=>{running=!running;schedule();render();};
$('speed').onchange=schedule;$('restart').onclick=reset;
$('load').onchange=()=>{custom=null;$('snapshot').value='';reset();};
$('snapshot').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 try{
  if(file.size>100000)throw Error();
  const d=JSON.parse(await file.text());
  const q=lanes.map(l=>d.counts[l.toLowerCase()]);
  if(!q.every(n=>Number.isInteger(n)&&n>=0&&n<=500))throw Error();
  custom=q;reset();
 }catch{$('imported').textContent='Invalid snapshot. Include north, east, south and west integer counts from 0 to 500 inside counts.';}
};
$('download').onclick=()=>{
 const summary=c=>({served:c.served,queued:c.q.map(q=>q.length),waiting_vehicle_seconds:c.delay,ambulance_pending:c.priority!==null});
 const report={scenario:$('load').value,seed:2026,seconds:adaptive.time,initial,arrivals,requests,last_ambulance_wait:[...waits],adaptive:summary(adaptive),fixed:summary(fixed)};
 const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='smartflow-run.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
reset();
