const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const nodes=new Map();const node=()=>({style:{},textContent:'',innerHTML:'',childNodes:[],querySelectorAll:()=>[],replaceChildren(){},getContext:()=>({})});
const context=vm.createContext({document:{querySelector:s=>{if(!nodes.has(s))nodes.set(s,node());return nodes.get(s)}},window:{addEventListener(){}},requestAnimationFrame(){},setTimeout(){},clearTimeout(){},Math,console});
vm.runInContext(fs.readFileSync('web/game.js','utf8'),context);
const run=s=>vm.runInContext(s,context);
function setup(){run("count=4;start();mode='playing';overlay.innerHTML='';");}
setup();assert.equal(run('players.filter(p=>p.impostor).length'),1);assert.equal(run('crew().every(p=>new Set(p.tasks).size===3)'),true);
run('crew().forEach(p=>p.completed=[...p.tasks]);updateProgress()');assert.equal(run('mode'),'ended');assert.match(nodes.get('#overlay').innerHTML,/Crewmates win/);
setup();run('crew().forEach(p=>p.alive=false);checkKills()');assert.match(nodes.get('#overlay').innerHTML,/Impostor wins/);
setup();run("votes=[String(players.findIndex(p=>p.impostor)),String(players.findIndex(p=>p.impostor)),'skip'];resolveVote()");assert.match(nodes.get('#overlay').innerHTML,/Crewmates win/);
setup();run("votes=['0','1','skip','skip'];resolveVote()");assert.equal(run('living().length'),4);
setup();run("votes=['0','0','1','1'];resolveVote()");assert.equal(run('living().length'),4);
setup();run("let ghost=crew()[0];ghost.alive=false;ghost.x=stations[ghost.tasks[0]].x;ghost.y=stations[ghost.tasks[0]].y;keys[ghost.action]=true;for(let n=0;n<82;n++)update(.05)");assert.equal(run('ghost.completed.length'),1);
setup();run("let imp=players.find(p=>p.impostor),victim=crew()[0];imp.x=victim.x=400;imp.y=victim.y=280;imp.cooldown=0;keys[imp.action]=true;for(let n=0;n<13;n++)update(.05)");assert.equal(run('victim.alive'),false);assert.equal(run('bodies.length'),1);assert.ok(run('imp.cooldown>9 && imp.cooldown<=10'));
run("keys={};let reporter=crew().find(p=>p.alive);reporter.x=bodies[0].x;reporter.y=bodies[0].y;keys[reporter.action]=true;for(let n=0;n<13;n++)update(.05)");assert.equal(run('mode'),'meeting');assert.ok(run('players.every(p=>Math.abs(dist(p,button)-75)<.001)'));
console.log('8 round checks passed: roles, tasks, elimination, ejection, skip, tie, ghost tasks, attack/report.');
