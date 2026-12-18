'use strict';
/* Brinebanner — Duel of the Dawn Market.
   Original 3-lane card duel vs an AI captain. 4 suits x values 1-9,
   cost = ceil(value/3). Favored suit in a lane: +2 power. Shell: +1
   power anywhere and heal 1. Win lanes to deal the difference as
   damage (shield absorbs first). 7 rounds, both captains start at 20. */
const cv=document.getElementById('game'),ctx=cv.getContext('2d');
const W=1280,H=720;
function fit(){const s=Math.min(innerWidth/W,innerHeight/H);cv.style.width=(W*s)+'px';cv.style.height=(H*s)+'px';}
addEventListener('resize',fit);fit();

/* ---------- sound (WebAudio synth, starts on first interaction) ---------- */
let AC=null,muted=false;
function audio(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){}}if(AC&&AC.state==='suspended')AC.resume();}
function tone(f,d,type,vol,when){if(!AC||muted)return;const t=AC.currentTime+(when||0);
  const o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);
  g.gain.setValueAtTime(vol||.12,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d+.02);}
const sfx={
  select:()=>tone(660,.07,'triangle',.06),
  play:()=>{tone(392,.10,'triangle',.12);tone(587,.14,'triangle',.10,.06);},
  coin:()=>{tone(988,.08,'square',.05);tone(1319,.12,'square',.05,.06);},
  hurt:()=>tone(160,.22,'sawtooth',.10),
  lane:()=>{tone(523,.12,'triangle',.11);tone(784,.16,'triangle',.11,.09);},
  win:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.28,'triangle',.13,i*.14)),
  lose:()=>[392,330,262,196].forEach((f,i)=>tone(f,.30,'triangle',.12,i*.16)),
  click:()=>tone(520,.06,'triangle',.07),
};

/* ---------- model ---------- */
let uid=1;
function makeCard(suit,value){return{id:uid++,suit,value,cost:Math.ceil(value/3),surge:false,playedAt:0};}
function buildDeck(){const d=[];for(const s of Object.keys(SUITS))for(let v=1;v<=9;v++)d.push(makeCard(s,v));
  for(let i=d.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[d[i],d[j]]=[d[j],d[i]];}return d;}
function bonusOf(card,laneIdx){
  let b=0;
  if(LANES[laneIdx].favor===card.suit)b+=2;
  if(card.suit==='shell')b+=1;
  if(card.suit==='wave'&&card.surge)b+=1;
  return b;
}
function laneTotal(cards,laneIdx){return cards.reduce((s,c)=>s+c.value+bonusOf(c,laneIdx),0);}

const G={};
function newSide(){return{life:20,shield:0,energy:3,hand:[],deck:buildDeck(),discard:[],lanesWon:0,damage:0};}
function reset(){
  G.screen='title';G.phase='play';G.round=1;G.sel=-1;G.hover=-1;G.hoverLane=-1;
  G.you=newSide();G.foe=newSide();
  G.lanes=[{you:[],foe:[]},{you:[],foe:[]},{you:[],foe:[]}];
  G.log=[];G.floaters=[];G.resolveIdx=-1;G.resolveAt=0;G.aiAt=0;G.banner='';G.bannerAt=0;
  G.help=false;G.paused=false;G.result=null;G.shake=0;
  drawUp(G.you);drawUp(G.foe);
  log('Dawn breaks over the market. Round 1 — 3 coins.');
}
function drawUp(side){
  while(side.hand.length<5){
    if(!side.deck.length){side.deck=side.discard;side.discard=[];
      for(let i=side.deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[side.deck[i],side.deck[j]]=[side.deck[j],side.deck[i]];}
      if(!side.deck.length)break;}
    side.hand.push(side.deck.pop());
  }
}
function log(s){G.log.push(s);if(G.log.length>6)G.log.shift();}
function score(side){return side.lanesWon*5+side.damage;}
function floater(x,y,text,color){G.floaters.push({x,y,text,color,at:performance.now()});}

function applyOnPlay(side,card,who){
  if(card.suit==='anchor'){side.shield+=1;log(who+' Anchor Guard: +1 shield.');}
  else if(card.suit==='lantern'){side.energy=Math.min(9,side.energy+1);log(who+' Lantern Spark: +1 coin.');sfx.coin();}
  else if(card.suit==='shell'){side.life=Math.min(20,side.life+1);log(who+' Shell Mend: heal 1.');}
  else if(card.suit==='wave'&&card.surge){log(who+' Wave Surge: +1 power.');}
}
function playCard(side,who,handIdx,laneIdx){
  const card=side.hand[handIdx];if(!card||card.cost>side.energy)return false;
  const mine=who==='You'?G.lanes[laneIdx].you:G.lanes[laneIdx].foe;
  const theirs=who==='You'?G.lanes[laneIdx].foe:G.lanes[laneIdx].you;
  if(mine.length>=3){if(who==='You')log('That lane is full (3 cards).');return false;}
  card.surge=(card.suit==='wave'&&laneTotal(mine,laneIdx)<laneTotal(theirs,laneIdx));
  side.energy-=card.cost;side.hand.splice(handIdx,1);
  card.playedAt=performance.now();mine.push(card);
  log(who+' played '+SUITS[card.suit].name+' '+card.value+' to '+LANES[laneIdx].name+'.');
  applyOnPlay(side,card,who);sfx.play();
  return true;
}

/* ---------- AI: greedy, contests lanes, favors its suit bonus ---------- */
function aiStep(now){
  const foe=G.foe;let best=null;
  foe.hand.forEach((card,hi)=>{
    if(card.cost>foe.energy)return;
    for(let li=0;li<3;li++){
      if(G.lanes[li].foe.length>=3)continue;
      const mine=laneTotal(G.lanes[li].foe,li),theirs=laneTotal(G.lanes[li].you,li);
      const surge=(card.suit==='wave'&&mine<theirs)?1:0;
      const gain=card.value+(LANES[li].favor===card.suit?2:0)+(card.suit==='shell'?1:0)+surge;
      let v=gain*2-card.cost*1.6;
      if(mine<=theirs&&mine+gain>theirs)v+=6;          /* flip a lane */
      else if(mine>theirs)v+=1;                        /* pad a won lane lightly */
      if(card.suit==='anchor')v+=1.2;if(card.suit==='shell'&&foe.life<16)v+=1.5;
      if(!best||v>best.v)best={hi,li,v};
    }
  });
  if(best&&best.v>0){playCard(foe,'Rival',best.hi,best.li);G.aiAt=now+680;}
  else{G.phase='resolve';G.resolveIdx=0;G.resolveAt=now+750;G.banner='Lanes resolve!';G.bannerAt=now;}
}
function resolveLane(li,now){
  const yt=laneTotal(G.lanes[li].you,li),ft=laneTotal(G.lanes[li].foe,li);
  const cx=LANE_X[li]+LANE_W/2;
  if(yt===ft){log(LANES[li].name+': tied '+yt+'–'+ft+', no damage.');floater(cx,300,'TIED','#e7e5e4');}
  else if(yt>ft){const dmg=yt-ft;dealDamage(G.foe,dmg);G.you.lanesWon++;G.you.damage+=dmg;
    log(LANES[li].name+': you win '+yt+'–'+ft+', rival takes '+dmg+'.');
    floater(cx,262,'-'+dmg+' RIVAL','#fca5a5');sfx.lane();}
  else{const dmg=ft-yt;dealDamage(G.you,dmg);G.foe.lanesWon++;G.foe.damage+=dmg;
    log(LANES[li].name+': rival wins '+ft+'–'+yt+', you take '+dmg+'.');
    floater(cx,262,'-'+dmg+' YOU','#fca5a5');sfx.hurt();G.shake=now;}
}
function dealDamage(side,dmg){
  const absorbed=Math.min(side.shield,dmg);side.shield-=absorbed;side.life-=(dmg-absorbed);
}
function endRound(now){
  for(let li=0;li<3;li++){G.you.discard.push(...G.lanes[li].you);G.foe.discard.push(...G.lanes[li].foe);
    G.lanes[li]={you:[],foe:[]};}
  if(G.you.life<=0||G.foe.life<=0||G.round>=7){finish();return;}
  G.round++;const coins=Math.min(2+G.round,7);
  G.you.energy=coins;G.foe.energy=coins;G.sel=-1;G.phase='play';
  drawUp(G.you);drawUp(G.foe);
  G.banner='Round '+G.round+' — '+coins+' coins';G.bannerAt=now;
  log('Round '+G.round+': '+coins+' coins each. Your move.');
}
function finish(){
  let win;
  if(G.foe.life<=0&&G.you.life>0)win=true;
  else if(G.you.life<=0)win=false;
  else if(G.you.life!==G.foe.life)win=G.you.life>G.foe.life;
  else if(G.you.lanesWon!==G.foe.lanesWon)win=G.you.lanesWon>G.foe.lanesWon;
  else win=score(G.you)>score(G.foe);
  G.result=win?'win':'loss';G.screen=win?'win':'loss';G.phase='over';
  if(win)sfx.win();else sfx.lose();
}
function endTurn(now){
  if(G.phase!=='play')return;
  G.sel=-1;G.phase='ai';G.aiAt=now+650;
  G.banner='Rival captain plays…';G.bannerAt=now;
  log('You end your turn. The rival answers.');
}

/* ---------- layout ---------- */
const LANE_X=[252,542,832],LANE_W=272,LANE_Y=104,LANE_H=368;
const HAND_W=138,HAND_H=184;
function handPos(i,n){const total=n*HAND_W+(n-1)*12;const x0=640-total/2;
  return{x:x0+i*(HAND_W+12),y:512};}
const BTN={end:{x:1124,y:512,w:140,h:56},play:{x:520,y:596,w:240,h:60},
  again:{x:520,y:560,w:240,h:58},help:{x:1124,y:598,w:140,h:44}};
function inRect(mx,my,r){return mx>=r.x&&mx<=r.x+r.w&&my>=r.y&&my<=r.y+r.h;}

/* ---------- drawing ---------- */
function lifeBar(x,y,w,life,color){
  rr(ctx,x,y,w,16,8);ctx.fillStyle='rgba(0,0,0,.55)';ctx.fill();
  const f=Math.max(0,life)/20;
  if(f>0){rr(ctx,x+2,y+2,(w-4)*f,12,6);ctx.fillStyle=color;ctx.fill();}
  txt(ctx,Math.max(0,life)+' / 20',x+w/2,y+9,'800 12px system-ui,sans-serif','#ffffff');
}
function energyGems(x,y,energy){
  for(let i=0;i<9;i++){const gx=x+i*21;
    ctx.beginPath();ctx.arc(gx,y,8,0,Math.PI*2);
    ctx.fillStyle=i<energy?'#fbbf24':'rgba(255,255,255,.16)';ctx.fill();
    ctx.lineWidth=1.5;ctx.strokeStyle=i<energy?'#92400e':'rgba(255,255,255,.35)';ctx.stroke();
    if(i<energy){ctx.beginPath();ctx.arc(gx,y,3.5,0,Math.PI*2);ctx.fillStyle='#92400e';ctx.fill();}}
}
function drawSidePanel(){
  panel(ctx,14,104,224,368,'rgba(8,32,38,.88)','#2dd4bf');
  drawAvatar(ctx,62,156,34,'you');
  txt(ctx,'YOU',142,138,'800 21px Georgia,serif','#fef3c7','left');
  txt(ctx,'Dawn Captain',142,160,'600 12.5px system-ui,sans-serif','#99f6e4','left');
  lifeBar(30,198,192,G.you.life,'#22c55e');
  txt(ctx,'Shield  '+G.you.shield,30,232,'700 15px system-ui,sans-serif','#bae6fd','left');
  drawSuitIcon(ctx,'anchor',196,232,11,'#7dd3fc');
  txt(ctx,'Coins',30,262,'700 15px system-ui,sans-serif','#fde68a','left');
  energyGems(38,288,G.you.energy);
  txt(ctx,'Score  '+score(G.you),30,320,'800 17px system-ui,sans-serif','#ffffff','left');
  txt(ctx,'Lanes won  '+G.you.lanesWon,30,346,'600 14px system-ui,sans-serif','#d6d3d1','left');
  txt(ctx,'Damage dealt  '+G.you.damage,30,368,'600 14px system-ui,sans-serif','#d6d3d1','left');
  txt(ctx,'Deck '+G.you.deck.length+'   Discard '+G.you.discard.length,30,392,'600 13px system-ui,sans-serif','#a8a29e','left');
  ctx.strokeStyle='rgba(255,255,255,.18)';ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(30,408);ctx.lineTo(222,408);ctx.stroke();
  txt(ctx,'ROUND '+G.round+' / 7',126,428,'800 18px Georgia,serif','#fbbf24');
  txt(ctx,G.phase==='play'?'Your move':G.phase==='ai'?'Rival plays…':G.phase==='resolve'?'Resolving…':'',126,452,'600 13px system-ui,sans-serif','#e7e5e4');
}
function drawTopBar(now){
  panel(ctx,252,14,852,76,'rgba(10,26,52,.88)','#818cf8');
  drawAvatar(ctx,300,52,30,'foe');
  txt(ctx,'RIVAL CAPTAIN',344,36,'800 19px Georgia,serif','#e0e7ff','left');
  lifeBar(344,52,240,G.foe.life,'#f43f5e');
  txt(ctx,'Shield '+G.foe.shield+'    Coins '+G.foe.energy+'    Score '+score(G.foe),344,80,'700 13.5px system-ui,sans-serif','#c7d2fe','left');
  /* rival hand backs */
  const n=G.foe.hand.length,bw=42,bh=52,total=n*bw+(n-1)*-14;
  let bx=902-total/2;
  for(let i=0;i<n;i++){drawCardBack(ctx,bx,14,bw,bh,(i-(n-1)/2)*.06);bx+=bw-14;}
  txt(ctx,'Rival hand: '+n,902,80,'600 12px system-ui,sans-serif','#c7d2fe');
  txt(ctx,'Round',1052,34,'600 12px system-ui,sans-serif','#a5b4fc');
  txt(ctx,G.round+' / 7',1052,60,'800 24px Georgia,serif','#ffffff');
}
function drawLanes(now){
  for(let li=0;li<3;li++){
    const x=LANE_X[li],lane=LANES[li],S=SUITS[lane.favor];
    const active=(G.phase==='resolve'&&G.resolveIdx===li);
    const hover=(G.hoverLane===li&&G.sel>=0&&G.phase==='play');
    panel(ctx,x,LANE_Y,LANE_W,LANE_H,lane.tint.replace('.20','.42'),active?'#facc15':hover?'#ffffff':'rgba(255,255,255,.45)');
    if(active){rr(ctx,x,LANE_Y,LANE_W,LANE_H,14);ctx.fillStyle='rgba(250,204,21,.14)';ctx.fill();}
    txt(ctx,lane.name.toUpperCase(),x+LANE_W/2-14,LANE_Y+24,'800 19px Georgia,serif','#ffffff');
    drawSuitIcon(ctx,lane.favor,x+LANE_W-34,LANE_Y+24,14,'#ffffff');
    txt(ctx,S.name+' +2 here',x+LANE_W/2,LANE_Y+48,'700 13px system-ui,sans-serif','#fef3c7');
    /* rival cards row */
    drawLaneRow(G.lanes[li].foe,li,x,LANE_Y+62,now);
    /* totals */
    const yt=laneTotal(G.lanes[li].you,li),ft=laneTotal(G.lanes[li].foe,li);
    const midY=LANE_Y+196;
    ctx.beginPath();ctx.arc(x+LANE_W/2,midY,34,0,Math.PI*2);
    ctx.fillStyle='rgba(6,24,30,.92)';ctx.fill();ctx.lineWidth=2.5;
    ctx.strokeStyle=yt>ft?'#22c55e':ft>yt?'#f43f5e':'#d6d3d1';ctx.stroke();
    txt(ctx,ft+' – '+yt,x+LANE_W/2,midY-8,'800 21px Georgia,serif','#ffffff');
    txt(ctx,yt>ft?'YOU LEAD':ft>yt?'RIVAL LEADS':'TIED',x+LANE_W/2,midY+15,'800 10.5px system-ui,sans-serif',yt>ft?'#86efac':ft>yt?'#fda4af':'#e7e5e4');
    txt(ctx,'RIVAL',x+34,midY,'800 11px system-ui,sans-serif','rgba(255,255,255,.75)');
    txt(ctx,'YOU',x+LANE_W-30,midY,'800 11px system-ui,sans-serif','rgba(255,255,255,.75)');
    /* player cards row */
    drawLaneRow(G.lanes[li].you,li,x,LANE_Y+240,now);
    txt(ctx,'press '+(li+1),x+LANE_W/2,LANE_Y+LANE_H-14,'600 11.5px system-ui,sans-serif','rgba(255,255,255,.65)');
  }
}
function drawLaneRow(cards,li,laneX,y,now){
  const cw=78,ch=104;
  if(!cards.length){
    rr(ctx,laneX+LANE_W/2-52,y+16,104,72,10);
    ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=2;ctx.setLineDash([6,5]);ctx.stroke();ctx.setLineDash([]);
    txt(ctx,'empty',laneX+LANE_W/2,y+52,'600 13px system-ui,sans-serif','rgba(255,255,255,.55)');
    return;
  }
  const total=cards.length*cw+(cards.length-1)*10;let x=laneX+LANE_W/2-total/2;
  for(const card of cards){
    const age=Math.min(1,(now-card.playedAt)/320);
    const lift=(1-age)*(1-age)*46,scale=.82+.18*age;
    ctx.save();ctx.translate(x+cw/2,y+ch/2-lift);ctx.scale(scale,scale);ctx.translate(-cw/2,-ch/2);
    drawCard(ctx,card,0,0,cw,ch,{bonus:bonusOf(card,li)||0});
    ctx.restore();x+=cw+10;
  }
}
function drawHand(now){
  const n=G.you.hand.length;
  for(let i=0;i<n;i++){
    const card=G.you.hand[i],p=handPos(i,n);
    const lifted=(i===G.sel)?20:(i===G.hover?10:0);
    const afford=card.cost<=G.you.energy&&G.phase==='play';
    drawCard(ctx,card,p.x,p.y-lifted,HAND_W,HAND_H,{selected:i===G.sel,dim:!afford&&G.phase==='play'});
  }
  if(!n)txt(ctx,'Hand empty — end your turn',640,600,'700 17px system-ui,sans-serif','#e7e5e4');
}
function wrapLines(s,maxW,font){
  ctx.font=font;const words=s.split(' ');const out=[];let line='';
  for(const w of words){
    if(ctx.measureText(line+w).width>maxW&&line){out.push(line.trim());line=w+' ';}
    else line+=w+' ';
  }
  if(line.trim())out.push(line.trim());
  return out;
}
function drawLog(){
  panel(ctx,14,512,224,150,'rgba(8,32,38,.85)','rgba(45,212,191,.6)');
  txt(ctx,'CAPTAIN\u2019S LOG',30,534,'800 13px Georgia,serif','#5eead4','left');
  const lines=[];
  for(const entry of G.log)lines.push(...wrapLines(entry,194,'600 12.5px system-ui,sans-serif'));
  lines.slice(-6).forEach((s,i)=>{
    txt(ctx,s,30,556+i*18,'600 12.5px system-ui,sans-serif','#e7e5e4','left');
  });
}
function drawTable(now){
  drawBackground(ctx,now);
  drawTopBar(now);drawSidePanel();drawLanes(now);drawLog();drawHand(now);
  button(ctx,BTN.end.x,BTN.end.y,BTN.end.w,BTN.end.h,'END TURN',{disabled:G.phase!=='play',size:19});
  txt(ctx,'press E',BTN.end.x+BTN.end.w/2,BTN.end.y+BTN.end.h+14,'600 12px system-ui,sans-serif','#e7e5e4');
  button(ctx,BTN.help.x,BTN.help.y,BTN.help.w,BTN.help.h,'HOW TO PLAY',{alt:true,size:15});
  txt(ctx,'Click a card, then a lane   ·   Arrows select   ·   1/2/3 play   ·   E end turn   ·   H help   ·   M '+(muted?'unmute':'mute')+'   ·   R restart',
    640,706,'600 13.5px system-ui,sans-serif','rgba(255,255,255,.88)');
  if(G.banner&&now-G.bannerAt<1900){
    const a=1-Math.max(0,(now-G.bannerAt-1300)/600);
    ctx.save();ctx.globalAlpha=a;
    panel(ctx,440,428,400,52,'rgba(6,24,30,.92)','#fbbf24');
    txt(ctx,G.banner,640,455,'800 23px Georgia,serif','#fef3c7');
    ctx.restore();
  }
  for(const f of G.floaters){
    const age=(now-f.at)/1500;if(age>1)continue;
    ctx.save();ctx.globalAlpha=1-age;
    txt(ctx,f.text,f.x,f.y-age*56,'800 26px Georgia,serif',f.color);
    ctx.restore();
  }
  if(G.paused){ctx.fillStyle='rgba(4,18,24,.72)';ctx.fillRect(0,0,W,H);
    txt(ctx,'PAUSED',640,330,'800 54px Georgia,serif','#fef3c7');
    txt(ctx,'Press P to resume',640,382,'600 18px system-ui,sans-serif','#e7e5e4');}
  if(G.help)drawHelp();
}
function drawHelp(){
  ctx.fillStyle='rgba(4,18,24,.78)';ctx.fillRect(0,0,W,H);
  panel(ctx,230,86,820,548,'rgba(255,248,231,.98)','#b45309');
  txt(ctx,'HOW TO PLAY',640,128,'800 32px Georgia,serif','#78350f');
  const lines=[
    ['Goal','Reduce the rival from 20 life to 0, or lead on life after round 7.'],
    ['Each round','Coins refill (3 in round 1, up to 7). Play cards, then End Turn.'],
    ['Lanes','Harbor favors Anchor, Market Row Lantern, Lighthouse Wave: +2 power.'],
    ['Resolve','Higher lane total wins; the loser takes the difference as damage.'],
    ['Shield','Anchor cards grant shield, which absorbs damage before life.'],
    ['Suits','Anchor Guard +1 shield \u00b7 Lantern Spark +1 coin \u00b7 Shell Mend'],
    ['','heal 1 and +1 power anywhere \u00b7 Wave Surge +1 if behind in lane.'],
    ['Cards','Values 1\u20139 per suit. Cost: 1 coin (1\u20133), 2 (4\u20136), 3 (7\u20139).'],
    ['Score','5 per lane won plus damage dealt. Life ties go to lanes, then score.'],
    ['Keys','Arrows/A/D select \u00b7 1/2/3 play \u00b7 Enter confirm \u00b7 E end turn'],
    ['','H help \u00b7 M mute \u00b7 P pause \u00b7 R restart'],
  ];
  let y=176;
  for(const[k,v]of lines){
    if(k)txt(ctx,k,285,y,'800 15px system-ui,sans-serif','#92400e','left');
    txt(ctx,v,425,y,'600 15px system-ui,sans-serif','#292524','left');
    y+=36;
  }
  txt(ctx,'Click anywhere or press H to close',640,600,'700 15px system-ui,sans-serif','#78716c');
}
function drawTitle(now){
  drawBackground(ctx,now);
  ctx.fillStyle='rgba(6,24,34,.42)';ctx.fillRect(0,0,W,H);
  txt(ctx,'BRINEBANNER',640,96,'800 84px Georgia,serif','#fef3c7');
  ctx.strokeStyle='#f59e0b';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(340,140);ctx.lineTo(560,140);ctx.moveTo(720,140);ctx.lineTo(940,140);ctx.stroke();
  drawSuitIcon(ctx,'anchor',640,140,17,'#fbbf24');
  txt(ctx,'Duel of the Dawn Market',640,176,'italic 700 32px Georgia,serif','#ffffff');
  txt(ctx,'Outbid the rival captain across three harbor lanes — Anchor, Lantern, Shell and Wave.',640,214,'600 17px system-ui,sans-serif','#e0f2fe');
  /* fanned sample cards */
  const samples=[makeCard('anchor',8),makeCard('lantern',6),makeCard('shell',7),makeCard('wave',9),makeCard('anchor',4)];
  samples.forEach((card,i)=>{
    const cx=640+(i-2)*148,cy=392+Math.abs(i-2)*16,rot=(i-2)*.10;
    ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);
    drawCard(ctx,card,-75,-105,150,210,{bonus:i===3?2:0});
    ctx.restore();
  });
  panel(ctx,190,540,900,44,'rgba(6,24,30,.88)','rgba(251,191,36,.7)');
  txt(ctx,'3 lanes  ·  favored suit +2  ·  win a lane to deal the difference  ·  7 rounds  ·  20 life each',640,563,'700 16.5px system-ui,sans-serif','#fef3c7');
  button(ctx,BTN.play.x,BTN.play.y,BTN.play.w,BTN.play.h,'PLAY THE DUEL',{size:23});
  txt(ctx,'Mouse or keyboard · H for how to play · M mute',640,682,'600 14px system-ui,sans-serif','rgba(255,255,255,.9)');
  if(G.help)drawHelp();
}
function drawEnd(now){
  drawBackground(ctx,now);
  ctx.fillStyle=G.screen==='win'?'rgba(20,60,30,.45)':'rgba(30,10,20,.55)';ctx.fillRect(0,0,W,H);
  const win=G.screen==='win';
  panel(ctx,330,92,620,440,'rgba(255,248,231,.97)',win?'#16a34a':'#be123c');
  drawAvatar(ctx,640,196,52,'you');
  txt(ctx,win?'DAWN IS YOURS!':'THE TIDE TURNS…',640,286,'800 46px Georgia,serif',win?'#166534':'#881337');
  txt(ctx,win?'The rival captain strikes the banner and pays the harbor toll.':'The rival captain claims the market bell this morning.',
    640,326,'italic 600 16.5px Georgia,serif','#57534e');
  const stats=[
    ['Final life',Math.max(0,G.you.life)+'  –  '+Math.max(0,G.foe.life)],
    ['Rounds played',String(G.round)],
    ['Lanes won',G.you.lanesWon+'  –  '+G.foe.lanesWon],
    ['Damage dealt',String(G.you.damage)],
    ['Final score',String(score(G.you))],
  ];
  let y=366;
  for(const[k,v]of stats){
    txt(ctx,k,470,y,'700 17px system-ui,sans-serif','#78716c','left');
    txt(ctx,v,810,y,'800 19px Georgia,serif','#292524','right');
    y+=32;
  }
  /* trophy / anchor motif */
  drawSuitIcon(ctx,win?'lantern':'anchor',430,196,30,win?'#b45309':'#0f766e');
  drawSuitIcon(ctx,win?'lantern':'anchor',850,196,30,win?'#b45309':'#0f766e');
  button(ctx,BTN.again.x,BTN.again.y,BTN.again.w,BTN.again.h,win?'PLAY AGAIN':'TRY AGAIN',{size:22});
  txt(ctx,'Press Enter or R for a new duel',640,648,'600 14px system-ui,sans-serif','rgba(255,255,255,.92)');
}

/* ---------- update ---------- */
function update(now){
  if(G.screen!=='table'||G.paused)return;
  if(G.phase==='ai'&&now>=G.aiAt)aiStep(now);
  else if(G.phase==='resolve'&&now>=G.resolveAt){
    if(G.resolveIdx<3){resolveLane(G.resolveIdx,now);G.resolveIdx++;G.resolveAt=now+950;}
    else endRound(now);
  }
  G.floaters=G.floaters.filter(f=>now-f.at<1500);
}
function frame(now){
  update(now);
  ctx.save();
  if(G.shake&&now-G.shake<260)ctx.translate(Math.sin(now*.09)*4,0);
  if(G.screen==='title')drawTitle(now);
  else if(G.screen==='win'||G.screen==='loss')drawEnd(now);
  else drawTable(now);
  ctx.restore();
  requestAnimationFrame(frame);
}

/* ---------- input ---------- */
function toGame(e){const r=cv.getBoundingClientRect();
  return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height};}
cv.addEventListener('mousemove',e=>{
  const m=toGame(e);G.hover=-1;G.hoverLane=-1;
  if(G.screen==='table'){
    const n=G.you.hand.length;
    for(let i=n-1;i>=0;i--){const p=handPos(i,n);
      if(m.x>=p.x&&m.x<=p.x+HAND_W&&m.y>=p.y-30&&m.y<=p.y+HAND_H){G.hover=i;break;}}
    for(let li=0;li<3;li++)if(m.x>=LANE_X[li]&&m.x<=LANE_X[li]+LANE_W&&m.y>=LANE_Y&&m.y<=LANE_Y+LANE_H)G.hoverLane=li;
  }
  cv.style.cursor='pointer';
});
cv.addEventListener('click',e=>{
  audio();const m=toGame(e);
  if(G.help){G.help=false;sfx.click();return;}
  if(G.screen==='title'){if(inRect(m.x,m.y,BTN.play)){startGame();}return;}
  if(G.screen==='win'||G.screen==='loss'){if(inRect(m.x,m.y,BTN.again))startGame();return;}
  if(G.paused)return;
  if(inRect(m.x,m.y,BTN.help)){G.help=true;sfx.click();return;}
  if(inRect(m.x,m.y,BTN.end)){endTurn(performance.now());return;}
  if(G.phase!=='play')return;
  const n=G.you.hand.length;
  for(let i=n-1;i>=0;i--){const p=handPos(i,n);const lift=i===G.sel?20:0;
    if(m.x>=p.x&&m.x<=p.x+HAND_W&&m.y>=p.y-lift&&m.y<=p.y-lift+HAND_H){
      if(G.you.hand[i].cost>G.you.energy){log('Not enough coins for that card.');sfx.hurt();return;}
      G.sel=(G.sel===i?-1:i);sfx.select();return;}}
  if(G.sel>=0){
    for(let li=0;li<3;li++){
      if(m.x>=LANE_X[li]&&m.x<=LANE_X[li]+LANE_W&&m.y>=LANE_Y&&m.y<=LANE_Y+LANE_H){
        if(playCard(G.you,'You',G.sel,li))G.sel=-1;
        return;}}
  }
});
function startGame(){reset();G.screen='table';G.banner='Round 1 — 3 coins';G.bannerAt=performance.now();sfx.lane();}
addEventListener('keydown',e=>{
  audio();const k=e.key.toLowerCase();
  if(k==='m'){muted=!muted;return;}
  if(k==='h'){G.help=!G.help;return;}
  if(G.help){G.help=false;return;}
  if(G.screen==='title'){if(k==='enter'||k===' '){e.preventDefault();startGame();}return;}
  if(G.screen==='win'||G.screen==='loss'){if(k==='enter'||k==='r')startGame();return;}
  if(k==='p'){G.paused=!G.paused;return;}
  if(k==='r'){startGame();return;}
  if(G.paused||G.phase!=='play')return;
  const n=G.you.hand.length;
  if(k==='arrowleft'||k==='a'){G.sel=G.sel<0?0:(G.sel+n-1)%n;sfx.select();}
  else if(k==='arrowright'||k==='d'){G.sel=G.sel<0?0:(G.sel+1)%n;sfx.select();}
  else if(k==='1'||k==='2'||k==='3'){
    if(G.sel>=0&&playCard(G.you,'You',G.sel,Number(k)-1))G.sel=Math.min(G.sel,G.you.hand.length-1);
    if(!G.you.hand.length)G.sel=-1;
  }
  else if(k==='enter'||k===' '){e.preventDefault();
    const li=G.hoverLane>=0?G.hoverLane:0;
    if(G.sel>=0&&playCard(G.you,'You',G.sel,li))G.sel=-1;}
  else if(k==='e')endTurn(performance.now());
});

/* ---------- deterministic screenshot poses ---------- */
function pose(n){
  reset();
  const now=performance.now();
  if(n===1){G.screen='title';return;}
  G.screen='table';G.round=3;G.phase='play';
  G.you.life=14;G.foe.life=11;G.you.shield=2;G.foe.shield=1;
  G.you.energy=4;G.foe.energy=2;G.you.lanesWon=3;G.foe.lanesWon=2;
  G.you.damage=9;G.foe.damage=6;
  const put=(side,who,suit,value,li,surge)=>{
    const card=makeCard(suit,value);card.surge=!!surge;card.playedAt=now-2000;
    (who==='you'?G.lanes[li].you:G.lanes[li].foe).push(card);};
  put(G.foe,'foe','anchor',6,0);put(G.foe,'foe','shell',3,0);
  put(G.you,'you','anchor',8,0);put(G.you,'you','wave',4,0);
  put(G.foe,'foe','lantern',7,1);put(G.foe,'foe','anchor',2,1);
  put(G.you,'you','lantern',5,1);put(G.you,'you','shell',6,1);
  put(G.foe,'foe','wave',8,2);
  put(G.you,'you','wave',5,2,true);put(G.you,'you','lantern',3,2);
  G.you.hand=[makeCard('wave',9),makeCard('shell',5),makeCard('anchor',7),makeCard('lantern',4),makeCard('wave',2)];
  G.foe.hand=[makeCard('anchor',5),makeCard('wave',6),makeCard('shell',4),makeCard('lantern',8)];
  G.sel=2;G.hoverLane=0;
  G.log=['Round 3: 5 coins each.','Rival: Lantern 7, Market Row.',
    'You: Shell 6, Market Row.','Shell Mend: heal 1.',
    'Rival: Wave 8, Lighthouse.','Anchor 8 guards Harbor (+2).'];
  G.you.discard=Array.from({length:8},()=>makeCard('shell',1));
  G.foe.discard=Array.from({length:7},()=>makeCard('wave',1));
  G.you.deck=G.you.deck.slice(0,23);G.foe.deck=G.foe.deck.slice(0,24);
  G.banner='';
  if(n===3){G.you.life=9;G.foe.life=0;G.round=6;G.you.lanesWon=8;G.foe.lanesWon=5;
    G.you.damage=21;G.foe.damage=13;G.screen='win';G.phase='over';}
  if(n===4){G.you.life=0;G.foe.life=7;G.round=7;G.you.lanesWon=6;G.foe.lanesWon=9;
    G.you.damage=15;G.foe.damage=24;G.screen='loss';G.phase='over';}
}
reset();
const shot=new URLSearchParams(location.search).get('shot');
if(shot)pose(Math.min(4,Math.max(1,Number(shot)||1)));
requestAnimationFrame(frame);
