const MENU=[
{id:'espresso',name:'Espresso',price:90,sized:1,syn:['espresso']},
{id:'cappuccino',name:'Cappuccino',price:140,sized:1,syn:['cappuccino','capuccino']},
{id:'latte',name:'Latte',price:150,sized:1,syn:['latte','cafe latte']},
{id:'coldcoffee',name:'Cold coffee',price:160,sized:1,syn:['cold coffee','iced coffee']},
{id:'chai',name:'Masala chai',price:70,sized:1,syn:['masala chai','chai','tea']},
{id:'sandwich',name:'Veg sandwich',price:120,syn:['veg sandwich','sandwich']},
{id:'wrap',name:'Paneer wrap',price:150,syn:['paneer wrap','wrap']},
{id:'fries',name:'French fries',price:110,syn:['french fries','fries']},
{id:'brownie',name:'Brownie',price:100,syn:['brownie']},
{id:'muffin',name:'Blueberry muffin',price:90,syn:['blueberry muffin','muffin']}];
const SIZE={small:-20,medium:0,large:40};
const NUM={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,a:1,an:1};
let order=[];
const $=id=>document.getElementById(id);
const price=l=>{const m=MENU.find(x=>x.id===l.id);return (m.price+(m.sized?SIZE[l.size]:0))*l.qty};
const label=l=>{const m=MENU.find(x=>x.id===l.id);return l.qty+' × '+(m.sized?l.size+' ':'')+m.name};
const total=()=>order.reduce((s,l)=>s+price(l),0);

function findItem(seg){
  let best=null,len=0;
  for(const m of MENU)for(const s of m.syn){
    if(new RegExp('\\b'+s+'s?\\b').test(seg)&&s.length>len){best=m;len=s.length}
  }
  return best;
}
function parseSeg(seg){
  const item=findItem(seg);if(!item)return null;
  let qty=1;const q=seg.match(/\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|an?)\b/);
  if(q)qty=isNaN(q[1])?NUM[q[1]]:parseInt(q[1],10);
  const sz=(seg.match(/\b(small|medium|large)\b/)||[])[1]||'medium';
  return {id:item.id,qty:Math.max(1,Math.min(qty,20)),size:item.sized?sz:null};
}
function add(l){
  const ex=order.find(o=>o.id===l.id&&o.size===l.size);
  if(ex)ex.qty+=l.qty;else order.push(l);
}
function handle(raw){
  const t=raw.toLowerCase().replace(/[.!?]/g,' ').replace(/\s+/g,' ').trim();
  if(!t)return 'I didn’t catch that. Please try again.';
  if(/\b(place|confirm|checkout|check out|that'?s (all|it)|i'?m done)\b/.test(t))return place();
  if(/\b(clear|reset|start over|cancel (the |my )?(order|everything))\b/.test(t)){order=[];return 'Order cleared. What would you like?'}
  if(/\b(menu|what do you have|what'?s available|options)\b/.test(t))
    return 'We have '+MENU.map(m=>m.name+' for '+m.price+' rupees').join(', ')+'.';
  if(/\b(total|how much|bill)\b/.test(t))return order.length?'Your total is '+total()+' rupees.':'Your order is empty.';
  if(/\b(remove|delete|cancel|take off|no more)\b/.test(t)){
    const it=findItem(t);if(!it)return 'Which item should I remove?';
    const n=order.length;order=order.filter(o=>o.id!==it.id);
    return n===order.length?it.name+' isn’t in your order.':'Removed '+it.name+'.';
  }
  const added=[];
  for(const seg of t.split(/,| and | plus | also /)){
    const l=parseSeg(seg);if(l){add(l);added.push(label(l))}
  }
  if(!added.length)return 'Sorry, I couldn’t find that on the menu. Say “read the menu” to hear what we have.';
  return 'Added '+added.join(' and ')+'. Anything else? Total is '+total()+' rupees.';
}
function place(){
  if(!order.length)return 'Your order is empty. Add something first.';
  const n=Math.floor(100+Math.random()*900),t=total();
  // send order to the backend (kitchen). Fails silently if no server is running.
  fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({number:n,total:t,items:order.map(l=>({item:label(l),price:price(l)}))})}).catch(()=>{});
  $('done').innerHTML='<div class="done">Order #'+n+' placed. Total ₹'+t+'. Sent to the kitchen.</div>';
  order=[];
  return 'Order number '+n+' is placed. Your total is '+t+' rupees. Thank you!';
}
function render(){
  $('list').innerHTML=order.length?order.map(l=>'<li><span>'+label(l)+'</span><span class="price">₹'+price(l)+'</span></li>').join(''):'<li class="empty">Nothing yet. Tap the mic or a menu item.</li>';
  $('total').textContent='₹'+total();
}
function speak(s){
  if(!('speechSynthesis' in window))return;
  speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.lang='en-IN';speechSynthesis.speak(u);
}
function run(text){
  $('you').textContent='You: “'+text+'”';
  if(!/placed/.test($('done').textContent))$('done').innerHTML='';
  const reply=handle(text);
  $('done').innerHTML=$('done').innerHTML;
  $('bot').textContent=reply;speak(reply);render();
}
// menu
$('menu').innerHTML=MENU.map(m=>'<button data-id="'+m.id+'"><span>'+m.name+'</span><span class="price">₹'+m.price+'</span></button>').join('');
$('menu').onclick=e=>{const b=e.target.closest('button');if(!b)return;const m=MENU.find(x=>x.id===b.dataset.id);
  $('done').innerHTML='';add({id:m.id,qty:1,size:m.sized?'medium':null});$('bot').textContent='Added '+m.name+'.';render()};
$('send').onclick=()=>{const v=$('txt').value;$('txt').value='';if(v.trim())run(v)};
$('txt').onkeydown=e=>{if(e.key==='Enter')$('send').click()};
$('place').onclick=()=>run('place order');
$('clear').onclick=()=>{order=[];$('done').innerHTML='';$('bot').textContent='Order cleared.';render()};
// speech recognition
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let rec=null,listening=false;
if(!SR){$('mic').disabled=true;$('mic').textContent='No mic support';$('bot').textContent='Voice input needs Chrome or Edge. You can still type or tap the menu.'}
else{
  rec=new SR();rec.lang='en-IN';rec.interimResults=true;rec.continuous=false;
  rec.onstart=()=>{listening=true;$('mic').classList.add('on');$('mic').textContent='Listening…'};
  rec.onend=()=>{listening=false;$('mic').classList.remove('on');$('mic').textContent='Tap to speak'};
  rec.onresult=e=>{const r=e.results[e.results.length-1];$('you').textContent='You: “'+r[0].transcript+'”';if(r.isFinal)run(r[0].transcript)};
  rec.onerror=e=>{$('bot').textContent=(e.error==='not-allowed'||e.error==='service-not-allowed')
    ?'Microphone is blocked here. Allow mic access, open this page in its own tab, or type your order.'
    :'Voice error: '+e.error+'. Please try again or type.'};
  $('mic').onclick=()=>{if(listening){rec.stop();return}speechSynthesis&&speechSynthesis.cancel();try{rec.start()}catch(_){}};
}
render();
