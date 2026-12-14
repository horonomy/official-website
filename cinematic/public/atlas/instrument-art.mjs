// Original Horonom artifact: fictional observatory iconography, not a reproduction
// of any living culture's sacred objects. Bake the hand-worked layers once.
const T=Math.PI*2,R=1024,S=2048;
const polar=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r];
const surface=()=>{const c=document.createElement('canvas');c.width=c.height=S;return c};
function random(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
function circle(g,r){g.beginPath();g.arc(0,0,r,0,T)}
function band(g,lo,hi){g.beginPath();g.arc(0,0,hi,0,T);g.arc(0,0,lo,0,T,true)}
function stroke(g,r,color,w=1){circle(g,r);g.strokeStyle=color;g.lineWidth=w;g.stroke()}
function metal(g,lo,hi,colors){
 const v=g.createRadialGradient(-18,-27,lo*.72,0,0,hi);colors.forEach(([at,c])=>v.addColorStop(at,c));band(g,lo,hi);g.fillStyle=v;g.fill('evenodd');
 stroke(g,hi-1,'#140e09',5);stroke(g,hi-5,'#e5bf77',2.5);stroke(g,hi-11,'#80532e',3);if(lo){stroke(g,lo+2,'#130f0b',5);stroke(g,lo+7,'#c39d5b',2)}
}
const bronze=[[0,'#302019'],[.32,'#765033'],[.62,'#b0884f'],[.80,'#66472c'],[.94,'#d5b477'],[1,'#473122']];
const dark=[[0,'#1a2422'],[.33,'#253a36'],[.68,'#304740'],[.91,'#182d2c'],[1,'#0c1b1a']];
function relief(g,path,w=3,light='#d5ac6e',shade='#100d0a'){
 g.save();g.translate(1.7,2.5);g.beginPath();path(g);g.lineWidth=w+2;g.strokeStyle=shade;g.stroke();g.restore();g.beginPath();path(g);g.lineWidth=w;g.strokeStyle=light;g.stroke();
}
function radial(g,n,fn){for(let i=0;i<n;i++){g.save();g.rotate(i*T/n);fn(i);g.restore()}}
function wear(g,lo,hi,seed,count=10000){
 const rnd=random(seed);g.save();band(g,lo,hi);g.clip('evenodd');
 for(let i=0;i<count;i++){const a=rnd()*T,r=Math.sqrt(lo*lo+rnd()*(hi*hi-lo*lo)),[x,y]=polar(a,r),k=rnd();g.fillStyle=k<.34?'rgba(13,11,9,.19)':k<.68?'rgba(233,194,120,.13)':'rgba(49,101,84,.12)';g.fillRect(x,y,.8+rnd()*3.8,.7+rnd()*2.1)}
 // Oxidation accumulates in irregular patches; burnished edges remain bright.
 for(let i=0;i<58;i++){const a=rnd()*T,r=lo+(hi-lo)*rnd(),[x,y]=polar(a,r),size=13+rnd()*55,v=g.createRadialGradient(x,y,0,x,y,size);v.addColorStop(0,'rgba(17,67,57,.20)');v.addColorStop(1,'rgba(17,67,57,0)');g.fillStyle=v;g.fillRect(x-size,y-size,2*size,2*size)}
 g.lineWidth=1.1;for(let i=0;i<180;i++){const a=rnd()*T,r=lo+(hi-lo)*rnd(),[x,y]=polar(a,r),len=3+rnd()*24;g.strokeStyle=rnd()<.45?'#e0ba7139':'#130e0b50';g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a+.8)*len,y+Math.sin(a+.8)*len);g.stroke()}g.restore();
}
function gem(g,x,y,r,green=true){
 g.save();g.translate(x,y);g.shadowColor='#030906';g.shadowBlur=8;g.shadowOffsetY=4;circle(g,r+7);g.fillStyle='#2f2116';g.fill();g.shadowBlur=0;g.shadowOffsetY=0;circle(g,r+5);const rim=g.createLinearGradient(-r,-r,r,r);rim.addColorStop(0,'#f5d99d');rim.addColorStop(.38,'#9b713d');rim.addColorStop(.7,'#352419');rim.addColorStop(1,'#c79854');g.fillStyle=rim;g.fill();
 circle(g,r);const v=g.createRadialGradient(-r*.33,-r*.38,0,0,0,r);v.addColorStop(0,green?'#c1edd2':'#f5e3af');v.addColorStop(.23,green?'#569f87':'#d49c55');v.addColorStop(.69,green?'#20584c':'#7b4520');v.addColorStop(1,'#10241d');g.fillStyle=v;g.fill();g.strokeStyle='#170f0a';g.lineWidth=2;g.stroke();g.restore();
}
// Stepped geometric marks and botanical filigree are invented for this object.
function glyph(g,n,r=17){relief(g,p=>{p.moveTo(-r,-r*.8);p.lineTo(-r*.45,-r*.8);p.lineTo(-r*.45,-r*.2);p.lineTo(r*.15,-r*.2);p.lineTo(r*.15,-r*.8);p.lineTo(r,-r*.8);p.moveTo(-r,r*.65);p.lineTo(0,n%2?-r*.13:r);p.lineTo(r,r*.65);if(n%3===0){p.moveTo(0,-r);p.lineTo(0,r)}else{p.moveTo(-r*.45,r*.18);p.lineTo(r*.45,r*.18)}},2.7,'#d6ba7e')}
function rosette(g,r,n,color){for(let i=0;i<n;i++){g.save();g.rotate(i*T/n);relief(g,p=>{p.moveTo(r*.15,0);p.bezierCurveTo(r*.40,-r*.22,r*.78,-r*.16,r,0);p.bezierCurveTo(r*.78,r*.16,r*.40,r*.22,r*.15,0)},2.4,color);g.restore()}}
function medallion(g,r,idx){metal(g,0,r,bronze);metal(g,r*.65,r*.83,dark);stroke(g,r*.59,'#3e2818',3);g.save();g.scale(.75,.75);glyph(g,idx,r*.46);g.restore()}
// The same contour is used for the etched relief and its selected-only lighting mask.
function plaque(p){p.moveTo(310,-82);p.lineTo(412,-157);p.lineTo(634,-270);p.lineTo(716,-170);p.lineTo(736,0);p.lineTo(716,170);p.lineTo(634,270);p.lineTo(412,157);p.lineTo(310,82);p.closePath()}
function shadeLayer(g,color){
 g.save();g.globalCompositeOperation='source-atop';g.fillStyle=color;
 g.fillRect(-R,-R,S,S);g.restore();
}
export function plaqueScale(count){return Math.min(1,Math.tan(Math.PI/count-.035)/Math.tan(Math.PI/7-.035))}
export function drawPlaqueFocus(g,r,strength,name,figure,count=7){
 g.save();g.scale(r/R,r/R*plaqueScale(count));g.beginPath();plaque(g);g.clip();
 g.globalCompositeOperation='screen';g.globalAlpha=strength;
 const wash=g.createRadialGradient(555,8,12,555,8,280);
 wash.addColorStop(0,'rgba(231,183,100,.30)');
 wash.addColorStop(.54,'rgba(138,151,109,.16)');
 wash.addColorStop(1,'rgba(138,151,109,0)');
 g.fillStyle=wash;g.fillRect(300,-275,450,550);
 g.beginPath();plaque(g);g.strokeStyle='rgba(226,181,109,.44)';g.lineWidth=8;g.stroke();
 // Only the selected plaque's star map and lettering get a second, emissive pass.
 g.translate(584,0);g.lineCap='round';g.lineJoin='round';
 const nodes=new Map();
 g.beginPath();for(const line of figure.lines)for(let j=0;j<line.length;j++){
  const q=line[j];if(j)g.lineTo(...q);else g.moveTo(...q);nodes.set(q.join(','),q);
 }
 g.strokeStyle='rgba(255,219,146,.73)';g.lineWidth=2.9;g.stroke();
 if(!nodes.size)nodes.set('star',[0,0]);
 g.shadowColor='#ffe3a0';g.shadowBlur=r*.012;
 for(const [x,y] of nodes.values())circleAt(g,x,y,4.3,'#ffdf99b3');
 g.shadowBlur=0;g.font='24px Georgia';g.textAlign='center';g.textBaseline='middle';
 g.fillStyle='#ffd996ac';
 const words=name==='AI Agent Assembly'?['AI Agent','Assembly']:name==='Libra Governor'?['Libra','Governor']:[name];
 words.forEach((word,j)=>g.fillText(word,0,132+j*25));
 g.restore();
}
export function craftInstrument(items,figure,contextOptions){
 const face=surface(),g=face.getContext('2d',contextOptions);g.translate(R,R);
 // Deep green-black enamel with golden channels and a raised radial plaque for each public system.
 metal(g,0,916,dark);wear(g,0,912,23,19000);
 const night=g.createRadialGradient(-220,-270,20,0,0,910);night.addColorStop(0,'#47726528');night.addColorStop(.65,'#10221c18');night.addColorStop(1,'#000b');circle(g,910);g.fillStyle=night;g.fill();
 metal(g,811,910,bronze);wear(g,814,906,122,5300);metal(g,826,888,dark);wear(g,829,885,74,3200);
 radial(g,56,i=>{g.translate(857,0);g.rotate(Math.PI/2);glyph(g,i,13)});
 for(const r of [808,800,785,765])stroke(g,r,r===800?'#e7c28a':'#89643c',r===800?3.6:1.7);
 radial(g,360,i=>{const a=i%10===0?767:i%5===0?775:782;g.strokeStyle=i%10===0?'#e6c686':'#ae905b';g.lineWidth=i%10===0?2.5:1;g.beginPath();g.moveTo(a,0);g.lineTo(797,0);g.stroke()});
 g.font='17px Georgia';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#f1d59b';radial(g,36,i=>{g.translate(747,0);g.rotate(Math.PI/2);g.fillText(String(i*10).padStart(3,'0'),0,0)});
 const n=items.length,sector=T/n,figures=items.map(p=>figure(p.group,p.figures,246,205));
 for(let i=0;i<n;i++){const p=items[i];g.save();g.rotate(i*sector);g.scale(1,plaqueScale(n));
  // Sculpted plaques: inset faceted shape, dark stone centre, raised bronze rim.
  g.save();g.shadowColor='#000b';g.shadowBlur=14;g.shadowOffsetY=8;g.beginPath();plaque(g);g.fillStyle='#191c16';g.fill();g.restore();
  const panel=g.createLinearGradient(320,-170,705,230);panel.addColorStop(0,'#35574b');panel.addColorStop(.42,'#192e2b');panel.addColorStop(.78,'#12221f');panel.addColorStop(1,'#3b5140');g.beginPath();plaque(g);g.fillStyle=panel;g.fill();relief(g,plaque,7,'#a78450');
  g.save();g.translate(530,0);g.scale(.91,.90);g.translate(-530,0);relief(g,plaque,2,'#d8b77a');g.restore();
  // Faint incised compass and twin botanical channels within the recessed stone.
  g.save();g.translate(584,0);stroke(g,114,'#c3b27b25',1.5);stroke(g,104,'#d5b9781c',1.4);g.globalAlpha=.18;rosette(g,98,8,'#b9a16b');g.restore();
  for(const side of [-1,1]){g.save();g.translate(420,side*72);g.scale(1,side);g.globalAlpha=.68;relief(g,p=>{p.moveTo(0,0);p.bezierCurveTo(30,6,75,36,95,74);p.moveTo(29,13);p.quadraticCurveTo(28,41,56,38);p.quadraticCurveTo(48,22,29,13);p.moveTo(57,35);p.quadraticCurveTo(67,16,83,22);p.quadraticCurveTo(79,37,57,35);p.moveTo(76,53);p.quadraticCurveTo(72,80,103,79);p.quadraticCurveTo(93,58,76,53)},2.1,'#ba9b65');g.restore()}
  g.save();g.beginPath();plaque(g);g.clip();const pat=random(200+i);for(let j=0;j<1250;j++){const x=315+pat()*425,y=(pat()-.5)*550;g.fillStyle=pat()<.55?'#090f0c26':'#c0bc8520';g.fillRect(x,y,1+pat()*3,1+pat()*1.5)}g.restore();
  // Ornament and catalogue marks share one radial sector but never fake star coordinates.
  g.save();g.translate(394,0);g.rotate(Math.PI/2);glyph(g,i,17);g.restore();
  g.save();g.translate(584,0);const f=figures[i],seen=new Map();g.lineJoin='round';g.lineCap='round';
  for(const l of f.lines){relief(g,path=>{l.forEach((q,j)=>{j?path.lineTo(...q):path.moveTo(...q);seen.set(q.join(','),q)})},3.5,'#e5d5a4','#0d1a16')}
  if(!seen.size)seen.set('star',[0,0]);for(const [x,y] of seen.values()){g.shadowColor='#e8cb87';g.shadowBlur=9;circleAt(g,x,y,4.2,'#fff1c8');g.shadowBlur=0;circleAt(g,x,y,1.7,'#fff7e5')}
  g.font='24px Georgia';g.fillStyle='#f1d8a6';g.textAlign='center';const words=p.name==='AI Agent Assembly'?['AI Agent','Assembly']:p.name==='Libra Governor'?['Libra','Governor']:[p.name];words.forEach((word,j)=>g.fillText(word,0,132+j*25));g.restore();
  gem(g,690,0,13,i%2===0);g.restore();
  g.save();g.rotate(i*sector-sector/2);relief(g,p=>{p.moveTo(297,0);p.lineTo(357,-13);p.lineTo(470,-13);p.lineTo(500,0);p.lineTo(620,0);p.lineTo(735,-10)},4,'#98744a');for(const r of [364,505,727])gem(g,r,0,5,false);g.restore();
 }
 // Central sun/seal: a mechanically separate concentric relief, jade core.
 metal(g,192,309,bronze);wear(g,196,305,62,2800);metal(g,214,282,dark);radial(g,28,i=>{g.translate(248,0);g.rotate(Math.PI/2);glyph(g,i,11)});
 metal(g,156,207,bronze);stroke(g,171,'#f3c884',2);radial(g,28,i=>relief(g,p=>{p.moveTo(158,-4);p.lineTo(188,0);p.lineTo(158,4)},1.8,'#c9a56e'));
 metal(g,0,160,dark);rosette(g,142,14,'#d8b16d');stroke(g,87,'#b59054',2);stroke(g,70,'#ebcb8c',4);gem(g,0,0,48);g.font='18px Georgia';g.fillStyle='#e9d3a4';g.textAlign='center';g.fillText('HORONOM',0,-100);g.font='12px Georgia';g.fillText('CELESTIAL SEAL',0,109);
 // Lower the resting plate without sacrificing the etched lettering or warm metal hue.
 shadeLayer(g,'rgba(5,12,17,.30)');
 const bezel=surface(),b=bezel.getContext('2d',contextOptions);b.translate(R,R);
 // Stationary cast-bronze housing: stepped outer architecture and inlaid stones.
 metal(b,905,1022,bronze);wear(b,908,1019,151,9200);metal(b,930,994,dark);wear(b,933,991,981,4800);
 radial(b,84,i=>{b.translate(962,0);b.rotate(Math.PI/2);relief(b,p=>{p.moveTo(-12,-22);p.lineTo(10,-22);p.lineTo(10,-10);p.lineTo(-2,-10);p.lineTo(-2,4);p.lineTo(12,4);p.lineTo(12,22);p.lineTo(-12,22);p.lineTo(-12,9)},3.2,'#cda96a')});
 stroke(b,919,'#f0d29a',3);stroke(b,1003,'#f2cd8b',3);stroke(b,1014,'#573820',5);
 radial(b,14,i=>{b.translate(968,0);medallion(b,34,i);if(i%2===0)gem(b,0,0,13)});
 // Fixed cardinal index is part of the instrument instead of a detached UI triangle.
 b.save();b.rotate(0);b.beginPath();b.moveTo(1009,-24);b.lineTo(937,-24);b.lineTo(899,0);b.lineTo(937,24);b.lineTo(1009,24);b.closePath();const v=b.createLinearGradient(0,-24,0,24);v.addColorStop(0,'#f3d7a2');v.addColorStop(.45,'#a2773f');v.addColorStop(1,'#4a321e');b.fillStyle=v;b.fill();b.strokeStyle='#24180e';b.lineWidth=3;b.stroke();gem(b,971,0,9);b.restore();
 shadeLayer(b,'rgba(5,12,17,.24)');
 return {face,bezel,figures};
}
function circleAt(g,x,y,r,c){g.beginPath();g.arc(x,y,r,0,T);g.fillStyle=c;g.fill()}
