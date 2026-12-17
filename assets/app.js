(function(){
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var WA = 'https://wa.me/5581986454898?text=';
  var $ = function(s,c){return (c||document).querySelector(s)};
  var $$ = function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))};
  var clamp = function(v,a,b){return Math.min(b,Math.max(a,v))};
  var smooth = function(t){t=clamp(t,0,1);return t*t*(3-2*t)};

  /* ---------- menu ---------- */
  var menu = $('#menu'), nav = $('#nav');
  function setMenu(o){nav.classList.toggle('open',o);menu.setAttribute('aria-expanded',o);menu.firstElementChild.textContent=o?'Fechar':'Menu'}
  menu.addEventListener('click',function(){setMenu(!nav.classList.contains('open'))});
  $$('a',nav).forEach(function(a){a.addEventListener('click',function(){setMenu(false)})});

  /* ---------- reveal on scroll ---------- */
  var rev = $$('.reveal');
  rev.forEach(function(el,i){var sib=el.parentElement.querySelectorAll(':scope > .reveal');el.style.setProperty('--d',(Array.prototype.indexOf.call(sib,el)*0.08)+'s')});
  if('IntersectionObserver' in window && !reduce){
    var io = new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12,rootMargin:'0px 0px -6% 0px'});
    rev.forEach(function(el){io.observe(el)});
  } else rev.forEach(function(el){el.classList.add('in')});

  /* ---------- hero journey ---------- */
  var journey = $('.journey');
  var s1 = $('.slide--1'), s2 = $('.slide--2');
  var imgs = $$('.slide img');
  var caps = $$('.cap');
  var rail = $$('.rail li'), railFill = $('.rail__fill'), pbarI = $('.pbar i'), hint = $('.hint');
  var target = 0, cur = 0, ticking = false, lastKey = '';
  var FADE = 0.03;

  function readTarget(){
    var r = journey.getBoundingClientRect();
    var total = journey.offsetHeight - window.innerHeight;
    target = total > 0 ? clamp(-r.top / total, 0, 1) : 0;
  }
  function render(p){
    var key = p.toFixed(4);
    if(key === lastKey) return;
    lastKey = key;
    // wipes
    var w1 = smooth((p-0.44)/0.08), w2 = smooth((p-0.68)/0.08);
    s1.style.clipPath = 'inset(' + (100-100*w1).toFixed(2) + '% 0 0 0)';
    s2.style.clipPath = 'inset(' + (100-100*w2).toFixed(2) + '% 0 0 0)';
    // slow push-in per slide
    var ranges = [[0,0.52],[0.44,0.78],[0.68,1]];
    imgs.forEach(function(im,i){
      var t = clamp((p-ranges[i][0])/(ranges[i][1]-ranges[i][0]),0,1);
      im.style.transform = 'scale(' + (1.12-0.1*t).toFixed(4) + ') translate3d(0,' + (-1.5*t).toFixed(2) + '%,0)';
    });
    // captions
    caps.forEach(function(c){
      var a = parseFloat(c.dataset.in), b = parseFloat(c.dataset.out);
      var inn = smooth((p-a)/FADE), out = 1 - smooth((p-(b-FADE))/FADE);
      var o = (a===0?1:inn) * out;
      c.style.opacity = o.toFixed(3);
      c.style.visibility = o > 0.01 ? 'visible' : 'hidden';
      var y = (1-inn)*34 + (1-out)*-24;
      c.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0)';
    });
    // rail
    var idx = p < 0.5 ? 0 : p < 0.74 ? 1 : 2;
    rail.forEach(function(li,i){li.classList.toggle('on', p > 0.26 && i === idx)});
    var railEl = $('.rail'); if(railEl) railEl.classList.toggle('show', p > 0.26 && p < 0.99);
    var prog = clamp((p-0.26)/0.66,0,1);
    if(railFill) railFill.style.transform = 'scaleY(' + prog.toFixed(3) + ')';
    if(pbarI) pbarI.style.transform = 'scaleX(' + p.toFixed(3) + ')';
    if(hint) hint.style.opacity = p > 0.04 ? 0 : 1;
  }
  function loop(){
    var d = target - cur;
    if(Math.abs(d) < 0.0004){cur = target; render(cur); ticking = false; return}
    cur += d * 0.12;
    render(cur);
    requestAnimationFrame(loop);
  }
  function onScroll(){
    readTarget();
    if(!ticking){ticking = true; requestAnimationFrame(loop)}
  }
  if(!reduce){
    window.addEventListener('scroll',onScroll,{passive:true});
    window.addEventListener('resize',function(){lastKey='';onScroll()});
    readTarget(); cur = target; lastKey=''; render(cur);
  }

  /* ---------- trade photo parallax ---------- */
  var tp = $('.trade__photo img'), tsec = $('.trade');
  if(tp && !reduce){
    var tt = false;
    window.addEventListener('scroll',function(){
      if(tt) return; tt = true;
      requestAnimationFrame(function(){
        var r = tsec.getBoundingClientRect(), h = window.innerHeight;
        if(r.bottom > 0 && r.top < h){
          var p = clamp((h - r.top)/(h + r.height),0,1);
          tp.style.transform = 'translate3d(0,' + (-9 + p*9).toFixed(2) + '%,0)';
        }
        tt = false;
      });
    },{passive:true});
  }

  /* ---------- collection: filter + asymmetric rhythm ---------- */
  var pieces = $$('.piece'), filterBtns = $$('.filters button'), countEl = $('#count');

  /* ---------- cart ---------- */
  var KEY = 'queridos-cart-v1', cart = [];
  try{ cart = JSON.parse(localStorage.getItem(KEY)) || []; if(!Array.isArray(cart)) cart = []; }catch(e){ cart = []; }
  var cartBtn = $('#cartbtn'), cartN = $('#cartn'), drawer = $('#drawer'), veil = $('#veil'), body = $('#drawer-body'),
      dCount = $('#drawer-count'), checkout = $('#checkout'), toast = $('#toast'), lastFocus = null, toastT;
  function save(){ try{ localStorage.setItem(KEY, JSON.stringify(cart)); }catch(e){} }
  function total(){ return cart.reduce(function(s,i){return s+i.qty},0); }
  function esc(s){ return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]}); }
  function drawCart(){
    var n = total();
    cartN.textContent = n; cartBtn.classList.toggle('has', n>0);
    cartBtn.setAttribute('aria-label', 'Abrir carrinho, ' + n + (n===1?' item':' itens'));
    dCount.textContent = n ? '(' + n + ')' : '';
    if(!cart.length){
      body.innerHTML = '<div class="empty"><b>Seu carrinho está vazio.</b>Adicione peças da coleção e envie a lista para a loja.</div>';
      checkout.setAttribute('aria-disabled','true'); checkout.removeAttribute('href');
    } else {
      body.innerHTML = cart.map(function(i,k){
        return '<div class="line"><img src="'+esc(i.img)+'" alt="" width="76" height="92"><div><h3>'+esc(i.name)+'</h3><div class="line__row"><div class="qty"><button type="button" data-a="dec" data-k="'+k+'" aria-label="Diminuir quantidade de '+esc(i.name)+'">−</button><span aria-live="polite">'+i.qty+'</span><button type="button" data-a="inc" data-k="'+k+'" aria-label="Aumentar quantidade de '+esc(i.name)+'">+</button></div><button class="rm" type="button" data-a="rm" data-k="'+k+'">Remover</button></div></div></div>';
      }).join('');
      var msg = 'Olá! Vim pelo site da Queridos Acessórios e quero este pedido:\n' + cart.map(function(i){return '• ' + i.qty + 'x ' + i.name}).join('\n') + '\n\nPode me confirmar disponibilidade e valores?';
      checkout.removeAttribute('aria-disabled'); checkout.href = WA + encodeURIComponent(msg);
    }
    $$('.ask').forEach(function(a){
      var inCart = cart.some(function(i){return i.name === a.dataset.p});
      a.classList.toggle('added', inCart);
    });
  }
  function say(t){ toast.textContent = t; toast.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function(){toast.classList.remove('on')}, 2200); }
  function openCart(){
    lastFocus = document.activeElement; veil.hidden = false; toast.classList.remove('on');
    requestAnimationFrame(function(){veil.classList.add('on')});
    drawer.classList.add('open'); drawer.setAttribute('aria-hidden','false'); document.body.classList.add('lock');
    $('#drawer-x').focus();
  }
  function closeCart(){
    veil.classList.remove('on'); drawer.classList.remove('open'); drawer.setAttribute('aria-hidden','true'); document.body.classList.remove('lock');
    setTimeout(function(){veil.hidden = true}, 400);
    if(lastFocus) lastFocus.focus();
  }
  function add(btn){
    var piece = btn.closest('.piece'), name = btn.dataset.p, img = $('img',piece).getAttribute('src');
    var found = cart.filter(function(i){return i.name === name})[0];
    if(found) found.qty++; else cart.push({name:name, img:img, qty:1});
    save(); drawCart();
    cartBtn.classList.remove('bump'); void cartBtn.offsetWidth; cartBtn.classList.add('bump');
    say(name + ' no carrinho');
  }
  $('#grid').addEventListener('click', function(e){
    var b = e.target.closest('.ask'); if(b) add(b);
  });
  body.addEventListener('click', function(e){
    var b = e.target.closest('button[data-a]'); if(!b) return;
    var k = +b.dataset.k, a = b.dataset.a;
    if(a === 'inc') cart[k].qty++;
    else if(a === 'dec'){ cart[k].qty--; if(cart[k].qty < 1) cart.splice(k,1); }
    else cart.splice(k,1);
    save(); drawCart();
  });
  $('#clear').addEventListener('click', function(){ cart = []; save(); drawCart(); });
  cartBtn.addEventListener('click', openCart);
  $('#drawer-x').addEventListener('click', closeCart);
  veil.addEventListener('click', closeCart);
  document.addEventListener('keydown', function(e){
    if(!drawer.classList.contains('open')) return;
    if(e.key === 'Escape') closeCart();
    if(e.key === 'Tab'){
      var f = $$('button, a[href]', drawer).filter(function(x){return !x.disabled && x.offsetParent !== null});
      if(!f.length) return;
      var first = f[0], last = f[f.length-1];
      if(e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
      else if(!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
    }
  });
  drawCart();

  function layout(){
    var vis = pieces.filter(function(p){return !p.hidden});
    vis.forEach(function(p,i){
      p.className = p.className.replace(/\b(k\d|solo)\b/g,'').trim();
      p.classList.add('k' + (i % 4));
    });
    if(vis.length % 4 === 1 || (vis.length % 2 === 1 && vis.length % 4 === 1)){
      var last = vis[vis.length-1]; last.classList.remove('k0','k1','k2','k3'); last.classList.add('solo');
    }
    if(countEl) countEl.textContent = vis.length;
  }
  filterBtns.forEach(function(b){
    b.addEventListener('click',function(){
      var f = b.dataset.f;
      filterBtns.forEach(function(x){var on = x===b; x.classList.toggle('is-on',on); x.setAttribute('aria-pressed',on)});
      pieces.forEach(function(p){p.classList.add('is-out')});
      setTimeout(function(){
        pieces.forEach(function(p){p.hidden = !(f==='all' || p.dataset.cat===f)});
        layout();
        requestAnimationFrame(function(){pieces.forEach(function(p){p.classList.remove('is-out')})});
      }, reduce ? 0 : 280);
    });
  });
  layout();
  // reveal pieces as they scroll in
  if('IntersectionObserver' in window && !reduce){
    pieces.forEach(function(p){p.classList.add('reveal')});
    var io2 = new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io2.unobserve(e.target)}})},{threshold:.08});
    pieces.forEach(function(p){io2.observe(p)});
  }
})();
