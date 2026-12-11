(()=>{
'use strict';
const $=id=>document.getElementById(id),G=Game,D=Content,I=D.ico,esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
for(const i of document.querySelectorAll('[data-ico]'))i.innerHTML=I(i.dataset.ico);
const articon=id=>window.Fittings?Fittings.icon(id):I('gear');
const press=(op,t,cls='secondary',v='')=>'<button type="button" class="'+cls+'" data-op="'+op+'" data-v="'+v+'">'+t+'</button>';
const picture=(room,n)=>'assets/'+room+'-'+(n?'b':'a')+'.webp';
let s=G.fresh(),active=false,site='',sel='',combine='',tileSel=null,controller=null,artKey='',lastMsg='',lastFocus='',popName='',booktab='rules',itemRot=0,timer,audioCtx,swing=false,saveOK=true,pendingResume='';
try{const q=JSON.parse(localStorage.getItem(G.key));if(q?.version===2&&G.rooms.includes(q.room)&&Array.isArray(q.inventory)&&Array.isArray(q.pins)&&q.dial&&q.doorSlots){s=Object.assign(G.fresh(),q);pendingResume=D.details[q.lastStation]?q.lastStation:'';}}catch{}
function persist(){try{s.lastStation=site;localStorage.setItem(G.key,JSON.stringify(s));saveOK=true;}catch{saveOK=false}}
function tone(id){if(!s.sound||!id||id==='soft')return;try{audioCtx||=new (window.AudioContext||window.webkitAudioContext)();audioCtx.resume().catch(()=>{});const osc=audioCtx.createOscillator(),gain=audioCtx.createGain(),t=audioCtx.currentTime;osc.type='sine';osc.frequency.setValueAtTime(id==='unlock'?410:id==='pickup'?620:240,t);osc.frequency.exponentialRampToValueAtTime(id==='unlock'?820:id==='pickup'?830:160,t+.14);gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.045,t+.015);gain.gain.exponentialRampToValueAtTime(.0001,t+.21);osc.connect(gain);gain.connect(audioCtx.destination);osc.start(t);osc.stop(t+.22);}catch{}}
function toast(msg){if(!msg)return;clearTimeout(timer);$('toast').textContent=msg;$('toast').classList.add('on');timer=setTimeout(()=>$('toast').classList.remove('on'),3600)}
function tell(msg){if(!msg)return;if(site&&$('modal').open===false){lastMsg=msg;$('feedback').textContent=msg;}else toast(msg)}
function act(a){const r=G.apply(s,a);if(r.ok){s=r.s;persist();tone(r.fx)}if(r.m)tell(r.m);return r.ok}
function destroyArt(){if(controller){controller.destroy();controller=null}artKey=''}
function clearLocal(){sel='';combine='';tileSel=null;lastMsg=''}
const have=id=>s.inventory.includes(id),available=id=>have(id)&&!s.used.includes(id),mounted=slot=>!!s.mounted[slot];
function cover(){active=false;$('cover').hidden=false;$('play').hidden=true;$('begin').textContent=s.started?(s.done.door?'Επιστροφή στο εργαστήριο':'Συνέχισε την εξερεύνηση'):'Μπες στο εργαστήριο';$('continueNote').textContent=s.started?'Η πρόοδός σου έχει κρατηθεί σε αυτή τη συσκευή.':''}
function bag(){const ids=s.inventory.filter(id=>!s.used.includes(id));if(!ids.includes(sel))sel='';$('bagCount').textContent=ids.length===1?'1 διαθέσιμο':ids.length+' διαθέσιμα';$('bag').innerHTML=ids.length?ids.map(id=>'<button class="bagitem '+(sel===id?'active':'')+'" draggable="true" aria-label="'+G.items[id][0]+'" data-item="'+id+'" aria-pressed="'+(sel===id)+'" title="'+G.items[id][0]+'">'+articon(id)+'<small>'+G.items[id][0]+'</small></button>').join(''):'<span class="bagempty">'+(s.done.door?'Τα ευρήματά σου βρίσκονται στους γρίφους που έλυσες.':s.inventory.length?'Όλα τα ευρήματα χρησιμοποιήθηκαν. Συνέχισε την εξερεύνηση.':'Εδώ θα μπουν τα αντικείμενα που θα συλλέξεις.')+'</span>';$('bagTools').innerHTML=sel?press('inspect',I('inspect')+' Εξέταση','secondary')+(ids.length>1?press('combineMode',combine?'Ακύρωση σύνδεσης':'Σύνδεση','secondary'):''):'';}
function chooseItem(id){if(!available(id))return;if(combine&&combine!==id){const ok=act({t:'combine',one:combine,two:id});if(ok){combine='';sel='gauge';render();}return;}sel=sel===id?'':id;combine='';bag();if(sel)tell(G.items[sel][0]+' · Άγγιξε την κατάλληλη υποδοχή ή πάτησε «Εξέταση».');else if(site){lastMsg='';$('feedback').textContent=''}}
function mount(slot,by=sel){if(mounted(slot))return tell('Το εξάρτημα είναι ήδη στη θέση του.');if(!by)return tell('Διάλεξε πρώτα το εξάρτημα στην εργαλειοθήκη και μετά άγγιξε την υποδοχή.');if(act({t:'mount',slot,item:by})){sel='';combine='';render();}}
function putDoor(group,by=sel){if(!by)return tell('Διάλεξε ένα έλασμα ή τη σφραγίδα στην εργαλειοθήκη και άγγιξε τον κατάλληλο δίσκο.');if(act({t:'doorItem',item:by,to:group})){sel='';combine='';render();}}
function slot(id,text){const m=mounted(id);return '<button type="button" class="slot '+(m?'filled':'')+'" data-slot="'+id+'" '+(m?'aria-disabled="true"':'')+'>'+ (m?I('check'):I('gear'))+' '+text+(m?' · στη θέση του':'')+'</button>'}
function pickups(id){return Object.keys(G.sources).filter(k=>G.sources[k]===id&&!have(k));}
function take(id){if(have(id))return tell('Το έχεις ήδη συλλέξει.');if(act({t:'take',id,from:site})){sel=id;combine='';render();}}
const reward=id=>have(id)?'<p class="chip">Συλλέχθηκε: '+G.items[id][0]+'</p>':'<button type="button" class="pick" aria-label="Πάρε: '+G.items[id][0]+'" data-take="'+id+'">'+articon(id)+' Πάρε: '+G.items[id][0]+'</button>';
function numeric(label,units,submit){return '<form data-form="number"><label class="field" for="answer">'+label+'</label><div class="line"><input id="answer" class="num" inputmode="decimal" autocomplete="off" required maxlength="8"><span>'+units+'</span><button class="brass">'+submit+'</button></div></form>'}
function textroom(){if(s.done.door&&s.room==='vault')return 'Η πόρτα είναι ανοιχτή. Μπορείς να ξαναδείς την κάρτα σου.';if(s.room==='office'&&!s.done.dial&&!s.angles.office)return 'Άγγιξε τα τρίγωνα πάνω στο γραφείο.';return ['Εξέτασε τα σημειωμένα αντικείμενα.','Περιεργάσου και αυτή την πλευρά του χώρου.'][s.angles[s.room]]}
function world(fresh=false){const room=s.room,n=s.angles[room],r=D.rooms[room],photo=$('photo');const style='url("'+picture(room,n)+'")';if(photo.dataset.key!==room+n||fresh){photo.dataset.key=room+n;photo.style.backgroundImage=style;photo.classList.remove('arrive');void photo.offsetWidth;photo.classList.add('arrive')}$('stage').style.setProperty('--room-bg',style);$('location').textContent=r[0];$('viewName').textContent=r[2][n];$('sceneNote').textContent=textroom();$('spots').classList.toggle('labels',s.labels);$('spots').innerHTML=r[3][n].map(([id,name,x,y])=>'<button class="hot '+(s.done[id]?'solved':'')+'" data-site="'+id+'" style="left:'+x+'%;top:'+y+'%" aria-label="'+name+'">'+I(s.done[id]?'check':'inspect')+'<strong>'+name+'</strong></button>').join('');
$('nearby').innerHTML='<p class="eyebrow">ΣΕ ΑΥΤΗ ΤΗΝ ΟΨΗ</p><div>'+r[3][n].map(([id,name])=>'<button data-near="'+id+'">'+I(s.done[id]?'check':'inspect')+name+'</button>').join('')+'</div>';
const exit=room==='vault'&&!n&&s.done.door;$('doorfx').innerHTML=exit?'<div class="doorway"></div><div class="leaf '+(swing?'swing':'open')+'"></div>':'';if(exit){$('nearby').innerHTML='';$('sceneNote').innerHTML=press('summary','Κάρτα απόδρασης','brass');$('spots').innerHTML='<button class="hot" style="left:50%;top:49%" data-op="summary" aria-label="Πέρασε στην αυλή">'+I('compass')+'<strong>Στην αυλή</strong></button>'} }
function enter(id){if(!D.details[id])return;lastFocus=id;site=id;lastMsg='';tileSel=null;destroyArt();persist();render();$('workTitle').focus({preventScroll:true});if(window.innerWidth<661)window.scrollTo(0,0)}
function leave(focus=true){let prev=site;site='';lastMsg='';tileSel=null;destroyArt();persist();render();if(focus)document.querySelector('[data-site="'+prev+'"]')?.focus({preventScroll:true})}
function travel(r){if(!G.rooms.includes(r))return;if($('modal').open)$('modal').close();site='';lastMsg='';tileSel=null;destroyArt();act({t:'travel',room:r});render();$('viewName').focus({preventScroll:true});window.scrollTo(0,0)}
function render(){if(!active)return;bag();$('world').hidden=!!site;$('bench').hidden=!site;world();if(site)bench();}
function artBase(key,extra=''){if(artKey===key)return false;destroyArt();artKey=key;$('art').innerHTML='<div class="diagram" id="drawing"></div><div id="artExtra" class="alt"></div>'+extra;return true}
function emptyBench(kind){
 const k=kind+'prep'+(mounted('board9')?'9':'')+(mounted('board16')?'16':'');if(artKey===k)return;destroyArt();artKey=k;
 const well=(slotId,lab,pattern,has)=>'<button type="button" class="cartridge '+(has?'loaded':'')+'" data-slot="'+slotId+'"><span class="cartridge-frame '+pattern+'">'+(has?articon(G.slots[slotId]):I(kind==='rope'?'compass':'gear'))+'</span><b>'+lab+'</b><small>'+(has?'Στη θέση της':'Κενή υποδοχή')+'</small></button>';
 $('art').innerHTML='<div class="fittingboard"><span class="screw tl"></span><span class="screw tr"></span><span class="screw bl"></span><span class="screw br"></span><div class="wells">'+(kind==='rope'?well('ropeSlot','Κλειστό σχοινί','ring',false):well('board9','3 × 3','',mounted('board9'))+well('board16','4 × 4','',mounted('board16')))+'</div></div><div class="engrave">'+(kind==='rope'?'Τοποθέτησε τον βρόχο στους πασσάλους.':'Ορειχάλκινες υποδοχές του ζυγού')+'</div>';
}
function diagram(method,opts){if(!controller)controller=Mechanisms[method]($('drawing'),opts);else controller.update(opts)}
function nextHint(){const hs=D.hints[site]||[],n=s.hints[site]||0;$('hint').hidden=!hs.length;$('hint').disabled=n>=3;$('hint').querySelector('span').textContent=n===3?'Τελευταία υπόδειξη':n?'Επόμενη υπόδειξη':'Μια υπόδειξη';$('hintText').textContent=n&&hs[n-1]?n+'/3 · '+hs[n-1]:''}
function bench(){
const id=site,done=!!s.done[id],info=D.details[id];$('benchLoc').textContent=D.rooms[s.room][0];$('type').textContent=id==='door'?'ΠΥΛΗ ΕΞΟΔΟΥ':G.marks.includes(id)?'ΓΡΙΦΟΣ':'ΕΞΕΤΑΣΗ ΑΝΤΙΚΕΙΜΕΝΟΥ';$('workTitle').textContent=info[0];$('lead').textContent=info[1];const ctrl=$('controls'),art=$('art');let html='';
if(['desk','folio','chestTools','rack','cabinet','chest'].includes(id)){
 const open=!!s.open[id],ids=open?pickups(id):[];const k=id+open+ids.join();if(artKey!==k){destroyArt();artKey=k;art.innerHTML='<div class="woodbox">'+Fittings.container(id,{open,items:ids})+'</div>'}
 if(!open){if(id==='chest')html=slot('chestLock','Κλειδαριά κιβωτίου');else html=press('open','Άνοιξε '+({folio:'τον φάκελο',cabinet:'το ερμάριο',rack:'τη θήκη',desk:'το συρτάρι',chestTools:'τη θήκη'}[id]||'τη θήκη'),'brass');}
 else if(id==='cabinet')html='<div class="info"><b>Καρτέλα αντηρίδας</b><p>Δύο ακμές σε ορθή γωνία: 5 dm και 12 dm. Το τηλεσκοπικό εξάρτημα φυλάσσεται στο πίσω ράφι της αποθήκης.</p></div>';

 else html=ids.length?'<p class="caption">Άγγιξε το εύρημα για να το πάρεις.</p><div class="actions">'+ids.map(reward).join('')+'</div>':'<p class="chip">Η θήκη είναι πια άδεια.</p>';
}
else if(id==='dial'){
 const p=s.dial,angles=[78,90,104],rad=angles[p.plate]*Math.PI/180;artBase(id);const cfg={points:{A:[0,0],B:[4,0],C:[3*Math.cos(rad),-3*Math.sin(rad)]},topView:true,rotation:p.rotation,rightAt:'A',showRight:p.armed,select:p.armed&&!done?'side':null,showSideNames:false,material:'metal',correct:done?['AB','AC','BC']:p.hyp?['BC',...p.legs]:null,onChoose:edge=>{if(act({t:'edge',edge}))render();}};
 if(p.armed)$('lead').textContent=done?'Βρήκες την υποτείνουσα και τις δύο κάθετες πλευρές.':'Η γωνία στο Α είναι ορθή, ακόμη κι όταν στρέφεις το τρίγωνο.';diagram('triangle',cfg);$('artExtra').innerHTML='<div class="engrave">Χάραξη στη γωνία Α: '+angles[p.plate]+'°</div>';
 if(done)html='<p class="chip">Ο πείρος ελευθερώθηκε.</p><div class="actions">'+press('gotoDesk','Εξέτασε το ανοιχτό συρτάρι','brass')+'</div>';
 else{html='<div class="actions">'+(!p.armed?press('plate','Άλλο τρίγωνο'):'')+press('rotate','Περιστροφή 45°')+'</div>';if(!p.armed)html+=press('arm','Επιλέγω αυτό το τρίγωνο','brass');else html+='<p class="field">'+(p.hyp?'Άγγιξε τις δύο κάθετες πλευρές.':'Άγγιξε την υποτείνουσα.')+'</p><div class="actions">'+[['AB','ΑΒ'],['BC','ΒΓ'],['AC','ΑΓ']].map(([k,t])=>press('edge',t,'choice',k)).join('')+'</div>';}
}
else if(id==='tiles'){
 const ready=mounted('board9')&&mounted('board16');if(!ready)emptyBench(id);else {artBase(id);diagram('tiles',{moved:s.moved,selected:tileSel,interactive:ready&&!done,onSelect:n=>selectTile(n),onDrop:n=>transfer(n),onTarget:()=>transfer(tileSel)});$('artExtra').innerHTML=ready?'<div class="engrave">Κάθε πλακίδιο: 1 τετραγωνική μονάδα</div>':'<div class="engrave">Υποδοχές για κασέτες πλευράς 3 και 4</div>';}
 if(!ready)html='<div class="actions">'+slot('board9','Κασέτα 3 × 3')+slot('board16','Κασέτα 4 × 4')+'</div><p class="caption">Επίλεξε μια κασέτα από την εργαλειοθήκη και άγγιξε την υποδοχή της.</p>';
 else if(s.moved.length<2)html='<p class="field">Μετάφερε τα πλακίδια στο τετράγωνο της υποτείνουσας.</p><p class="caption">Σύρε ή άγγιξε πρώτα μια ομάδα και μετά τη λοξή υποδοχή.</p><div class="alt">'+[3,4].filter(n=>!s.moved.includes(n)).map(n=>press('selectTile','Ομάδα '+n+' × '+n,'choice '+(tileSel===n?'active':''),n)).join('')+press('transfer','Λοξή υποδοχή','secondary')+'</div>';
 else if(!done)html=numeric('Πόσο εμβαδόν καλύφθηκε;','τετρ. μονάδες','Ρύθμισε τον ζυγό');
 else html=reward('key');if(s.moved.length)html+='<div class="actions">'+press('replay','Ξαναδές την κίνηση')+'</div>';
}
else if(id==='brace'||id==='rail'||id==='bonus'){
 const rail=id==='rail',bonus=id==='bonus',solved=bonus?s.bonus:done,ss=rail?'railSlot':'braceSlot',r=rail?[8,6]:bonus?[2.4,1]:[12,5];
 artBase(id);diagram('triangle',{rightAt:'A',points:{A:[0,0],B:[r[0],0],C:[0,-r[1]]},rotation:0,showRight:true,select:null,material:'wood',metalEdge:rail?'AB':'BC',labels:rail?{AB:solved?'8 cm':'x',AC:'6 cm',BC:'10 cm'}:bonus?{AB:'2,4 m',AC:'1 m',BC:solved?'2,6 m':'x'}:{AB:'12 dm',AC:'5 dm',BC:solved?'13 dm':'x'},correct:solved?(rail?'AB':'BC'):null});
 $('artExtra').innerHTML='<div class="engrave">'+(solved?(rail?'10² − 6² = 64 · √64 = 8':bonus?'1² + 2,4² = 6,76 · √6,76 = 2,6':'5² + 12² = 169 · √169 = 13'):'Χάραξη πλαισίου · '+(rail?'εκατοστά':bonus?'μέτρα':'δεκατόμετρα'))+'</div>';
 if(!bonus&&!mounted(ss))html=slot(ss,rail?'Υποδοχή παχύμετρου':'Υποδοχή αντηρίδας')+'<p class="caption">'+(rail?'Το παχύμετρο συναρμολογείται από δύο ευρήματα.':'Πάρε το τηλεσκοπικό εξάρτημα από την αποθήκη.')+'</p>';
 else if(!solved)html=numeric(rail?'Άνοιγμα οδηγού':bonus?'Μήκος διαγωνίου':'Μήκος αντηρίδας',rail?'cm':bonus?'m':'dm',bonus?'Χάραξε την πλάκα':'Ασφάλισε τη ρύθμιση');
 else html=bonus?'<p class="chip">Ο μοχλός ξεκλείδωσε.</p><p>'+ (Object.keys(s.doorSlots).length===3?'Όλα είναι στη θέση τους. Πήγαινε στην πόρτα και τράβηξε τον μοχλό.':'Γύρισε στην πόρτα. Στη μία υποδοχή φαίνεται μια ορθή γωνία· στην άλλη δίνονται τρία μήκη. Ποια από τα ευρήματά σου ταιριάζουν σε κάθε περίπτωση;')+'</p>'+press('gotoDoor','Πήγαινε στην πόρτα','brass'):reward(rail?'rail':'diagonal');
}
else if(id==='rope'){
 const ready=mounted('ropeSlot'),labels=['Α','Β','Γ'];if(!ready)emptyBench(id);else {artBase(id);diagram('rope',{pins:s.pins,active:s.pin,verified:s.ropeFit,showRight:done,interactive:ready&&!done,showCounts:true,onPin:i=>{if(act({t:'pin',i}))render()},onKnot:k=>{if(act({t:'knot',k}))render()},onMove:(i,d)=>{if(act({t:'pin',i})&&act({t:'knot',k:s.pins[i]+d}))render()}});
 const lens=G.sides(s.pins);$('artExtra').innerHTML='<div class="engrave">ΑΒ: '+lens[0]+'　 ΒΓ: '+lens[1]+'　 ΓΑ: '+lens[2]+' διαστήματα</div>';}
 if(!ready)html=slot('ropeSlot','Στερέωσε το κλειστό σχοινί');
 else if(done)html=reward('angle');
 else if(s.ropeFit)html='<p class="field">Έλεγξε την ισότητα που πιστοποιεί την ορθή γωνία.</p><form data-form="proof"><label for="big">Μεγαλύτερη πλευρά</label><div class="proof"><input class="num" id="big" required inputmode="numeric" maxlength="2"><span>² = 3² + 4² =</span><input id="sum" class="num" aria-label="Άθροισμα τετραγώνων" required inputmode="numeric" maxlength="3"></div><button class="brass">Πιστοποίησε τη γωνία</button></form>';
 else html='<p class="caption">Διάλεξε πάσσαλο και άγγιξε έναν κόμπο ή μετακίνησέ τον κατά ένα διάστημα.</p><div class="actions">'+labels.map((v,i)=>press('pin',v,'choice '+(s.pin===i?'active':''),i)).join('')+'</div><div class="actions">'+press('step','−1 διάστημα','secondary',-1)+press('step','+1 διάστημα','secondary',1)+press('tension','Τέντωσε το σχοινί','brass')+'</div>';
}
else if(id==='door'){
 const count=Object.keys(s.doorSlots).length;const socket=(to,b,sm,max)=>{let n=Object.values(s.doorSlots).filter(v=>v===to).length;return '<button class="socket" data-dest="'+to+'"><b>'+(to==='measure'?'<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" style="vertical-align:middle"><path d="M4 3v17h17M4 14h6v6"/></svg> ':'')+b+'</b><small>'+sm+'</small><span aria-label="'+n+' από '+max+'">'+Array.from({length:max},(_,i)=>'<i class="pin '+(i<n?'on':'')+'"></i>').join('')+'</span></button>';};
 if(artKey!==id){destroyArt();artKey=id;art.innerHTML='<div class="gearbox"><div class="disk" id="disk">'+I('gear')+'</div><div class="sockets" id="sockets"></div></div>'}
 $('disk').style.transform='rotate('+count*27+'deg)';$('sockets').innerHTML=socket('measure','Άγνωστο μήκος','Δίνεται ορθή γωνία',2)+socket('test','Έλεγχος γωνίας','Δίνονται τρία μήκη',1);
 html='<p class="chip">'+count+' / 3 εξαρτήματα στη θέση τους</p><p class="caption">Σύρε ένα εύρημα στον δίσκο του ή επίλεξε πρώτα το εύρημα και μετά τον δίσκο.</p>'+(!s.bonus?'<p>Ο μοχλός είναι κλειδωμένος.</p>'+press('bonusVisit','Πήγαινε στον τελευταίο γρίφο','brass'):press('exit',done?'Πέρασε στην αυλή':'Τράβηξε τον μοχλό','brass'));
}
ctrl.innerHTML=html;$('feedback').textContent=lastMsg;nextHint();}
function selectTile(n){n=Number(n);if(s.moved.includes(n))return;if(!mounted('board9')||!mounted('board16'))return tell('Τοποθέτησε πρώτα και τις δύο κασέτες.');tileSel=n;lastMsg='Η ομάδα '+n+' × '+n+' είναι επιλεγμένη. Άγγιξε το μεγάλο τετράγωνο.';render()}
function transfer(n){if(!n)return tell('Άγγιξε πρώτα μία από τις δύο ομάδες πλακιδίων.');if(act({t:'tile',size:Number(n)})){tileSel=null;render()}}

function mapPicture(){
 const short=['Γραφείο','Εργαστήριο','Αποθήκη','Έξοδος'];
 return '<div class="plan" role="group" aria-label="Κάτοψη των τεσσάρων χώρων"><div class="planrooms">'+G.rooms.map((r,i)=>{const on=r===s.room;return '<button type="button" class="planroom" data-room="'+r+'" '+(on?'aria-current="location"':'')+'><span>'+short[i]+'</span>'+(on?'<small><svg viewBox="0 0 18 24" aria-hidden="true"><path d="M9 23S1 13 1 9a8 8 0 0 1 16 0c0 4-8 14-8 14Z" fill="#ec6856" stroke="#351f18"/><circle cx="9" cy="9" r="3" fill="#ffead0"/></svg> Είσαι εδώ</small>':'')+'</button>'}).join('')+'</div></div>';

}
function recapArt(){return '<svg viewBox="0 0 98 77" role="img" aria-label="Ορθογώνιο τρίγωνο με υποτείνουσα α και κάθετες β, γ"><path d="M20 59V12L83 59Z" fill="#374c38" stroke="#e0c58e" stroke-width="2"/><path d="M20 51h8v8" fill="none" stroke="#e0c58e"/><g font-family="Georgia" font-style="italic" font-size="15" fill="#f3d9a8"><text x="54" y="30">α</text><text x="8" y="40">γ</text><text x="46" y="74">β</text></g></svg>'}
function title(t){return '<h2>'+t+'</h2>'}function info(a,b){return '<div class="info"><b>'+a+'</b><p>'+b+'</p></div>'}
function openPop(name){
 if(!active)stopStory();if(name==='inspect'&&!sel)return;if(!['guide','map','book','options','restart','inspect','summary'].includes(name))return;
 popName=name;const dlg=$('modal'),mc=$('mc');$('mtag').textContent=({guide:'ΟΔΗΓΟΣ ΕΞΕΡΕΥΝΗΣΗΣ',map:'ΚΑΤΟΨΗ ΚΤΙΡΙΟΥ',book:'ΣΗΜΕΙΩΜΑΤΑΡΙΟ',options:'ΕΡΓΑΣΤΗΡΙΟ',restart:'ΝΕΑ ΠΑΡΤΙΔΑ',inspect:'ΕΞΕΤΑΣΗ ΕΥΡΗΜΑΤΟΣ',summary:'ΚΑΡΤΑ ΑΠΟΔΡΑΣΗΣ'})[name];
 let h='';
 if(name==='guide')h=title('Οδηγίες')+info('Εξερεύνησε','Άγγιξε τους κύκλους πάνω στα αντικείμενα. Η «Άλλη όψη» γυρίζει το βλέμμα σου· ο «Χάρτης» σε μεταφέρει σε άλλο δωμάτιο.')+info('Πάρε και χρησιμοποίησε','Άνοιξε θήκες και πάρε ό,τι βρίσκεις. Διάλεξε ένα εύρημα στην εργαλειοθήκη και άγγιξε μια υποδοχή ή σύρε το εκεί. Με τη «Σύνδεση» κουμπώνεις δύο συμβατά μέρη.')+info('Άνοιξε την πύλη','Τοποθέτησε τα δύο ελάσματα και τη σφραγίδα στην πόρτα. Ο τελευταίος γρίφος ξεκλειδώνει τον μοχλό. Αν κολλήσεις, ζήτησε υπόδειξη ή άλλαξε δωμάτιο. Δεν χάνεις προσπάθειες.')+'<div class="actions">'+press('close','Το κατάλαβα','brass')+'</div>';
 if(name==='map')h=title('Οι τέσσερις χώροι')+mapPicture()+'<p>Πάτησε στον χώρο που θέλεις να επισκεφθείς.</p><div class="mapgrid">'+G.rooms.map(id=>'<button class="roomcard" data-room="'+id+'" aria-current="'+(id===s.room)+'">'+I(id)+'<span><b>'+D.rooms[id][0]+'</b><small>'+D.rooms[id][1]+'</small></span></button>').join('')+'</div>';
 if(name==='book'){h=title('Το σημειωματάριο')+'<div class="actions">'+press('booktab','Οι σχέσεις',booktab==='rules'?'brass':'secondary','rules')+press('booktab','Τα ευρήματά μου',booktab==='finds'?'brass':'secondary','finds')+'</div>';if(booktab==='rules')h+='<div class="recap">'+recapArt()+'<span><strong>α² = β² + γ²</strong>Το α είναι η υποτείνουσα.</span></div>'+info('Πώς ξεχωρίζω τις πλευρές;','Η υποτείνουσα βρίσκεται απέναντι από την ορθή γωνία. Οι κάθετες πλευρές σχηματίζουν την ορθή γωνία.')+info('Όταν γνωρίζω την ορθή γωνία','Τα εμβαδά των τετραγώνων στις κάθετες πλευρές έχουν άθροισμα ίσο με το εμβαδόν του τετραγώνου στην υποτείνουσα. Για μήκος παίρνω τη θετική τετραγωνική ρίζα.')+info('Όταν γνωρίζω τρία μήκη','Συγκρίνω το τετράγωνο του μεγαλύτερου μήκους με το άθροισμα των τετραγώνων των άλλων δύο. Αν είναι ίσα, η απέναντι γωνία είναι ορθή. Αν δεν είναι ίσα, δεν είναι ορθή.');else{h+='<p>'+G.marks.filter(k=>s.done[k]).length+' από '+G.marks.length+' γρίφους ολοκληρώθηκαν.</p>'+G.marks.map(k=>'<div class="info">'+(s.done[k]?'✓ ':'○ ')+D.details[k][0]+'</div>').join('');h+='<h3>Συλλογή</h3><p>'+(s.inventory.map(id=>G.items[id][0]+(s.used.includes(id)?' (χρησιμοποιήθηκε)':'')).join(' · ')||'Δεν έχεις συλλέξει ακόμη κάποιο αντικείμενο.')+'</p>';}}
 if(name==='options')h=title('Ρυθμίσεις και βοήθεια')+'<p>Η πρόοδος κρατιέται σε αυτόν τον περιηγητή.</p><div class="actions">'+press('setting','Ήχος: '+(s.sound?'ενεργός':'κλειστός'),'secondary','sound')+press('setting','Ονόματα στον χώρο: '+(s.labels?'ορατά':'στην εστίαση'),'secondary','labels')+'</div><div class="actions">'+press('guide','Οδηγίες')+press('resetAsk','Νέα παρτίδα')+'</div>';
 if(name==='restart')h=title('Να ξεκινήσει νέα παρτίδα;')+'<p>Η πρόοδος αυτής της εκδοχής θα μηδενιστεί σε αυτή τη συσκευή.</p><div class="actions">'+press('close','Κράτησε την πρόοδο','brass')+press('reset','Ξεκίνα από την αρχή')+'</div>';
 if(name==='inspect'){const it=G.items[sel];h=title(it[0])+'<div class="objectspin" id="spin">'+articon(sel)+'</div><p>'+it[1]+'</p><div class="actions">'+press('spin','Περιστροφή 45°')+(s.inventory.filter(available).length>1?press('combineMode','Σύνδεσε με άλλο εύρημα'):'')+press('close','Κράτησέ το επιλεγμένο','brass')+'</div>'}
 if(name==='summary'){if(!s.done.door)return;h=title('Η πύλη άνοιξε!')+'<div class="summarytop"><strong>Η κάρτα του εργαστηρίου</strong></div><div class="recap">'+recapArt()+'<span><strong>α² = β² + γ²</strong>α: υποτείνουσα · β, γ: κάθετες πλευρές</span></div>'+info('Ανασύνθεση','9 + 16 = 25. Τα πλακίδια κάλυψαν ακριβώς το τετράγωνο της υποτείνουσας, χωρίς κενά ή επικαλύψεις.')+info('Γνωστή ορθή γωνία → μήκος','Αντηρίδα: √(5² + 12²) = 13 dm. Οδηγός: √(10² − 6²) = 8 cm.')+info('Τρία μήκη → έλεγχος γωνίας','5² = 3² + 4². Από το αντίστροφο, η γωνία απέναντι από την πλευρά των 5 διαστημάτων είναι ορθή.')+'<div class="actions">'+press('close','Πίσω στο εργαστήριο','brass')+'</div>';}
 mc.innerHTML=h;if(name==='inspect'&&$('spin'))$('spin').firstElementChild.style.transform='rotate('+itemRot+'deg)';dlg.setAttribute('aria-label',mc.querySelector('h2')?.textContent||'Εργαστήριο');if(!dlg.open)dlg.showModal();
}
const storyButton=$('listen'),storyAudio=$('storyAudio');
let storyRun=0;
function storyUI(on){storyButton.setAttribute('aria-pressed',String(on));storyButton.querySelector('span').textContent=on?'Διακοπή αφήγησης':'Άκου την ιστορία';}
function stopStory(){storyRun++;storyAudio.pause();storyAudio.currentTime=0;storyUI(false)}
storyButton.onclick=()=>{if(storyButton.getAttribute('aria-pressed')==='true')return stopStory();const run=++storyRun;storyAudio.currentTime=0;storyUI(true);storyAudio.play().catch(()=>{if(run===storyRun){stopStory();toast('Δεν ξεκίνησε η αφήγηση. Πάτησε ξανά για ακρόαση.')}})};
storyAudio.onended=()=>storyUI(false);window.addEventListener('pagehide',stopStory);
function begin(){stopStory();active=true;$('cover').hidden=true;$('play').hidden=false;act({t:'start'});if(pendingResume){site=pendingResume;pendingResume='';}render();if(site)$('workTitle').focus({preventScroll:true});else $('viewName').focus({preventScroll:true});if(s.done.door&&!site&&s.room==='vault')openPop('summary');if(!saveOK)toast('Ο περιηγητής δεν επιτρέπει τοπική αποθήκευση. Η παρτίδα λειτουργεί όσο μένει ανοιχτή.')}
function finish(){if(!act({t:'exit'}))return;if($('modal').open)$('modal').close();site='';s.room='vault';s.angles.vault=0;destroyArt();swing=true;persist();render();$('viewName').focus({preventScroll:true});setTimeout(()=>{swing=false;if(s.done.door&&s.room==='vault'&&!s.angles.vault&&!site&&!$('modal').open)openPop('summary')},matchMedia('(prefers-reduced-motion: reduce)').matches?120:1750)}
function doOp(op,v){
 switch(op){
 case 'close':$('modal').close();break;
 case 'guide':openPop('guide');break;
 case 'inspect':itemRot=0;openPop('inspect');break;
 case 'spin':itemRot=(itemRot+45)%360;if($('spin'))$('spin').firstElementChild.style.transform='rotate('+itemRot+'deg)';break;
 case 'combineMode':if($('modal').open)$('modal').close();combine=combine?'':sel;bag();tell(combine?'Άγγιξε τώρα το δεύτερο εξάρτημα στην εργαλειοθήκη.':'Η σύνδεση ακυρώθηκε.');break;
 case 'setting':act({t:'setting',name:v});if(v==='sound')tone('seat');world();openPop('options');break;
 case 'resetAsk':openPop('restart');break;
 case 'reset':$('modal').close();destroyArt();site='';pendingResume='';clearLocal();s=G.fresh();persist();cover();$('begin').focus();break;
 case 'booktab':booktab=v;openPop('book');break;
 case 'summary':openPop('summary');break;
 case 'gotoDoor':s.room='vault';s.angles.vault=0;enter('door');break;
 case 'bonusVisit':if($('modal').open)$('modal').close();s.room='vault';s.angles.vault=1;enter('bonus');break;
 case 'gotoDesk':enter('desk');break;
 case 'open':if(act({t:'open',id:site}))render();break;
 case 'plate':case 'rotate':case 'arm':case 'tension':if(act({t:op}))render();break;
 case 'edge':if(act({t:'edge',edge:v}))render();break;
 case 'pin':if(act({t:'pin',i:Number(v)}))render();break;
 case 'step':if(act({t:'knot',k:s.pins[s.pin]+Number(v)}))render();break;
 case 'selectTile':selectTile(Number(v));break;
 case 'transfer':transfer(tileSel);break;
 case 'replay':controller?.replay();break;
 case 'exit':if(s.done.door)openPop('summary');else finish();break;
 }}
document.addEventListener('click',e=>{
 const hit=e.target.closest?.('[data-op],[data-pop],[data-site],[data-near],[data-room],[data-take],[data-open],[data-item],[data-slot],[data-dest]');if(!hit)return;
 if(hit.hasAttribute('data-near'))return enter(hit.dataset.near);if(hit.hasAttribute('data-open'))return doOp('open');if(hit.hasAttribute('data-take'))return take(hit.getAttribute('data-take'));if(hit.hasAttribute('data-pop'))return openPop(hit.dataset.pop);if(hit.hasAttribute('data-room'))return travel(hit.dataset.room);if(hit.hasAttribute('data-site'))return enter(hit.dataset.site);if(hit.hasAttribute('data-item'))return chooseItem(hit.dataset.item);if(hit.hasAttribute('data-slot'))return mount(hit.dataset.slot);if(hit.hasAttribute('data-dest'))return putDoor(hit.dataset.dest);if(hit.hasAttribute('data-op'))return doOp(hit.dataset.op,hit.dataset.v);
});
document.addEventListener('submit',e=>{const f=e.target;if(!f.matches('form[data-form]'))return;e.preventDefault();let a=f.dataset.form==='proof'?{t:'prove',big:$('big').value,sum:$('sum').value}:site==='tiles'?{t:'area',value:$('answer').value}:site==='bonus'?{t:'bonus',value:$('answer').value}:{t:'length',id:site,value:$('answer').value};if(act(a))render()});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('svg [data-open], svg [data-take]')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}if(e.key==='Escape'&&!$('modal').open&&site)leave()});
let dragged='';document.addEventListener('dragstart',e=>{const n=e.target.closest?.('[data-item]');if(!n)return;dragged=n.dataset.item;e.dataTransfer.setData('text/plain',dragged);e.dataTransfer.effectAllowed='move';});
document.addEventListener('dragover',e=>{const n=e.target.closest?.('[data-slot],[data-dest],[data-item]');if(n&&dragged){e.preventDefault();e.dataTransfer.dropEffect='move';n.classList.add('over')}});
document.addEventListener('dragleave',e=>e.target.closest?.('.over')?.classList.remove('over'));
document.addEventListener('dragend',()=>{dragged='';document.querySelectorAll('.over').forEach(n=>n.classList.remove('over'))});
document.addEventListener('drop',e=>{const n=e.target.closest?.('[data-slot],[data-dest],[data-item]');if(!n||!dragged)return;e.preventDefault();const id=dragged;dragged='';n.classList.remove('over');if(n.dataset.slot)mount(n.dataset.slot,id);else if(n.dataset.dest)putDoor(n.dataset.dest,id);else if(id!==n.dataset.item&&act({t:'combine',one:id,two:n.dataset.item})){sel='gauge';combine='';render();}});
$('begin').onclick=begin;$('leaveBench').onclick=()=>leave();$('turn').onclick=()=>{act({t:'turn'});world();$('viewName').focus({preventScroll:true})};$('hint').onclick=()=>{act({t:'hint',id:site});nextHint()};$('close').onclick=()=>$('modal').close();$('modal').onclick=e=>{if(e.target===$('modal')){const b=$('modal').getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)$('modal').close()}};cover();
})();
