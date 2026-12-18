'use strict';
/* Brinebanner — procedural canvas art: dawn harbor, cards, avatars. */
const SUITS = {
  anchor:  { name:'Anchor',  color:'#0f766e', light:'#ccfbf1', dark:'#134e4a', ability:'Guard: +1 shield',    lines:['Guard:', '+1 shield'] },
  lantern: { name:'Lantern', color:'#b45309', light:'#fef3c7', dark:'#78350f', ability:'Spark: +1 coin',      lines:['Spark:', '+1 coin'] },
  shell:   { name:'Shell',   color:'#e11d48', light:'#ffe4e6', dark:'#881337', ability:'Mend: heal 1, +1 pow', lines:['Mend: heal 1', '+1 power'] },
  wave:    { name:'Wave',    color:'#1d4ed8', light:'#dbeafe', dark:'#1e3a8a', ability:'Surge: +1 if behind', lines:['Surge: +1 pow', 'if behind'] },
};
const LANES = [
  { name:'Harbor',      favor:'anchor',  tint:'rgba(15,118,110,.20)' },
  { name:'Market Row',  favor:'lantern', tint:'rgba(180,83,9,.20)' },
  { name:'Lighthouse',  favor:'wave',    tint:'rgba(29,78,216,.20)' },
];
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
function txt(c,s,x,y,font,color,align){c.font=font;c.fillStyle=color;c.textAlign=align||'center';c.textBaseline='middle';c.fillText(s,x,y);}
function shadow(c,x,y,w,h,r,a){c.save();c.fillStyle='rgba(0,0,0,'+(a||.35)+')';rr(c,x+3,y+6,w,h,r);c.fill();c.restore();}

function drawSuitIcon(c,suit,cx,cy,s,color){
  c.save();c.translate(cx,cy);c.strokeStyle=color;c.fillStyle=color;c.lineWidth=Math.max(2,s*.11);c.lineCap='round';c.lineJoin='round';
  if(suit==='anchor'){
    c.beginPath();c.arc(0,-s*.62,s*.20,0,Math.PI*2);c.stroke();
    c.beginPath();c.moveTo(0,-s*.42);c.lineTo(0,s*.62);c.stroke();
    c.beginPath();c.moveTo(-s*.42,-s*.10);c.lineTo(s*.42,-s*.10);c.stroke();
    c.beginPath();c.arc(0,s*.05,s*.58,Math.PI*.12,Math.PI*.88);c.stroke();
    for(const d of[-1,1]){c.beginPath();c.moveTo(d*s*.55,s*.28);c.lineTo(d*s*.78,s*.05);c.lineTo(d*s*.34,s*.02);c.closePath();c.fill();}
  }else if(suit==='lantern'){
    c.beginPath();c.arc(0,-s*.72,s*.16,Math.PI,0);c.stroke();
    rr(c,-s*.34,-s*.58,s*.68,s*1.05,s*.18);c.globalAlpha=.28;c.fill();c.globalAlpha=1;c.stroke();
    c.beginPath();c.moveTo(-s*.34,-s*.28);c.lineTo(s*.34,-s*.28);c.moveTo(-s*.34,s*.18);c.lineTo(s*.34,s*.18);c.stroke();
    c.beginPath();c.ellipse(0,-s*.05,s*.15,s*.26,0,0,Math.PI*2);c.fill();
    c.beginPath();c.moveTo(0,s*.47);c.lineTo(0,s*.72);c.stroke();
    c.beginPath();c.arc(0,s*.80,s*.09,0,Math.PI*2);c.fill();
  }else if(suit==='shell'){
    c.beginPath();c.moveTo(0,s*.68);
    c.bezierCurveTo(-s*.85,s*.25,-s*.72,-s*.62,0,-s*.72);
    c.bezierCurveTo(s*.72,-s*.62,s*.85,s*.25,0,s*.68);c.closePath();
    c.globalAlpha=.30;c.fill();c.globalAlpha=1;c.stroke();
    for(const a of[-.62,-.31,0,.31,.62]){c.beginPath();c.moveTo(0,s*.62);c.quadraticCurveTo(a*s*.9,0,a*s*1.05,-s*.52+Math.abs(a)*s*.28);c.stroke();}
    c.beginPath();c.arc(0,s*.68,s*.14,0,Math.PI*2);c.fill();
  }else{ /* wave */
    for(let i=0;i<3;i++){const yy=-s*.42+i*s*.42;c.beginPath();
      c.moveTo(-s*.78,yy);
      c.bezierCurveTo(-s*.40,yy-s*.42,-s*.12,yy+s*.30,s*.18,yy-s*.10);
      c.bezierCurveTo(s*.42,yy-s*.42,s*.62,yy-s*.18,s*.80,yy-s*.34);c.stroke();}
    c.beginPath();c.arc(s*.52,-s*.62,s*.15,0,Math.PI*2);c.globalAlpha=.85;c.fill();c.globalAlpha=1;
  }
  c.restore();
}

function drawCard(c,card,x,y,w,h,opts){
  opts=opts||{};const S=SUITS[card.suit];const u=w/138;
  shadow(c,x,y,w,h,12*u,opts.shadowA);
  c.save();
  if(opts.dim)c.globalAlpha=.55;
  rr(c,x,y,w,h,12*u);c.fillStyle='#fff8e7';c.fill();
  c.lineWidth=(opts.selected?5:3)*u;c.strokeStyle=opts.selected?'#facc15':S.color;c.stroke();
  /* header band */
  c.save();rr(c,x,y,w,h,12*u);c.clip();
  c.fillStyle=S.color;c.fillRect(x,y,w,34*u);
  c.fillStyle=S.light;c.fillRect(x,y+h-46*u,w,46*u);
  c.fillStyle='rgba(255,255,255,.20)';
  for(let i=0;i<5;i++){c.beginPath();c.arc(x+w-14*u-i*22*u,y+17*u,7*u,0,Math.PI*2);c.fill();}
  c.restore();
  txt(c,S.name.toUpperCase(),x+w/2+8*u,y+18*u,'700 '+Math.round(15*u)+'px Georgia,serif','#ffffff');
  /* cost coin */
  c.beginPath();c.arc(x+20*u,y+20*u,15*u,0,Math.PI*2);c.fillStyle='#fbbf24';c.fill();c.lineWidth=2.5*u;c.strokeStyle='#92400e';c.stroke();
  c.beginPath();c.arc(x+20*u,y+20*u,10.5*u,0,Math.PI*2);c.strokeStyle='rgba(146,64,14,.55)';c.lineWidth=1.5*u;c.stroke();
  txt(c,String(card.cost),x+20*u,y+21*u,'800 '+Math.round(17*u)+'px Georgia,serif','#78350f');
  /* big value + icon */
  txt(c,String(card.value),x+w*.34,y+h*.50,'800 '+Math.round(64*u)+'px Georgia,serif',S.dark);
  drawSuitIcon(c,card.suit,x+w*.74,y+h*.48,34*u,S.color);
  txt(c,'POWER '+card.value,x+w/2,y+h-58*u,'700 '+Math.round(12*u)+'px system-ui,sans-serif','#57534e');
  /* ability footer */
  const lines=S.lines;
  txt(c,lines[0],x+w/2,y+h-32*u,'700 '+Math.round(14.5*u)+'px system-ui,sans-serif',S.dark);
  txt(c,lines[1],x+w/2,y+h-14*u,'700 '+Math.round(14.5*u)+'px system-ui,sans-serif',S.dark);
  if(opts.bonus){ /* +N badge */
    c.beginPath();c.arc(x+w-4*u,y+40*u,16*u,0,Math.PI*2);c.fillStyle='#16a34a';c.fill();c.lineWidth=2.5*u;c.strokeStyle='#ecfdf5';c.stroke();
    txt(c,'+'+opts.bonus,x+w-4*u,y+41*u,'800 '+Math.round(15*u)+'px system-ui,sans-serif','#ffffff');
  }
  c.restore();
}
function drawCardBack(c,x,y,w,h,rot){
  c.save();c.translate(x+w/2,y+h/2);c.rotate(rot||0);c.translate(-w/2,-h/2);
  shadow(c,0,0,w,h,10,.35);
  rr(c,0,0,w,h,10);const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#115e59');g.addColorStop(1,'#042f2e');c.fillStyle=g;c.fill();
  c.lineWidth=3;c.strokeStyle='#fbbf24';c.stroke();
  rr(c,7,7,w-14,h-14,7);c.lineWidth=1.5;c.strokeStyle='rgba(251,191,36,.65)';c.stroke();
  /* banner motif */
  c.fillStyle='#f59e0b';c.beginPath();c.moveTo(w*.22,h*.20);c.lineTo(w*.78,h*.20);c.lineTo(w*.68,h*.40);c.lineTo(w*.50,h*.30);c.lineTo(w*.32,h*.40);c.closePath();c.fill();
  drawSuitIcon(c,'anchor',w/2,h*.62,w*.20,'#fef3c7');
  c.restore();
}
function drawAvatar(c,x,y,r,kind){
  c.save();c.translate(x,y);
  c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fillStyle=kind==='you'?'#fef3c7':'#e0e7ff';c.fill();
  c.lineWidth=3;c.strokeStyle=kind==='you'?'#b45309':'#3730a3';c.stroke();
  c.save();c.beginPath();c.arc(0,0,r-2,0,Math.PI*2);c.clip();
  /* shoulders / coat */
  c.fillStyle=kind==='you'?'#0f766e':'#312e81';c.beginPath();c.ellipse(0,r*1.05,r*.85,r*.62,0,Math.PI,0);c.fill();
  c.fillStyle='#f8fafc';c.beginPath();c.moveTo(-r*.18,r*.48);c.lineTo(0,r*.78);c.lineTo(r*.18,r*.48);c.lineTo(r*.10,r*.40);c.lineTo(-r*.10,r*.40);c.closePath();c.fill();
  /* face */
  c.fillStyle=kind==='you'?'#f2c79b':'#d9a06b';c.beginPath();c.ellipse(0,-r*.05,r*.46,r*.54,0,0,Math.PI*2);c.fill();
  /* beard for rival */
  if(kind!=='you'){c.fillStyle='#44403c';c.beginPath();c.ellipse(0,r*.34,r*.40,r*.30,0,0,Math.PI);c.fill();}
  /* eyes + smile */
  c.fillStyle='#1c1917';
  c.beginPath();c.arc(-r*.17,-r*.12,r*.05,0,Math.PI*2);c.arc(r*.17,-r*.12,r*.05,0,Math.PI*2);c.fill();
  c.strokeStyle='#7c2d12';c.lineWidth=r*.05;c.lineCap='round';
  c.beginPath();c.arc(0,r*.10,r*.20,Math.PI*.15,Math.PI*.85);c.stroke();
  c.fillStyle='rgba(244,114,182,.45)';
  c.beginPath();c.arc(-r*.32,r*.08,r*.09,0,Math.PI*2);c.arc(r*.32,r*.08,r*.09,0,Math.PI*2);c.fill();
  /* captain hat */
  c.fillStyle=kind==='you'?'#134e4a':'#1e1b4b';
  c.beginPath();c.ellipse(0,-r*.52,r*.58,r*.20,0,Math.PI,0);c.fill();
  rr(c,-r*.66,-r*.56,r*1.32,r*.15,r*.07);c.fill();
  c.fillStyle='#fbbf24';c.beginPath();c.arc(0,-r*.62,r*.11,0,Math.PI*2);c.fill();
  drawSuitIcon(c,kind==='you'?'lantern':'anchor',0,-r*.62,r*.09,'#78350f');
  c.restore();c.restore();
}
function panel(c,x,y,w,h,fill,stroke){
  shadow(c,x,y,w,h,14,.30);
  rr(c,x,y,w,h,14);c.fillStyle=fill;c.fill();c.lineWidth=2;c.strokeStyle=stroke;c.stroke();
}
function button(c,x,y,w,h,label,opts){
  opts=opts||{};
  shadow(c,x,y,w,h,12,.35);
  rr(c,x,y,w,h,12);
  const g=c.createLinearGradient(0,y,0,y+h);
  if(opts.disabled){g.addColorStop(0,'#78716c');g.addColorStop(1,'#57534e');}
  else if(opts.alt){g.addColorStop(0,'#0f766e');g.addColorStop(1,'#115e59');}
  else{g.addColorStop(0,'#f59e0b');g.addColorStop(1,'#b45309');}
  c.fillStyle=g;c.fill();c.lineWidth=2;c.strokeStyle=opts.disabled?'#44403c':'#fef3c7';c.stroke();
  txt(c,label,x+w/2,y+h/2+1,'800 '+(opts.size||20)+'px Georgia,serif','#ffffff');
}
function lanternString(c,x1,y1,x2,y2,sag,n,seed){
  c.save();c.strokeStyle='rgba(41,25,10,.75)';c.lineWidth=2;
  c.beginPath();c.moveTo(x1,y1);c.quadraticCurveTo((x1+x2)/2,Math.max(y1,y2)+sag,x2,y2);c.stroke();
  const cols=['#f59e0b','#e11d48','#0d9488','#facc15','#fb7185'];
  for(let i=0;i<n;i++){const t=(i+.5)/n;
    const x=(1-t)*(1-t)*x1+2*(1-t)*t*(x1+x2)/2+t*t*x2;
    const y=(1-t)*(1-t)*y1+2*(1-t)*t*(Math.max(y1,y2)+sag)+t*t*y2;
    c.strokeStyle='rgba(41,25,10,.8)';c.lineWidth=1.5;c.beginPath();c.moveTo(x,y);c.lineTo(x,y+9);c.stroke();
    const col=cols[(i+seed)%cols.length];
    const glow=c.createRadialGradient(x,y+20,2,x,y+20,26);glow.addColorStop(0,'rgba(255,214,120,.55)');glow.addColorStop(1,'rgba(255,214,120,0)');
    c.fillStyle=glow;c.beginPath();c.arc(x,y+20,26,0,Math.PI*2);c.fill();
    c.fillStyle=col;c.beginPath();c.ellipse(x,y+20,9,12,0,0,Math.PI*2);c.fill();
    c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=1;
    c.beginPath();c.ellipse(x,y+20,4.5,12,0,0,Math.PI*2);c.stroke();
    c.fillStyle='#78350f';c.fillRect(x-4,y+7,8,3);c.fillRect(x-4,y+30,8,3);
  }
  c.restore();
}
function drawBackground(c,t){
  /* dawn sky */
  let g=c.createLinearGradient(0,0,0,720);
  g.addColorStop(0,'#1e3a5f');g.addColorStop(.32,'#7c4a6e');g.addColorStop(.52,'#e8836b');g.addColorStop(.66,'#f7c873');g.addColorStop(.70,'#2a6f77');g.addColorStop(1,'#0d3b42');
  c.fillStyle=g;c.fillRect(0,0,1280,720);
  /* stars fading */
  c.fillStyle='rgba(255,255,255,.8)';
  for(let i=0;i<46;i++){const x=(i*173)%1280,y=(i*67)%190;c.globalAlpha=.25+((i*37)%60)/100;c.fillRect(x,y,2,2);}
  c.globalAlpha=1;
  /* sun + glow */
  const sg=c.createRadialGradient(640,468,10,640,468,300);sg.addColorStop(0,'rgba(255,236,180,.95)');sg.addColorStop(.25,'rgba(255,190,110,.55)');sg.addColorStop(1,'rgba(255,170,90,0)');
  c.fillStyle=sg;c.fillRect(300,150,680,380);
  c.fillStyle='#ffedb5';c.beginPath();c.arc(640,468,52,Math.PI,0);c.fill();
  /* clouds */
  c.fillStyle='rgba(255,214,190,.55)';
  for(const[cy,cx,s]of[[120,240,1],[88,900,.8],[170,1080,.65],[150,480,.55]]){
    for(const[dx,dy,r]of[[-60,8,34],[0,-8,46],[62,8,36],[22,14,40]]){c.beginPath();c.ellipse(cx+dx*s,cy+dy*s,r*s,r*.42*s,0,0,Math.PI*2);c.fill();}
  }
  /* distant headland + lighthouse silhouette right */
  c.fillStyle='rgba(24,42,66,.85)';
  c.beginPath();c.moveTo(0,470);c.quadraticCurveTo(180,408,360,462);c.lineTo(420,470);c.closePath();c.fill();
  c.beginPath();c.moveTo(1280,470);c.quadraticCurveTo(1100,402,920,462);c.lineTo(860,470);c.closePath();c.fill();
  c.save();c.translate(1162,470);c.fillStyle='#20344d';
  c.beginPath();c.moveTo(-13,0);c.lineTo(-8,-92);c.lineTo(8,-92);c.lineTo(13,0);c.closePath();c.fill();
  c.fillStyle='#f8fafc';c.fillRect(-10,-66,20,13);c.fillRect(-11,-38,22,13);
  c.fillStyle='#fbbf24';c.beginPath();c.arc(0,-100,8,0,Math.PI*2);c.fill();
  c.fillStyle='rgba(251,191,36,.20)';c.beginPath();c.moveTo(0,-100);c.lineTo(-190,-132);c.lineTo(-190,-70);c.closePath();c.fill();
  c.restore();
  /* water shimmer */
  c.strokeStyle='rgba(255,220,160,.5)';c.lineWidth=2;c.lineCap='round';
  for(let i=0;i<26;i++){const y=482+i*7,x=640+Math.sin(i*2.7+t*.0006)*(30+i*7),len=26+((i*53)%70);
    c.globalAlpha=.55-i*.016;c.beginPath();c.moveTo(x-len/2,y);c.lineTo(x+len/2,y);c.stroke();}
  c.globalAlpha=1;
  /* boats */
  for(const[bx,by,s,flip]of[[150,486,1,1],[1052,492,.8,-1],[330,500,.55,1]]){
    c.save();c.translate(bx,by);c.scale(s*flip,s);c.fillStyle='rgba(16,34,48,.92)';
    c.beginPath();c.moveTo(-58,0);c.lineTo(58,0);c.lineTo(38,20);c.lineTo(-36,20);c.closePath();c.fill();
    c.fillRect(-3,-66,5,66);
    c.fillStyle='rgba(255,244,214,.92)';c.beginPath();c.moveTo(4,-64);c.lineTo(4,-8);c.lineTo(44,-8);c.closePath();c.fill();
    c.fillStyle='rgba(255,220,190,.85)';c.beginPath();c.moveTo(-6,-58);c.lineTo(-6,-8);c.lineTo(-38,-8);c.closePath();c.fill();
    c.fillStyle='#e11d48';c.beginPath();c.moveTo(2,-66);c.lineTo(26,-60);c.lineTo(2,-53);c.closePath();c.fill();
    c.restore();
  }
  /* market awnings at edges */
  for(const side of[0,1]){
    const x0=side?1280:0,dir=side?-1:1;
    for(let i=0;i<6;i++){c.fillStyle=i%2?'#fff7e0':(side?'#0f766e':'#be123c');
      c.beginPath();const ax=x0+dir*i*30;
      c.moveTo(ax,58);c.lineTo(ax+dir*30,58);c.lineTo(ax+dir*24,92);c.arc(ax+dir*12,92,12,0,Math.PI,side?true:false);c.closePath();c.fill();}
    c.fillStyle='rgba(41,25,10,.9)';c.fillRect(side?1268:6,58,6,120);
  }
  lanternString(c,40,26,470,10,46,7,0);
  lanternString(c,810,10,1240,26,46,7,2);
  /* wooden table felt */
  const tg=c.createLinearGradient(0,470,0,720);tg.addColorStop(0,'rgba(20,70,66,.88)');tg.addColorStop(1,'rgba(8,38,40,.96)');
  c.fillStyle=tg;c.beginPath();c.ellipse(640,760,760,300,0,Math.PI,0);c.fill();
  c.strokeStyle='rgba(251,191,36,.5)';c.lineWidth=3;c.beginPath();c.ellipse(640,760,760,300,0,Math.PI,0);c.stroke();
  c.strokeStyle='rgba(255,255,255,.06)';c.lineWidth=14;
  for(let i=0;i<5;i++){c.beginPath();c.ellipse(640,760,700-i*90,268-i*34,0,Math.PI*1.08,Math.PI*1.92);c.stroke();}
}
