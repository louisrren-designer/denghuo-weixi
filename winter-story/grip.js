// Coordinates are in one common design space. The grip remains stable after pickup.
const Grip=(()=>{
 function mode(G,cells,from,to){if(to<0||from===to||G.isTool(cells[to]))return 'invalid';
  return cells[from]===cells[to]?G.upgrade[cells[from]]?'merge':'invalid':cells[to]?'swap':'place'}
 function slot(x,y,g,nx=7,ny=9){if(x<g.x||y<g.y||x>g.x+(nx-1)*g.sx+g.w||y>g.y+(ny-1)*g.sy+g.h)return -1;
  const col=Math.max(0,Math.min(nx-1,Math.round((x-g.x-g.w/2)/g.sx)));
  const row=Math.max(0,Math.min(ny-1,Math.round((y-g.y-g.h/2)/g.sy)));
  return row*nx+col;
 }
 // Resolve near seams with the same rule on preview and release. A drop well
 // inside another cell retains its original swap/place behavior.
 function resolve(G,cells,from,x,y,g,nx=7,ny=9){
  const direct=slot(x,y,g,nx,ny);
  if(!G.upgrade[cells[from]]||mode(G,cells,from,direct)==='merge')return direct;
  const reach=Math.min(g.sx,g.sy)*.15;
  let best=direct,score=Infinity;
  for(let i=0;i<cells.length;i++){
   if(i===from||cells[i]!==cells[from])continue;
   const u=g.x+(i%nx)*g.sx,v=g.y+Math.floor(i/nx)*g.sy;
   const dx=Math.max(u-x,0,x-(u+g.w)),dy=Math.max(v-y,0,y-(v+g.h));
   if(Math.hypot(dx,dy)>reach)continue;
   const d=Math.hypot(x-u-g.w/2,y-v-g.h/2);
   if(d<score){score=d;best=i;}
  }
  return best;
 }
 return {mode,slot,resolve};
})();
