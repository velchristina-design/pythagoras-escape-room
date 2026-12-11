/* Workshop mechanisms. Vanilla SVG; the host owns answers, progress and narrative. */
(function (root, build) {
  'use strict';
  var api = build();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.Mechanisms = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg', seq = 0;
  var TAU = Math.PI * 2, RAD = Math.PI / 180, F = 'Georgia, "Times New Roman", serif';
  var SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';
  var glyph = { A:'Α', B:'Β', C:'Γ', AB:'ΑΒ', BC:'ΒΓ', AC:'ΑΓ' };
  var letters = ['A','B','C'], edges = [['A','B'],['B','C'],['A','C']];
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var mod = function (x, n) { return (x % n + n) % n; };
  var eio = function (x) { return x < 0.5 ? 4*x*x*x : 1 - Math.pow(-2*x+2, 3)/2; };
  var mix = function (a,b,t) { return a+(b-a)*t; };
  var fmt = function (n) { return +n.toFixed(5); };
  var P = function (x,y) { return [x,y]; };
  var add = function (a,b) { return [a[0]+b[0], a[1]+b[1]]; };
  var sub = function (a,b) { return [a[0]-b[0], a[1]-b[1]]; };
  var times = function (a,n) { return [a[0]*n,a[1]*n]; };
  var dot = function (a,b) { return a[0]*b[0]+a[1]*b[1]; };
  var mag = function (a) { return Math.hypot(a[0],a[1]); };
  var unit = function (a) { var n=mag(a)||1;return times(a,1/n); };
  var mid = function (a,b) { return times(add(a,b),.5); };
  var angle = function (v) { return Math.atan2(v[1],v[0]); };
  var turn = function (p,r) {return [p[0]*Math.cos(r)-p[1]*Math.sin(r),p[0]*Math.sin(r)+p[1]*Math.cos(r)];};
  var shortAngle = function (a) {return mod(a+Math.PI,TAU)-Math.PI;};
  var refs = function (id) {return 'url(#'+id+')';};
  var asPoints = function (pts) {return pts.map(function(p){return fmt(p[0])+','+fmt(p[1]);}).join(' ');};
  var path = function (pts, close) {return 'M '+asPoints(pts)+(close?' Z':'');};
  var TR = function (p,r) {return 'translate('+fmt(p[0])+' '+fmt(p[1])+')'+(r!==undefined?' rotate('+fmt(r)+')':'');};

  function set(el,obj) {
    Object.keys(obj||{}).forEach(function(k){var v=obj[k];if(v===null||v===undefined)el.removeAttribute(k);else el.setAttribute(k,String(v));});
    return el;
  }
  function node(parent,tag,attrs,content) {
    var n=parent.ownerDocument.createElementNS(NS,tag);
    set(n,attrs);
    if(content!==undefined)n.textContent=content;
    parent.appendChild(n);return n;
  }
  function ink(parent,x,y,message,attrs) {
    return node(parent,'text',Object.assign({x:x,y:y,'font-family':F,fill:'#f5dfb0','text-anchor':'middle','dominant-baseline':'central','pointer-events':'none'},attrs||{}),message);
  }
  function linear(defs,id,stops,vertical) {
    var g=node(defs,'linearGradient',{id:id,x1:'0%',y1:'0%',x2:vertical?'0%':'85%',y2:'100%'});
    stops.forEach(function(s){node(g,'stop',{offset:s[0],'stop-color':s[1]});});
    return refs(id);
  }
  function hatch(defs,id,col) {
    var p=node(defs,'pattern',{id:id,patternUnits:'userSpaceOnUse',width:8,height:8});
    node(p,'path',{d:'M -2 2 L 2 -2 M 0 8 L 8 0 M 6 10 L 10 6',fill:'none',stroke:col,'stroke-width':.8});
    return refs(id);
  }
  function surface(target,kind,box,ttl,description) {
    if(typeof target==='string')target=document.querySelector(target);
    if(!target)throw new TypeError('Mechanisms: missing target');
    if(target.__mekDestroy)target.__mekDestroy();
    var svg=target.namespaceURI===NS && target.localName==='svg'?target:node(target,'svg',{});
    svg.replaceChildren();
    var id='mech-'+(++seq)+'-'+kind;
    set(svg,{xmlns:NS,viewBox:box,preserveAspectRatio:'xMidYMid meet',role:'group','aria-labelledby':id+'-title','aria-describedby':id+'-desc','data-mechanism':kind});
    svg.style.display='block';svg.style.maxWidth='100%';
    if(svg!==target) {svg.setAttribute('width','100%');svg.style.height='auto';}
    svg.style.userSelect='none';svg.style.webkitUserSelect='none';svg.style.webkitTapHighlightColor='transparent';
    node(svg,'title',{id:id+'-title'},ttl);
    var desc=node(svg,'desc',{id:id+'-desc'},description);
    var defs=node(svg,'defs');
    node(defs,'style',{},'[data-mechanism] .mk-control:focus{outline:none;}[data-mechanism] .mk-focus{opacity:0;pointer-events:none;}[data-mechanism] .mk-control:focus-visible .mk-focus{opacity:1;}[data-mechanism] .mk-control-enabled{cursor:pointer;}');
    return {svg:svg,id:id,defs:defs,desc:desc,created:svg!==target,install:function(f){target.__mekDestroy=f;svg.__mekDestroy=f;},dispose:function(){
      delete target.__mekDestroy;delete svg.__mekDestroy;if(svg!==target)svg.remove();else svg.replaceChildren();
    }};
  }
  function reduce(svg,value) {
    if(value!==undefined&&value!==null)return !!value;
    var w=svg.ownerDocument.defaultView;
    return !!(w&&w.matchMedia&&w.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function focusAttrs(g,enabled,label,pressed) {
    set(g,{role:'button','aria-label':label,'aria-disabled':enabled?'false':'true',tabindex:enabled?0:-1,
      'aria-pressed':pressed===undefined?null:!!pressed,
      'class':'mk-control'+(enabled?' mk-control-enabled':''),
      'pointer-events':enabled?'all':'none'});
  }
  function keyActivate(g,fn) {
    g.addEventListener('keydown',function(e){
      if(g.getAttribute('aria-disabled')==='true')return;
      if(e.key==='Enter'||e.key===' '||e.key==='Spacebar') {e.preventDefault();fn(e);}
    });
  }
  function localPoint(svg,event) {
    var m=svg.getScreenCTM();
    if(!m)return [0,0];
    var q=svg.createSVGPoint();q.x=event.clientX;q.y=event.clientY;
    q=q.matrixTransform(m.inverse());return [q.x,q.y];
  }
  function timeline(svg,duration,draw) {
    var win=svg.ownerDocument.defaultView,id=0,resolve,done=false,start;
    var promise=new Promise(function(r){resolve=r;});
    function finish(v){if(done)return;done=true;resolve(v);}
    function frame(t){
      if(done)return;
      if(start===undefined)start=t;
      var p=duration?clamp((t-start)/duration,0,1):1;
      draw(p);
      if(p<1)id=win.requestAnimationFrame(frame);else finish(true);
    }
    if(duration&&win&&win.requestAnimationFrame)id=win.requestAnimationFrame(frame);else {draw(1);finish(true);}
    return {promise:promise,cancel:function(){if(done)return;win.cancelAnimationFrame(id);finish(false);}};
  }
  function focusStroke(svgShape, extra) {
    return Object.assign({class:'mk-focus',fill:'none',stroke:'#fff8e0','stroke-width':3,
      'stroke-dasharray':'5 3','stroke-linejoin':'round','pointer-events':'none'},svgShape,extra||{});
  }
  function square(x,y,n) {return [P(x,y),P(x+n,y),P(x+n,y+n),P(x,y+n)];}

  /* Exact square on the hypotenuse. Top-left of the target uses its rotated
     local unit axes (4/5,3/5) and (-3/5,4/5), an orthonormal basis. */
  var TILE_U=35.5, TILE_A=[165,280], TILE_ALPHA=Math.atan2(3,4)/RAD;
  function tilePt(x,y) {return add(TILE_A,[x*TILE_U,y*TILE_U]);}
  function targetPt(c,r) {return tilePt(3+.8*c-.6*r,-7+.6*c+.8*r);}
  var tileTarget=[targetPt(0,0),targetPt(5,0),targetPt(5,5),targetPt(0,5)];
  function tileLayout() {
    var spots={3:[],4:[]}, out=[];
    for(var r=0;r<5;r++)for(var c=0;c<5;c++)spots[(c<3&&r<3)?3:4].push([c,r]);
    [3,4].forEach(function(n){
      for(var i=0;i<n*n;i++){
        var r=Math.floor(i/n),c=i%n,tc=spots[n][i][0],tr=spots[n][i][1];
        out.push({size:n,index:i,source:tilePt((n===3?-3:0)+c+.5,(n===3?-3:0)+r+.5),
          target:targetPt(tc+.5,tr+.5),row:tr,col:tc,angle:TILE_ALPHA,unit:TILE_U});
      }
    });
    return out;
  }
  function inTarget(p) {
    var a=times(sub(p,tileTarget[0]),1/TILE_U);
    var col=dot(a,[.8,.6]),row=dot(a,[-.6,.8]);return col>=0&&col<=5&&row>=0&&row<=5;
  }
  function tiles(target,options) {
    var ui=surface(target,'tiles','0 0 460 448','Επιφάνειες του Πυθαγόρα',
      'Τρία τετράγωνα είναι κολλημένα στις πλευρές ενός ορθογωνίου τριγώνου. Τα δύο μικρότερα μεταφέρουν άκαμπτα μοναδιαία πλακίδια στο μεγαλύτερο.');
    var svg=ui.svg,defs=ui.defs,id=ui.id;
    var s=Object.assign({moved:[],selected:null,interactive:true,showDimensions:true},options||{});
    s.moved=Array.isArray(s.moved)?s.moved.slice():[];
    var geom=tileLayout(),parts={3:[],4:[]},groups={},controls={},rings={},bases={},runs={},drag=null,ghost=null,lastDrag=-Infinity,dead=false,generation=0;
    var metal=linear(defs,id+'-bronze',[[0,'#e5cda0'],[.27,'#c29d66'],[.55,'#735438'],[1,'#be9b64']]);
    var tray=linear(defs,id+'-tray',[[0,'#191a17'],[.55,'#37352c'],[1,'#23251f']]);
    var copper=linear(defs,id+'-coral',[[0,'#e8a57e'],[.38,'#ca825e'],[1,'#ad684a']]);
    var teal=linear(defs,id+'-teal',[[0,'#8eb7a6'],[.38,'#5d9c8b'],[1,'#387969']]);
    var plate=linear(defs,id+'-plate',[[0,'#595244'],[.55,'#393e35'],[1,'#282e28']]);
    var scratches=hatch(defs,id+'-hatch','#85785a');
    var shadow=node(svg,'g',{'pointer-events':'none','aria-hidden':'true',transform:'translate(0 3)',fill:'#120f0a',opacity:.8});
    var origins={3:tilePt(-3,-3),4:tilePt(0,0)};
    [square(origins[3][0],origins[3][1],3*TILE_U),square(origins[4][0],origins[4][1],4*TILE_U),tileTarget].forEach(function(poly){node(shadow,'polygon',{points:asPoints(poly),stroke:'#16120e','stroke-width':6,'stroke-linejoin':'round'});});
    var board=node(svg,'g',{'aria-hidden':'true','pointer-events':'none'});
    function bench(poly,n,pointForCell,isTarget) {
      node(board,'polygon',{points:asPoints(poly),fill:tray,stroke:'#33291d','stroke-width':6,'stroke-linejoin':'round'});
      node(board,'polygon',{points:asPoints(poly),fill:scratches,opacity:.10});
      node(board,'polygon',{points:asPoints(poly),fill:'none',stroke:metal,'stroke-width':3.3,'stroke-linejoin':'round'});
      for(var j=1;j<n;j++){
        [ [pointForCell(j,0),pointForCell(j,n)], [pointForCell(0,j),pointForCell(n,j)] ].forEach(function(line){
          node(board,'path',{d:path(line),fill:'none',stroke:isTarget?'#b7a481':'#82755a','stroke-opacity':isTarget?.68:.48,'stroke-width':isTarget?1.12:.9,'stroke-dasharray':isTarget?'4 3':null});
        });
      }
    }
    [3,4].forEach(function(n){
      var p=origins[n],h=n*TILE_U;
      bench(square(p[0],p[1],h),n,function(c,r){return add(p,[c*TILE_U,r*TILE_U]);},false);
    });
    bench(tileTarget,5,targetPt,true);
    var a=tilePt(0,0), b=tilePt(4,0), c=tilePt(0,-3);
    node(board,'polygon',{points:asPoints([a,b,c]),fill:plate,stroke:'#e0bd82','stroke-width':2.8,'stroke-linejoin':'round'});
    node(board,'polygon',{points:asPoints([a,b,c]),fill:scratches,opacity:.14});
    node(board,'path',{d:path([add(a,[0,-14]),add(a,[14,-14]),add(a,[14,0])]),fill:'none',stroke:'#f0d7a1','stroke-width':2.1,'stroke-linejoin':'round'});
    var dimensions=node(board,'g',{'aria-hidden':'true'});
    [[tilePt(.36,-1.40),'3'],[tilePt(1.87,-.33),'4'],[tilePt(2.07,-1.02),'5']].forEach(function(p){
      ink(dimensions,p[0][0],p[0][1],p[1],{'font-size':15,'font-style':'italic',fill:'#f2dcab'});
    });
    function tileFace(g,n) {
      var h=TILE_U/2;
      node(g,'rect',{x:-h,y:-h,width:2*h,height:2*h,fill:n===3?copper:teal,stroke:'#34352a','stroke-width':1.32});
      node(g,'path',{d:'M '+(-h+2.2)+' '+(h-2.2)+' V '+(-h+2.2)+' H '+(h-2.2),fill:'none',stroke:n===3?'#f7bf96':'#b2d1bd','stroke-opacity':.78,'stroke-width':1.1});
      node(g,'path',{d:'M '+(-h+2.2)+' '+(h-2.2)+' H '+(h-2.2)+' V '+(-h+2.2),fill:'none',stroke:n===3?'#754d38':'#315f55','stroke-opacity':.68,'stroke-width':1.15});
      if(n===3) {
        node(g,'path',{d:'M -6 3.8 l 9.8 -9.8 M -2.2 6.2 l 8.4 -8.4',fill:'none',stroke:'#704935','stroke-width':1.18,'stroke-linecap':'round',opacity:.80});
        node(g,'path',{d:'M -6 4.9 l 9.8 -9.8 M -2.2 7.3 l 8.4 -8.4',fill:'none',stroke:'#efb990','stroke-width':.66,'stroke-linecap':'round'});
      } else {
        node(g,'path',{d:'M 0 -4.6 L 4.6 0 0 4.6 -4.6 0 Z',fill:'none',stroke:'#285f52','stroke-opacity':.93,'stroke-width':1.15});
        node(g,'path',{d:'M -4.1 .7 L 0 4.8 4.1 .7',fill:'none',stroke:'#99c3ae','stroke-width':.82});
        node(g,'circle',{r:.95,fill:'#316e60'});
      }
    }
    [3,4].forEach(function(n){
      var prototype=node(defs,'g',{id:id+'-tile'+n});tileFace(prototype,n);
      groups[n]=node(svg,'g',{id:id+'-bundle'+n,'aria-hidden':'true','pointer-events':'none'});
      geom.filter(function(p){return p.size===n;}).forEach(function(p){
        var el=node(groups[n],'use',{href:'#'+id+'-tile'+n});parts[n].push({geo:p,el:el,progress:0});
      });
    });
    var glass=node(svg,'g',{'aria-hidden':'true','pointer-events':'none'});
    function place(rec,t) {
      var p=rec.geo,e=eio(clamp(t,0,1)),a=p.source,b=p.target;
      var arc=Math.sin(Math.PI*e)*(11+(p.index%3)*3);
      var pt=[mix(a[0],b[0],e),mix(a[1],b[1],e)-arc];
      rec.progress=t;set(rec.el,{transform:TR(pt,p.angle*e)});
    }
    function stable(n,t){parts[n].forEach(function(p){place(p,t);});}
    function stop(n){if(runs[n]){runs[n].cancel();delete runs[n];}}
    function go(n,doAnimate) {
      stop(n);
      var list=parts[n],init=list.map(function(p){return p.progress;});
      if(!doAnimate||reduce(svg,s.reducedMotion)){stable(n,1);return Promise.resolve(true);}
      var total=730+(list.length-1)*34, run=timeline(svg,total,function(t){
        list.forEach(function(rec,i){var p=clamp((t*total-i*34)/730,0,1);place(rec,mix(init[i],1,p));});
      });
      runs[n]=run;
      return run.promise.then(function(ok){if(runs[n]===run)delete runs[n];if(ok)stable(n,1);return ok;});
    }
    function moved(){return (Array.isArray(s.moved)?s.moved:[]).map(Number).filter(function(n,i,arr){return (n===3||n===4)&&arr.indexOf(n)===i;});}
    function can(n){return !dead&&s.interactive!==false&&moved().indexOf(n)<0;}
    function choose(n,e){if(can(n)&&Date.now()-lastDrag>300&&typeof s.onSelect==='function')s.onSelect(n,e);}
    function refresh(){
      var committed=moved();
      [3,4].forEach(function(n){
        var selected=Number(s.selected)===n&&committed.indexOf(n)<0;
        focusAttrs(controls[n],can(n),'Τετράγωνο '+n+' επί '+n+'. Επίλεξε τα πλακίδια.',selected);
        set(rings[n],{opacity:selected?1:0});
      });
      var ready=s.interactive!==false&&committed.length<2;
      focusAttrs(controls.target,ready,'Τετράγωνο στην υποτείνουσα. Τοποθέτησε εδώ τα επιλεγμένα πλακίδια.');
      set(rings.target,{opacity:ready&&s.selected?0.68:0});
      set(dimensions,{display:s.showDimensions===false?'none':null});
    }
    function clearDrag() {
      drag=null;if(ghost){ghost.remove();ghost=null;}
      if(!dead)refresh();
    }
    [3,4].forEach(function(n){
      var p=origins[n],h=n*TILE_U,geomRect={x:p[0],y:p[1],width:h,height:h};
      bases[n]=geomRect;
      var ctrl=controls[n]=node(svg,'g',{'data-bundle':n});
      ctrl.style.touchAction='none';
      node(ctrl,'rect',Object.assign({fill:'transparent'},geomRect));
      rings[n]=node(ctrl,'rect',Object.assign({fill:'none',stroke:'#fae4a6','stroke-width':4,
        'stroke-dasharray':'11 3','pointer-events':'none'},geomRect));
      node(ctrl,'rect',focusStroke({x:p[0]-4,y:p[1]-4,width:h+8,height:h+8}));
      ctrl.addEventListener('click',function(e){choose(n,e);});
      keyActivate(ctrl,function(e){choose(n,e);});
      ctrl.addEventListener('pointerdown',function(e){
        if(!can(n)||e.isPrimary===false||e.button>0)return;
        drag={n:n,pid:e.pointerId,x:e.clientX,y:e.clientY,pt:localPoint(svg,e),travel:false};
        if(ctrl.setPointerCapture)try{ctrl.setPointerCapture(e.pointerId);}catch(ignore){}
      });
      ctrl.addEventListener('pointermove',function(e){
        if(!drag||drag.n!==n||drag.pid!==e.pointerId)return;
        var pt=localPoint(svg,e);
        if(!drag.travel&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;
        if(!drag.travel){
          drag.travel=true;ghost=node(glass,'use',{href:'#'+id+'-bundle'+n,opacity:.68,'pointer-events':'none'});
        }
        set(ghost,{transform:TR(sub(pt,drag.pt))});set(rings.target,{opacity:inTarget(pt)?1:.42});
      });
      ctrl.addEventListener('pointerup',function(e){
        if(!drag||drag.n!==n||drag.pid!==e.pointerId)return;
        var did=drag.travel,ok=did&&inTarget(localPoint(svg,e));
        if(did){lastDrag=Date.now();e.preventDefault();}
        clearDrag();
        if(ok&&can(n)&&typeof s.onDrop==='function')s.onDrop(n,e);
      });
      ctrl.addEventListener('pointercancel',clearDrag);
      ctrl.addEventListener('lostpointercapture',function(e){if(drag&&drag.pid===e.pointerId)clearDrag();});
    });
    controls.target=node(svg,'g',{'data-target':'5'});
    node(controls.target,'polygon',{points:asPoints(tileTarget),fill:'transparent'});
    rings.target=node(controls.target,'polygon',{points:asPoints(tileTarget),fill:'none',stroke:'#f9dc97',
      'stroke-width':3.5,'stroke-dasharray':'10 5','pointer-events':'none'});
    node(controls.target,'polygon',focusStroke({points:asPoints(tileTarget),'stroke-width':5}));
    function targetAction(e){
      if(!dead&&s.interactive!==false&&moved().length<2&&Date.now()-lastDrag>300&&typeof s.onTarget==='function')s.onTarget(e);
    }
    controls.target.addEventListener('click',targetAction);keyActivate(controls.target,targetAction);
    function update(patch) {
      if(dead)return api;
      var before=moved();s=Object.assign({},s,patch||{});s.moved=Array.isArray(s.moved)?s.moved.slice():[];var now=moved();refresh();
      [3,4].forEach(function(n){
        var old=before.indexOf(n)>=0,cur=now.indexOf(n)>=0;
        if(old&&!cur){generation++;stop(n);stable(n,0);}
        if(!old&&cur){
          go(n,s.animate!==false).then(function(ok){if(!dead&&ok&&typeof s.onSettled==='function')s.onSettled(n);});
        }
      });
      return api;
    }
    var api={update:update,transfer:function(n,opts){
      n=Number(n);if((n!==3&&n!==4)||dead)return Promise.resolve(false);
      if(moved().indexOf(n)<0){
        var all=moved();all.push(n);s=Object.assign({},s,{moved:all,selected:null});refresh();
        return go(n,!(opts&&opts.animate===false)&&s.animate!==false).then(function(ok){if(ok&&!dead&&typeof s.onSettled==='function')s.onSettled(n);return ok;});
      }
      return runs[n]?runs[n].promise:Promise.resolve(true);
    },replay:function(){
      if(dead)return Promise.resolve(false);
      var which=moved(),index=++generation;
      which.forEach(function(n){stop(n);stable(n,0);});
      return which.reduce(function(p,n){return p.then(function(ok){return !ok||index!==generation||dead?false:go(n,s.animate!==false);});},Promise.resolve(true));
    },destroy:function(){if(dead)return;dead=true;generation++;clearDrag();stop(3);stop(4);ui.dispose();}};
    ui.install(api.destroy);
    [3,4].forEach(function(n){stable(n,moved().indexOf(n)<0?0:1);});refresh();return api;
  }

  function validPins(a) {
    return Array.isArray(a)&&a.length===3&&a.every(function(k){return Number.isInteger(k)&&k>=0&&k<12;})&&new Set(a).size===3;
  }
  function winding(p) {return mod(p[1]-p[0],12)<mod(p[2]-p[0],12)?1:-1;}
  function ropeSides(p) {
    if(!validPins(p))return null;
    var dir=winding(p);
    return p.map(function(k,j){return mod(dir*(p[(j+1)%3]-k),12);});
  }
  function fits345(p) {
    var a=ropeSides(p);return !!a&&a.slice().sort(function(x,y){return x-y;}).join(',')==='3,4,5';
  }
  var ROPE_U=58,ROPE_CENTER=[222,167],ROPE_RADIUS=ROPE_U/(2*Math.sin(Math.PI/12));
  function ringPoint(k) {var a=k*TAU/12-Math.PI/2;return [ROPE_RADIUS*Math.cos(a),ROPE_RADIUS*Math.sin(a)];}
  function chordVertices(l0,l1,l2,dir) {
    var x=(l0*l0+l2*l2-l1*l1)/(2*l0);
    return [[0,0],[l0,0],[x,dir*Math.sqrt(Math.max(0,l2*l2-x*x))]];
  }
  /* Each side is a chain of n rigid bars, turning by an equal angle θ
     between consecutive bars. Its end-to-end chord has length
       u sin(nθ/2) / sin(θ/2).
     Solving the triangle of three chords then laying the bars along each
     chord preserves all twelve interval lengths, including mid-animation. */
  function ropeGeometry(pins,tension) {
    if(!validPins(pins))return null;
    var sides=ropeSides(pins),dir=winding(pins),t=fits345(pins)?clamp(+tension||0,0,1):0,theta=(1-t)*Math.PI/6;
    var ls=sides.map(function(n){return ROPE_U*(theta<1e-8?n:Math.sin(n*theta/2)/Math.sin(theta/2));});
    var vertices=chordVertices(ls[0],ls[1],ls[2],dir);
    var angle0=angle(sub(ringPoint(pins[1]),ringPoint(pins[0]))),rot=angle0;
    if(t>0){
      var full=chordVertices(sides[0]*ROPE_U,sides[1]*ROPE_U,sides[2]*ROPE_U,dir),k=sides.indexOf(4);
      var longAngle=angle(sub(full[(k+1)%3],full[k]))+angle0;
      var a=shortAngle(-longAngle),b=shortAngle(Math.PI-longAngle);
      rot+=t*(Math.abs(a)<Math.abs(b)?a:b);
    }
    var knots=new Array(12);
    for(var j=0;j<3;j++){
      var from=vertices[j],to=vertices[(j+1)%3],n=sides[j],cur=from.slice();
      var first=angle(sub(to,from))-(n-1)*dir*theta/2;
      for(var h=0;h<n;h++){
        knots[mod(pins[j]+dir*h,12)]=turn(cur,rot);
        cur=add(cur,[ROPE_U*Math.cos(first+h*dir*theta),ROPE_U*Math.sin(first+h*dir*theta)]);
      }
    }
    var center=times(knots.reduce(function(acc,p){return add(acc,p);},[0,0]),1/12);
    knots=knots.map(function(p){return add(sub(p,center),ROPE_CENTER);});
    return {knots:knots,vertices:pins.map(function(k){return knots[k];}),sides:sides,dir:dir,t:t,
      rightIndex:fits345(pins)?(sides.indexOf(5)+2)%3:null};
  }
  function rope(target,options) {
    var ui=surface(target,'rope','0 0 444 334','Το σκοινί με τα δώδεκα ίσα διαστήματα',
      'Κλειστό σκοινί με δώδεκα ίσα διαστήματα και τρεις πασσάλους, Α, Β και Γ.');
    var svg=ui.svg,defs=ui.defs,id=ui.id;
    var s=Object.assign({pins:[0,2,7],active:0,verified:false,interactive:true,showCounts:true,showKnotNumbers:true,showRight:true},options||{});
    s.pins=validPins(s.pins)?s.pins.slice():[0,2,7];
    var taut=!!s.verified&&fits345(s.pins),tension=taut?1:0,run=null,dead=false;
    var fixture=linear(defs,id+'-pegs',[[0,'#8e977e'],[.26,'#637569'],[.63,'#354e46'],[1,'#243c33']]);
    var gold=linear(defs,id+'-active',[[0,'#ffe8a6'],[.32,'#dfbf79'],[.75,'#bd9550'],[1,'#95713e']]);
    var wrap=linear(defs,id+'-wrap',[[0,'#a47946'],[.35,'#f1d7a1'],[.6,'#ddbc83'],[1,'#9b7748']]);
    var guide=node(svg,'g',{'pointer-events':'none','aria-hidden':'true'});
    node(guide,'circle',{cx:ROPE_CENTER[0],cy:ROPE_CENTER[1],r:ROPE_RADIUS+30,fill:'none',stroke:'#c5ae80','stroke-opacity':.26,'stroke-dasharray':'1 10','stroke-width':1});
    for(var i=0;i<12;i++){
      var dirUnit=unit(ringPoint(i));
      node(guide,'path',{d:path([add(ROPE_CENTER,times(dirUnit,ROPE_RADIUS+28)),add(ROPE_CENTER,times(dirUnit,ROPE_RADIUS+34))]),
        fill:'none',stroke:'#d7bf92','stroke-width':1,'stroke-opacity':.45});
    }
    var base=node(svg,'path',{fill:'none',stroke:'#160f09','stroke-opacity':.76,'stroke-width':14,'stroke-linejoin':'round',
      transform:'translate(0 3)','pointer-events':'none','aria-hidden':'true'});
    var strandProto=node(defs,'g',{id:id+'-strand'});
    node(strandProto,'path',{d:'M 0 0 H '+ROPE_U,stroke:'#574026','stroke-width':10.2,'stroke-linecap':'round'});
    node(strandProto,'path',{d:'M 0 0 H '+ROPE_U,stroke:'#c29b63','stroke-width':8.8,'stroke-linecap':'round'});
    node(strandProto,'path',{d:'M 0 -1.15 H '+ROPE_U,stroke:'#dfc18d','stroke-width':5.3,'stroke-linecap':'round'});
    for(var h=3;h<ROPE_U-2;h+=6.5){
      node(strandProto,'path',{d:'M '+fmt(h+1.9)+' -3.55 Q '+fmt(h-1)+' -1.4 '+fmt(h-2.0)+' 3.42',
        stroke:'#7e5d38','stroke-width':1.68,'stroke-linecap':'round',fill:'none'});
      node(strandProto,'path',{d:'M '+fmt(h+3.1)+' -3 Q '+fmt(h+.75)+' -1.1 '+fmt(h-.72)+' 2.45',
        stroke:'#f0d7a5','stroke-width':1.1,'stroke-linecap':'round',fill:'none'});
    }
    var strandLayer=node(svg,'g',{'pointer-events':'none','aria-hidden':'true'}),strands=[];
    var knotshape=node(defs,'g',{id:id+'-knot'});
    node(knotshape,'path',{d:'M -5 -4 Q -2.6 -8.4 2 -7 Q 6 -6.6 6 -2.7 L 4.7 4.8 Q 2.2 7.7 -2.5 6.5 Q -6.5 5.9 -6 2.7 Z',fill:wrap,stroke:'#685033','stroke-width':1.4});
    node(knotshape,'path',{d:'M -2 -5.8 Q -4 -1 -4.5 3.4 M 1.2 -5.5 Q -.7 .2 -1.8 5.4 M 4 -4.5 Q 2.5 .4 1.5 5.4',fill:'none',stroke:'#795b36','stroke-width':1.2,'stroke-linecap':'round'});
    var knotLayer=node(svg,'g',{'pointer-events':'none','aria-hidden':'true'}),knots=[],numLayer=node(svg,'g',{'aria-hidden':'true','pointer-events':'none'}),numbers=[];
    for(i=0;i<12;i++){
      strands.push(node(strandLayer,'use',{href:'#'+id+'-strand'}));
      knots.push(node(knotLayer,'use',{href:'#'+id+'-knot'}));
      numbers.push(ink(numLayer,0,0,String(i+1),{'font-family':SANS,'font-size':13,'font-weight':650,fill:'#f2e3bf',stroke:'#342a1d','stroke-width':3.1,'paint-order':'stroke','stroke-linejoin':'round'}));
    }
    var rightMark=node(svg,'g',{'data-rope-right':'','aria-hidden':'true','pointer-events':'none'}),cornerLow=node(rightMark,'path',{fill:'none',stroke:'#36291c','stroke-width':5,'stroke-linejoin':'round'}),cornerHigh=node(rightMark,'path',{fill:'none',stroke:'#f9df97','stroke-width':2.5,'stroke-linejoin':'round'});
    var counts=node(svg,'g',{'pointer-events':'none','aria-hidden':'true'}),badges=[],countText=[];
    var sideNames=['ΑΒ','ΒΓ','ΓΑ'];
    sideNames.forEach(function(label){
      var b=node(counts,'g');badges.push(b);
      node(b,'rect',{x:-23.5,y:-10.3,width:47,height:20.6,rx:4,fill:'#2b2c24','fill-opacity':.96,stroke:'#a38f67','stroke-width':1.1});
      countText.push(ink(b,0,-.3,label,{'font-family':SANS,'font-size':12.1,'font-weight':620,fill:'#f0dab0'}));
    });
    var pegLayer=node(svg,'g',{'pointer-events':'none','aria-hidden':'true'}),pegs=[],pegFaces=[],pegTexts=[],pegRings=[];
    letters.forEach(function(k){
      var peg=node(pegLayer,'g');pegs.push(peg);
      node(peg,'ellipse',{cx:1,cy:3.3,rx:14,ry:13,fill:'#1b160f',opacity:.8});
      node(peg,'circle',{r:13.6,fill:'#514831',stroke:'#c4b38b','stroke-width':1});
      pegFaces.push(node(peg,'circle',{r:11.35,fill:fixture,stroke:'#283b30','stroke-width':1.3}));
      pegTexts.push(ink(peg,0,-.2,glyph[k],{'font-size':16.5,'font-weight':700}));
      pegRings.push(node(peg,'circle',{r:16.5,fill:'none',stroke:'#f6dd9c','stroke-width':1.8,'stroke-dasharray':'3.8 3.2'}));
    });
    var ctlLayer=node(svg,'g'),ctls=[];
    function selectKnot(k,e) {
      if(dead||s.interactive===false)return;
      var ix=s.pins.indexOf(k);
      if(ix>=0){if(typeof s.onPin==='function')s.onPin(ix,e);}
      else if(typeof s.onKnot==='function')s.onKnot(k,e);
    }
    for(i=0;i<12;i++)(function(k){
      var g=node(ctlLayer,'g',{'data-knot':k});
      node(g,'circle',{r:25,fill:'transparent'});
      node(g,'circle',focusStroke({r:18.7}));
      g.addEventListener('click',function(e){selectKnot(k,e);});keyActivate(g,function(e){selectKnot(k,e);});
      g.addEventListener('keydown',function(e){
        if(s.interactive===false)return;
        var idx=s.pins.indexOf(k);
        if(idx<0)return;
        var a=e.key==='ArrowRight'||e.key==='ArrowDown'?1:e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:0;
        if(a&&typeof s.onMove==='function'){e.preventDefault();s.onMove(idx,a,e);}
      });
      ctls[k]=g;
    })(i);
    function draw(t) {
      tension=t;var g=ropeGeometry(s.pins,t),p=g.knots;
      set(guide,{opacity:fmt(1-t)});set(base,{d:path(p,true)});
      for(var k=0;k<12;k++){
        var from=p[k],to=p[(k+1)%12],prev=p[(k+11)%12],tangent=unit(sub(to,prev));
        set(strands[k],{transform:TR(from,angle(sub(to,from))/RAD)});
        set(knots[k],{transform:TR(from,angle(tangent)/RAD)});
        set(ctls[k],{transform:TR(from)});
        var outward=unit([tangent[1],-tangent[0]]),lab=add(from,times(outward,s.pins.indexOf(k)>=0?26:19));
        set(numbers[k],{x:fmt(lab[0]),y:fmt(lab[1])});
      }
      var mids=[];
      for(var j=0;j<3;j++){
        var ix=s.pins[j],n=g.sides[j],lo=Math.floor(n/2),ki=mod(ix+g.dir*lo,12);
        var m=n%2?mid(p[ki],p[mod(ki+g.dir,12)]):p[ki];
        var toward=unit(sub(ROPE_CENTER,m)),pt=add(m,times(toward,26));
        mids.push(pt);set(pegs[j],{transform:TR(p[ix])});
      }
      /* Very short adjacent arcs may have neighbouring plaques. Keep the two
         engravings distinct without moving the actual knots or peg positions. */
      for(var k0=0;k0<3;k0++)for(var k1=k0+1;k1<3;k1++){
        var xgap=Math.abs(mids[k0][0]-mids[k1][0]),ygap=Math.abs(mids[k0][1]-mids[k1][1]);
        if(xgap<49&&ygap<22){var sign=mids[k0][1]<mids[k1][1]?-1:1,off=(22-ygap)*.5+1;mids[k0][1]+=sign*off;mids[k1][1]-=sign*off;}
      }
      mids.forEach(function(v,i){set(badges[i],{transform:TR(v)});});
      var reveal=taut&&s.showRight!==false&&t>=.9999&&g.rightIndex!==null;set(rightMark,{display:reveal?null:'none'});
      if(reveal){
        var k=g.rightIndex,at=g.vertices[k],v1=times(unit(sub(g.vertices[(k+1)%3],at)),22),v2=times(unit(sub(g.vertices[(k+2)%3],at)),22);
        var d=path([add(at,v1),add(add(at,v1),v2),add(at,v2)]);set(cornerLow,{d:d});set(cornerHigh,{d:d});
      }
    }
    function annotate() {
      var lens=ropeSides(s.pins),active=Number(s.active),enabled=s.interactive!==false;
      set(numLayer,{display:s.showKnotNumbers===false?'none':null});set(counts,{display:s.showCounts===false?'none':null});
      for(var i=0;i<3;i++){
        countText[i].textContent=sideNames[i]+' · '+lens[i];set(pegRings[i],{display:active===i?null:'none'});
        set(pegFaces[i],{fill:active===i?gold:fixture});set(pegTexts[i],{fill:active===i?'#332b20':'#f9e9b9'});
      }
      for(var k=0;k<12;k++){
        var i=s.pins.indexOf(k),label=i>=0?'Πάσσαλος '+glyph[letters[i]]+', κόμπος '+(k+1)+'. Επίλεξε ή μετακίνησε με τα βέλη.':'Κόμπος '+(k+1)+'. Τοποθέτησε εδώ τον επιλεγμένο πάσσαλο.';
        focusAttrs(ctls[k],enabled,label,i>=0?i===active:undefined);set(ctls[k],{'data-pin-index':i>=0?i:null});
      }
      ui.desc.textContent='Κλειστό σκοινί με δώδεκα ίσα διαστήματα.'+(s.showCounts===false?'':' ΑΒ: '+lens[0]+', ΒΓ: '+lens[1]+', ΓΑ: '+lens[2]+'.')+
        (taut?(s.showRight!==false?' Το σκοινί σχηματίζει ορθογώνιο τρίγωνο.':' Το σκοινί είναι τεντωμένο σε τρίγωνο.'):'');
    }
    function stop(){if(run){run.cancel();run=null;}}
    function animateTo(goal) {
      stop();var start=tension;
      if(start===goal||s.animate===false||reduce(svg,s.reducedMotion)){draw(goal);return Promise.resolve(true);}
      var op=timeline(svg,Math.max(240,1100*Math.abs(goal-start)),function(p){draw(mix(start,goal,eio(p)));});
      run=op;return op.promise.then(function(ok){if(run===op)run=null;return ok;});
    }
    function update(patch) {
      if(dead)return api;
      patch=patch||{};var old=s.pins,was=taut;
      s=Object.assign({},s,patch);
      s.pins=validPins(s.pins)?s.pins.slice():old;
      var changed=s.pins.some(function(k,j){return k!==old[j];});
      taut=!!s.verified&&fits345(s.pins);
      if(changed){stop();draw(0);}
      annotate();
      if(taut!==was||changed)animateTo(taut?1:0);
      else if(patch.reducedMotion===true&&run)animateTo(taut?1:0);
      else draw(tension);
      return api;
    }
    var api={update:update,replay:function(){
      if(dead||!taut)return Promise.resolve(false);stop();draw(0);return animateTo(1);
    },destroy:function(){if(dead)return;dead=true;stop();ui.dispose();}};
    ui.install(api.destroy);annotate();draw(tension);return api;
  }

  function canonical(id) {
    if(typeof id!=='string')return '';
    return id.toUpperCase().replace(/Α/g,'A').replace(/Β/g,'B').replace(/Γ/g,'C').replace(/[^ABC]/g,'').split('').sort().join('');
  }
  function triangleGeometry(config) {
    var c=config||{},name=canonical(c.rightAt),right=letters.includes(name)?name:'A',idx=letters.indexOf(right);
    var leg=Array.isArray(c.legs)&&c.legs.length>=2?c.legs:[3,4];
    var raw={},supplied=c.points&&letters.every(function(k){var p=c.points[k];return Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1]);});
    if(supplied){
      var u=sub(c.points.B,c.points.A),v=sub(c.points.C,c.points.A);
      supplied=Math.abs(u[0]*v[1]-u[1]*v[0])>1e-10*mag(u)*mag(v);
    }
    if(supplied)letters.forEach(function(k){raw[k]=c.points[k].slice(0,2);});
    else {
      raw[right]=[0,0];raw[letters[(idx+1)%3]]=[Math.abs(+leg[0])||3,0];raw[letters[(idx+2)%3]]=[0,-(Math.abs(+leg[1])||4)];
    }
    var ang=(Number.isFinite(+c.rotation)?+c.rotation:-12)*RAD;
    var rotated={},all=letters.map(function(k){rotated[k]=turn(raw[k],ang);return rotated[k];});
    var xs=all.map(function(p){return p[0];}),ys=all.map(function(p){return p[1];});
    var minX=Math.min.apply(null,xs),maxX=Math.max.apply(null,xs),minY=Math.min.apply(null,ys),maxY=Math.max.apply(null,ys);
    var scale=Math.min(313/(maxX-minX||1),212/(maxY-minY||1)),mx=(minX+maxX)/2,my=(minY+maxY)/2;
    if(c.topView){
      var ctr=times(add(add(raw.A,raw.B),raw.C),1/3), pivot=turn(ctr,ang);
      scale=38;mx=pivot[0];my=pivot[1];
    }
    var p={},lengths={};
    letters.forEach(function(k){var v=rotated[k];p[k]=[222+(v[0]-mx)*scale,165+(v[1]-my)*scale];});
    edges.forEach(function(e){lengths[e.join('')]=mag(sub(raw[e[0]],raw[e[1]]));});
    var actual=null;
    letters.forEach(function(k,i){var u=sub(raw[letters[(i+1)%3]],raw[k]),v=sub(raw[letters[(i+2)%3]],raw[k]);if(Math.abs(dot(u,v))<1e-8*mag(u)*mag(v))actual=k;});
    var center=times(add(add(p.A,p.B),p.C),1/3);
    return {points:p,raw:raw,center:center,lengths:lengths,rightAt:actual,scale:scale};
  }
  function niceUnit(known) {
    if(known<=16&&known>=3)return 1;
    var base=Math.pow(10,Math.floor(Math.log10(known/7||1))),v=known/(7*base);
    return (v>=5?5:v>=2?2:1)*base;
  }
  function mapped(obj,key) {
    if(!obj||typeof obj!=='object')return undefined;
    if(Object.prototype.hasOwnProperty.call(obj,key))return obj[key];
    var a=Object.keys(obj).find(function(k){return canonical(k)===key;});
    return a===undefined?undefined:obj[a];
  }
  function triangle(target,options) {
    var ui=surface(target,'triangle','0 0 444 330','Τριγωνικό πλαίσιο του εργαστηρίου',
      'Τρεις ράβδοι ενώνονται στις κορυφές Α, Β και Γ.');
    var svg=ui.svg,defs=ui.defs,id=ui.id,dead=false;
    var s=Object.assign({rightAt:'A',legs:[3,4],rotation:-12,material:'wood',select:null,labels:{},
      showRight:true,showVertexLabels:true,showTicks:true,selected:null,correct:null,interactive:true},options||{});
    var timber=linear(defs,id+'-sumac',[[0,'#e1bd83'],[.11,'#c09861'],[.42,'#ceaa72'],[.75,'#ad824e'],[1,'#92673e']],true);
    var steel=linear(defs,id+'-steel',[[0,'#c3c4a9'],[.16,'#939f91'],[.48,'#72827b'],[.67,'#8e9b8c'],[1,'#56665f']],true);
    var brass=linear(defs,id+'-brass',[[0,'#ead79a'],[.27,'#c4ac75'],[.56,'#9b804e'],[1,'#c9b17a']]);
    var floor=linear(defs,id+'-floor',[[0,'#575547'],[1,'#343c32']]);
    var pattern=hatch(defs,id+'-scoring','#bbae83');
    node(defs,'style',{},'[data-mechanism="triangle"] .mk-hover{opacity:0;pointer-events:none;}@media (hover:hover){[data-mechanism="triangle"] .mk-control-enabled:hover .mk-hover{opacity:.7;}}');
    var body=node(svg,'g',{'pointer-events':'none','aria-hidden':'true'}),controls=node(svg,'g');
    function choose(code,ev) {
      if(dead||s.interactive===false||!s.select)return;
      if(typeof s.onChoose==='function')s.onChoose(code,ev);
    }
    function render() {
      var doc=svg.ownerDocument,focused=doc.activeElement&&svg.contains(doc.activeElement)?doc.activeElement.getAttribute('data-pick'):null;
      body.replaceChildren();controls.replaceChildren();
      var geo=triangleGeometry(s),p=geo.points,center=geo.center;
      var mode=s.select==='vertex'||s.select==='side'?s.select:null,interactive=!!mode&&s.interactive!==false;
      var row=node(body,'g'),hues={selected:'#f9d784',correct:'#b8e3b2',wrong:'#f6ae86'};
      var makeStatus=function(key){
        if(canonical(s.correct)===key||(s.correct===true&&canonical(s.selected)===key))return 'correct';
        if(canonical(s.wrong)===key||(s.wrong===true&&canonical(s.selected)===key))return 'wrong';
        return canonical(s.selected)===key?'selected':null;
      };
      var all=[p.A,p.B,p.C];
      node(row,'polygon',{points:asPoints(all),fill:floor,opacity:.30});
      node(row,'polygon',{points:asPoints(all),fill:pattern,opacity:.075});
      node(row,'path',{d:path(all,true),fill:'none',stroke:'#151008','stroke-opacity':.76,'stroke-width':20.5,'stroke-linejoin':'round',transform:'translate(0 3)'});
      var measures=[],targetMap={};
      var major=Number(s.tickUnit)>0?Number(s.tickUnit):niceUnit(Math.max.apply(null,Object.values(geo.lengths)));
      edges.forEach(function(e){
        var key=e.join(''),a=p[e[0]],b=p[e[1]],l=mag(sub(b,a)),ov=letters.find(function(k){return e.indexOf(k)<0;}),v=unit(sub(b,a)),normal=[-v[1],v[0]];
        if(dot(normal,sub(p[ov],mid(a,b)))>0)normal=times(normal,-1);
        var attr=mapped(s.materials,key)||s.material;
        if(canonical(s.metalEdge)===key)attr='metal';
        var metal=attr==='metal',g=node(row,'g',{transform:TR(a,angle(v)/RAD)}),stat=makeStatus(key);
        if(stat)node(g,'rect',{x:-4,y:-13,width:l+8,height:26,rx:4,fill:'none',stroke:hues[stat],'stroke-width':2.8,'stroke-dasharray':stat==='correct'?null:'7 3'});
        node(g,'rect',{x:-3.2,y:-8.4,width:l+6.4,height:16.8,rx:1.75,fill:metal?steel:timber,stroke:metal?'#424b40':'#705332','stroke-width':1.65});
        node(g,'path',{d:'M -1 -6.8 H '+fmt(l+1),fill:'none',stroke:metal?'#dde0c4':'#e7c68e','stroke-width':1.15,'stroke-opacity':.85});
        node(g,'path',{d:'M -1 6.55 H '+fmt(l+1),fill:'none',stroke:metal?'#3e5048':'#855f3e','stroke-width':1.4,'stroke-opacity':.88});
        if(metal){
          node(g,'path',{d:'M 1 -3.2 H '+fmt(l-1)+' M 2 3.8 H '+fmt(l-2),fill:'none',stroke:'#c3cfba','stroke-opacity':.48,'stroke-width':.62});
        }else{
          node(g,'path',{d:'M 1 -2.6 C '+fmt(l*.17)+' -4.5 '+fmt(l*.29)+' -.3 '+fmt(l*.46)+' -2.3 S '+fmt(l*.78)+' -1.6 '+fmt(l-1)+' -3.1 M 2 3.3 C '+fmt(l*.14)+' 4.7 '+fmt(l*.19)+' 1.7 '+fmt(l*.36)+' 3.1 S '+fmt(l*.7)+' 4.6 '+fmt(l-2)+' 2.3',
            fill:'none',stroke:'#805d3e','stroke-opacity':.50,'stroke-width':.85});
        }
        if(s.showTicks!==false){
          var subdiv=4,step=major/subdiv,nTicks=Math.min(140,Math.ceil(geo.lengths[key]/step-1e-8));
          for(var j=1;j<nTicks;j++){
            var x=j*step*geo.scale;if(x<8||x>l-8)continue;
            var high=j%subdiv===0?4.2:j%2===0?3.0:1.9;
            node(g,'path',{d:'M '+fmt(x)+' -6.45 v '+fmt(high),fill:'none',stroke:metal?'#34483f':'#654c32','stroke-width':j%subdiv===0?1.12:.78});
          }
        }
        var custom=mapped(s.labels,key),visible=custom!==undefined&&custom!==null&&custom!==''?String(custom):
          ((s.showSideNames===true||(mode==='side'&&s.showSideNames!==false))?glyph[key]:'');
        var labelAt=add(mid(a,b),times(normal,26)),labelW=visible?clamp(visible.length*8.15+19,34,152):0;
        measures.push({key:key,a:a,b:b,label:visible,pos:labelAt,w:labelW});
        if(mode==='side'){
          var z=node(controls,'g',{'data-pick':key});targetMap[key]=z;
          var sidePath=path([add(a,times(v,9)),sub(b,times(v,9))]);
          node(z,'path',{d:sidePath,fill:'none',stroke:'transparent','stroke-width':49,'stroke-linecap':'round','pointer-events':'stroke'});
          if(visible)node(z,'rect',{x:labelAt[0]-labelW/2-3,y:labelAt[1]-14.5,width:labelW+6,height:29,fill:'transparent'});
          node(z,'path',{d:path([a,b]),class:'mk-hover',fill:'none',stroke:'#f9de96','stroke-width':2.1,'stroke-dasharray':'4 5'});
          node(z,'path',focusStroke({d:path([a,b]),'stroke-width':3.7}));
        }
      });
      if(geo.rightAt&&s.showRight!==false){
        var ix=letters.indexOf(geo.rightAt),r=p[geo.rightAt],e1=sub(p[letters[(ix+1)%3]],r),e2=sub(p[letters[(ix+2)%3]],r);
        var qsz=clamp(Math.min(mag(e1),mag(e2))*.165,15,24),v1=times(unit(e1),qsz),v2=times(unit(e2),qsz);
        var cd=path([add(r,v1),add(add(r,v1),v2),add(r,v2)]);
        node(row,'path',{d:cd,fill:'none',stroke:'#382e1e','stroke-width':4.5,'stroke-linejoin':'round'});
        node(row,'path',{d:cd,fill:'none',stroke:'#f1d89c','stroke-width':2.1,'stroke-linejoin':'round'});
      }
      var labelLayer=node(body,'g');
      measures.forEach(function(m){
        if(!m.label)return;
        var mm=node(labelLayer,'g',{transform:TR(m.pos)}),w=m.w;var stat=makeStatus(m.key);
        node(mm,'rect',{x:-w/2,y:-11.5,width:w,height:23,rx:3.3,fill:'#2b2d25','fill-opacity':.97,stroke:stat?hues[stat]:'#b19b71','stroke-width':stat?1.9:1.05});
        ink(mm,0,-.5,m.label,{'font-size':15.3,'font-family':SANS,'font-weight':640,fill:'#f7e7c4'});
      });
      letters.forEach(function(k,i){
        var a=p[k],g=node(row,'g',{transform:TR(a)}),status=makeStatus(k),out=unit(sub(a,center));
        node(g,'circle',{r:9.55,fill:'#5b4b32',stroke:'#342c1c','stroke-width':1.3});
        node(g,'circle',{r:7.7,fill:brass,stroke:'#d6c38b','stroke-width':.95});
        node(g,'circle',{r:4.7,fill:'none',stroke:'#866d48','stroke-width':.8});
        var screw=turn([3.1,0],(.57+i*.89));node(g,'path',{d:path([times(screw,-1),screw]),fill:'none',stroke:'#6f5c3d','stroke-width':1.7,'stroke-linecap':'round'});
        if(status)node(g,'circle',{r:13.9,fill:'none',stroke:hues[status],'stroke-width':2.9,'stroke-dasharray':status==='correct'?null:'5 2.5'});
        var lab=add(a,times(out,26)),vname=mapped(s.vertexLabels,k);
        if(s.showVertexLabels!==false)ink(labelLayer,lab[0],lab[1],vname===undefined?glyph[k]:String(vname),
          {'font-size':22,'font-weight':700,fill:status?hues[status]:'#f4dfb2',stroke:'#2d261d','stroke-width':3.2,'paint-order':'stroke','stroke-linejoin':'round'});
        if(mode==='vertex'){
          var z=node(controls,'g',{'data-pick':k});targetMap[k]=z;
          node(z,'circle',{cx:a[0],cy:a[1],r:27,fill:'transparent'});
          if(s.showVertexLabels!==false)node(z,'circle',{cx:lab[0],cy:lab[1],r:15,fill:'transparent'});
          node(z,'circle',{cx:a[0],cy:a[1],r:13,class:'mk-hover',fill:'none',stroke:'#f9de96','stroke-width':1.9});
          node(z,'circle',focusStroke({cx:a[0],cy:a[1],r:17}));
        }
      });
      Object.keys(targetMap).forEach(function(key){
        var ctrl=targetMap[key],text=(mode==='side'?'Πλευρά ':'Κορυφή ')+glyph[key],val=mapped(s.labels,key);
        if(mode==='side'&&val!==undefined&&String(val)!==glyph[key])text+=', '+val;
        focusAttrs(ctrl,interactive,text,canonical(s.selected)===key);
        ctrl.addEventListener('click',function(e){choose(key,e);});keyActivate(ctrl,function(e){choose(key,e);});
      });
      ui.desc.textContent='Τρεις ράβδοι σχηματίζουν το τρίγωνο ΑΒΓ.'+(s.showRight!==false&&geo.rightAt?' Η ορθή γωνία έχει μικρό τετράγωνο σημάδι.':'')+
        measures.filter(function(m){return !!m.label&&m.label!==glyph[m.key];}).map(function(m){return ' '+glyph[m.key]+': '+m.label+'.';}).join('')+
        (mode==='vertex'?' Επίλεξε μία κορυφή.':mode==='side'?' Επίλεξε μία πλευρά.':'');
      if(focused&&targetMap[focused]&&interactive)try{targetMap[focused].focus({preventScroll:true});}catch(ignore){}
    }
    var api={update:function(patch){if(!dead){s=Object.assign({},s,patch||{});render();}return api;},
      destroy:function(){if(dead)return;dead=true;ui.dispose();}};
    ui.install(api.destroy);render();return api;
  }
  return {tiles:tiles,rope:rope,triangle:triangle,
    geometry:{tileLayout:tileLayout,tileTarget:tileTarget.map(function(p){return p.slice();}),tileUnit:TILE_U,
      ropeSides:ropeSides,is345:fits345,ropeGeometry:ropeGeometry,ropeUnit:ROPE_U,triangleGeometry:triangleGeometry}};
});
