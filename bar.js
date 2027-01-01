// Orthographic plate faces, painted back to front along a foreshortened shaft.
(() => {
  const canvas = document.getElementById('barbell');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const pi = Math.PI;
  const tau = 2 * pi;
  const atlas = new Map();
  const finish = ['#222427','#abb0b4','#fafbfd','#71777c','#1e2128','#686d74','#b9bcbf','#292b31'];
  function ramp(gradient, colors) {
    colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
    return gradient;
  }
  function ring(c, radius, fill, stroke, width = 1) {
    c.beginPath();
    c.arc(0, 0, radius, 0, tau);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.lineWidth = width; c.strokeStyle = stroke; c.stroke(); }
  }
  function zestStamp(c, x, y, height, light = false) {
    const paths = [
      'M 103 194 C 113 195, 118 204, 117 216 C 115 241, 109 267, 100 288 C 94 300, 79 300, 68 287 C 54 270, 43 260, 40 248 C 37 235, 48 221, 68 208 C 84 197, 95 193, 103 194 Z',
      'M 180 120 Q 186 113 193 119 L 215 137 Q 222 143 218 151 C 188 204, 174 282, 174 378 C 174 388, 168 394, 156 398 C 142 402, 124 401, 114 394 C 108 390, 107 382, 107 374 C 108 278, 132 186, 180 120 Z',
      'M 203 230 Q 208 221 216 228 L 227 238 Q 233 243 230 251 C 224 261, 220 271, 219 278 Q 218 284 224 280 C 274 238, 325 196, 369 156 Q 376 150 384 156 L 402 171 Q 409 177 405 186 C 388 214, 374 250, 366 280 Q 365 285 370 280 C 398 250, 428 228, 452 222 Q 460 220 467 225 L 479 235 Q 486 241 482 249 C 472 265, 467 280, 462 294 Q 458 303 449 298 L 441 292 Q 435 287 436 279 C 437 270, 439 263, 433 259 C 419 255, 386 294, 353 340 Q 346 349 337 343 L 315 328 Q 308 323 309 314 C 314 288, 319 266, 324 248 Q 325 243 320 247 C 286 276, 250 306, 221 329 Q 214 334 207 328 L 196 319 Q 190 314 190 305 C 190 278, 195 248, 203 230 Z'
    ];
    c.save();
    c.translate(x, y);
    c.scale(height / 284, height / 284);
    c.translate(-260, -258);
    const orange = c.createLinearGradient(53, 198, 103, 293);
    orange.addColorStop(0, light ? '#FF912E' : '#FFA03D');
    orange.addColorStop(0.52, light ? '#FF6814' : '#FF701A');
    orange.addColorStop(1, light ? '#EA4E07' : '#F05208');
    c.fillStyle = orange;
    c.fill(new Path2D(paths[0]));
    for (let part = 1; part < paths.length; part++) {
      if (light) {
        const iron = part === 1
          ? c.createLinearGradient(118, 116, 206, 400)
          : c.createLinearGradient(219, 153, 448, 344);
        iron.addColorStop(0, '#22252B');
        iron.addColorStop(0.55, '#14161A');
        iron.addColorStop(1, '#0B0C0F');
        c.fillStyle = iron;
      } else {
        c.fillStyle = '#FFFFFF';
      }
      c.fill(new Path2D(paths[part]));
    }
    c.restore();
  }
  function stamp(c, label, bottom, ink) {
    const gap = bottom ? .14 : .177;
    const radius = bottom ? 118 : 116;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = bottom ? '700 15px Arial,sans-serif' : '900 26px Arial,sans-serif';
    for (let i = 0; i < label.length; i++) {
      c.save();
      c.rotate((i - (label.length - 1) / 2) * gap * (bottom ? -1 : 1));
      c.translate(0, bottom ? radius : -radius);
      c.fillStyle = ink;
      c.fillText(label[i], 0, 0);
      c.restore();
    }
  }
  // Cache the high-resolution plate sprites. Animation then only composites them.
  function plate(kg) {
    if (atlas.has(kg)) return atlas.get(kg);
    const image = document.createElement('canvas');
    image.width = 560; image.height = 700;
    const c = image.getContext('2d');
    c.translate(300, 350);
    c.scale(2, 2);
    const colors = {
      25:['#ff6a70','#d53141','#921025','#47031b'],
      20:['#628efb','#254dc0','#102f92','#051239'],
      15:['#ffdf63','#f2b71f','#b7710d','#703609'],
      10:['#53d998','#16975c','#056440','#022d23'],
       5:['#ffffff','#e9ebf0','#969fa9','#525860']
    }[kg];
    const ink = kg === 5 || kg === 15 ? '#232427' : '#fff';
    const diameter = kg === 5 ? .54 : (kg === 10 ? .83 : 1);
    c.scale(diameter, diameter);
    const depth = kg >= 20 ? 28 : 21;
    const [bright, mid, shade, dark] = colors;
    const edge = ramp(c.createLinearGradient(0,-160,0,160),[bright,mid,shade,dark]);
    c.fillStyle = edge;
    c.beginPath();
    c.ellipse(-depth,0,104,160,0,pi / 2,pi * 1.5);
    c.lineTo(0,-160); c.lineTo(0,160); c.closePath(); c.fill();
    c.beginPath();
    c.ellipse(-depth,0,104,160,0,pi/2,pi*1.5);
    c.strokeStyle='#080503b5';
    c.lineWidth=2.5;
    c.stroke();
    c.scale(.65,1);
    const paint = ramp(c.createLinearGradient(-66,-137,75,160),[bright,mid,mid,shade]);
    ring(c,159,paint,'#0007',2);
    ring(c,155,null,'#ffffff60',3);
    ring(c,144,null,'#15080155',3);
    ring(c,141,null,'#ffffff35',2);
    ring(c,87,null,'#0004',5);
    ring(c,83,null,'#ffffff38',2);
    zestStamp(c, 0, -110, kg === 5 ? 42 : 46, kg === 5 || kg === 15);
    stamp(c, 'COMPETITION', true, ink);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = ink;
    for (const sign of [-1, 1]) {
      c.font = kg === 5 ? '900 28px Helvetica Neue,Arial,sans-serif' : '900 31px Helvetica Neue,Arial,sans-serif';
      c.fillText(String(kg), sign * 119, -6);
      c.font = '800 13px Arial,sans-serif';
      c.fillText('KG', sign * 119, 15);
    }
    const metal = c.createConicGradient?.(.2,0,0);
    ring(c,73,'#131419','#05060a80',3);
    ring(c,70,metal ? ramp(metal,['#88898a','#e1e1e2','#5b5e64','#aeafb1','#fefefe','#4d4e50','#88898a']) : '#95979b','#d4d4d5',1);
    for (let r=34;r<69;r+=1.7) ring(c,r,null,'#20212528',.5);
    for (let i=0;i<6;i++) {
      c.save(); c.rotate(i*pi/3); c.translate(0,-55);
      ring(c,5.5,'#474950','#d1d0d1',1.6);
      ring(c,3.5,'#0c0f13'); c.restore();
    }
    ring(c,33,'#2a2b30','#d0d1d4',2);
    ring(c,24,'#151619','#080a0c',1);
    atlas.set(kg,image);
    return image;
  }
  function cylinder(x, end, radius, texture) {
    ctx.fillStyle = ramp(ctx.createLinearGradient(0,-radius,0,radius),finish);
    ctx.fillRect(x,-radius,end-x,2*radius);
    ctx.save(); ctx.translate(x,0); ctx.scale(.65,1);
    ring(ctx,radius,ctx.fillStyle); ctx.restore();
    if (texture) {
      ctx.save();
      ctx.beginPath(); ctx.rect(x,-radius,end-x,2*radius); ctx.clip();
      ctx.strokeStyle = '#03050970'; ctx.lineWidth=.85;
      ctx.beginPath();
      const step=texture==='grip'?4:2.8;
      for(let i=x;i<end+2*radius;i+=step) {
        ctx.moveTo(i,-radius);ctx.lineTo(i-(texture==='grip'?2*radius:0),radius);
        if(texture==='grip'){ctx.moveTo(i,radius);ctx.lineTo(i-2*radius,-radius);}
      }
      ctx.stroke(); ctx.restore();
    }
    if (texture==='grip' || radius===10.5) return;
    ctx.save();ctx.translate(end,0);ctx.scale(.65,1);
    ring(ctx,radius,'#494e57','#aaaeb3',1);
    ring(ctx,radius*.82,'#181a20','#0a0b0d',1);
    if(end===485) ring(ctx,radius*.58,'#19191b','#ff7529',2);
    ctx.restore();
  }
  // Mirror the plate sets shown by the six captured powerlifting screens.
  function stack(perSide) {
    return {0:[],10:[10],20:[20],30:[25,5],40:[25,15],50:[25,25]}[perSide];
  }
  function offsets(weights) {
    let base=0;
    return weights.map(kg=>{const offset=base;base+=kg>=20?32:23;return offset;});
  }
  function draw(discs) {
    ctx.setTransform(canvas.width/1100,0,0,canvas.height/600,0,0);
    ctx.clearRect(0,0,1100,600);
    ctx.save();
    ctx.translate(525,275);
    ctx.rotate(.213);
    function side(direction) {
      const near=direction===1;
      const scale=near?1.12:.86;
      const seat=near?262:-264;
      const order=near?discs:[...discs].reverse();
      for (const disc of order) {
        const x=seat+direction*(disc.at*(near?1:.77)+disc.travel*435);
        ctx.save();
        ctx.globalAlpha=disc.alpha;
        ctx.translate(x,0); ctx.scale(scale,scale);
        ctx.rotate(direction*disc.travel*.28);
        ctx.drawImage(plate(disc.kg),-150,-175,280,350);
        ctx.restore();
        if(near && x<485) cylinder(x,485,20,'grooves');
      }
    }
    cylinder(-459,-267,16,'grooves');
    side(-1);
    cylinder(-265,-247,26);
    cylinder(-247,209,10.5);
    for(const a of [-235,-64,90])cylinder(a,a+128,10.8,'grip');
    cylinder(205,226,31);
    cylinder(226,485,20,'grooves');
    side(1);
    ctx.restore();
  }

  let weight=60;
  let loaded=stack(20);
  let frame=0;
  function setWeight(value) {
    if (![20,40,60,80,100,120].includes(value)) return weight;
    if (weight===value) return weight;
    weight=value;
    const next=stack((value-20)/2);
    const before=loaded;
    loaded=next;
    const oldPos=offsets(before), newPos=offsets(next);
    let keep=0;
    while(keep<before.length&&before[keep]===next[keep])keep++;
    cancelAnimationFrame(frame);
    const start=performance.now();
    const removal=before.length>keep?340:0;
    const duration=removal+(next.length>keep?490:0);
    const ease=t=>t*t*(3-2*t);
    const norm=t=>Math.min(1,Math.max(0,t));
    function tick(now) {
      const ms=still.matches?duration:now-start;
      const removing=ms<removal;
      const list=removing?before:next;
      const distances=removing?oldPos:newPos;
      const t=removing?norm(ms/340):norm((ms-removal)/490);
      const travel=removing?ease(t):Math.pow(1-t,2.5);
      draw(list.map((kg,i)=>({kg,at:distances[i],travel:i<keep?0:travel,
        alpha:i<keep?1:1-norm((travel-.46)/.42)})));
      if(ms<duration)frame=requestAnimationFrame(tick);
    }
    tick(start);
    return weight;
  }
  draw([{kg:20,at:0,travel:0,alpha:1}]);
  window.barDemo={setWeight, perSide: () => [...loaded]};
})();
