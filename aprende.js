/* Guía interactiva · comportamiento de la página (antes en línea en aprende.html) */

/* ================= Red de seguridad =================
   Si /vendor/chart-….js no llega a cargar, definimos un sustituto mínimo para que
   el resto de la página (navegación, conceptos, cuestionario, calculadoras…) siga
   funcionando; solo quedarían vacíos los lienzos de las gráficas. */
if (typeof Chart === 'undefined') {
  window.Chart = class {
    constructor(){ this.data={labels:[],datasets:[{data:[]},{data:[]},{data:[]}]}; this.scales={}; this.canvas=null; }
    update(){} resize(){} destroy(){}
  };
  Chart.defaults = { font:{}, color:'#4A4A48', plugins:{ legend:{ labels:{} }, tooltip:{} } };
}

/* ================= Utilidades ================= */
// Los bloques .reveal esperan ocultos a entrar en pantalla. Si este script no llega, o llega pasados
// 3 s, el CSS los muestra él solo (ver «revealLate» en aprende.html); en ese caso ya no se vuelven a ocultar.
const lateStart = performance.now() > 2900;
if(!lateStart) document.documentElement.classList.add('js');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Cifras con punto de millares, también con cuatro cifras (1.000 €, 36.000 €)
const group = (v)=>String(Math.round(Math.abs(v))).replace(/\B(?=(\d{3})+(?!\d))/g,'.');
const num0 = { format:(v)=>(v<0?'−':'')+group(v) };
const eur0 = { format:(v)=>num0.format(v)+'\u00a0€' };
const setP = (el)=>{ const min=+el.min,max=+el.max,v=+el.value; el.style.setProperty('--p',((v-min)/(max-min)*100)+'%'); };
const css = (n)=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();

// Lleva una cifra de su valor en pantalla al nuevo. Cada llamada cancela la anterior, para que
// al arrastrar un deslizador no haya varias animaciones peleándose por el mismo número.
function animateValue(el, to, fmt){
  cancelAnimationFrame(el._raf);
  const from = el._shown ?? to;
  if(reduceMotion || from===to){ el._shown=to; el.textContent=fmt(to); return; }
  const start = performance.now(), dur = 350;
  const step = (t)=>{
    const k = Math.max(0, Math.min(1,(t-start)/dur));   // el primer fotograma puede llegar con una hora anterior a «start»
    el._shown = from + (to-from)*(1-Math.pow(1-k,3));
    el.textContent = fmt(el._shown);
    if(k<1) el._raf = requestAnimationFrame(step);
  };
  el._raf = requestAnimationFrame(step);
}

// Convierte un bloque que no es <button> en un control que también funciona con el teclado
function asButton(el, onPress){
  el.setAttribute('role','button'); el.tabIndex = 0;
  el.addEventListener('click', onPress);
  el.addEventListener('keydown', (e)=>{ if(e.key==='Enter' || e.key===' '){ e.preventDefault(); onPress(e); } });
}

/* ================= Barra de avance + sección activa ================= */
const progress = document.getElementById('progress');
let scrollTick = false;
function paintProgress(){
  scrollTick = false;
  const h = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.transform = 'scaleX('+(h>0 ? Math.min(1, window.scrollY/h) : 0)+')';
}
window.addEventListener('scroll', ()=>{ if(!scrollTick){ scrollTick = true; requestAnimationFrame(paintProgress); } }, {passive:true});
paintProgress();

const navLinks = document.querySelectorAll('[data-nav]');
const setNav = (id)=>navLinks.forEach(l=>l.classList.toggle('active', l.dataset.nav===id));
const spy = new IntersectionObserver((entries)=>{
  entries.forEach(e=>{
    if(e.isIntersecting) setNav(e.target.id);
    // Por encima de la primera sección (cabecera) sigue marcada la primera
    else if(e.target.id==='c1' && e.boundingClientRect.top>0) setNav('c1');
  });
}, {rootMargin:'-45% 0px -50% 0px'});
['c1','c2','c3','c4','c5','c6'].forEach(id=>{ const el=document.getElementById(id); if(el) spy.observe(el); });

/* ================= Reveal ================= */
const revObs = new IntersectionObserver((entries)=>{
  entries.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('in'); revObs.unobserve(e.target);} });
},{threshold:0.12});
document.querySelectorAll('.reveal').forEach(el=>{ if(lateStart) el.classList.add('in'); else revObs.observe(el); });

/* ================= Chart.js defaults ================= */
// Renderiza los lienzos a mayor densidad de píxeles (nítidos en cualquier pantalla)
Chart.defaults.devicePixelRatio = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
Chart.defaults.font.family = "'Figtree', sans-serif";
Chart.defaults.color = css('--muted');
if(reduceMotion) Chart.defaults.animation = false;
Chart.defaults.plugins.legend.labels.usePointStyle = true;
Chart.defaults.plugins.legend.labels.boxWidth = 8;
Chart.defaults.plugins.legend.labels.boxHeight = 8;
Chart.defaults.plugins.legend.labels.padding = 16;
// Desactiva los tooltips (el bocadillo negro) en todos los gráficos
Chart.defaults.plugins.tooltip.enabled = false;
Chart.defaults.plugins.tooltip.external = null;

/* ================= 1a · Inflación ================= */
const INF_LABELS = ['2020','2021','2022','2023','2024','2025','2026'];
const INF_PP = [1.000,1.003,0.974,0.899,0.869,0.845,0.823]; // poder de compra restante (IPC España, INE vía Bloomberg)
const INV_X = [1.000,1.158,1.414,1.158,1.434,1.697,2.283]; // MSCI World Net TR (USD), base 2020, de SERIES
const infRange = document.getElementById('infRange');
const infAmt = document.getElementById('infAmt');
const infOpp = document.getElementById('infOpp'), infNow = document.getElementById('infNow'), infLoss = document.getElementById('infLoss');

const infChart = new Chart(document.getElementById('infChart'), {
  type:'line',
  data:{ labels:INF_LABELS, datasets:[{
    label:'Invertido',
    data: INF_PP.map((p,i)=>1000*p*INV_X[i]),
    borderColor: css('--emerald2'), backgroundColor:'transparent',
    fill:false, cubicInterpolationMode:'monotone', borderWidth:1.5, pointRadius:3, pointBackgroundColor:css('--emerald2')
  },{
    label:'Bajo el colchón',
    data: INF_PP.map(p=>1000*p),
    borderColor: css('--rose'), backgroundColor:'transparent',
    fill:false, cubicInterpolationMode:'monotone', borderWidth:1.5, pointRadius:3, pointBackgroundColor:css('--rose')
  }]},
  options:{ responsive:true, maintainAspectRatio:false,
    plugins:{ legend:{position:'top',align:'end'},
      tooltip:{ callbacks:{ label:(c)=>c.dataset.label+': '+eur0.format(c.parsed.y) } } },
    scales:{ x:{ grid:{color:'rgba(17,17,17,0.07)'}, ticks:{maxRotation:0} },
      y:{ min:500, max:2000, afterFit:(s)=>{ s.width=72; }, grid:{color:'rgba(17,17,17,0.07)'}, ticks:{ stepSize:500, callback:v=>eur0.format(v) } } }
  }
});
function updateInflation(){
  const amt = +infRange.value;
  setP(infRange);
  infAmt.textContent = num0.format(amt)+'\u00a0€';
  const now = Math.round(amt*INF_PP[INF_PP.length-1]);
  const inv = Math.round(amt*INF_PP[INF_PP.length-1]*INV_X[INV_X.length-1]);
  infOpp.closest('.ciKpis').style.setProperty('--n', Math.max(num0.format(now).length, num0.format(amt-now).length+1, num0.format(inv-now).length+1)+2);
  animateValue(infNow, now, v=>num0.format(Math.round(v))+'\u00a0€');
  animateValue(infLoss, amt-now, v=>'−'+num0.format(Math.round(v))+'\u00a0€');
  animateValue(infOpp, inv-now, v=>'−'+num0.format(Math.round(v))+'\u00a0€');
  infChart.data.datasets[0].data = INF_PP.map((p,i)=>amt*p*INV_X[i]);
  infChart.data.datasets[1].data = INF_PP.map(p=>amt*p);
  const y=infChart.options.scales.y; y.min=amt*0.5; y.max=amt*2; y.ticks.stepSize=amt*0.5;
  infChart.update('none');
}
infRange.addEventListener('input', updateInflation);
updateInflation();

/* ================= 1b · Crisis vs recuperación (2015–2026) =================
   Fuente: Bloomberg. SPXT Index (S&P 500 TR) y NDDUWI Index (MSCI World Net TR),
   en USD, base 100 = 2015. [año, S&P, MSCI World] */
const SERIES = [
  [2015.00,100,100],[2015.50,101,103],[2016.00,101, 99],[2016.50,105,100],[2017.00,114,107],
  [2017.50,124,118],[2018.00,138,130],[2018.50,142,131],[2019.00,132,119],[2019.50,157,139],
  [2020.00,174,152],[2020.16,159,138],[2020.25,140,120],[2020.50,169,143],[2021.00,206,176],
  [2021.50,237,199],[2022.00,265,215],[2022.50,212,171],[2023.00,217,176],[2023.50,254,202],
  [2024.00,274,218],[2024.50,316,243],[2025.00,343,258],[2025.50,364,283],[2026.00,404,313],
  [2026.33,439,347]
];
// Interpolamos para un dibujado fluido, respetando el eje temporal real
const SUB = 6;
function densifyPts(idx){
  const out=[];
  for(let i=0;i<SERIES.length-1;i++){
    for(let s=0;s<SUB;s++){
      const k=s/SUB;
      out.push({
        x: Math.round((SERIES[i][0] + (SERIES[i+1][0]-SERIES[i][0])*k)*1000)/1000,
        y: Math.round((SERIES[i][idx] + (SERIES[i+1][idx]-SERIES[i][idx])*k)*100)/100
      });
    }
  }
  const last=SERIES[SERIES.length-1];
  out.push({x:last[0], y:last[idx]});
  return out;
}
const SP_D = densifyPts(1), MW_D = densifyPts(2);
const CRISES = [
  {x:2020.25, t:'COVID', short:'COVID'},
  {x:2022.16, t:'Ucrania', short:'Ucrania'},
  {x:2025.50, t:'Irán', short:'Irán'}
];

let revealed = false, playing = false;

const crisisPlugin = {
  id:'crisisMarks',
  afterDatasetsDraw(chart){
    // Sin datos (gráfica en blanco): no dibujamos rayas ni globos.
    if(!(chart.data.datasets[0].data||[]).length) return;
    const {ctx, chartArea} = chart;
    const {top,bottom,left,right} = chartArea;
    const x = chart.scales.x;
    const narrow = (right-left) < 520;
    ctx.save();
    let lastRight = -1e9;   // para evitar que las insignias se solapen (todas al mismo nivel)
    CRISES.forEach((cr,idx)=>{
      const px = x.getPixelForValue(cr.x);
      // línea vertical roja marcada
      ctx.strokeStyle='rgba(194,89,63,0.30)'; ctx.setLineDash([5,4]); ctx.lineWidth=1.5;
      ctx.beginPath(); ctx.moveTo(px,top); ctx.lineTo(px,bottom); ctx.stroke();
      ctx.setLineDash([]);
      // punto en la parte superior de la línea
      ctx.fillStyle=css('--rose'); ctx.beginPath(); ctx.arc(px, top, 3, 0, Math.PI*2); ctx.fill();
      // insignia con el nombre (todas a la misma altura)
      const label = narrow ? cr.short : cr.t;
      ctx.font='700 '+(narrow?10:11)+'px Figtree';
      const tw = ctx.measureText(label).width;
      const padX = narrow?6:9, h = narrow?17:20, w = tw+padX*2;
      let bx = Math.max(left, Math.min(px - w/2, right - w));
      if(bx < lastRight + 5) bx = lastRight + 5;        // separa si se tocarían
      bx = Math.min(bx, right - w);
      lastRight = bx + w;
      const by = top - 8 - h;
      ctx.beginPath();
      if(ctx.roundRect) ctx.roundRect(bx, by, w, h, h/2); else ctx.rect(bx,by,w,h);
      ctx.fillStyle='rgba(194,89,63,0.10)'; ctx.fill();
      ctx.strokeStyle='rgba(194,89,63,0.55)'; ctx.lineWidth=1.25; ctx.stroke();
      ctx.fillStyle='#C2593F'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText(label, bx+w/2, by+h/2+0.5);
    });
    ctx.restore();
  }
};

// Etiqueta con el valor final (€) al extremo derecho de cada línea
const crisisEndLabels = {
  id:'crisisEndLabels',
  afterDatasetsDraw(chart){
    const d0=chart.data.datasets[0].data||[]; if(!d0.length) return;
    const ctx=chart.ctx;
    const label=(mi,color)=>{
      const pts=chart.getDatasetMeta(mi).data; if(!pts.length) return;
      const last=pts[pts.length-1]; const v=chart.data.datasets[mi].data[chart.data.datasets[mi].data.length-1].y;
      ctx.save();
      ctx.font='700 13px "Figtree", monospace';
      ctx.fillStyle=color; ctx.textAlign='left'; ctx.textBaseline='middle';
      ctx.fillText(Math.round(v)+' €', last.x+9, last.y);
      ctx.restore();
    };
    label(1,'#6F6F6B');
    label(0,'#2F4F3A');
  }
};
const crisisChart = new Chart(document.getElementById('crisisChart'), {
  type:'line',
  data:{ datasets:[
    { label:'S&P 500', data:[], borderColor:'#2F4F3A', borderWidth:2, tension:.35, pointRadius:0, pointHoverRadius:5,
      backgroundColor:(ctx)=>{ const c=ctx.chart.ctx; const g=c.createLinearGradient(0,0,0,380); g.addColorStop(0,'rgba(47,79,58,0.16)'); g.addColorStop(1,'rgba(47,79,58,0)'); return g; }, fill:true },
    { label:'MSCI World', data:[], borderColor:'#6F6F6B', borderWidth:1.5, tension:.35, pointRadius:0, pointHoverRadius:5, fill:false }
  ]},
  options:{ responsive:true, maintainAspectRatio:false, layout:{padding:{top:44, left:16, right:58}}, parsing:false,
    interaction:{mode:'index',intersect:false},
    plugins:{ legend:{position:'bottom',align:'center', labels:{padding:18, boxWidth:8, boxHeight:8}},
      tooltip:{ callbacks:{
        title:(it)=> 'Año '+Math.floor(it[0].parsed.x),
        label:(c)=> c.dataset.label+': '+Math.round(c.parsed.y)+' €' } } },
    scales:{
      x:{ type:'linear', min:2015, max:2026.33, grid:{display:false}, border:{color:'rgba(17,17,17,0.12)'},
          afterBuildTicks:(a)=>{ a.ticks=[2016,2018,2020,2022,2024,2026].map(v=>({value:v})); },
          ticks:{ maxRotation:0, color:css('--faint'), callback:(v)=> ''+v } },
      y:{ type:'linear', min:90, max:470, border:{display:false},
          grid:{ color:'rgba(17,17,17,0.07)', drawTicks:false },
          afterBuildTicks:(a)=>{ a.ticks=[100,200,300,400].map(v=>({value:v})); },
          ticks:{ display:false }, title:{display:false} } }
  },
  plugins:[crisisPlugin, crisisEndLabels]
});

const recBtn = document.getElementById('recBtn');
const recBadge = document.getElementById('recBadge');
const crisisCaption = document.getElementById('crisisCaption');
function setCrisisData(n){
  crisisChart.data.datasets[0].data = SP_D.slice(0,n);
  crisisChart.data.datasets[1].data = MW_D.slice(0,n);
  crisisChart.update('none');
}
function resetCrisis(){
  revealed=false;
  setCrisisData(0);
  recBtn.textContent='Ver qué pasó después';
  crisisCaption.textContent='';
  crisisCaption.style.color=css('--muted');
  recBadge.classList.add('pointer-events-none'); recBadge.style.maxHeight='0'; recBadge.style.opacity='0'; recBadge.style.marginTop='0';
}
function playCrisis(){
  if(playing) return;
  playing=true; revealed=true;
  recBadge.classList.add('pointer-events-none'); recBadge.style.maxHeight='0'; recBadge.style.opacity='0'; recBadge.style.marginTop='0';
  recBtn.textContent='Dibujando…';
  crisisCaption.textContent='Míralo avanzar: cada bajón es una de las crisis marcadas arriba…';
  crisisCaption.style.color=css('--muted');
  const total=SP_D.length, dur=reduceMotion?0:3200, start=performance.now();
  function frame(t){
    const k=dur ? Math.min(1,(t-start)/dur) : 1;
    setCrisisData(Math.max(1, Math.round(k*total)));
    if(k<1){ requestAnimationFrame(frame); }
    else{
      playing=false;
      recBtn.textContent='Volver a empezar';
      crisisCaption.textContent='Cada crisis fue solo un bache: esos 100 € hoy valen más del triple.';
      crisisCaption.style.color=css('--emerald2');
      recBadge.classList.remove('pointer-events-none'); recBadge.style.maxHeight='500px'; recBadge.style.opacity='1'; recBadge.style.marginTop='1.25rem';
    }
  }
  requestAnimationFrame(frame);
}
recBtn.addEventListener('click', ()=>{
  if(playing) return;
  if(revealed) resetCrisis(); else playCrisis();
});
resetCrisis();

/* ================= 2 · Glosario ================= */
const GLOSSARY = [
  {icon:'<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="color:#BDBDB9"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>', t:'Acción', s:'Un trozo de una empresa', b:'Comprar una acción de Apple es ser dueño de un trocito diminuto de Apple. Si a la empresa le va bien, tu trozo vale más.'},
  {icon:'<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="color:#BDBDB9"><path d="M12 3v18"/><path d="M4 7h16"/><path d="M7 7l-3 5a2.5 2.5 0 0 0 6 0z"/><path d="M17 7l-3 5a2.5 2.5 0 0 0 6 0z"/><path d="M8 21h8"/></svg>', t:'Renta fija vs variable', s:'Prestar vs ser socio', b:'Renta fija = prestas dinero y te devuelven con interés (menos riesgo, menos premio). Variable = eres socio (más riesgo, más potencial).'},
  {icon:'<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="color:#BDBDB9"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>', t:'Diversificación', s:'El almuerzo gratis', b:'No pongas todos los huevos en una cesta. Repartir entre muchas empresas y países reduce el riesgo sin sacrificar rendimiento. Lo más cerca de un "gratis" en finanzas.'},
  {icon:'<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="color:#BDBDB9"><line x1="3" y1="20" x2="21" y2="20"/><line x1="6" y1="20" x2="6" y2="14"/><line x1="12" y1="20" x2="12" y2="8"/><line x1="18" y1="20" x2="18" y2="4"/></svg>', t:'Índice e indexación', s:'Compra el pajar', b:'Un índice (S&P 500) mide un grupo de empresas. Indexarte = comprar todas de golpe. No busques la aguja: compra el pajar entero.'},
  {icon:'<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="color:#BDBDB9"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg>', t:'Gestión activa vs pasiva', s:'Comisiones que pesan', b:'Activa: un gestor intenta ganar al mercado, algo que casi nunca consigue, y cobra caro por intentarlo. Pasiva: replica el índice por casi nada. A largo plazo, las comisiones deciden.'},
  {icon:'<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="color:#BDBDB9"><path d="M21 8a9 9 0 0 0-15-3.7L3 7"/><path d="M3 4v3h3"/><path d="M3 16a9 9 0 0 0 15 3.7L21 17"/><path d="M21 20v-3h-3"/></svg>', t:'Fondo vs ETF', s:'La ventaja fiscal', b:'Ambos son cestas de acciones. En España el FONDO tiene un truco: puedes traspasar a otro fondo sin pagar impuestos hasta que retiras. El ETF no.'},
];
const gEl = document.getElementById('glossary');
GLOSSARY.forEach(g=>{
  const card = document.createElement('div');
  card.className='flip h-48 sm:h-56';
  card.innerHTML = `
    <div class="flip-inner">
      <div class="flip-face glass justify-between">
        <div>${g.icon}</div>
        <div>
          <h4 class="font-display text-xl font-semibold">${g.t}</h4>
          <p class="text-sm text-[color:var(--muted)] mt-1">${g.s}</p>
        </div>
        <svg class="self-end" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:#C8C8C4"><path d="M3 12a9 9 0 1 0 9-9 9 9 0 0 0-6.4 2.6L3 8"/><path d="M3 3v5h5"/></svg>
      </div>
      <div class="flip-face flip-back glass-hi justify-between">
        <div class="chip" style="color:var(--emerald2)">${g.t}</div>
        <p class="text-sm leading-relaxed flex-1 flex items-center py-2">${g.b}</p>
        <svg class="self-end" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--emerald2)"><path d="M21 12a9 9 0 1 1-9-9 9 9 0 0 1 6.4 2.6L21 8"/><path d="M21 3v5h-5"/></svg>
      </div>
    </div>`;
  // Con ratón la tarjeta gira al pasar por encima (CSS); el clic solo cuenta en pantallas táctiles.
  // Con teclado, Intro o Espacio.
  const canHover = matchMedia('(hover:hover)').matches;
  card.setAttribute('aria-label', g.t+': '+g.s+'. '+g.b);
  asButton(card, (e)=>{ if(e.type==='click' && canHover) return; card.classList.toggle('flipped'); });
  gEl.appendChild(card);
});

/* ================= 3 · Interés compuesto ================= */
const ciInitial=document.getElementById('ciInitial'), ciMonthly=document.getElementById('ciMonthly'), ciYears=document.getElementById('ciYears'), ciRate=document.getElementById('ciRate');
const ciIlbl=document.getElementById('ciIlbl'), ciMlbl=document.getElementById('ciMlbl'), ciYlbl=document.getElementById('ciYlbl'), ciRlbl=document.getElementById('ciRlbl');
const ciPrincipal=document.getElementById('ciPrincipal'), ciFinal=document.getElementById('ciFinal'), ciGain=document.getElementById('ciGain');

const ciChart = new Chart(document.getElementById('ciChart'), {
  type:'line',
  data:{ labels:[], datasets:[
    { label:'Invertido (interés compuesto)', data:[], borderColor:css('--emerald2'), borderWidth:2, tension:.3, pointRadius:0,
      backgroundColor:(ctx)=>{ const c=ctx.chart.ctx; const g=c.createLinearGradient(0,0,0,420); g.addColorStop(0,'rgba(47,79,58,0.16)'); g.addColorStop(1,'rgba(47,79,58,0)'); return g; }, fill:true },
    { label:'Ahorrado (bajo el colchón)', data:[], borderColor:css('--faint'), borderWidth:2, tension:.1, pointRadius:0, borderDash:[6,5], fill:false }
  ]},
  options:{ responsive:true, maintainAspectRatio:false,
    interaction:{mode:'index',intersect:false},
    plugins:{ legend:{position:'top',align:'end'},
      tooltip:{ callbacks:{ title:(it)=>'Año '+it[0].label, label:(c)=>c.dataset.label+': '+eur0.format(c.parsed.y) } } },
    scales:{ x:{ grid:{display:false}, ticks:{maxRotation:0, autoSkip:true, maxTicksLimit:9}, title:{display:true,text:'Años',color:css('--faint')} },
      y:{ grid:{color:'rgba(17,17,17,0.07)'}, ticks:{ callback:v=> v>=1000? (v/1000)+'k€' : v+' €' } } }
  }
});
function computeCompound(){
  const I=+ciInitial.value, P=+ciMonthly.value, Y=+ciYears.value, R=+ciRate.value;
  setP(ciInitial); setP(ciMonthly); setP(ciYears); setP(ciRate);
  ciIlbl.textContent = num0.format(I)+'\u00a0€';
  ciMlbl.textContent = num0.format(P)+'\u00a0€';
  ciYlbl.textContent = Y+(Y===1?' año':' años');
  ciRlbl.textContent = (R%1===0?R:R.toFixed(1))+'%';
  const r = R/100/12;
  const labels=[], inv=[], sav=[];
  for(let y=0;y<=Y;y++){
    const n=y*12;
    labels.push(y);
    const principal = I + P*n;
    const fv = (r===0 ? principal : I*Math.pow(1+r,n) + P*((Math.pow(1+r,n)-1)/r));
    sav.push(Math.round(principal));
    inv.push(Math.round(fv));
  }
  ciChart.data.labels=labels;
  ciChart.data.datasets[0].data=inv;
  ciChart.data.datasets[1].data=sav;
  ciChart.update('none');
  const principal=I + P*Y*12;
  const final=inv[inv.length-1];
  // La fila de cifras ajusta el tamaño de letra en el móvil a la cifra más larga (ver .ciV en aprende.html)
  ciGain.closest('.ciKpis').style.setProperty('--n', Math.max(...[principal,final,final-principal].map(v=>eur0.format(Math.round(v)).length)));
  animateValue(ciPrincipal, principal, v=>eur0.format(Math.round(v)));
  animateValue(ciFinal, final, v=>eur0.format(Math.round(v)));
  animateValue(ciGain, final-principal, v=>eur0.format(Math.round(v)));
}
[ciInitial,ciMonthly,ciYears,ciRate].forEach(s=>s.addEventListener('input',computeCompound));
computeCompound();

/* ================= 3b · Simulador de comisiones ================= */
const feeRange=document.getElementById('feeRange'), feeLbl=document.getElementById('feeLbl');
const feeIndexed=document.getElementById('feeIndexed'), feeActive=document.getElementById('feeActive'), feeLoss=document.getElementById('feeLoss');
const FEE_P=100, FEE_Y=30, FEE_GROSS=8, FEE_INDEX=0.20;
function fvMonthly(P, years, annualPct){
  const r=annualPct/100/12, n=years*12;
  return r===0 ? P*n : P*((Math.pow(1+r,n)-1)/r);
}
const feeChart = new Chart(document.getElementById('feeChart'), {
  type:'bar',
  data:{ labels:['Indexado 0,20%','Tu fondo'], datasets:[{
    data:[Math.round(fvMonthly(FEE_P,FEE_Y,FEE_GROSS-FEE_INDEX)), Math.round(fvMonthly(FEE_P,FEE_Y,FEE_GROSS-(+feeRange.value)))],
    backgroundColor:(c)=>{
      return c.dataIndex===0 ? '#2F4F3A' : '#C2593F';
    },
    borderRadius:{topLeft:4,topRight:4,bottomLeft:0,bottomRight:0}, borderSkipped:false,
    barPercentage:0.62, categoryPercentage:0.8, maxBarThickness:110 }]},
  options:{ responsive:true, maintainAspectRatio:false, layout:{padding:{top:10}},
    plugins:{ legend:{display:false}, tooltip:{ callbacks:{ label:(c)=>eur0.format(c.parsed.y) } } },
    scales:{ x:{ grid:{display:false}, border:{display:false}, ticks:{ color:css('--muted'), font:{size:12} } },
      y:{ beginAtZero:true, grid:{color:'rgba(17,17,17,0.06)'}, border:{display:false}, ticks:{ maxTicksLimit:5, color:css('--faint'), callback:v=> v>=1000? (v/1000)+'k€' : v+' €' } } }
  }
});
function updateFees(){
  const fee=+feeRange.value; setP(feeRange);
  feeLbl.textContent=fee.toFixed(2).replace('.',',')+'%';
  const a=fvMonthly(FEE_P,FEE_Y,FEE_GROSS-FEE_INDEX);
  const b=fvMonthly(FEE_P,FEE_Y,FEE_GROSS-fee);
  animateValue(feeIndexed,a,v=>eur0.format(Math.round(v)));
  animateValue(feeActive,b,v=>eur0.format(Math.round(v)));
  animateValue(feeLoss,a-b,v=>'−'+eur0.format(Math.round(Math.max(0,v))));
  feeChart.data.datasets[0].data=[Math.round(a),Math.round(b)];
  feeChart.update('none');
}
feeRange.addEventListener('input',updateFees);
updateFees();
// El gráfico se dibuja siempre; al entrar en pantalla se reajusta y anima suavemente
new IntersectionObserver((ents,obs)=>{ ents.forEach(e=>{ if(e.isIntersecting){ feeChart.resize(); feeChart.update(); obs.unobserve(e.target); } }); },{threshold:0.2}).observe(document.getElementById('feeChart'));

/* ================= 3c · Riesgo según el tiempo hasta el objetivo ================= */
const GOAL_PTS=[0,1,2,3,5,7,10,15,20,30], GOAL_EQ=[0,0,20,35,60,80,90,100,100,100];
function eqRaw(y){ for(let i=0;i<GOAL_PTS.length-1;i++){ if(y<=GOAL_PTS[i+1]){ const t=(y-GOAL_PTS[i])/(GOAL_PTS[i+1]-GOAL_PTS[i]); return GOAL_EQ[i]+(GOAL_EQ[i+1]-GOAL_EQ[i])*t; } } return 100; }
const eqAt=y=>Math.round(eqRaw(y)/5)*5;
let goalY=5;
const goalEl=document.getElementById('goalYears');
function updateGoal(fromChip){
  goalY=+goalEl.value; setP(goalEl);
  const eq=eqAt(goalY);
  document.getElementById('goalYearsLbl').textContent=goalY===0?'Ya':goalY+(goalY===1?' año':' años');
  document.getElementById('goalEq').style.width=eq+'%'; document.getElementById('goalSafe').style.width=(100-eq)+'%';
  document.getElementById('goalEqPct').textContent=eq+' %'; document.getElementById('goalSafePct').textContent=(100-eq)+' %';
  let m;
  if(goalY<2) m='Todo a salvo: no hay tiempo para recuperar una caída.';
  else if(goalY<5) m='Mezcla, y pásalo a salvo según se acerque la fecha.';
  else m='Hay tiempo para que las caídas se recuperen.';
  document.getElementById('goalMsg').textContent=m;
  if(!fromChip) document.querySelectorAll('#goalChips .goal').forEach(b=>b.classList.toggle('active',+b.dataset.y===goalY));
}
document.querySelectorAll('#goalChips .goal').forEach(b=>b.addEventListener('click',()=>{ document.querySelectorAll('#goalChips .goal').forEach(o=>o.classList.remove('active')); b.classList.add('active'); goalEl.value=b.dataset.y; updateGoal(true); }));
goalEl.addEventListener('input',()=>updateGoal(false));
updateGoal(true);

/* ================= 4 · Vinted steps ================= */
document.querySelectorAll('.stepBtn').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    document.querySelectorAll('.stepBtn').forEach(b=>{ b.classList.toggle('active', b===btn); b.setAttribute('aria-pressed', b===btn); });
    const s=btn.dataset.step;
    document.querySelectorAll('.stepPane').forEach(p=>p.classList.toggle('hidden', p.dataset.pane!==s));
  });
});
// step 2 demand
let hoodie=45;
const hp=document.getElementById('hoodiePrice'), hf=document.getElementById('hoodieFill');
function renderHoodie(){ hp.textContent=hoodie+'\u00a0€'; hf.style.width=Math.max(5,Math.min(100,hoodie))+'%'; }
document.getElementById('demandUp').addEventListener('click', ()=>{ hoodie=Math.min(95,hoodie+12); renderHoodie(); });
document.getElementById('demandDown').addEventListener('click', ()=>{ hoodie=Math.max(8,hoodie-12); renderHoodie(); });
renderHoodie();
// step 3 arbitrage
const arbA=document.getElementById('arbA'), arbB=document.getElementById('arbB');
let arbTimer;
function renderArb(a,b){
  arbA.textContent=a+'\u00a0€'; arbB.textContent=b+'\u00a0€';
  arbB.classList.toggle('text-rose-300', a!==b); arbB.classList.toggle('c-green', a===b);
}
document.getElementById('arbBtn').addEventListener('click', ()=>{
  clearInterval(arbTimer);
  let a=40, b=50; renderArb(a,b);
  arbTimer=setInterval(()=>{ a++; b--; renderArb(a,b); if(a>=b) clearInterval(arbTimer); }, reduceMotion?0:90);
});
renderArb(40,50);

/* ================= 5 · Decoder ================= */
const TOKENS = [
  {w:'Vanguard', role:'Gestora', d:'La empresa que gestiona el fondo. Vanguard es de las más grandes y baratas del mundo.'},
  {w:'Global', role:'Mercado', d:'Dónde invierte: "Global" = empresas de todo el mundo desarrollado.'},
  {w:'Stock', role:'Activo', d:'"Stock" = acciones. Es renta variable, no bonos ni deuda.'},
  {w:'Index', role:'Indexado', d:'Replica un índice de forma pasiva. Es decir: comisiones mínimas.'},
  {w:'Fund', role:'Vehículo', d:'Es un fondo de inversión (no un ETF): en España permite traspasos sin tributar.'},
  {w:'EUR', role:'Divisa', d:'La clase del fondo está en euros. Práctico si tu dinero está en euros.'},
  {w:'Acc', role:'Acumulación', d:'Reinvierte los dividendos automáticamente en vez de repartirlos. Más interés compuesto y menos papeleo fiscal.'},
];
const dec = document.getElementById('decoder');
const decRole = document.getElementById('decRole'), decDesc = document.getElementById('decDesc'), decWord = document.getElementById('decWord');
const decVisited = new Set();
TOKENS.forEach((tk,i)=>{
  const b=document.createElement('button');
  b.type='button';
  b.className='tok font-display font-semibold text-base sm:text-lg px-3 py-1.5 rounded-full';
  b.textContent=tk.w;
  b.addEventListener('click', ()=>selectTok(i));
  dec.appendChild(b);
});
function selectTok(i){
  decVisited.add(i);
  [...dec.children].forEach((c,ci)=>{
    c.classList.toggle('on', ci===i);
    c.classList.toggle('seen', ci!==i && decVisited.has(ci));
    c.setAttribute('aria-pressed', ci===i);
  });
  decWord.textContent = TOKENS[i].w;
  decRole.textContent = TOKENS[i].role;
  decDesc.textContent = TOKENS[i].d;
}
selectTok(0);

/* ================= 5 · Copy ISIN ================= */
document.querySelectorAll('.copyBtn').forEach(btn=>{
  const orig = btn.textContent;
  let t;
  btn.addEventListener('click', async (e)=>{
    e.preventDefault(); e.stopPropagation();
    const isin=btn.dataset.isin;
    try{ await navigator.clipboard.writeText(isin); }
    catch(err){ const ta=document.createElement('textarea'); ta.value=isin; document.body.appendChild(ta); ta.select(); try{document.execCommand('copy');}catch(_){} ta.remove(); }
    btn.classList.add('copied');
    btn.textContent='Copiado';
    clearTimeout(t);
    t=setTimeout(()=>{ btn.classList.remove('copied'); btn.textContent=orig; }, 1500);
  });
});

/* ================= 5 · Quiz ================= */
const QUIZ = [
  { q:'¿Qué significa "Time in the market beats timing the market"?',
    o:['Hay que adivinar el mejor día para entrar','Importa más el tiempo invertido que acertar el momento','Cuanto más operas, más ganas'], a:1 },
  { q:'¿Cuál es la ventaja fiscal clave de los fondos indexados en España?',
    o:['No pagan nunca impuestos','Puedes traspasar entre fondos sin tributar hasta retirar','Dan dividendos garantizados'], a:1 },
  { q:'Con interés compuesto, tu mayor activo es…',
    o:['Tener mucho dinero de golpe','El tiempo','Elegir la acción de moda'], a:1 },
];
const quizEl=document.getElementById('quiz');
let answers = new Array(QUIZ.length).fill(null);
function renderQuiz(){
  quizEl.innerHTML='';
  answers = new Array(QUIZ.length).fill(null);
  document.getElementById('quizResult').classList.add('hidden');
  QUIZ.forEach((item,qi)=>{
    const block=document.createElement('div');
    block.innerHTML = `<p class="font-semibold mb-3"><span class="mono text-emerald-300 text-sm mr-2">Q${qi+1}</span>${item.q}</p>`;
    const opts=document.createElement('div'); opts.className='grid gap-2';
    item.o.forEach((opt,oi)=>{
      const b=document.createElement('button');
      b.type='button';
      b.className='quizOpt text-left text-sm px-4 py-3 rounded-xl glass-hi transition';
      b.textContent=opt;
      b.addEventListener('click', ()=>{
        if(answers[qi]!==null) return;
        answers[qi]=oi;
        [...opts.children].forEach((c,ci)=>{
          if(ci===item.a) c.classList.add('qOk');
          else if(ci===oi) c.classList.add('qBad');
          else c.classList.add('qOff');
        });
        if(answers.every(a=>a!==null)) showResult();
      });
      opts.appendChild(b);
    });
    block.appendChild(opts);
    quizEl.appendChild(block);
  });
}
function showResult(){
  const score=answers.reduce((s,a,i)=>s+(a===QUIZ[i].a?1:0),0);
  document.getElementById('quizScore').textContent=score+' / '+QUIZ.length;
  const msgs=['Repasa la sección 03, ¡el interés compuesto es clave!','Vas por buen camino, casi lo tienes.','¡Buen tino! Ya piensas como inversor.','Impecable. Ya tienes las ideas claras para empezar.'];
  document.getElementById('quizMsg').textContent=msgs[score];
  document.getElementById('quizResult').classList.remove('hidden');
}
document.getElementById('quizReset').addEventListener('click', renderQuiz);
renderQuiz();


/* ================= Desplegables: cimientos y comparativa de plataformas ================= */
function accordion(headSel, bodySel, chevronSel){
  document.querySelectorAll(headSel).forEach(h=>{
    const item = h.parentElement, body = item.querySelector(bodySel);
    h.setAttribute('aria-expanded','false');
    asButton(h, ()=>{
      const opened = !body.classList.toggle('hidden');
      item.classList.toggle('open', opened);
      h.setAttribute('aria-expanded', opened);
      h.querySelector(chevronSel)?.classList.toggle('rotate-180', opened);
      const tx = h.querySelector('.rank-toggle-text'); if(tx) tx.textContent = opened ? 'Ocultar' : (h.dataset.label||'Ver más');
    });
  });
}
accordion('.preHead', '.preBody', '.preChevron');
accordion('.rankHead', '.rankBody', '.rank-chevron');
