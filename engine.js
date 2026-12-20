// One tick represents one simulated second. Both controllers receive identical arrivals.
const Flow = (() => {
  const lanes = ['North', 'East', 'South', 'West'];
  const loads = {Morning:[.66,.13,.23,.12], Balanced:[.22,.22,.22,.22], Evening:[.12,.2,.14,.66]};
  function random(seed) {
    return () => { seed = (Math.imul(seed,1664525)+1013904223) >>> 0; return seed/4294967296; };
  }
  function controller(initial, adaptive) {
    const opening=adaptive ? initial.indexOf(Math.max(...initial)) : 0;
    return {adaptive, q:initial.map(n=>Array(n).fill(0)), lane:opening, phase:'Green', left:adaptive?duration(initial[opening]):15,
      time:0, served:0, delay:0, priority:null, cleared:null, reason:'Opening '+lanes[opening]+' phase', log:[]};
  }
  function duration(count) { return Math.max(5,Math.min(24,count+3)); }
  function pick(c) {
    if (!c.adaptive) return (c.lane+1)%4;
    if (c.priority !== null) return c.priority;
    const scores=c.q.map(q=>q.length ? q.length+0.55*(c.time-q[0]) : -1);
    if(Math.max(...scores)<0) return (c.lane+1)%4;
    return scores.indexOf(Math.max(...scores));
  }
  function record(c, msg) { c.reason=msg; c.log.unshift([c.time,msg]); c.log.length=Math.min(40,c.log.length); }
  function step(c, arrivals) {
    c.time++;
    arrivals.forEach((n,i)=>{for(let j=0;j<n;j++) c.q[i].push(c.time);});
    c.cleared=null;
    if(c.phase==='Green'){
      if(c.priority===c.lane){
        c.priority=null; c.cleared=c.time;
        record(c,lanes[c.lane]+' ambulance passed');
      } else if(c.q[c.lane].length){ c.q[c.lane].shift(); c.served++; }
      if(c.adaptive && c.priority!==null && c.priority!==c.lane) c.left=1;
    }
    c.delay+=c.q.reduce((n,q)=>n+q.length,0)+(c.priority!==null?1:0);
    if(--c.left>0) return;
    if(c.phase==='Green'){ c.phase='Amber'; c.left=3; }
    else if(c.phase==='Amber'){ c.phase='All red'; c.left=2; }
    else {
      c.lane=pick(c); c.phase='Green'; c.left=c.adaptive?duration(c.q[c.lane].length):15;
      record(c,lanes[c.lane]+' green · '+c.left+' s · '+(!c.adaptive?'fixed rotation':c.priority!==null?'ambulance priority':'queue and wait score'));
    }
  }
  return {lanes,loads,controller,random,step,record};
})();
if(typeof module!=='undefined') module.exports=Flow;
