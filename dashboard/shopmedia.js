// Opale · Boutique v3 — bibliothèque d'images de la boutique (window.ShopMedia).
// Import (fichiers, appareil photo, glisser-déposer, plusieurs à la fois), recadrage au ratio de l'emplacement
// (souris, doigt, pincement, molette), transparence PNG conservée, choix d'une image, suppression et nettoyage.
(function(){
'use strict';
const MAX_BYTES=2*1024*1024,LIMIT=800,URL_TTL=50*60000,TYPES=['image/png','image/jpeg','image/webp'];
const mk=(label,width,height)=>({label,width,height,maxBytes:MAX_BYTES});
const slots={logo:mk('Logo',512,512),banner:mk('Bannière',1600,500),item:mk('Image d’article',512,512),collection:mk('Bannière de collection',1600,400),inventoryBg:mk('Fond de la carte principale',1200,800),collectionBg:mk('Fond des collections',1200,800)};
const CSS=`
.sm-back{position:fixed;inset:0;z-index:300;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(20,30,25,.38);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);animation:sm-fade .18s ease-out}
.sm-modal{width:min(980px,100%);max-height:min(92vh,900px);display:flex;flex-direction:column;background:var(--cream,#fcfbf6);border:1px solid var(--line,#e3e8df);border-radius:var(--radius,22px);box-shadow:var(--shadow-lg);overflow:hidden;animation:sm-rise .22s ease-out}
.sm-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:16px 18px 12px;border-bottom:1px solid var(--line,#e3e8df);background:rgba(255,255,255,.7)}
.sm-head h2{font:600 18px/1.25 var(--display,sans-serif);margin:0}
.sm-meta{margin:3px 0 0;color:var(--muted,#5f6e66);font-size:13px}
.sm-x{min-height:40px;min-width:40px;padding:0;border-radius:12px;font-size:20px;line-height:1}
.sm-body{flex:1;overflow:auto;padding:14px 18px;display:flex;flex-direction:column;gap:12px;min-height:0}
.sm-foot{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;padding:12px 18px;border-top:1px solid var(--line,#e3e8df);background:rgba(255,255,255,.7)}
.sm-foot .sm-spacer{flex:1}
.sm-current{display:flex;align-items:center;gap:12px;padding:10px;border:1px solid var(--line,#e3e8df);border-radius:var(--radius-sm,13px);background:#fff}
.sm-current img{width:64px;height:64px;object-fit:contain;border-radius:10px}
.sm-current div{flex:1;min-width:0;font-size:13px;color:var(--muted,#5f6e66)}
.sm-current strong{display:block;color:var(--ink,#1f2d29);font:600 14px var(--display,sans-serif)}
.sm-tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.sm-tools input[type=search]{flex:1 1 180px;min-height:42px;border:1px solid var(--line,#e3e8df);border-radius:var(--radius-sm,13px);padding:8px 12px;background:#fff}
.sm-tools select{min-height:42px;border:1px solid var(--line,#e3e8df);border-radius:var(--radius-sm,13px);padding:8px 10px;background:#fff}
.sm-count{font-size:13px;color:var(--muted,#5f6e66)}
.sm-drop{border:2px dashed var(--line-strong,#d0d9cc);border-radius:var(--radius-sm,13px);padding:12px;text-align:center;color:var(--muted,#5f6e66);font-size:13px;background:rgba(255,255,255,.55);transition:background-color .15s,border-color .15s}
.sm-drop.is-over,.is-over .sm-drop{border-color:var(--accent,#3f6b57);background:var(--accent-050,#edf3ea);color:var(--accent-600,#2f5243)}
.sm-progress{display:flex;flex-direction:column;gap:6px;font-size:13px;color:var(--accent-600,#2f5243)}
.sm-bar{height:8px;border-radius:99px;background:var(--accent-100,#dce8db);overflow:hidden}
.sm-bar span{display:block;height:100%;width:0;border-radius:99px;background:linear-gradient(90deg,#4c7c66,#3f6b57);transition:width .25s ease}
.sm-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:10px}
.sm-tile{position:relative;display:flex;flex-direction:column;gap:4px;padding:6px;min-height:0;border:2px solid transparent;border-radius:16px;background:#fff;box-shadow:var(--shadow-xs);text-align:left;white-space:normal;align-items:stretch;justify-content:flex-start;font:500 12px/1.3 var(--sans,sans-serif);color:var(--muted,#5f6e66)}
.sm-tile:hover{border-color:var(--line-strong,#d0d9cc)}
.sm-tile[aria-pressed=true]{border-color:var(--accent,#3f6b57);box-shadow:0 0 0 4px rgba(63,107,87,.16)}
.sm-thumb{aspect-ratio:1;border-radius:11px;overflow:hidden;display:grid;place-items:center}
.sm-thumb img{width:100%;height:100%;object-fit:contain}
.sm-check,.sm-stage{background-color:#f1f3ee;background-image:linear-gradient(45deg,#e2e7dd 25%,transparent 25%,transparent 75%,#e2e7dd 75%),linear-gradient(45deg,#e2e7dd 25%,transparent 25%,transparent 75%,#e2e7dd 75%);background-size:16px 16px;background-position:0 0,8px 8px}
.sm-badge{position:absolute;top:10px;left:10px;padding:2px 8px;border-radius:99px;background:rgba(63,107,87,.92);color:#fff;font:600 11px var(--display,sans-serif)}
.sm-badge.cur{background:rgba(224,82,126,.92)}
.sm-cell .sm-del{position:absolute;top:8px;right:8px;min-height:32px;min-width:32px;padding:0;border-radius:10px;font-size:15px}
.sm-empty{padding:22px;text-align:center;color:var(--muted,#5f6e66);border-radius:var(--radius-sm,13px);background:rgba(255,255,255,.6)}
.sm-note{padding:12px 14px;border-radius:var(--radius-sm,13px);border:1px solid var(--accent-100,#dce8db);background:rgba(237,243,234,.95);color:var(--accent-600,#2f5243);font-size:14px}
.sm-note.warn{background:var(--warn-bg,#fff4e8);color:var(--warn-ink,#8a5418);border-color:var(--warn-line,#f6e0c6)}
.sm-stage{position:relative;flex:1;min-height:260px;height:min(56vh,520px);border-radius:var(--radius-sm,13px);overflow:hidden;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}
.sm-stage.is-dragging{cursor:grabbing}
.sm-stage img{position:absolute;left:0;top:0;transform-origin:0 0;max-width:none;pointer-events:none;-webkit-user-drag:none}
.sm-frame{position:absolute;pointer-events:none;border:2px solid #fff;border-radius:4px;box-shadow:0 0 0 9999px rgba(20,30,25,.5);background-image:linear-gradient(rgba(255,255,255,.35),rgba(255,255,255,.35)),linear-gradient(rgba(255,255,255,.35),rgba(255,255,255,.35)),linear-gradient(90deg,rgba(255,255,255,.35),rgba(255,255,255,.35)),linear-gradient(90deg,rgba(255,255,255,.35),rgba(255,255,255,.35));background-size:100% 1px,100% 1px,1px 100%,1px 100%;background-position:0 33.33%,0 66.66%,33.33% 0,66.66% 0;background-repeat:no-repeat}
.sm-zoom{display:flex;align-items:center;gap:10px;font-size:13px;color:var(--muted,#5f6e66)}
.sm-zoom input{flex:1;accent-color:var(--accent,#3f6b57)}
.sm-zoom button{min-height:38px;min-width:38px;padding:0}
.sm-info{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:13px;color:var(--muted,#5f6e66)}
.sm-confirm{max-width:460px}
.sm-lib{display:flex;flex-direction:column;gap:12px}
@keyframes sm-fade{from{opacity:0}to{opacity:1}}
@keyframes sm-rise{from{opacity:0;transform:translateY(10px) scale(.99)}to{opacity:1;transform:none}}
@media (max-width:640px){.sm-back{padding:0}.sm-modal{width:100%;height:100%;max-height:none;border-radius:0;border:0}.sm-head{padding:calc(12px + env(safe-area-inset-top)) 14px 10px}.sm-body{padding:12px 14px}.sm-foot{padding:10px 14px calc(10px + env(safe-area-inset-bottom))}.sm-foot button{flex:1 1 auto}.sm-foot .sm-spacer{display:none}.sm-grid{grid-template-columns:repeat(auto-fill,minmax(100px,1fr))}.sm-stage{height:46vh;min-height:220px}.sm-confirm{height:auto;margin:auto 12px;border-radius:var(--radius,22px);border:1px solid var(--line,#e3e8df)}}
@media (prefers-reduced-motion:reduce){.sm-back,.sm-modal{animation:none}.sm-bar span{transition:none}}
`;
function injectCss(){if(document.getElementById('shopmedia-css'))return;const st=document.createElement('style');st.id='shopmedia-css';st.textContent=CSS;document.head.appendChild(st);}
const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const size=n=>n>=1048576?(n/1048576).toLocaleString('fr-FR',{maximumFractionDigits:1})+' Mo':Math.max(1,Math.round((n||0)/1024))+' Ko';
const day=d=>{const t=Date.parse(d||'');return Number.isFinite(t)?new Date(t).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'}):'';};
const nameOf=ref=>typeof ref==='string'&&/^shopimg:[a-f0-9-]{36}\.(png|jpg|webp)$/.test(ref)?ref.slice(8):'';
const app=()=>typeof state!=='undefined'?state:(window.state||null);
const online=gid=>!!gid&&/^\d{17,20}$/.test(String(gid))&&!!app()?.session?.user;
const OFFLINE='Connecte-toi avec Discord et choisis un serveur pour gérer les images de la boutique. En mode aperçu, rien n’est envoyé.';
function say(msg){if(typeof toast==='function')toast(msg);else{const t=document.getElementById('toast');if(t)t.textContent=msg;}}
// Appel de l'API (session + CSRF, comme api() du dashboard), en gardant le statut et la réponse (409 : emplacements).
async function call(url,{method='GET',data}={}){
 const headers={};if(method!=='GET'){headers['Content-Type']='application/json';headers['X-CSRF-Token']=app()?.session?.csrf||'';}
 let r;try{r=await fetch(url,{method,headers,body:data===undefined?undefined:JSON.stringify(data)});}catch{throw Error('Connexion au serveur impossible. Vérifie ta connexion internet puis réessaie.');}
 let out=null;try{out=await r.json();}catch{}
 if(!r.ok||!out)throw Object.assign(Error(out?.error||(r.status===413?'Image trop lourde (2 Mo au maximum).':r.status===401||r.status===403?'Session expirée. Recharge la page et reconnecte-toi.':'Le serveur d’Opale ne répond pas (erreur '+r.status+'). Réessaie dans un instant.')),{status:r.status,data:out});
 return out;
}
// ---------- Bibliothèque (adresses signées gardées ~50 min) ----------
const libs=new Map();
async function library(gid,force=false){
 const c=libs.get(gid);if(!force&&c&&c.at>Date.now()-URL_TTL)return c.promise;
 const promise=call('/api/guilds/'+gid+'/shopimages').then(d=>({images:Array.isArray(d.images)?d.images:[],limit:d.limit||LIMIT,maxBytes:d.maxBytes||MAX_BYTES}));
 libs.set(gid,{at:Date.now(),promise});promise.catch(()=>libs.delete(gid));return promise;
}
function remember(gid,img){const c=libs.get(gid);if(!c)return;c.promise=c.promise.then(l=>({...l,images:[{...img,uses:[]},...l.images.filter(x=>x.name!==img.name)]}));}
function forget(gid,names){const c=libs.get(gid);if(!c)return;c.promise=c.promise.then(l=>({...l,images:l.images.filter(x=>!names.includes(x.name))}));}
async function url(gid,ref){
 const name=nameOf(ref);if(!name||!online(gid))return '';
 let l=await library(gid);let img=l.images.find(x=>x.name===name);
 if(!img&&libs.get(gid)?.at<Date.now()-5000){l=await library(gid,true);img=l.images.find(x=>x.name===name);}
 return img?.url||'';
}
// ---------- Fichiers ----------
const readUrl=blob=>new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>ko(Error('Lecture du fichier impossible.'));r.readAsDataURL(blob);});
function loadImg(src,cors){return new Promise((ok,ko)=>{const i=new Image();if(cors)i.crossOrigin='anonymous';i.decoding='async';i.onload=()=>ok(i);i.onerror=()=>ko(Error('Image illisible.'));i.src=src;});}
function checkFile(f){if(/gif$/i.test(f.type))return 'GIF non accepté : choisis une image PNG, JPEG ou WebP.';if(!TYPES.includes(f.type))return 'Format non accepté ('+(f.name||'fichier')+') : PNG, JPEG ou WebP.';return '';}
const toBlob=(cv,type,q)=>new Promise(ok=>cv.toBlob(b=>ok(b),type,q));
function hasAlpha(cv){const d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;for(let i=3;i<d.length;i+=4)if(d[i]<255)return true;return false;}
// Dessine puis compresse sous 2 Mo : PNG (transparence conservée, fond jamais rempli) ou WebP/JPEG qualité 0.9.
async function encode(draw,w,h,png){
 for(let k=1;k>0.15;k*=0.85){
  const cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(w*k));cv.height=Math.max(1,Math.round(h*k));
  const ctx=cv.getContext('2d');ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';draw(ctx,cv.width/w);
  const alpha=png===true||hasAlpha(cv);
  if(alpha){const b=await toBlob(cv,'image/png');if(b&&b.size<=MAX_BYTES)return {blob:b,width:cv.width,height:cv.height};continue;}
  for(const q of [0.9,0.8,0.7]){let b=await toBlob(cv,'image/webp',q);if(!b||b.type!=='image/webp')b=await toBlob(cv,'image/jpeg',q);if(b&&b.size<=MAX_BYTES)return {blob:b,width:cv.width,height:cv.height};}
 }
 throw Error('Image impossible à compresser sous 2 Mo.');
}
async function upload(gid,blob){const data=await readUrl(blob);const img=await call('/api/guilds/'+gid+'/shopimages',{method:'POST',data:{data}});remember(gid,img);return img;}
// Fichier tel quel s'il respecte la limite, sinon réduit (même format logique : PNG garde sa transparence).
async function uploadFile(gid,file){
 const bad=checkFile(file);if(bad)throw Error(bad);
 if(file.size<=MAX_BYTES)return upload(gid,file);
 const src=URL.createObjectURL(file);try{const im=await loadImg(src);const k=Math.min(1,2400/Math.max(im.naturalWidth,im.naturalHeight));const out=await encode((ctx,s)=>ctx.drawImage(im,0,0,im.naturalWidth*k*s,im.naturalHeight*k*s),im.naturalWidth*k,im.naturalHeight*k,file.type==='image/png');return upload(gid,out.blob);}finally{URL.revokeObjectURL(src);}
}
// ---------- Fenêtre modale accessible (Échap, focus piégé, focus rendu) ----------
function modal(html,{cls='',label='',onClose}={}){
 injectCss();const back=document.createElement('div');back.className='sm-back';
 back.innerHTML='<div class="sm-modal '+cls+'" role="dialog" aria-modal="true" aria-label="'+h(label)+'" tabindex="-1">'+html+'</div>';
 const box=back.firstChild,before=document.activeElement;document.body.appendChild(back);
 const overflow=document.body.style.overflow;document.body.style.overflow='hidden';
 const focusables=()=>[...box.querySelectorAll('button,input,select,textarea,a[href],[tabindex]:not([tabindex="-1"])')].filter(e=>!e.disabled&&!e.hidden&&e.offsetParent!==null);
 const key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(null);return;}if(e.key!=='Tab')return;const f=focusables();if(!f.length){e.preventDefault();box.focus();return;}const first=f[0],last=f[f.length-1];if(e.shiftKey&&(document.activeElement===first||document.activeElement===box)){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}};
 back.addEventListener('keydown',key);back.addEventListener('mousedown',e=>{if(e.target===back)close(null);});
 let closed=false;function close(v){if(closed)return;closed=true;back.remove();document.body.style.overflow=overflow;try{before?.focus?.();}catch{}onClose?.(v);}
 setTimeout(()=>{(focusables()[0]||box).focus();},0);
 return {back,box,close,focusables};
}
function confirmBox(message,{ok='Confirmer',danger=false,title='Confirmation'}={}){return new Promise(res=>{const m=modal('<div class="sm-head"><div><h2>'+h(title)+'</h2></div></div><div class="sm-body"><p style="margin:0">'+h(message)+'</p></div><div class="sm-foot"><button type="button" data-no>Annuler</button><button type="button" class="'+(danger?'danger':'primary')+'" data-yes>'+h(ok)+'</button></div>',{cls:'sm-confirm',label:title,onClose:v=>res(v===true)});m.box.querySelector('[data-no]').onclick=()=>m.close(false);m.box.querySelector('[data-yes]').onclick=()=>m.close(true);});}
// ---------- Grille, recherche (date, taille, nom), tri ----------
function filterImages(images,q,sort,used){
 const s=String(q||'').trim().toLowerCase();
 let list=images.filter(x=>!s||[x.name,day(x.created),new Date(Date.parse(x.created||0)).toLocaleDateString('fr-FR'),size(x.size)].join(' ').toLowerCase().includes(s));
 if(used==='used')list=list.filter(x=>x.uses?.length);if(used==='unused')list=list.filter(x=>!x.uses?.length);
 const t=x=>Date.parse(x.created||'')||0;
 return list.sort(sort==='old'?(a,b)=>t(a)-t(b):sort==='big'?(a,b)=>(b.size||0)-(a.size||0):sort==='small'?(a,b)=>(a.size||0)-(b.size||0):(a,b)=>t(b)-t(a));
}
function tile(x,{selected,current,deletable}){return '<div class="sm-cell" style="position:relative"><button type="button" class="sm-tile" data-name="'+h(x.name)+'" aria-pressed="'+(selected?'true':'false')+'" aria-label="Image du '+h(day(x.created)||'?')+', '+h(size(x.size))+(x.uses?.length?', utilisée':'')+'"><span class="sm-thumb sm-check"><img src="'+h(x.url)+'" alt="" loading="lazy"></span><span>'+h(day(x.created))+'</span><span>'+h(size(x.size))+'</span></button>'+(current?'<span class="sm-badge cur">Actuelle</span>':x.uses?.length?'<span class="sm-badge" title="'+h(x.uses.join(', '))+'">Utilisée</span>':'')+(deletable?'<button type="button" class="sm-del danger" data-del="'+h(x.name)+'" aria-label="Supprimer cette image" title="Supprimer">×</button>':'')+'</div>';}
const toolsHtml='<div class="sm-tools"><button type="button" class="primary" data-import>Importer des images</button><input type="search" data-q placeholder="Rechercher (date, taille…)" aria-label="Rechercher une image par date ou taille"><select data-sort aria-label="Trier les images"><option value="new">Plus récentes</option><option value="old">Plus anciennes</option><option value="big">Plus lourdes</option><option value="small">Plus légères</option></select><input type="file" data-file accept="image/png,image/jpeg,image/webp" multiple hidden></div><div class="sm-drop" data-drop>Glisse des images ici (PNG, JPEG, WebP · 2 Mo max chacune), ou utilise « Importer » (galerie ou appareil photo sur téléphone).</div><div class="sm-progress" data-progress hidden><span data-ptext></span><div class="sm-bar"><span data-pbar></span></div></div>';
// Import de plusieurs fichiers avec barre de progression. Renvoie les images enregistrées.
async function importMany(gid,files,root){
 const list=[...files],bar=root.querySelector('[data-pbar]'),txt=root.querySelector('[data-ptext]'),box=root.querySelector('[data-progress]'),done=[],errors=[];
 if(!list.length)return done;box.hidden=false;
 for(let i=0;i<list.length;i++){txt.textContent='Import '+(i+1)+' / '+list.length+'…';bar.style.width=Math.round(i/list.length*100)+'%';try{done.push(await uploadFile(gid,list[i]));}catch(e){errors.push((list[i].name||'Image')+' : '+e.message);if(e.status===409||e.status===429)break;}}
 bar.style.width='100%';txt.textContent=done.length+' image'+(done.length>1?'s':'')+' importée'+(done.length>1?'s':'')+(errors.length?' · '+errors.length+' refusée'+(errors.length>1?'s':''):'')+'.';
 setTimeout(()=>{box.hidden=true;bar.style.width='0';},2500);
 if(errors.length)say(errors[0]+(errors.length>1?' (+'+(errors.length-1)+' autres)':''));
 return done;
}
function wireDrop(zone,onFiles){
 let n=0;zone.addEventListener('dragenter',e=>{if(![...(e.dataTransfer?.types||[])].includes('Files'))return;e.preventDefault();n++;zone.classList.add('is-over');});
 zone.addEventListener('dragover',e=>{if([...(e.dataTransfer?.types||[])].includes('Files'))e.preventDefault();});
 zone.addEventListener('dragleave',()=>{if(--n<=0){n=0;zone.classList.remove('is-over');}});
 zone.addEventListener('drop',e=>{if(!e.dataTransfer?.files?.length)return;e.preventDefault();n=0;zone.classList.remove('is-over');onFiles(e.dataTransfer.files);});
}
// ---------- Recadrage ----------
// source : { src, cors, type, label }. Résout { blob } (recadré) ou null (retour).
function cropper(root,source,slot,{onBack}){
 const ratio=slot.width/slot.height;
 root.innerHTML='<div class="sm-info"><span>Cadre : '+slot.width+' × '+slot.height+' px recommandés</span><span data-orig></span><span data-out></span></div><div class="sm-stage" data-stage tabindex="0" aria-label="Zone de recadrage : glisse pour déplacer, molette ou pincement pour zoomer, flèches pour déplacer, + et − pour zoomer"><img data-img alt=""><div class="sm-frame" data-frame></div></div><div class="sm-zoom"><button type="button" data-zo aria-label="Dézoomer">−</button><input type="range" data-zoom min="0" max="1000" value="0" aria-label="Zoom"><button type="button" data-zi aria-label="Zoomer">+</button><button type="button" data-fit>Recentrer</button></div><p class="sm-meta">Glisse l’image (souris ou doigt) pour la placer dans le cadre. Les zones vides restent transparentes (PNG).</p>';
 const stage=root.querySelector('[data-stage]'),img=root.querySelector('[data-img]'),frame=root.querySelector('[data-frame]'),zoom=root.querySelector('[data-zoom]');
 const st={iw:0,ih:0,x:0,y:0,s:1,fw:1,fh:1,fx:0,fy:0,min:1,max:4,cover:1,ready:false};
 const ready=loadImg(source.src,source.cors).then(im=>{st.iw=im.naturalWidth;st.ih=im.naturalHeight;img.src=im.src;if(source.cors)img.crossOrigin='anonymous';st.el=im;root.querySelector('[data-orig]').textContent='Original : '+st.iw+' × '+st.ih+' px';layout(true);st.ready=true;});
 const clamp=()=>{const w=st.iw*st.s,hh=st.ih*st.s;st.x=Math.min(Math.max(0,st.fw-w),Math.max(Math.min(0,st.fw-w),st.x));st.y=Math.min(Math.max(0,st.fh-hh),Math.max(Math.min(0,st.fh-hh),st.y));};
 const outSize=()=>{const w=Math.max(1,Math.min(slot.width,Math.round(st.fw/st.s)));return [w,Math.max(1,Math.round(w/ratio))];};
 function paint(){clamp();img.style.transform='translate('+(st.fx+st.x)+'px,'+(st.fy+st.y)+'px) scale('+st.s+')';const [w,hh]=outSize();root.querySelector('[data-out]').textContent='Résultat : '+w+' × '+hh+' px';const t=Math.log(st.s/st.min)/Math.log(st.max/st.min||2);zoom.value=String(Math.round(Math.max(0,Math.min(1,t))*1000));}
 function layout(reset){
  const r=stage.getBoundingClientRect();if(!r.width||!st.iw)return;const pad=Math.min(28,r.width*.06),aw=r.width-pad*2,ah=r.height-pad*2;
  const old=st.fw;st.fw=Math.min(aw,ah*ratio);st.fh=st.fw/ratio;st.fx=(r.width-st.fw)/2;st.fy=(r.height-st.fh)/2;
  Object.assign(frame.style,{left:st.fx+'px',top:st.fy+'px',width:st.fw+'px',height:st.fh+'px'});
  st.cover=Math.max(st.fw/st.iw,st.fh/st.ih);st.min=Math.min(st.cover,Math.min(st.fw/st.iw,st.fh/st.ih));st.max=Math.max(st.cover*8,st.min*2);
  if(reset){st.s=st.cover;st.x=(st.fw-st.iw*st.s)/2;st.y=(st.fh-st.ih*st.s)/2;}else if(old){const k=st.fw/old;st.s*=k;st.x*=k;st.y*=k;}
  paint();
 }
 function zoomAt(s2,px,py){s2=Math.min(st.max,Math.max(st.min,s2));if(px==null){px=st.fw/2;py=st.fh/2;}st.x=px-(px-st.x)*(s2/st.s);st.y=py-(py-st.y)*(s2/st.s);st.s=s2;paint();}
 const rel=e=>{const r=stage.getBoundingClientRect();return [e.clientX-r.left-st.fx,e.clientY-r.top-st.fy];};
 const ptrs=new Map();let pinch=null;
 stage.addEventListener('pointerdown',e=>{if(!st.ready)return;stage.setPointerCapture?.(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});stage.classList.add('is-dragging');if(ptrs.size===2){const [a,b]=[...ptrs.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),s:st.s};}e.preventDefault();});
 stage.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);if(!p)return;if(ptrs.size>=2&&pinch){ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});const [a,b]=[...ptrs.values()],r=stage.getBoundingClientRect();zoomAt(pinch.s*Math.hypot(a.x-b.x,a.y-b.y)/(pinch.d||1),(a.x+b.x)/2-r.left-st.fx,(a.y+b.y)/2-r.top-st.fy);return;}st.x+=e.clientX-p.x;st.y+=e.clientY-p.y;ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});paint();});
 const up=e=>{ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=null;if(!ptrs.size)stage.classList.remove('is-dragging');};
 stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);
 stage.addEventListener('wheel',e=>{if(!st.ready)return;e.preventDefault();const [px,py]=rel(e);zoomAt(st.s*Math.exp(-e.deltaY*0.0015),px,py);},{passive:false});
 stage.addEventListener('keydown',e=>{const step=e.shiftKey?40:10,mv={ArrowLeft:[step,0],ArrowRight:[-step,0],ArrowUp:[0,step],ArrowDown:[0,-step]}[e.key];if(mv){e.preventDefault();st.x+=mv[0];st.y+=mv[1];paint();}else if(e.key==='+'||e.key==='='){e.preventDefault();zoomAt(st.s*1.15);}else if(e.key==='-'){e.preventDefault();zoomAt(st.s/1.15);}});
 zoom.addEventListener('input',()=>zoomAt(st.min*Math.pow(st.max/st.min,Number(zoom.value)/1000)));
 root.querySelector('[data-zi]').onclick=()=>zoomAt(st.s*1.2);root.querySelector('[data-zo]').onclick=()=>zoomAt(st.s/1.2);root.querySelector('[data-fit]').onclick=()=>layout(true);
 const ro=typeof ResizeObserver==='function'?new ResizeObserver(()=>layout(false)):null;ro?.observe(stage);
 return {ready,destroy(){ro?.disconnect();},
  async export(){
   await ready;const [w,hh]=outSize(),k=w/st.fw;
   try{return await encode((ctx,s)=>ctx.drawImage(st.el,st.x*k*s,st.y*k*s,st.iw*st.s*k*s,st.ih*st.s*k*s),w,hh,source.type==='image/png');}
   catch(e){if(e?.name==='SecurityError')throw Error('Recadrage impossible pour cette image (accès refusé par le stockage). Utilise-la sans recadrer.');throw e;}
  }};
}
// ---------- ShopMedia.pick ----------
let picking=null;
function pick({gid,slot,current}={}){
 if(picking)return Promise.resolve(null);
 injectCss();slot=typeof slot==='string'?slots[slot]:slot;slot={...slots.item,...(slot||{})};
 const info='Recommandé : '+slot.width+' × '+slot.height+' px · 2 Mo max · PNG, JPEG ou WebP';
 return picking=new Promise(resolve=>{
  const m=modal('<div class="sm-head"><div><h2>'+h(slot.label)+'</h2><p class="sm-meta">'+h(info)+'</p></div><button type="button" class="sm-x" data-close aria-label="Fermer">×</button></div><div class="sm-body sm-zone" data-body></div><div class="sm-foot" data-foot></div>',{label:'Image : '+slot.label,onClose:v=>{picking=null;crop?.destroy();resolve(v===undefined?null:v);}});
  const body=m.box.querySelector('[data-body]'),foot=m.box.querySelector('[data-foot]');
  m.box.querySelector('[data-close]').onclick=()=>m.close(null);
  let crop=null,selected='',images=[],q='',sort='new',dropHandler=null;
  if(!online(gid)){body.innerHTML='<div class="sm-note warn">'+h(OFFLINE)+'</div>';foot.innerHTML='<button type="button" data-cancel>Fermer</button>';foot.querySelector('[data-cancel]').onclick=()=>m.close(null);return;}
  const curName=nameOf(current);
  function libraryView(){
   crop?.destroy();crop=null;
   body.innerHTML=(curName?'<div class="sm-current"><img class="sm-check" data-curimg alt="Image actuelle"><div><strong>Image actuelle</strong>Remplace-la par une image de la bibliothèque ou un nouvel import.</div></div>':'')+toolsHtml+'<p class="sm-count" data-count></p><div class="sm-grid" data-grid role="list"><div class="sm-empty">Chargement de la bibliothèque…</div></div>';
   foot.innerHTML=(curName?'<button type="button" class="danger" data-remove>Retirer l’image</button>':'')+'<span class="sm-spacer"></span><button type="button" data-cancel>Annuler</button><button type="button" data-raw disabled>Utiliser sans recadrer</button><button type="button" class="primary" data-crop disabled>'+(curName?'Remplacer · recadrer':'Recadrer et utiliser')+'</button>';
   if(curName)url(gid,current).then(u=>{const i=body.querySelector('[data-curimg]');if(i&&u)i.src=u;});
   const file=body.querySelector('[data-file]'),grid=body.querySelector('[data-grid]');
   body.querySelector('[data-import]').onclick=()=>file.click();
   file.onchange=()=>{const f=[...file.files];file.value='';handleFiles(f);};
   body.querySelector('[data-q]').oninput=e=>{q=e.target.value;draw();};
   body.querySelector('[data-sort]').onchange=e=>{sort=e.target.value;draw();};
   foot.querySelector('[data-cancel]').onclick=()=>m.close(null);
   foot.querySelector('[data-remove]')?.addEventListener('click',()=>m.close(''));
   foot.querySelector('[data-raw]').onclick=()=>selected&&m.close('shopimg:'+selected);
   foot.querySelector('[data-crop]').onclick=()=>{const x=images.find(i=>i.name===selected);if(x)cropView({src:x.url,cors:true,type:x.name.endsWith('.png')?'image/png':x.name.endsWith('.webp')?'image/webp':'image/jpeg',ref:'shopimg:'+x.name});};
   grid.addEventListener('click',e=>{const b=e.target.closest('[data-name]');if(!b)return;selected=b.dataset.name;for(const t of grid.querySelectorAll('[data-name]'))t.setAttribute('aria-pressed',String(t.dataset.name===selected));foot.querySelector('[data-raw]').disabled=foot.querySelector('[data-crop]').disabled=false;});
   grid.addEventListener('dblclick',e=>{if(e.target.closest('[data-name]'))foot.querySelector('[data-crop]').click();});
   function draw(){const list=filterImages(images,q,sort);body.querySelector('[data-count]').textContent=images.length+' / '+LIMIT+' images · '+size(images.reduce((a,x)=>a+(x.size||0),0));grid.innerHTML=list.length?list.map(x=>tile(x,{selected:x.name===selected,current:x.name===curName})).join(''):'<div class="sm-empty">'+(images.length?'Aucune image ne correspond à la recherche.':'Aucune image pour l’instant : importe la première !')+'</div>';}
   library(gid).then(l=>{images=l.images;draw();}).catch(e=>{grid.innerHTML='<div class="sm-note warn">'+h(e.message)+'</div>';});
   async function handleFiles(files){
    files=[...files];if(!files.length)return;
    const bad=files.map(checkFile).find(Boolean);
    // Une seule image : recadrée sur l'appareil avant l'envoi (un seul fichier enregistré).
    if(files.length===1){if(bad)return say(bad);const f=files[0];return cropView({src:URL.createObjectURL(f),local:true,file:f,type:f.type});}
    const done=await importMany(gid,files,body);if(done.length){images=(await library(gid)).images;selected=done[0].name;draw();foot.querySelector('[data-raw]').disabled=foot.querySelector('[data-crop]').disabled=false;}
   }
   dropHandler=handleFiles;
  }
  function cropView(source){
   dropHandler=null;body.innerHTML='<div data-crop-root style="display:flex;flex-direction:column;gap:10px;flex:1"></div>';
   foot.innerHTML='<button type="button" data-back>← Bibliothèque</button><span class="sm-spacer"></span><button type="button" data-raw>Utiliser sans recadrer</button><button type="button" class="primary" data-ok>Recadrer et utiliser</button>';
   crop=cropper(body.querySelector('[data-crop-root]'),source,slot,{});
   crop.ready.catch(()=>{body.insertAdjacentHTML('afterbegin','<div class="sm-note warn">Image illisible : choisis-en une autre ou utilise-la sans recadrer.</div>');});
   const busy=(on,label)=>{for(const b of foot.querySelectorAll('button'))b.disabled=on;if(label)foot.querySelector('[data-ok]').textContent=label;};
   foot.querySelector('[data-back]').onclick=()=>{if(source.local)URL.revokeObjectURL(source.src);libraryView();};
   foot.querySelector('[data-raw]').onclick=async()=>{if(source.ref)return m.close(source.ref);busy(true,'Envoi…');try{const img=await uploadFile(gid,source.file);m.close(img.ref);}catch(e){say(e.message);busy(false,'Recadrer et utiliser');}};
   foot.querySelector('[data-ok]').onclick=async()=>{busy(true,'Recadrage…');try{const out=await crop.export();foot.querySelector('[data-ok]').textContent='Envoi…';const img=await upload(gid,out.blob);if(source.local)URL.revokeObjectURL(source.src);m.close(img.ref);}catch(e){say(e.message);busy(false,'Recadrer et utiliser');}};
   setTimeout(()=>body.querySelector('[data-stage]')?.focus(),0);
  }
  wireDrop(m.box,f=>dropHandler?.(f));
  libraryView();
 });
}
// ---------- ShopMedia.mount : bibliothèque complète ----------
function mount(container,{gid}={}){
 injectCss();if(!container)return null;
 if(!online(gid)){container.innerHTML='<div class="sm-note warn">'+h(OFFLINE)+'</div>';return {refresh(){},destroy(){container.innerHTML='';}};}
 container.innerHTML='<div class="sm-lib sm-zone">'+toolsHtml.replace('</select>','</select><select data-used aria-label="Filtrer"><option value="">Toutes</option><option value="used">Utilisées</option><option value="unused">Inutilisées</option></select>')+'<div class="sm-tools"><p class="sm-count" data-count style="flex:1 1 200px;margin:0"></p><button type="button" data-clean>Nettoyer les images inutilisées</button></div><div class="sm-grid" data-grid><div class="sm-empty">Chargement de la bibliothèque…</div></div></div>';
 const root=container.firstChild,grid=root.querySelector('[data-grid]'),file=root.querySelector('[data-file]');let images=[],q='',sort='new',used='';
 function draw(){const total=images.reduce((a,x)=>a+(x.size||0),0);root.querySelector('[data-count]').textContent=images.length+' / '+LIMIT+' images · '+size(total)+' · 2 Mo max par image';const list=filterImages(images,q,sort,used);grid.innerHTML=list.length?list.map(x=>tile(x,{deletable:true})).join(''):'<div class="sm-empty">'+(images.length?'Aucune image ne correspond.':'Aucune image pour l’instant. Importe tes logos, bannières et images d’articles ici.')+'</div>';}
 async function refresh(force=true){try{images=(await library(gid,force)).images;draw();}catch(e){grid.innerHTML='<div class="sm-note warn">'+h(e.message)+'</div>';}}
 const add=async files=>{const done=await importMany(gid,files,root);if(done.length){say(done.length>1?done.length+' images importées.':'Image importée.');await refresh(false);}};
 root.querySelector('[data-import]').onclick=()=>file.click();file.onchange=()=>{const f=[...file.files];file.value='';add(f);};
 root.querySelector('[data-q]').oninput=e=>{q=e.target.value;draw();};root.querySelector('[data-sort]').onchange=e=>{sort=e.target.value;draw();};root.querySelector('[data-used]').onchange=e=>{used=e.target.value;draw();};
 wireDrop(root,add);
 grid.addEventListener('click',async e=>{const d=e.target.closest('[data-del]');if(!d)return;const name=d.dataset.del,x=images.find(i=>i.name===name);
  if(!await confirmBox('Supprimer cette image ('+size(x?.size)+', '+day(x?.created)+') ? Cette action est définitive.',{ok:'Supprimer',danger:true,title:'Supprimer l’image'}))return;
  try{await call('/api/guilds/'+gid+'/shopimages/remove',{method:'POST',data:{names:[name]}});}
  catch(err){if(err.status!==409)return say(err.message);if(!await confirmBox(err.message+' Si tu la supprimes, ces emplacements n’auront plus d’image.',{ok:'Supprimer quand même',danger:true,title:'Image utilisée'}))return;try{await call('/api/guilds/'+gid+'/shopimages/remove',{method:'POST',data:{names:[name],force:true}});}catch(e2){return say(e2.message);}}
  forget(gid,[name]);images=images.filter(i=>i.name!==name);draw();say('Image supprimée.');});
 root.querySelector('[data-clean]').onclick=async()=>{const n=images.filter(x=>!x.uses?.length).length;if(!n)return say('Aucune image inutilisée : tout est déjà rangé.');
  if(!await confirmBox('Supprimer les images que la boutique enregistrée n’utilise pas ('+n+' au plus) ? Les images importées il y a moins de 10 minutes sont gardées. Action définitive.',{ok:'Nettoyer',danger:true,title:'Nettoyer la bibliothèque'}))return;
  try{const r=await call('/api/guilds/'+gid+'/shopimages/cleanup',{method:'POST',data:{}});forget(gid,r.names||[]);say(r.removed?r.removed+' image'+(r.removed>1?'s supprimées':' supprimée')+(r.bytes?' ('+size(r.bytes)+' libérés)':'')+(r.kept?' · '+r.kept+' récente'+(r.kept>1?'s gardées':' gardée'):'')+'.':'Rien à supprimer'+(r.kept?' ('+r.kept+' image'+(r.kept>1?'s récentes gardées':' récente gardée')+').':'.'));await refresh(true);}catch(e){say(e.message);}};
 refresh(false);
 return {refresh,destroy(){container.innerHTML='';}};
}
window.ShopMedia={pick,url,mount,slots,_filter:filterImages};
})();
