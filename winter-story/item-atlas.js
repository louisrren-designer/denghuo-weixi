// Sprite sheet cells in row-major order. Positioning uses the original painted atlas.
const assetOrder=['fans','box','bag','music','cash','pile','chest','fan','twins','jade','scent','harp','pipa','module','stock','home'];
function paintedIcon(kind){
 const index=assetOrder.indexOf(kind),img=node('span','item-paint');
 img.setAttribute('aria-hidden','true');
 if(index>=0){img.style.backgroundPosition=(index%4)*(100/3)+'% '+Math.floor(index/4)*(100/3)+'%';}
 else img.hidden=true;
 return img;
}
