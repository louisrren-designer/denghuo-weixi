function paintSnow2d(ctx,t){
 ctx.clearRect(0,0,852,280);
 const s=t*.001;
 for(let i=1;i<=70;i++){
  const h=(a,n)=>((a*n+5977)%10427)/10427,q=h(i,2089),angle=s*.84+i;
  const x=((h(i,6437)*920-s*(9+q*30)+Math.sin(angle)*17)%920+920)%920-34;
  const y=((h(i,7607)*310+s*(12+q*41))%310)-12;
  const r=.55+q*1.7;ctx.fillStyle='rgba(225,236,255,'+(.27+q*.45)+')';
  ctx.beginPath();ctx.ellipse(x,y,r*.83,r*1.3,-.31,0,Math.PI*2);ctx.fill();
 }
}
