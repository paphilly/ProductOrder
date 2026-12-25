import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';

function withLocations(path, locations) {
  const query = new URLSearchParams();
  locations.forEach((location) => query.append('locations[]', location));
  return `${path}?${query.toString()}`;
}

function Filter({title,options,value,change}) {
  return <div><b>{title}</b><details className="chip-filter department-picker">
    <summary>{(value.length?options.filter(x=>value.includes(x.value)).map(x=>x.label):['--All--']).map(x=><span className="department-chip" key={x}>{x} ×</span>)}</summary>
    <div className="department-options"><label><input type="checkbox" checked={!value.length} onChange={()=>change([])}/>--All--</label>
    {options.map(({label,value:id})=><label key={id}><input type="checkbox" checked={value.includes(id)} onChange={()=>change(value.includes(id)?value.filter(x=>x!==id):[...value,id])}/>{label}</label>)}</div>
  </details></div>
}
export default function AccountsPayablePage({user}) {
  const [locations, setLocations] = useState([]); const [selectedLocations, setSelectedLocations] = useState([]);
  const [vendor, setVendor] = useState('All');
  const [bills, setBills] = useState([]); const [status, setStatus] = useState([]); const [selectedBill, setSelectedBill] = useState(null);
  const [busy, setBusy] = useState(false); const [saving, setSaving] = useState(false); const [error, setError] = useState('');

  useEffect(()=>{setLocations(Object.entries(user.userInfo.locations||{}).map(([label,id])=>({label,value:String(id)})))},[user]);

  useEffect(() => { if (!locations.length) {  setBills([]); return; }
    const locationsForRequest = !selectedLocations.length ? [...locations.map((x) => x.value), 'All'] : selectedLocations;
    const controller=new AbortController();setBills([]);setBusy(true); setError(''); setSelectedBill(null);
    api(withLocations('/accountspayable/bills', locationsForRequest),{signal:controller.signal}).then((result) => setBills(result?.data?.AccountsPayable || []))
      .catch(e=>{if(!controller.signal.aborted)setError(e.message)}).finally(()=>{if(!controller.signal.aborted)setBusy(false)});
    return ()=>controller.abort();
  }, [selectedLocations, locations]);

  // Only offer vendors represented in the selected locations' bill window.
  const vendors = useMemo(() => {
    const names = new Map();
    for (const {vendorID, vendorName} of bills) {
      if (vendorID == null || !String(vendorID).trim()) continue;
      const id = String(vendorID);
      if (vendorName || !names.has(id)) names.set(id, vendorName || id);
    }
    return Array.from(names, ([value,label]) => ({value,label}))
      .sort((a,b) => a.label.localeCompare(b.label));
  }, [bills]);

  const statuses = useMemo(() => ['All', ...new Set(bills.map((bill) => bill.status).filter(Boolean))], [bills]);
  const visibleBills = bills.filter((bill) => (vendor === 'All' || String(bill.vendorID) === vendor) && (!status.length || status.includes(bill.status)));
  function updateLocations(values) { setSelectedLocations([...values]); setVendor('All'); setStatus([]); }
  async function updateBill(nextStatus) {
    if (!selectedBill) return; setSaving(true); setError('');
    const payload = { ...selectedBill, status: nextStatus || selectedBill.status };
    try { const result = await api('/accountspayable', { method: 'PUT', body: payload }); const saved = result?.data?.AccountsPayable || payload;
      setBills((current) => current.map((bill) => bill.id === saved.id ? saved : bill)); setSelectedBill(saved);
    } catch (e) { setError(e.message); } finally { setSaving(false); }
  }
  return <section className="legacy-panel accounts-payable-page">
    <div className="ap-controls"><Filter title="Location" options={[...locations,{label:'UNASSIGNED',value:'UNASSIGNED'}]} value={selectedLocations} change={updateLocations}/>
      <label>Vendor<select disabled={busy || !vendors.length} value={vendor} onChange={(e) => {setVendor(e.target.value);setSelectedBill(null)}}><option value="All">--All--</option>{vendors.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
      <Filter title="Bill Status" options={statuses.slice(1).map(value=>({label:value,value}))} value={status} change={setStatus}/></div>

    <div className="ap-layout"><div><div className="table-caption">Total Bills : {visibleBills.length}</div><div className="table-scroll"><table className="data-table"><thead><tr>{['Vendor','Bill Number','Bill Date','Balance','Status'].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{visibleBills.map((bill) => <tr key={bill.id} className={selectedBill?.id === bill.id ? 'selected-row' : ''} onClick={() => setSelectedBill({ ...bill })}><td>{bill.vendorName}</td><td>{bill.billNumber}</td><td>{bill.billDate}</td><td>{bill.balance}</td><td><span className={`status-badge status-${String(bill.status || '').toLowerCase()}`}>{bill.status}</span></td></tr>)}</tbody></table>{!busy && !visibleBills.length && <div className="table-empty">No data to display.</div>}</div>{busy && <p className="muted">Loading bills…</p>}</div>
      {selectedBill && <aside className="bill-details"><h2>Bill Details &amp; Actions</h2><dl><dt>Total Amount</dt><dd>${selectedBill.totalAmount}</dd><dt>Total balance</dt><dd>${selectedBill.balance}</dd><dt>Current Status</dt><dd>{selectedBill.status}</dd><dt>Due Date</dt><dd>{selectedBill.dueDate}</dd></dl>
        <label>Comments<textarea value={selectedBill.comment || ''} onChange={(e) => setSelectedBill({ ...selectedBill, comment: e.target.value })} maxLength={500} /></label>
        <label>Override Due Date<input type="date" value={selectedBill.overrideDueDate || ''} onChange={(e) => setSelectedBill({ ...selectedBill, overrideDueDate: e.target.value })} disabled={selectedBill.status === 'Notified'} /></label>
        {['Pending','Overdue'].includes(selectedBill.status) && <button className="primary-button" disabled={saving} onClick={() => updateBill('Approved')}>Approve</button>}
        {selectedBill.status === 'Approved' && <div className="action-row"><button className="secondary-action" disabled={saving} onClick={() => updateBill('Pending')}>Pending</button><button className="primary-button" disabled={saving} onClick={() => updateBill('Paid')}>Paid</button></div>}
        {['Paid','Notified'].includes(selectedBill.status) && <button className="primary-button" disabled={saving} onClick={() => updateBill('Notified')}>Notify</button>}
        <button className="secondary-action" disabled={saving || selectedBill.status === 'Notified'} onClick={() => updateBill()}>{saving ? 'Saving…' : 'Save Date & Comments'}</button>
      </aside>}
    </div>
    {error && <p className="error-message" role="alert">{error}</p>}
  </section>;
}
