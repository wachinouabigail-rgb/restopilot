/* RestoPilot - paiements mixtes */
(function(){
const M=[['cash','Espèces'],['mtn_momo','MTN MoMo'],['moov_money','Moov Money'],['card','Carte'],['other','Autre']];
const L=Object.fromEntries(M);
const fresh=()=>[{m:'cash',a:''},{m:'mtn_momo',a:''}];
S.mixOn=false;S.mix=fresh();
const _draw=window.drawPos,_sell=window.sell;
const opts=v=>M.map(x=>`<option value="${x[0]}" ${x[0]===v?'selected':''}>${x[1]}</option>`).join('');
function mixRest(){
 const e=document.getElementById('mixrest');
 if(!e)return;
 const r=calc().total-S.mix.reduce((s,x)=>s+(+x.a||0),0);
 e.textContent=r===0?'Montants complets.':r>0?'Reste à répartir : '+fmt(r):'Trop perçu : '+fmt(-r);
 e.style.color=r===0?'var(--ok)':'var(--bad)';
}
window.drawPos=function(){
 _draw();
 const py=document.getElementById('py');
 if(!py)return;
 let h=`<label style="display:flex;gap:8px;align-items:center;color:var(--txt)"><input type="checkbox" style="width:auto;margin:0" ${S.mixOn?'checked':''} onchange="mixToggle(this.checked)"> Paiement mixte (plusieurs moyens)</label>`;
 if(S.mixOn){
  py.style.display='none';
  if(py.previousElementSibling)py.previousElementSibling.style.display='none';
  h+=S.mix.map((x,i)=>`<div class="row"><select style="margin:0" onchange="mixSet(${i},'m',this.value)">${opts(x.m)}</select><input type="number" min="0" inputmode="numeric" style="margin:0" value="${x.a}" placeholder="Montant" onchange="mixSet(${i},'a',this.value)">${S.mix.length>2?`<button class="bad sm" onclick="mixDel(${i})">×</button>`:''}</div>`).join('')+'<button class="alt sm" onclick="mixAdd()">Ajouter un moyen</button><p id="mixrest" style="margin:8px 0"></p>';
 }
 py.insertAdjacentHTML('afterend',h);
 if(S.mixOn)mixRest();
};
window.mixToggle=v=>{S.mixOn=v;window.drawPos()};
window.mixSet=(i,k,v)=>{S.mix[i][k]=v;mixRest()};
window.mixAdd=()=>{S.mix.push({m:'cash',a:''});window.drawPos()};
window.mixDel=i=>{S.mix.splice(i,1);window.drawPos()};
window.sell=async function(){
 if(!S.mixOn)return _sell();
 const c=calc(),pays=S.mix.filter(x=>+x.a>0).map(x=>({method:x.m,amount:Math.round(+x.a)}));
 if(pays.length<2)return toast('Saisis au moins deux montants, ou décoche « Paiement mixte ».',1);
 if(pays.reduce((s,x)=>s+x.amount,0)!==c.total)return toast('La somme des paiements doit être égale à '+fmt(c.total)+'.',1);
 const{data,error}=await SB.rpc('rp_create_sale',{p_business_id:S.cur.id,p_items:S.cart.map(l=>({product_id:l.p.id,quantity:l.q})),p_payments:pays,p_discount:c.d,p_note:null});
 if(error)return toast(err(error),1);
 const rec={n:S.cur.name,items:S.cart.map(l=>[l.p.name,l.q,l.p.unit_price]),c,pay:'Mixte ('+pays.map(x=>L[x.method]+' '+fmt(x.amount)).join(' + ')+')',id:data};
 S.cart=[];S.disc=0;S.mixOn=false;S.mix=fresh();
 toast('Vente enregistrée.');
 await loadProds();
 window.drawPos();
 receipt(rec);
};
})();
