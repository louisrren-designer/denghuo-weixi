// Route points in free floor space; no waypoint goes through a prop or wall.
const Walk=(()=>{
 const stations={
  hall:{p:[-.22,1.55,5.23],look:[-.64,.35,-1.65]},
  junction:{p:[1.27,1.58,3.73],look:[1.06,1.17,.05]},
  food:{p:[.74,1.50,4.06],look:[-.47,.42,3.05]},
  leftHall:{p:[-2.94,1.76,4.64],look:[-2.94,1.37,1.5]},
  west:{p:[-2.99,1.6,.40],look:[-2.52,1.26,-2.2]},
  water:{p:[-2.83,1.51,-.66],look:[-2.43,.55,-2.41]},
  light:{p:[1.10,2.00,3.99],look:[1.14,.77,-1.18]},
  desk:{p:[.53,1.40,2.99],look:[-.11,.49,1.76]},
  power:{p:[2.12,1.50,2.01],look:[1.49,.34,.48]},
  aisle:{p:[3.57,1.67,1.46],look:[2.10,1.28,-2.02]},
  side:{p:[3.60,1.75,-1.36],look:[2.0,1.64,-6.35]},
  window:{p:[2.67,1.73,-2.32],look:[2.80,1.23,-8.05]},
  view:{p:[1.56,1.66,-3.23],look:[2.12,1.86,-8.2]},
 };
 const edge={hall:['junction','leftHall'],leftHall:['hall','west'],west:['leftHall','water'],water:['west'],junction:['hall','desk','power','food','light'],light:['junction'],food:['junction'],desk:['junction'],power:['junction','aisle'],aisle:['power','side'],side:['aisle','window'],window:['side','view'],view:['window']};
 function route(a,b){if(!(a in stations)||!(b in stations))return [];const queue=[[a]],seen=new Set([a]);while(queue.length){const path=queue.shift(),last=path.at(-1);if(last===b)return path.slice(1);for(const n of edge[last])if(!seen.has(n)){seen.add(n);queue.push([...path,n]);}}return [];}
 const anchor={desk:[.02,.74,1.91],power:[1.43,.74,.69],window:[2.69,1.29,-4.61],water:[-2.42,1.03,-2.39],food:[-.46,.79,3.07]};
 return {stations,route,anchor};
})();
