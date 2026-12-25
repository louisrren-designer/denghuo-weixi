const sceneSymbols=['lounge','supplies','window','storage','house','facility','open','lock','cubby'];
function sceneSymbol(key){
 const i=sceneSymbols.indexOf(key),e=node('i','scene-symbol scene-'+key);e.setAttribute('aria-hidden','true');
 if(i>=0)e.style.backgroundPosition=((i%3)*50)+'% '+(Math.floor(i/3)*50)+'%';
 return e;
}
function sceneButton(label,fn,prop,cls='',shown=label){
 const b=button(label,fn,'scene-control '+cls,'');b.append(sceneSymbol(prop));
 if(shown)b.append(node('span','scene-caption',shown));return b;
}
