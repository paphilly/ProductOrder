import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';

export default function StoreDashboardPage() {
  const [stores, setStores] = useState([]);
  const [store, setStore] = useState('');
  const [chartType, setChartType] = useState('bar');
  const [sales, setSales] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { api('/stores').then((result) => {
    const values = Object.entries(result?.data?.Stores || {}).map(([label, value]) => ({ label, value }));
    setStores(values); if (values.length) setStore(String(values[0].value));
  }).catch((e) => setError(e.message)); }, []);
  useEffect(() => { if (!store) return; const controller=new AbortController();setSales({});setBusy(true); setError('');
    api(`/salesHistory/totalSales?storeID=${encodeURIComponent(store)}`,{signal:controller.signal}).then((result) => setSales(result?.data?.Sales || {})).catch(e=>{if(!controller.signal.aborted)setError(e.message)}).finally(()=>{if(!controller.signal.aborted)setBusy(false)});
    return ()=>controller.abort();
  }, [store]);
  const entries = useMemo(() => Object.entries(sales).reverse(), [sales]);
  const maximum = Math.max(1, ...entries.map(([, amount]) => Number(amount) || 0));
  return <section className="legacy-panel dashboard-page">
    <div className="dashboard-controls"><label>Store<select value={store} onChange={(e) => setStore(e.target.value)}>{stores.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
      <label>Chart Type<select value={chartType} onChange={(e) => setChartType(e.target.value)}>{['bar','combo','line','lineWithArea','area','funnel','pyramid','pie'].map((item) => <option key={item} value={item}>{item === 'lineWithArea' ? 'LineWithArea' : item[0].toUpperCase() + item.slice(1)}</option>)}</select></label></div>
    {error && <p className="error-message">{error}</p>}{busy && <p className="muted">Loading sales…</p>}
    {!busy && entries.length > 0 && <><p>Daily sales for: {store}</p><Chart rows={entries} max={maximum} type={chartType}/></>}
  </section>;
}

function Chart({rows,max,type}) {
  const step=900/rows.length;
  const points=rows.map(([date,value],i)=>({date,value,x:60+(i+.5)*step,y:250-220*Number(value)/max}));
  const line=points.map(p=>p.x+','+p.y).join(' ');
  const total=rows.reduce((n,[,v])=>n+Math.max(0,Number(v)),0)||1;
  let offset=0;
  const special=['pie','pyramid','funnel'].includes(type);
  return <svg viewBox="0 0 1000 300" width="100%" height="300" role="img" aria-label="Daily sales">
    <text x="500" y="14" textAnchor="middle">🟧 Sales</text>
    {!special && <>
      {[0,.25,.5,.75,1].map(t=><g key={t}><path d={'M60 '+(250-t*220)+'h900'} stroke="#ddd"/><text x="54" y={254-t*220} textAnchor="end">{Math.round(max*t)}</text></g>)}
      {['area','lineWithArea'].includes(type)&&<polygon points={'60,250 '+line+' 960,250'} fill="#ffa50077"/>}
      {type!=='bar'&&<polyline points={line} fill="none" stroke="orange" strokeWidth="2"/>}
      <text x="500" y="296">Date</text>
    </>}
    {points.map(({date,value,x,y},i)=>{
      const share=Math.max(0,Number(value))/total*100;
      const start=offset;offset+=share;
      const width=600*Math.max(0,Number(value))/max;
      return <g key={date}><title>{date}: {value}</title>
        {type==='pie'?<circle cx="500" cy="155" r="65" fill="none" stroke={'hsl('+i*137+' 75% 50%)'} strokeWidth="130" pathLength="100" strokeDasharray={share+' '+(100-share)} strokeDashoffset={-start}/>:
        special?<rect x={500-width/2} y={25+(type==='pyramid'?points.length-i-1:i)*260/points.length} width={width} height={250/points.length} fill="orange"/>:
        <>
          {['bar','combo'].includes(type)?<rect x={x-step/4} y={y} width={step/2} height={Math.max(0,250-y)} fill="orange"/>:<circle cx={x} cy={y} r="3" fill="orange"/>}
          {i%Math.ceil(points.length/10)===0&&<text x={x} y="270" textAnchor="middle">{date}</text>}
        </>}
      </g>
    })}
  </svg>
}
