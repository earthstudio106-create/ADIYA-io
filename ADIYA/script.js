/* ---------- CONFIG ---------- */
const BACKEND_URL = "http://localhost:3000"; // <-- change to deployed server if needed

/* ---------- Firebase web SDK already added in Pen settings (v8) ----------
   Initialize using your firebaseConfig (the web config from Firebase console) */
const firebaseConfig = {
  apiKey: "AIzaSyBQINoHBHyCmjj3LQ57duUf6jksSe9WX1I",
  authDomain: "adiya-login.firebaseapp.com",
  projectId: "adiya-login",
  storageBucket: "adiya-login.firebasestorage.app",
  messagingSenderId: "224426906248",
  appId: "1:224426906248:web:dfa2eedf54da96ab46453d"
};
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const provider = new firebase.auth.GoogleAuthProvider();

/* ---------- ELEMENTS ---------- */
const loginBtn = document.getElementById('login-btn');
const logoutBtn = document.getElementById('logout-btn');
const loginArea = document.getElementById('login-area');
const userArea = document.getElementById('user-area');
const userNameSpan = document.getElementById('user-name') || document.createElement('span');
const askBtn = document.getElementById('askBtn');
const micBtn = document.getElementById('micBtn');
const imgBtn = document.getElementById('imgBtn');
const queryInput = document.getElementById('queryInput');
const chatLog = document.getElementById('chatLog');
const imagesGrid = document.getElementById('imagesGrid');
const statusDiv = document.getElementById('status');
const localLogs = document.getElementById('localLogs');
const clearLogs = document.getElementById('clearLogs');

/* ---------- AUTH ---------- */
loginBtn.addEventListener('click', () => {
  auth.signInWithPopup(provider)
    .then(result => {
      const user = result.user;
      loginArea.style.display = 'none';
      userArea.style.display = 'block';
      userNameSpan.id = 'user-name';
      userNameSpan.textContent = user.displayName;
      document.querySelector('#user-area').prepend(userNameSpan);
      addMessage(`Welcome, ${user.displayName}!`, 'adiya');
    })
    .catch(err => alert('Login failed: ' + err.message));
});
logoutBtn.addEventListener('click', () => {
  auth.signOut();
  loginArea.style.display = 'block';
  userArea.style.display = 'none';
  chatLog.innerHTML = '';
});

/* ---------- chat helpers ---------- */
function addMessage(text, who='adiya') {
  const d = document.createElement('div');
  d.className = 'msg ' + (who==='user' ? 'user' : 'adiya');
  d.textContent = text;
  chatLog.appendChild(d);
  chatLog.scrollTop = chatLog.scrollHeight;

  const logs = JSON.parse(localStorage.getItem('adiya_logs')||'[]');
  logs.push({ ts: Date.now(), who, text });
  localStorage.setItem('adiya_logs', JSON.stringify(logs));
  renderLogs();
}
function renderLogs(){
  const logs = JSON.parse(localStorage.getItem('adiya_logs')||'[]');
  localLogs.innerHTML = logs.slice().reverse().map(l=>{
    return `<div><small>${new Date(l.ts).toLocaleString()}</small><div><b>${l.who}</b>: ${escapeHtml(l.text)}</div></div>`;
  }).join('');
}
function escapeHtml(s){ return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'); }
clearLogs && clearLogs.addEventListener('click', ()=>{ localStorage.removeItem('adiya_logs'); renderLogs(); });

/* ---------- Voice (STT) and TTS ---------- */
let recognition = null;
if(window.SpeechRecognition || window.webkitSpeechRecognition){
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SR();
  recognition.lang = 'en-US';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.onstart = ()=> status('Listening…');
  recognition.onresult = (e)=> {
    const t = e.results[0][0].transcript;
    queryInput.value = t;
    // automatically send
    ask();
  };
  recognition.onerror = ()=> status('Mic error');
  recognition.onend = ()=> status('Ready');
} else {
  micBtn.disabled = true;
  micBtn.title = 'Speech not supported in this browser';
}
function speak(text){
  if('speechSynthesis' in window){
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  }
}

/* ---------- Ask function (calls backend) ---------- */
askBtn.addEventListener('click', ask);
queryInput.addEventListener('keypress', e=>{ if(e.key==='Enter') ask(); });
micBtn.addEventListener('click', ()=> recognition ? recognition.start() : alert('Use Chrome/Edge'));

async function ask(){
  const q = queryInput.value.trim();
  if(!q) return;
  addMessage(q,'user');
  queryInput.value = '';
  statusDiv.textContent = 'Thinking…';

  try {
    const res = await fetch(`${BACKEND_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: q })
    });
    if(!res.ok){
      const t = await res.text();
      addMessage('Error from server: ' + t, 'adiya');
      statusDiv.textContent = 'Error';
      return;
    }
    const json = await res.json();
    const answer = json.answer || 'No answer';
    addMessage(answer,'adiya');
    speak(answer);
    statusDiv.textContent = 'Ready';
  } catch(e){
    console.error(e);
    addMessage('Network error — check backend URL','adiya');
    statusDiv.textContent = 'Error';
  }
}

/* ---------- Image demo (picsum) ---------- */
imgBtn.addEventListener('click',()=>{
  const q = queryInput.value.trim();
  if(!q) return alert('Type image query');
  imagesGrid.innerHTML = '';
  for(let i=0;i<6;i++){
    const img = document.createElement('img');
    img.src = `https://picsum.photos/seed/${encodeURIComponent(q)}${i}/400/300`;
    imagesGrid.appendChild(img);
  }
});

/* ---------- init ---------- */
renderLogs();
statusDiv.textContent = 'Ready';
