import { useState } from 'react';
import { api } from '../lib/api';

export default function LoginPage({ onAuthenticated }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [visible,setVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result = await api('/login', { method: 'POST', body: { username: username.trim(), password } });
      if (!result?.data?.token) throw new Error(result?.message || 'Sign-in failed.');
      localStorage.setItem('token', result.data.token);
      const details = await api('/user/details');
      const user = details?.data?.userModel;
      if (!user) throw new Error('Could not load your account details.');
      localStorage.setItem('userJson', JSON.stringify(user.userInfo || {}));
      localStorage.setItem('loggedInUser', user.username || username.trim());
      localStorage.setItem('authenticated', 'true');
      onAuthenticated(user);
    } catch (err) {
      localStorage.removeItem('token');
      setError(err.message || 'Unable to sign in. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page">
      <form className="login-card" onSubmit={submit}>
        <div className="login-brand"><img src="/brand/konark_logo.png" alt="Konark Grocers — One Stop Shop" /></div>
        
        <label htmlFor="username">Username</label>
        <input id="username" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
        <label htmlFor="password">Password</label>
        <input id="password" type={visible?'text':'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <button type="button" className="eye" aria-label={visible?'Hide password':'Show password'} onClick={()=>setVisible(!visible)}>◉</button>
        {error && <p className="error-message" role="alert">{error}</p>}
        <button className="primary-button login-submit" disabled={busy}>{busy ? 'Signing in…' : 'Login'}</button>
      </form>
    </main>
  );
}
