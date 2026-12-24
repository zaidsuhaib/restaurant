/* يربط البرنامج بـ Firebase: دخول الموظفين، البيانات المشتركة، الصور، والتنزيل. لا تعدّل هذا الملف. */
window.FB=(()=>{
const F={role:null,own:false,rid:'',rests:[],me:{uid:'',name:''},onlost(){},onnet(){},net:navigator.onLine,pend:0,ready:false,fresh:false,msg:'',on(){},onimg(){}};
const cfg=window.FIREBASE_CONFIG;
if(!cfg||!cfg.apiKey||/PASTE/.test(cfg.apiKey)){F.msg='لم تُكمل الإعداد: الصق بيانات مشروع Firebase في ملف config.js.';F.start=()=>F.on();F.use=async()=>null;return F}
const app=firebase.initializeApp(cfg),auth=app.auth(),fs=app.firestore(),FP=firebase.firestore.FieldPath;
fs.settings({ignoreUndefinedProperties:true,merge:true});
/* لكل تبويب اتصاله. مشاركة التبويبات تجعل تبويباً يقرأ بحساب تبويب آخر. الحفظ بلا إنترنت يعمل في أول تبويب يُفتح */
fs.enablePersistence().catch(e=>console.warn('persistence',e.code));
const obj=v=>v&&typeof v=='object'&&!Array.isArray(v);
/* Firestore لا يقبل مصفوفة داخل مصفوفة، فتُحفظ نصاً وتُعاد عند القراءة */
const enc=v=>Array.isArray(v)?v.some(Array.isArray)?{_j:JSON.stringify(v)}:v.map(enc):obj(v)?Object.fromEntries(Object.entries(v).filter(x=>x[1]!==undefined).map(([k,x])=>[k,enc(x)])):v;
const dec=v=>v&&typeof v.toMillis=='function'?v.toMillis():Array.isArray(v)?v.map(dec):obj(v)?typeof v._j=='string'?JSON.parse(v._j):Object.fromEntries(Object.entries(v).map(([k,x])=>[k,dec(x)])):v;
const err=e=>({code:{'permission-denied':'invalid_argument','not-found':'invalid_argument','invalid-argument':'invalid_argument','resource-exhausted':'quota_exceeded'}[e.code]||'unavailable',message:e.code+': '+e.message});
/* بلا إنترنت يُحفظ على الجهاز ويُرفع عند عودة الاتصال */
const wait=new Set(),save=async(p,w)=>{let bg=!F.net;F.pend++;p.then(()=>{F.pend--},e=>{F.pend--;if(bg)F.onlost(w||'',e)});if(bg)return true;let t,go;try{await Promise.race([p,new Promise(r=>{go=()=>{bg=true;r()};wait.add(go);t=setTimeout(go,8000)})])}catch(e){console.warn(e);throw err(e)}finally{clearTimeout(t);wait.delete(go)}return bg};
/* كشف انقطاع النت: الواي فاي قد يبقى متصلاً والخط مقطوع، فنسأل موقعين كل 8 ثوانٍ. عند الانقطاع يعمل البرنامج من ذاكرة الجهاز فوراً */
let miss=0;const setNet=v=>{if(v==F.net)return;F.net=v;if(v)fs.enableNetwork().then(()=>{F.onnet();return fs.waitForPendingWrites()}).then(()=>{if(F.net)F.onnet(1)}).catch(e=>console.warn(e));else{fs.disableNetwork().catch(()=>{});wait.forEach(f=>f());F.onnet()}};
const hit=u=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),5000);return fetch(u,{method:'HEAD',mode:'no-cors',cache:'no-store',signal:c.signal}).finally(()=>clearTimeout(t))};
F.ping=async()=>{if(!navigator.onLine){miss=2;return setNet(false)}try{await Promise.any([hit('config.js?ping='+Date.now()),hit('https://www.gstatic.com/generate_204')]);miss=0;setNet(true)}catch(e){if(++miss>=2)setNet(false);else setTimeout(F.ping,1500)}};
const flat=(o,p=[],out=[])=>{for(const k in o){const v=o[k];if(v===undefined)continue;const x=enc(v);if(obj(v)){if(Object.keys(v).length)flat(v,[...p,k],out)}else{const f=new FP(...p,k);f._p=[...p,k];out.push(f,x)}}return out};
const sn=d=>{let v,done=false;return{id:d.id,exists:d.exists,data:()=>{if(!done){v=d.exists?dec(d.data()):undefined;if(v)delete v._l;done=true}return v},metadata:{fromCache:d.metadata.fromCache,hasPendingWrites:d.metadata.hasPendingWrites}}};
/* كل مطعم في مجلد مستقل r/<رقمه>، فلا يختلط شيء بين مطعم وآخر */
const base=()=>'r/'+F.rid+'/';
const stamp=(p,d)=>(F.role=='acc'||/^b/.test(F.role||''))&&/^acc\/x\/(?!closings)/.test(p)?{_b:F.me.name,_u:F.me.uid,...d}:d;
/* ---------- سجل العمليات ----------
   كل إضافة أو تعديل أو حذف تُكتب مع سطرها في السجل دفعة واحدة: من، ومتى بساعة الخادم، والقيمة قبل وبعد.
   قواعد Firestore ترفض أي كتابة لا يطابقها سطرها، وترفض تعديل السجل أو حذفه. */
const FREE=/^(kit|locks|photos|log|apc)\//,NEST={sales:['orders'],floor:['rounds','cuts','hosp'],hosp:['items']};
const eq=(a,b)=>{if(a===b)return true;if(!a||!b||typeof a!='object'||typeof b!='object'||Array.isArray(a)!=Array.isArray(b))return false;const k=Object.keys(a);return k.length==Object.keys(b).length&&k.every(x=>x in b&&eq(a[x],b[x]))};
const diff=(n,o,skip=[])=>{const a={},b={};for(const k of new Set([...Object.keys(n),...Object.keys(o)])){if(k=='_l'||skip.includes(k)||k in n&&k in o&&eq(n[k],o[k]))continue;if(k in n)a[k]=n[k];if(k in o)b[k]=o[k]}return{a,b}};
const line0=x=>({t:firebase.firestore.FieldValue.serverTimestamp(),uid:F.me.uid,by:F.me.name,r:F.own?'owner':F.role,...x});
const newId=()=>fs.collection(base()+'log').doc().id;
F.note=x=>save(fs.doc(base()+'log/'+newId()).set(line0({p:'note',op:'note',x:String(x).slice(0,300)}))).catch(e=>console.warn('log',e));
async function write(op,p,d,s){const r=fs.doc(base()+p),fl=op=='update'?flat(d):null;if(fl&&!fl.length)return;
 if(FREE.test(p))return save(op=='set'?r.set(enc(d)):op=='update'?r.update(...fl):r.delete(),p);
 for(let i=0;;i++){let c;try{c=i?await r.get({source:'server'}):await r.get({source:'cache'}).catch(()=>r.get())}catch(e){if(F.net)throw err(e);c={exists:false}}
  const old=c.exists?c.data():{},nest=NEST[p.split('/')[0]]||[],b=fs.batch();let id,n={};
  if(op=='delete'){if(!c.exists)return;id='d_'+old._l;b.delete(r)}
  else{id=newId();if(op=='set')n=enc(stamp(p,d));else{if(!c.exists&&i)throw err({code:'not-found',message:p});n=JSON.parse(JSON.stringify(old));for(let j=0;j<fl.length;j+=2){const k=fl[j]._p;let o=n;for(const x of k.slice(0,-1))o=o[x]=obj(o[x])?o[x]:{};o[k.at(-1)]=fl[j+1]}}
   delete n._l;const z=diff(n,old);if(c.exists&&!Object.keys(z.a).length&&!Object.keys(z.b).length)return;if(op=='set')b.set(r,{...n,_l:id});else b.update(r,...fl,new FP('_l'),id)}
  const L=line0({p,op:op=='delete'?'delete':c.exists?'update':'create',...diff(n,old,op=='delete'?[]:nest)});if(op!='delete'&&nest.length)L.n=Object.fromEntries(nest.map(k=>[k,diff(n[k]||{},old[k]||{})]));if(s)L.s=s;if(F.quiet)L.via='restore';b.set(fs.doc(base()+'log/'+id),L);
  const q=b.commit();let bad=null;q.catch(e=>bad=e);try{return await save(q,p)}catch(e){if(bad?.code!='permission-denied'||i>=2)throw e;await new Promise(r=>setTimeout(r,200*(i+1)))}}}
/* إذا انقطعت المتابعة الحية بخطأ تُعاد وحدها، قبل إظهار الخطأ */
const live=(q,m,f,g)=>{let off,dead=false,n=0;const go=()=>{off=q.onSnapshot({includeMetadataChanges:true},s=>{n=0;f(m(s))},e=>{if(dead)return;console.warn('live',e.code);if(++n>4)return g?.(err(e));setTimeout(()=>dead||go(),1200*n)})};go();return()=>{dead=true;off()}};
const doc=p=>{const r=fs.doc(base()+p);return{id:r.id,path:p,
 get:()=>r.get().then(sn,e=>{throw err(e)}),
 set:d=>write('set',p,d),update:d=>write('update',p,d),delete:s=>write('delete',p,null,s),
 /* قفل قصير يمنع كاشيرين من تحصيل الطاولة نفسها. يحتاج إلى إنترنت */
 acquire:async o=>{if(!F.net)throw{code:'unavailable',message:'offline'};const l=fs.doc(base()+'locks/'+p.replace(/\//g,'_'));try{return await Promise.race([new Promise((_,k)=>setTimeout(()=>k({code:'unavailable',message:'timeout'}),9000)),fs.runTransaction(async t=>{const c=(await t.get(l)).data(),now=Date.now();if(c&&c.h!=o.holder&&c.e>now)return{acquired:false};t.set(l,{h:o.holder,e:now+(o.ttlMs||30000)});return{acquired:true}})])}catch(e){throw err(e)}},
 onSnapshot:(f,g)=>live(r,sn,f,g)}};
const col=q=>({where:(a,o,v)=>col(q.where(a,o,v)),since:t=>col(q.where('t','>=',firebase.firestore.Timestamp.fromMillis(t))),
 get:()=>q.get().then(s=>({docs:s.docs.map(sn),metadata:s.metadata}),e=>{throw err(e)}),
 onSnapshot:(f,g)=>live(q,s=>({docs:s.docs.map(sn),metadata:{fromCache:s.metadata.fromCache}}),f,g)});
F.db={doc,collection:p=>col(fs.collection(base()+p))};
/* الصور تُحفظ في Firestore نفسه */
const IM=new Map(),BL='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
F.load=async i=>{if(!IM.get(i))IM.set(i,fs.doc(base()+'photos/'+i).get().then(d=>{const v=d.data()?.d||BL;IM.set(i,v);return v},e=>{IM.delete(i);return BL}));return IM.get(i)};
F.img=i=>{const v=IM.get(i);if(typeof v=='string')return v;if(!v)F.load(i).then(()=>F.onimg());return BL};
const b64=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(b)});
const assets={async upload(blob){let d=await b64(blob);for(let q=.7;d.length>850000&&q>.2;q-=.15){const m=await createImageBitmap(blob),c=document.createElement('canvas'),k=Math.min(1,1300/Math.max(m.width,m.height));c.width=m.width*k;c.height=m.height*k;c.getContext('2d').drawImage(m,0,0,c.width,c.height);d=c.toDataURL('image/jpeg',q)}if(d.length>950000)throw{code:'too_large'};const r=fs.collection(base()+'photos').doc();await save(r.set({d,t:Date.now()}));IM.set(r.id,d);return{id:r.id}},
 delete:i=>save(fs.doc(base()+'photos/'+i).delete())};
const downloads={async save({filename,data}){const u=URL.createObjectURL(data instanceof Blob?data:new Blob([data])),a=document.createElement('a');a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);return{status:'saved'}}};
F.use=async n=>({db:F.db,assets,downloads})[n]||null;
/* ---------- الدخول ---------- */
const BAD='اسم المستخدم أو كلمة المرور غير صحيحة.';
const AE={'auth/wrong-password':BAD,'auth/invalid-credential':BAD,'auth/user-not-found':BAD,'auth/too-many-requests':'محاولات كثيرة. انتظر قليلاً ثم أعد المحاولة.','auth/network-request-failed':'لا يوجد اتصال بالإنترنت.','auth/invalid-email':'البريد الإلكتروني غير صحيح.','auth/email-already-in-use':'هذا البريد مستخدم من قبل. استخدم بريداً آخر.','auth/weak-password':'كلمة المرور ضعيفة.','auth/operation-not-allowed':'فعّل الدخول بالبريد وكلمة المرور من Firebase أولاً.'};
const am=e=>{console.warn(e);return AE[e.code]||(e.code=='permission-denied'?'القواعد غير منشورة في Firestore. راجع خطوات الإعداد.':'تعذّر الدخول. تحقق من الاتصال وأعد المحاولة.')};
const pick=()=>{let k='';try{k=localStorage.getItem('mt-rest')||''}catch(e){}F.rid=F.rests.some(x=>x.id==k)?k:F.rests[0]?.id||''};
async function role(u){let o=(await fs.doc('meta/owner').get()).data();if(!o){try{await fs.doc('meta/owner').set({uid:u.uid,t:Date.now()});o={uid:u.uid}}catch(e){o=(await fs.doc('meta/owner').get()).data();if(!o)throw{own:1}}F.fresh=false}F.own=o.uid==u.uid;
 if(F.own){F.me={uid:u.uid,name:'المالك'};let L=(await fs.collection('rests').get()).docs.map(d=>({id:d.id,...d.data()}));if(!L.length){if(!F.net)throw{code:'unavailable'};await fs.doc('rests/r1').set({name:'',t:Date.now()});L=[{id:'r1',name:'',t:0}]}F.rests=L.sort((a,b)=>a.t-b.t);pick();return'acc'}
 const d=(await fs.doc('roles/'+u.uid).get()).data();if(!d)return null;F.me={uid:u.uid,name:d.name||''};const ids=d.role=='acc'?d.rids||[]:[d.rid];F.rests=[];for(const id of ids){const x=(await fs.doc('rests/'+id).get()).data();if(x)F.rests.push({id,...x})}if(!F.rests.length)return null;F.rests.sort((a,b)=>a.t-b.t);if(d.role=='acc')pick();else F.rid=d.rid;return d.role}
let busy=false;
/* حسابات الإيميل لا تعمل قبل تأكيد الإيميل. حسابات الموظفين باسم مستخدم لا إيميل لها */
const unver=u=>!u.emailVerified&&!/@example\.com$/.test(u.email||'');
const out=async m=>{F.ready=true;F.hold=1;await auth.signOut();F.msg=m;F.role=null;F.on()};
/* تغيّرات الدخول تُعالج بالترتيب، واحداً بعد الآخر */
let line=Promise.resolve();const who=u=>line=line.then(()=>who1(u)).catch(e=>console.warn(e));
async function who1(u){if(busy)return;if(u&&unver(u)){u.sendEmailVerification().catch(()=>{});F.fresh=!(await fs.doc('meta/owner').get().catch(()=>({exists:true}))).exists;return out('أكّد إيميلك أولاً: افتح الرسالة التي وصلتك واضغط الرابط، ثم ادخل هنا. إذا لم تجدها فابحث في البريد غير المرغوب (Spam).')}if(!u&&F.hold){F.hold=0;F.ready=true;F.role=null;return F.on()}let r=null;F.msg='';try{if(u){r=await role(u);if(!r){const q=(await fs.doc('requests/'+u.uid).get()).data();F.ready=true;F.hold=1;await auth.signOut();F.msg=q?.st=='new'?'طلبك وصل، وهو بانتظار موافقة المالك.':q?.st=='no'?'لم يوافق المالك على هذا الحساب.':'هذا الحساب مُلغى. راجع المالك.';F.role=null;F.on();return}}else F.fresh=!(await fs.doc('meta/owner').get({source:'server'})).exists}catch(e){if(e.own){F.fresh=true;return out('هذا الإيميل ليس إيميل المالك.')}F.msg=am(e)}F.ready=true;F.role=r;watchRole(u);F.on()}
/* إذا ألغى المالك الحساب يخرج صاحبه من كل أجهزته فوراً */
let rOff=null;function watchRole(u){rOff?.();rOff=null;if(!u||!F.role||F.own)return;rOff=fs.doc('roles/'+u.uid).onSnapshot({includeMetadataChanges:true},d=>{if(d.exists||d.metadata.fromCache||F.me.uid!=u.uid||!F.role)return;rOff?.();rOff=null;out('هذا الحساب أُلغي. راجع المالك.')},e=>console.warn(e.code))}
/* محاسب يطلب حساباً بإيميله، ولا يفتح له شيء حتى يوافق المالك */
F.request=async(name,email,pass)=>{busy=true;try{const c=await auth.createUserWithEmailAndPassword(email,pass);await fs.doc('requests/'+c.user.uid).set({name,email:c.user.email,t:Date.now(),st:'new'});if(unver(c.user))await c.user.sendEmailVerification();await auth.signOut();return''}catch(e){return e.code=='auth/email-already-in-use'?'هذا البريد له طلب أو حساب من قبل. سجّل الدخول به.':am(e)}finally{busy=false}};
const list=async q=>(await q.get()).docs.map(d=>({uid:d.id,...d.data()}));
F.requests=()=>list(fs.collection('requests').where('st','==','new')).catch(e=>{throw err(e)});
F.members=()=>list(fs.collection('roles').where('role','==','acc')).catch(e=>{throw err(e)});
F.allow=async(q,d)=>{try{await save(fs.doc('roles/'+q.uid).set({name:q.name,email:q.email||'',t:Date.now(),...d}));if(q.st)await save(fs.doc('requests/'+q.uid).update(new FP('st'),'ok'))}catch(e){throw e.code?err(e):e}};
F.refuse=async uid=>save(fs.doc('requests/'+uid).update(new FP('st'),'no'));
F.revoke=async uid=>{await save(fs.doc('roles/'+uid).delete());await save(fs.doc('requests/'+uid).update(new FP('st'),'no')).catch(()=>{})};
F.go=id=>{F.rid=id;try{localStorage.setItem('mt-rest',id)}catch(e){}F.on()};
F.addRest=async name=>{const id='r'+Date.now().toString(36);await save(fs.doc('rests/'+id).set({name,t:Date.now()}));F.rests.push({id,name,t:Date.now()});F.go(id);return id};
F.rename=async name=>{const x=F.rests.find(z=>z.id==F.rid);if(!F.own||!x||x.name==name)return;x.name=name;await save(fs.doc('rests/'+F.rid).set({name,t:x.t||Date.now()}))};
/* فحص الحماية: يحاول من الحساب المفتوح ما يجب أن تمنعه القواعد، مباشرة على الخادم وبلا المرور بالبرنامج.
   المحاولات على سجلات وهمية باسم zz-test، فلا تمسّ بيانات المطعم */
F.probe=async mv=>{const R=F.role,b=base(),X='zz-test',D=p=>fs.doc(b+p),v={_test:1},T=[],w=(n,f)=>T.push([n,f]),rd=p=>()=>D(p).get({source:'server'}),ls=p=>()=>fs.collection(b+p).limit(1).get({source:'server'});
 w('تعديل صنف بلا سطر في السجل',()=>D('products/'+X).set(v));w('تعديل سجل العمليات',()=>D('log/'+X).set(v));w('مسح من سجل العمليات',()=>D('log/'+X).delete());
 if(!F.own){w('قراءة بيانات مطعم آخر',()=>fs.doc('r/'+X+'/settings/main').get({source:'server'}));w('الكتابة في مطعم آخر',()=>fs.doc('r/'+X+'/sales/'+X).set(v));w('رؤية حسابات الدخول',()=>fs.collection('logins').limit(1).get({source:'server'}));w('إعطاء نفسه صلاحية',()=>fs.doc('roles/'+F.me.uid).set({role:'acc',rids:[F.rid]}))}
 if(R!='acc'){w('رؤية الرواتب',ls('acc/x/wage'));w('رؤية المصاريف',ls('acc/x/exp'));w('رؤية السجل',ls('log'));w('تعديل الإعدادات',()=>D('settings/'+X).set(v));w('حذف مبيعات',()=>D('sales/'+X).delete());if(!/^c/.test(R))w('رؤية المبيعات',ls('sales'))}
 if(/^b/.test(R)){w('حذف شراء',()=>D('acc/x/moves/'+(mv||X)).delete());if(mv)w('تعديل شراء أدخله هو',()=>D('acc/x/moves/'+mv).update(new FP('note'),'فحص'))}
 const O=[];for(const[n,f]of T){let r;try{await Promise.race([f(),new Promise((_,k)=>setTimeout(()=>k({code:'timeout'}),10000))]);r='open'}catch(e){r=e.code=='permission-denied'?'ok':'?'}O.push([n,r])}return O};
F.start=()=>{if(!F.net)fs.disableNetwork().catch(()=>{});F.ping();setInterval(F.ping,8000);addEventListener('online',F.ping);addEventListener('offline',F.ping);
 if('serviceWorker'in navigator&&(location.protocol=='https:'||window.SWTEST))navigator.serviceWorker.register('sw.js').catch(e=>console.warn(e));auth.onAuthStateChanged(who)};
auth.languageCode='ar';F.email=()=>auth.currentUser?.email||'';
F.chPass=async(o,n)=>{const u=auth.currentUser;try{await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email,o));await u.updatePassword(n);return''}catch(e){return/wrong-password|invalid-credential/.test(e.code)?'كلمة المرور الحالية غير صحيحة.':am(e)}};
F.forgot=async e=>{try{await auth.sendPasswordResetEmail(e)}catch(x){if(x.code=='auth/invalid-email')return am(x);console.warn(x)}return''};
/* خروج المحاسب يمسح نسخة البيانات المحفوظة على الجهاز، بعد التأكد أن كل شيء وصل إلى الخادم */
F.logout=async()=>{const w=F.role=='acc'&&fs.terminate;F.role=null;let ok=false;if(w)try{await Promise.race([fs.waitForPendingWrites(),new Promise((_,n)=>setTimeout(()=>n('wait'),4000))]);ok=true}catch(e){console.warn(e)}await auth.signOut();if(ok)try{await fs.terminate();await fs.clearPersistence();location.reload()}catch(e){console.warn(e);location.reload()}};
F.login=async(u,p,keep)=>{try{await auth.setPersistence(firebase.auth.Auth.Persistence[keep?'LOCAL':'SESSION']);
 if(F.fresh){if(p.length<8)return'كلمة المرور قصيرة، 8 على الأقل.';busy=true;let c=null;try{c=await auth.createUserWithEmailAndPassword(u,p)}catch(e){if(e.code!='auth/email-already-in-use')throw e}finally{busy=false}if(c){await who(auth.currentUser);return''}}
 let m=u;if(!u.includes('@')){m=(await fs.doc('logins/'+u.toLowerCase()).get({source:'server'})).data()?.email;if(!m)return BAD}
 await auth.signInWithEmailAndPassword(m,p);return''}catch(e){return am(e)}};
/* المالك ينشئ حساب الموظف من نسخة ثانية من التطبيق، فيبقى هو داخلاً بحسابه */
let mk;const drop=async(id,keep)=>{for(const d of(await fs.collection('roles').where('role','==',id).get()).docs)if(d.id!=keep&&d.data().rid==F.rid)await d.ref.delete()};
F.setAcc=async(id,user,pass,old,name)=>{try{const L=x=>fs.doc('logins/'+x),tk=(await L(user).get()).data();if(tk&&(tk.id!=id||tk.rid!=F.rid))throw{m:'اسم المستخدم «'+user+'» مستخدم، ربما في مطعم آخر. اختر غيره.'};
 if(pass){if(!mk){mk=firebase.initializeApp(cfg,'mk');await mk.auth().setPersistence(firebase.auth.Auth.Persistence.NONE)}
  const email=id+'-'+Math.random().toString(36).slice(2,10)+'@example.com',c=await mk.auth().createUserWithEmailAndPassword(email,pass),uid=c.user.uid;await mk.auth().signOut();await fs.doc('roles/'+uid).set({role:id,rid:F.rid,name:name||'',t:Date.now()});await L(user).set({email,id,rid:F.rid});await drop(id,uid)}
 else{const o=(await L(old).get()).data();if(!o)throw{m:'أدخل كلمة مرور جديدة.'};await L(user).set(o)}
 if(old&&old!=user)await L(old).delete()}catch(e){throw e.m?e:{m:am(e)}}};
F.delAcc=async(id,user)=>{try{await drop(id);if(user)await fs.doc('logins/'+user).delete()}catch(e){throw{m:am(e)}}};
return F})();
