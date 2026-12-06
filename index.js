/* Portada · sombra de la barra al bajar y calculadora de interés compuesto */
const nv=document.getElementById('nav');
addEventListener('scroll',()=>nv.classList.toggle('scrolled',scrollY>8),{passive:true});
{
const $=id=>document.getElementById(id);
// Mismo formato que la guía: miles con espacio fino (12 000 €) y cuatro cifras sin separador (1000 €)
const num=new Intl.NumberFormat('es-ES',{maximumFractionDigits:0});
const fmt=n=>num.format(Math.round(n)).replace(/\./g,'\u202f')+'\u00a0€';
const A=$('cA'),R=$('cR'),Y=$('cY'),S=$('cS');
if(A&&S){
 const paint=el=>el.style.setProperty('--p',((el.value-el.min)/(el.max-el.min)*100)+'%');
 const draw=()=>{
  const a=+A.value,r=+R.value/100/12,y=+Y.value,n=y*12;
  const fv=m=>r?a*((1+r)**m-1)/r:a*m;
  $('cAo').textContent=fmt(a);$('cRo').textContent=String(R.value).replace('.',',')+'\u00a0%';$('cYo').textContent=y+(y===1?' año':' años');
  $('cP').textContent=fmt(a*n);$('cF').textContent=fmt(fv(n));
  $('cT').textContent=fmt(a)+' al mes durante '+y+(y===1?' año':' años');
  [A,R,Y].forEach(paint);
  const W=S.clientWidth||700,H=S.clientHeight||180,top=8,bot=24,max=fv(n)||1;
  const ax=()=>{const st=[1,2,5,10].find(k=>y/k<=6)||10;const o=[];for(let k=0;k<=y;k+=st)o.push(k);if(o[o.length-1]!==y){if((y-o[o.length-1])/y*W<52)o.pop();o.push(y)}return o};
  const step=[1,2,2.5,5,10].map(m=>m*10**Math.floor(Math.log10(max/3))).find(v=>max/v<=4);
  const X=m=>4+m/n*(W-8),Yv=v=>H-bot-(v/max)*(H-bot-top);
  let d='',c='';for(let m=0;m<=n;m+=Math.max(1,Math.round(n/120))){d+=(m?'L':'M')+X(m).toFixed(1)+' '+Yv(fv(m)).toFixed(1);c+=(m?'L':'M')+X(m).toFixed(1)+' '+Yv(a*m).toFixed(1)}
  d+='L'+X(n)+' '+Yv(fv(n)).toFixed(1);c+='L'+X(n)+' '+Yv(a*n).toFixed(1);
  const gy=[];for(let v=step;v<max;v+=step)gy.push(v);
  const tx='font-family="Figtree,system-ui,sans-serif" font-size="11" fill="#6B6B68"';
  S.setAttribute('viewBox',`0 0 ${W} ${H}`);
  S.innerHTML=`<defs><linearGradient id="fg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F4F3A" stop-opacity=".16"/><stop offset="1" stop-color="#2F4F3A" stop-opacity="0"/></linearGradient></defs>`+
   gy.map(v=>`<line x1="0" x2="${W}" y1="${Yv(v).toFixed(1)}" y2="${Yv(v).toFixed(1)}" stroke="#ECECEA"/><text x="4" y="${(Yv(v)-4).toFixed(1)}" ${tx}>${fmt(v)}</text>`).join('')+
   `<line x1="0" x2="${W}" y1="${H-bot}" y2="${H-bot}" stroke="#D9D9D6"/>`+
   ax().map((k,i,o)=>`<text x="${X(k*12).toFixed(1)}" y="${H-6}" text-anchor="${i===0?'start':(k===y?'end':'middle')}" ${tx}>${k===0?'Hoy':(i===o.length-1?'Año '+k:k)}</text>`).join('')+
   `<path d="${d}L${X(n)} ${H-bot}L${X(0)} ${H-bot}Z" fill="url(#fg)"/><path d="${c}" fill="none" stroke="#9A9A96" stroke-width="1.5" stroke-dasharray="4 4"/><path d="${d}" fill="none" stroke="#2F4F3A" stroke-width="1.5" stroke-linejoin="round"/><circle cx="${(X(n)-3.6).toFixed(1)}" cy="${Yv(fv(n)).toFixed(1)}" r="3.6" fill="#2F4F3A"/>`;
 };
 [A,R,Y].forEach(el=>el.addEventListener('input',draw));
 new ResizeObserver(draw).observe(S);draw();
}
}
