/* RestoPilot - corrections : reçu en français, suppression de produit */
(function(){
const P={cash:'Espèces',mtn_momo:'MTN MoMo',moov_money:'Moov Money',card:'Carte',other:'Autre'};
window.receipt=function(r){
 const w=window.open('','_blank');
 if(!w)return;
 w.document.write(`<title>Reçu</title><body style="font:14px monospace;max-width:300px;margin:auto"><h3 style="text-align:center">${esc(r.n)}</h3><p>${new Date().toLocaleString('fr-FR')}</p>${r.items.map(i=>`<div>${esc(i[0])} x${i[1]} — ${fmt(i[1]*i[2])}</div>`).join('')}<hr><div>Remise : ${fmt(r.c.d)}</div><div>Taxe : ${fmt(r.c.tax)}</div><b>Total : ${fmt(r.c.total)}</b><p>Paiement : ${esc(P[r.pay]||r.pay)}</p><p style="text-align:center">Merci !</p><script>print()<\/script>`);
 w.document.close();
};
const _drawProd=window.drawProd;
window.drawProd=function(){
 _drawProd();
 if(!mgr())return;
 document.querySelectorAll('#main .row').forEach(row=>{
  const b=row.querySelector('button[onclick^="stock("]');
  if(!b)return;
  const m=b.getAttribute('onclick').match(/stock\('([^']+)'/);
  if(!m)return;
  b.parentElement.insertAdjacentHTML('beforeend',' <button class="bad sm" onclick="delProd(\''+m[1]+'\')">Supprimer</button>');
 });
};
window.delProd=async function(id){
 if(!confirm('Supprimer définitivement ce produit ?'))return;
 const{error}=await SB.rpc('rp_delete_product',{p_business_id:S.cur.id,p_product_id:id});
 if(error)return toast(err(error),1);
 toast('Produit supprimé.');
 await loadProds();
 drawProd();
};
})();
