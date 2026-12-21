import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api';

const readList = (response, key) => response?.data?.[key] || [];
const asNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

export default function OrderPlacementPage() {
  const [stores, setStores] = useState([]);
  const [storeId, setStoreId] = useState('');
  const [vendors, setVendors] = useState([]);
  const [vendorId, setVendorId] = useState('');
  const [products, setProducts] = useState([]);
  const [selected, setSelected] = useState(null);
  const [reference, setReference] = useState([]);
  const [sales, setSales] = useState(null);
  const [inventoryQuery, setInventoryQuery] = useState('');
  const [inventoryRows, setInventoryRows] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [draftId, setDraftId] = useState(null);
  const [draftStatus, setDraftStatus] = useState('');
  const [reviewOrder, setReviewOrder] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const pendingDraftRef = useRef(null);
  const draftTimerRef = useRef(null);
  const draftRequestRef = useRef(0);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [departments, setDepartments] = useState(['All']);
  const [showAll, setShowAll] = useState(true);
  const [showInventory, setShowInventory] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [quantities, setQuantities] = useState({});

  useEffect(() => {
    const controller = new AbortController();
    api('/stores', { signal: controller.signal }).then((result) => {
      const map = result?.data?.Stores || {};
      const list = Object.entries(map).map(([label, value]) => ({ label, value }));
      setStores(list);
      if (list.length) setStoreId(String((list.find(x=>x.label==='Aurora') || list[0]).value));
    }).catch((err) => { if (err.name !== 'AbortError') setError(err.message); });
    return () => controller.abort();
  }, []);

  useEffect(() => { refreshDrafts().catch(() => {}); }, []);

  async function refreshDrafts() {
    const response = await api('/productorder/drafts');
    setDrafts(response?.data?.drafts || []);
  }

  useEffect(() => {
    if (!storeId) return;
    const controller = new AbortController();
    setVendorId('');
    setProducts([]);
    setSelected(null);
    setReference([]);
    setSales(null);
    api(`/vendors?storeID=${encodeURIComponent(storeId)}`, { signal: controller.signal })
      .then((result) => {
        setVendors(result?.data?.VendorModel?.vendors || []);
        const pendingDraft = pendingDraftRef.current;
        if (pendingDraft && String(pendingDraft.storeID) === String(storeId)) setVendorId(String(pendingDraft.vendorNumber));
        else setVendorId('');
      })
      .catch((err) => { if (err.name !== 'AbortError') setError(err.message); });
    return () => controller.abort();
  }, [storeId]);

  useEffect(() => {
    if (!storeId || !vendorId) return;
    const controller = new AbortController();
    setBusy(true);
    setError('');
    setProducts([]);
    setQuantities({});
    api(`/vendorItems/productorder?storeID=${encodeURIComponent(storeId)}&vendorNumber=${encodeURIComponent(vendorId)}`, { signal: controller.signal })
      .then((result) => {
        const rows = result?.data?.ProductOrderModel?.productItems || [];
        setProducts(rows);
        const pending = pendingDraftRef.current;
        if (pending && String(pending.storeID) === String(storeId) && String(pending.vendorNumber) === String(vendorId)) {
          const savedByKey = new Map((pending.productItems || []).map((item) => [`${item.itemNumber || ''}|${item.vendorPartNumber || ''}`.toUpperCase(), item]));
          const restored = {};
          rows.forEach((item) => {
            const saved = savedByKey.get(`${item.itemNumber || ''}|${item.vendorPartNumber || ''}`.toUpperCase());
            if (saved && asNumber(saved.quantityOrdered) > 0) restored[key(item)] = asNumber(saved.quantityOrdered);
          });
          setQuantities(restored);
          setDraftId(pending.productOrderID);
          setDraftStatus(`Draft loaded (${Object.keys(restored).length} item(s))`);
          pendingDraftRef.current = null;
        }
      })
      .catch((err) => { if (err.name !== 'AbortError') setError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [storeId, vendorId]);

  useEffect(() => {
    if (!selected || !storeId) return;
    const controller = new AbortController();
    const itemNumber = encodeURIComponent(selected.itemNumber || '');
    const vendorNumber = encodeURIComponent(selected.vendorNumber || vendorId);
    Promise.all([
      api(`/vendorItems/reference?itemNumber=${itemNumber}&vendorNumber=${vendorNumber}`, { signal: controller.signal }),
      api(`/salesHistory?itemNumber=${itemNumber}&storeID=${encodeURIComponent(storeId)}`, { signal: controller.signal })
    ]).then(([referenceResult, salesResult]) => {
      setReference(referenceResult?.data?.ProductOrderModel?.productItems || []);
      setSales(readList(salesResult, 'Sales')[0] || null);
    }).catch((err) => { if (err.name !== 'AbortError') setError(err.message); });
    return () => controller.abort();
  }, [selected, storeId, vendorId]);

  useEffect(() => {
    if (!storeId || inventoryQuery.trim().length < 2) {
      setInventoryRows([]);
      return undefined;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      api(`/inventory/search?storeID=${encodeURIComponent(storeId)}&query=${encodeURIComponent(inventoryQuery.trim())}`, { signal: controller.signal })
        .then((result) => setInventoryRows(result?.data?.InventoryModel?.inventory || []))
        .catch((err) => { if (err.name !== 'AbortError') setError(err.message); });
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [inventoryQuery, storeId]);

  const categories = useMemo(() => ['All', ...new Set(products.map((item) => item.category).filter(Boolean))].sort((a, b) => a === 'All' ? -1 : a.localeCompare(b)), [products]);
  const departmentOptions = useMemo(() => [...new Set(products.map((item) => item.department).filter(Boolean))].sort(), [products]);
  const visibleProducts = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return products.filter((item) => {
      if (!showAll && !item.inventoryFlag) return false;
      if (category !== 'All' && item.category !== category) return false;
      if (!departments.includes('All') && !departments.includes(item.department)) return false;
      if (!needle) return true;
      return [item.itemName, item.vendorItemName, item.vendorPartNumber, item.itemNumber]
        .some((value) => String(value || '').toLowerCase().includes(needle));
    });
  }, [products, showAll, category, departments, query]);
  const orderTotal = useMemo(() => products.reduce((sum, item) => sum + asNumber(quantities[key(item)]) * asNumber(item.caseCost ?? item.costPerItem), 0), [products, quantities]);
  const selectedItems = products.filter((item) => asNumber(quantities[key(item)]) > 0).map((item) => ({ ...item, quantityOrdered: asNumber(quantities[key(item)]) }));

  function key(item) { return `${item.itemNumber || ''}|${item.vendorPartNumber || ''}`; }
  function changeQuantity(item, delta) {
    const itemKey = key(item);
    const next = { ...quantities, [itemKey]: Math.max(0, asNumber(quantities[itemKey]) + delta) };
    if (next[itemKey] === 0) delete next[itemKey];
    setQuantities(next);
    setDraftStatus('Changes pending…');
    if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    if (Object.keys(next).length) draftTimerRef.current = setTimeout(() => saveDraft(next), 5000);
    else setDraftStatus('');
  }

  async function saveDraft(snapshot = quantities) {
    if (!storeId || !vendorId || !Object.keys(snapshot).length) return;
    const sequence = ++draftRequestRef.current;
    const model = { productOrderID: draftId, storeID: storeId, vendorNumber: vendorId,
      productItems: products.filter((item) => asNumber(snapshot[key(item)]) > 0).map((item) => ({ ...item, quantityOrdered: asNumber(snapshot[key(item)]) })) };
    setDraftStatus('Saving draft…');
    try {
      const result = await api('/productorder/draft', { method: 'POST', body: model });
      if (sequence !== draftRequestRef.current) return;
      const created = result?.data?.productOrderID;
      if (created) {
        const isNew = !draftId;
        setDraftId(created); setDraftStatus('Draft saved');
        if (isNew) await refreshDrafts();
      } else setDraftStatus('Draft save failed');
    } catch (error) { if (sequence === draftRequestRef.current) setDraftStatus(`Draft save failed: ${error.message}`); }
  }

  async function openDraft(id) {
    if (!id) return;
    if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    setDraftStatus('Loading draft…');
    try {
      const response = await api(`/productorder/drafts/${encodeURIComponent(id)}`);
      const draft = response?.data?.draft;
      if (!draft) throw new Error('Draft was not returned.');
      pendingDraftRef.current = draft;
      setDraftId(draft.productOrderID);
      setStoreId(String(draft.storeID));
      if (String(storeId) === String(draft.storeID)) setVendorId(String(draft.vendorNumber));
    } catch (error) { setDraftStatus(`Draft could not be loaded: ${error.message}`); }
  }

  function chooseVendor(nextVendorId) {
    setSelected(null); setQuery(""); setCategory("All"); setDepartments(["All"]);
    pendingDraftRef.current = null;
    setDraftId(null); setQuantities({}); setDraftStatus(''); setReviewOrder(false); setVendorId(nextVendorId);
    const existingDraft = drafts.find((draft) => String(draft.storeID) === String(storeId) && String(draft.vendorNumber) === String(nextVendorId));
    if (existingDraft) openDraft(existingDraft.productOrderID);
  }

  async function placeOrder() {
    if (!selectedItems.length) return;
    setPlacingOrder(true); setDraftStatus('Placing order…');
    try {
      const response = await api('/productorder', { method: 'POST', body: { productOrderID: draftId, storeID: storeId, vendorNumber: vendorId, productItems: selectedItems } });
      const id = response?.data?.productOrderID;
      const pdf = response?.data?.pdfBase64;
      if (pdf) {
        const anchor = document.createElement('a'); anchor.href = `data:application/pdf;base64,${pdf}`; anchor.download = `ProductOrder-${id || 'order'}.pdf`; anchor.click();
      }
      setQuantities({}); setDraftId(null); setReviewOrder(false); setDraftStatus(id ? `Order ${id} placed` : 'Order placed');
      await refreshDrafts();
    } catch (error) { setDraftStatus(`Order failed: ${error.message}`); }
    finally { setPlacingOrder(false); }
  }

  return (
    <section className="order-migration">
      <div className="order-toolbar">
        <label>Store<select value={storeId} onChange={(event) => { pendingDraftRef.current = null; setDraftId(null); setQuantities({}); setDraftStatus(''); setReviewOrder(false); setStoreId(event.target.value); }}><option value="">Select store</option>{stores.map((store) => <option key={store.value} value={store.value}>{store.label}</option>)}</select></label>
        <label>Vendor<select value={vendorId} onChange={(event) => chooseVendor(event.target.value)} disabled={!storeId}><option value="">Select a Vendor from the list...</option>{vendors.map((vendor) => <option key={vendor.vendorNumber} value={vendor.vendorNumber}>{vendor.company}</option>)}</select></label>
        <label>Saved Drafts<select value={draftId || ''} onChange={(event) => openDraft(event.target.value)}><option value="">Open a saved draft...</option>{drafts.map((draft) => <option key={draft.productOrderID} value={draft.productOrderID}>Draft #{draft.productOrderID} — {draft.storeName || `Store ${draft.storeID}`} — {draft.vendorName || `Vendor ${draft.vendorNumber}`} — ${asNumber(draft.totalCost).toFixed(2)}</option>)}</select></label>
        {vendorId && !busy && <><label className="toggle-label"><input type="checkbox" checked={showAll} onChange={(event) => setShowAll(event.target.checked)} /> All Products</label>
        <label className="toggle-label"><input type="checkbox" checked={showInventory} onChange={(event) => setShowInventory(event.target.checked)} /> Store Inventory</label>
        <div className="order-total"><span>Order Total :</span><strong>${orderTotal.toFixed(2)}</strong><small role="status">{draftStatus}</small></div></>}
      </div>

      {vendorId && !reviewOrder && <div className="catalog-filters">
        <label>Category<select value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((value) => <option key={value}>{value}</option>)}</select></label>
        <label className="search-field">Search<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Type Product to filter" /></label>
      </div>}
      {vendorId && !reviewOrder && <div className="department-row"><label>Select Department</label><details className="department-picker"><summary>{departments.includes('All') ? <span className="department-chip">All <span>×</span></span> : departments.map((item) => <span className="department-chip" key={item}>{item}</span>)}</summary><div className="department-options"><label><input type="checkbox" checked={departments.includes('All')} onChange={() => setDepartments(['All'])} />All</label>{departmentOptions.map((item) => <label key={item}><input type="checkbox" checked={departments.includes(item)} onChange={(event) => setDepartments((current) => event.target.checked ? [...current.filter((value) => value !== 'All'), item] : current.filter((value) => value !== item))} />{item}</label>)}</div></details></div>}
      {error && <p className="error-message" role="alert">{error}</p>}
      {busy ? <div className="loading-state" role="status">Loading vendor products…</div> : null}
      {vendorId && !busy && !reviewOrder && <div className="catalog-layout">
        <div className="table-wrap"><div className="table-caption">Total Products : {visibleProducts.length}</div>
          <table className="data-table product-table"><thead><tr><th>Product Name</th><th>Part Number</th><th>Item Number</th><th>Category</th><th>Units</th><th>Product Price</th><th>Order Quantity</th>{showInventory && <><th>Recently Ordered (30d)</th><th>Current Inventory</th></>}</tr></thead>
            <tbody>{visibleProducts.map((item) => <tr key={key(item)} className={selected && key(selected) === key(item) ? 'selected-row' : ''} onClick={() => {if(selected===item)return;setReference([]);setSales(null);setInventoryRows([]);setInventoryQuery(item.vendorItemName || item.itemName || "");setSelected(item)}}>
              <td>{item.vendorItemName || item.itemName || '—'}</td><td>{item.vendorPartNumber || '—'}</td><td>{item.itemNumber || '—'}</td><td>{item.category || '—'}</td><td>{item.unitMeasure ?? '—'}</td><td>{asNumber(item.caseCost ?? item.costPerItem).toFixed(4)}</td>
              <td className="quantity-cell"><button aria-label="Decrease order quantity" onClick={(event) => { event.stopPropagation(); changeQuantity(item, -1); }}>﹀</button><span>{quantities[key(item)] || ""}</span><button aria-label="Increase order quantity" onClick={(event) => { event.stopPropagation(); changeQuantity(item, 1); }}>︿</button></td>
              {showInventory && <><td>{asNumber(item.recentlyOrderedQuantity)}</td><td>{item.inventoryFlag ? asNumber(item.quantityInStock) : '—'}</td></>}
            </tr>)}</tbody>
          </table>
          {!visibleProducts.length && <p className="empty-state">{products.length ? 'No products match these filters.' : 'Choose a vendor to load its products.'}</p>}
        </div>
        {selected && <aside className="product-details">
          <h2>Vendor Reference</h2>
          <table className="data-table compact reference-table"><thead><tr><th>Vendor Name</th><th>Item Name</th><th>Cost</th></tr></thead><tbody>{reference.map((item, index) => <tr key={`${item.vendorNumber}-${item.vendorPartNumber}-${index}`}><td>{item.vendorName || item.vendorNumber}</td><td>{item.itemName || item.vendorItemName || '—'}</td><td>{asNumber(item.caseCost || item.costPerItem).toFixed(4)}</td></tr>)}{!selected && <tr><td colSpan="3" className="muted">Select a product to view references</td></tr>}</tbody></table>
          <h3>Sales History</h3><table className="data-table compact sales-table"><thead><tr><th>Vendor Item Name</th><th>Seven Day</th><th>fifteen Day</th><th>Thirty Day</th></tr></thead><tbody><tr><td>{sales?.vendorItemName || (selected ? selected.vendorItemName || selected.itemName : 'Select product')}<br />{sales?.itemNumber || (selected ? `ItemNumber: ${selected.itemNumber}` : '')}</td><td>{sales?.sevenDay ?? '—'}</td><td>{sales?.fifteenDay ?? '—'}</td><td>{sales?.thirtyDay ?? '—'}</td></tr></tbody></table>
          <label className="inventory-search">Store inventory<input value={inventoryQuery} onChange={(event) => setInventoryQuery(event.target.value)} placeholder="type product for inventory check…" /></label>
          <table className="data-table compact inventory-table"><thead><tr><th>Item Name</th><th>Inventory</th></tr></thead><tbody>{inventoryRows.map((item, index) => <tr key={`${item.itemNum || item.itemName}-${index}`}><td>{item.itemName || item.vendorItemName}</td><td>{item.quantityInStock ?? item.inStock ?? 0}</td></tr>)}{!inventoryRows.length && <tr><td colSpan="2" className="muted">Type at least 2 characters to search inventory</td></tr>}</tbody></table>
        </aside>}
      </div>}
      {reviewOrder && <section className="review-order"><h2>Review Order</h2><p>{selectedItems.length} item(s) · ${orderTotal.toFixed(2)}</p><div className="table-scroll"><table className="data-table"><thead><tr><th>Product</th><th>Part Number</th><th>Item Number</th><th>Quantity</th><th>Price</th><th>Line Total</th></tr></thead><tbody>{selectedItems.map((item) => <tr key={key(item)}><td>{item.vendorItemName || item.itemName}</td><td>{item.vendorPartNumber || '—'}</td><td>{item.itemNumber}</td><td>{item.quantityOrdered}</td><td>{asNumber(item.caseCost ?? item.costPerItem).toFixed(4)}</td><td>${(asNumber(item.quantityOrdered) * asNumber(item.caseCost ?? item.costPerItem)).toFixed(2)}</td></tr>)}</tbody></table></div><button className="secondary-action" onClick={() => setReviewOrder(false)}>Back to order</button><button className="primary-button" disabled={!selectedItems.length || placingOrder} onClick={placeOrder}>{placingOrder ? 'Placing…' : 'Place Order'}</button></section>}
      {vendorId && !reviewOrder && <div className="review-action"><button className="primary-button" disabled={!selectedItems.length} onClick={() => setReviewOrder(true)}>Review Order</button></div>}
    </section>
  );
}
