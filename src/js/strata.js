(function(){
  "use strict";
  var CFG=window.STRATA_CONFIG||{};
  var FLAVOURS=CFG.flavours, SIZES=CFG.sizes, ORDER=CFG.order||{};
  var money=function(n){return (CFG.currencySymbol||"£")+n.toFixed(2)};
  var showPrices=CFG.showPrices!==false;   /* false: no prices anywhere on the page */
  var reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* marquee */
  /* marquee: built from the flavours in config.js */
  var words=(FLAVOURS||[]).map(function(f){return f.name+" ✦ "}).join("")+"Made to order ✦ Halal ✦ Alcohol free ✦ ";
  Array.prototype.forEach.call(document.querySelectorAll(".brand-name"),function(el){if(CFG.brand)el.textContent=CFG.brand});
  /* each half of the track repeats the words enough times to be wider
     than any screen, so the band never shows an empty stretch */
  var half=new Array(5).join("<span>"+words+"</span>");
  document.getElementById("marqueeTrack").innerHTML=half+half;

  /* ==========================================================
     THE DROPPING LAYERS, section by section
     The headline section comes first, with no tiramisu. Layer 1
     drops in on the first layer section. Then the same beats repeat for every section, and
     none of them starts early: the layers only start to drop
     once the next section's center area is visible, meaning
     the center point, set a bit lower at 42% down that
     section, has come into view at the bottom of the screen.
     From that moment:
       1. The WHOLE stack drops down to the next section.
       2. It lands on that section and rides up with it.
       3. It stops in the middle of the screen and stays still.
       4. Only then does the next layer drop from the top and
          land on the parked stack with a squash, just as the
          section settles into place.
     The last section is taller, its words pinned, so the closing
     sequence plays out beat by beat as you scroll through it:
     the empty tub rises up under the hovering layers, the layers
     lower into the tub, the clear cover drops in from above,
     and finally the paper label comes down onto the cover and folds over the
     edge to seal it. It all stays settled a bit lower than the middle,
     in the clear space between the heading text and the hours
     and button below, scaled to fit that space so it covers
     neither, and leaves with the section at the end.
     Everything is tied to scroll position, so scrolling back up
     plays it in reverse. The slice is an SVG (viewBox 590x448),
     so fall distances in screen pixels are converted to SVG
     units with unitsPerPx.
     ========================================================== */
  var sliceFixed=document.getElementById("sliceFixed"),
      stackWrap=document.getElementById("stackWrap"),
      tubBack=document.getElementById("tubBack"),
      tubFront=document.getElementById("tubFront"),
      cover=document.getElementById("cover"),
      tubRims=Array.prototype.slice.call(document.querySelectorAll(".tub-rim")),
      label=document.getElementById("label"),
      labelShade=document.getElementById("labelShade"),
      shadow=document.getElementById("sliceShadow"),
      cocoaReal=document.getElementById("cocoaReal"),
      layers=Array.prototype.slice.call(stackWrap.querySelectorAll(".s-layer")),
      sections=Array.prototype.slice.call(document.querySelectorAll(".j-sec")),
      introSec=document.querySelector(".intro"),
      finaleHead=document.querySelector(".sec-6 .j-head"),
      finaleBottom=document.querySelector(".sec-6 .j-bottom");

  /* the dark cocoa top is sprinkle, not a solid block: thousands
     of particles scattered over the long rounded-rectangle top
     (local x along the length, y along the depth, projected the
     same way the SVG layers are drawn), plus a little dusting
     caught on the cream just below the top edge */
  (function(){
    var seed=20261215;
    function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
    var cols=["#2b1408","#3a1d0e","#4a2413","#54301a","#241005"];
    function bit(sx,sy,big){
      var rx=(big?1.5+rnd()*2.3:0.8+rnd()*1.2).toFixed(1),
          ry=(big?0.8+rnd()*1.1:0.5+rnd()*0.7).toFixed(1);
      return '<ellipse class="cocoa-bit" cx="'+sx.toFixed(1)+'" cy="'+sy.toFixed(1)+
        '" rx="'+rx+'" ry="'+ry+'" fill="'+cols[Math.floor(rnd()*cols.length)]+
        '" opacity="0" data-o="'+(0.72+rnd()*0.28).toFixed(2)+
        '" data-delay="'+(rnd()*0.55).toFixed(3)+
        '" data-fall="'+Math.floor(150+rnd()*140)+
        '" data-dx="'+(rnd()*14-7).toFixed(1)+
        '" transform="rotate('+Math.floor(rnd()*180)+' '+sx.toFixed(1)+' '+sy.toFixed(1)+')"/>';
    }
    var out=[],placed=0,guard=0;
    while(placed<2600&&guard<24000){
      guard++;
      var x=4+rnd()*332,y=4+rnd()*162;
      var dx=Math.max(Math.abs(x-170)-132,0),dy=Math.max(Math.abs(y-85)-47,0);
      if(dx*dx+dy*dy>1444)continue;   /* keep inside the rounded corners */
      out.push(bit(255+x-y,420-0.270588*(x+y)-184,true));
      placed++;
    }
    for(var i=0;i<170;i++){
      var ex,ey,ez=168+rnd()*15;
      if(rnd()<0.72){ex=10+rnd()*320;ey=rnd()*5}
      else{ex=rnd()*5;ey=10+rnd()*150}
      out.push(bit(255+ex-ey,420-0.270588*(ex+ey)-ez,false));
    }
    document.getElementById("cocoaBits").innerHTML=out.join("");
  })();

  /* the sponge layers are two separate fingers, each dropping and
     tilting around its own middle */
  var fingers=layers.map(function(el){
    return Array.prototype.slice.call(el.querySelectorAll(".finger")).map(function(f){
      var p=f.getAttribute("data-pivot").split(",");
      return {el:f,pivot:{x:+p[0],y:+p[1]}};
    });
  });

  /* the cocoa layer is sprinkle particles, not a block: each
     particle falls on its own delay and settles on the cream */
  var cocoaBits=Array.prototype.slice.call(
    layers[4].querySelectorAll(".cocoa-bit")).map(function(el){
      return {el:el,
        baseTransform:el.getAttribute("transform")||"",
        opacity:parseFloat(el.getAttribute("data-o"))||0.9,
        delay:parseFloat(el.getAttribute("data-delay"))||0,
        fall:parseFloat(el.getAttribute("data-fall"))||140,
        dx:parseFloat(el.getAttribute("data-dx"))||0};
    });

  /* once landed, the sprinkle melts into the dusting under it */
  var BIT_REST=0.22;
  function clamp01(v){return v<0?0:v>1?1:v}
  /* The two mascarpone layers are poured, not dropped: a stream of
     cream falls from above onto the middle of the stack, lands as a
     puddle that spreads out and fills to the edges while it rises to
     full depth, the stream thins off from the top, the puddle becomes
     the finished layer, and the cream slumps and settles. */
  var K=0.270588;
  var pours=layers.map(function(el){
    var n=el.getAttribute("data-pour");
    if(!n)return null;
    var g=document.getElementById("pour"+n);
    return {g:g,stream:g.querySelector(".pour-stream"),hi:g.querySelector(".pour-hi"),
      top:document.querySelector("#pudClip"+n+" .pud-top"),tex:g.querySelector(".pud-tex"),pud:g.querySelector(".pud"),side:g.querySelector(".pud-side"),
      coils:Array.prototype.slice.call(g.querySelectorAll(".pour-mound ellipse")),
      rims:Array.prototype.slice.call(g.querySelectorAll(".pud-rim")),
      x:parseFloat(g.getAttribute("data-x")),y:parseFloat(g.getAttribute("data-y")),
      y0:parseFloat(g.getAttribute("data-top")),h:parseFloat(g.getAttribute("data-h"))};
  });
  function plane(y){return "matrix(1,-"+K+",-1,-"+K+",255,"+y.toFixed(1)+")"}
  /* a smooth closed curve through points (Q through the midpoints) */
  function smoothClosed(P){
    var n=P.length,d="";
    for(var k=0;k<n;k++){
      var a=P[k],b=P[(k+1)%n],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
      d+=(k?" Q":"M"+((P[n-1][0]+a[0])/2).toFixed(1)+","+((P[n-1][1]+a[1])/2).toFixed(1)+" Q")+
        a[0].toFixed(1)+","+a[1].toFixed(1)+" "+mx.toFixed(1)+","+my.toFixed(1);
    }
    return d+"Z";
  }
  /* the spreading puddle: an uneven blob in the plane of the layer */
  function blob(r,ph){
    var P=[];
    for(var k=0;k<36;k++){
      var a=k/36*Math.PI*2;
      var rr=r*(1+0.075*Math.sin(3*a+ph)+0.045*Math.sin(5*a+2.1*ph)+0.03*Math.sin(9*a+3.3*ph));
      P.push([170+rr*Math.cos(a),85+rr*Math.sin(a)]);
    }
    return smoothClosed(P);
  }
  /* smooth open curve through points */
  function smoothOpen(P,start){
    var d=start?"M"+P[0][0].toFixed(1)+","+P[0][1].toFixed(1):" L"+P[0][0].toFixed(1)+","+P[0][1].toFixed(1);
    for(var k=1;k<P.length-1;k++){
      var a=P[k],b=P[k+1];
      d+=" Q"+a[0].toFixed(1)+","+a[1].toFixed(1)+" "+((a[0]+b[0])/2).toFixed(1)+","+((a[1]+b[1])/2).toFixed(1);
    }
    var z=P[P.length-1];
    return d+" L"+z[0].toFixed(1)+","+z[1].toFixed(1);
  }
  function pourLayer(i,t,vh,upp){
    var el=layers[i],po=pours[i];
    el.removeAttribute("transform");
    if(t<=0){
      el.setAttribute("opacity","0");po.g.setAttribute("opacity","0");return;
    }
    po.g.setAttribute("opacity","1");
    /* the puddle spreads out from where the stream lands and rises */
    var grow=clamp01((t-0.14)/0.6),spread=easeOutCubic(grow);
    var depth=po.h*(0.3+0.7*smooth(grow));
    var surf=po.y0+(po.h-depth);
    var d=blob(2+228*spread,i*1.7+t*2.4);
    /* the puddle uncovers the cream photo itself, so nothing changes
       when it becomes the finished layer */
    po.top.setAttribute("d",d);po.top.setAttribute("transform",plane(po.y0));
    var sink="translate(0 "+(surf-po.y0).toFixed(1)+")";
    po.tex.setAttribute("transform",sink);po.side.setAttribute("transform",sink);
    var n=po.rims.length;
    po.rims.forEach(function(c,k){
      c.setAttribute("d",d);c.setAttribute("transform",plane(po.y0+depth*(k+1)/n));
    });
    var swap=smooth((t-0.72)/0.12);
    el.setAttribute("opacity",swap>0?"1":"0");
    po.pud.setAttribute("opacity",(1-swap).toFixed(3));

    /* the stream: a thick ribbon of cream. It sways and wobbles,
       necks in a little as it speeds up, its head falls with
       gravity, and later its top lets go and it thins off. */
    var sx=po.x,sy=po.y+(surf-po.y0);
    var top=sy-1.05*vh*upp,len=sy-top;
    var head=clamp01(t/0.16),tail=clamp01((t-0.62)/0.18);
    var hy=top+len*head*head,ty=top+len*tail*tail;
    var bottomX=sx,wb=0;
    if(tail>=1||hy-ty<2){po.stream.setAttribute("d","");po.hi.setAttribute("d","")}
    else{
      var Lp=[],Rp=[],Hp=[],m=40;
      for(var k=0;k<=m;k++){
        var yy=ty+(hy-ty)*k/m,f=(yy-top)/len;
        var w=76*Math.pow(1+3*f,-0.42)*(1-0.45*tail);
        if(tail>0)w*=0.25+0.75*smooth((yy-ty)/90);        /* thinning top end */
        if(head<1&&hy-yy<16)w*=1+0.22*Math.sin((hy-yy)/16*Math.PI);  /* blob head */
        var sway=(1.5+7*Math.pow(f,1.2))*(0.85*Math.sin(yy/150-t*14+i)+0.3*Math.sin(yy/71+t*9+i*2));
        if(f>0.92)sway*=1-(f-0.92)/0.08*0.6;
        var cx=sx+sway;
        var l=w/2*(1+0.05*Math.sin(yy/37+t*16)+0.05*Math.sin(yy/19+t*30)+0.03*Math.sin(yy/7+t*47)),r=w/2*(1+0.06*Math.sin(yy/41-t*13)+0.05*Math.sin(yy/23-t*27+1)+0.03*Math.sin(yy/8.5-t*41));
        Lp.push([cx-l,yy]);Rp.unshift([cx+r,yy]);
        Hp.push([cx-l*0.45,yy]);
        if(k===m){bottomX=cx;wb=w}
      }
      var tipY=hy+(head<1?9:4);
      po.stream.setAttribute("d",smoothOpen(Lp,true)+" Q"+bottomX.toFixed(1)+","+tipY.toFixed(1)+" "+Rp[0][0].toFixed(1)+","+Rp[0][1].toFixed(1)+smoothOpen(Rp,false).replace(/^ L[^ ]+/,"")+" Z");
      var Hr=Hp.map(function(p,k){return [p[0]+Math.max(1.2,(Lp[k][0]-p[0])*-0.35),p[1]]}).reverse();
      po.hi.setAttribute("d",hy-ty<60?"":smoothOpen(Hp.slice(2,m-3),true)+smoothOpen(Hr.slice(3,m-2),false)+" Z");
    }
    /* where it lands it folds over itself in soft coils */
    var mound=(head>=1&&tail<1)?Math.min(1,(t-0.16)/0.05)*(1-tail):0;
    po.coils.forEach(function(c,k){
      if(mound<=0.01){c.setAttribute("rx","0");c.setAttribute("ry","0");return}
      var rx=wb*(1.25-k*0.24)*(1+0.08*Math.sin(t*44+k*1.9))*mound;
      c.setAttribute("rx",rx.toFixed(1));c.setAttribute("ry",(rx*0.42).toFixed(1));
      c.setAttribute("cx",(bottomX+Math.sin(t*31+k*2.3)*wb*0.18).toFixed(1));
      c.setAttribute("cy",(sy+2-k*wb*0.2*mound).toFixed(1));
    });
    /* as the stream eases off, the cream slumps: it sinks a little
       and bulges outward, then settles */
    if(t>0.72&&t<1){
      var k2=(t-0.72)/0.28,w2=Math.sin(k2*Math.PI*2)*Math.exp(-2.2*k2),by=po.y0+po.h+28;
      el.setAttribute("transform","translate(340 "+by+") scale("+(1+0.022*w2).toFixed(4)+" "+(1-0.05*w2).toFixed(4)+") translate(-340 "+(-by)+")");
    }
  }

  function easeOutCubic(t){return 1-Math.pow(1-t,3)}
  function easeOutBounce(t){
    var n=7.5625,d=2.75;
    if(t<1/d)return n*t*t;
    if(t<2/d)return n*(t-=1.5/d)*t+.75;
    if(t<2.5/d)return n*(t-=2.25/d)*t+.9375;
    return n*(t-=2.625/d)*t+.984375;
  }
  function smooth(t){t=clamp01(t);return t*t*(3-2*t)}
  /* the label: it comes down level onto the cover, its shadow
     closing up under it, then its flaps fold down over the join
     between cover and tub to seal it */
  var flaps=Array.prototype.slice.call(label.querySelectorAll(".label-flap")).map(function(el){
    function nums(n){return el.getAttribute("data-"+n).split(",").map(Number)}
    return {el:el,edge:nums("edge"),out:nums("out"),down:nums("down")[0]};
  });
  function setLabel(t){
    var up=1-easeOutCubic(clamp01(t/0.6)),fold=smooth((t-0.55)/0.45)*Math.PI/2;
    label.setAttribute("opacity",Math.min(1,t*6).toFixed(3));
    label.setAttribute("transform","translate(0 "+(-150*up).toFixed(1)+")");
    labelShade.setAttribute("transform","translate(2 "+(4+150*up).toFixed(1)+")");
    labelShade.setAttribute("opacity",(1-0.7*up).toFixed(2));
    flaps.forEach(function(f){
      var e=f.edge,x=f.out[0]*Math.cos(fold),y=f.out[1]*Math.cos(fold)+f.down*Math.sin(fold);
      f.el.setAttribute("points",[[e[0],e[1]],[e[2],e[3]],[e[2]+x,e[3]+y],[e[0]+x,e[1]+y]]
        .map(function(p){return p[0].toFixed(1)+","+p[1].toFixed(1)}).join(" "));
      /* the far flap goes out of sight behind the tub */
      if(f.out[0]<0)f.el.setAttribute("opacity",y>-4?"0":"1");
    });
  }
  /* the tub's own rim shows less once the lid closes over it */
  function setRim(t){tubRims.forEach(function(el){el.setAttribute("opacity",(1-0.8*smooth((t-0.6)/0.4)).toFixed(2))})}
  function unitsPerPx(){return 448/Math.max(1,sliceFixed.clientHeight)}

  /* section tops and heights, measured so the drops line up with
     the sections on any screen size */
  var tops=[],heights=[],journeyBottom=0,introTop=0;
  /* Where the finished cake in its tub finally stops: a bit
     lower than the middle of the screen, centred in the clear
     space in the last section between the heading text above
     and the hours and button below, and scaled down if needed
     to fit that space, so it never covers the text. Measured
     from the real text positions, so it holds on any screen. */
  /* On wide screens there is room beside the heading, so the
     finished tub moves to the right and sits centred in the space
     to the right of the words, as large as that space allows.
     On phones and narrow screens it stays in the middle. */
  var finalShift=0,finalShiftX=0,finalScale=1;
  /* On wide screens (900px+) the slice lives in the empty right
     side of every layer section, clear of the words on the left,
     and grows to fill that space. Narrower screens keep it centred
     with the size set in the CSS. */
  var headParas=Array.prototype.slice.call(document.querySelectorAll(".j-sec .j-head"));
  /* side layout: any screen 900px+ wide, and smaller landscape
     screens or panes (wider than tall) from 600px, such as a
     laptop with a zoomed or split browser window */
  function sideLayout(){
    var vw=document.documentElement.clientWidth,vh=window.innerHeight;
    return vw>=900||(vw>=600&&vw>=vh*1.25);
  }
  function placeSlice(){
    var vw=document.documentElement.clientWidth,vh=window.innerHeight,root=document.documentElement;
    sliceFixed.style.width="";sliceFixed.style.left="";
    root.style.removeProperty("--slice-x");
    if(!sideLayout())return;
    var textRight=0;
    /* measure the words themselves, not their full-width boxes */
    var rng=document.createRange();
    headParas.forEach(function(h){Array.prototype.forEach.call(h.children,function(c){
      rng.selectNodeContents(c);textRight=Math.max(textRight,rng.getBoundingClientRect().right)})});
    var pad=Math.max(24,Math.min(84,vw*0.06)),
        areaL=textRight+32,areaR=vw-pad,
        w=Math.max(160,Math.min(780,areaR-areaL,vh*0.62*1.317));
    sliceFixed.style.width=w+"px";
    sliceFixed.style.left=((areaL+areaR)/2)+"px";
    root.style.setProperty("--slice-x",((areaL+areaR)/2)+"px");
  }
  function measure(){
    placeSlice();
    tops=sections.map(function(s){return s.offsetTop});
    introTop=introSec?introSec.offsetTop:0;
    heights=sections.map(function(s){return s.offsetHeight});
    var last=sections[sections.length-1];
    journeyBottom=last.offsetTop+last.offsetHeight;
    var gapTop=finaleHead.offsetTop+finaleHead.offsetHeight+12,
        gapBottom=finaleBottom.offsetTop-12,
        gapHeight=Math.max(0,gapBottom-gapTop),
        cakeHeight=Math.max(1,sliceFixed.clientHeight),
        topStyle=window.getComputedStyle(sliceFixed).top,
        middle=topStyle.indexOf("%")>-1
          ?parseFloat(topStyle)/100*window.innerHeight
          :(parseFloat(topStyle)||window.innerHeight*0.52);
    finalScale=Math.min(1,Math.max(0.58,gapHeight/cakeHeight));
    finalShift=(gapTop+gapBottom)/2-middle;
    finalShiftX=0;
    var vw=document.documentElement.clientWidth;
    if(sideLayout()){
      var headRight=0;
      var rng2=document.createRange();
      Array.prototype.forEach.call(finaleHead.children,function(c){
        rng2.selectNodeContents(c);headRight=Math.max(headRight,rng2.getBoundingClientRect().right)});
      var pad=parseFloat(window.getComputedStyle(finaleHead.parentNode).paddingRight)||40,
          areaL=headRight+32,areaR=vw-pad,
          areaT=finaleHead.offsetTop,areaB=gapBottom,
          cakeWidth=Math.max(1,sliceFixed.clientWidth);
      finalScale=Math.min(1,Math.max(0.4,Math.min((areaR-areaL)/cakeWidth,(areaB-areaT)/cakeHeight)));
      finalShiftX=(areaL+areaR)/2-(parseFloat(sliceFixed.style.left)||vw/2);
      finalShift=(areaT+areaB)/2-middle;
    }
  }

  /* layer 1 drops in once when the page first opens */
  /* (only used when there is no headline section above layer 1) */
  var introT=(reduced||window.scrollY>10||introSec)?1:0,introStart=null;
  function introStep(now){
    if(introStart===null)introStart=now;
    introT=clamp01((now-introStart)/950);
    update();
    if(introT<1)requestAnimationFrame(introStep);
  }

  function dropLayer(el,pivot,t,dir,vh,upp){
    /* Real gravity: the layer accelerates evenly (distance grows
       with time squared), tilted a little and drifting as it falls,
       stretching slightly with speed. On contact it squashes, then
       springs back with a damped squash-and-stretch, a small rebound
       hop and a fading wobble before it settles flat. */
    var F=0.62,hit=0;                      /* share of t spent falling */
    var fall=clamp01(t/F),e=fall*fall;
    var y=(1-e)*-0.92*vh*upp,x=(1-e)*dir*-16,rot=(1-e)*dir*7;
    var sx=1-0.025*e*(t<F?1:0),sy=1+0.05*e*(t<F?1:0);
    if(t>=F&&t<1){
      var k=(t-F)/(1-F),d=Math.exp(-4.5*k),osc=Math.cos(k*Math.PI*3.2)*d;
      sy=1-0.17*osc;sx=1+0.08*osc;
      y=-Math.abs(Math.sin(k*Math.PI*2))*Math.exp(-5*k)*16;
      x=0;rot=dir*2.4*Math.sin(k*Math.PI*3)*d;
      hit=Math.max(0,osc);
    }else if(t>=1){y=0;x=0;rot=0;sx=1;sy=1}
    el.setAttribute("opacity",t>0?"1":"0");
    el.setAttribute("transform",
      "translate("+x.toFixed(1)+" "+y.toFixed(1)+") translate("+pivot.x.toFixed(1)+" "+pivot.y.toFixed(1)+")"+
      " rotate("+rot.toFixed(2)+") scale("+sx.toFixed(3)+" "+sy.toFixed(3)+")"+
      " translate("+(-pivot.x).toFixed(1)+" "+(-pivot.y).toFixed(1)+")");
    /* how hard this layer is hitting the stack right now */
    return hit;
  }

  /* the back finger drops first, then the front one lands beside it */
  function dropFingers(i,t,vh,upp){
    var hit=0,each=0.66;
    layers[i].setAttribute("opacity",t>0?"1":"0");
    fingers[i].forEach(function(f,k){
      var ft=clamp01((t-k*(1-each))/each);
      hit=Math.max(hit,dropLayer(f.el,f.pivot,ft,k?-1:1,vh,upp)*0.6);
    });
    return hit;
  }

  /* The animation follows a smoothed scroll position that eases
     after the real one, so a jumpy mouse wheel still gives a fluid
     fall with some weight to it. Where the stack sits in its section
     always uses the real position, so it never slides off it. */
  var smoothY=window.scrollY,lastT=0,smoothing=false;
  function tick(now){
    var target=window.scrollY,dt=lastT?Math.min(64,now-lastT):16;
    lastT=now;
    smoothY+=(target-smoothY)*(1-Math.exp(-dt/85));
    if(Math.abs(target-smoothY)<0.5)smoothY=target;
    update();
    if(smoothY!==target)requestAnimationFrame(tick);
    else{smoothing=false;lastT=0}
  }

  function update(){
    var vh=window.innerHeight,y=smoothY,yr=window.scrollY;
    if(reduced)y=yr;
    updateShow(y,vh);
    if(reduced){
      /* no falling: show the finished slice in its tub, above
         everything, staying on the "in the tub" section */
      layers.forEach(function(el){el.setAttribute("opacity","1");el.removeAttribute("transform")});
      fingers.forEach(function(fs){fs.forEach(function(f){f.el.removeAttribute("transform")})});
      cocoaReal.setAttribute("opacity","1");
      pours.forEach(function(po){if(po)po.g.setAttribute("opacity","0")});
      [tubBack,tubFront,cover].forEach(function(el){el.setAttribute("opacity","1");el.removeAttribute("transform")});
      setLabel(1);setRim(1);
      stackWrap.removeAttribute("transform");
      cocoaBits.forEach(function(p){
        p.el.setAttribute("opacity",p.opacity*BIT_REST);
        if(p.baseTransform)p.el.setAttribute("transform",p.baseTransform);
        else p.el.removeAttribute("transform");
      });
      shadow.setAttribute("opacity","1");shadow.removeAttribute("transform");
      sliceFixed.style.opacity="1";
      sliceFixed.style.visibility="visible";
      var pinEnd0=tops[5]!==undefined?tops[5]+heights[5]-vh:0;
      var stayY0=(y>pinEnd0?-(y-pinEnd0):0)+finalShift;
      sliceFixed.style.transform="translate(-50%,-50%) translate("+finalShiftX+"px,"+stayY0+"px) scale("+finalScale+")";
      return;
    }

    var upp=unitsPerPx(),impact=0,finaleTop=tops[5];
    /* The trigger for every drop into section i: the scroll
       position where that section's center point, set a bit
       lower at 42% down the section, first becomes visible at
       the bottom of the screen. Before that scroll position
       the layers do not move at all, however far the old
       section has scrolled out. */
    /* the finale is taller than the screen; its trigger is still
       the center point of its first screenful coming into view */
    /* Each layer section is pinned for a while as you scroll. Its
       layer drops in as the section arrives and settles, landing
       by the time the section is in place, and then everything
       stays still until the section scrolls away and the next
       one brings the next layer. */
    /* the finger layers take a little longer: two pieces land in turn */
    function dropPhase(i){
      var two=fingers[i].length;
      return phase(tops[i]-(two?0.14:0.12)*vh,tops[i]+(two?0.17:0.08)*vh);
    }
    function phase(start,end){return clamp01((y-start)/(end-start))}

    /* ---- where the whole stack is, beat by beat ----
       Distances are in units of the scroll length between the
       two sections (len), counted from the trigger T above:
       before T     parked in the middle, next section's center
                    area not visible yet, nothing drops
       T to T+0.12  the whole stack drops down, a good way into
                    the next section
       T+0.12-0.32  it has landed on the next section and rides
                    up with it
       T+0.32-0.34  it stops in the middle and stays still
       T+0.34-0.55  the next layer drops onto the still stack,
                    a bit sooner than before,
                    landing just as the section settles in
       after that   hold, parked, until the following section's
                    center area becomes visible               */
    var offset=0,stretch=0,air=0,settle=0,tilt=0;
    /* where the pinned finale words start scrolling away again;
       until then the cake holds its final lower stop while the
       tub, cover and label sequence plays around it */
    var finalePinEnd=finaleTop+heights[5]-vh;
    if(y>=finalePinEnd)settle=1;

    /* The flow, section by section:
         1. a layer drops onto the stack in its section
         2. the stack stays in that section and scrolls with it
         3. once the next section's landing spot comes into view,
            the whole stack falls into the next section
         4. it lands there and rides up with that section
         5. the next layer drops on top, and so on.
       anchorOff(i) is where section i's landing spot is, relative
       to the middle of the screen. The last section is pinned, so
       there the spot holds still until the section scrolls away. */
    function anchorOff(i){
      if(i<5)return tops[i]-yr;
      if(yr<tops[5])return tops[5]-yr;
      return yr<=finalePinEnd?0:-(yr-finalePinEnd);
    }
    function fallStart(i){return tops[i+1]-0.70*vh}   /* next landing spot in view */
    function fallEnd(i){return tops[i+1]-0.22*vh}     /* landed, low in the next section */
    offset=anchorOff(0);
    for(var s=0;s<5;s++){
      if(y<fallStart(s))break;
      if(y<fallEnd(s)){
        /* it tips off the edge with a small lift, then falls under
           gravity, leaning a little, into the next section */
        var y0=fallStart(s),dt=(y-y0)/(fallEnd(s)-y0),
            from=tops[s]-y0,to=anchorOff(s+1),
            u=clamp01((dt-0.1)/0.9),e=u*u,
            lift=14*Math.sin(Math.min(1,dt/0.1)*Math.PI/2)*(1-e);
        offset=from+(to-from)*e-lift;
        stretch=0.06*e*(1-e)*4;                  /* stretches with speed */
        air=Math.sin(dt*Math.PI);
        tilt=(s%2?-1:1)*3.5*Math.sin(dt*Math.PI);
        break;
      }
      offset=anchorOff(s+1);
      /* landing: a squash, a small bounce and a settling wobble */
      var land=(y-fallEnd(s))/(0.14*vh);
      if(land<1){
        var dmp=Math.exp(-4.5*land);
        impact=Math.max(impact,Math.max(0,Math.cos(land*Math.PI*3)*dmp));
        offset-=Math.abs(Math.sin(land*Math.PI*2))*Math.exp(-5*land)*22;
        tilt=(s%2?1:-1)*1.6*Math.sin(land*Math.PI*3)*dmp;
      }
    }

    /* layer 1: the item in the first section */
    /* with the headline section first, layer 1 drops in on the
       first layer section, on the same beat as the layers after it;
       until then the slice and its shadow are not shown */
    var t0=introT;
    if(introSec)t0=dropPhase(0);
    impact=Math.max(impact,dropFingers(0,t0,vh,upp));
    /* layers 2 to 4: each starts to drop only after its section's
       center area has become visible and the stack below it has
       dropped, ridden up and stopped in the middle */
    for(var i=1;i<4;i++){
      var t=dropPhase(i);
      if(pours[i])pourLayer(i,t,vh,upp);
      else impact=Math.max(impact,dropFingers(i,t,vh,upp));
    }
    /* layer 5, the cocoa: no block drops. The sprinkle rains
       down particle by particle, each on its own delay, and
       settles across the top of the cream */
    var ct=dropPhase(4);
    layers[4].setAttribute("opacity",ct>0?"1":"0");
    layers[4].removeAttribute("transform");
    var melt=1-(1-BIT_REST)*smooth((ct-0.75)/0.25);
    cocoaBits.forEach(function(p){
      var lt=clamp01((ct-p.delay)/(1-p.delay));
      var e=Math.pow(lt,1.6);                 /* gravity per particle */
      var py=(1-e)*-p.fall,px=(1-e)*p.dx;
      p.el.setAttribute("opacity",(lt<=0?0:Math.min(1,lt*3.5)*p.opacity*melt).toFixed(3));
      p.el.setAttribute("transform",
        "translate("+px.toFixed(1)+" "+py.toFixed(1)+") "+p.baseTransform);
    });
    /* the real cocoa dusting builds up under the falling sprinkle */
    cocoaReal.setAttribute("opacity",smooth((ct-0.2)/0.7).toFixed(3));
    if(ct>0.82&&ct<1)impact=Math.max(impact,Math.sin((ct-0.82)/0.18*Math.PI)*0.5);

    /* last section, beat by beat. Once its center area is visible
       the stack drops in, stops, and hovers a little high while
       it settles to its final lower stop, clear of the text,
       shrinking to fit if it must. Then, through the pinned
       scroll of the taller section:
         0.00-0.20  the empty tub rises up under the layers
         0.22-0.42  the layers lower into the tub and settle
         0.50-0.70  the clear cover drops in from above
         0.76-0.94  the label comes down onto the cover, then folds
                    over the edge to seal it
       with a short hold between beats, and the finished tub held
       at the end before the section scrolls away. */
    var settleT=phase(tops[5]-0.22*vh,tops[5]+0.05*vh);
    if(y<finalePinEnd)settle=easeOutCubic(settleT);
    offset+=finalShift*settle;
    var cakeScale=1+(finalScale-1)*settle;
    var seqStart=tops[5]+0.02*vh,seqEnd=finalePinEnd-0.08*vh,
        seqLen=Math.max(1,seqEnd-seqStart);
    function beat(a,b){return clamp01((y-(seqStart+a*seqLen))/((b-a)*seqLen))}

    /* beat 1: the empty tub rises in under the hovering layers */
    var tubT=beat(0,0.20);
    var tubY=(1-easeOutCubic(tubT))*0.66*vh*upp;
    var tubOpacity=tubT<=0?0:Math.min(1,tubT*3);
    [tubBack,tubFront].forEach(function(el){
      el.setAttribute("opacity",tubOpacity.toFixed(3));
      el.setAttribute("transform","translate(0 "+tubY.toFixed(1)+")");
    });

    /* beat 2: the layers, held high as they ride in, lower into
       the tub and land with a small bounce */
    var hover=easeOutCubic(settleT);
    var inT=beat(0.22,0.42);
    var stackY=-170*hover*(1-easeOutBounce(inT));
    if(inT>0.8&&inT<1)impact=Math.max(impact,Math.sin((inT-0.8)/0.2*Math.PI)*0.8);

    /* beat 3: the cover comes in from above, straightening as it
       drops onto the rim */
    var coverT=beat(0.50,0.70),coverE=easeOutCubic(coverT);
    cover.setAttribute("opacity",(coverT<=0?0:Math.min(1,coverT*4)).toFixed(3));
    cover.setAttribute("transform",
      "translate(0 "+((1-coverE)*-300).toFixed(1)+")"+
      " rotate("+((1-coverE)*-5).toFixed(2)+" 343 154)");
    if(coverT>0.86&&coverT<1)impact=Math.max(impact,Math.sin((coverT-0.86)/0.14*Math.PI)*0.35);

    /* beat 4: finally the label goes on */
    setLabel(beat(0.76,0.94));
    setRim(coverT);

    var scaleY=(1+stretch)*(1-0.045*impact);   /* stretch falling, squash landing */
    var scaleX=(1-0.4*stretch)*(1+0.02*impact);
    stackWrap.setAttribute("transform",
      "translate(0 "+stackY.toFixed(1)+") translate(354 436)"+
      " scale("+scaleX.toFixed(4)+" "+scaleY.toFixed(4)+") translate(-354 -436)");
    /* shadow lightens while the layers hover, deepens as they land */
    var landed=Math.max(inT,1-hover);
    shadow.setAttribute("opacity",((0.38+0.62*landed)*(1-0.55*air)*Math.min(1,t0*1.5)).toFixed(3));
    shadow.setAttribute("transform",
      "translate(354 454) scale("+((0.78+0.22*landed)*(1-0.28*air)).toFixed(3)+" 1) translate(-354 -454)");

    sliceFixed.style.opacity="1";
    sliceFixed.style.visibility="visible";
    sliceFixed.style.transform="translate(-50%,-50%) translate("+(finalShiftX*settle).toFixed(1)+"px,"+offset.toFixed(1)+"px) rotate("+tilt.toFixed(2)+"deg) scale("+cakeScale.toFixed(4)+")";
  }

  /* ---------- the flavours: one screen each, sliding in sideways ----------
     Scroll moves from one flavour to the next: the new colour slides in, its
     layers drop onto each other, then it holds still for a while. Like the rest
     of the page it follows the scroll position, so scrolling back up reverses it. */
  var LAYER={                                 /* which photos make up each layer, and how thick it is */
    "fingers":{h:40,use:[["finger2",-83,15.5],["finger1",0,39]]},
    "biscuits":{h:40,use:[["biscuit2",-83,15.5],["biscuit1",0,39]]},
    "cream":{h:52,use:[["cream",0,0]]},"cream-biscoff":{h:52,use:[["cream-biscoff",0,0]]},
    "blueberry":{h:0,use:[["blueberry",0,0]],dust:true},
    "cocoa":{h:0,use:[["cocoa",0,0]],dust:true},"matcha":{h:0,use:[["matcha",0,0]],dust:true},"crumbs":{h:0,use:[["crumbs",0,0]],dust:true}
  };
  function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;")}
  /* a picture of a finished flavour, stacked from the layer photos; or its own photo */
  function flavourArt(f){
    if(!f.layers||!f.layers.length)return '<img class="fl-photo" src="'+esc(f.img)+'" alt="'+esc(f.alt)+'">';
    var y=420,out="";                         /* y: the surface the next layer lands on */
    f.layers.forEach(function(n){
      var L=LAYER[n];if(!L)return;
      var base=L.dust?y+52:y;                 /* toppings sit on the cream they were cut from */
      out+='<g class="fl-part"'+(L.dust?' data-dust="1"':"")+' data-y="'+(base-26)+'">'+L.use.map(function(u){
        return '<use href="#tx-'+u[0]+'" x="'+(255+u[1])+'" y="'+(L.h===40?base-40+u[2]:base)+'"/>'}).join("")+"</g>";
      y-=L.h;
    });
    return '<svg class="fl-art" viewBox="35 90 610 370" role="img" aria-label="'+esc(f.alt)+'"><ellipse class="fl-shadow" cx="340" cy="418" rx="285" ry="22" fill="url(#shadowGrad)"/>'+out+"</svg>";
  }
  var show=document.getElementById("flavours"),showTabs=document.getElementById("showTabs"),
      STEP=1.2,HOLD=0.45,showAt=-1,panels=[];  /* STEP: screens of scrolling per flavour, HOLD: how much of it stands still */
  FLAVOURS.forEach(function(f,i){
    var p=document.createElement("article"),two=function(n){return (n<10?"0":"")+n};
    p.className="show-panel";p.style.background=f.color||"";p.style.color=f.ink||"";
    p.innerHTML='<p class="j-word anton" aria-hidden="true">'+esc(f.word||f.name)+'</p><div class="show-text"><div class="no">Flavour '+two(i+1)+" / "+two(FLAVOURS.length)+
      '</div><h2 class="anton">'+esc(f.name).replace(/ /g,"<br>")+"</h2><p>"+esc(f.text)+'</p></div><div class="show-art">'+flavourArt(f)+
      '</div><button type="button" class="show-btn"><span style="color:'+esc(f.color||"")+'"></span></button>';
    p.querySelector(".show-btn").addEventListener("click",function(){
      sel.flavour=i;render();
      (window.innerWidth<=860&&(win.prelaunch||!win.open)?document.querySelector(".box"):document.getElementById("menu")).scrollIntoView({behavior:reduced?"auto":"smooth"});
    });
    document.getElementById("showPanels").appendChild(p);
    var t=document.createElement("button");
    t.type="button";t.setAttribute("aria-label","Show "+f.name);t.innerHTML=flavourArt(f).replace(/ role="img" aria-label="[^"]*"/,' aria-hidden="true"').replace(/ alt="[^"]*"/,' alt=""');
    t.addEventListener("click",function(){showGo(i)});
    showTabs.appendChild(t);
    panels.push({el:p,tab:t,word:p.querySelector(".j-word"),shadow:p.querySelector(".fl-shadow"),
      parts:Array.prototype.map.call(p.querySelectorAll(".fl-part"),function(g){return {el:g,dust:!!g.dataset.dust,pivot:{x:340,y:+g.dataset.y}}})});
  });
  document.documentElement.style.setProperty("--after-band",FLAVOURS[0].color||"");
  if(reduced)show.classList.add("still");
  else show.style.height=(1+(panels.length-1)*STEP+HOLD*0.6)*100+"svh";
  function showGo(i){
    i=Math.max(0,Math.min(panels.length-1,i));
    window.scrollTo({top:show.offsetTop+(i*STEP+(i?0.06:0))*window.innerHeight,behavior:"smooth"});
  }
  /* a sideways swipe goes to the next flavour too */
  var swipe=null;
  show.addEventListener("touchstart",function(e){swipe=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});
  show.addEventListener("touchend",function(e){
    if(!swipe||reduced)return;
    var dx=e.changedTouches[0].clientX-swipe[0],dy=e.changedTouches[0].clientY-swipe[1];swipe=null;
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4)showGo(showAt+(dx<0?1:-1));
  },{passive:true});
  function updateShow(y,vh){
    if(reduced)return;
    var q=(y-show.offsetTop)/vh,n=panels.length;
    if(q<-1.1||q>n*STEP+1)return;             /* nowhere near the screen */
    var pos=0,k;
    for(k=1;k<n;k++)pos+=smooth((q-((k-1)*STEP+HOLD))/(STEP-HOLD));
    var now=Math.round(pos),upp=370/Math.max(1,panels[0].el.querySelector(".show-art").clientHeight);
    panels.forEach(function(p,i){
      var off=i-pos,seen=Math.abs(off)<1;
      p.el.style.visibility=seen?"visible":"hidden";
      if(!seen)return;
      p.el.style.transform="translateX("+(off*100).toFixed(2)+"%)";
      p.word.style.translate=(off*45).toFixed(1)+"vw 0";
      /* the layers land one after the other, the last one as the screen comes to rest */
      var end=i?i*STEP+0.04:0,start=end-(i?0.56:0.6),all=clamp01((q-start)/(end-start)),m=p.parts.length,each=0.4;
      p.parts.forEach(function(a,j){
        var t=clamp01((all-j*(1-each)/Math.max(1,m-1))/each);
        if(a.dust){
          a.el.setAttribute("opacity",smooth(t*1.4).toFixed(3));
          a.el.setAttribute("transform","translate(0 "+(-46*(1-easeOutCubic(t))).toFixed(1)+")");
        }else dropLayer(a.el,a.pivot,t,j%2?-1:1,vh,upp);
      });
      if(p.shadow)p.shadow.setAttribute("opacity",(0.25+0.6*smooth(all*2)).toFixed(3));
    });
    if(now!==showAt){
      showAt=now;
      panels.forEach(function(p,i){
        p.el.inert=i!==now;p.tab.setAttribute("aria-current",i===now?"true":"false");
      });
      showTabs.style.color=FLAVOURS[now].ink||"";
    }
  }
  function onScroll(){
    if(smoothing)return;smoothing=true;
    requestAnimationFrame(tick);
  }
  window.addEventListener("scroll",onScroll,{passive:true});

  /* header bar: shown on the opening screen and whenever the visitor
     scrolls up (anywhere on the page), so it is always back by the
     time they reach the top. It slides away while scrolling down past
     the opening screen, so it stays out of the way of the layers */
  var yearEl=document.getElementById("year");if(yearEl)yearEl.textContent=new Date().getFullYear();
  var topbar=document.querySelector(".topbar");
  var lastY=window.scrollY,upRun=0,downRun=0,journey=document.getElementById("layers");
  function updateTopbar(){
    var y=Math.max(0,window.scrollY),dy=y-lastY,
        nearTop=y<Math.min(window.innerHeight*0.5,360),
        past=y>journey.offsetTop+journey.offsetHeight-80;
    /* small runs, not single events, so trackpad jitter does not flicker it */
    if(dy<0){upRun-=dy;downRun=0}else if(dy>0){downRun+=dy;upRun=0}
    if(nearTop||upRun>12)topbar.classList.remove("hidden");
    else if(downRun>12)topbar.classList.add("hidden");
    topbar.classList.toggle("solid",past);
    /* away from the top, give it a backdrop so it reads over the layers */
    topbar.classList.toggle("raised",!past&&y>4);
    lastY=y;
  }
  window.addEventListener("scroll",updateTopbar,{passive:true});

  window.addEventListener("resize",function(){measure();onScroll()});
  window.addEventListener("load",function(){measure();update()});
  measure();update();
  if(introT<1)requestAnimationFrame(introStep);

  /* ---------- menu builder ---------- */
  var sel={flavour:0,size:0,qty:1},feeNow=0;   /* feeNow: delivery fee, when delivery is chosen */
  var mode=ORDER.mode||"copy";
  if(mode==="sheet"&&!ORDER.sheetUrl)mode="copy";   /* no Sheet connected yet */
  var grid=document.getElementById("flavourGrid");
  FLAVOURS.forEach(function(f,i){
    var b=document.createElement("button");
    b.className="flav"+(i===0?" on":"");
    b.setAttribute("aria-pressed",i===0?"true":"false");
    /* the description is on the flavour's own screen above, so it isn't repeated here */
    b.innerHTML='<span class="pic" style="background:'+esc(f.color||"")+'">'+flavourArt(f)+'</span><div class="in"><b>'+f.name+'</b>'+
      (f.allergens?'<p class="allergens">Contains: '+f.allergens+'</p>':'')+
      '<div class="row"><span class="tag">'+f.tag+'</span>'+
      (showPrices?'<span class="price">'+money(f.price)+'</span>':'')+'</div></div>';
    b.addEventListener("click",function(){sel.flavour=i;render()});
    grid.appendChild(b);
  });
  /* allergens question: one line per flavour, hidden until one is set in config.js */
  if(FLAVOURS.some(function(f){return f.allergens})){
    var faqAllergens=document.getElementById("faqAllergens");
    FLAVOURS.forEach(function(f){
      var li=document.createElement("li"),b=document.createElement("b");
      b.textContent=f.name+": ";
      li.appendChild(b);
      li.appendChild(document.createTextNode(f.allergens||"please ask us before you order"));
      document.getElementById("allergenList").appendChild(li);
    });
    faqAllergens.hidden=false;
  }
  var sizeSeg=document.getElementById("sizeSeg");
  if(SIZES.length===1){                       /* one size: say what it is, nothing to pick */
    sizeSeg.className="one-size";sizeSeg.textContent=SIZES[0].name+", "+SIZES[0].note;
  }else SIZES.forEach(function(s,i){
    var b=document.createElement("button");
    b.textContent=s.name;
    b.addEventListener("click",function(){sel.size=i;render()});
    sizeSeg.appendChild(b);
  });
  document.getElementById("qtyMinus").addEventListener("click",function(){sel.qty=Math.max(1,sel.qty-1);render()});
  document.getElementById("qtyPlus").addEventListener("click",function(){sel.qty=Math.min(20,sel.qty+1);render()});
  function orderText(){
    var f=FLAVOURS[sel.flavour],s=SIZES[sel.size];
    var total=f.price*s.mult*sel.qty;
    return "Hi "+(CFG.brand||"Tiermisu")+"! I would like to order:\n"+
      sel.qty+" x "+f.name+" tiramisu ("+s.name+", "+s.note+")\n"+
      (showPrices?"Total: "+money(total)+"\n":"")+
      "Collection day and time: ";
  }
  document.querySelector(".box .total").hidden=!showPrices;
  function render(){
    var f=FLAVOURS[sel.flavour],s=SIZES[sel.size];
    grid.querySelectorAll(".flav").forEach(function(el,i){
      el.classList.toggle("on",i===sel.flavour);
      el.setAttribute("aria-pressed",i===sel.flavour?"true":"false");
    });
    sizeSeg.querySelectorAll("button").forEach(function(el,i){el.classList.toggle("on",i===sel.size)});
    document.getElementById("boxFlavour").textContent=f.name+", "+f.tag.toLowerCase();
    document.getElementById("qtyOut").textContent=sel.qty;
    document.getElementById("totalAmt").textContent=money(f.price*s.mult*sel.qty+feeNow);
    document.getElementById("orderPreview").textContent=mode==="sheet"?
      sel.qty+" x "+f.name+" tiramisu ("+s.name+", "+s.note+")":orderText();
  }
  render();
  var copyBtn=document.getElementById("copyBtn");
  var LABELS={copy:"Copy my order",link:"Order now",message:"Send my order",sheet:"Order now"};
  var orderLabel=ORDER.buttonLabel||LABELS[mode]||LABELS.copy;
  copyBtn.textContent=orderLabel;
  function buyUrl(){
    var f=FLAVOURS[sel.flavour],s=SIZES[sel.size],u=f.buyUrl;
    if(u&&typeof u==="object")u=u[s.name];
    return u?String(u).replace(/\{qty\}/g,sel.qty):"";
  }
  function copyText(text,done,failed){
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(done,function(){fallback()});
    }else{fallback()}
    function fallback(){
      var ta=document.createElement("textarea");
      ta.value=text;document.body.appendChild(ta);ta.select();
      try{document.execCommand("copy");done()}catch(e){failed()}
      document.body.removeChild(ta);
    }
  }
  copyBtn.addEventListener("click",function(){
    if(mode==="sheet"){sheetClick();return}
    if(mode==="link"&&buyUrl()){window.open(buyUrl(),"_top");return}
    if(mode==="message"&&ORDER.messageUrl){
      window.open(ORDER.messageUrl.replace(/\{text\}/g,encodeURIComponent(orderText())),"_blank","noopener");return}
    copyText(orderText(),function(){copyBtn.textContent="Copied, now paste it in a DM ✓";
      setTimeout(function(){copyBtn.textContent=orderLabel},2600)},
      function(){copyBtn.textContent="Select the text above to copy"});
  });

  /* ---------- weekly order window (config.js "schedule") ---------- */
  var SCHED=CFG.schedule, DAYS=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"], closedWeeks=[],
      testOpen=false, opensFrom=SCHED&&SCHED.opensFrom||"";
  var orderDays=SCHED?(SCHED.orderDays||[]).map(function(d){return DAYS.indexOf(d)}):[];
  var collectDay=SCHED?DAYS.indexOf(SCHED.collectionDay||"Sat"):6;
  function ukToday(){                         /* today's date in the UK, as "2026-12-16" */
    try{return new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/London",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date())}
    catch(e){var d=new Date();return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2)}
  }
  function utc(iso){var p=iso.split("-");return new Date(Date.UTC(+p[0],p[1]-1,+p[2]))}
  function addDays(iso,n){var d=utc(iso);d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
  function dow(iso){return utc(iso).getUTCDay()}
  function collectFor(iso){return addDays(iso,(collectDay-dow(iso)+7)%7)}
  function nice(iso,long){return utc(iso).toLocaleDateString("en-GB",{timeZone:"UTC",weekday:long?"long":"short",day:"numeric",month:"short"})}
  function windowNow(){
    var today=ukToday();
    if(!SCHED)return{open:true,collect:""};
    if(testOpen)return{open:true,collect:collectFor(today),testing:true};
    var pre=opensFrom&&today<opensFrom;
    var ok=function(d){return d>=opensFrom&&orderDays.indexOf(dow(d))>=0&&closedWeeks.indexOf(collectFor(d))<0};
    if(ok(today))return{open:true,collect:collectFor(today)};
    for(var i=1;i<120;i++){
      var d=addDays(today,i);
      if(ok(d)){
        var last=Math.max.apply(null,orderDays);
        return{open:false,from:d,to:addDays(d,last-dow(d)),collect:collectFor(d),prelaunch:pre};
      }
    }
    return{open:false};
  }
  /* Before the first order day: a countdown and the newsletter signup take the order box's place. */
  var box=document.querySelector(".box"),launchBox=document.getElementById("launchBox"),cdTimer=null,newsHome=null;
  function prelaunch(on){
    box.classList.toggle("prelaunch",on);launchBox.hidden=!on;
    var nf=document.getElementById("newsForm"),slot=document.getElementById("launchNews");
    if(on){
      if(nf&&nf.parentNode!==slot){newsHome={p:nf.parentNode,n:nf.nextSibling};slot.appendChild(nf);
        var NL=CFG.newsletter||{},nm=document.getElementById("newsMsg");
        document.getElementById("newsHead").textContent=NL.launchHeading||"Get an email when orders open";
        var note=!showPrices&&NL.launchNoteNoPrices||NL.launchNote;
        if(note&&!nf.classList.contains("done")){newsHome.note=nm.textContent;nm.textContent=note}}
      var start=win.from;
      document.getElementById("launchText").textContent="Orders open "+nice(start,true)+", for "+
        (DEL?"collection or delivery":"collection")+" on "+nice(win.collect,true)+".";
      var target=new Date(start+"T00:00:00Z").getTime(), cd=document.getElementById("countdown");
      var draw=function(){
        var ms=Math.max(0,target-Date.now()),d=Math.floor(ms/864e5),h=Math.floor(ms/36e5)%24,m=Math.floor(ms/6e4)%60,sec=Math.floor(ms/1e3)%60;
        cd.innerHTML=[[d,"days"],[h,"hours"],[m,"mins"],[sec,"secs"]].map(function(x){return "<div><b>"+x[0]+"</b><small>"+x[1]+"</small></div>"}).join("");
        if(ms===0){clearInterval(cdTimer);cdTimer=null;applyWindow()}
      };
      draw();if(!cdTimer)cdTimer=setInterval(draw,1000);
    }else{
      if(cdTimer){clearInterval(cdTimer);cdTimer=null}
      if(nf&&newsHome&&nf.parentNode===slot){newsHome.p.insertBefore(nf,newsHome.n);
        var NEWS=CFG.newsletter||{};document.getElementById("newsHead").textContent=NEWS.heading||"Hear about the monthly special first";
        if(newsHome.note&&!nf.classList.contains("done"))document.getElementById("newsMsg").textContent=newsHome.note}
    }
  }
  function schedFrom(j){
    closedWeeks=j.closed||[];testOpen=!!j.testOpen;
    if(typeof j.opensFrom==="string")opensFrom=j.opensFrom;
  }
  var closedBox=document.getElementById("orderClosed"),win=windowNow();
  function applyWindow(){
    win=windowNow();
    closedBox.hidden=win.open;
    copyBtn.hidden=!win.open;
    if(!win.open){
      form.hidden=true;thanks.hidden=true;
      document.getElementById("orderClosedText").textContent=win.from?
        "We take orders "+(win.from===win.to?"on "+nice(win.from):nice(win.from)+" to "+nice(win.to))+
        ", for "+(DEL?"collection or delivery":"collection")+" on "+nice(win.collect,true)+".":
        "Follow us for the next opening.";
    }else if(mode==="sheet"&&!form.hidden&&dayLabel.dataset.day!==win.collect){setDay()}
    var tn=document.getElementById("orderTest");if(tn)tn.hidden=!win.testing;
    prelaunch(!!win.prelaunch);
    panels.forEach(function(p,i){
      p.el.querySelector(".show-btn span").textContent=win.prelaunch?"Be first to order \u2193":"Choose "+FLAVOURS[i].name+" \u2193";
    });
  }

  /* ---------- order straight to a Google Sheet (order.mode "sheet") ---------- */
  var form=document.getElementById("orderForm"),thanks=document.getElementById("orderThanks"),
      formMsg=document.getElementById("orderMsg"),sending=false,
      dayLabel=document.getElementById("oDayLabel"),howSeg=document.getElementById("oHow"),
      deliverBox=document.getElementById("oDeliver"),areaMsg=document.getElementById("oAreaMsg"),
      DEL=CFG.delivery&&CFG.delivery.enabled?CFG.delivery:null,how="Collection",area=null;
  function field(n){return form.elements[n]}
  function setDay(){
    dayLabel.dataset.day=win.collect||"";
    dayLabel.textContent=win.collect?(DEL?"":"Collect on ")+nice(win.collect,true):"Collection";
  }
  if(mode==="sheet"){
    document.getElementById("menuLede").textContent="Pick a flavour"+(SIZES.length>1?", pick a size,":"")+" and send us your order. We make it fresh, you "+(DEL?"collect it or we deliver it":"collect it")+" cold, everyone is happy.";
    var FULL={Mon:"Monday",Tue:"Tuesday",Wed:"Wednesday",Thu:"Thursday",Fri:"Friday",Sat:"Saturday",Sun:"Sunday"};
    document.getElementById("orderNote").textContent=(SCHED?"Order "+FULL[SCHED.orderDays[0]]+" to "+FULL[SCHED.orderDays[SCHED.orderDays.length-1]]+
      " for "+FULL[SCHED.collectionDay||"Sat"]+". ":"")+"We confirm every order, then let you know how to pay.";
    form.addEventListener("submit",function(e){e.preventDefault();sheetClick()});
    var slots=(SCHED&&SCHED.slots)||[];
    field("slot").innerHTML='<option value="">Choose a time</option>'+slots.map(function(t){return "<option>"+t+"</option>"}).join("");
    if(!slots.length){field("slot").hidden=true;document.getElementById("oSlotLabel").hidden=true}
    if(DEL){
      howSeg.hidden=false;
      howSeg.addEventListener("click",function(e){
        var b=e.target.closest("button");if(!b)return;
        how=b.dataset.how;
        howSeg.querySelectorAll("button").forEach(function(x){x.classList.toggle("on",x===b)});
        deliverBox.hidden=how!=="Delivery";
        feeNow=how==="Delivery"&&area&&area.ok?area.fee:0;render();
        if(how==="Delivery")field("address").focus();
      });
      field("postcode").addEventListener("change",function(){checkArea()});
    }
    setDay();
    /* closed weeks are set from the dashboard */
    fetch(ORDER.sheetUrl+(ORDER.sheetUrl.indexOf("?")<0?"?":"&")+"schedule=1").then(function(r){return r.json()})
      .then(function(j){if(j&&j.closed){schedFrom(j);applyWindow()}},function(){});
  }
  applyWindow();

  /* Looks the postcode up on postcodes.io: free in town, nearbyFee within the radius, else collection only. */
  function checkArea(){
    var pc=field("postcode").value.replace(/\s+/g,"").toUpperCase();
    area=null;feeNow=0;render();areaMsg.className="area-msg";
    if(!pc){areaMsg.textContent="";return Promise.resolve()}
    areaMsg.textContent="Checking your postcode…";
    return fetch("https://api.postcodes.io/postcodes/"+encodeURIComponent(pc)).then(function(r){return r.json()}).then(function(j){
      if(!j||j.status!==200||!j.result){area={ok:false,reason:"unknown"};
        areaMsg.textContent="We could not find that postcode. Please check it.";areaMsg.className="area-msg bad";return}
      var r=j.result,c=DEL.centre,toRad=Math.PI/180;
      var a=Math.sin((r.latitude-c.lat)*toRad/2),b=Math.sin((r.longitude-c.lng)*toRad/2);
      var miles=2*3958.8*Math.asin(Math.sqrt(a*a+Math.cos(c.lat*toRad)*Math.cos(r.latitude*toRad)*b*b));
      var inTown=String(r.parish||"").toLowerCase().indexOf(DEL.town.toLowerCase())===0;
      if(!inTown&&miles>DEL.radiusMiles){
        area={ok:false,reason:"far",miles:miles};
        areaMsg.textContent="Sorry, we only deliver within "+DEL.town+(DEL.radiusMiles>0?" and "+DEL.radiusMiles+" miles around":"")+" for now. Please choose collection instead.";
        areaMsg.className="area-msg bad";return}
      var fee=inTown?(DEL.townFee||0):(DEL.nearbyFee||0);
      area={ok:true,fee:fee,postcode:r.postcode,miles:miles,inTown:inTown};
      areaMsg.textContent=fee?"We deliver there. Delivery is "+money(fee)+".":"We deliver there, and delivery is free.";
      if(how==="Delivery"){feeNow=fee;render()}
    },function(){
      area={ok:true,fee:0,unchecked:true};   /* lookup failed: take the order, we check it by hand */
      areaMsg.textContent="We could not check your postcode just now. We will confirm delivery when we confirm your order.";
    });
  }

  function sheetClick(){
    if(sending)return;
    applyWindow();if(!win.open)return;
    if(!thanks.hidden){                       /* "Order something else" */
      thanks.hidden=true;form.hidden=false;copyBtn.textContent="Place order";field("slot").focus();return}
    if(form.hidden){form.hidden=false;setDay();copyBtn.textContent="Place order";field("name").focus();return}
    var need=["name","contact"].concat(field("slot").hidden?[]:["slot"]).concat(how==="Delivery"?["address","postcode"]:[]);
    var missing=null;
    form.querySelectorAll(".bad").forEach(function(el){el.classList.remove("bad")});
    need.forEach(function(n){
      var el=field(n),bad=!el.value.trim();el.classList.toggle("bad",bad);
      if(bad&&!missing)missing=el;
    });
    if(missing){formMsg.textContent=how==="Delivery"?"Please add your name, an email or phone number, a time, and your address and postcode.":
      "Please add your name, an email or phone number, and a collection time.";missing.focus();return}
    formMsg.textContent="";
    if(how==="Delivery"){
      if(!area){sending=true;checkArea().then(function(){sending=false;sheetClick()});return}
      if(!area.ok){field("postcode").classList.add("bad");field("postcode").focus();return}
    }
    var f=FLAVOURS[sel.flavour],s=SIZES[sel.size],fee=how==="Delivery"?area.fee:0;
    var slot=field("slot").hidden?"":field("slot").value;
    var data={
      id:"TM-"+Math.random().toString(36).slice(2,7).toUpperCase(),
      flavour:f.name,size:s.name+" ("+s.note+")",quantity:sel.qty,total:showPrices?money(f.price*s.mult*sel.qty+fee):"To be confirmed",
      name:field("name").value.trim(),contact:field("contact").value.trim(),
      collection:(win.collect?nice(win.collect):"")+(slot?", "+slot:"")+(DEL?" · "+how:""),collectionDate:win.collect,
      method:how,address:how==="Delivery"?field("address").value.trim()+", "+(area.postcode||field("postcode").value.trim().toUpperCase())+
        (fee?" (delivery "+money(fee)+")":"")+(area.unchecked?" (postcode not checked)":""):"",
      notes:field("notes").value.trim(),
      website:field("website").value
    };
    sending=true;copyBtn.disabled=true;copyBtn.textContent="Sending…";
    var body=function(){return new URLSearchParams(data)};
    fetch(ORDER.sheetUrl,{method:"POST",body:body()})
      .then(function(r){return r.json()})
      .then(function(j){if(j&&j.ok)ok();else if(j&&j.error==="closed"){sending=false;copyBtn.disabled=false;
          copyBtn.textContent="Place order";if(j.closed)schedFrom(j);applyWindow()}else failed()},
        function(){
          /* The answer could not be read (a browser or network quirk). Send again without
             reading it; the Sheet ignores a second copy of the same order number. */
          return fetch(ORDER.sheetUrl,{method:"POST",mode:"no-cors",body:body()}).then(ok,failed);
        });
    function ok(){
      sending=false;copyBtn.disabled=false;
      form.hidden=true;field("notes").value="";
      thanks.innerHTML="";
      var h=document.createElement("b");h.textContent="Thank you, "+data.name.split(" ")[0]+"!";
      var p=document.createElement("span");
      p.textContent="Order "+data.id+" is in: "+data.quantity+" x "+data.flavour+(showPrices?", "+data.total:"")+
        (data.collectionDate?", for "+(how==="Delivery"?"delivery":"collection")+" on "+nice(data.collectionDate,true)+(slot?", "+slot:""):"")+
        ". We will confirm it on "+data.contact+" and let you know how to pay.";
      thanks.appendChild(h);thanks.appendChild(p);thanks.hidden=false;
      copyBtn.textContent="Order something else";
    }
    function failed(){
      sending=false;copyBtn.disabled=false;copyBtn.textContent="Place order";
      var text=orderText()+data.collection+"\nName: "+data.name+"\nContact: "+data.contact+
        (data.address?"\nDeliver to: "+data.address:"")+(data.notes?"\nNotes: "+data.notes:"");
      copyText(text,function(){formMsg.textContent="Sorry, that did not go through. Your order is copied, so you can paste it into a DM to us instead."},
        function(){formMsg.textContent="Sorry, that did not go through. Please try again, or send us your order by DM."});
    }
  }

  /* ---------- newsletter signup ---------- */
  (function(){
    var NEWS=window.STRATA_CONFIG.newsletter||{};
    var nf=document.getElementById("newsForm");
    if(!nf||!NEWS.formUrl)return;               /* not set up yet: keep it hidden */
    var email=document.getElementById("nEmail"),btn=document.getElementById("newsBtn"),
        msg=document.getElementById("newsMsg"),busy=false;
    nf.action=NEWS.formUrl;
    if(NEWS.heading&&!nf.closest("#launchNews"))document.getElementById("newsHead").textContent=NEWS.heading;
    nf.hidden=false;
    /* Google's "I'm not a robot" tick, for a MailerLite form with reCAPTCHA switched on.
       It is loaded only once someone starts typing an email, to keep the page light. */
    var capKey=NEWS.recaptchaSiteKey,capBox=null,capId=null,capLoading=false;
    function loadCaptcha(){
      if(!capKey||capLoading)return;capLoading=true;
      capBox=document.createElement("div");capBox.className="news-captcha";
      nf.insertBefore(capBox,msg);
      window.__newsCaptcha=function(){
        capId=grecaptcha.render(capBox,{sitekey:capKey,theme:"dark",
          callback:function(){if(/robot/.test(msg.textContent))msg.textContent=""}});
      };
      var sc=document.createElement("script");
      sc.src="https://www.google.com/recaptcha/api.js?onload=__newsCaptcha&render=explicit";
      sc.async=true;document.head.appendChild(sc);
    }
    function captchaToken(){return capId===null?"":grecaptcha.getResponse(capId)}
    email.addEventListener("focus",loadCaptcha);email.addEventListener("input",loadCaptcha);
    nf.addEventListener("submit",function(e){
      e.preventDefault();
      if(busy)return;
      var v=email.value.trim();
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)){
        email.classList.add("bad");msg.textContent="That email does not look quite right.";email.focus();return}
      email.classList.remove("bad");
      var token="";
      if(capKey){
        loadCaptcha();token=captchaToken();
        if(!token){msg.textContent="Please tick \u201cI\u2019m not a robot\u201d first.";return}
      }
      var data=new URLSearchParams(NEWS.extraFields||{});
      data.set(NEWS.emailField||"email",v);
      if(token)data.set("g-recaptcha-response",token);
      busy=true;btn.disabled=true;btn.textContent="Sending…";
      function done(){
        nf.classList.add("done");email.value="";
        if(capBox)capBox.hidden=true;
        msg.textContent=NEWS.thanks||"Thank you, you are on the list.";
        btn.textContent="You are in";
      }
      function failed(text){
        busy=false;btn.disabled=false;btn.textContent="Keep me posted";
        if(capId!==null)grecaptcha.reset(capId);     /* a tick only works once */
        msg.textContent=text||"Sorry, that did not go through. Please try again in a moment.";
      }
      /* Read the provider's answer so a refused signup shows as an error. If the answer
         can't be read (the provider doesn't allow it), send it blind instead. */
      fetch(NEWS.formUrl,{method:"POST",body:data,headers:{Accept:"application/json"}})
        .then(function(r){return r.json().catch(function(){return {success:r.ok}})},function(){return null})
        .then(function(j){
          if(j===null)return fetch(NEWS.formUrl,{method:"POST",mode:"no-cors",body:data}).then(done,function(){failed()});
          if(j&&j.success!==false&&!j.errors)return done();
          var e=j&&j.errors,first=e&&(e.fields&&Object.values(e.fields)[0]||Object.values(e)[0]);
          if(console&&console.warn)console.warn("Newsletter signup refused",j);
          failed(Array.isArray(first)?first[0]:(j&&j.message)||null);
        });
    });
  })();

  /* reveal */
  var io=new IntersectionObserver(function(es){
    es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}});
  },{threshold:.15});
  document.querySelectorAll(".reveal").forEach(function(el){io.observe(el)});
})();
