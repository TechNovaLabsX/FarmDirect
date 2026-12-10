'use strict';
const $=x=>document.getElementById(x), key='farmdirect-v1', categories=['Vegetables','Fruit','Grains','Herbs'],units=['kg','bunch','piece'];
const fixtures=[
 {id:'sample-okra',name:'Okra',category:'Vegetables',unit:'kg',price:4800,stock:15,example:true},
 {id:'sample-mango',name:'Mango',category:'Fruit',unit:'kg',price:9000,stock:8,example:true},
 {id:'sample-mint',name:'Mint',category:'Herbs',unit:'bunch',price:1800,stock:12,example:true}
];
let state={products:fixtures,basket:{},history:[]},edit=null;
try{const raw=localStorage.getItem(key);if(raw){const x=JSON.parse(raw);if(!Array.isArray(x.products)||!Array.isArray(x.history)||!x.basket)throw Error();state=x;}}catch{$('message').textContent='Previous data could not be read.';}
const rupee=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}), money=n=>rupee.format(n/100);
function message(s){$('message').textContent=s}
function update(next,s){
 try{localStorage.setItem(key,JSON.stringify(next));}catch{message('Browser storage could not save this change.');return false;}
 state=next;draw();message(s);return true;
}
function reset(){edit=null;$('listing').reset();$('edit-heading').textContent='List produce';$('save').textContent='Save listing';$('cancel').hidden=true}
function change(id,n){
 const product=state.products.find(p=>p.id===id),basket={...state.basket};
 const q=Math.max(0,(basket[id]??0)+n);
 if(!product||q>product.stock)return;
 if(q)basket[id]=q;else delete basket[id];
 update({...state,basket},n>0?'Added to sample basket.':'Basket adjusted.');
}
function draw(){
 const q=$('q').value.trim().toLowerCase(),category=$('filter').value,relevant=state.products.filter(p=>(category==='All'||category===p.category)&&p.name.toLowerCase().includes(q));
 $('catalogue').replaceChildren();$('empty').hidden=!!relevant.length;
 for(const p of relevant){
  const n=$('product').content.cloneNode(true),add=n.querySelector('.add'),remove=n.querySelector('.remove');
  n.querySelector('h3').textContent=p.name;n.querySelector('.meta').textContent=p.category+' · '+money(p.price)+' per '+p.unit+' · '+p.stock+' in stock'+(p.example?' · Sample listing':'');
  add.disabled=(state.basket[p.id]??0)>=p.stock;add.setAttribute('aria-label','Add one unit of '+p.name);add.onclick=()=>change(p.id,1);
  n.querySelector('.edit').onclick=()=>{edit=p.id;for(const k of ['name','category','unit','stock'])$(k).value=p[k];$('price').value=(p.price/100).toFixed(2);$('edit-heading').textContent='Edit listing';$('save').textContent='Save changes';$('cancel').hidden=false;$('name').focus()};
  remove.onclick=()=>{if(!confirm('Remove this listing and any units in the sample basket?'))return;const basket={...state.basket};delete basket[p.id];if(update({...state,basket,products:state.products.filter(x=>x.id!==p.id)},'Listing removed.')&&edit===p.id)reset()};
  $('catalogue').append(n);
 }
 const inBasket=state.products.filter(p=>state.basket[p.id]>0);
 $('basket').replaceChildren();$('basket-empty').hidden=!!inBasket.length;$('order').disabled=!inBasket.length;
 let sum=0;
 for(const p of inBasket){
  const count=state.basket[p.id],li=document.createElement('li'),button=document.createElement('button');
  sum+=count*p.price;li.textContent=p.name+' × '+count+' '+p.unit+' = '+money(count*p.price);button.textContent='Remove one';button.setAttribute('aria-label','Remove one unit of '+p.name);button.onclick=()=>change(p.id,-1);li.append(button);$('basket').append(li);
 }
 $('total').textContent=inBasket.length?'Total: '+money(sum):'';
 $('history').replaceChildren();$('history-empty').hidden=!!state.history.length;
 for(const order of state.history){const li=document.createElement('li');li.textContent=order.lines.map(x=>x.name+' × '+x.quantity).join(', ')+' · '+money(order.total)+' · Sample only';$('history').append(li);}
}
$('listing').onsubmit=e=>{
 e.preventDefault();const old=state.products.find(p=>p.id===edit),p={id:old?.id??crypto.randomUUID(),example:old?.example??false,name:$('name').value.trim(),category:$('category').value,unit:$('unit').value,price:Math.round($('price').valueAsNumber*100),stock:$('stock').valueAsNumber};
 if(!p.name||p.name.length>60||!categories.includes(p.category)||!units.includes(p.unit)||!Number.isInteger(p.price)||p.price<1||p.price>1000000||!Number.isInteger(p.stock)||p.stock<0||p.stock>500){message('Enter a valid name, price, and whole stock quantity.');return;}
 if(!old&&state.products.length>=40){message('The local catalogue holds up to 40 listings.');return;}
 const basket={...state.basket};if((basket[p.id]??0)>p.stock){if(p.stock)basket[p.id]=p.stock;else delete basket[p.id];}
 if(update({...state,basket,products:old?state.products.map(x=>x.id===old.id?p:x):[...state.products,p]},'Listing saved locally.'))reset();
};
$('order').onclick=()=>{
 const lines=state.products.filter(p=>state.basket[p.id]>0).map(p=>({id:p.id,name:p.name,quantity:state.basket[p.id],price:p.price}));
 if(!lines.length||lines.some(x=>x.quantity>state.products.find(p=>p.id===x.id).stock))return;
 const history=[{lines,total:lines.reduce((s,x)=>s+x.price*x.quantity,0)},...state.history].slice(0,30);
 update({...state,history,basket:{},products:state.products.map(p=>({...p,stock:p.stock-(state.basket[p.id]??0)}))},'Sample order recorded. Nothing was purchased or sent.');
};
$('q').oninput=draw;$('filter').onchange=draw;$('cancel').onclick=reset;draw();
