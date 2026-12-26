// SI units: metres, seconds. Positive y points upward.
function position(y0, v0, g, t) { return y0 + v0*t - 0.5*g*t*t; }
function velocity(v0, g, t) { return v0-g*t; }
// Initial velocity needed to pass through two positions in a given time.
function solveArc(y0, y1, duration, g=9.81) {
  if (![y0,y1,duration,g].every(Number.isFinite) || duration<=0 || g<=0) throw new RangeError('Invalid arc parameters');
  const v0=(y1-y0+0.5*g*duration*duration)/duration;
  return {v0, arrivalVelocity:velocity(v0,g,duration)};
}
// Check a sequence of impacts on stationary horizontal surfaces without external impulses.
function validateImpacts(impacts, options={}) {
  const g=options.gravity??9.81, e=options.restitution??0.8, tolerance=options.tolerance??0.01;
  if (!Number.isFinite(g)||g<=0||!Number.isFinite(e)||e<0||e>1||!Number.isFinite(tolerance)||tolerance<0) throw new RangeError('Invalid physics parameters');
  if (!Array.isArray(impacts)||impacts.some(p=>!Number.isFinite(p.time)||!Number.isFinite(p.height))) throw new RangeError('Invalid impact');
  const arcs=[], issues=[];
  for(let i=1;i<impacts.length;i++) {
    const a=impacts[i-1],b=impacts[i];
    if(b.time<=a.time) throw new RangeError('Impact times must strictly increase');
    const arc=solveArc(a.height,b.height,b.time-a.time,g);arcs.push(arc);
    if(arc.v0 < -tolerance) issues.push({index:i-1,reason:'departure_is_downward'});
    if(arc.arrivalVelocity >= -tolerance) issues.push({index:i,reason:'arrival_is_not_downward'});
    if(i>1){const expected=-e*arcs[i-2].arrivalVelocity;if(Math.abs(arc.v0-expected)>tolerance) issues.push({index:i-1,reason:'restitution_mismatch',expected,actual:arc.v0});}
  }
  return {valid:issues.length===0,arcs,issues,assumptions:'stationary horizontal surfaces; constant gravity; no drag or external impulses'};
}
module.exports={position,velocity,solveArc,validateImpacts};
