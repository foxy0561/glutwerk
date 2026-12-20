// Fidel-Balance-Simulation (Mondschein-Theater, FIDEL.md F7). Spielt Nächte im echten Spielcode mit einem Bot (Ton stumm).
// Start: Server mit 'python3 -m http.server 8765' im Ordner über dem Repo, dann z. B.:
// node mondschein/werkzeug/fidel_sim.js '[{"name":"N5","n":5,"others":1,"C":15,"S":4,"look":1.5,"minP":0,"runs":40}]'
// Felder: n Nacht, ai (optional) KI-Liste, others=1 perfekte Abwehr gegen die anderen, C Sekunden zwischen Blicken nach hinten,
// look Blickdauer, S schocken ab Stufe (versteckt = kein Schock), noTrick=1 schaltet den Vorhang-Trick (F9) aus, noHeat=1 die Überhitzung des Podests (F13), iv/cost/reset zum Ausprobieren anderer Werte (Takt, Schock-Kosten, Timer beim Hinsehen).
const {chromium}=require('playwright');
(async()=>{
  const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8765/glutwerk/mondschein/');await p.waitForTimeout(1500);
  const res=await p.evaluate(async(cfg)=>{
    const out=[];const nop=()=>{};for(const k of ['tone','noise','creak','foxGiggle','lampBuzz','foxSound','playMusicBox','stopMusicBox','stopAmb'])window[k]=nop;for(const k in SFX)SFX[k]=nop;
    for(const c of cfg.cases){
      let wins=0,shocks=0,pw=0,dead={},lookT=0,runs=c.runs||40;
      for(let r=0;r<runs;r++){
        startNight(c.n,c.ai);scene='play';if(c.iv)G.fox.iv=c.iv;if(c.blMul)G.blMul=c.blMul;if(c.noTrick)G.fox.trick=false;let next=c.C*Math.random(),lookEnd=-1,sh=0;
        while(scene==='play'){
          const g=G;
          // perfekte Abwehr gegen die anderen (falls an)
          if(c.others){
            g.doorL=isAt('otto','westdoor');g.doorR=isAt('eula','eastdoor');g.vent=isAt('kasi','vent');
            if(g.motte.active&&g.lamp){g.lamp=false;g.lampTimer=4.5;}
          }
          // Fidel-Strategie
          if(c.C>0){
            if(!g.back&&g.t>=next){g.back=true;lookEnd=g.t+c.look;}
            if(g.back){lookT+=0.03;
              if(g.turnA>=0.9&&!g.fox.hid&&g.fox.pos>=c.S&&g.shockCD<=0&&!g.powerOut&&g.power>c.minP){{const p0=G.power;foxShock();if(c.cost!=null&&G.power<p0)G.power=Math.min(100,G.power+(p0-G.power)-c.cost);}sh++;lookEnd=Math.max(lookEnd,g.t+0.4);}
              if(g.t>=lookEnd&&g.shockCD<=1.6){g.back=false;next=g.t+c.C*(0.7+0.6*Math.random());}
            }
          }
          if(c.noHeat)G.heat=0;updatePlay(0.03);if(c.reset&&scene==='play'&&G.back&&G.turnA>0.9&&G.backLight)G.fox.timer=Math.min(G.fox.timer,c.reset);
        }
        if(scene==='win'){wins++;pw+=G.power;}else{const w=scareWho||'?';dead[w]=(dead[w]||0)+1;}
        shocks+=sh;
      }
      out.push({name:c.name,win:Math.round(wins/runs*100)+'%',restStrom:wins?Math.round(pw/wins):'-',schocks:(shocks/runs).toFixed(1),hintenAnteil:Math.round(lookT/(runs*270)*100)+'%',tod:dead});
    }
    return out;
  },{cases:JSON.parse(process.argv[2])});
  console.log(JSON.stringify(res,null,0).replace(/\},\{/g,'},\n{'));
  console.log('Fehler:',errs.slice(0,5));await b.close();
})();
