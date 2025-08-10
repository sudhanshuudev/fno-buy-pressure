
// FnO Buying Pressure - frontend only
// Uses public CORS proxy allorigins (https://api.allorigins.win/raw?url=...)
// WARNING: public proxies can rate-limit. For reliable usage, host a small backend proxy.

const FNO_SYMBOLS = [
  "RELIANCE","TCS","INFY","HDFCBANK","ICICIBANK","HDFC","KOTAKBANK","LT","ITC","AXISBANK",
  "SBIN","BHARTIARTL","BAJAJ-AUTO","MARUTI","HINDUNILVR","SUNPHARMA","TECHM","ONGC","BPCL","TATASTEEL"
];

const PROXY = "https://api.allorigins.win/raw?url=";
const NSE_QUOTE = symbol => `https://www.nseindia.com/api/quote-equity?symbol=${encodeURIComponent(symbol)}`;

let prevData = {};
let timer = null;
let intervalSec = 10;
let threshold = 70;

function el(id){ return document.getElementById(id) }

function formatNum(n){ return (Math.round(n*100)/100).toLocaleString() }

async function fetchSymbol(symbol){
  const url = PROXY + encodeURIComponent(NSE_QUOTE(symbol));
  try{
    const resp = await fetch(url);
    if(!resp.ok) throw new Error('bad response');
    const j = await resp.json();
    // try to extract lastPrice and totalTradedVolume
    const data = j.priceInfo || j.data || j;
    const ltp = Number(j.priceInfo?.lastPrice ?? j.data?.lastPrice ?? j.lastPrice ?? 0);
    const vol = Number(j.totalTradedVolume ?? j.priceInfo?.totalTradedVolume ?? (j.data?.totalTradedVolume) ?? 0);
    return {symbol, ltp: ltp || 0, vol: vol || 0};
  }catch(err){
    console.warn("fetch failed", symbol, err);
    return {symbol, ltp:0, vol:0, error:true};
  }
}

function computeScore(curr, prev){
  if(!prev) return 0;
  const pchg = prev.ltp ? ((curr.ltp - prev.ltp)/prev.ltp)*100 : 0;
  const vchg = prev.vol ? ((curr.vol - prev.vol)/prev.vol)*100 : 0;
  if(pchg>0 && vchg>0){
    return pchg * vchg; // simple multiplier
  }
  return 0;
}

function renderList(results){
  const list = el('list');
  list.innerHTML = "";
  results.forEach(r => {
    const div = document.createElement('div');
    div.className = 'card';
    const sym = document.createElement('div'); sym.className='sym'; sym.textContent = r.symbol;
    const score = document.createElement('div'); score.className = 'score'; score.textContent = r.score.toFixed(1);
    const detail = document.createElement('div'); detail.innerHTML = `LTP: ${formatNum(r.ltp)} &nbsp; P%:${r.pchg?.toFixed(2)||0} V%:${r.vchg?.toFixed(2)||0}`;
    div.appendChild(sym); div.appendChild(score); div.appendChild(detail);
    if(r.score < threshold) score.classList.add('low');
    list.appendChild(div);
  });
}

async function pollOnce(){
  const promises = FNO_SYMBOLS.map(s => fetchSymbol(s));
  const all = await Promise.all(promises);
  const results = [];
  for(const curr of all){
    const prev = prevData[curr.symbol];
    const pchg = prev && prev.ltp ? ((curr.ltp - prev.ltp)/prev.ltp)*100 : 0;
    const vchg = prev && prev.vol ? ((curr.vol - prev.vol)/prev.vol)*100 : 0;
    const score = (pchg>0 && vchg>0) ? pchg * vchg : 0;
    results.push({symbol: curr.symbol, ltp: curr.ltp, pchg, vchg, score});
    prevData[curr.symbol] = {ltp: curr.ltp, vol: curr.vol};
  }
  results.sort((a,b)=>b.score - a.score);
  renderList(results);
  // fire alert for top crossing threshold
  if(results.length){
    const top = results[0];
    if(top.score >= threshold){
      notifyAndVibrate(top);
    }
  }
}

function notifyAndVibrate(top){
  const msg = `${top.symbol} BUYING! Score ${top.score.toFixed(1)}`;
  if(window.Notification && Notification.permission === 'granted'){
    new Notification("Buying Alert", { body: msg, tag: top.symbol });
  } else {
    console.log("Notification not granted");
  }
  if("vibrate" in navigator){
    try{ navigator.vibrate([300,100,300]); } catch(e){}
  }
}

function startPoll(){
  if(timer) return;
  intervalSec = Number(el('interval').value) || 10;
  threshold = Number(el('threshold').value) || 70;
  pollOnce();
  timer = setInterval(pollOnce, intervalSec*1000);
  el('startBtn').disabled = true;
  el('stopBtn').disabled = false;
}

function stopPoll(){
  if(timer) clearInterval(timer);
  timer = null;
  el('startBtn').disabled = false;
  el('stopBtn').disabled = true;
}

window.addEventListener('load', ()=>{
  el('startBtn').addEventListener('click', ()=>{
    if(window.Notification && Notification.permission !== 'granted'){
      Notification.requestPermission().then(perm=>{
        if(perm === 'granted') startPoll();
        else startPoll(); // still start but notifications won't show
      });
    } else startPoll();
  });
  el('stopBtn').addEventListener('click', stopPoll);
});
