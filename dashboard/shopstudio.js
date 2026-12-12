'use strict';
/* Opale — éditeur du module Boutique (configuration `shop` v3, voir docs/boutique-v3.md).
   S'appuie sur les fonctions globales du dashboard (app.js) : state, api, esc, toast, channelOptions,
   optionList, emojiField, emojiHtml, wireEmojiFields, writeLocal, httpMessage, pubHistoryCard, wirePubHistory.
   Les modifications restent locales jusqu'au clic sur « Enregistrer ». */
(()=>{
const LIMITS={items:500,collections:100,rarities:20,price:1000000,stock:100000,perMember:999};
const PER_PAGE=25,SHOP_PAGE=10,ZIP_MAX=60*1024*1024;
const OPEN_KEY='opale.shopstudio.open';
const TYPES=[['collectible','Objet de collection'],['perk','Avantage'],['role','Rôle'],['consumable','Consommable']];
const TYPE_NAME=Object.fromEntries(TYPES);
const FONTS=[['poppins','Poppins · ronde et moderne'],['fira','Fira Sans · sobre et lisible'],['montserrat','Montserrat · géométrique'],['bitter','Bitter · à empattements'],['comic','Comic · manuscrite et légère']];
const SHOW=[['avatar','Avatar du membre'],['name','Pseudo du membre'],['balance','Solde du membre'],['value','Valeur de l’inventaire'],['progress','Progression globale'],['collectionProgress','Progression par collection'],['quantities','Quantités possédées'],['itemNames','Noms des objets'],['missing','Objets manquants (silhouettes)'],['rarities','Raretés'],['rewards','Récompenses de collection']];
const DEF={enabled:false,channel:'',logChannel:'',title:'Boutique',text:'',logo:'',banner:'',color:'#7c8a99',embedColor:'#7c8a99',footer:'Monnaie virtuelle, sans valeur réelle.'};
const DEF_BTN={buyLabel:'Confirmer l’achat',buyEmoji:'',menuPlaceholder:'Acheter un objet…',prevEmoji:'◀',nextEmoji:'▶',homeEmoji:'🏠',refreshEmoji:'🔄',shareEmoji:'📤'};
const DEF_INV={cards:true,bg:'',collectionBg:'',bgColor:'#f3f4f6',textColor:'#1f2937',mutedColor:'#6b7280',font:'poppins',boxColor:'#ffffff',boxOpacity:88,barColor:'#7c8a99',barTrack:'#e5e7eb',qtyColor:'#1f2937',silhouetteColor:'#111827',silhouetteOpacity:30,perRow:5,rows:3,itemSize:120,gap:18,padding:40,align:'center'};
const DEF_SHOW=Object.fromEntries(SHOW.map(([k])=>[k,true]));
const DEF_ITEM={name:'',price:100,description:'',emoji:'',role:'',stock:0,limit:0,image:'',collection:'',rarity:'',order:0,type:'collectible',multiple:true,progress:true};
const SLOT_DEFAULTS={logo:{label:'Logo de la boutique',width:256,height:256},banner:{label:'Bannière de la boutique',width:1200,height:400},item:{label:'Image de l’article',width:512,height:512},collectionBanner:{label:'Bannière de collection',width:1200,height:400},inventoryBg:{label:'Fond de l’inventaire',width:1400,height:900},collectionBg:{label:'Fond des pages de collection',width:1400,height:900}};
const SECTIONS=[
 ['general','Paramètres généraux','Activation, salons, nom et textes de la boutique.','gear'],
 ['look','Apparence de la boutique','Logo, bannière, couleurs, boutons et aperçu Discord.','brush'],
 ['rarities','Raretés','Niveaux de rareté et leurs couleurs.','gem'],
 ['collections','Collections','Regroupe tes articles par thème ou par saison.','folder'],
 ['items','Articles','Tous les objets en vente, leurs prix et leurs règles.','bag'],
 ['inventory','Apparence de l’inventaire','Carte illustrée de !inventaire et /inventaire.','grid'],
 ['library','Bibliothèque d’images','Toutes les images de la boutique de ce serveur.','image'],
 ['zip','Importation et exportation','Sauvegarde ou recharge toute la boutique en un fichier ZIP.','box']];
const SVG={gear:'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',brush:'M9.5 14.5 3 21 M14 4l6 6-7.5 7.5-6-6z M17 2l5 5',gem:'M6 3h12l4 6-10 12L2 9z M2 9h20 M12 21 8 9l4-6 4 6z',folder:'M3 6a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',bag:'M6 7h12l1 14H5z M9 7a3 3 0 0 1 6 0',grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',image:'M3 5h18v14H3z M3 16l5-5 4 4 3-3 6 6 M15.5 9.5h.01',box:'M21 8 12 3 3 8v8l9 5 9-5z M3 8l9 5 9-5 M12 13v8',chev:'m6 9 6 6 6-6',up:'m6 15 6-6 6 6',down:'m6 9 6 6 6-6',drag:'M9 6h.01 M15 6h.01 M9 12h.01 M15 12h.01 M9 18h.01 M15 18h.01',copy:'M9 9h11v11H9z M5 15H4V4h11v1',trash:'M4 7h16 M10 11v6 M14 11v6 M6 7l1 13h10l1-13 M9 7V4h6v3',plus:'M12 5v14 M5 12h14',x:'M6 6l12 12 M18 6 6 18',search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M20 20l-3.5-3.5'};
const svg=(k,cls='')=>'<svg class="ss-ic '+cls+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+SVG[k]+'"/></svg>';

const S={gid:null,base:'',draft:null,dirty:false,saving:false,errors:[],open:readOpen(),
 items:{q:'',col:'*',rar:'*',type:'*',page:0,sel:null},cols:{sel:null,q:''},
 embedPage:0,inv:{scenario:'partial',page:0,timer:0,ctrl:null,url:'',stale:true,pages:0},
 urls:new Map(),mounted:false,zip:null,raf:0,flags:new Set(),cmpTimer:0,uid:0};

/* ---------- utilitaires ---------- */
const isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const clone=v=>JSON.parse(JSON.stringify(v??null));
const HEX=/^#[0-9a-f]{6}$/i;
const hexOr=(v,d)=>HEX.test(String(v||''))?String(v).toLowerCase():d;
const ID=/^[a-z0-9]{8}$/;
const str=(v,max)=>String(v??'').slice(0,max);
const int=(v,min,max,d)=>{const n=Math.round(Number(v));return Number.isFinite(n)&&String(v).trim()!==''?Math.min(max,Math.max(min,n)):d;};
const nf=n=>Number(n||0).toLocaleString('fr-FR');
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const itemKey=name=>String(name??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,32);
const uid=()=>'ss'+(++S.uid);
const plural=(n,one,many)=>nf(n)+' '+(n>1?many:one);
function newId(list){const taken=new Set(list.map(x=>x.id));let id;do{const b=new Uint8Array(4);crypto.getRandomValues(b);id=[...b].map(x=>x.toString(16).padStart(2,'0')).join('');}while(taken.has(id));return id;}
function readOpen(){try{const v=JSON.parse(localStorage.getItem(OPEN_KEY));if(v&&typeof v==='object'&&!Array.isArray(v))return v;}catch{}return {general:true,look:true};}
function saveOpen(){try{localStorage.setItem(OPEN_KEY,JSON.stringify(S.open));}catch{}}
const media=()=>window.ShopMedia&&typeof window.ShopMedia.pick==='function'?window.ShopMedia:null;
const slot=name=>{const m=media(),s=m&&m.slots||{};return s[name]||(name==='collectionBanner'?(s.collection||s.banner):name==='inventoryBg'?(s.bg||s.background):name==='collectionBg'?(s.bg||s.background):null)||SLOT_DEFAULTS[name];};
const currency=()=>{const e=state.config.economy||{};return (e.currencyName||'pièces virtuelles')+(e.currencySymbol?' '+e.currencySymbol:'');};
const reduceMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const narrow=()=>window.matchMedia('(max-width:1050px)').matches;

const EMOJI_RE=/^<(a?):([A-Za-z0-9_]{2,32}):(\d{17,20})>$/;
function emo(v){const m=EMOJI_RE.exec(String(v||''));if(m)return '<img class="emoji-img" src="https://cdn.discordapp.com/emojis/'+m[3]+'.'+(m[1]?'gif':'webp')+'?size=48&amp;quality=lossless" alt=":'+esc(m[2])+':">';return v?'<span class="emoji-uni">'+esc(v)+'</span>':'';}
function emoField(name,label,value){const id=uid();return '<div><label id="'+id+'">'+label+'</label><div class="emoji-field"><input type="hidden" name="'+esc(name)+'" value="'+esc(value||'')+'" data-emoji-input><button type="button" class="emoji-pick" data-emoji-pick aria-labelledby="'+id+'" aria-label="Choisir un émoji">'+(emo(value)||'<span class="emoji-empty">＋</span>')+'</button><button type="button" data-emoji-clear'+(value?'':' hidden')+'>Retirer l’émoji</button></div></div>';}
/* ---------- modèle ---------- */
function stableSort(list,rank){return list.map((x,i)=>[x,i]).sort((a,b)=>(rank(a[0])-rank(b[0]))||a[1]-b[1]).map(p=>p[0]);}
const ord=x=>Number.isFinite(Number(x.order))?Number(x.order):1e9;
function legacyItems(entries){const out=[];for(const line of String(entries||'').split(/\r?\n/)){const i=line.indexOf('=');if(i<=0)continue;const name=line.slice(0,i).trim(),price=Number(line.slice(i+1).trim());if(name&&Number.isInteger(price)&&price>=1)out.push({name,price});}return out;}
/** Configuration complète pour l'éditeur : valeurs par défaut ajoutées, champs inconnus conservés. */
function normalize(raw){
 const c=isObj(raw)?clone(raw):{};
 for(const [k,v] of Object.entries(DEF))if(c[k]===undefined)c[k]=v;
 if(raw&&raw.embedColor===undefined)c.embedColor=hexOr(c.color,DEF.embedColor);
 c.color=hexOr(c.color,DEF.color);c.embedColor=hexOr(c.embedColor,c.color);
 c.buttons={...DEF_BTN,...(isObj(c.buttons)?c.buttons:{})};
 c.inventory={...DEF_INV,...(isObj(c.inventory)?c.inventory:{})};
 c.inventory.show={...DEF_SHOW,...(isObj(c.inventory.show)?c.inventory.show:{})};
 const fixIds=(list,fill)=>{const seen=new Set();return list.filter(isObj).map(x=>{const o=fill(x);if(!ID.test(String(o.id||''))||seen.has(o.id))o.id=newId([...seen].map(id=>({id})));seen.add(o.id);return o;});};
 c.rarities=stableSort(fixIds(Array.isArray(c.rarities)?c.rarities:[],r=>({...r,name:str(r.name,40),color:hexOr(r.color,'#7c8a99')})),ord);
 c.collections=stableSort(fixIds(Array.isArray(c.collections)?c.collections:[],x=>({description:'',emoji:'',color:'#7c8a99',banner:'',active:true,...x,name:str(x.name,80),color:hexOr(x.color,'#7c8a99'),active:x.active!==false})),ord);
 const items=Array.isArray(c.items)?c.items:legacyItems(c.entries);
 const colIndex=new Map(c.collections.map((x,i)=>[x.id,i])),rarIds=new Set(c.rarities.map(r=>r.id));
 c.items=fixIds(items,x=>{const o={...DEF_ITEM,...x};if(!colIndex.has(o.collection))o.collection='';if(!rarIds.has(o.rarity))o.rarity='';if(!TYPE_NAME[o.type])o.type='collectible';return o;});
 c.items=stableSort(c.items,x=>(x.collection?colIndex.get(x.collection):1e6)*1e6+Math.min(ord(x),999999));
 c.v=3;
 return c;
}
/** Corps envoyé au serveur : ordre recalculé depuis la liste, clé ajoutée aux nouveaux articles. */
function serialize(d){
 const c=clone(d);delete c.updatedAt;delete c.revision;c.v=3;
 c.rarities=c.rarities.map((r,i)=>({...r,order:i}));
 c.collections=c.collections.map((x,i)=>({...x,order:i}));
 const pos=new Map();
 c.items=c.items.map(x=>{const k=x.collection||'';const n=pos.get(k)||0;pos.set(k,n+1);const o={...x,order:n};if(!o.key)o.key=itemKey(o.name);return o;});
 return c;
}
const snapshot=d=>JSON.stringify(serialize(d));
const D=()=>S.draft;
const itemById=id=>D().items.find(x=>x.id===id);
const colById=id=>D().collections.find(x=>x.id===id);
const rarById=id=>D().rarities.find(x=>x.id===id);

function loadDraft(force){
 const cfg=state.config.shop;
 if(!force&&S.draft&&S.gid===state.gid&&S.dirty)return;
 S.gid=state.gid;S.draft=normalize(cfg);S.base=snapshot(S.draft);S.dirty=false;S.errors=[];
 if(S.items.sel&&!itemById(S.items.sel))S.items.sel=null;
 if(S.cols.sel&&!colById(S.cols.sel))S.cols.sel=null;
 S.inv.stale=true;
}
function validate(d){
 const e=[],items=d.items;
 if(items.length>LIMITS.items)e.push({msg:'La boutique contient '+nf(items.length)+' articles : '+LIMITS.items+' au maximum. Supprimes-en '+nf(items.length-LIMITS.items)+'.',sec:'items'});
 if(d.collections.length>LIMITS.collections)e.push({msg:nf(d.collections.length)+' collections : '+LIMITS.collections+' au maximum.',sec:'collections'});
 if(d.rarities.length>LIMITS.rarities)e.push({msg:nf(d.rarities.length)+' raretés : '+LIMITS.rarities+' au maximum.',sec:'rarities'});
 d.rarities.forEach(r=>{if(!r.name.trim())e.push({msg:'Une rareté n’a pas de nom.',sec:'rarities'});});
 d.collections.forEach(c=>{if(!c.name.trim())e.push({msg:'Une collection n’a pas de nom.',sec:'collections',col:c.id});});
 const keys=new Map();
 for(const x of items){
  const name=String(x.name||'').trim();
  if(!name){e.push({msg:'Un article n’a pas de nom.',sec:'items',item:x.id});continue;}
  const k=itemKey(name);
  if(!k)e.push({msg:'Nom d’article invalide : « '+name+' ». Utilise au moins une lettre ou un chiffre.',sec:'items',item:x.id});
  else if(keys.has(k))e.push({msg:'Deux articles portent le même nom : « '+name+' ».',sec:'items',item:x.id});
  keys.set(k,x.id);
  if(!Number.isInteger(Number(x.price))||x.price<1||x.price>LIMITS.price)e.push({msg:'« '+name+' » : le prix doit être compris entre 1 et '+nf(LIMITS.price)+'.',sec:'items',item:x.id});
  if(x.type==='role'&&!x.role)e.push({msg:'« '+name+' » est de type Rôle : choisis le rôle donné à l’achat.',sec:'items',item:x.id});
 }
 if(d.enabled&&!items.length)e.push({msg:'Ajoute au moins un article avant d’activer la boutique.',sec:'items'});
 return e;
}

/* ---------- petits gabarits de champs ---------- */
function fText(b,label,val,o={}){const id=uid();return '<div class="ss-field'+(o.wide?' ss-wide':'')+'"><label for="'+id+'">'+esc(label)+'</label><input id="'+id+'" data-b="'+b+'" value="'+esc(val)+'" maxlength="'+(o.max||100)+'"'+(o.ph?' placeholder="'+esc(o.ph)+'"':'')+'>'+(o.help?'<p class="help">'+o.help+'</p>':'')+'</div>';}
function fArea(b,label,val,o={}){const id=uid();return '<div class="ss-field ss-wide"><label for="'+id+'">'+esc(label)+'</label><textarea id="'+id+'" data-b="'+b+'" maxlength="'+(o.max||1000)+'" rows="'+(o.rows||4)+'"'+(o.ph?' placeholder="'+esc(o.ph)+'"':'')+'>'+esc(val)+'</textarea>'+(o.help?'<p class="help">'+o.help+'</p>':'')+'</div>';}
function fNum(b,label,val,min,max,o={}){const id=uid();return '<div class="ss-field"><label for="'+id+'">'+esc(label)+'</label><input id="'+id+'" type="number" inputmode="numeric" data-b="'+b+'" data-num min="'+min+'" max="'+max+'" step="1" value="'+esc(val)+'">'+(o.help?'<p class="help">'+o.help+'</p>':'')+'</div>';}
function fSelect(b,label,opts,val,o={}){const id=uid();return '<div class="ss-field'+(o.wide?' ss-wide':'')+'"><label for="'+id+'">'+esc(label)+'</label><select id="'+id+'" data-b="'+b+'">'+(o.raw||opts.map(([v,l])=>'<option value="'+esc(v)+'"'+(String(v)===String(val)?' selected':'')+'>'+esc(l)+'</option>').join(''))+'</select>'+(o.help?'<p class="help">'+o.help+'</p>':'')+'</div>';}
function fSwitch(b,label,on,o={}){const id=uid();return '<div class="switchrow ss-switch'+(o.wide===false?'':' ss-wide')+'"><span><label for="'+id+'">'+esc(label)+'</label>'+(o.help?'<span class="help">'+o.help+'</span>':'')+'</span><input id="'+id+'" type="checkbox" data-b="'+b+'"'+(on?' checked':'')+'></div>';}
function fColor(b,label,val){const id=uid();return '<div class="ss-field ss-color"><label for="'+id+'">'+esc(label)+'</label><div class="ss-color__row"><input id="'+id+'" type="color" data-b="'+b+'" value="'+esc(val)+'"><input type="text" data-b="'+b+'" data-hex value="'+esc(val)+'" maxlength="7" spellcheck="false" aria-label="'+esc(label)+' (code hexadécimal)"></div></div>';}
function fRange(b,label,val,min,max,unit,o={}){const id=uid();return '<div class="ss-field ss-range"><label for="'+id+'">'+esc(label)+' <output data-out="'+b+'">'+esc(val)+esc(unit)+'</output></label><input id="'+id+'" type="range" data-b="'+b+'" data-num data-unit="'+esc(unit)+'" min="'+min+'" max="'+max+'" step="'+(o.step||1)+'" value="'+esc(val)+'">'+(o.help?'<p class="help">'+o.help+'</p>':'')+'</div>';}
function fEmoji(b,label,val){return '<div class="ss-field ss-emoji">'+emoField(b,esc(label),val)+'</div>';}
function imgTag(ref,alt=''){if(!ref)return '';const u=S.urls.get(S.gid+'|'+ref);return '<img data-ref="'+esc(ref)+'"'+(u?' src="'+esc(u)+'"':'')+' alt="'+esc(alt)+'" loading="lazy" decoding="async">';}
function fMedia(b,label,ref,slotName,o={}){
 const m=media(),ok=m&&state.gid,s=slot(slotName);
 return '<div class="ss-field ss-media'+(o.wide?' ss-wide':'')+'" data-media="'+b+'" data-slot="'+slotName+'"><span class="ss-label">'+esc(label)+'</span><div class="ss-media__box"><div class="ss-media__thumb ss-checker'+(o.wideThumb?' is-wide':'')+'">'+(ref?imgTag(ref,label):'<span class="ss-media__empty">'+svg('image')+'</span>')+'</div><div class="ss-media__info"><small>'+(ref?'Image choisie':'Aucune image')+' · conseillé '+esc(s.width)+' × '+esc(s.height)+' px</small><div class="ss-media__btns"><button type="button" data-media-pick'+(ok?'':' disabled')+'>'+(ref?'Changer':'Choisir une image')+'</button>'+(ref?'<button type="button" data-media-clear>Retirer</button>':'')+'</div>'+(ok?'':'<small class="ss-muted">'+(m?'Connecte un serveur pour utiliser ses images.':'Bibliothèque d’images indisponible pour le moment.')+'</small>')+'</div></div>'+(o.help?'<p class="help">'+o.help+'</p>':'')+'</div>';
}
function howto(lines){return '<details class="ss-howto"><summary>Comment ça marche ?</summary><div class="ss-howto__body"><ul>'+lines.map(l=>'<li>'+l+'</li>').join('')+'</ul></div></details>';}
function channelSelect(b,label,val,help){const items=state.channels.filter(c=>[0,5].includes(c.type));const id=uid();return '<div class="ss-field"><label for="'+id+'">'+esc(label)+'</label><select id="'+id+'" data-b="'+b+'">'+channelOptions(items,val,state.guild?'Aucun salon':'Connecte un serveur')+'</select>'+(help?'<p class="help">'+help+'</p>':'')+'</div>';}
function roleOptions(val){return optionList(state.roles.filter(r=>r.id!==state.gid&&!r.managed),val,state.guild?'Aucun rôle':'Connecte un serveur');}
const colOptions=(val,empty='Sans collection')=>'<option value="">'+esc(empty)+'</option>'+D().collections.map(c=>'<option value="'+esc(c.id)+'"'+(c.id===val?' selected':'')+'>'+esc((c.emoji?c.emoji+' ':'')+(c.name||'Sans nom'))+(c.active?'':' (inactive)')+'</option>').join('');
const rarOptions=(val,empty='Sans rareté')=>'<option value="">'+esc(empty)+'</option>'+D().rarities.map(r=>'<option value="'+esc(r.id)+'"'+(r.id===val?' selected':'')+'>'+esc(r.name||'Sans nom')+'</option>').join('');

/* ---------- page ---------- */
function page(){
 loadDraft(false);
 const p=modules.shop,d=D();
 return head(esc(p.name),esc(p.summary||p.desc))
 +'<div id="shopStudio" class="ss">'
 +(state.guild?'':'<div class="notice">Mode aperçu : tes réglages sont gardés sur cet appareil. Connecte-toi avec Discord pour utiliser les images, l’aperçu de l’inventaire et l’import ZIP.</div>')
 +'<div class="notice info">La boutique utilise la monnaie du module Économie virtuelle : active-la d’abord. Monnaie virtuelle uniquement, aucun achat réel.</div>'
 +'<section class="card ss-overview" data-overview>'+overview()+'</section>'
 +SECTIONS.map(([id,title,sub,ic])=>'<section class="card ss-sec'+(S.open[id]?' is-open':'')+'" id="ss-'+id+'" data-sec="'+id+'"><h2 class="ss-sec__h"><button type="button" class="ss-sec__toggle" data-sec-toggle="'+id+'" aria-expanded="'+!!S.open[id]+'" aria-controls="ss-body-'+id+'"><span class="tileicon">'+svg(ic)+'</span><span class="ss-sec__title"><strong>'+esc(title)+'</strong><small>'+esc(sub)+'</small></span><span class="ss-sec__count" data-count="'+id+'">'+countLabel(id)+'</span>'+svg('chev','ss-sec__chev')+'</button></h2><div class="ss-sec__body" id="ss-body-'+id+'"><div class="ss-sec__inner"'+(S.open[id]?'':' inert')+' data-body="'+id+'">'+(S.open[id]?sectionBody(id):'')+'</div></div></section>').join('')
 +'<div class="ss-savebar" data-savebar role="region" aria-label="Enregistrement">'+saveBar()+'</div>'
 +'</div>'+(state.guild?pubHistoryCard('shop'):'');
}
function countLabel(id){const d=D();if(id==='rarities')return nf(d.rarities.length)+' / '+LIMITS.rarities;if(id==='collections')return nf(d.collections.length)+' / '+LIMITS.collections;if(id==='items')return nf(d.items.length)+' / '+LIMITS.items;if(id==='general')return d.enabled?'Activée':'Désactivée';return '';}
function overview(){
 const d=D(),saved=state.config.shop||{};
 return '<div class="ss-overview__main"><div class="ss-overview__stats"><span class="tag'+(d.enabled&&state.guild?'':' pending')+'">'+(!state.guild?'Aperçu':d.enabled?'Activée':'Désactivée')+'</span><span class="ss-stat"><b>'+nf(d.items.length)+'</b> article'+(d.items.length>1?'s':'')+'</span><span class="ss-stat"><b>'+nf(d.collections.length)+'</b> collection'+(d.collections.length>1?'s':'')+'</span><span class="ss-stat"><b>'+nf(d.rarities.length)+'</b> rareté'+(d.rarities.length>1?'s':'')+'</span></div><p class="help">Dernière modification : '+(saved.updatedAt?esc(new Date(saved.updatedAt).toLocaleString('fr-FR')):'—')+' · '+(state.guild?'enregistrée sur ton serveur':'gardée sur cet appareil')+'</p></div>'
 +'<div class="ss-overview__actions">'+(state.guild?'<button type="button" data-publish>Publier sur Discord</button>':'')+'</div>'
 +(state.guild?'<div id="advShop" class="adv-aside ss-sales"><h3>Ventes</h3><p class="help">Chargement…</p></div>':'');
}
function saveBar(){
 const e=S.errors;
 return '<div class="ss-savebar__state"><span class="ss-dot'+(S.dirty?' is-dirty':'')+'" aria-hidden="true"></span><span data-save-text>'+(S.saving?'Enregistrement…':S.dirty?'Modifications non enregistrées':'Tout est enregistré')+'</span></div>'
 +(e.length?'<div class="ss-savebar__errors" role="alert"><strong>'+esc(e[0].msg)+'</strong>'+(e.length>1?'<small>et '+plural(e.length-1,'autre point','autres points')+' à corriger</small>':'')+((e[0].item||e[0].col||e[0].sec)?'<button type="button" data-err-go>Voir</button>':'')+'</div>':'')
 +'<div class="ss-savebar__actions"><button type="button" data-revert'+(S.dirty&&!S.saving?'':' disabled')+'>Annuler les modifications</button><button type="button" class="primary" data-save'+(S.saving?' disabled':'')+'>'+(state.guild?'Enregistrer':'Enregistrer le brouillon')+'</button></div>';
}

function sectionBody(id){
 const d=D(),b=d.buttons;
 if(id==='general')return howto(['Active la boutique et choisis le salon où publier son panneau, puis clique sur <b>Publier sur Discord</b>.','Le salon du journal reçoit une ligne à chaque achat : pratique pour remettre un lot à la main.','Sans salon de panneau, les membres utilisent <code>!boutique</code> et <code>!acheter nom</code>.'])
  +'<div class="ss-grid">'+fSwitch('cfg:enabled','Activer la boutique',d.enabled,{help:'Les membres peuvent acheter dès que la boutique est enregistrée et activée.'})
  +channelSelect('cfg:channel','Salon du panneau',d.channel,'Facultatif : le panneau y est publié avec son menu d’achat.')
  +channelSelect('cfg:logChannel','Salon du journal des achats',d.logChannel,'Facultatif, de préférence privé pour l’équipe.')
  +fText('cfg:title','Nom de la boutique',d.title,{max:100,ph:'Boutique',wide:true})
  +fArea('cfg:text','Description',d.text,{max:1000,ph:'Présente ta boutique en quelques mots…',help:'Affichée en haut de la première page du panneau. 1 000 caractères au maximum.'})
  +fText('cfg:footer','Pied de page',d.footer,{max:200,wide:true,help:'Petite ligne grise en bas du panneau.'})+'</div>';
 if(id==='look')return howto(['Le <b>logo</b> s’affiche en miniature à droite, la <b>bannière</b> en grand sous la liste.','La <b>couleur des embeds</b> colore la barre à gauche des messages ; la couleur principale sert aux cartes et au dashboard.','L’aperçu à droite se met à jour pendant que tu tapes. Il ressemble au vrai message, à quelques pixels près.'])
  +'<div class="ss-split"><div class="ss-grid">'
  +fMedia('cfg:logo','Logo',d.logo,'logo')+fMedia('cfg:banner','Bannière',d.banner,'banner',{wideThumb:true})
  +fColor('cfg:color','Couleur principale',d.color)+fColor('cfg:embedColor','Couleur des embeds',d.embedColor)
  +'<h3 class="ss-wide ss-sub">Boutons et menu</h3>'
  +fText('cfg:buttons.menuPlaceholder','Texte du menu d’achat',b.menuPlaceholder,{max:100,wide:true})
  +fText('cfg:buttons.buyLabel','Bouton de confirmation',b.buyLabel,{max:80})+fEmoji('cfg:buttons.buyEmoji','Émoji du bouton de confirmation',b.buyEmoji)
  +'<div class="ss-emojis ss-wide">'+fEmoji('cfg:buttons.prevEmoji','Précédent',b.prevEmoji)+fEmoji('cfg:buttons.nextEmoji','Suivant',b.nextEmoji)+fEmoji('cfg:buttons.homeEmoji','Accueil',b.homeEmoji)+fEmoji('cfg:buttons.refreshEmoji','Actualiser',b.refreshEmoji)+fEmoji('cfg:buttons.shareEmoji','Partager',b.shareEmoji)+'</div>'
  +'<p class="help ss-wide">Accueil, Actualiser et Partager apparaissent sous la carte d’inventaire.</p>'
  +'</div><aside class="ss-preview" aria-label="Aperçu du panneau Discord"><p class="eyebrow">Aperçu en direct</p><div data-embed></div></aside></div>';
 if(id==='rarities')return howto(['Crée jusqu’à '+LIMITS.rarities+' raretés (Commun, Rare, Légendaire…) avec leur couleur.','Glisse les poignées ou utilise les flèches pour les ranger de la plus courante à la plus rare.','Supprimer une rareté ne supprime aucun article : ils repassent simplement sans rareté.'])
  +'<ul class="ss-list ss-rarities" data-list="rarities">'+rarityRows()+'</ul>'
  +'<div class="ss-addrow"><button type="button" class="primary" data-rar-add'+(d.rarities.length>=LIMITS.rarities?' disabled':'')+'>'+svg('plus')+'Ajouter une rareté</button><span class="help">'+(d.rarities.length>=LIMITS.rarities?'Limite de '+LIMITS.rarities+' raretés atteinte.':nf(LIMITS.rarities-d.rarities.length)+' restantes')+'</span></div>';
 if(id==='collections')return howto(['Une collection regroupe des articles : elle a sa page dans la boutique et dans l’inventaire, avec sa progression.','Choisis ses articles dans la liste à cocher. Un article appartient à une seule collection.','Une collection <b>inactive</b> disparaît de la boutique et des cartes, mais ses objets restent dans les inventaires.','Les articles sans collection sont regroupés dans « Autres objets ».'])
  +'<div class="ss-master"><div class="ss-master__list"><ul class="ss-list" data-list="collections">'+collectionRows()+'</ul><div class="ss-addrow"><button type="button" class="primary" data-col-add'+(d.collections.length>=LIMITS.collections?' disabled':'')+'>'+svg('plus')+'Nouvelle collection</button><span class="help">'+(d.collections.length>=LIMITS.collections?'Limite de '+LIMITS.collections+' collections atteinte.':nf(d.collections.length)+' / '+LIMITS.collections)+'</span></div></div><div class="ss-master__side" data-side="collections"></div></div>';
 if(id==='items')return howto(['Ajoute tes articles, puis clique sur l’un d’eux pour le modifier : prix, image, collection, rareté, stock…','Recherche et filtres t’aident à t’y retrouver, même avec '+LIMITS.items+' articles.','Glisse la poignée ⋮⋮ ou utilise ↑ ↓ pour changer l’ordre d’affichage dans la boutique.','<b>Stock 0</b> et <b>limite 0</b> signifient « sans limite ».'])
  +'<div class="ss-toolbar"><label class="ss-search"><span class="visually-hidden">Rechercher un article</span>'+svg('search')+'<input type="search" data-filter="q" placeholder="Rechercher un article…" value="'+esc(S.items.q)+'"></label>'
  +'<select data-filter="col" aria-label="Filtrer par collection"><option value="*">Toutes les collections</option><option value=""'+(S.items.col===''?' selected':'')+'>Sans collection</option>'+d.collections.map(c=>'<option value="'+esc(c.id)+'"'+(S.items.col===c.id?' selected':'')+'>'+esc(c.name||'Sans nom')+'</option>').join('')+'</select>'
  +'<select data-filter="rar" aria-label="Filtrer par rareté"><option value="*">Toutes les raretés</option><option value=""'+(S.items.rar===''?' selected':'')+'>Sans rareté</option>'+d.rarities.map(r=>'<option value="'+esc(r.id)+'"'+(S.items.rar===r.id?' selected':'')+'>'+esc(r.name||'Sans nom')+'</option>').join('')+'</select>'
  +'<select data-filter="type" aria-label="Filtrer par type"><option value="*">Tous les types</option>'+TYPES.map(([v,l])=>'<option value="'+v+'"'+(S.items.type===v?' selected':'')+'>'+esc(l)+'</option>').join('')+'</select>'
  +'<button type="button" class="primary" data-item-add'+(d.items.length>=LIMITS.items?' disabled':'')+'>'+svg('plus')+'Ajouter un article</button></div>'
  +'<div class="ss-master"><div class="ss-master__list" data-items-wrap>'+itemListInner()+'</div><div class="ss-master__side" data-side="items"></div></div>';
 if(id==='inventory')return inventoryBody();
 if(id==='library')return howto(['Importe tes images une fois, puis réutilise-les pour le logo, les bannières, les articles et les fonds.','PNG, JPEG ou WebP, 2 Mo maximum chacune, 800 images par serveur. La transparence des PNG est conservée.','« Nettoyer » supprime les images que la boutique n’utilise plus.'])
  +'<div class="ss-library" data-library>'+(media()&&state.gid?'':'<p class="ss-empty">'+(state.gid?'La bibliothèque d’images n’est pas disponible pour le moment. Recharge la page dans un instant.':'Connecte-toi et choisis un serveur pour gérer ses images.')+'</p>')+'</div>';
 if(id==='zip')return zipBody();
 return '';
}

/* ---------- raretés ---------- */
function rarityRows(){
 const d=D();if(!d.rarities.length)return '<li class="ss-empty">Aucune rareté pour l’instant.</li>';
 const used=new Map();for(const x of d.items)if(x.rarity)used.set(x.rarity,(used.get(x.rarity)||0)+1);
 return d.rarities.map((r,i)=>'<li class="ss-row ss-rar" data-id="'+esc(r.id)+'" data-rid="'+esc(r.id)+'">'+handle(r.name||'rareté')
  +'<input type="color" data-b="rar:color" value="'+esc(r.color)+'" aria-label="Couleur de « '+esc(r.name)+' »">'
  +'<input class="ss-rar__name" data-b="rar:name" value="'+esc(r.name)+'" maxlength="40" placeholder="Nom de la rareté" aria-label="Nom de la rareté">'
  +'<small class="ss-rar__used">'+plural(used.get(r.id)||0,'article','articles')+'</small>'
  +tools('rar',i,d.rarities.length,false)+'</li>').join('');
}
function handle(name){return '<button type="button" class="ss-handle" data-drag aria-label="Déplacer « '+esc(name)+' » (flèches haut et bas)" title="Glisser pour déplacer">'+svg('drag')+'</button>';}
function tools(kind,i,n,dup){return '<span class="ss-tools"><button type="button" class="ss-icon" data-move="-1" aria-label="Monter"'+(i===0?' disabled':'')+'>'+svg('up')+'</button><button type="button" class="ss-icon" data-move="1" aria-label="Descendre"'+(i===n-1?' disabled':'')+'>'+svg('down')+'</button>'+(dup?'<button type="button" class="ss-icon" data-dup aria-label="Dupliquer">'+svg('copy')+'</button>':'')+'<button type="button" class="ss-icon ss-danger" data-del aria-label="Supprimer">'+svg('trash')+'</button></span>';}

/* ---------- collections ---------- */
function collectionRows(){
 const d=D();if(!d.collections.length)return '<li class="ss-empty">Aucune collection. Les articles sont tous dans « Autres objets ».</li>';
 const count=new Map();for(const x of d.items)if(x.collection)count.set(x.collection,(count.get(x.collection)||0)+1);
 return d.collections.map((c,i)=>'<li class="ss-row ss-colrow'+(S.cols.sel===c.id?' is-sel':'')+(c.active?'':' is-off')+'" data-id="'+esc(c.id)+'">'+handle(c.name||'collection')
  +'<button type="button" class="ss-row__main" data-open aria-expanded="'+(S.cols.sel===c.id)+'"><span class="ss-swatch" style="--sw:'+esc(c.color)+'">'+(c.emoji?emo(c.emoji):'')+'</span><span class="ss-row__text"><strong>'+esc(c.name||'Sans nom')+'</strong><small>'+plural(count.get(c.id)||0,'article','articles')+(c.active?'':' · inactive')+'</small></span></button>'
  +tools('col',i,d.collections.length,false)+'</li>').join('');
}
function collectionEditor(){
 const c=colById(S.cols.sel);
 if(!c)return '<div class="ss-placeholder">'+svg('folder')+'<p>Choisis une collection pour la modifier.</p></div>';
 return '<div class="ss-editor" data-editor="collections"><div class="ss-editor__head"><h3>'+esc(c.name||'Collection')+'</h3><button type="button" class="ss-icon" data-editor-close aria-label="Fermer l’éditeur">'+svg('x')+'</button></div><div class="ss-grid">'
  +fText('col:name','Nom',c.name,{max:80,wide:true})+fArea('col:description','Description',c.description,{max:500,rows:3})
  +fEmoji('col:emoji','Émoji',c.emoji)+fColor('col:color','Couleur',c.color)
  +fMedia('col:banner','Bannière de la collection',c.banner,'collectionBanner',{wide:true,wideThumb:true})
  +fSwitch('col:active','Collection active',c.active,{help:'Inactive : masquée dans la boutique et les cartes.'})
  +'<div class="ss-wide ss-colitems"><div class="ss-colitems__head"><strong>Articles de la collection</strong><small data-colcount></small></div><label class="ss-search"><span class="visually-hidden">Rechercher un article à ajouter</span>'+svg('search')+'<input type="search" data-col-q placeholder="Rechercher un article…" value="'+esc(S.cols.q)+'"></label><div class="ss-checklist" data-checklist role="group" aria-label="Articles de la collection">'+checklist(c)+'</div></div>'
  +'</div><div class="ss-editor__foot"><button type="button" class="ss-danger" data-col-delete>'+svg('trash')+'Supprimer la collection</button></div></div>';
}
function checklist(c){
 const q=norm(S.cols.q),names=new Map(D().collections.map(x=>[x.id,x.name||'Sans nom']));
 const list=D().items.filter(x=>!q||norm(x.name).includes(q));
 if(!D().items.length)return '<p class="ss-empty">Ajoute d’abord des articles dans la section Articles.</p>';
 if(!list.length)return '<p class="ss-empty">Aucun article trouvé.</p>';
 return list.map(x=>'<label class="ss-check"><input type="checkbox" data-col-item="'+esc(x.id)+'"'+(x.collection===c.id?' checked':'')+'><span>'+(x.emoji?emo(x.emoji)+' ':'')+esc(x.name||'Sans nom')+'</span>'+(x.collection&&x.collection!==c.id?'<small>dans « '+esc(names.get(x.collection))+' »</small>':'')+'</label>').join('');
}

/* ---------- articles ---------- */
function filtered(){
 const {q,col,rar,type}=S.items,nq=norm(q.trim());
 return D().items.filter(x=>(col==='*'||x.collection===col)&&(rar==='*'||x.rarity===rar)&&(type==='*'||x.type===type)&&(!nq||norm(x.name+' '+x.description).includes(nq)));
}
function itemListInner(){
 const all=D().items,list=filtered(),pages=Math.max(1,Math.ceil(list.length/PER_PAGE));
 S.items.page=Math.min(Math.max(0,S.items.page),pages-1);
 const start=S.items.page*PER_PAGE,rows=list.slice(start,start+PER_PAGE);
 const cols=new Map(D().collections.map(c=>[c.id,c])),rars=new Map(D().rarities.map(r=>[r.id,r]));
 const filteredOn=list.length!==all.length;
 return '<p class="help ss-listinfo" aria-live="polite">'+(filteredOn?nf(list.length)+' sur '+plural(all.length,'article','articles'):plural(all.length,'article','articles'))+' · '+LIMITS.items+' au maximum</p>'
 +'<ul class="ss-list ss-items" data-list="items">'+(rows.length?rows.map((x,j)=>{const c=cols.get(x.collection),r=rars.get(x.rarity),idx=start+j;
  return '<li class="ss-row ss-itemrow'+(S.items.sel===x.id?' is-sel':'')+'" data-id="'+esc(x.id)+'">'+handle(x.name||'article')
  +'<button type="button" class="ss-row__main" data-open aria-expanded="'+(S.items.sel===x.id)+'"><span class="ss-thumb ss-checker">'+(x.image?imgTag(x.image):x.emoji?emo(x.emoji):svg('bag'))+'</span><span class="ss-row__text"><strong>'+esc(x.name||'Sans nom')+'</strong><small><b>'+nf(x.price)+'</b> · '+esc(c?c.name||'Sans nom':'Sans collection')+(r?' · <span class="ss-rardot" style="--sw:'+esc(r.color)+'"></span>'+esc(r.name):'')+' · '+esc(TYPE_NAME[x.type])+'</small></span></button>'
  +tools('item',idx,list.length,true)+'</li>';}).join(''):'<li class="ss-empty">'+(all.length?'Aucun article ne correspond à ta recherche.':'Aucun article pour l’instant. Clique sur « Ajouter un article ».')+'</li>')+'</ul>'
 +(pages>1?'<nav class="ss-pager" aria-label="Pages des articles"><button type="button" data-page="-1"'+(S.items.page===0?' disabled':'')+'>Précédent</button><span>Page '+(S.items.page+1)+' / '+pages+'</span><button type="button" data-page="1"'+(S.items.page>=pages-1?' disabled':'')+'>Suivant</button></nav>':'');
}
function itemEditor(){
 const x=itemById(S.items.sel);
 if(!x)return '<div class="ss-placeholder">'+svg('bag')+'<p>Choisis un article pour le modifier.</p></div>';
 const same=D().items.filter(y=>y.collection===x.collection),pos=same.indexOf(x)+1;
 return '<div class="ss-editor" data-editor="items"><div class="ss-editor__head"><h3>'+esc(x.name||'Article')+'</h3><button type="button" class="ss-icon" data-editor-close aria-label="Fermer l’éditeur">'+svg('x')+'</button></div><div class="ss-grid">'
  +fText('item:name','Nom',x.name,{max:60,wide:true})
  +fNum('item:price','Prix',x.price,1,LIMITS.price,{help:'En '+esc(currency())+'.'})
  +fEmoji('item:emoji','Émoji',x.emoji)
  +fArea('item:description','Description',x.description,{max:200,rows:3})
  +fMedia('item:image','Image',x.image,'item',{wide:true,help:'Le damier montre les zones transparentes : elles le restent sur Discord.'})
  +fSelect('item:collection','Collection',[],x.collection,{raw:colOptions(x.collection)})
  +fSelect('item:rarity','Rareté',[],x.rarity,{raw:rarOptions(x.rarity)})
  +'<div class="ss-field"><label for="ss-pos">Position dans sa collection</label><input id="ss-pos" type="number" inputmode="numeric" data-position min="1" max="'+same.length+'" value="'+pos+'"><p class="help">Sur '+same.length+'.</p></div>'
  +fSelect('item:type','Type',TYPES,x.type)
  +fSelect('item:role','Rôle donné à l’achat',[],x.role,{raw:roleOptions(x.role),help:x.type==='role'?'Obligatoire pour un article de type Rôle.':'Facultatif. Le rôle d’Opale doit être au-dessus.'})
  +fNum('item:stock','Stock',x.stock,0,LIMITS.stock,{help:'0 = illimité.'})
  +fNum('item:limit','Limite par membre',x.limit,0,LIMITS.perMember,{help:'0 = illimité.'})
  +fSwitch('item:multiple','Plusieurs exemplaires possibles',x.multiple,{help:'Désactivé : un seul exemplaire par membre.'})
  +fSwitch('item:progress','Compte dans la progression',x.progress,{help:'Pris en compte dans la progression de sa collection.'})
  +'</div><div class="ss-editor__foot"><button type="button" data-item-dup>'+svg('copy')+'Dupliquer</button><button type="button" class="ss-danger" data-item-delete>'+svg('trash')+'Supprimer</button></div></div>';
}

/* ---------- inventaire ---------- */
function invGroups(){const d=D(),g=d.collections.filter(c=>c.active).map(c=>[c.id,(c.emoji?c.emoji+' ':'')+(c.name||'Sans nom')]);if(d.items.some(x=>!x.collection||!colById(x.collection)))g.push(['','Autres objets']);return g;}
function inventoryBody(){
 const v=D().inventory,s=v.show;
 const pages=[['0','Accueil'],...invGroups().map(([,n],i)=>[String(i+1),n])];
 if(S.inv.page>=pages.length)S.inv.page=0;
 return howto(['Ces réglages dessinent la carte envoyée par <code>!inventaire</code> et <code>/inventaire</code> : une page d’accueil, puis une page par collection.','L’aperçu est dessiné par Opale avec des données fictives : choisis Vide, Partiel ou Complet pour voir chaque cas.','Le solde n’est jamais montré dans un partage public sans l’accord du membre.'])
 +'<div class="ss-split ss-split--inv"><div class="ss-grid">'
 +fSwitch('cfg:inventory.cards','Inventaire en cartes illustrées',v.cards,{help:'Désactivé : inventaire en texte, page par page.'})
 +'<h3 class="ss-wide ss-sub">Fonds</h3>'
 +fMedia('cfg:inventory.bg','Fond de l’accueil',v.bg,'inventoryBg',{wideThumb:true})+fMedia('cfg:inventory.collectionBg','Fond des pages de collection',v.collectionBg,'collectionBg',{wideThumb:true})
 +'<h3 class="ss-wide ss-sub">Couleurs</h3><div class="ss-colors ss-wide">'
 +fColor('cfg:inventory.bgColor','Fond',v.bgColor)+fColor('cfg:inventory.textColor','Texte',v.textColor)+fColor('cfg:inventory.mutedColor','Texte secondaire',v.mutedColor)+fColor('cfg:inventory.boxColor','Encadrés',v.boxColor)+fColor('cfg:inventory.barColor','Barres',v.barColor)+fColor('cfg:inventory.barTrack','Fond des barres',v.barTrack)+fColor('cfg:inventory.qtyColor','Quantités',v.qtyColor)+fColor('cfg:inventory.silhouetteColor','Silhouettes',v.silhouetteColor)+'</div>'
 +fRange('cfg:inventory.boxOpacity','Opacité des encadrés',v.boxOpacity,0,100,' %')+fRange('cfg:inventory.silhouetteOpacity','Opacité des silhouettes',v.silhouetteOpacity,0,100,' %')
 +'<h3 class="ss-wide ss-sub">Texte et grille</h3>'
 +fSelect('cfg:inventory.font','Police',FONTS,v.font)+fSelect('cfg:inventory.align','Position de la grille',[['center','Centrée'],['start','Alignée à gauche']],v.align)
 +fRange('cfg:inventory.perRow','Objets par ligne',v.perRow,3,8,'')+fRange('cfg:inventory.rows','Lignes par page',v.rows,1,5,'')
 +fRange('cfg:inventory.itemSize','Taille des objets',v.itemSize,64,180,' px',{step:2})+fRange('cfg:inventory.gap','Espacement',v.gap,4,48,' px')+fRange('cfg:inventory.padding','Marges',v.padding,16,96,' px',{step:2})
 +'<h3 class="ss-wide ss-sub">Éléments affichés</h3><div class="ss-shows ss-wide">'+SHOW.map(([k,l])=>fSwitch('cfg:inventory.show.'+k,l,s[k],{wide:false,help:k==='balance'?'Toujours masqué dans un partage public, sauf accord du membre.':''})).join('')+'</div>'
 +'</div><aside class="ss-preview ss-invprev" aria-label="Aperçu de la carte d’inventaire"><p class="eyebrow">Aperçu de la carte</p>'
 +'<div class="ss-invprev__controls"><div class="ss-seg" role="group" aria-label="Scénario">'+[['empty','Vide'],['partial','Partiel'],['full','Complet']].map(([k,l])=>'<button type="button" data-scenario="'+k+'" aria-pressed="'+(S.inv.scenario===k)+'">'+l+'</button>').join('')+'</div>'
 +'<select data-invpage aria-label="Page de l’inventaire">'+pages.map(([v2,l])=>'<option value="'+v2+'"'+(String(S.inv.page)===v2?' selected':'')+'>'+esc(l)+'</option>').join('')+'</select></div>'
 +'<div class="ss-invprev__frame" data-invframe>'+(state.guild?'<div class="ss-invprev__img"><img data-invimg alt="Aperçu de la carte d’inventaire"'+(S.inv.url?' src="'+esc(S.inv.url)+'"':' hidden')+'></div><div class="ss-loader" data-invload hidden><span></span>Dessin de l’aperçu…</div><p class="ss-invprev__msg" data-invmsg'+(S.inv.url?' hidden':'')+'>L’aperçu apparaît ici.</p>':'<p class="ss-invprev__msg">L’aperçu de la carte est dessiné par Opale sur ton serveur. Connecte-toi avec Discord et choisis un serveur pour le voir ; tes réglages restent modifiables ici.</p>')+'</div>'
 +'<div class="ss-dbuttons ss-invbtns" data-invbtns>'+invButtons()+'</div><p class="help">Boutons sous la carte sur Discord.</p></aside></div>';
}
function invButtons(){const b=D().buttons;return [['prevEmoji','Précédent'],['homeEmoji','Accueil'],['nextEmoji','Suivant'],['refreshEmoji','Actualiser'],['shareEmoji','Partager']].map(([k,l])=>'<span class="ss-dbtn" title="'+l+'">'+(emo(b[k])||esc(l))+'</span>').join('');}
function scheduleInv(now){
 S.inv.stale=true;clearTimeout(S.inv.timer);
 if(!S.open.inventory||!state.guild||!document.querySelector('[data-invframe]'))return;
 S.inv.timer=setTimeout(fetchInv,now?0:600);
}
async function fetchInv(){
 const frame=document.querySelector('[data-invframe]');if(!frame||!state.guild)return;
 S.inv.ctrl?.abort();const ctrl=new AbortController();S.inv.ctrl=ctrl;
 const load=frame.querySelector('[data-invload]'),msg=frame.querySelector('[data-invmsg]'),img=frame.querySelector('[data-invimg]');
 load.hidden=false;frame.classList.add('is-loading');
 try{
  const r=await fetch('/api/guilds/'+state.gid+'/shoppreview',{method:'POST',signal:ctrl.signal,headers:{'Content-Type':'application/json','X-CSRF-Token':state.session?.csrf||''},body:JSON.stringify({config:serialize(D()),scenario:S.inv.scenario,page:Number(S.inv.page)||0})});
  if(!r.ok){let m='';try{m=(await r.json()).error;}catch{}throw Error(m||httpMessage(r.status));}
  const blob=await r.blob();if(ctrl.signal.aborted)return;
  const url=URL.createObjectURL(blob);if(S.inv.url)URL.revokeObjectURL(S.inv.url);S.inv.url=url;S.inv.stale=false;
  const cur=document.querySelector('[data-invimg]');if(cur){cur.src=url;cur.hidden=false;}
  const m2=document.querySelector('[data-invmsg]');if(m2)m2.hidden=true;
 }catch(e){if(e.name==='AbortError')return;const m2=document.querySelector('[data-invmsg]');if(m2){m2.hidden=false;m2.textContent='Aperçu indisponible : '+e.message;}if(!S.inv.url&&img)img.hidden=true;}
 finally{if(S.inv.ctrl===ctrl){const f=document.querySelector('[data-invframe]');if(f){f.classList.remove('is-loading');const l=f.querySelector('[data-invload]');if(l)l.hidden=true;}}}
 void msg;
}

/* ---------- ZIP ---------- */
function zipBody(){
 const z=S.zip,ok=!!state.guild;
 return howto(['<b>Exporter</b> télécharge la boutique enregistrée : réglages, collections, raretés, articles et images. Jamais les soldes ni les inventaires.','Le <b>modèle vierge</b> contient un fichier <code>boutique.json</code> à remplir et un dossier pour tes images.','<b>Importer</b> montre d’abord un résumé. « Fusionner » ajoute les nouveautés à ta boutique ; « Remplacer » remplace toute la boutique par le contenu du ZIP.'])
 +'<div class="ss-zip"><div class="ss-zip__card"><h3>Exporter</h3><p class="help">Version enregistrée de la boutique, au format ZIP.</p><button type="button" data-zip-export'+(ok?'':' disabled')+'>Exporter la boutique</button></div>'
 +'<div class="ss-zip__card"><h3>Modèle vierge</h3><p class="help">Pour préparer une boutique complète hors ligne.</p><button type="button" data-zip-template>Télécharger le modèle</button></div>'
 +'<div class="ss-zip__card ss-wide"><h3>Importer un ZIP</h3><p class="help">60 Mo au maximum.'+(ok?'':' Connecte un serveur pour importer.')+'</p><label class="button ss-file'+(ok?'':' is-disabled')+'"><input type="file" accept=".zip,application/zip" data-zip-file'+(ok?'':' disabled')+'>Choisir un fichier ZIP</label><div data-zip-result aria-live="polite">'+(z?zipSummary(z):'')+'</div></div></div>';
}
const count=v=>Array.isArray(v)?v.length:Number.isFinite(Number(v))?Number(v):0;
function zipSummary(z){
 if(z.loading)return '<div class="ss-loader"><span></span>'+esc(z.loading)+'</div>';
 if(z.error)return '<p class="notice">'+esc(z.error)+'</p>';
 const p=z.preview||{},row=(label,o)=>'<tr><th scope="row">'+label+'</th><td>'+nf(count(o?.added))+'</td><td>'+nf(count(o?.duplicates))+'</td></tr>';
 const names=(o)=>Array.isArray(o?.duplicates)?o.duplicates.slice(0,8).map(x=>typeof x==='string'?x:x?.name||'').filter(Boolean):[];
 const dup=names(p.items),warn=Array.isArray(p.warnings)?p.warnings:[];
 return '<div class="ss-zipsum"><p><b>'+esc(z.name)+'</b> · '+esc((z.size/1048576).toLocaleString('fr-FR',{maximumFractionDigits:1}))+' Mo</p>'
 +'<table class="ss-table"><thead><tr><th></th><th>Nouveaux</th><th>Doublons</th></tr></thead><tbody>'+row('Articles',p.items)+row('Collections',p.collections)+row('Raretés',p.rarities)+'</tbody></table>'
 +'<p class="help">'+plural(count(p.images),'image','images')+' dans le fichier.'+(dup.length?' Doublons : '+dup.map(esc).join(', ')+(count(p.items?.duplicates)>dup.length?'…':'')+'.':'')+'</p>'
 +(warn.length?'<div class="notice"><div><b>À vérifier</b><ul>'+warn.slice(0,10).map(w=>'<li>'+esc(typeof w==='string'?w:w?.message||JSON.stringify(w))+'</li>').join('')+'</ul>'+(warn.length>10?'<small>et '+nf(warn.length-10)+' autres</small>':'')+'</div></div>':'')
 +'<fieldset class="ss-modes"><legend>Comment importer ?</legend><label class="ss-radio"><input type="radio" name="ssZipMode" value="merge"'+(z.mode!=='replace'?' checked':'')+'><span><b>Fusionner</b><small>Ajoute les nouveaux éléments ; les doublons gardent leur version actuelle.</small></span></label><label class="ss-radio"><input type="radio" name="ssZipMode" value="replace"'+(z.mode==='replace'?' checked':'')+'><span><b>Remplacer</b><small>Toute la boutique est remplacée par le contenu du ZIP.</small></span></label></fieldset>'
 +'<div class="actions"><button type="button" data-zip-cancel>Annuler</button><button type="button" class="primary" data-zip-import>Importer</button></div></div>';
}
function drawZip(){const box=document.querySelector('[data-zip-result]');if(box)box.innerHTML=S.zip?zipSummary(S.zip):'';}
async function fetchBlob(url){const r=await fetch(url,{credentials:'same-origin'});if(!r.ok){let m='';try{m=(await r.json()).error;}catch{}throw Error(m||httpMessage(r.status));}const cd=r.headers.get('content-disposition')||'';const m=/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(cd);return {blob:await r.blob(),name:m?decodeURIComponent(m[1]):''};}
function saveBlob(blob,name){const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);}
const toBase64=file=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).replace(/^data:[^,]*,/,''));r.onerror=()=>reject(Error('Lecture du fichier impossible.'));r.readAsDataURL(file);});
async function zipFile(file){
 if(!file)return;
 if(!/\.zip$/i.test(file.name)&&!/zip/.test(file.type)){toast('Choisis un fichier .zip.');return;}
 if(file.size>ZIP_MAX){toast('Fichier trop lourd : 60 Mo au maximum.');return;}
 const gid=state.gid;S.zip={name:file.name,size:file.size,loading:'Lecture du fichier…'};drawZip();
 try{
  const data=await toBase64(file);S.zip.loading='Analyse du contenu…';drawZip();
  const preview=await api('/api/guilds/'+gid+'/shopzip/preview',{method:'POST',body:JSON.stringify({data})});
  if(gid!==state.gid)return;S.zip={name:file.name,size:file.size,data,preview,mode:'merge'};
 }catch(e){S.zip={name:file.name,size:file.size,error:e.message};}
 drawZip();
}
async function zipImport(){
 const z=S.zip;if(!z?.data)return;
 const mode=document.querySelector('input[name="ssZipMode"]:checked')?.value==='replace'?'replace':'merge';z.mode=mode;
 if(!confirm(mode==='replace'?'Remplacer TOUTE la boutique par le contenu du ZIP ? Les articles, collections et raretés actuels seront remplacés. Les inventaires des membres ne changent pas.':'Fusionner le contenu du ZIP avec ta boutique ?'))return;
 if(S.dirty&&!confirm('Tes modifications non enregistrées seront perdues. Continuer ?'))return;
 const gid=state.gid;const keep={...z};S.zip={...z,loading:'Importation en cours…'};drawZip();
 try{
  const r=await api('/api/guilds/'+gid+'/shopzip/import',{method:'POST',body:JSON.stringify({data:z.data,mode})});
  if(gid!==state.gid)return;
  let shop=isObj(r?.config)&&!r.config.shop?r.config:isObj(r?.shop)?r.shop:Array.isArray(r?.items)?r:null;
  if(!shop){const g=await api('/api/guilds/'+gid);shop=g?.config?.shop;}
  if(shop)state.config.shop=shop;
  S.zip=null;S.dirty=false;loadDraft(true);refreshAll();toast('Boutique importée'+(r?.message?' : '+r.message:'.'));
 }catch(e){S.zip={...keep,error:null};drawZip();toast(e.message);}
}

/* ---------- aperçu Discord ---------- */
function shopOrder(){const d=D(),act=d.collections.filter(c=>c.active),out=[];const seen=new Set(act.map(c=>c.id));for(const c of act)for(const x of d.items)if(x.collection===c.id)out.push(x);for(const x of d.items)if(!x.collection||!colById(x.collection))out.push(x);void seen;return out;}
function drawEmbed(){
 const box=document.querySelector('[data-embed]');if(!box)return;
 const d=D(),b=d.buttons,list=shopOrder(),pages=Math.max(1,Math.ceil(list.length/SHOP_PAGE));
 S.embedPage=Math.min(Math.max(0,S.embedPage),pages-1);
 const rows=list.slice(S.embedPage*SHOP_PAGE,(S.embedPage+1)*SHOP_PAGE),cols=new Map(d.collections.map(c=>[c.id,c])),rars=new Map(d.rarities.map(r=>[r.id,r])),cur=currency();
 let last=null;
 const lines=rows.map(x=>{const c=cols.get(x.collection),key=c?c.id:'';let h='';if(key!==last&&(d.collections.length)){h='<div class="ss-em__group">'+esc(c?((c.emoji?c.emoji+' ':'')+(c.name||'Sans nom')):'Autres objets')+'</div>';last=key;}const r=rars.get(x.rarity);
  return h+'<div class="ss-em__item">'+(x.emoji?emo(x.emoji)+' ':'')+'<b>'+esc(x.name||'Sans nom')+'</b> — '+esc(nf(x.price))+' '+esc(cur)+(r?' <span class="ss-em__rar" style="color:'+esc(r.color)+'">◆ '+esc(r.name)+'</span>':'')+(x.description?'<div class="ss-em__desc">'+esc(x.description)+'</div>':'')+(x.stock>0||x.limit>0||x.role?'<div class="ss-em__meta">'+[x.role?'donne un rôle':'',x.stock>0?nf(x.stock)+' en stock':'',x.limit>0?x.limit+' par membre':''].filter(Boolean).join(' · ')+'</div>':'')+'</div>';}).join('');
 const time=new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
 const first=rows[0];
 box.innerHTML='<div class="ss-discord"><div class="ss-dmsg"><img class="ss-dmsg__av" src="/assets/opale.png" alt=""><div class="ss-dmsg__body"><div class="ss-dmsg__head"><strong>Opale</strong><span class="botbadge">APP</span><small>Aujourd’hui à '+time+'</small></div>'
 +'<div class="ss-embed" style="--bar:'+esc(d.embedColor)+'"><div class="ss-embed__main"><div class="ss-embed__title">'+esc(d.title||'Boutique')+'</div><div class="ss-embed__desc">'+(d.text&&S.embedPage===0?'<p>'+esc(d.text).replace(/\n/g,'<br>')+'</p>':'')+(lines||'<p class="ss-em__empty">La boutique est vide pour le moment.</p>')+'</div></div>'
 +(d.logo?'<div class="ss-embed__thumb">'+imgTag(d.logo,'Logo')+'</div>':'')
 +(d.banner?'<div class="ss-embed__image">'+imgTag(d.banner,'Bannière')+'</div>':'')
 +'<div class="ss-embed__footer">'+esc((pages>1?'Page '+(S.embedPage+1)+'/'+pages+' · '+list.length+' objets · ':'')+(d.footer||''))+'</div></div>'
 +'<div class="ss-dselect"><span>'+esc(b.menuPlaceholder||'Acheter un objet…')+(pages>1?' (page '+(S.embedPage+1)+'/'+pages+')':'')+'</span>'+svg('chev')+'</div>'
 +(pages>1?'<div class="ss-dbuttons"><button type="button" class="ss-dbtn" data-embed-page="-1"'+(S.embedPage===0?' disabled':'')+' aria-label="Page précédente de l’aperçu">'+(emo(b.prevEmoji)||'◀')+'</button><span class="ss-dbtn is-off">'+(S.embedPage+1)+' / '+pages+'</span><button type="button" class="ss-dbtn" data-embed-page="1"'+(S.embedPage>=pages-1?' disabled':'')+' aria-label="Page suivante de l’aperçu">'+(emo(b.nextEmoji)||'▶')+'</button></div>':'')
 +'</div></div>'
 +(first?'<p class="ss-discord__note">Quand un membre choisit un objet :</p><div class="ss-dmsg is-eph"><img class="ss-dmsg__av" src="/assets/opale.png" alt=""><div class="ss-dmsg__body"><div class="ss-dmsg__head"><strong>Opale</strong><span class="botbadge">APP</span></div><div class="ss-embed" style="--bar:'+esc(d.embedColor)+'"><div class="ss-embed__main"><div class="ss-embed__title">'+(first.emoji?emo(first.emoji)+' ':'')+esc(first.name||'Sans nom')+'</div><div class="ss-embed__desc"><p>'+esc(nf(first.price))+' '+esc(cur)+'</p></div></div>'+(first.image?'<div class="ss-embed__thumb">'+imgTag(first.image)+'</div>':'')+'</div><div class="ss-dbuttons"><span class="ss-dbtn is-green">'+emo(b.buyEmoji)+esc(b.buyLabel||'Confirmer l’achat')+'</span></div><small class="ss-eph">Seul·e toi peux voir ce message</small></div></div>':'')
 +'</div>';
 hydrate(box);
}

/* ---------- images ---------- */
function hydrate(root){
 const m=media();if(!m||!state.gid||!root)return;
 for(const img of root.querySelectorAll('img[data-ref]:not([src])')){
  const ref=img.dataset.ref,key=state.gid+'|'+ref;
  if(S.urls.has(key)){img.src=S.urls.get(key);continue;}
  Promise.resolve(m.url(state.gid,ref)).then(u=>{if(!u)return;S.urls.set(key,u);document.querySelectorAll('img[data-ref="'+CSS.escape(ref)+'"]:not([src])').forEach(i=>i.src=u);}).catch(()=>{img.closest('.ss-media__thumb,.ss-thumb')?.classList.add('is-broken');});
 }
}

/* ---------- rafraîchissements ciblés ---------- */
function flag(...f){for(const x of f)S.flags.add(x);if(!S.raf)S.raf=requestAnimationFrame(flush);}
function flush(){
 S.raf=0;const f=S.flags;S.flags=new Set();
 if(!document.getElementById('shopStudio'))return;
 if(f.has('items'))drawItems();
 if(f.has('itemEditor'))drawSide('items');
 if(f.has('cols'))drawCols();
 if(f.has('colEditor'))drawSide('collections');
 if(f.has('rars'))drawRars();
 if(f.has('checklist')){const c=colById(S.cols.sel),box=document.querySelector('[data-checklist]');if(c&&box)box.innerHTML=checklist(c);updateColCount();}
 if(f.has('embed'))drawEmbed();
 if(f.has('invbtns')){const e=document.querySelector('[data-invbtns]');if(e)e.innerHTML=invButtons();}
 if(f.has('counts'))drawCounts();
}
function drawCounts(){for(const [id] of SECTIONS){const e=document.querySelector('[data-count="'+id+'"]');if(e)e.textContent=countLabel(id);}const o=document.querySelector('[data-overview]');if(o){const sales=o.querySelector('#advShop');const keep=sales&&sales.innerHTML;o.innerHTML=overview();if(keep)o.querySelector('#advShop').innerHTML=keep;}
 const ia=document.querySelector('[data-item-add]');if(ia)ia.disabled=D().items.length>=LIMITS.items;}
function drawItems(){const w=document.querySelector('[data-items-wrap]');if(!w)return;w.innerHTML=itemListInner();placeEditor('items');hydrate(w);}
function drawCols(){const l=document.querySelector('[data-list="collections"]');if(!l)return;l.innerHTML=collectionRows();placeEditor('collections');const body=document.querySelector('[data-body="collections"]');const add=body?.querySelector('[data-col-add]');if(add){add.disabled=D().collections.length>=LIMITS.collections;add.nextElementSibling.textContent=D().collections.length>=LIMITS.collections?'Limite de '+LIMITS.collections+' collections atteinte.':nf(D().collections.length)+' / '+LIMITS.collections;}}
function drawRars(){const body=document.querySelector('[data-body="rarities"]');if(!body)return;body.innerHTML=sectionBody('rarities');}
function updateColCount(){const c=colById(S.cols.sel),e=document.querySelector('[data-colcount]');if(c&&e)e.textContent=plural(D().items.filter(x=>x.collection===c.id).length,'article','articles');}
/** Éditeur latéral (ordinateur) ou sous la ligne choisie (tablette, mobile). */
function drawSide(kind){
 const side=document.querySelector('[data-side="'+kind+'"]');if(!side)return;
 let host=document.querySelector('[data-edhost="'+kind+'"]');
 if(!host){host=document.createElement('div');host.dataset.edhost=kind;host.className='ss-edhost';side.append(host);}
 host.innerHTML=kind==='items'?itemEditor():collectionEditor();
 placeEditor(kind);hydrate(host);if(kind==='collections')updateColCount();
}
function placeEditor(kind){
 const side=document.querySelector('[data-side="'+kind+'"]'),host=document.querySelector('[data-edhost="'+kind+'"]');if(!side||!host)return;
 const sel=kind==='items'?S.items.sel:S.cols.sel;
 const row=sel&&document.querySelector('[data-list="'+kind+'"] > [data-id="'+CSS.escape(sel)+'"]');
 if(narrow()){
  if(row){let li=row.nextElementSibling;if(!li||!li.classList.contains('ss-inline')){li=document.createElement('li');li.className='ss-inline';row.after(li);}if(host.parentElement!==li)li.append(host);}
  else{host.remove();}
  side.hidden=true;
 }else{side.hidden=false;if(host.parentElement!==side)side.append(host);}
 document.querySelectorAll('[data-list="'+kind+'"] > .ss-inline').forEach(li=>{if(!li.contains(host))li.remove();});
}
function refreshAll(){
 const root=document.getElementById('shopStudio');if(!root)return;
 for(const [id] of SECTIONS){const inner=root.querySelector('[data-body="'+id+'"]');if(inner&&S.open[id]){inner.innerHTML=sectionBody(id);afterOpen(id);}}
 drawCounts();drawBar();
}
function afterOpen(id){
 if(id==='look')drawEmbed();
 if(id==='items'){drawSide('items');hydrate(document.querySelector('[data-items-wrap]'));}
 if(id==='collections')drawSide('collections');
 if(id==='inventory'){hydrate(document.querySelector('[data-body="inventory"]'));if(S.inv.stale||!S.inv.url)scheduleInv(true);}
 if(id==='library'&&media()&&state.gid){const box=document.querySelector('[data-library]');if(box&&!box.dataset.mounted){box.dataset.mounted='1';try{media().mount(box,{gid:state.gid});}catch(e){box.innerHTML='<p class="ss-empty">'+esc(e.message)+'</p>';}}}
 hydrate(document.querySelector('[data-body="'+id+'"]'));
}
function drawBar(){const b=document.querySelector('[data-savebar]');if(b)b.innerHTML=saveBar();}

/* ---------- état « modifié » ---------- */
function changed(...f){
 S.dirty=true;if(S.errors.length)S.errors=[];
 const txt=document.querySelector('[data-save-text]');
 if(!txt||txt.textContent!=='Modifications non enregistrées'||document.querySelector('.ss-savebar__errors'))drawBar();
 else{document.querySelector('[data-savebar] .ss-dot')?.classList.add('is-dirty');const rv=document.querySelector('[data-revert]');if(rv)rv.disabled=false;}
 clearTimeout(S.cmpTimer);S.cmpTimer=setTimeout(()=>{if(!D())return;const same=snapshot(D())===S.base;if(same!==!S.dirty){S.dirty=!same;drawBar();}},350);
 flag('embed','counts',...f);scheduleInv();
}

/* ---------- lecture / écriture des champs ---------- */
function target(scope,el){if(scope==='cfg')return D();if(scope==='item')return itemById(S.items.sel);if(scope==='col')return colById(S.cols.sel);if(scope==='rar')return rarById(el.closest('[data-rid]')?.dataset.rid);return null;}
function setPath(o,path,v){const p=path.split('.');let t=o;for(let i=0;i<p.length-1;i++){if(!isObj(t[p[i]]))t[p[i]]={};t=t[p[i]];}t[p.at(-1)]=v;}
function getPath(o,path){return path.split('.').reduce((t,k)=>t==null?t:t[k],o);}
function onInput(e){
 const t=e.target;
 if(t.matches('[data-filter]')){const k=t.dataset.filter;S.items[k]=t.value;S.items.page=0;if(k==='q'){clearTimeout(S.qTimer);S.qTimer=setTimeout(()=>flag('items'),120);}else flag('items');return;}
 if(t.matches('[data-col-q]')){S.cols.q=t.value;clearTimeout(S.cqTimer);S.cqTimer=setTimeout(()=>flag('checklist'),120);return;}
 if(t.matches('[data-col-item]')){const x=itemById(t.dataset.colItem),c=colById(S.cols.sel);if(!x||!c)return;x.collection=t.checked?c.id:'';changed('cols','checklist','items');if(S.items.sel===x.id)flag('itemEditor');return;}
 if(t.matches('[data-invpage]')){S.inv.page=Number(t.value)||0;scheduleInv(true);return;}
 if(t.matches('[data-zip-file]')){if(e.type==='change')zipFile(t.files[0]);return;}
 if(t.name==='ssZipMode'){if(S.zip)S.zip.mode=t.value;return;}
 if(t.matches('[data-position]')){if(e.type!=='change')return;positionItem(Number(t.value));return;}
 const spec=t.dataset.b||(t.matches('[data-emoji-input]')?t.name:'');if(!spec)return;
 const [scope,...rest]=spec.split(':'),path=rest.join(':'),obj=target(scope,t);if(!obj)return;
 let v;
 if(t.type==='checkbox')v=t.checked;
 else if(t.dataset.num!==undefined){const min=Number(t.min),max=Number(t.max);if(t.value.trim()===''){if(e.type==='change'){t.value=getPath(obj,path);}return;}v=int(t.value,min,max,getPath(obj,path));if(e.type==='change'&&String(v)!==t.value)t.value=v;const out=t.closest('.ss-field')?.querySelector('output');if(out)out.textContent=v+(t.dataset.unit||'');}
 else if(t.type==='color'||t.dataset.hex!==undefined){let s=t.value.trim();if(s&&s[0]!=='#')s='#'+s;if(!HEX.test(s)){if(e.type==='change')t.value=getPath(obj,path);return;}v=s.toLowerCase();for(const o of t.closest('.ss-color__row,.ss-row')?.querySelectorAll('[data-b="'+spec+'"]')||[])if(o!==t)o.value=v;}
 else v=t.value;
 if(getPath(obj,path)===v)return;
 setPath(obj,path,v);
 const f=[];
 if(scope==='item'){if(['name','price','emoji','collection','rarity','type','image'].includes(path))f.push('items');if(path==='name'){const h=document.querySelector('[data-editor="items"] h3');if(h)h.textContent=v||'Article';}if(path==='collection')f.push('itemEditor','cols');if(path==='type')f.push('itemEditor');}
 if(scope==='col'){f.push('cols');if(path==='name'){const h=document.querySelector('[data-editor="collections"] h3');if(h)h.textContent=v||'Collection';}}
 if(scope==='rar'){f.push('items');if(path==='name'&&S.open.items)f.push();}
 if(scope==='cfg'&&path.startsWith('buttons.'))f.push('invbtns');
 changed(...f);
}
function positionItem(n){
 const x=itemById(S.items.sel);if(!x)return;const items=D().items,same=items.filter(y=>y.collection===x.collection);
 n=Math.min(same.length,Math.max(1,Math.round(n)||1));const cur=same.indexOf(x);if(n-1===cur)return;
 const ref=same[n-1];items.splice(items.indexOf(x),1);const at=items.indexOf(ref);items.splice(n-1>cur?at+1:at,0,x);
 changed('items','itemEditor');
}

/* ---------- actions ---------- */
function moveIn(arr,from,to){const [x]=arr.splice(from,1);arr.splice(to,0,x);}
function moveItem(id,delta){
 const list=filtered(),i=list.findIndex(x=>x.id===id),j=i+delta;if(i<0||j<0||j>=list.length)return false;
 const items=D().items,x=list[i],other=list[j];items.splice(items.indexOf(x),1);const at=items.indexOf(other);items.splice(delta>0?at+1:at,0,x);
 S.items.page=Math.floor(j/PER_PAGE);return true;
}
function dropMove(kind,id,targetId,after){
 if(id===targetId)return;
 const arr=kind==='items'?D().items:kind==='collections'?D().collections:D().rarities;
 const x=arr.find(o=>o.id===id),t=arr.find(o=>o.id===targetId);if(!x||!t)return;
 arr.splice(arr.indexOf(x),1);const at=arr.indexOf(t);arr.splice(after?at+1:at,0,x);
 afterMove(kind,id);
}
function afterMove(kind,id){
 if(kind==='items')changed('items','itemEditor');else if(kind==='collections')changed('cols','items');else changed('rars','items');
 flush();
 const row=document.querySelector('[data-list="'+kind+'"] > [data-id="'+CSS.escape(id)+'"]');
 if(row){row.classList.add('ss-moved');setTimeout(()=>row.classList.remove('ss-moved'),600);}
 return row;
}
function focusAfter(kind,id,sel){const row=document.querySelector('[data-list="'+kind+'"] > [data-id="'+CSS.escape(id)+'"]');const el=row&&(row.querySelector(sel)&&!row.querySelector(sel).disabled?row.querySelector(sel):row.querySelector('[data-drag]'));el?.focus({preventScroll:false});}
function selectItem(id,scroll){
 S.items.sel=S.items.sel===id&&!scroll?null:id;flag('items','itemEditor');flush();
 if(S.items.sel){const host=document.querySelector('[data-edhost="items"]');if(scroll||narrow())host?.scrollIntoView({block:'nearest',behavior:reduceMotion()?'auto':'smooth'});}
}
function addItem(){
 const d=D();if(d.items.length>=LIMITS.items){toast('Limite de '+LIMITS.items+' articles atteinte.');return;}
 const taken=new Set(d.items.map(x=>itemKey(x.name)));let n=d.items.length+1,name;do{name='Nouvel article '+n++;}while(taken.has(itemKey(name)));
 const x={...DEF_ITEM,id:newId(d.items),name,collection:S.items.col!=='*'?S.items.col:'',rarity:S.items.rar!=='*'?S.items.rar:'',type:S.items.type!=='*'?S.items.type:'collectible'};
 d.items.push(x);S.items.q='';const q=document.querySelector('[data-filter="q"]');if(q)q.value='';
 S.items.page=Math.floor((filtered().length-1)/PER_PAGE);S.items.sel=x.id;
 changed('items','itemEditor','cols');flush();
 const input=document.querySelector('[data-editor="items"] [data-b="item:name"]');input?.scrollIntoView({block:'center',behavior:reduceMotion()?'auto':'smooth'});input?.focus({preventScroll:true});input?.select();
}
function dupItem(id){
 const d=D();if(d.items.length>=LIMITS.items){toast('Limite de '+LIMITS.items+' articles atteinte.');return;}
 const x=itemById(id);if(!x)return;const taken=new Set(d.items.map(y=>itemKey(y.name)));
 let name=(x.name||'Article')+' (copie)',n=2;while(taken.has(itemKey(name)))name=(x.name||'Article')+' (copie '+n++ +')';
 const copy={...clone(x),id:newId(d.items),name};delete copy.key;
 d.items.splice(d.items.indexOf(x)+1,0,copy);S.items.sel=copy.id;
 const i=filtered().findIndex(y=>y.id===copy.id);if(i>=0)S.items.page=Math.floor(i/PER_PAGE);
 changed('items','itemEditor','cols');flush();toast('Article dupliqué : « '+name+' ».');
}
function delItem(id){
 const x=itemById(id);if(!x)return;
 if(!confirm('Supprimer l’article « '+(x.name||'Sans nom')+' » ? La suppression prend effet à l’enregistrement.'))return;
 D().items.splice(D().items.indexOf(x),1);if(S.items.sel===id)S.items.sel=null;
 changed('items','itemEditor','cols');
}
function addCol(){
 const d=D();if(d.collections.length>=LIMITS.collections){toast('Limite de '+LIMITS.collections+' collections atteinte.');return;}
 const c={id:newId(d.collections),name:'Nouvelle collection',description:'',emoji:'',color:'#7c8a99',banner:'',order:d.collections.length,active:true};
 d.collections.push(c);S.cols.sel=c.id;S.cols.q='';changed('cols','colEditor','items');flush();
 const input=document.querySelector('[data-editor="collections"] [data-b="col:name"]');input?.scrollIntoView({block:'center',behavior:reduceMotion()?'auto':'smooth'});input?.focus({preventScroll:true});input?.select();
 refreshFilters();
}
function delCol(id){
 const c=colById(id);if(!c)return;const n=D().items.filter(x=>x.collection===id).length;
 if(!confirm('Supprimer la collection « '+(c.name||'Sans nom')+' » ?'+(n?' Ses '+plural(n,'article','articles')+' reviendront « sans collection ».':'')))return;
 D().items.forEach(x=>{if(x.collection===id)x.collection='';});D().collections.splice(D().collections.indexOf(c),1);
 if(S.cols.sel===id)S.cols.sel=null;if(S.items.col===id)S.items.col='*';
 changed('cols','colEditor','items','itemEditor');refreshFilters();
}
function addRar(){
 const d=D();if(d.rarities.length>=LIMITS.rarities){toast('Limite de '+LIMITS.rarities+' raretés atteinte.');return;}
 const palette=['#8a9a8f','#4f9d69','#4f7cff','#9b5de5','#f0a202','#e0527e'];
 d.rarities.push({id:newId(d.rarities),name:'',color:palette[d.rarities.length%palette.length],order:d.rarities.length});
 changed('rars','items');flush();refreshFilters();
 const rows=document.querySelectorAll('[data-list="rarities"] .ss-rar__name');rows[rows.length-1]?.focus();
}
function delRar(id){
 const r=rarById(id);if(!r)return;const n=D().items.filter(x=>x.rarity===id).length;
 if(n&&!confirm('Supprimer la rareté « '+(r.name||'Sans nom')+' » ? '+plural(n,'article repassera','articles repasseront')+' sans rareté.'))return;
 D().items.forEach(x=>{if(x.rarity===id)x.rarity='';});D().rarities.splice(D().rarities.indexOf(r),1);if(S.items.rar===id)S.items.rar='*';
 changed('rars','items','itemEditor');refreshFilters();
}
/** Les filtres et menus de la section Articles dépendent des collections et raretés. */
function refreshFilters(){if(!S.open.items)return;const body=document.querySelector('[data-body="items"]');if(!body)return;const tb=body.querySelector('.ss-toolbar');if(!tb)return;const tmp=document.createElement('div');tmp.innerHTML=sectionBody('items');const fresh=tmp.querySelector('.ss-toolbar');for(const k of ['col','rar']){const a=tb.querySelector('[data-filter="'+k+'"]'),b=fresh.querySelector('[data-filter="'+k+'"]');if(a&&b&&document.activeElement!==a)a.innerHTML=b.innerHTML;}}
function toggleSection(id){
 const sec=document.querySelector('[data-sec="'+id+'"]');if(!sec)return;
 const open=!S.open[id];S.open[id]=open;saveOpen();
 const btn=sec.querySelector('[data-sec-toggle]'),inner=sec.querySelector('[data-body]');
 btn.setAttribute('aria-expanded',String(open));
 if(open){inner.innerHTML=sectionBody(id);inner.removeAttribute('inert');inner.style.overflow='hidden';sec.classList.add('is-open');afterOpen(id);
  const done=()=>{if(S.open[id])inner.style.overflow='';};if(reduceMotion())done();else setTimeout(done,360);}
 else{inner.style.overflow='hidden';sec.classList.remove('is-open');inner.setAttribute('inert','');setTimeout(()=>{if(!S.open[id]){inner.innerHTML='';inner.style.overflow='';}},reduceMotion()?0:360);
  if(id==='inventory'){clearTimeout(S.inv.timer);S.inv.ctrl?.abort();}}
}
function openSection(id){if(!S.open[id])toggleSection(id);}
async function pickMedia(box){
 const m=media();if(!m||!state.gid)return;
 const spec=box.dataset.media,[scope,...rest]=spec.split(':'),path=rest.join(':'),obj=target(scope,box);if(!obj)return;
 const s={...slot(box.dataset.slot)};
 let ref;try{ref=await m.pick({gid:state.gid,slot:s,current:getPath(obj,path)||''});}catch(e){toast(e.message||'Choix d’image impossible.');return;}
 if(ref===null||ref===undefined)return;
 const live=target(scope,box);if(live!==obj)return;
 setPath(obj,path,String(ref));
 redrawMedia(box,spec,obj,path);
 changed(scope==='item'?'items':scope==='col'?'cols':'');
}
function redrawMedia(box,spec,obj,path){const label=box.querySelector('.ss-label')?.textContent||'';const tmp=document.createElement('div');tmp.innerHTML=fMedia(spec,label,getPath(obj,path),box.dataset.slot,{wide:box.classList.contains('ss-wide'),wideThumb:!!box.querySelector('.is-wide'),help:box.querySelector(':scope > .help')?.innerHTML});const fresh=tmp.firstElementChild;box.replaceWith(fresh);hydrate(fresh);}

/* ---------- enregistrement ---------- */
async function save(){
 if(S.saving)return;
 const d=D(),errs=validate(d);
 if(errs.length){S.errors=errs;drawBar();toast(errs[0].msg);return;}
 const body=serialize(d),gid=state.gid;
 S.saving=true;drawBar();
 try{
  let saved;
  if(state.guild){saved=await api('/api/guilds/'+gid+'/config/shop',{method:'PUT',body:JSON.stringify(body)});if(gid!==state.gid)return;}
  else{saved={...body,updatedAt:new Date().toISOString()};}
  state.config.shop=saved;
  if(!state.guild&&!writeLocal('opale.dashboard.config',state.config))throw Error('Stockage local indisponible. Exporte ta boutique.');
  S.saving=false;loadDraft(true);refreshAll();
  toast(state.guild?'Boutique enregistrée.':'Brouillon enregistré sur cet appareil.');
  if(state.guild&&typeof advLoadShop==='function')advLoadShop();
 }catch(e){S.saving=false;S.errors=[{msg:e.message}];drawBar();toast(e.message);}
}
function revert(){if(!S.dirty)return;if(!confirm('Annuler toutes les modifications non enregistrées ?'))return;loadDraft(true);refreshAll();toast('Modifications annulées.');}
async function publish(btn){
 if(S.dirty&&!confirm('Tes dernières modifications ne sont pas enregistrées : c’est la version enregistrée qui sera publiée. Continuer ?'))return;
 if(!S.dirty&&!confirm('Publier la boutique enregistrée sur Discord ?'))return;
 btn.disabled=true;try{const r=await api('/api/guilds/'+state.gid+'/publish/shop',{method:'POST',body:'{}'});toast('Panneau publié'+(r?.url?' : '+r.url:'.'));if(typeof pubRefresh==='function')pubRefresh('shop');}catch(e){toast(e.message);}finally{btn.disabled=false;}
}
function goError(){
 const e=S.errors[0];if(!e)return;
 if(e.item){S.items={...S.items,q:'',col:'*',rar:'*',type:'*'};S.items.sel=e.item;const i=D().items.findIndex(x=>x.id===e.item);S.items.page=Math.floor(i/PER_PAGE);if(S.open.items){const body=document.querySelector('[data-body="items"]');body.innerHTML=sectionBody('items');afterOpen('items');}else openSection('items');
  setTimeout(()=>{const n=document.querySelector('[data-editor="items"] [data-b="item:name"]');n?.scrollIntoView({block:'center'});n?.focus({preventScroll:true});},50);return;}
 if(e.col){S.cols.sel=e.col;if(S.open.collections)flag('cols','colEditor');else openSection('collections');}
 else openSection(e.sec);
 setTimeout(()=>document.getElementById('ss-'+(e.sec||'items'))?.scrollIntoView({block:'start',behavior:reduceMotion()?'auto':'smooth'}),50);
}

/* ---------- glisser-déposer (souris, doigt, stylet) ---------- */
let drag=null;
function onPointerDown(e){
 const h=e.target.closest('[data-drag]');if(!h||e.button>0)return;
 const row=h.closest('[data-id]'),list=row?.parentElement;if(!list?.dataset.list)return;
 e.preventDefault();try{h.setPointerCapture(e.pointerId);}catch{}
 drag={h,row,list,kind:list.dataset.list,id:row.dataset.id,y:e.clientY,moved:false,target:null,after:false};
 row.classList.add('is-dragging');
 window.addEventListener('pointermove',onPointerMove);window.addEventListener('pointerup',onPointerUp);window.addEventListener('pointercancel',onPointerUp);
}
function onPointerMove(e){
 if(!drag)return;if(Math.abs(e.clientY-drag.y)>4)drag.moved=true;if(!drag.moved)return;
 drag.row.style.transform='translateY('+(e.clientY-drag.y)+'px)';
 const rows=[...drag.list.children].filter(r=>r.dataset.id&&r!==drag.row);
 let t=null,after=false;for(const r of rows){const b=r.getBoundingClientRect();if(e.clientY>=b.top&&e.clientY<=b.bottom){t=r;after=e.clientY>b.top+b.height/2;break;}}
 if(!t&&rows.length){const first=rows[0].getBoundingClientRect(),last=rows.at(-1).getBoundingClientRect();if(e.clientY<first.top){t=rows[0];after=false;}else if(e.clientY>last.bottom){t=rows.at(-1);after=true;}}
 drag.list.querySelectorAll('.drop-before,.drop-after').forEach(r=>r.classList.remove('drop-before','drop-after'));
 if(t){t.classList.add(after?'drop-after':'drop-before');drag.target=t.dataset.id;drag.after=after;}
 const vh=window.innerHeight;if(e.clientY<80)window.scrollBy(0,-12);else if(e.clientY>vh-80)window.scrollBy(0,12);
}
function onPointerUp(){
 if(!drag)return;const d=drag;drag=null;
 window.removeEventListener('pointermove',onPointerMove);window.removeEventListener('pointerup',onPointerUp);window.removeEventListener('pointercancel',onPointerUp);
 d.row.classList.remove('is-dragging');d.row.style.transform='';
 d.list.querySelectorAll('.drop-before,.drop-after').forEach(r=>r.classList.remove('drop-before','drop-after'));
 if(d.moved&&d.target){dropMove(d.kind,d.id,d.target,d.after);focusAfter(d.kind,d.id,'[data-drag]');}
}
function moveKind(kind,id,delta){
 if(kind==='items'){if(!moveItem(id,delta))return;afterMove('items',id);return;}
 const arr=kind==='collections'?D().collections:D().rarities,i=arr.findIndex(o=>o.id===id),j=i+delta;if(i<0||j<0||j>=arr.length)return;
 moveIn(arr,i,j);afterMove(kind,id);
}

/* ---------- branchements ---------- */
function onClick(e){
 const t=e.target.closest('button,[data-scenario]');if(!t||t.disabled)return;
 const row=t.closest('[data-id]'),list=row?.parentElement?.dataset.list;
 if(t.dataset.secToggle){toggleSection(t.dataset.secToggle);return;}
 if(t.matches('[data-save]'))return save();
 if(t.matches('[data-revert]'))return revert();
 if(t.matches('[data-publish]'))return publish(t);
 if(t.matches('[data-err-go]'))return goError();
 if(t.matches('[data-media-pick]'))return pickMedia(t.closest('[data-media]'));
 if(t.matches('[data-media-clear]')){const box=t.closest('[data-media]'),spec=box.dataset.media,[scope,...rest]=spec.split(':'),path=rest.join(':'),obj=target(scope,box);if(!obj)return;setPath(obj,path,'');redrawMedia(box,spec,obj,path);changed(scope==='item'?'items':'');return;}
 if(t.matches('[data-embed-page]')){S.embedPage+=Number(t.dataset.embedPage);drawEmbed();return;}
 if(t.matches('[data-scenario]')){S.inv.scenario=t.dataset.scenario;document.querySelectorAll('[data-scenario]').forEach(b=>b.setAttribute('aria-pressed',String(b===t)));scheduleInv(true);return;}
 if(t.matches('[data-page]')){S.items.page+=Number(t.dataset.page);flag('items');flush();document.querySelector('[data-items-wrap]')?.scrollIntoView({block:'nearest'});return;}
 if(t.matches('[data-item-add]'))return addItem();
 if(t.matches('[data-col-add]'))return addCol();
 if(t.matches('[data-rar-add]'))return addRar();
 if(t.matches('[data-editor-close]')){const k=t.closest('[data-editor]').dataset.editor;const id=k==='items'?S.items.sel:S.cols.sel;if(k==='items')S.items.sel=null;else S.cols.sel=null;flag(k==='items'?'items':'cols',k==='items'?'itemEditor':'colEditor');flush();focusAfter(k,id,'[data-open]');return;}
 if(t.matches('[data-item-dup]'))return dupItem(S.items.sel);
 if(t.matches('[data-item-delete]'))return delItem(S.items.sel);
 if(t.matches('[data-col-delete]'))return delCol(S.cols.sel);
 if(t.matches('[data-zip-export]'))return zipExport(t);
 if(t.matches('[data-zip-template]'))return zipTemplate(t);
 if(t.matches('[data-zip-cancel]')){S.zip=null;drawZip();const f=document.querySelector('[data-zip-file]');if(f)f.value='';return;}
 if(t.matches('[data-zip-import]'))return zipImport();
 if(!row||!list)return;
 const id=row.dataset.id;
 if(t.matches('[data-open]')){if(list==='items')selectItem(id);else if(list==='collections'){S.cols.sel=S.cols.sel===id?null:id;S.cols.q='';flag('cols','colEditor');flush();if(S.cols.sel&&narrow())document.querySelector('[data-edhost="collections"]')?.scrollIntoView({block:'nearest',behavior:reduceMotion()?'auto':'smooth'});}return;}
 if(t.matches('[data-move]')){const delta=Number(t.dataset.move);moveKind(list,id,delta);focusAfter(list,id,'[data-move="'+delta+'"]');return;}
 if(t.matches('[data-dup]')&&list==='items')return dupItem(id);
 if(t.matches('[data-del]')){if(list==='items')delItem(id);else if(list==='collections')delCol(id);else delRar(id);}
}
function onKey(e){
 const h=e.target.closest?.('[data-drag]');if(!h||!['ArrowUp','ArrowDown'].includes(e.key))return;
 e.preventDefault();const row=h.closest('[data-id]'),kind=row.parentElement.dataset.list;moveKind(kind,row.dataset.id,e.key==='ArrowUp'?-1:1);focusAfter(kind,row.dataset.id,'[data-drag]');
}
async function zipExport(btn){
 if(S.dirty&&!confirm('L’export contient la version enregistrée : tes modifications en cours n’y seront pas. Continuer ?'))return;
 btn.disabled=true;try{const {blob,name}=await fetchBlob('/api/guilds/'+state.gid+'/shopzip');saveBlob(blob,name||'boutique-'+(state.guild?.name||state.gid).replace(/[^\w-]+/g,'-').toLowerCase()+'.zip');toast('Export téléchargé.');}catch(e){toast(e.message);}finally{btn.disabled=false;}
}
async function zipTemplate(btn){btn.disabled=true;try{const {blob,name}=await fetchBlob('/api/shopzip/template');saveBlob(blob,name||'modele-boutique.zip');toast('Modèle téléchargé.');}catch(e){toast(e.message);}finally{btn.disabled=false;}}

function wire(){
 const root=document.getElementById('shopStudio');if(!root)return;
 root.addEventListener('input',onInput);root.addEventListener('change',onInput);root.addEventListener('click',onClick);
 root.addEventListener('pointerdown',onPointerDown);root.addEventListener('keydown',onKey);
 if(typeof wireEmojiFields==='function')wireEmojiFields(root);
 for(const [id] of SECTIONS)if(S.open[id])afterOpen(id);
 if(state.guild&&typeof advLoadShop==='function')advLoadShop();
 if(typeof wirePubHistory==='function')wirePubHistory(main);
}

/* ---------- quitter la page avec des modifications ---------- */
const leaving='Tu as des modifications non enregistrées dans la boutique. Les abandonner ?';
window.addEventListener('beforeunload',e=>{if(S.dirty&&document.getElementById('shopStudio')){e.preventDefault();e.returnValue='';}});
window.addEventListener('hashchange',e=>{
 if(!S.dirty||!document.getElementById('shopStudio')||location.hash==='#shop')return;
 if(confirm(leaving)){S.dirty=false;S.draft=null;return;}
 e.stopImmediatePropagation();history.replaceState(null,'',new URL(e.oldURL).hash||'#shop');
});
document.addEventListener('change',e=>{
 if(e.target?.id!=='servers'||!S.dirty||!document.getElementById('shopStudio'))return;
 if(confirm(leaving)){S.dirty=false;S.draft=null;return;}
 e.stopImmediatePropagation();e.target.value=state.gid||'';
},true);
window.matchMedia('(max-width:1050px)').addEventListener?.('change',()=>{placeEditor('items');placeEditor('collections');});

window.ShopStudio={page,wire,get dirty(){return S.dirty;},_state:S,_serialize:()=>serialize(D()),_normalize:normalize};
})();
