export function scrollDistance(scrollWidth,clientWidth){return Math.max(0,scrollWidth-clientWidth);}

export function scrollLeg(position,distance,direction=1,speed=36){const from=Math.min(distance,Math.max(0,position));if(distance<=1)return null;const next=from<=1?1:from>=distance-1?-1:direction<0?-1:1;const to=next>0?distance:0;return {from,to,direction:next,duration:Math.max(400,Math.abs(to-from)/Math.max(1,speed)*1000)};}

export function scrollPosition(leg,elapsed){const t=Math.min(1,Math.max(0,elapsed/leg.duration));const edge=.12;const progress=t<edge?t*t/(2*edge*(1-edge)):t>1-edge?1-(1-t)*(1-t)/(2*edge*(1-edge)):(t-edge/2)/(1-edge);return leg.from+(leg.to-leg.from)*progress;}
