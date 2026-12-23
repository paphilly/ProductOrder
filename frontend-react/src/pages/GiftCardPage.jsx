import { useState } from 'react';
import { api } from '../lib/api';

export default function GiftCardPage() {
  const [phone, setPhone] = useState('');
  const [number, setNumber] = useState('');
  const [card, setCard] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(''); setCard(null);
    try {
      const query = new URLSearchParams({ mobileNumber: phone.trim(), giftCardNumber: number.trim() });
      const response = await api(`/giftCard/transactions?${query}`);
      setCard(response?.data?.GiftCardModel || null);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  const columns = ['Amount','InvoiceNumber','Store','transDate','transType'];
  return <section className="legacy-panel gift-card-page">
    <form className="gift-card-form" onSubmit={submit}>
      <label>Phone Number :<input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Enter Phone Number" inputMode="tel" required /></label>
      <label>Gift Card Number :<input value={number} onChange={(e) => setNumber(e.target.value)} placeholder="Enter Gift Card Number" required /></label>
      <button className="primary-button gift-submit" disabled={busy}>{busy ? 'Loading…' : 'Submit'}</button>
    </form>
    {error && <p className="error-message" role="alert">{error}</p>}
    {card && <div className="gift-card-result"><div className="gift-card-summary"><span>Firstname : <b>{card.firstName}</b></span><span>Lastname : <b>{card.lastName}</b></span><span>Balance : <b className="balance">${card.balance}</b></span></div>
      <DataTable columns={columns} rows={card.transactions || []} empty="No transactions found." /></div>}
  </section>;
}

function DataTable({ columns, rows, empty }) {
  if (!rows.length) return <div className="table-empty">{empty}</div>;
  return <div className="table-scroll"><table className="data-table"><thead><tr>{columns.map((column) => <th key={column}>{{InvoiceNumber:'Invoice Number',transDate:'Transaction Date',transType:'Transaction Type'}[column]||column}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={index}>{columns.map((column) => <td key={column}>{row[column] ?? '—'}</td>)}</tr>)}</tbody></table></div>;
}
