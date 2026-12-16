/* RestoPilot - module Abonnement et Plateforme */
(function(){
const PN={trial:'Essai gratuit',starter:'Starter',business:'Business',premium:'Premium'};
const SN={trial:'Essai en cours',active:'Actif',expired:'Expiré',suspended:'Suspendu'};
const _shell=window.shell,_go=window.go;
const addNav=h=>document.querySelector('nav').insertAdjacentHTML('beforeend',h);
window.shell=function(){
 _shell();
 document.querySelector('#main').insertAdjacentHTML('beforebegin','<div id="subbar" class="wrap" style="padding-bottom:0"></div>');
 if(S.role==='owner')addNav('<button data-t="sub" onclick="go(\'sub\')">Abonnement</button>');
 SB.rpc('rp_is_platform_admin').then(r=>{if(r.data===true)addNav('<button data-t="adm" onclick="go(\'adm\')">Plateforme</button>')});
};
window.go=async function(t){await _go(t);banner()};
async function banner(){
 const el=document.getElementById('subbar');
 if(!el||!S.cur)return;
 const{data}=await SB.rpc('rp_subscription_status',{p_business_id:S.cur.id});
 if(!data||data.status==='none'){el.innerHTML='';return}
 let m='';
 if(data.status==='suspended')m="Abonnement suspendu : les ventes sont bloquées. Contacte RestoPilot.";
 else if(data.status==='expired')m="Abonnement expiré : les ventes sont bloquées. Contacte RestoPilot pour renouveler.";
 else if(data.days_left<=7)m="Il reste "+data.days_left+" jour(s) à ton "+(data.status==='trial'?"essai gratuit":"abonnement")+".";
 const bad=data.status==='suspended'||data.status==='expired';
 el.innerHTML=m?`<div class="card" style="border-color:var(--${bad?'bad':'gold'})">${esc(m)}</div>`:'';
}
V.sub=async function(){
 if(S.role!=='owner'){$('#main').innerHTML='<h2>Abonnement</h2><p>Réservé au propriétaire.</p>';return}
 const[a,b,c]=await Promise.all([
  SB.rpc('rp_subscription_status',{p_business_id:S.cur.id}),
  SB.from('plans').select('*').order('sort'),
  SB.from('subscription_payments').select('*').eq('business_id',S.cur.id).order('created_at',{ascending:false}).limit(20)]);
 if(a.error)throw a.error;if(b.error)throw b.error;if(c.error)throw c.error;
 const s=a.data,fin=s.ends_at?new Date(s.ends_at).toLocaleDateString('fr-FR'):'-';
 $('#main').innerHTML=`<h2>Abonnement</h2>
 <div class="card stat"><b>${PN[s.plan]||'-'}</b><span>${SN[s.status]||'-'} · fin le ${fin} (${s.days_left??0} jour(s))</span></div>
 <div class="card"><h3>Offres</h3>${rows(b.data.filter(p=>p.code!=='trial'),p=>`<div class="row"><span>${esc(p.name)}<small>${p.max_users} utilisateurs maximum</small></span><span style="text-align:right">${p.price_month!=null?fmt(p.price_month)+' / mois':'Prix à définir'}${p.price_year!=null?'<small>'+fmt(p.price_year)+' / an</small>':''}</span></div>`,'Aucune offre.')}
 <p style="color:var(--mut);font-size:13px">Pour payer ou renouveler, contacte l'administrateur RestoPilot. Les paiements sont pour l'instant enregistrés à la main : aucun paiement en ligne n'est encore branché.</p></div>
 <div class="card"><h3>Historique des paiements</h3>${rows(c.data,x=>`<div class="row"><span>${PN[x.plan_code]||esc(x.plan_code)} · ${x.months} mois<small>${new Date(x.created_at).toLocaleDateString('fr-FR')} · ${esc(x.method)}${x.reference?' · '+esc(x.reference):''}</small></span><b>${fmt(x.amount)}</b></div>`,'Aucun paiement enregistré.')}</div>`;
};
V.adm=async function(){
 const{data:d,error}=await SB.rpc('rp_admin_overview');
 if(error)throw error;
 const eff=x=>x.statut==='suspended'?'suspended':(!x.ok?'expired':x.statut);
 $('#main').innerHTML=`<h2>Plateforme</h2><div class="grid">${[['Établissements',d.etablissements],['Comptes',d.comptes],['Abonnements actifs',d.actifs],['Essais en cours',d.essais],['Expirés',d.expires],['Suspendus',d.suspendus],['Revenus des abonnements',fmt(d.revenus)]].map(c=>`<div class="card stat"><b>${c[1]}</b><span>${c[0]}</span></div>`).join('')}</div>
 <div class="card"><h3>Établissements</h3>${rows(d.liste,x=>`<div class="row"><span>${esc(x.nom)}<small>${esc(x.owner||'-')} · ${PN[x.plan]||'-'} · ${SN[eff(x)]||'-'}${x.fin?' · fin '+new Date(x.fin).toLocaleDateString('fr-FR'):''}</small></span><span style="text-align:right"><button class="alt sm" onclick="admPay('${x.id}')">Paiement</button><br><button class="${x.statut==='suspended'?'alt':'bad'} sm" style="margin-top:6px" onclick="admSus('${x.id}',${x.statut!=='suspended'})">${x.statut==='suspended'?'Réactiver':'Suspendre'}</button></span></div>`,'Aucun établissement.')}</div>`;
};
window.admPay=async function(id){
 const plan=prompt('Offre ? (starter, business ou premium)');
 if(!plan)return;
 const months=parseInt(prompt('Nombre de mois payés ?'),10);
 const amount=Number(prompt('Montant reçu (FCFA) ?'));
 const method=prompt('Moyen de paiement ? (espèces, MTN MoMo, Moov Money…)');
 if(!method)return;
 const ref=prompt('Référence de la transaction (facultatif)')||null;
 const{error}=await SB.rpc('rp_admin_record_payment',{p_business_id:id,p_plan:plan.trim().toLowerCase(),p_months:months,p_amount:amount,p_method:method,p_reference:ref});
 if(error)return toast(err(error),1);
 toast('Paiement enregistré.');go('adm');
};
window.admSus=async function(id,flag){
 const r=flag?prompt('Motif de la suspension ?'):'';
 if(r===null)return;
 const{error}=await SB.rpc('rp_admin_suspend',{p_business_id:id,p_suspend:flag,p_reason:r||null});
 if(error)return toast(err(error),1);
 toast(flag?'Établissement suspendu.':'Établissement réactivé.');go('adm');
};
})();
