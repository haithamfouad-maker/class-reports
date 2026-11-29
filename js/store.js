import { firebaseConfig } from '../firebase-config.js';

const hasFirebase = !!(firebaseConfig && firebaseConfig.apiKey && firebaseConfig.projectId);
export const MODE = hasFirebase ? 'firebase' : 'local';
let fb = null, user = null;
const uid = () => 'id' + Date.now().toString(36) + Math.random().toString(36).slice(2,7);
export const newId = uid;

// ----- local (demo) mode -----
const LS = 'qreports:';
const lread = c => { try { return JSON.parse(localStorage.getItem(LS+c) || '{}'); } catch(e){ return {}; } };
const lwrite = (c,o) => localStorage.setItem(LS+c, JSON.stringify(o));

export async function init(onAuth){
  if(!hasFirebase){ onAuth({ uid:'local', email:'وضع التجربة (على الجهاز ده فقط)', local:true }); return; }
  const V = '10.12.2';
  const [{ initializeApp }, A, F] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`)
  ]);
  const app = initializeApp(firebaseConfig);
  fb = { A, F, auth: A.getAuth(app), db: F.getFirestore(app) };
  A.onAuthStateChanged(fb.auth, u => { user = u; onAuth(u ? { uid:u.uid, email:u.email } : null); });
}
export async function signIn(){
  if(!fb) return;
  const { A } = fb;
  try { await A.signInWithPopup(fb.auth, new A.GoogleAuthProvider()); }
  catch(e){ if(e.code==='auth/popup-blocked' || e.code==='auth/operation-not-supported-in-this-environment') await A.signInWithRedirect(fb.auth, new A.GoogleAuthProvider()); else throw e; }
}
export async function signOut(){ if(fb) await fb.A.signOut(fb.auth); }

const colRef = c => fb.F.collection(fb.db, 'reportsApp', user.uid, c);
export async function list(c){
  if(!hasFirebase) return Object.values(lread(c));
  const snap = await fb.F.getDocs(colRef(c));
  return snap.docs.map(d => d.data());
}
export async function put(c, obj){
  if(!obj.id) obj.id = uid();
  obj.updatedAt = Date.now();
  if(!hasFirebase){ const o = lread(c); o[obj.id] = obj; lwrite(c,o); return obj; }
  await fb.F.setDoc(fb.F.doc(fb.db, 'reportsApp', user.uid, c, obj.id), obj);
  return obj;
}
export async function del(c, id){
  if(!hasFirebase){ const o = lread(c); delete o[id]; lwrite(c,o); return; }
  await fb.F.deleteDoc(fb.F.doc(fb.db, 'reportsApp', user.uid, c, id));
}
export async function getSettings(){
  const l = await list('settings'); return l.find(x=>x.id==='main') || { id:'main', teacherEn:'Haitham Fouad', teacherAr:'أ/ هيثم فؤاد' };
}
export async function saveSettings(s){ s.id='main'; return put('settings', s); }
