import { initializeApp, getApps, getApp } from "https://gstatic.com";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://gstatic.com";
import { getFirestore, doc, getDoc, setDoc, updateDoc, getCountFromServer, collection, serverTimestamp } from "https://gstatic.com";

const firebaseConfig = {
  apiKey: "AIzaSyB55AW-xcMw1RUi_e5S0FdtYe2toJhGmqg",
  authDomain: "https://firebaseapp.com",
  projectId: "gran-bezmolviya",
  storageBucket: "gran-bezmolviya.firebasestorage.app",
  messagingSenderId: "1006363859552",
  appId: "1:1006363859552:web:0ab7931bc3f129a1060105"
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let userData = null;
let totalSeekers = 0;

const THEMES = {
  'Серафина': 'linear-gradient(125deg, #2b2312 0%, #3d2b10 50%, #141829 100%)',
  'Кайден': 'linear-gradient(125deg, #1e1136 0%, #2d1447 50%, #0d1224 100%)',
  'Вейра': 'linear-gradient(125deg, #0e293d 0%, #133b54 50%, #0b1324 100%)',
  'Сорен': 'linear-gradient(125deg, #102e26 0%, #164035 50%, #0b1324 100%)'
};

const HERO_IMG = {
  'Серафина': 'char1.png',
  'Кайден': 'char2.png',
  'Вейра': 'char3.png',
  'Сорен': 'char4.png'
};

const VAULT_ITEMS = [
  { goal: 100, name: '5 Сфер', img: 'reward1.png' },
  { goal: 500, name: '15 Сфер', img: 'reward2.png' },
  { goal: 1000, name: '4★ Клинок', img: 'reward3.png' },
  { goal: 2500, name: 'Титул', img: 'reward4.png' },
  { goal: 5000, name: '30 Сфер', img: 'reward5.png' }
];

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === 'className') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'style') Object.assign(node.style, v);
    else if (k.startsWith('on')) node[k] = v;
    else node.setAttribute(k, v);
  });
  children.forEach(c => { if (c) node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
  return node;
}

function makeSvgIcon(pathD) {
  const svg = document.createElementNS('http://w3.org', 'svg');
  svg.setAttribute('width', '21');
  svg.setAttribute('height', '21');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'currentColor');
  const p = document.createElementNS('http://w3.org', 'path');
  p.setAttribute('d', pathD);
  svg.appendChild(p);
  return svg;
}

function injectUI() {
  const style = el('style', {
    text: `
      .social-dock { position:fixed; right:16px; top:50%; transform:translateY(-50%); z-index:45; display:flex; flex-direction:column; gap:12px; }
      .social-link { width:44px; height:44px; border-radius:12px; background:rgba(13,20,36,0.88); border:1px solid rgba(243,210,122,0.35); display:flex; align-items:center; justify-content:center; color:#f3d27a; text-decoration:none; backdrop-filter:blur(10px); transition:0.25s; box-shadow:0 8px 20px rgba(0,0,0,0.45); }
      .social-link:hover { transform:translateX(-4px) scale(1.06); border-color:#f3d27a; color:#fff; box-shadow:0 0 18px rgba(243,210,122,0.45); }
      #headerSeekerBadge { cursor:pointer; transition:0.25s; }
      #headerSeekerBadge:hover { transform:translateY(-1px); box-shadow:0 0 18px rgba(74,222,128,0.3); }
      .eos-tabs { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:18px; background:rgba(255,255,255,0.04); padding:4px; border-radius:12px; border:1px solid rgba(243,210,122,0.25); }
      .eos-tab { padding:9px; border:none; border-radius:9px; background:transparent; color:#94a3b8; font-weight:700; cursor:pointer; transition:0.2s; }
      .eos-tab.active { background:linear-gradient(135deg,#f3d27a,#c9a145); color:#070a12; }
      .modal.cab-modal { max-width:750px; padding:0; overflow-x:hidden; background:#0b1120; border:1.5px solid #f3d27a; }
      .cab-hero { position:relative; padding:26px 28px; border-bottom:1px solid rgba(243,210,122,0.3); display:flex; flex-wrap:wrap; align-items:center; gap:20px; overflow:hidden; transition:background 0.5s ease; }
      .cab-hero::before { content:''; position:absolute; inset:0; background:radial-gradient(circle at 88% 20%, rgba(243,210,122,0.25), transparent 55%), repeating-linear-gradient(45deg, rgba(255,255,255,0.02) 0 2px, transparent 2px 10px); pointer-events:none; }
      .cab-av-box { position:relative; width:84px; height:84px; flex-shrink:0; z-index:1; }
      .cab-av-ring { position:absolute; inset:-4px; border-radius:50%; border:2px dashed #f3d27a; animation:eosSpin 18s linear infinite; }
      @keyframes eosSpin { 100% { transform:rotate(360deg); } }
      .cab-av { width:100%; height:100%; border-radius:50%; object-fit:cover; object-position:top center; border:2px solid #fff; background:#070a12; position:relative; z-index:1; display:flex; align-items:center; justify-content:center; font-size:2rem; color:#f3d27a; }
      .cab-info { flex:1; min-width:210px; z-index:1; }
      .cab-rank { display:inline-flex; align-items:center; gap:6px; padding:3px 10px; border-radius:999px; background:rgba(56,189,248,0.16); border:1px solid #38bdf8; color:#38bdf8; font-size:0.74rem; font-weight:800; margin-bottom:6px; }
      .cab-nick { font-size:1.5rem; font-weight:800; color:#fff; line-height:1.2; }
      .cab-row { display:flex; flex-wrap:wrap; gap:8px; margin-top:8px; align-items:center; }
      .uid-chip { background:rgba(7,10,18,0.85); border:1px solid #f3d27a; color:#f3d27a; padding:4px 10px; border-radius:8px; font-size:0.8rem; font-weight:700; cursor:pointer; }
      .plat-chip { background:rgba(255,255,255,0.08); color:#eef2ff; padding:4px 10px; border-radius:8px; font-size:0.78rem; font-weight:600; }
      .cab-body { padding:22px 28px 28px; display:grid; grid-template-columns:1fr 1fr; gap:16px; }
      @media (max-width:660px) { .cab-body { grid-template-columns:1fr; } }
      .cab-box { background:#10182b; border:1px solid rgba(255,255,255,0.09); border-radius:14px; padding:16px; }
      .cab-box h4 { color:#f3d27a; font-size:0.85rem; text-transform:uppercase; letter-spacing:0.8px; margin-bottom:12px; }
      .av-list { display:flex; gap:10px; flex-wrap:wrap; margin-bottom:12px; }
      .av-item { width:46px; height:46px; border-radius:50%; object-fit:cover; object-position:top center; cursor:pointer; border:2px solid rgba(255,255,255,0.15); opacity:0.65; transition:0.2s; background:#070a12; display:flex; align-items:center; justify-content:center; font-size:1.25rem; color:#f3d27a; }
      .av-item.active, .av-item:hover { opacity:1; border-color:#f3d27a; transform:scale(1.08); box-shadow:0 0 12px rgba(243,210,122,0.4); }
      .sync-box { background:linear-gradient(135deg, rgba(243,210,122,0.14), rgba(56,189,248,0.08)); border:1px solid rgba(243,210,122,0.35); border-radius:12px; padding:14px; text-align:center; }
      .vault-row { display:grid; grid-template-columns:repeat(5,1fr); gap:8px; }
      .v-slot { background:#090e1a; border:1px solid rgba(255,255,255,0.08); border-radius:10px; padding:8px 4px; text-align:center; opacity:0.38; }
      .v-slot.on { opacity:1; border-color:#f3d27a; background:rgba(243,210,122,0.12); }
      .v-slot img { width:34px; height:34px; object-fit:cover; border-radius:6px; margin-bottom:4px; }
      .v-slot span { display:block; font-size:0.64rem; color:#fff; line-height:1.15; }
    `
  });
  document.head.appendChild(style);

  // Плавающая панель соцсетей
  const tgPath = 'M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z';
  const ttPath = 'M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z';

  const dock = el('div', { className: 'social-dock' }, [
    el('a', { href: 'https://t.me', target: '_blank', rel: 'noopener', className: 'social-link', title: 'Telegram канал' }, [makeSvgIcon(tgPath)]),
    el('a', { href: 'https://tiktok.com', target: '_blank', rel: 'noopener', className: 'social-link', title: 'TikTok проекта' }, [makeSvgIcon(ttPath)])
  ]);
  document.body.appendChild(dock);

  // Вкладки Регистрация / Вход
  const regStep = document.getElementById('stepRegister');
  if (regStep) {
    const tabReg = el('button', { type: 'button', className: 'eos-tab active', text: 'Регистрация' });
    const tabLog = el('button', { type: 'button', className: 'eos-tab', text: 'Вход в аккаунт' });
    const tabs = el('div', { className: 'eos-tabs' }, [tabReg, tabLog]);
    regStep.parentNode.insertBefore(tabs, regStep);

    const loginMsg = el('div', { id: 'eosLoginMsg', className: 'status-msg' });
    const loginEmail = el('input', { type: 'email', id: 'eosLoginEmail', placeholder: 'example@mail.ru' });
    const loginPass = el('input', { type: 'password', id: 'eosLoginPass', placeholder: 'Твой пароль' });
    const loginBtn = el('button', { type: 'button', className: 'btn', id: 'eosLoginBtn', style: { width: '100%' }, text: 'Войти в Разлом', onclick: handleLogin });

    const loginDiv = el('div', { id: 'stepLogin', style: { display: 'none' } }, [
el('h3', { text: 'Вход Искателя' }),
el('p', { text: 'Войди в свой аккаунт, чтобы открыть Личный кабинет, сменить профиль и скачать карточку пропуска.' }),
loginMsg,
el('div', { className: 'field' }, [el('label', { text: 'Email' }), loginEmail]),
el('div', { className: 'field' }, [el('label', { text: 'Пароль' }), loginPass]),
loginBtn
]);
regStep.parentNode.insertBefore(loginDiv, regStep.nextSibling);
tabReg.onclick = () => {
tabReg.classList.add('active'); tabLog.classList.remove('active');
regStep.style.display = 'block'; loginDiv.style.display = 'none';
};
tabLog.onclick = () => {
tabLog.classList.add('active'); tabReg.classList.remove('active');
regStep.style.display = 'none'; loginDiv.style.display = 'block';
};
}
// Личный кабинет Искателя
const cab = el('div', { className: 'modal-overlay', id: 'eosCabinetOverlay' });
cab.onclick = (e) => { if (e.target === cab) cab.classList.remove('open'); };
const closeBtn = el('button', { className: 'close-modal', text: '✕', onclick: () => cab.classList.remove('open') });
const avImg = el('img', { id: 'eosCabAvImg', className: 'cab-av', src: 'char1.png', alt: 'Аватар' });
const avEye = el('div', { id: 'eosCabAvEye', className: 'cab-av', style: { display: 'none' }, text: '👁' });
const avBox = el('div', { className: 'cab-av-box' }, [el('div', { className: 'cab-av-ring' }), avImg, avEye]);
const rankBadge = el('div', { className: 'cab-rank', id: 'eosCabRank', text: '✦ РЕЗОНАНС УР. 1 • ПЕРВОПРОХОДЕЦ' });
const nickTitle = el('div', { className: 'cab-nick', id: 'eosCabNickTitle', text: 'Искатель Разлома' });
const uidChip = el('span', {
className: 'uid-chip', id: 'eosCabUid', text: 'UID: 000000000 📋',
onclick: () => {
if (!userData) return;
navigator.clipboard.writeText(userData.shortUid);
uidChip.textContent = ✓ UID ${userData.shortUid} скопирован!;
setTimeout(() => { uidChip.textContent = UID: ${userData.shortUid} 📋; }, 1800);
}
});
const platChip = el('span', { className: 'plat-chip', id: 'eosCabPlat', text: 'ПК (Windows)' });
const heroBanner = el('div', { className: 'cab-hero', id: 'eosCabHero', style: { background: THEMES['Серафина'] } }, [
avBox,
el('div', { className: 'cab-info' }, [rankBadge, nickTitle, el('div', { className: 'cab-row' }, [uidChip, platChip])])
]);
// Левая колонка кабинета
const nickInput = el('input', { type: 'text', id: 'eosNickInput', maxlength: '20', placeholder: 'Введи никнейм...' });
const avChoices = ['char1.png', 'char2.png', 'char3.png', 'char4.png', 'eye'].map(av => {
const node = av === 'eye'
? el('div', { className: 'av-item', 'data-av': 'eye', title: 'Золотое Око Разлома', text: '👁' })
: el('img', { src: av, className: 'av-item', 'data-av': av });
node.onclick = () => {
document.querySelectorAll('.av-item').forEach(i => i.classList.remove('active'));
node.classList.add('active');
applyAvatarPreview(av);
};
return node;
});
const avList = el('div', { className: 'av-list' }, avChoices);
const favSelect = el('select', { id: 'eosFavSelect', style: { width: '100%' } }, [
el('option', { value: 'Серафина', text: '★ Серафина (5★ Свет Грани)' }),
el('option', { value: 'Кайден', text: '★ Кайден (5★ Бездна)' }),
el('option', { value: 'Вейра', text: '★ Вейра (4★ Хлад)' }),
el('option', { value: 'Сорен', text: '★ Сорен (4★ Резонанс)' })
]);
favSelect.onchange = (e) => { heroBanner.style.background = THEMES[e.target.value] || THEMES['Серафина']; };
const saveOk = el('div', { id: 'eosSaveOk', style: { fontSize: '0.78rem', color: '#4ade80', marginTop: '6px', textAlign: 'center', display: 'none' }, text: '✓ Данные синхронизированы с Разломом' });
const saveBtn = el('button', { type: 'button', className: 'btn', id: 'eosSaveBtn', style: { width: '100%', padding: '10px' }, text: 'Сохранить профиль', onclick: saveProfile });
const leftCol = el('div', { className: 'cab-box' }, [
el('h4', { text: 'Профиль и облик' }),
el('div', { className: 'field', style: { marginBottom: '10px' } }, [el('label', { text: 'Игровой никнейм' }), nickInput]),
el('label', { style: { display: 'block', fontSize: '0.82rem', color: '#f3d27a', marginBottom: '6px' }, text: 'Аватар Искателя' }),
avList,
el('div', { className: 'field', style: { marginBottom: '12px' } }, [el('label', { text: 'Фаворит релиза 1.0' }), favSelect]),
saveBtn,
saveOk
]);
// Правая колонка кабинета
const syncDaysEl = el('div', { id: 'eosSyncDays', style: { fontSize: '1.6rem', fontWeight: '800', color: '#f3d27a', lineHeight: '1.1' }, text: '0 дн.' });
const syncBtn = el('button', { type: 'button', className: 'btn', id: 'eosSyncBtn', style: { width: '100%', padding: '9px' }, text: '✦ Синхронизироваться сегодня', onclick: dailySync });
const syncBox = el('div', { className: 'cab-box' }, [
el('h4', { text: 'Ежедневная синхронизация' }),
el('div', { className: 'sync-box' }, [
syncDaysEl,
el('div', { style: { fontSize: '0.78rem', color: '#94a3b8', margin: '4px 0 10px' }, text: 'Укрепляй связь с Разломом каждый день до релиза' }),
syncBtn
])
]);
const vaultRow = el('div', { className: 'vault-row', id: 'eosVault' });
const vaultBox = el('div', { className: 'cab-box' }, [el('h4', { text: 'Сейф наград предрегистрации' }), vaultRow]);
const passBtn = el('button', { type: 'button', className: 'btn', style: { flex: '1', padding: '11px 12px', fontSize: '0.86rem' }, text: '🪪 Скачать Пропуск (PNG)', onclick: downloadPassCard });
const outBtn = el('button', {
type: 'button', className: 'btn btn-outline', style: { padding: '11px 14px', fontSize: '0.86rem' }, text: 'Выйти',
onclick: async () => { await signOut(auth); location.reload(); }
});
const rightCol = el('div', { style: { display: 'flex', flexDirection: 'column', gap: '14px' } }, [
syncBox,
vaultBox,
el('div', { style: { display: 'flex', gap: '10px' } }, [passBtn, outBtn])
]);
const modalInner = el('div', { className: 'modal cab-modal' }, [
closeBtn,
heroBanner,
el('div', { className: 'cab-body' }, [leftCol, rightCol])
]);
cab.appendChild(modalInner);
document.body.appendChild(cab);
const badge = document.getElementById('headerSeekerBadge');
if (badge) badge.onclick = () => cab.classList.add('open');
}
function make9DigitUid(uid) {
let hash = 0;
for (let i = 0; i < uid.length; i++) hash = (hash * 31 + uid.charCodeAt(i)) >>> 0;
return String(100000000 + (hash % 900000000));
}
function applyAvatarPreview(av) {
const img = document.getElementById('eosCabAvImg');
const eye = document.getElementById('eosCabAvEye');
if (!img || !eye) return;
if (av === 'eye') {
img.style.display = 'none';
eye.style.display = 'flex';
} else {
eye.style.display = 'none';
img.style.display = 'block';
img.src = av || 'char1.png';
}
}
async function handleLogin() {
const email = document.getElementById('eosLoginEmail').value.trim();
const pass = document.getElementById('eosLoginPass').value;
const msg = document.getElementById('eosLoginMsg');
const btn = document.getElementById('eosLoginBtn');
if (!email || !pass) { msg.textContent = 'Введи Email и пароль.'; msg.className = 'status-msg err'; return; }
btn.disabled = true; btn.textContent = 'Входим...';
try {
const cred = await signInWithEmailAndPassword(auth, email, pass);
if (!cred.user.emailVerified) {
msg.textContent = 'Почта ещё не подтверждена! Проверь письмо на почте.';
msg.className = 'status-msg err';
return;
}
document.getElementById('modalOverlay').classList.remove('open');
} catch (e) {
msg.textContent = 'Неверный Email или пароль.';
msg.className = 'status-msg err';
} finally {
btn.disabled = false; btn.textContent = 'Войти в Разлом';
}
}
async function loadUserProfile(user) {
try {
const snapCount = await getCountFromServer(collection(db, 'preregistrations'));
totalSeekers = snapCount.data().count;
} catch (e) { totalSeekers = 0; }
const ref = doc(db, 'preregistrations', user.uid);
const snap = await getDoc(ref);
const shortUid = make9DigitUid(user.uid);
const defaultNick = 'Искатель #' + shortUid.slice(-4);
if (snap.exists()) {
const d = snap.data();
userData = {
uid: user.uid,
shortUid,
email: user.email,
platform: d.platform || 'ПК (Windows)',
nickname: d.nickname || defaultNick,
avatar: d.avatar || 'char1.png',
favorite: d.favorite || 'Серафина',
syncDays: d.syncDays || 0,
lastSyncDate: d.lastSyncDate || ''
};
} else {
userData = {
uid: user.uid, shortUid, email: user.email, platform: 'ПК (Windows)',
nickname: defaultNick, avatar: 'char1.png', favorite: 'Серафина', syncDays: 0, lastSyncDate: ''
};
await setDoc(ref, { ...userData, createdAt: serverTimestamp() }, { merge: true });
}
renderCabinet();
}
function renderCabinet() {
if (!userData) return;
const badge = document.getElementById('headerSeekerBadge');
if (badge) badge.textContent = ✦ ${userData.nickname} • Кабинет;
const lvl = Math.floor(userData.syncDays / 3) + 1;
document.getElementById('eosCabRank').textContent = ✦ РЕЗОНАНС УР. ${lvl} • ПЕРВОПРОХОДЕЦ;
document.getElementById('eosCabNickTitle').textContent = userData.nickname;
document.getElementById('eosCabUid').textContent = UID: ${userData.shortUid} 📋;
document.getElementById('eosCabPlat').textContent = userData.platform;
document.getElementById('eosNickInput').value = userData.nickname;
document.getElementById('eosFavSelect').value = userData.favorite;
document.getElementById('eosCabHero').style.background = THEMES[userData.favorite] || THEMES['Серафина'];
applyAvatarPreview(userData.avatar);
document.querySelectorAll('.av-item').forEach(item => {
item.classList.toggle('active', item.dataset.av === userData.avatar);
});
document.getElementById('eosSyncDays').textContent = ${userData.syncDays} дн.;
const today = new Date().toISOString().slice(0, 10);
const syncBtn = document.getElementById('eosSyncBtn');
if (userData.lastSyncDate === today) {
syncBtn.textContent = '✓ Синхронизировано сегодня';
syncBtn.disabled = true;
} else {
syncBtn.textContent = '✦ Синхронизироваться сегодня';
syncBtn.disabled = false;
}
const vault = document.getElementById('eosVault');
vault.innerHTML = '';
VAULT_ITEMS.forEach(v => {
const slot = el('div', { className: 'v-slot' + (totalSeekers >= v.goal ? ' on' : '') }, [
el('img', { src: v.img, alt: v.name }),
el('span', { text: v.name })
]);
vault.appendChild(slot);
});
}
async function saveProfile() {
if (!userData) return;
const nick = document.getElementById('eosNickInput').value.trim() || userData.nickname;
const fav = document.getElementById('eosFavSelect').value;
const activeAv = document.querySelector('.av-item.active');
const avatar = activeAv ? activeAv.dataset.av : userData.avatar;
const btn = document.getElementById('eosSaveBtn');
btn.disabled = true; btn.textContent = 'Сохранение...';
try {
await updateDoc(doc(db, 'preregistrations', userData.uid), { nickname: nick, favorite: fav, avatar });
userData.nickname = nick; userData.favorite = fav; userData.avatar = avatar;
renderCabinet();
const ok = document.getElementById('eosSaveOk');
ok.style.display = 'block';
setTimeout(() => { ok.style.display = 'none'; }, 2200);
} finally {
btn.disabled = false; btn.textContent = 'Сохранить профиль';
}
}
async function dailySync() {
if (!userData) return;
const today = new Date().toISOString().slice(0, 10);
if (userData.lastSyncDate === today) return;
const newDays = (userData.syncDays || 0) + 1;
await updateDoc(doc(db, 'preregistrations', userData.uid), { syncDays: newDays, lastSyncDate: today });
userData.syncDays = newDays;
userData.lastSyncDate = today;
if (window.playResonanceSound) window.playResonanceSound([523.25, 659.25, 783.99, 1046.50]);
renderCabinet();
}
function downloadPassCard() {
if (!userData) return;
const c = document.createElement('canvas');
c.width = 900; c.height = 500;
const ctx = c.getContext('2d');
const grad = ctx.createLinearGradient(0, 0, 900, 500);
grad.addColorStop(0, '#090e1c'); grad.addColorStop(0.5, '#191f3a'); grad.addColorStop(1, '#070a12');
ctx.fillStyle = grad; ctx.fillRect(0, 0, 900, 500);
ctx.strokeStyle = '#f3d27a'; ctx.lineWidth = 4;
ctx.strokeRect(18, 18, 864, 464);
ctx.fillStyle = '#f3d27a'; ctx.font = 'bold 22px Segoe UI, sans-serif';
ctx.fillText('ГРАНЬ БЕЗМОЛВИЯ • EDGE OF SILENCE', 48, 68);
ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 16px Segoe UI, sans-serif';
ctx.fillText('ОФИЦИАЛЬНЫЙ ПРОПУСК ИСКАТЕЛЯ • ПАТЧ 1.0', 48, 96);
ctx.fillStyle = '#ffffff'; ctx.font = 'bold 44px Segoe UI, sans-serif';
ctx.fillText(userData.nickname, 48, 185);
ctx.fillStyle = '#f3d27a'; ctx.font = 'bold 24px Segoe UI, sans-serif';
ctx.fillText(UID: ${userData.shortUid}, 48, 235);
ctx.fillStyle = '#cbd5e1'; ctx.font = '20px Segoe UI, sans-serif';
ctx.fillText(Платформа: ${userData.platform}, 48, 285);
ctx.fillText(Фаворит 1.0: ${userData.favorite}, 48, 320);
ctx.fillText(Резонанс: Ур. ${Math.floor(userData.syncDays / 3) + 1} (${userData.syncDays} дн. синхронизации), 48, 355);
ctx.fillStyle = '#94a3b8'; ctx.font = '16px Segoe UI, sans-serif';
ctx.fillText('savhikcevv.github.io/gran_bezmolviya', 48, 445);
const finishDownload = () => {
const link = document.createElement('a');
link.download = Pass_${userData.shortUid}.png;
link.href = c.toDataURL('image/png');
link.click();
};
const portraitSrc = userData.avatar === 'eye' ? (HERO_IMG[userData.favorite] || 'char1.png') : userData.avatar;
const img = new Image();
img.crossOrigin = 'anonymous';
img.onload = () => {
ctx.save();
ctx.beginPath();
ctx.roundRect(620, 65, 220, 320, 18);
ctx.clip();
ctx.drawImage(img, 620, 65, 220, 320);
ctx.restore();
ctx.strokeStyle = '#f3d27a';
ctx.lineWidth = 3;
ctx.beginPath();
ctx.roundRect(620, 65, 220, 320, 18);
ctx.stroke();
finishDownload();
};
img.onerror = finishDownload;
img.src = portraitSrc;
}
injectUI();
onAuthStateChanged(auth, (user) => {
if (user && user.emailVerified) loadUserProfile(user);
});