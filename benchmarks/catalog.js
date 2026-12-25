// Run with BENCH_USER and BENCH_PASSWORD in the environment: node benchmarks/catalog.js <loopback-port>
const base='http://127.0.0.1:'+process.argv[2]+'/';
(async()=>{
const login=await fetch(base+'login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:process.env.BENCH_USER,password:process.env.BENCH_PASSWORD})});
if(!login.ok)throw Error('login '+login.status);
const token=(await login.json()).data.token;
for(const [name,path,key] of [
 ['catalog','vendorItems/productorder?vendorNumber=1&storeID=7890','ProductOrderModel'],
 ['small','vendorItems/productorder?vendorNumber=49&storeID=7890','ProductOrderModel'],
 ['sales','salesHistory?itemNumber=61023831&storeID=7890','Sales'],
 ['reference','vendorItems/reference?itemNumber=61023831&vendorNumber=49','ProductOrderModel'],
 ['vendors','vendors?storeID=7890','VendorModel']]){
 let times=[],hashes=new Set(),size;
 for(let i=0;i<6;i++){
 const start=performance.now(),r=await fetch(base+path+'&_='+Date.now(),{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(30000)});
 if(!r.ok)throw Error(name+' '+r.status);
 const data=(await r.json()).data[key], rows=data.productItems||data.vendors||data;
 times.push(Math.round(performance.now()-start));size=rows.length;
 hashes.add(require('crypto').createHash('sha256').update(JSON.stringify(rows.map(x=>JSON.stringify(Object.entries(x).filter(e=>e[1]!=null).sort())).sort())).digest('hex').slice(0,12));
 }
 console.log(name,size,[...hashes],times,'median',times.slice(1).sort((a,b)=>a-b)[2])
}
})().catch(e=>{console.error(e.message);process.exitCode=1})
