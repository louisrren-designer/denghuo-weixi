// Structural fixtures; browser interaction and actual glyph wrapping still need viewport QA.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const css=fs.readFileSync('ui-polish.css','utf8').replace(/\/\*[\s\S]*?\*\//g,'');
const old=fs.readFileSync('style.css','utf8');
const ui=fs.readFileSync('ui.js','utf8');
let level=0;
for(const c of css){if(c==='{') level++;if(c==='}') level--;assert.ok(level>=0);}
assert.equal(level,0,'balanced style blocks');
assert.match(old,/grid-template-columns:repeat\(7,minmax\(0,1fr\)\);grid-template-rows:repeat\(9,minmax\(0,1fr\)\)/);
assert.match(ui,/i<63/);
assert.doesNotMatch(css,/\.clean-board \.board\s*\{[^}]*grid-template/);
const block=(selector)=>css.split(selector+' {')[1].split('}')[0];
const num=(str,k)=>Number(str.match(new RegExp('(?:^|[;\\s])'+k+':([0-9]+)px'))[1]);
const nav=block('.storm-room .scene-control.walk-nav');
const board=block('.clean-board .board');
const button=block('.clean-board .cardfoot .done');
const rack=block('.clean-board .rack');
const ticket=block('.clean-board .ticketbar');
assert.equal(num(rack,'top')+num(rack,'height'),415);
assert.ok(num(ticket,'top')>=415);
assert.ok(num(ticket,'top')+num(ticket,'height')<468);
assert.match(css,/\.storm-room \.task-nav-caption\s*\{[^}]*white-space:normal/);
assert.match(css,/\.vn-scene:not\(\.vn-prologue\)/);
assert.match(css,/\.warehouse-rack \.shelf-slot\s*\{[^}]*height:122px/);
assert.ok(!css.includes('pointer-events'));
const test=(w,h)=>{
 const scale=Math.min(w/720,h/1560);
 const cell=(720-num(board,'left')-num(board,'right')-2*num(board,'padding')-4-6*num(board,'gap'))/7;
 const home=num(nav,'height')*scale,deliver=num(button,'height')*scale;
 assert.ok(home>=44);
 assert.ok(deliver>=24);
 assert.ok(cell*scale>33);
 console.log(`${w}×${h}: nav ${home.toFixed(1)}px; delivery ${deliver.toFixed(1)}px; each of 7 cells ${(cell*scale).toFixed(1)}px wide`);
};
[[320,568],[360,740],[390,844]].forEach(x=>test(...x));
assert.match(ui,/Grip\.mode\(G,s\.cells,sel\?\?-1,i\)==='merge'/);
assert.match(ui,/classList\.toggle\('behind-ready',waiting\)/);
