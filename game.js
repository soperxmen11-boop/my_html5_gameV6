(() => {
  // Animated BG
  const canvas=document.getElementById('bgCanvas'),ctx=canvas.getContext('2d');let W=canvas.width=innerWidth,H=canvas.height=innerHeight;
  const stars=Array.from({length:80},()=>({x:Math.random()*W,y:Math.random()*H,r:Math.random()*1.8+0.3,s:Math.random()*0.6+0.1}));
  const circles=Array.from({length:12},()=>({x:Math.random()*W,y:Math.random()*H,r:Math.random()*120+40,dx:(Math.random()-0.5)*0.3,dy:(Math.random()-0.5)*0.3,c:`hsla(${Math.floor(Math.random()*360)},80%,60%,.06)`}));
  addEventListener('resize',()=>{W=canvas.width=innerWidth;H=canvas.height=innerHeight;});
  (function draw(){ctx.clearRect(0,0,W,H);for(const c of circles){ctx.beginPath();ctx.fillStyle=c.c;ctx.arc(c.x,c.y,c.r,0,Math.PI*2);ctx.fill();c.x+=c.dx;c.y+=c.dy;if(c.x<-200)c.x=W+200;if(c.x>W+200)c.x=-200;if(c.y<-200)c.y=H+200;if(c.y>H+200)c.y=-200;}for(const s of stars){ctx.beginPath();ctx.fillStyle='rgba(255,255,255,.8)';ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fill();s.x+=s.s;if(s.x>W)s.x=0;}requestAnimationFrame(draw);})();

  // Audio FX + Speech
  let audioCtx=null, muted=false;
  const ensureAudio=()=>{ if(!audioCtx) audioCtx=new (window.AudioContext||window.webkitAudioContext)(); };
  function tone(type='sine',freq=880,dur=0.12,gain=0.06){ if(muted)return; ensureAudio(); const t=audioCtx.currentTime; const o=audioCtx.createOscillator(); const g=audioCtx.createGain(); o.type=type;o.frequency.value=freq; g.gain.setValueAtTime(gain,t); g.gain.exponentialRampToValueAtTime(0.0001,t+dur); o.connect(g).connect(audioCtx.destination); o.start(t); o.stop(t+dur); }
  const sfx={ good:()=>{tone('sine',880,0.08,0.08);tone('square',1320,0.06,0.05);}, bad:()=>{tone('sawtooth',220,0.12,0.09);}, tick:()=>{tone('triangle',740,0.02,0.04);}, lvl:()=>{tone('sine',660,0.07,0.07);setTimeout(()=>tone('sine',990,0.08,0.07),110);} };
  const speak=(t)=>{ if(!('speechSynthesis'in window))return; const u=new SpeechSynthesisUtterance(t); u.lang='en-US'; u.rate=1; speechSynthesis.speak(u); };

  // DOM
  const $=(id)=>document.getElementById(id);
  const menu=$('menu'), game=$('game');
  const btnStart=$('btnStart'), btnMenu=$('btnMenu'), btnPause=$('btnPause'), btnRestart=$('btnRestart'), btnYes=$('btnYes'), btnNo=$('btnNo'), btnMute=$('btnMute');
  const timeEl=$('time'), levelEl=$('level'), scoreEl=$('score'), bestEl=$('best'), wordEl=$('promptWord'), boxEl=$('colorBox'), comboEl=$('combo');
  const selDuration=$('duration'), selDiff=$('difficulty');

  // Colors
  const COLORS=[
    {name:'Red',hex:'#ef4444'},{name:'Green',hex:'#22c55e'},{name:'Blue',hex:'#3b82f6'},
    {name:'Yellow',hex:'#facc15'},{name:'Purple',hex:'#a855f7'},{name:'Orange',hex:'#f97316'},
    {name:'Pink',hex:'#fb7185'},{name:'Cyan',hex:'#06b6d4'},{name:'Lime',hex:'#84cc16'},
    {name:'Teal',hex:'#14b8a6'},{name:'Brown',hex:'#92400e'},{name:'Gray',hex:'#9ca3af'},
    {name:'White',hex:'#ffffff'},{name:'Black',hex:'#111827'}
  ];

  // State
  let baseDuration=60,difficulty='normal',time=0,level=1,score=0,best=Number(localStorage.getItem('cm_best_sp')||0),combo=0,paused=true,timerId,currentPair=null;
  bestEl.textContent=best;

  // Helpers
  const rand=n=>Math.floor(Math.random()*n);
  const rcolor=()=>COLORS[rand(COLORS.length)];
  function setMuted(m){ muted=m; btnMute.textContent=muted?'🔇':'🔊'; }
  setMuted(false);

  function nextRound(){
    const w=rcolor();
    const matchChance={easy:0.65,normal:0.55,hard:0.45}[difficulty];
    const c=(Math.random()<matchChance)?w:rcolor();
    currentPair={word:w,color:c};
    wordEl.textContent=w.name.toUpperCase();
    wordEl.style.color=rcolor().hex;
    boxEl.style.background=c.hex;
    boxEl.style.outline=(c.name==='White'||c.name==='Yellow'||c.name==='Cyan')?'2px solid rgba(0,0,0,.25)':'2px solid rgba(255,255,255,.15)';
    speak(c.name);
  }
  const levelSpeed=()=>1+(level-1)*({easy:0.04,normal:0.07,hard:0.1}[difficulty]);
  function addScore(p){ score+=p; scoreEl.textContent=score; if(score>best){best=score;bestEl.textContent=best;localStorage.setItem('cm_best_sp',best);} }
  function tick(){
    if(paused)return;
    time-=levelSpeed(); if(time<0)time=0; timeEl.textContent=Math.ceil(time);
    if(time<=0){ clearInterval(timerId); paused=true; alert(`Score: ${score} — Level: ${level}`); }
    else if(time<=10){ sfx.tick(); }
  }

  // Transitions
  function showGame(){
    document.body.classList.add('playing'); // overlay fade
    setTimeout(()=>{
      menu.classList.add('hidden');
      game.classList.remove('hidden');
    }, 200); // slight delay for effect
  }
  function showMenu(){
    game.classList.add('hidden');
    menu.classList.remove('hidden');
  }

  // Start/Pause/Menu/Restart
  function startGame(){
    ensureAudio();
    baseDuration=Number(selDuration.value||60);
    difficulty=selDiff.value;
    level=1;score=0;combo=0;time=baseDuration;paused=false;
    levelEl.textContent=level;scoreEl.textContent=score;timeEl.textContent=time;
    nextRound();
    if(timerId)clearInterval(timerId);
    timerId=setInterval(tick,1000);
    showGame();
  }
  function pauseToggle(){ paused=!paused; btnPause.textContent=paused?'▶️ متابعة':'⏸️ إيقاف مؤقت'; }
  function answer(isMatch){
    if(paused||time<=0)return;
    const correct=(currentPair.word.name===currentPair.color.name);
    if(isMatch===correct){ combo+=1; const bonus=1+Math.floor(combo/3); addScore(bonus); time+=0.6; boxEl.animate([{transform:'scale(1)'},{transform:'scale(1.05)'},{transform:'scale(1)'}],{duration:180}); sfx.good();
      const nextLevelAt=level*10; if(score>=nextLevelAt){ level+=1; levelEl.textContent=level; sfx.lvl(); document.body.animate([{filter:'brightness(1.0)'},{filter:'brightness(1.2)'},{filter:'brightness(1.0)'}],{duration:280}); }
    } else { combo=0; time=Math.max(0,time-1.2); addScore(-1); boxEl.animate([{filter:'grayscale(0)'},{filter:'grayscale(1)'},{filter:'grayscale(0)'}],{duration:220}); sfx.bad(); }
    nextRound();
  }

  // Events
  btnStart.addEventListener('click', startGame);
  btnRestart.addEventListener('click', startGame);
  btnMenu.addEventListener('click', ()=>{ showMenu(); clearInterval(timerId); paused=true; });
  btnPause.addEventListener('click', pauseToggle);
  btnYes.addEventListener('click', ()=>answer(true));
  btnNo.addEventListener('click', ()=>answer(false));
  btnMute.addEventListener('click', ()=>setMuted(!muted));
  window.addEventListener('keydown', e=>{
    if(e.code==='ArrowRight'||e.code==='Enter')answer(true);
    if(e.code==='ArrowLeft')answer(false);
    if(e.code==='Space') pauseToggle();
  });

  // Install button
  let deferred;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; document.getElementById('btnInstall').hidden = false; });
  document.getElementById('btnInstall').addEventListener('click', async () => {
    document.getElementById('btnInstall').hidden = true;
    if (deferred) { deferred.prompt(); await deferred.userChoice; deferred = null; }
  });
})();