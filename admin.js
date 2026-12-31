// The owner's dashboard: reads /v1/admin on the app's server. Everything is put on the page as text, never as HTML.
(function(){
var GOOGLE='234455723503-9b911lnvcuk5evup5c96pubcd6qk41l3.apps.googleusercontent.com',KEY='AIzaSyCT6S5vLQCe_JRPLjS_LLegc9O0Xne-vX4',
  API=/^(localhost|127\.)/.test(location.hostname)?'http://127.0.0.1:8792':'https://studio-234455723503.us-central1.run.app';
var $=function(i){return document.getElementById(i)},token=localStorage.getItem('admin'),turn=0;

function el(tag,text,cls,kids){var e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;(kids||[]).forEach(function(k){if(k)e.append(k)});return e}
function link(text,href,cls){var a=el('a',text,cls);a.href=href;return a}
function show(id){['enter','list','one'].forEach(function(x){$(x).hidden=x!=id});$('out').hidden=id=='enter'}
function note(t){$('note').hidden=!t;$('note').textContent=t||''}
function many(n,one,more){return n.toLocaleString('en-US')+' '+(n==1?one:more||one+'s')}
function money(c){return '$'+(c/100).toLocaleString('en-US',{minimumFractionDigits:c%100?2:0,maximumFractionDigits:2})}
function date(t){var d=new Date(t*1000);return d.toLocaleDateString('en-US',Object.assign({month:'short',day:'numeric'},Math.abs(d-new Date())>300*864e5?{year:'numeric'}:{}))}
function clock(t){return new Date(t*1000).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}
function daysAgo(t){var a=new Date(),b=new Date(t*1000);a.setHours(0,0,0,0);b.setHours(0,0,0,0);return Math.round((a-b)/864e5)}
function day(t){var n=daysAgo(t);return n<1?'Today':n==1?'Yesterday':date(t)}
function ago(t){if(!t)return 'Never';var m=(Date.now()/1000-t)/60,n=daysAgo(t);return m<60?'Just now':n<1?'Today':n==1?'Yesterday':n<30?n+' days ago':date(t)}

function call(path,body){
  return fetch(API+path,{method:body?'POST':'GET',cache:'no-store',headers:Object.assign({'Content-Type':'application/json'},token?{Authorization:'Bearer '+token}:{}),body:body?JSON.stringify(body):undefined})
  .catch(function(){throw Error('No connection. Try again.')})
  .then(function(r){return r.json().catch(function(){return{}}).then(function(d){if(r.ok)return d;var e=Error(typeof d.message=='string'?d.message:'Something went wrong. Try again in a few minutes.');e.code=d.code;throw e})})}
function leave(){token=null;localStorage.removeItem('admin');$('groups').textContent=$('sums').textContent=$('one').textContent='';show('enter');googleButton()}

function trouble(a){return a.status=='past_due'?"Payment didn't go through. New Studio cars are on hold.":a.ending?'Cancelled. Ends '+date(a.renews)+'.':a.status=='trialing'?'On a free trial until '+date(a.renews)+'.':''}
function plan(a){return a.plan||(a.status=='canceled'?'Plan ended':'No plan')}
function used(a){return a.included?a.cars+' of '+many(a.included,'car'):many(a.cars,'car')}

function row(a){
  var info=[plan(a),many(a.people,'person','people')];if(a.plan)info.push(used(a));
  var warn=trouble(a)||(a.people&&!a.last_active?'Nobody has signed in yet':'');
  return el('li',null,'',[(function(){var l=link(null,'#'+a.id,'line2');l.append(el('b',a.name),el('b',a.group=='customer'?money(a.cents):'','r'),el('span',info.join(', ')),el('span',a.last_active?ago(a.last_active):'','r'));if(warn)l.append(el('span',warn,'warn'));return l})()])}
function sums(where,items){where.textContent='';items.forEach(function(x){where.append(el('div',null,'',[el('dt',x[0]),el('dd',x[1])]))})}
function drawList(d){
  sums($('sums'),[[d.customers==1?'paying customer':'paying customers',d.customers],[d.people==1?'person on their team':'people on their teams',d.people],[d.cars==1?'car this month':'cars this month',d.cars.toLocaleString('en-US')],['this month so far, before tax',money(d.cents)]]);
  var g=$('groups');g.textContent='';
  [['customer','Customers','No paying customers yet.'],['no_plan','Signed up, no plan',''],['test','Free test accounts',''],['closed','Closed','']].forEach(function(x){
    var rows=d.accounts.filter(function(a){return a.group==x[0]});if(!rows.length&&!x[2])return;
    var ul=el('ul',null,'rows',rows.map(row));
    if(x[0]=='closed')g.append(el('details',null,'',[el('summary','Closed accounts ('+rows.length+')'),ul]));
    else g.append(el('h2',x[1]),rows.length?ul:el('p',x[2],'none'))});
  show('list')}

// Long lists start short, so a phone doesn't scroll forever.
function more(where,items,n,draw){draw(items.slice(0,n));if(items.length<=n)return;var b=el('button','Show all '+items.length,'link more');b.onclick=function(){b.remove();draw(items.slice(n))};where.append(b)}
function who(e){return e.who||(e.who===''?'Someone who left the team':'Someone')}
function did(e){return e.kind=='studio'?'Put a car in the studio':e.kind=='photos'?'Sent '+many(e.count,'photo'):'Signed in'}
function line(a,b,c,d,warn){var x=el('div',null,'line2',[el('b',a),el('b',b,'r'),el('span',c),el('span',d,'r')]);if(warn)x.append(el('span',warn,'warn'));return el('li',null,'',[x])}
function drawOne(a){
  var o=$('one');o.textContent='';
  o.append(link('All accounts','#','back'),el('h1',a.name),
    el('p',[plan(a),a.group=='test'?'free test account':'',a.created?'joined '+date(a.created):''].filter(Boolean).join(', '),'about'));
  if(trouble(a))o.append(el('p',trouble(a),'alert'));
  var s=el('dl',null,'sums'),paying=a.group=='customer';
  sums(s,[['last active',ago(a.last_active)],[a.included?'of '+many(a.included,'car')+' this month':a.cars==1?'car this month':'cars this month',a.cars.toLocaleString('en-US')]]
    .concat(paying?[['this month so far, before tax',money(a.cents)],[a.ending?'plan ends':'next bill',a.renews?date(a.renews):'None']]:[]));o.append(s);
  if(/^cus_\w+$/.test(a.customer))o.append(link('Open in Stripe','https://dashboard.stripe.com/customers/'+a.customer,'out'));

  o.append(el('h2','Team'));
  o.append(a.team.length?el('ul',null,'rows',a.team.map(function(p){
    var work=[p.cars?many(p.cars,'studio car'):'',p.photos?many(p.photos,'photo')+' sent':''].filter(Boolean).join(', ');
    return line(p.email,p.last_active?ago(p.last_active):'',(p.role=='manager'?'Manager':'Sales associate')+(work?', '+work:''),'',
      p.state=='invited'?"Hasn't joined yet":p.state=='expired'?'Invitation ran out before they joined':'')})):el('p','Nobody is on this account.','none'));
  if(a.team.length)o.append(el('p','Cars and photos are from the last '+a.days+' days.','fine'));

  o.append(el('h2','Activity'));var last='',ul,log=el('div');o.append(log);
  more(o,a.activity,10,function(some){some.forEach(function(e){var d=day(e.at);if(d!=last){last=d;ul=el('ul',null,'rows');log.append(el('h3',d,'day'),ul)}
    ul.append(line(did(e),clock(e.at),[e.car,who(e)].filter(Boolean).join(', '),''))})});
  if(!a.activity.length)o.append(el('p','Nothing in the last '+a.days+' days.','none'));

  o.append(el('h2','Cars'));
  var cars=el('ul',null,'rows');if(a.vehicles.length)o.append(cars);else o.append(el('p','No cars in the last '+a.days+' days.','none'));
  more(o,a.vehicles,10,function(some){some.forEach(function(c){
    cars.append(line(c.name,c.at?ago(c.at):'',[c.photos?many(c.photos,'photo')+' sent':'',c.studio?'in the studio'+(c.studio>1?' ('+c.studio+' credits)':''):''].filter(Boolean).join(', '),''))})});
  show('one')}

function open(keep){
  if(!token)return leave();
  var id=location.hash.slice(1),mine=++turn;note('');document.body.classList.add('busy');
  call('/v1/admin/accounts'+(id?'/'+encodeURIComponent(id):'')).then(function(d){if(mine!=turn)return;(id?drawOne:drawList)(d);if(!keep)scrollTo(0,0)})
  .catch(function(e){if(mine!=turn)return;if(e.code=='signed_out'||e.code=='not_admin')leave();else show(id?'one':'list');note(e.message)})
  .then(function(){if(mine==turn)document.body.classList.remove('busy')})}

function enter(r){note('');
  fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key='+KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({postBody:'id_token='+encodeURIComponent(r.credential)+'&providerId=google.com',requestUri:location.origin,returnSecureToken:true})})
  .then(function(x){return x.json().then(function(d){if(!x.ok||!d.idToken)throw Error("Google sign-in didn't work. Try again.");return call('/v1/admin/session',{id_token:d.idToken})})})
  .then(function(d){token=d.token;localStorage.setItem('admin',token);open()}).catch(function(e){note(e.message)})}
var ready=false;
function googleButton(){if(!window.google||!google.accounts||$('enter').hidden)return;
  if(!ready){google.accounts.id.initialize({client_id:GOOGLE,callback:enter,ux_mode:'popup',auto_select:false,itp_support:true});ready=true}
  var g=$('google');g.textContent='';google.accounts.id.renderButton(g,{theme:'outline',size:'large',shape:'pill',text:'signin_with',width:Math.min(340,g.offsetWidth||340)})}

$('out').onclick=function(){call('/v1/admin/leave',{}).catch(function(){});turn++;leave();note('');history.replaceState(null,'',location.pathname)};
$('again').onclick=function(){open(true)};
addEventListener('hashchange',function(){if(token)open()});
addEventListener('load',googleButton);
// Back from another app: show what happened since.
var left=0;document.addEventListener('visibilitychange',function(){if(document.hidden)left=Date.now();else if(token&&left&&Date.now()-left>60000)open(true)});
open();
})();
