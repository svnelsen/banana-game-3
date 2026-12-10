"use strict";

window.bananaArt = (() => {
  function shape(ctx, fill, build, stroke, weight = 2) {
    ctx.beginPath();
    build(ctx);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = weight; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke(); }
  }

  function oval(ctx, x, y, rx, ry, fill, angle = 0, stroke, weight) {
    shape(ctx, fill, p => p.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2), stroke, weight);
  }

  function gradient(ctx, x1, y1, x2, y2, colors) {
    const paint = ctx.createLinearGradient(x1, y1, x2, y2);
    colors.forEach((color, i) => paint.addColorStop(i / (colors.length - 1), color));
    return paint;
  }

  function leaf(ctx, x, y, length, breadth, angle, colors, vein) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const fill = gradient(ctx, 0, -breadth, 0, breadth, colors);
    shape(ctx, fill, p => {
      p.moveTo(0, 0); p.bezierCurveTo(length * .25, -breadth, length * .78, -breadth, length, 0);
      p.bezierCurveTo(length * .68, breadth, length * .23, breadth * .64, 0, 0);
    });
    if (vein) shape(ctx, null, p => {
      p.moveTo(0, 0); p.quadraticCurveTo(length * .42, -breadth * .14, length * .93, 0);
    }, vein, Math.max(1.3, breadth * .047));
    ctx.restore();
  }

  function fern(ctx, x, y, size, angle, colors) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(angle); ctx.scale(size, size);
    shape(ctx, null, p => {p.moveTo(0, 0); p.quadraticCurveTo(32, -40, 145, -45);}, colors[0], 4);
    for (let i = 0; i < 7; i++) {
      const t = i / 7, px = 11 + i * 18, py = -Math.sin(t * 1.57) * 41;
      leaf(ctx, px, py, 62 - i * 5, 11 - i * .65, -1.11 + t * .57, colors);
      leaf(ctx, px, py, 54 - i * 5, 10 - i * .63, .78 - t * .41, colors);
    }
    ctx.restore();
  }

  function drawJungle(canvas) {
    const bounds = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(bounds.width * dpr);
    canvas.height = Math.round(bounds.height * dpr);
    const ctx = canvas.getContext("2d");
    ctx.scale(canvas.width / 1200, canvas.height / 760);
    ctx.fillStyle = gradient(ctx, 0, 0, 0, 760, ["#107d84", "#85dab5", "#e7f09d", "#3e9472"]);
    ctx.fillRect(0, 0, 1200, 760);
    const glow = ctx.createRadialGradient(690, 130, 9, 690, 130, 600);
    glow.addColorStop(0, "#ffedac90"); glow.addColorStop(1, "#ffedac00");
    ctx.fillStyle = glow; ctx.fillRect(0, 0, 1200, 760);
    oval(ctx, 790, 163, 83, 87, "#fff3ba89");
    for (const [x,y,s] of [[225,210,1],[671,274,.62],[1060,195,.8],[870,100,.42]]) {
      oval(ctx, x, y, 80*s, 12*s, "#f0ffd599"); oval(ctx, x-10*s, y-9*s, 37*s, 16*s, "#f0ffd599");
    }
    const hills = [
      ["#67b89a", [[-30,480],[152,325],[360,436],[555,342],[767,430],[1020,332],[1230,415]]],
      ["#38967f", [[-70,525],[115,416],[310,498],[535,422],[738,509],[1025,452],[1250,484]]],
      ["#207968", [[-30,589],[196,472],[350,569],[569,492],[775,591],[990,489],[1240,543]]],
      ["#146554", [[-30,680],[185,585],[434,666],[659,549],[848,654],[1043,582],[1240,635]]]
    ];
    for (const [color, points] of hills) {
      shape(ctx,color,p=>{
        p.moveTo(...points[0]);points.slice(1).forEach(([x,y],i)=>{const [a,b]=points[i];p.quadraticCurveTo((a+x)/2,Math.min(b,y)-28,x,y);});
        p.lineTo(1240,760);p.lineTo(-40,760);p.closePath();
      });
    }
    for (let i=0;i<32;i++) {
      const x=(i*127+32)%1250,y=492+(i*29)%250, s=.42+((i*3)%11)/14;
      fern(ctx,x,y,s,i%2?-.76:-2.3, i%3 ? ["#3aa178","#197258"] : ["#9ec875","#398865"]);
    }
    for (const [x,y,angle] of [[-26,731,-.8],[5,780,-1.23],[1260,761,-2.36],[1198,792,-1.92],[80,805,-1.05],[1127,804,-2.1],[-45,61,.05],[1235,34,2.95]]) {
      fern(ctx,x,y,1.9,angle,["#3d9a64","#0b523f"]);
      leaf(ctx,x,y,174,31,angle+.28,["#145940","#083e36"],"#69a567");
    }
  }

  function bananas(ctx, x, y, size) {
    ctx.save(); ctx.translate(x,y); ctx.scale(size,size);
    for (const [dx,dy,a] of [[-21,0,.32],[3,5,.06],[20,5,-.23],[-12,23,.18],[11,24,-.1],[12,48,.03]]) {
      ctx.save();ctx.translate(dx,dy);ctx.rotate(a);
      shape(ctx,gradient(ctx,0,0,40,44,["#fff992","#ffd243","#ee9828"]),p=>{
        p.moveTo(-2,0);p.bezierCurveTo(5,9,7,27,42,27);p.quadraticCurveTo(54,27,47,38);
        p.bezierCurveTo(22,56,-8,32,-7,7);p.closePath();
      },"#925125",2.4);
      shape(ctx,null,p=>{p.moveTo(2,13);p.quadraticCurveTo(12,40,39,35);},"#fff18b",3);
      oval(ctx,46,34,3,4,"#9d5730");
      ctx.restore();
    }
    shape(ctx,"#5b943b",p=>{p.moveTo(-12,5);p.lineTo(-7,-17);p.lineTo(11,-19);p.lineTo(15,9);p.closePath();},"#365f30",2);
    ctx.restore();
  }

  function drawPalm(canvas) {
    const ctx=canvas.getContext("2d");
    ctx.clearRect(0,0,510,760);
    oval(ctx,262,696,204,42,"#12473664");
    oval(ctx,245,681,172,46,gradient(ctx,0,640,0,734,["#9bd16a","#286d46"]));
    for (let i=0;i<12;i++){
      const sign=i%2?1:-1;
      leaf(ctx,251+sign*(48+i*6),680-i%3*8,95+i%4*10,13+i%4*4,sign===1?-.7-i*.08:-2.3+i*.06,["#b6d968","#2a8b59"],"#5bab60");
    }
    shape(ctx,gradient(ctx,193,0,319,0,["#6d4126","#c47f42","#efad61","#985b34"]),p=>{
      p.moveTo(188,674);p.bezierCurveTo(239,505,235,325,220,170);p.quadraticCurveTo(220,148,274,151);
      p.bezierCurveTo(318,299,290,564,293,674);p.quadraticCurveTo(250,710,188,674);
    },"#623e2a",5);
    for(let i=0;i<19;i++){
      const y=188+i*25, t=i/19;
      shape(ctx,null,p=>{p.moveTo(226-27*t,y);p.quadraticCurveTo(255,y+26,280+(Math.sin(t*2.7)*20),y+9);},"#753f3277",5);
      shape(ctx,null,p=>{p.moveTo(232-25*t,y+4);p.quadraticCurveTo(260,y+28,277+(Math.sin(t*2.7)*19),y+13);},"#ffd18780",3);
    }
    for(const [a,l,b,c] of [[-2.95,231,51,["#89c85b","#167a56"]],[-2.63,230,51,["#bbdc62","#258356"]],[-2.04,174,52,["#c6e47b","#359354"]],[-1.42,149,47,["#e0e982","#429752"]],[-.85,212,49,["#bedc70","#1b8057"]],[-.3,248,53,["#a9d85d","#137551"]],[.26,221,61,["#82c059","#146c54"]],[2.65,205,53,["#78bc61","#135d4a"]]]) {
      leaf(ctx,252,159,l,b,a,c,"#d1eb8177");
    }
    oval(ctx,254,157,31,17,"#577b37",0,"#416535",3);
    bananas(ctx,289,179,1.43);
    for(const [x,y,r] of [[385,196,10],[372,238,7],[242,226,8],[327,150,6]]) star(ctx,x,y,r,"#fff4a8",4);
  }

  function star(ctx,x,y,r,fill,points=5) {
    shape(ctx,fill,p=>{
      for(let i=0;i<points*2;i++){
        const a=i*Math.PI/points-Math.PI/2, d=i%2?r*.41:r;
        const px=x+Math.cos(a)*d,py=y+Math.sin(a)*d;
        if(!i)p.moveTo(px,py);else p.lineTo(px,py);
      }p.closePath();
    });
  }

  let face="idle", blink=false;
  function drawMonkey(canvas) {
    const ctx=canvas.getContext("2d");
    ctx.setTransform(2,0,0,2,0,0);
    ctx.clearRect(0,0,180,155);
    const dark="#603524", fur=gradient(ctx,35,18,123,136,["#bd7640","#a65a35","#783e2c"]);
    const cream=gradient(ctx,52,52,110,110,["#ffe9b0","#e9ac72"]);
    const happy=face==="yes"||face==="win"||face==="gold"||face==="combo", sad=face==="no";
    shape(ctx,null,p=>{p.moveTo(76,127);p.bezierCurveTo(37,149,4,125,18,103);p.bezierCurveTo(22,94,35,96,33,106);},dark,9);
    oval(ctx,89,116,34,32,fur,-.12,dark,2);
    oval(ctx,89,119,21,24,cream,-.1);
    oval(ctx,110,142,19,8,fur,.18,dark,2); oval(ctx,56,141,16,8,fur,-.23,dark,2);
    shape(ctx,null,p=>{p.moveTo(111,107);p.quadraticCurveTo(150,101,154,happy?58:87);},dark,16);
    shape(ctx,null,p=>{p.moveTo(111,106);p.quadraticCurveTo(150,100,154,happy?58:87);},"#ac6238",11);
    oval(ctx,154,happy?56:85,11,9,cream,-.2,dark,2);
    shape(ctx,null,p=>{p.moveTo(64,103);p.quadraticCurveTo(45,115,41,happy?80:123);},dark,15);
    shape(ctx,null,p=>{p.moveTo(64,103);p.quadraticCurveTo(45,115,41,happy?80:123);},"#aa643b",10);
    oval(ctx,41,happy?82:125,9,8,cream,.32,dark,2);
    oval(ctx,49,64,16,18,fur,-.2,dark,2);oval(ctx,125,61,17,18,fur,.2,dark,2);
    oval(ctx,47,64,8,11,"#efab77");oval(ctx,128,62,9,10,"#efab77");
    oval(ctx,88,66,42,41,fur,-.05,dark,2);
    shape(ctx,fur,p=>{p.moveTo(58,41);p.quadraticCurveTo(59,19,79,12);p.quadraticCurveTo(74,19,77,24);p.quadraticCurveTo(92,6,109,14);p.quadraticCurveTo(101,17,99,26);p.quadraticCurveTo(115,17,123,26);p.quadraticCurveTo(113,28,118,40);p.closePath();},dark,2);
    shape(ctx,cream,p=>{p.moveTo(55,73);p.bezierCurveTo(50,49,68,35,86,52);p.bezierCurveTo(103,34,123,46,123,70);p.bezierCurveTo(137,101,109,111,85,110);p.bezierCurveTo(62,111,43,94,55,73);});
    for(const x of [70,104]){
      if(blink){
        shape(ctx,null,p=>{p.moveTo(x-7,65);p.quadraticCurveTo(x,70,x+7,64);},dark,3);
      }else{
        oval(ctx,x,64,11,sad?12:15,"#fffdf1");
        oval(ctx,x+(sad?-2:3),65,5.1,8.2,"#31241e");oval(ctx,x+(sad?-3:1),62,2.1,2.8,"#fff");
      }
      shape(ctx,null,p=>{p.moveTo(x-8,47+(sad?4:0));p.quadraticCurveTo(x,42+(sad?-3:0),x+8,48+(sad?-2:0));},dark,2.4);
    }
    oval(ctx,87,77,9,5,"#a96543");oval(ctx,84,76,2,1.5,"#693d2d");oval(ctx,90,76,2,1.5,"#693d2d");
    oval(ctx,61,82,6,3,"#f385737c");oval(ctx,113,82,6,3,"#f385737c");
    if(sad){
      oval(ctx,88,93,7,7,"#754133");oval(ctx,88,96,4,2,"#df846a");
    }else{
      shape(ctx,"#6b3229",p=>{p.moveTo(73,87);p.quadraticCurveTo(86,92,104,86);p.quadraticCurveTo(99,happy?111:100,87,happy?105:98);p.quadraticCurveTo(77,99,73,87);});
      if(happy)shape(ctx,"#fff3d4",p=>{p.moveTo(76,88);p.quadraticCurveTo(88,92,101,87);p.quadraticCurveTo(94,96,78,93);});
    }
    if(face==="win"){
      bananas(ctx,31,105,.57);
      star(ctx,149,33,11,"#ffe26b");star(ctx,30,40,7,"#ffe997",4);
    }
    if(face==="gold"){
      shape(ctx,gradient(ctx,27,84,66,125,["#fff6b0","#ffd532","#ee9409"]),p=>{
        p.moveTo(20,88);p.bezierCurveTo(35,100,44,114,71,104);
        p.quadraticCurveTo(82,102,79,111);p.bezierCurveTo(59,139,27,116,17,93);p.closePath();
      },"#925125",2.5);
      shape(ctx,null,p=>{p.moveTo(29,101);p.quadraticCurveTo(49,122,68,113);},"#fff6ad",3);
      star(ctx,24,80,10,"#fff4a8",4);star(ctx,76,96,7,"#fff0a0",4);star(ctx,148,34,11,"#ffdf55");
    }
    if(face==="combo"){star(ctx,149,35,10,"#ffd962");star(ctx,28,47,8,"#fff1a1");}
  }

  function drawBurst(canvas, type) {
    const ctx=canvas.getContext("2d");
    ctx.clearRect(0,0,900,620);
    const colors=type==="no"?["#ff9974","#ff5659","#d92750"]:type==="reward"?["#fffead","#ffd54a","#f49b26"]:["#fffaa5","#ffdf4b","#ffc231"];
    const build=(p,scale=1)=>{
      for(let i=0;i<32;i++){
        const a=i*Math.PI/16, r=(i%2?(i%4===1?.66:.72):(i%6===0?1:.94))*scale;
        const x=450+Math.cos(a)*425*r,y=310+Math.sin(a)*280*r;
        if(!i)p.moveTo(x,y);else p.lineTo(x,y);
      }p.closePath();
    };
    shape(ctx,gradient(ctx,0,34,0,600,colors),p=>build(p),"#47282f",17);
    shape(ctx,null,p=>build(p,.91),"#fff0a38e",5);
    for(let i=0;i<17;i++){
      const angle=i*2.4,x=450+Math.cos(angle)*(265+(i%3)*24),y=310+Math.sin(angle)*(161+(i%3)*16);
      oval(ctx,x,y,4+i%5,4+i%5,"#fff2ad77");
    }
  }

  function init() {
    const backdrop=document.querySelector("#jungle");
    const monkey=document.querySelector("#monkey canvas");
    const refresh=()=>{if(backdrop.clientWidth && backdrop.clientHeight)drawJungle(backdrop);};
    refresh();
    const observer=new ResizeObserver(refresh);
    observer.observe(backdrop);
    drawPalm(document.querySelector("#palm"));
    drawMonkey(monkey);
    const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
    const blinkNow=()=>{
      if(motion.matches||document.hidden||face!=="idle")return;
      blink=true;drawMonkey(monkey);
      setTimeout(()=>{blink=false;drawMonkey(monkey);},130);
    };
    setInterval(blinkNow,4400);
  }

  function pose(value) {
    face=value;blink=false;
    drawMonkey(document.querySelector("#monkey canvas"));
  }

  return {init,pose,drawBurst};
})();
