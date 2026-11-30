/* RestoPilot - module Rapports */
(function(){
const st=document.createElement('style');
st.textContent='nav{overflow-x:auto}nav button{flex:1 0 auto;white-space:nowrap;padding:16px 14px}.bar{height:8px;background:var(--gold);border-radius:4px}';
document.head.appendChild(st);
const PAY={cash:'Espèces',mtn_momo:'MTN MoMo',moov_money:'Moov Money',card:'Carte',other:'Autre'};
const PERIODS=[['today','Aujourd\'hui'],['7','7 derniers jours'],['month','Ce mois'],['prev','Mois dernier'],['year','Cette année']];
const _shell=window.shell;
window.shell=function(){
 _shell();
 if(mgr())document.querySelector('nav').insertAdjacentHTML('beforeend','<button data-t="rep" onclick="go(\'rep\')">Rapports</button>');
};
function range(k){
 const n=new Date(),d0=new Date(n.getFullYear(),n.getMonth(),n.getDate());
 let a,b=new Date(d0);b.setDate(b.getDate()+1);
 if(k==='today')a=d0;
 else if(k==='7'){a=new Date(d0);a.setDate(a.getDate()-6)}
 else if(k==='prev'){a=new Date(n.getFullYear(),n.getMonth()-1,1);b=new Date(n.getFullYear(),n.getMonth(),1)}
 else if(k==='year')a=new Date(n.getFullYear(),0,1);
 else a=new Date(n.getFullYear(),n.getMonth(),1);
 return[a,b];
}
V.rep=async function(){
 if(!mgr()){$('#main').innerHTML='<h2>Rapports</h2><p>Réservé au propriétaire et aux managers.</p>';return}
 await drawRep(S.rk||'month');
};
async function drawRep(k){
 S.rk=k;
 const[a,b]=range(k);
 const{data:d,error}=await SB.rpc('rp_report',{p_business_id:S.cur.id,p_from:a.toISOString(),p_to:b.toISOString()});
 if(error)throw error;
 S.rep=d;S.repLabel=PERIODS.find(p=>p[0]===k)[1];
 const marge=d.ventes_ht-d.cout,benef=marge-d.depenses;
 const pct=d.ventes_ht>0?Math.round(marge*100/d.ventes_ht)+' %':'-';
 const j=d.jours,max=Math.max(1,...j.map(x=>Number(x.t))),w=300/Math.max(j.length,1);
 const bars=j.map((x,i)=>{const h=100*x.t/max;return `<rect x="${i*w+1}" y="${110-h}" width="${Math.max(w-2,1)}" height="${h}" fill="#c9a24b" rx="2"><title>${x.j} : ${fmt(x.t)}</title></rect>`}).join('');
 const maxQ=Math.max(1,...d.produits.map(p=>Number(p.q))),maxP=Math.max(1,...d.paiements.map(p=>Number(p.t)));
 $('#main').innerHTML=`<h2>Rapports</h2>
 <select id="pk" onchange="drawRep(this.value)">${PERIODS.map(p=>`<option value="${p[0]}" ${p[0]===k?'selected':''}>${p[1]}</option>`).join('')}</select>
 <div class="grid">${[['Chiffre d\'affaires (TTC)',fmt(d.ventes)],['Ventes hors taxe',fmt(d.ventes_ht)],['Nombre de ventes',d.nb_ventes],['Coût des produits vendus (estimé)',fmt(d.cout)],['Marge brute ('+pct+')',fmt(marge)],['Dépenses',fmt(d.depenses)],['Bénéfice estimé',fmt(benef)],['Valeur du stock (prix d\'achat)',fmt(d.valeur_stock)]].map(c=>`<div class="card stat"><b>${c[1]}</b><span>${c[0]}</span></div>`).join('')}</div>
 <div class="card"><h3>Ventes par jour</h3>${j.length?`<svg viewBox="0 0 300 120" width="100%" role="img" aria-label="Ventes par jour">${bars}</svg><small style="color:var(--mut)">Du ${j[0].j} au ${j[j.length-1].j} · maximum ${fmt(max)}</small>`:'<p style="color:var(--mut)">Aucune vente sur cette période.</p>'}</div>
 <div class="card"><h3>Produits les plus vendus</h3>${rows(d.produits,p=>`<div style="padding:8px 0"><div class="row" style="border:0;padding:0"><span>${esc(p.n)}</span><span>${p.q} · ${fmt(p.t)}</span></div><div class="bar" style="width:${Math.max(4,100*p.q/maxQ)}%"></div></div>`,'Aucune vente.')}</div>
 <div class="card"><h3>Ventes par moyen de paiement</h3>${rows(d.paiements,p=>`<div style="padding:8px 0"><div class="row" style="border:0;padding:0"><span>${PAY[p.m]||esc(p.m)}</span><span>${fmt(p.t)}</span></div><div class="bar" style="width:${Math.max(4,100*p.t/maxP)}%"></div></div>`,'Aucun paiement.')}</div>
 <button onclick="exportRep()" style="width:100%">Télécharger en CSV</button>
 <p style="color:var(--mut);font-size:13px">Le bénéfice est une estimation : le coût utilise le prix d'achat actuel de chaque produit. Le chiffre d'affaires, la marge brute et le bénéfice sont des notions différentes.</p>`;
}
window.drawRep=drawRep;
window.exportRep=function(){
 const d=S.rep,marge=d.ventes_ht-d.cout,L=[['Rapport RestoPilot',S.cur.name],['Période',S.repLabel],[],
 ['Chiffre d\'affaires TTC',d.ventes],['Ventes hors taxe',d.ventes_ht],['Nombre de ventes',d.nb_ventes],['Remises',d.remises],['Taxes',d.taxes],
 ['Coût des produits vendus (estimé)',d.cout],['Marge brute',marge],['Dépenses',d.depenses],['Bénéfice estimé',marge-d.depenses],['Valeur du stock',d.valeur_stock],[],
 ['Date','Ventes']].concat(d.jours.map(x=>[x.j,x.t]),[[],['Produit','Quantité','Total']],d.produits.map(p=>[p.n,p.q,p.t]),[[],['Paiement','Total']],d.paiements.map(p=>[PAY[p.m]||p.m,p.t]));
 const csv='\ufeff'+L.map(r=>r.map(c=>{c=String(c??'');return /[;"\n]/.test(c)?'"'+c.replace(/"/g,'""')+'"':c}).join(';')).join('\n');
 const el=document.createElement('a');
 el.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
 el.download='rapport-restopilot.csv';
 document.body.appendChild(el);el.click();el.remove();
};
})();
