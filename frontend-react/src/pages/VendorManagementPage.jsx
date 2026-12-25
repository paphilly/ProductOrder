import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';

const VENDOR_COLUMNS = [
  ['Vendor Part #', 'vendorPartNumber'], ['Item Name', 'itemName'], ['Category', 'category'],
  ['Cost / Item', 'costPerItem'], ['Weight Cost', 'weightCost'], ['Case Cost', 'caseCost'],
  ['# Items / Case', 'numberOfItemsPerVendorCase'], ['Status', 'status']
];

export default function VendorManagementPage() {
  const [vendors, setVendors] = useState([]); const [vendor, setVendor] = useState('');
  const [items, setItems] = useState([]); const [category, setCategory] = useState('All');
  const [file, setFile] = useState(null); const [busy, setBusy] = useState(false); const [message, setMessage] = useState(''); const [error, setError] = useState('');
  useEffect(() => { api('/vendors').then((result) => setVendors(result?.data?.VendorModel?.vendors || [])).catch((e) => setError(e.message)); }, []);
  useEffect(() => { if (!vendor) { setItems([]); return; } setBusy(true); setError('');
    api(`/vendorItems/${encodeURIComponent(vendor)}`).then((result) => setItems(result?.data?.VendorItemModel?.vendorItems || [])).catch((e) => setError(e.message)).finally(() => setBusy(false));
  }, [vendor]);
  const categories = useMemo(() => ['All', ...new Set(items.map((item) => item.category).filter(Boolean))], [items]);
  const visible = category === 'All' ? items : items.filter((item) => item.category === category);

  async function upload() {
    if (!file || !vendor) return; setBusy(true); setError(''); setMessage('');
    try {
      const body = new FormData(); body.append('file', file); body.append('vendorNumber', vendor);
      const headers = {}; const token = localStorage.getItem('token'); if (token) headers.Authorization = `Bearer ${token}`;
      const response = await fetch('/vendorItems/upload', { method: 'POST', headers, body });
      const result = await response.json(); if (!response.ok) throw new Error(result?.message || 'Upload failed.');
      const updated = result?.data?.VendorItemModel?.vendorItems || [];
      setItems(updated); setMessage(`Upload completed${updated.length ? ` — ${updated.length} item(s)` : ''}.`); setFile(null);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  return <section className="legacy-panel vendor-management-page">
    <div className="vendor-management-controls"><label>Vendor<select value={vendor} disabled={busy} onChange={(e) => { setFile(null); setVendor(e.target.value); setCategory('All'); setMessage(''); }}><option value="">Select a Vendor from the list...</option>{vendors.map((v) => <option key={v.vendorNumber} value={v.vendorNumber}>{v.company}</option>)}</select></label>
      {vendor && <><label>Category filter<select value={category} onChange={(e) => setCategory(e.target.value)}>{categories.map((c) => <option key={c}>{c}</option>)}</select></label>
      <label>Upload vendor sheet<input key={vendor} type="file" accept=".xls,.xlsx,.csv" onChange={(e) => setFile(e.target.files?.[0] || null)} /></label><button className="primary-button" disabled={!file || busy} onClick={upload}>{busy ? 'Uploading…' : 'Upload file'}</button></>}</div>
    {message && <p className="success-message" role="status">{message}</p>}{error && <p className="error-message" role="alert">{error}</p>}
    {busy && !file && <p className="muted">Loading vendor items…</p>}{vendor && !busy && <><div className="table-caption">Total Items: {visible.length}</div><div className="table-scroll"><table className="data-table"><thead><tr>{VENDOR_COLUMNS.map(([name]) => <th key={name}>{name}</th>)}</tr></thead><tbody>{visible.map((item, index) => <tr key={`${item.vendorPartNumber}-${item.itemNumber}-${index}`}>{VENDOR_COLUMNS.map(([,field]) => <td key={field}>{field==='status'?<span className="status-badge">{item.status||'Unknown'}</span>:item[field] ?? '—'}</td>)}</tr>)}</tbody></table>{!visible.length && <div className="table-empty">No vendor items found.</div>}</div></>}
  </section>;
}
