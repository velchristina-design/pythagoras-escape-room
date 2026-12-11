/* Workshop fittings: local SVG artwork. Host handles actions and game state. */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (root) root.Fittings = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  var seq = 0, last = Object.create(null);
  var names = Object.freeze({jaw:'Σταθερή σιαγόνα',ruler:'Συρόμενος κανόνας',gauge:'Παχύμετρο',nine:'Κασέτα των 9',sixteen:'Κασέτα των 16',key:'Ορειχάλκινο κλειδί',rope:'Κλειστό σχοινί',rod:'Τηλεσκοπική αντηρίδα',diagonal:'Έλασμα διαγωνίου',rail:'Έλασμα οδηγού',angle:'Σφραγίδα γωνίας'});
  var furniture = Object.freeze({desk:'Συρτάρι γραφείου',folio:'Δερμάτινος φάκελος',chestTools:'Εργαλειοθήκη',chest:'Ξύλινο κιβώτιο',cabinet:'Επιτοίχιο ερμάριο',rack:'Βάση αντηρίδας',ledger:'Βιβλίο καταγραφής'});
  var verbs = Object.freeze({desk:'Τράβηξε το συρτάρι',folio:'Άνοιξε τον φάκελο',chestTools:'Σήκωσε το καπάκι της εργαλειοθήκης',chest:'Σήκωσε το καπάκι του κιβωτίου',cabinet:'Άνοιξε το πορτάκι',rack:'Σήκωσε τον βραχίονα συγκράτησης',ledger:'Άνοιξε το βιβλίο καταγραφής'});
  var defaultItems = {desk:['nine'],folio:['jaw'],chestTools:['ruler','sixteen'],chest:['rope'],cabinet:[],rack:['rod'],ledger:[]};
  var iconDescs = {
    jaw:'Ορειχάλκινο στέλεχος με μία σιαγόνα και ορθογώνια εγκοπή.',
    ruler:'Επίπεδο χαλύβδινο στέλεχος με χαράξεις και οδηγό ολίσθησης.',
    gauge:'Οι δύο σιαγόνες συνδέονται με τον βαθμολογημένο κανόνα.',
    nine:'Εννέα κεραμικά πλακίδια σε τρεις σειρές των τριών.',
    sixteen:'Δεκαέξι κεραμικά πλακίδια σε τέσσερις σειρές των τεσσάρων.',
    key:'Ορειχάλκινο κλειδί με τετράγωνη οδόντωση και χάραξη κιβωτίου.',
    rope:'Ενιαίος κλειστός βρόχος με δώδεκα ισαπέχοντες κόμπους.',
    rod:'Δύο ατσάλινα τμήματα ενώνονται σε ορειχάλκινο δακτύλιο ρύθμισης.',
    diagonal:'Έλασμα με χαραγμένη διαγώνιο.',
    rail:'Έλασμα με δύο παράλληλους οδηγούς.',
    angle:'Ορειχάλκινη σφραγίδα με χαραγμένο σύμβολο ορθής γωνίας.'
  };
  var has = function (o,k) {return typeof k==='string' && Object.prototype.hasOwnProperty.call(o,k);};
  var id = function () {return 'pyfit'+(++seq).toString(36);};
  var clampRound = function(v){return Math.round(v*100)/100;};
  var paint = function(p,k){return 'url(#'+p+'-'+k+')';};
  function rect(x,y,w,h,fill,more){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" '+(more||'')+'/>';}
  function line(x1,y1,x2,y2,stroke,w,more){return '<path d="M'+x1+' '+y1+'L'+x2+' '+y2+'" fill="none" stroke="'+stroke+'" stroke-width="'+w+'" '+(more||'')+'/>';}
  function shape(d,fill,stroke,w,more){return '<path d="'+d+'" fill="'+fill+'"'+(stroke?' stroke="'+stroke+'" stroke-width="'+w+'"':'')+' '+(more||'')+'/>';}
  function circ(x,y,r,fill,stroke,w,more){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"'+(stroke?' stroke="'+stroke+'" stroke-width="'+w+'"':'')+' '+(more||'')+'/>';}
  function grp(content,attrs){return '<g '+(attrs||'')+'>'+content+'</g>';}
  function grad(p,key,stops,xy){return '<linearGradient id="'+p+'-'+key+'" '+(xy||'x1="0" y1="0" x2="0.22" y2="1"')+'>'+stops.map(function(v){return '<stop offset="'+v[0]+'" stop-color="'+v[1]+'"/>';}).join('')+'</linearGradient>';}
  function defs(p,large){
    var gradients =
      grad(p,'gold',[[0,'#62451f'],[.11,'#aa8045'],[.20,'#f3d394'],[.32,'#d7ad66'],[.56,'#9b713a'],[.70,'#cc9f58'],[.89,'#8e642f'],[1,'#563817']])+
      grad(p,'shine',[[0,'#fff0bd'],[.25,'#d6b176'],[.49,'#886335'],[.66,'#daaf6e'],[1,'#8b622e']],'x1="0" y1="0" x2="1" y2="1"')+
      grad(p,'steel',[[0,'#434744'],[.16,'#a3aba5'],[.30,'#e1e2cf'],[.46,'#9ea398'],[.64,'#69716a'],[.86,'#819089'],[1,'#373f3d']])+
      grad(p,'iron',[[0,'#211f1b'],[.18,'#555148'],[.36,'#797467'],[.46,'#514f47'],[1,'#292824']])+
      grad(p,'wood',[[0,'#9c6337'],[.19,'#804b2b'],[.53,'#754425'],[.75,'#654028'],[1,'#432719']],'x1="0" y1="0" x2=".28" y2="1"')+
      grad(p,'redTile',[[0,'#edbea1'],[.27,'#dfa17c'],[.72,'#c38462'],[1,'#a9684c']],'x1="0" y1="0" x2=".5" y2="1"')+
      grad(p,'greenTile',[[0,'#bbceba'],[.23,'#9bb6a0'],[.67,'#79a38e'],[1,'#467d6d']],'x1="0" y1="0" x2=".5" y2="1"')+
      grad(p,'hemp',[[0,'#7c592f'],[.22,'#d9b677'],[.43,'#ecd19a'],[.69,'#be985e'],[1,'#856438']],'x1="0" y1="0" x2="1" y2="1"');
    if(!large) return '<defs>'+gradients+'</defs>';
    gradients+=grad(p,'bench',[[0,'#63402a'],[.19,'#865734'],[.53,'#865a38'],[.82,'#63452f'],[1,'#442e21']],'x1="0" y1="0" x2="1" y2=".84"')+
      grad(p,'lightWood',[[0,'#b17f4b'],[.18,'#a66f3d'],[.51,'#8c5a35'],[.82,'#704729'],[1,'#573620']])+
      grad(p,'felt',[[0,'#172a27'],[.25,'#28443a'],[.70,'#3b5444'],[1,'#52634b']],'x1=".2" y1="0" x2=".6" y2="1"')+
      grad(p,'leather',[[0,'#8e5c46'],[.19,'#774636'],[.61,'#653b30'],[1,'#442820']],'x1="0" y1="0" x2="1" y2="1"')+
      grad(p,'paper',[[0,'#b99b6f'],[.15,'#dcc39a'],[.62,'#e5cea6'],[.85,'#d4b88e'],[1,'#b39871']],'x1="0" y1="0" x2="1" y2=".5"')+
      grad(p,'wall',[[0,'#c4ab80'],[.55,'#ac9471'],[1,'#846d51']],'x1="0" y1="0" x2=".8" y2="1"');
    return '<defs>'+gradients+
      '<radialGradient id="'+p+'-vign" cx=".49" cy=".4" r=".75"><stop offset=".18" stop-color="#1b110d" stop-opacity="0"/><stop offset="1" stop-color="#1b110d" stop-opacity=".48"/></radialGradient>'+
      '<pattern id="'+p+'-grain" patternUnits="userSpaceOnUse" width="211" height="49" patternTransform="rotate(-.6)">'+
      '<g fill="none" stroke-linecap="round"><path d="M-12 5Q24 8 53 5T134 4T226 6M-3 10Q50 12 79 9T131 10T218 9M-2 17C36 17 51 24 76 21S106 11 140 15S181 18 215 14M-10 23Q29 20 52 24T85 23C108 12 123 18 136 19S185 24 217 20M-6 28C28 25 52 29 81 27S115 20 139 24S167 29 217 25M-4 44Q46 40 77 43T137 43T221 40" stroke="#351c16" stroke-opacity=".42" stroke-width=".75"/><path d="M5 8Q50 7 72 6M118 7Q158 3 202 8M18 19Q41 19 64 22M107 20Q123 16 145 20M17 33Q59 37 92 31T144 30T202 33M-2 46Q56 42 86 47T170 45T214 46" stroke="#d3a26b" stroke-opacity=".42" stroke-width=".72"/><path d="M86 24C106 17 119 15 134 19Q112 17 97 23Z" stroke="#49291c" stroke-opacity=".45" stroke-width=".72"/></g></pattern>'+
      '<pattern id="'+p+'-weave" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 0L4 4M3 -1L5 1M-1 3L1 5" stroke="#b7be9f" stroke-opacity=".20" stroke-width=".65"/><path d="M3 0L0 3" stroke="#171e16" stroke-opacity=".30" stroke-width=".7"/></pattern>'+
      '<pattern id="'+p+'-leathgrain" width="13" height="9" patternUnits="userSpaceOnUse"><path d="M0 5l2-1 2 2 3-2m2-2 2 1m-4 5 2-1 2 1" stroke="#ddac8d" stroke-opacity=".35" stroke-width=".55" fill="none"/><path d="m2 1 1 1m9 4 1 1m-6 0 1 2" stroke="#311912" stroke-opacity=".5" stroke-width=".6"/></pattern>'+
      '<filter id="'+p+'-shadow" x="-.20" y="-.45" width="1.4" height="2"><feGaussianBlur stdDeviation="3"/></filter>'+
      '<filter id="'+p+'-objectshadow" x="-.18" y="-.18" width="1.36" height="1.46"><feDropShadow dx=".8" dy="2.1" stdDeviation="1.05" flood-color="#171a13" flood-opacity=".56"/></filter>'+
      '</defs>';
  }
  function screw(p,x,y,r,steel,tilt){
    return circ(x,y+.34,r+.24,'#36291d')+circ(x,y,r,paint(p,steel?'steel':'shine'),'#594329',Math.max(.26,r*.09))+shape('M'+clampRound(x-r*.77)+' '+clampRound(y+.05)+'h'+clampRound(r*1.54),'none',steel?'#38403c':'#72522d',Math.max(.45,r*.23),'transform="rotate('+(tilt||-23)+' '+x+' '+y+')"');
  }
  function pins(p,points,r,steel){return points.map(function(q,i){return screw(p,q[0],q[1],r||2.1,steel,i%2?34:-25);}).join('');}
  function ticks(start,end,y,step){
    var mark='';
    for(var x=start,i=0;x<=end+.001;x+=step,i++){var h=i%5===0?5.9:i%2===0?3.9:2.5;mark+='M'+clampRound(x)+' '+y+'v'+h;}
    return shape(mark,'none','#444c45',.75);
  }
  function tiles(p,n){
    var a='', gradient=n===3?'redTile':'greenTile', cell=58/n, origin=19;
    for(var y=0;y<n;y++) for(var x=0;x<n;x++){
      var X=origin+x*cell,Y=origin+y*cell,S=cell-.85;
      a+=rect(clampRound(X),clampRound(Y),clampRound(S),clampRound(S),paint(p,gradient),'rx="1.1" stroke="#493f32" stroke-width=".55"')+
      shape('M'+clampRound(X+1.4)+' '+clampRound(Y+S-2)+'V'+clampRound(Y+1.5)+'H'+clampRound(X+S-1.6),'none','#ffedc8',.72,'opacity=".72"')+
      shape('M'+clampRound(X+2)+' '+clampRound(Y+S-1.1)+'H'+clampRound(X+S-1.1)+'V'+clampRound(Y+2),'none',n===3?'#874d3b':'#426654',.74,'opacity=".64"');
    }
    return grp(rect(11,10.5,75,77,paint(p,'gold'),'rx="4" stroke="#492f1e" stroke-width="1.7"')+
      rect(13.5,12,70,72,'none','rx="3" stroke="#f0cf91" stroke-width=".9"')+
      rect(16.6,16.5,62.2,62.3,'#493c32','rx="1" stroke="#674827" stroke-width="1"')+a+
      pins(p,[[14.8,14.4],[81.3,14.4],[14.8,81.7],[81.3,81.7]],1.15,false)+
      rect(39.2,80,18,3.8,paint(p,'iron'),'rx="1.45"')+line(42,81.1,54,81.1,'#877a65',.6),
      'transform="rotate(-4 48 48)"');
  }
  function art(p,k){
    var g=paint(p,'gold'), h=paint(p,'shine'), st=paint(p,'steel'), ir=paint(p,'iron'), d='';
    var ink='#584323', light='#f2d89e', steelDark='#39433f', round='stroke-linecap="round" stroke-linejoin="round"';
    if(k==='nine'||k==='sixteen') return tiles(p,k==='nine'?3:4);
    if(k==='jaw'){
      d=shape('M26 16H47V22L40 25V53H66L73 46L77 46L74 64L66 74H34Q26 73 26 65Z M32 27V46H36V27Z',g,ink,1.8,'fill-rule="evenodd" '+round)+
        shape('M28.7 18H43M28.5 39V62Q28.5 69 34.8 70H63L70 61','none',light,1.3,round)+
        rect(24,16,24,7,h,'rx="1.5" stroke="#694925" stroke-width="1"')+shape('M63 56L74 47.8L71.5 60.2L67 65Z',st,steelDark,.8)+
        rect(34.1,49,12,5,g,'rx="1" stroke="#72552d" stroke-width=".6"')+screw(p,34.4,61.6,3.7);
      return grp(d,'transform="rotate(-13 48 48)"');
    }
    if(k==='ruler'){
      d=shape('M8 36H75L86 29H90L84 47L77 52H8Q5 50 7 47Z',st,steelDark,1.5,round)+
        line(10,38.2,74,38.2,'#eeecd5',1.25)+ticks(12,75,39.4,3.07)+line(12,48.3,75,48.3,'#62685d',.7)+
        shape('M76 37.6L86.6 31.7L81.5 45L76 49Z',g,ink,.8)+circ(12,46.6,1.1,'#485047');
      return grp(d,'transform="rotate(-19 48 48)"');
    }
    if(k==='gauge'){
      d=shape('M8 32H87V44H9Z',st,steelDark,1.4)+ticks(13,83,33.8,3.1)+line(10,33,85,33,'#f1e9c9',1)+
        shape('M11 28H24V44H21V61L29 69H25L12 60Z',g,ink,1.3,round)+
        shape('M43 32H60V48H53V59L43 69H39L45 60V47H42Z',g,ink,1.3,round)+
        rect(40,28.5,21,5.5,h,'rx="1.5" stroke="#785c31" stroke-width=".8"')+screw(p,50.7,39.3,3.2)+
        shape('M13.5 46V58L23 65M55 48V57L47 65','none',light,1,round);
      return grp(d,'transform="rotate(-13 48 48)"');
    }
    if(k==='key'){
      var bow='M11 36C7 31 11 24 16 24C16 17 25 14 29 19C36 14 45 20 43 27C48 32 43 41 36 41C30 48 20 46 18 41Q12 43 11 36Z M17 33C16 37 20 39 23 36C22 32 20 31 17 33Z M23 23C19 23 19 28 24 29C28 27 27 23 23 23Z M34 22Q29 23 30 28Q34 32 37 27Q38 22 34 22Z M27 34Q24 39 29 41Q34 39 32 35Q30 32 27 34Z';
      d=shape('M34 32H81Q84 32 84 36V40H80V48H76V44H71V52H66V40H36Z',g,ink,1.6,round)+
        line(38,33.9,80,33.9,light,1.1)+shape('M37 42H83','none','#674d2a',.6)+
        shape(bow,g,ink,1.5,'fill-rule="evenodd" '+round)+
        pathRing(p,40,36.1,1.95,6.6)+pathRing(p,45,36.1,1.6,6.2)+
        shape('M49.5 35.6H58V39H49.5Z M51 35.4V34.5H56.7V35.4 M53.8 36.3V38','none','#735329',.52);
      return grp(d,'transform="translate(-1 8) rotate(28 48 39)"');
    }
    if(k==='rope'){
      d='<ellipse cx="48" cy="48" rx="33" ry="33" fill="none" stroke="#695033" stroke-width="7.5"/>'+
        '<ellipse cx="48" cy="47.7" rx="33" ry="33" fill="none" stroke="'+paint(p,'hemp')+'" stroke-width="6"/>'+
        '<ellipse cx="48" cy="47.5" rx="33" ry="33" fill="none" stroke="#896a44" stroke-width="4.3" stroke-dasharray=".85 2.8" opacity=".8"/>';
      for(var i=0;i<12;i++){
        var a=i*Math.PI/6-Math.PI/2, xx=clampRound(48+33*Math.cos(a)), yy=clampRound(48+33*Math.sin(a));
        d+=grp('<ellipse cx="0" cy=".6" rx="5.6" ry="4.1" fill="#795d3b"/>'+
          '<ellipse cx="-.3" cy="0" rx="5.4" ry="3.9" fill="'+paint(p,'hemp')+'" stroke="#8b6c45" stroke-width=".75"/>'+
          shape('M-3.7 1.1Q-1.6-2.7 1.9-2.4M-.7 2.8Q.9-.5 3.7-1.3','none','#eee1ad',.92,round)+shape('M-3.1 2.3Q-.7-1.5 1.7-2','none','#907347',.7),
          'transform="translate('+xx+' '+yy+') rotate('+clampRound(a*180/Math.PI+81)+')"');
      }
      return d;
    }
    if(k==='rod'){
      d=circ(10.5,46.6,5.5,g,ink,1.2)+circ(10.5,46.6,1.9,'#3a3b32')+
        rect(13,41,43,11,st,'rx="2.4" stroke="#40443c" stroke-width="1.35"')+
        rect(50,43.3,32.4,6.8,st,'rx="1.6" stroke="#444940" stroke-width="1"')+
        line(16,43.1,48,43.1,'#e9ead3',1)+line(54,44.5,80,44.5,'#e1e5d6',.8)+
        rect(45,39.3,11.4,15,g,'rx="2" stroke="#614923" stroke-width="1"')+shape('M47 41V52M49.8 40.3V52.5M52.5 40.3V52.5M54.4 41V52','none','#755a34',.65)+
        circ(83.8,46.5,4.6,g,ink,1.1)+circ(83.8,46.5,1.7,'#43463b');
      return grp(d,'transform="rotate(-22 48 48)"');
    }
    if(k==='diagonal'||k==='rail'){
      var diag=k==='diagonal';
      d=shape('M13 38L17 33H77L83 38V57L78 62H17L13 57Z',g,ink,1.7,round)+
        shape('M17 41L20 37H75L79 40V55L76 58H20L17 55Z','none','#e4c792',.8)+
        circ(22.7,47.5,3.1,'#54432d','#ebc885',1.15)+circ(73.4,47.5,3.1,'#54432d','#ebc885',1.15)+
        (diag?shape('M32 52.3H63V41.5Z','none','#644b2d',1.5,round)+line(32,53.35,63,42.6,'#eed294',.65):shape('M31.8 43H63M31.8 51.8H63M34 43V51.8M60.5 43V51.8','none','#674e2f',1.35,round)+line(33,44.4,62,44.4,'#ecd5a4',.7));
      return grp(d,'transform="rotate('+(diag?-26:-9)+' 48 48)"');
    }
    if(k==='angle'){
      d=circ(48,49.5,29.3,'#56402b','#48321e',1.3)+circ(48,46.5,29,h,ink,1.5);
      for(var j=0;j<40;j++){var r=j*9;d+=line(47.8,19.1,47.8,21.5,j%2?'#8a693b':'#f1d394',.67,'transform="rotate('+r+' 48 46.5)"');}
      return d+circ(48,46.5,23.5,g,'#765c36',1.2)+circ(48,46.5,20.2,'none','#dcc392',.75)+
        shape('M36.7 32.2V57.8H62.9','none','#594329',3,round)+shape('M38.1 32.8V56.5H62.8M38.2 47.7H47.4V56.5','none','#e9cea0',1.65,round)+
        shape('M37.4 46.4H48.7V57.2','none','#77582e',1.05,round);
    }
    return '';
  }
  function pathRing(p,x,y,w,h){return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+paint(p,'gold')+'" stroke="#71542e" stroke-width=".75"/>';}
  function icon(k){
    if(!has(names,k))return '';
    var p=id();
    return '<svg class="ft-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96" preserveAspectRatio="xMidYMid meet" role="img" aria-labelledby="'+p+'-title '+p+'-desc" focusable="false" style="display:block;max-width:100%;max-height:100%"><title id="'+p+'-title">'+names[k]+'</title><desc id="'+p+'-desc">'+iconDescs[k]+'</desc>'+defs(p,false)+art(p,k)+'</svg>';
  }
  function cupboardPanel(p,x,y,w,h,tone){
    return rect(x,y,w,h,paint(p,tone||'wood'),'rx="1.5" stroke="#38271e" stroke-width="2"')+
      rect(x+.7,y+.7,w-1.4,h-1.4,paint(p,'grain'),'rx="1"')+
      shape('M'+(x+2)+' '+(y+h-2)+'V'+(y+2)+'H'+(x+w-2),'none','#c99a65',1,'opacity=".83"')+
      shape('M'+(x+w-1.3)+' '+(y+2.6)+'V'+(y+h-1.3)+'H'+(x+2),'none','#38251a',1.45);
  }
  function woodShape(p,d,tone){
    return shape(d,paint(p,tone||'wood'),'#432d1d',1.7,'stroke-linejoin="round"')+shape(d,paint(p,'grain'));
  }
  function panelMould(p,x,y,w,h){
    return rect(x,y,w,h,'none','stroke="#4a301f" stroke-width="8" stroke-linejoin="round"')+
      rect(x+.9,y+1,w-1.8,h-1.8,'none','stroke="#b27c48" stroke-width="1.25"')+
      rect(x+3.4,y+3.4,w-6.8,h-6.8,'none','stroke="#643d24" stroke-width="1.2"')+
      shape('M'+(x+4.8)+' '+(y+h-4.8)+'H'+(x+w-4.8)+'V'+(y+4.8),'none','#d5a570',.92,'opacity=".65"');
  }
  function fabric(p,d){
    return shape(d,paint(p,'felt'),'#1e2b24',1.7)+shape(d,paint(p,'weave'))+shape(d,'none','#a4956e',.9,'opacity=".56" stroke-dasharray="3 3"');
  }
  function ground(p,cx,cy,rx,ry){
    return '<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+rx+'" ry="'+ry+'" fill="#241711" opacity=".46" filter="'+paint(p,'shadow')+'"/>';
  }
  function stage(p,wall){
    var s=rect(0,0,640,336,paint(p,wall?'wall':'bench'));
    if(wall){
      s+=shape('M-10 78Q65 64 122 73T227 69M368 19Q386 37 410 35T462 53M522 201Q555 206 574 218T649 225','none','#dcc49e',1.1,'opacity=".4"')+
        shape('M-2 194Q31 192 64 205T139 211M482 110Q532 109 555 116T630 114','none','#7e674e',.8,'opacity=".4"');
    }else{
      s+=rect(0,0,640,336,paint(p,'grain'))+
        shape('M0 56Q171 57 321 55L640 56M0 182Q255 180 422 184L640 181M0 305L640 307','none','#3d2c20',2,'opacity=".66"')+
        shape('M0 58Q171 59 321 57L640 58M0 184Q255 182 422 186L640 183M0 307L640 309','none','#b3895c',1,'opacity=".55"');
    }
    return s+rect(0,0,640,336,paint(p,'vign'));
  }
  function escutcheon(p,x,y,scale,hasKeyhole){
    var b=shape('M-16 -10Q-8 -10 -6 -16Q0 -20 6 -16Q8 -10 16 -10L13 -3L15 9Q8 10 5 15Q0 19 -5 15Q-8 10 -15 9L-13 -2Z',paint(p,'gold'),'#563c24',1.1)+
      shape('M-10 -7Q-5 -9 -3 -12M3 -12Q6 -8 10 -7','none','#efd49d',.8)+pins(p,[[-10,.3],[10,.3]],1.3,false);
    if(hasKeyhole)b+=shape('M-2.8 -3A3 3 0 1 1 2.8 -3L4.1 5.2H-4.1Z','#332419','#a78452',.8);
    return grp(b,'transform="translate('+x+' '+y+') scale('+scale+')"');
  }
  function knob(p,x,y,sc){
    var b=circ(0,.4,10.5,paint(p,'gold'),'#614726',1.3)+circ(0,0,7.6,paint(p,'shine'),'#9c7d4a',.9)+
      circ(.3,-.05,4.1,paint(p,'gold'),'#644e2c',.85)+shape('M-8.8 1.8Q-12 8.5 -6 15.2Q.5 21.3 7 15.1Q12.4 8.8 8.2 1.9','none','#574325',3.3,'stroke-linecap="round"')+
      shape('M-8.9 1.2Q-12 8 -6 14.4Q.5 20.5 6.7 14.2Q12 8.2 8 1.3','none',paint(p,'gold'),2.1,'stroke-linecap="round"');
    return grp(b,'transform="translate('+x+' '+y+') scale('+sc+')"');
  }
  function corner(p,x,y,sx,sy,sc,steel){
    return grp(shape('M0 0H27L23 3H8L5.2 6V21L1 26Z',paint(p,steel?'steel':'gold'),steel?'#484941':'#664a2a',.9)+
      shape('M2 19V2H20','none',steel?'#d4d7c6':'#ead09b',.65)+pins(p,[[4,4],[17,2.1],[2,16]],.85,steel),
      'transform="translate('+x+' '+y+') scale('+((sx||1)*sc)+' '+((sy||1)*sc)+')"');
  }
  function dropHandle(p,x,y,sc,black){
    var col=paint(p,black?'iron':'gold'), sh=black?'#302e27':'#5f4328', hi=black?'#a29e89':'#ead09d';
    var b=escutcheon(p,-25,0,.52,false)+escutcheon(p,25,0,.52,false)+
      shape('M-25 0Q-26 7 -24 13Q-21 17 -16 17H16Q23 17 25 12L25 0','none',sh,5.6,'stroke-linecap="round"')+
      shape('M-25 -1Q-26 6 -24 12Q-21 16 -16 16H16Q23 16 25 11L25 -1','none',col,3.8,'stroke-linecap="round"')+
      shape('M-20 14.1Q-19 15.2 -15 15.3H13','none',hi,.75)+circ(-25,-1,2.3,col,sh,.65)+circ(25,-1,2.3,col,sh,.65);
    return grp(b,'transform="translate('+x+' '+y+') scale('+sc+')"');
  }
  function hinge(p,x,y,w){
    var q=paint(p,'gold'), b=rect(0,0,w,9.3,q,'rx="1.3" stroke="#634a2e" stroke-width=".8"')+
      rect(w*.14,-2,w*.72,3.8,q,'rx="1.4" stroke="#6e512f" stroke-width=".7"')+
      pins(p,[[w*.18,5.9],[w*.82,5.9]],1.1,false);
    for(var i=1;i<4;i++) b+=line(w*(.14+.72*i/4),-1.8,w*(.14+.72*i/4),1.2,'#674d2f',.73);
    return grp(b,'transform="translate('+x+' '+y+')"');
  }
  function openLabel(k){return has(verbs,k)?verbs[k]:'';}
  function actionLabel(action,k){if(action==='open')return openLabel(k);if(action==='take'&&has(names,k))return 'Πάρε: '+names[k];return '';}
  function hitOpen(k,content,bounds){
    var x=bounds[0],y=bounds[1],w=bounds[2],h=bounds[3];
    return '<g class="ft-hit" role="button" tabindex="0" focusable="true" data-open="'+k+'" aria-label="'+openLabel(k)+'"><title>'+openLabel(k)+'</title>'+
      rect(x,y,w,h,'transparent','pointer-events="all"')+grp(content,'pointer-events="none"')+
      rect(x+3,y+3,w-6,h-6,'none','rx="6" class="ft-hi" pointer-events="none"')+'</g>';
  }
  function itemList(k,opts){
    var a=Array.isArray(opts.items)?opts.items:defaultItems[k], clean=[];
    a.forEach(function(v){var q=typeof v==='string'?v:(v&&typeof v==='object'?(typeof v.id==='string'?v.id:v.item):null);if(has(names,q)&&clean.indexOf(q)<0)clean.push(q);});
    return clean;
  }
  function placed(p,k,cx,cy,size){
    var xx=clampRound(cx-size/2), yy=clampRound(cy-size/2), sc=clampRound(size/96*100)/100;
    return '<g class="ft-hit" role="button" tabindex="0" focusable="true" data-take="'+k+'" aria-label="'+actionLabel('take',k)+'" transform="translate('+xx+' '+yy+')"><title>'+actionLabel('take',k)+'</title>'+
      rect(0,0,size,size,'transparent','rx="9" pointer-events="all"')+
      grp(art(p,k),'transform="scale('+sc+')" pointer-events="none" filter="'+paint(p,'objectshadow')+'"')+
      rect(1.7,1.7,size-3.4,size-3.4,'none','rx="8" class="ft-hi" pointer-events="none"')+'</g>';
  }
  function contents(p,k,items,zone,preferred){
    if(!items.length)return '';
    var x=zone[0],y=zone[1],w=zone[2],h=zone[3], defaults=defaultItems[k], fixed=defaults.length&&items.every(function(t){return defaults.indexOf(t)!==-1;});
    var slots=(fixed?defaults:items), n=slots.length;
    var cols=Math.min(n,n<=3?n:Math.min(5,Math.ceil(Math.sqrt(n*w/h))));var rows=Math.ceil(n/cols);
    var max=preferred||Math.min(w,h), size=Math.min(max,w/cols*.93,h/rows*.99), out='';
    items.forEach(function(t){var j=slots.indexOf(t), col=j%cols,row=Math.floor(j/cols),cx=x+(col+.5)*w/cols,cy=y+(row+.5)*h/rows;out+=placed(p,t,cx,cy,size);});return grp(out,'class="ft-things"');
  }
  function style(p){
    return '<style>'+
      '#'+p+' .ft-hit{cursor:pointer;outline:none;-webkit-tap-highlight-color:transparent;}#'+p+' .ft-hi{stroke:#fff0bf;stroke-width:2.7;opacity:0;stroke-dasharray:6 4;transition:opacity .15s;}'+
      '#'+p+' .ft-hit:focus-visible .ft-hi{opacity:1;}@media (hover:hover){#'+p+' .ft-hit:hover .ft-hi{opacity:.68;}}'+
      '#'+p+'.ft-opening .ft-back{animation:'+p+'rise .52s cubic-bezier(.15,.64,.31,1) both;}'+
      '#'+p+'.ft-opening .ft-ghost{animation:'+p+'fold .30s cubic-bezier(.42,0,.74,.66) both;}'+
      '#'+p+'.ft-opening .ft-things{animation:'+p+'see .48s ease both;}'+
      '#'+p+'.ft-opening .ft-drawfront{animation:'+p+'draw .48s cubic-bezier(.16,.76,.32,1) both;}'+
      '#'+p+'.ft-opening .ft-drawtray{animation:'+p+'tray .48s cubic-bezier(.18,.75,.32,1) both;}'+
      '#'+p+'.ft-opening .ft-doorback{animation:'+p+'spread .51s cubic-bezier(.18,.75,.32,1) both;}'+
      '#'+p+'.ft-opening .ft-pageghost{animation:'+p+'flip .31s cubic-bezier(.42,0,.72,.68) both;}'+
      '#'+p+'.ft-opening .ft-latch{animation:'+p+'lift .44s cubic-bezier(.16,.75,.32,1) both;}'+
      '#'+p+'.ft-opening .ft-book{animation:'+p+'movebook .48s cubic-bezier(.22,.74,.34,1) both;}'+
      '@keyframes '+p+'rise{0%,20%{transform:scaleY(.018);}100%{transform:scaleY(1);}}'+
      '@keyframes '+p+'fold{0%{transform:scaleY(1);opacity:1;}96%{opacity:1;}100%{transform:scaleY(.018);opacity:0;}}'+
      '@keyframes '+p+'see{0%,22%{opacity:0;}90%,100%{opacity:1;}}'+
      '@keyframes '+p+'draw{from{transform:translateY(-85px);}to{transform:translateY(0);}}'+
      '@keyframes '+p+'tray{from{transform:scaleY(.02);}to{transform:scaleY(1);}}'+
      '@keyframes '+p+'spread{0%,23%{transform:scaleX(.018);}100%{transform:scaleX(1);}}'+
      '@keyframes '+p+'flip{0%{transform:scaleX(1);opacity:1;}96%{opacity:1;}100%{transform:scaleX(.018);opacity:0;}}'+
      '@keyframes '+p+'lift{from{transform:rotate(62deg);}to{transform:rotate(0);}}'+
      '@keyframes '+p+'movebook{from{transform:translateX(-104px);}to{transform:translateX(0);}}'+
      '@media(prefers-reduced-motion:reduce){#'+p+' *{animation:none!important;transition:none!important;}#'+p+' .ft-ghost,#'+p+' .ft-pageghost{display:none!important;}}'+
      '</style>';
  }
  function desk(p,k,open,items,anim){
    var a=ground(p,318,289,240,12);
    a+=cupboardPanel(p,64,69,512,164,'wood')+
      cupboardPanel(p,54,71,20,186,'wood')+cupboardPanel(p,566,71,20,186,'wood')+
      woodShape(p,'M45 67L77 46H560L595 65L589 77H50Z','lightWood')+
      woodShape(p,'M42 70H596L591 83H49Z','wood')+line(52,80.8,588,80.8,'#b48655',1.2)+
      cupboardPanel(p,83,91,474,130,'wood')+
      panelMould(p,94,105,451,111)+rect(100,109,435,102,'#2d2018','rx="1"')+
      shape('M104 116H532V207H104Z','#2e2921')+
      line(82,226,557,226,'#c79864',1.1)+line(75,230,565,230,'#3f2a1c',3.3);
    function front(y){
      return cupboardPanel(p,95,y,450,69,'lightWood')+
        panelMould(p,105,y+8.5,430,51)+
        shape('M119 '+(y+48)+'Q180 '+(y+52)+' 231 '+(y+45)+'M395 '+(y+17)+'Q458 '+(y+12)+' 508 '+(y+19),'none','#d0a474',.78,'opacity=".72"')+
        dropHandle(p,320,y+30,1.15,false)+
        pins(p,[[109,y+12.3],[531.4,y+12.3],[110,y+56],[531,y+56]],1.4,false);
    }
    if(!open)return a+hitOpen(k,front(133),[95,131,450,72]);
    var tray=woodShape(p,'M125 120H514L551 231H89Z','lightWood')+
      fabric(p,'M138 130H501L529 220H110Z')+
      woodShape(p,'M124 119L139 126L110 221L91 231Z','wood')+
      woodShape(p,'M503 126L515 117L550 231L531 220Z','wood')+
      line(143,132,498,132,'#565641',2.4)+line(112,218,528,218,'#aa8e65',1.1);
    return a+grp(tray,'class="ft-drawtray" style="transform-origin:320px 124px"')+
      contents(p,k,items,[139,122,362,105],105)+
      grp(front(218),'class="ft-drawfront"');
  }
  function lockHasp(p,x,y,sc,padlock){
    var ir=paint(p,'iron'), g=paint(p,'gold'), h=paint(p,'shine');
    var a=shape('M-16 -23Q-16 -26 -12 -26H12Q16 -26 16 -22V-10H-16Z',ir,'#302b23',1.1)+
      pins(p,[[-10.8,-19.7],[10.8,-19.7]],1.6,true)+rect(-5,-17,10,28,ir,'rx="3" stroke="#382f25" stroke-width="1"')+
      rect(-3,4,6,5,'#26251f','rx="1"')+line(-2.6,-14,-2.5,-1,'#aaa490',.8);
    if(padlock){
      a+=shape('M-6.9 13.5V6Q-6.9 -2.4 0 -2.4Q6.9 -2.4 6.9 6V13.5','none','#604a30',4.4,'stroke-linecap="round"')+
        shape('M-6.9 12.8V5.8Q-6.9 -2.5 0 -2.5Q6.9 -2.5 6.9 5.8V12.8','none',h,2.7,'stroke-linecap="round"')+
        shape('M-11 11H11Q13 11 13 14V21Q12.4 30 .5 32Q-11 30 -12.6 21V14Q-12.6 11 -11 11Z',g,'#614327',1.3)+
        shape('M-9.4 13H9.4M-10.5 16V21.7Q-8 27.1 -3 28.5','none','#e5c081',.9)+
        shape('M-2.2 19.2A2.4 2.4 0 1 1 2.2 19.2L3.2 24H-3.1Z','#46351f');
    }
    return grp(a,'transform="translate('+x+' '+y+') scale('+sc+')"');
  }
  function caseArt(p,k,open,items,anim){
    var tools=k==='chestTools', g=paint(p,'gold'), strap=paint(p,tools?'gold':'iron'), trim=tools?'#785a38':'#37342d';
    var x=tools?75:88,w=tools?490:464,bottom=tools?277:291,frontTop=211,mid=x+w/2;
    var l1=x+85,l2=x+w-96;
    var outlines=ground(p,320,bottom+3,w*.51,14)+
      woodShape(p,'M'+(x+10)+' 145H'+(x+w-11)+'L'+(x+w+7)+' 212L'+(x+w+2)+' '+bottom+'L'+(x+w-12)+' '+(bottom+6)+'H'+(x+12)+'L'+(x-4)+' '+(bottom-3)+'L'+(x-8)+' 213Z',tools?'lightWood':'wood')+
      cupboardPanel(p,x-5,frontTop,w+8,bottom-frontTop,'wood')+
      shape('M'+(x+1)+' '+(bottom-8)+'Q'+(x+130)+' '+(bottom-12)+' '+(x+209)+' '+(bottom-9)+'T'+(x+w-2)+' '+(bottom-8),'none','#492f1e',1.4)+
      rect(x-6,bottom-4,w+10,7,paint(p,'wood'),'stroke="#3c291e" stroke-width="1.25"')+
      line(x-4,bottom-2,x+w+1,bottom-2,'#b08049',.9);
    function bands(top){
      var r='';
      [l1,l2].forEach(function(px){
        if(top){
          r+=shape('M'+px+' 138H'+(px+13)+'L'+(px+11)+' 209H'+(px-5)+'Z',strap,trim,1)+
            line(px+2.6,141,px-2.6,207,tools?'#e1c38a':'#9e9988',.85)+pins(p,[[px+6,150],[px+3,197]],1.65,!tools);
        }else{
          r+=rect(px-4,212,15,bottom-213,strap,'stroke="'+trim+'" stroke-width=".9"')+
            line(px-2,214,px-2,bottom-3,tools?'#d9b67a':'#8c897b',.85)+pins(p,[[px+3.6,218.8],[px+3.6,bottom-9]],1.65,!tools);
        }
      });return r;
    }
    outlines+=bands(false)+corner(p,x-4,bottom-3,1,-1,.89,!tools)+corner(p,x+w+2,bottom-3,-1,-1,.89,!tools);
    if(tools)outlines+=dropHandle(p,mid,244,.82,true);
    else outlines+=shape('M'+(mid-19)+' 219Q'+mid+' 211 '+(mid+19)+' 219V249Q'+mid+' 261 '+(mid-19)+' 249Z',paint(p,'iron'),'#302a23',1.5)+pins(p,[[mid-12,225],[mid+12,225]],2.3,true);
    var top=woodShape(p,'M'+(x+17)+' 134H'+(x+w-16)+'L'+(x+w+5)+' 200L'+(x+w+1)+' 211H'+(x-7)+'L'+(x-9)+' 202Z',tools?'lightWood':'wood')+
      bands(true)+shape('M'+(x+17)+' 138H'+(x+w-15)+'M'+(x-5)+' 202H'+(x+w-1),'none','#ce9c62',1.3)+
      shape('M'+(x-5)+' 208H'+(x+w+2),'none','#4a3121',2.2);
    if(tools){
      top+=grp(dropHandle(p,mid,161,.84,true),'transform="rotate(180 '+mid+' 162)"')+
        lockHasp(p,x+36,207,.53,false)+lockHasp(p,x+w-35,207,.53,false);
    }else top+=lockHasp(p,mid,211,.88,true);
    if(!open)return outlines+hitOpen(k,top,[x-9,131,w+18,tools?88:113]);
    var bx=x+17,bw=w-33,high=tools?48:32,hingeY=139;
    var back=cupboardPanel(p,bx,high,bw,hingeY-high,'wood')+
      panelMould(p,bx+10,high+9,bw-20,hingeY-high-17)+
      fabric(p,'M'+(bx+21)+' '+(high+17)+'H'+(bx+bw-21)+'V'+(hingeY-19)+'H'+(bx+21)+'Z')+
      hinge(p,bx+42,hingeY-5,28)+hinge(p,bx+bw-70,hingeY-5,28);
    if(!tools)back+=hinge(p,mid-13,hingeY-5,26);
    var well=woodShape(p,'M'+(x+16)+' 137H'+(x+w-17)+'L'+(x+w+4)+' 210H'+(x-6)+'Z','lightWood')+
      fabric(p,'M'+(x+26)+' 146H'+(x+w-26)+'L'+(x+w-10)+' 201H'+(x+7)+'Z')+
      line(x+24,145,x+w-25,145,'#262920',2.5)+
      shape('M'+(x-3)+' 208H'+(x+w+1),'none','#ce995e',1.4);
    // The recess and inside of the raised lid form one visible tool bay.
    // Place items *after* the front edge; a long caliper or a tile cassette
    // can rest on the lip without disappearing below a masked polygon.
    var itemY=tools?104:96,itemH=tools?111:119;
    return outlines+grp(back,'class="ft-back" style="transform-origin:320px '+hingeY+'px"')+well+
      contents(p,k,items,[x+41,itemY,w-82,itemH],tools?108:119)+
      (anim?grp(top,'class="ft-ghost" aria-hidden="true" pointer-events="none" style="transform-origin:320px 138px"'):'');
  }
  function leather(p,d){return shape(d,paint(p,'leather'),'#38241d',2.2,'stroke-linejoin="round"')+shape(d,paint(p,'leathgrain'));}
  function page(p,d){return shape(d,paint(p,'paper'),'#94744f',1.25,'stroke-linejoin="round"');}
  function flourish(p,x,y,sx,sy){
    return grp(shape('M1 22Q1 8 8 7Q5 11 8 14Q13 8 9 5Q17 5 23 0M3 19Q1.5 11 5.4 8M12 5Q17 4.5 22 1','none','#c99d66',.85,'stroke-linecap="round"')+
      circ(9.4,8.5,1.15,'#cb9f68'),
      'transform="translate('+x+' '+y+') scale('+sx+' '+sy+')"');
  }
  function ruled(x,y,w,n,spacing){
    var d='';for(var i=0;i<n;i++)d+=line(x,y+i*spacing,x+w,y+i*spacing,'#75837a',.6,'opacity=".62"');
    return d;
  }
  function folio(p,k,open,items,anim){
    var book=k==='ledger',spine=314, coverX=315, coverW=249, yy=56, bottom=279;
    var cover=leather(p,'M315 64Q315 57 322 57H551Q562 57 562 67L561 270Q561 278 551 278H320Q315 277 315 272Z')+
      rect(325,66,227,202,'none','rx="7" stroke="#351f1a" stroke-width="2.2"')+
      rect(328,69,221,196,'none','rx="5.6" stroke="#bd915f" stroke-width="1"')+
      rect(332,74,213,186,'none','rx="4" stroke="#4d2d23" stroke-width="1.25"')+
      shape('M322 61V272M324 64V269','none','#d2a27a',.8,'opacity=".72"')+
      flourish(p,336,78,1,1)+flourish(p,541,78,-1,1)+flourish(p,336,255,1,-1)+flourish(p,541,255,-1,-1);
    if(book){
      cover+=rect(350,114,176,64,'none','rx="2.6" stroke="#bb905e" stroke-width="1.25"')+
        rect(353.6,117.6,168.8,56.8,'none','rx="1.8" stroke="#b18655" stroke-width=".62"')+
        shape('M405 148H424M452 148H471M435 142L441 148L435 154L429 148Z','none','#c19869',1.25)+
        corner(p,553,64,-1,1,.86,false)+corner(p,553,269,-1,-1,.86,false)+
        shape('M323 68V267M327 68V267','none','#4e3026',1.2);
    }else{
      cover+=shape('M323 64Q396 95 474 153Q489 162 498 162L554 162','none','#4f3026',2)+
        shape('M323 67Q396 98 474 156Q489 165 498 165L552 165','none','#bd8b64',.8,'stroke-dasharray="3.3 2.4"')+
        leather(p,'M556 148H508Q499 148 496 157Q493 166 503 171H556Z')+
        shape('M551 151H509Q501 151 499 157Q497 164 505 168H551','none','#ba8d64',.7,'stroke-dasharray="2.6 2.3"')+
        circ(510,159.4,5.1,paint(p,'gold'),'#5e422c',1)+circ(510,159.4,2.1,paint(p,'shine'));
    }
    var spread=leather(p,'M317 64Q322 55 331 55H552Q564 55 564 67V272Q564 279 552 279H319L314 273Z')+
      page(p,'M320 66Q342 62 370 65L552 67V270L351 271Q330 271 318 274Z');
    var left=leather(p,'M314 64Q308 55 299 55H80Q68 55 67 66V272Q68 279 79 279H310L316 273Z')+
      page(p,'M309 68Q287 61 264 65L80 67V270L279 271Q295 271 311 275Z');
    if(book){
      spread+=shape('M327 72Q334 69 355 71M328 263Q340 258 364 260','none','#b59c76',.8)+
        ruled(344,99,188,12,11.3)+line(370,88,370,240,'#ab7567',.8,'opacity=".62"')+
        line(490,88,490,240,'#78837a',.6,'opacity=".57"')+
        shape('M351 84H525M351 86.8H525','none','#8f7857',.8)+
        shape('M381 116Q396 114 410 116M389 138H422M380 184H396M380 207H409M499 116H519M499 161H512','none','#655b47',.8,'stroke-linecap="round" opacity=".58"');
      left+=ruled(99,99,188,12,11.3)+line(126,88,126,240,'#ab7567',.8,'opacity=".62"')+
        shape('M103 84H282M103 86.8H282','none','#8f7857',.8)+
        shape('M145 161V115L216 161Z M145 153H153V161','none','#655b47',1.15,'stroke-linejoin="round"')+
        shape('M149 177H180M150 188Q171 186 200 188M149 210H177M149 221H168','none','#655b47',.8,'stroke-linecap="round" opacity=".58"');
    }else{
      spread+=leather(p,'M324 187Q400 175 551 165V266H323Z')+
        shape('M328 191Q400 180 547 170V261','none','#d2a477',.9,'stroke-dasharray="3 2.4"')+
        shape('M327 187Q400 176 549 166','none','#ab7957',1)+
        corner(p,547,262,-1,-1,.61,false);
      left+=leather(p,'M79 168Q153 188 306 191V266H79Z')+
        shape('M83 171Q153 192 302 194M83 177V261H301','none','#ca9b70',.9,'stroke-dasharray="3 2.4"')+
        shape('M108 112Q153 100 195 104M112 115Q161 105 205 109','none','#b59c74',.8,'opacity=".72"');
    }
    var edge=shape('M308 67Q313 60 318 69V274Q314 270 310 274Z',book?'#80664c':'#6d4a39')+
      line(315,72,315,269,'#b49773',.9)+line(312.7,70,312.7,268,'#513a2c',1.05);
    if(!open)return grp(ground(p,441,281,137,9)+
      rect(319,63,246,217,book?'#9c7d58':'#4e3327','rx="7" stroke="#483122" stroke-width="1.4"')+
      (book?shape('M324 275H551M326 277H549','none','#dbc497',.7):'')+
      hitOpen(k,cover,[314,56,251,224]),'transform="translate(-104 0)"');
    var overlay=anim?grp(cover,'class="ft-pageghost" aria-hidden="true" pointer-events="none" style="transform-origin:314px 165px"'):'';
    return grp(ground(p,319,279,250,10)+spread+
      grp(left,'class="ft-doorback" style="transform-origin:314px 167px"')+edge+
      contents(p,k,items,book?[107,90,423,152]:[349,97,170,146],book?95:137)+overlay,'class="ft-book"');
  }
  function cabinet(p,k,open,items,anim){
    var door=cupboardPanel(p,203,62,220,207,'wood')+
      panelMould(p,227,82,173,165)+
      cupboardPanel(p,235,90,157,150,'lightWood')+
      panelMould(p,239,94,148,141)+knob(p,218.5,168,.69)+
      rect(418,76,6,25,paint(p,'gold'),'rx="2" stroke="#6b4c29" stroke-width=".6"')+
      rect(418,228,6,25,paint(p,'gold'),'rx="2" stroke="#6b4c29" stroke-width=".6"');
    var box=ground(p,321,288,143,12)+
      cupboardPanel(p,177,44,274,242,'wood')+
      woodShape(p,'M168 45L178 34H453L463 44L457 55H174Z','lightWood')+
      woodShape(p,'M166 45H464L458 51H172Z','wood')+
      cupboardPanel(p,178,53,21,222,'lightWood')+cupboardPanel(p,429,53,19,222,'lightWood')+
      rect(197,57,231,218,'#32271e','stroke="#745535" stroke-width="2"')+
      woodShape(p,'M171 274H456L461 283L451 291H180L171 285Z','lightWood')+
      line(177,279,454,279,'#be915e',1)+cupboardPanel(p,185,288,17,9,'wood')+cupboardPanel(p,427,288,17,9,'wood');
    if(!open)return box+hitOpen(k,door,[201,60,225,212]);
    var interior=cupboardPanel(p,202,62,222,207,'wood')+
      fabric(p,'M216 71H411V259H216Z')+
      woodShape(p,'M212 161H411L418 168H205Z','lightWood')+
      rect(205,167,213,5,paint(p,'wood'),'stroke="#4a3223" stroke-width=".85"')+
      line(206,168.3,417,168.3,'#c79862',.75)+
      woodShape(p,'M213 254H413L421 266H205Z','lightWood');
    var foldedDoor=woodShape(p,'M427 61L545 78V251L427 270Z','wood')+
      woodShape(p,'M436 71L533 84V244L436 258Z','lightWood')+
      shape('M444 81L525 91V236L444 247Z','none','#543821',3.3)+
      shape('M446 83L523 93V235L446 245Z','none','#c69661',.85)+
      knob(p,526.3,164,.48)+pins(p,[[431,83],[431,245]],1.7,false);
    return box+interior+grp(foldedDoor,'class="ft-doorback" style="transform-origin:427px 170px"')+
      contents(p,k,items,[215,87,195,166],117)+
      (anim?grp(door,'class="ft-pageghost" aria-hidden="true" pointer-events="none" style="transform-origin:424px 165px"'):'');
  }
  function rack(p,k,open,items){
    var plank=ground(p,320,242,219,11)+
      woodShape(p,'M92 79H547L564 92V219L547 235H94L77 219V94Z','wood')+
      shape('M96 85H544L556 95V215L545 227H97L85 215V97Z','none','#c99a65',1.1)+
      shape('M102 95H538M104 218H536','none','#4c3221',1.85)+pins(p,[[99,99],[541,99],[100,211],[541,211]],3,true);
    function hook(x,front){
      var d=front?shape('M-11 0Q-10 15 -2 17Q4 19 10 10Q12 6 13 1','none','#403b2e',6.9,'stroke-linecap="round"')+
        shape('M-11 -1Q-10 13.8 -2 15.8Q4 17.5 9.3 9Q11.4 5 12.5 .2','none',paint(p,'gold'),4.5,'stroke-linecap="round"'):
        shape('M-12 -20Q-11 -27 -3 -28H4Q10 -26 10 -20V7Q10 14 2 17H-5L-12 9Z',paint(p,'iron'),'#312c23',1.4)+
        pins(p,[[-1,-21],[-2,11]],2.1,true);
      return grp(d,'pointer-events="none" transform="translate('+x+' 169)"');
    }
    var hardware=hook(188,false)+hook(444,false);
    var brace=grp(art(p,'rod'),'transform="translate(103 169) scale(4.4) translate(0 -46.6) rotate(22 48 48)" filter="'+paint(p,'objectshadow')+'" pointer-events="none"');
    var takes='';
    if(items.indexOf('rod')>=0){
      takes=open?('<g class="ft-hit ft-things" role="button" tabindex="0" focusable="true" data-take="rod" aria-label="'+actionLabel('take','rod')+'"><title>'+actionLabel('take','rod')+'</title>'+
        rect(126,127,374,83,'transparent','pointer-events="all"')+brace+rect(126,127,374,83,'none','rx="6" class="ft-hi" pointer-events="none"')+'</g>'):brace;
    }
    var stop=shape('M316 107Q320 98 332 100L393 109Q405 110 405 117Q404 124 395 124L331 118Q317 119 316 107Z',paint(p,'gold'),'#594328',1.8)+
      shape('M326 103L392 112Q398 113 400 115','none','#edce91',1.1)+
      circ(394,116.3,1.9,'#694d2e','#d1ad71',.8)+screw(p,324.5,109.5,5.1,true);
    var bracketBack=escutcheon(p,324.5,110,.78,false);
    var stopLeft=grp(stop,'transform="rotate(62 324.5 109.5)"');
    if(!open)return plank+hardware+takes+hook(188,true)+hook(444,true)+bracketBack+
      hitOpen(k,stopLeft,[306,95,85,105]);
    var others=items.filter(function(q){return q!=='rod';});
    return plank+hardware+takes+hook(188,true)+hook(444,true)+bracketBack+
      grp(stop,'class="ft-latch" pointer-events="none" style="transform-origin:324.5px 109.5px"')+
      contents(p,k,others,[137,190,360,87],80);
  }
  function container(k,options){
    if(!has(furniture,k))return '';
    var o=options&&typeof options==='object'?options:{}, p=id(), open=o.open===true, items=itemList(k,o);
    var anim=open&&(o.animate===undefined?last[k]===false:o.animate===true);
    last[k]=open;
    var artboard;
    if(k==='desk')artboard=desk(p,k,open,items,anim);
    else if(k==='chest'||k==='chestTools')artboard=caseArt(p,k,open,items,anim);
    else if(k==='folio'||k==='ledger')artboard=folio(p,k,open,items,anim);
    else if(k==='cabinet')artboard=cabinet(p,k,open,items,anim);
    else artboard=rack(p,k,open,items,anim);
    var summary=open?(items.length?'Περιεχόμενα: '+items.map(function(t){return names[t];}).join(', ')+'.':(k==='ledger'?'Το βιβλίο είναι ανοιχτό στις σελίδες με τις γραμμώσεις και το σχεδιάγραμμα.':'Δεν απομένει αντικείμενο για συλλογή.')):openLabel(k)+'.';
    return '<svg xmlns="http://www.w3.org/2000/svg" id="'+p+'" class="ft-container'+(anim?' ft-opening':'')+'" data-fitting="'+k+'" viewBox="0 0 640 336" width="100%" preserveAspectRatio="xMidYMid meet" role="group" aria-labelledby="'+p+'-title" aria-describedby="'+p+'-desc" style="display:block;width:100%;height:auto;max-width:100%;touch-action:manipulation;user-select:none"><title id="'+p+'-title">'+furniture[k]+'</title><desc id="'+p+'-desc">'+summary+'</desc>'+defs(p,true)+style(p)+stage(p,k==='rack'||k==='cabinet')+artboard+'</svg>';
  }
  return Object.freeze({icon:icon,container:container,actionLabel:actionLabel,items:names,containers:furniture});
});
