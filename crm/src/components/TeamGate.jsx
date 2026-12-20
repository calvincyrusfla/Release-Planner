import { useEffect, useState } from 'react';
import { TeamContext } from '../lib/team.js';

// Team mode: sign in, then check the email is on the team list before showing the app.
export default function TeamGate({ backend, children }) {
  const sb = backend.client;
  const [session, setSession] = useState(undefined);
  const [member, setMember] = useState(undefined); // undefined = checking, null = not on the team

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = sb.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [sb]);

  const email = session?.user?.email?.toLowerCase();
  useEffect(() => {
    if (!email) return undefined;
    let alive = true;
    setMember(undefined);
    sb.from('team_members')
      .select('email, role')
      .eq('email', email)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!alive) return;
        const key = `ag-crm-member:${email}`;
        if (error) {
          // Offline: trust the last successful check on this device.
          const cached = JSON.parse(localStorage.getItem(key) || 'null');
          setMember(cached && /fetch|network|load failed/i.test(error.message) ? cached : { error: error.message });
        } else {
          if (data) localStorage.setItem(key, JSON.stringify(data));
          else localStorage.removeItem(key);
          setMember(data || null);
        }
      });
    return () => {
      alive = false;
    };
  }, [sb, email]);

  useEffect(() => {
    if (member?.role) {
      backend.startRealtime();
      return () => backend.stopRealtime();
    }
    return undefined;
  }, [backend, member]);

  if (session === undefined) return <Gate><p className="muted">Connecting to the team database…</p></Gate>;
  if (!session) return <SignIn sb={sb} />;
  if (member === undefined) return <Gate><p className="muted">Checking your access…</p></Gate>;
  if (!member || member.error) {
    return (
      <Gate>
        <h1>Almost there</h1>
        {member?.error ? (
          <p className="alert danger">Couldn't check access: {member.error}</p>
        ) : (
          <p>
            You're signed in as <strong>{email}</strong>, but that email isn't on the American Grime team list yet. Ask
            a team admin to add it on the <em>Team &amp; backup</em> page, then reload.
          </p>
        )}
        <div className="row">
          <button type="button" className="btn" onClick={() => window.location.reload()}>Reload</button>
          <button type="button" className="btn" onClick={() => sb.auth.signOut()}>Sign out</button>
        </div>
      </Gate>
    );
  }
  return (
    <TeamContext.Provider value={{ email, role: member.role, client: sb, signOut: () => sb.auth.signOut() }}>
      {children}
    </TeamContext.Provider>
  );
}

function Gate({ children }) {
  return (
    <main className="gate">
      <div className="brand gate-brand">
        <span className="brand-mark" aria-hidden="true">AG</span>
        <span className="brand-name">American Grime <span className="brand-sub">CRM</span></span>
      </div>
      <div className="panel stack-lg">{children}</div>
    </main>
  );
}

function SignIn({ sb }) {
  const [mode, setMode] = useState('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const creds = { email: email.trim().toLowerCase(), password };
    const { data, error } = mode === 'in' ? await sb.auth.signInWithPassword(creds) : await sb.auth.signUp(creds);
    setBusy(false);
    if (error) setMsg({ ok: false, text: error.message });
    else if (mode === 'up' && !data.session) {
      setMsg({ ok: true, text: 'Account created. Check your email to confirm it, then sign in.' });
      setMode('in');
    }
  };

  return (
    <Gate>
      <div>
        <h1>{mode === 'in' ? 'Sign in' : 'Create your account'}</h1>
        <p className="muted small">
          The team's shared contact book. Only emails on the American Grime team list can see the data.
        </p>
      </div>
      {msg && <p className={`alert ${msg.ok ? 'ok' : 'danger'}`} role="alert">{msg.text}</p>}
      <form className="stack" onSubmit={submit}>
        <label className="field">
          <span>Email</span>
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            type="password"
            autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'One moment…' : mode === 'in' ? 'Sign in' : 'Create account'}
        </button>
      </form>
      <p className="small">
        {mode === 'in' ? 'First time here? ' : 'Already have an account? '}
        <button type="button" className="link-btn" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg(null); }}>
          {mode === 'in' ? 'Create an account' : 'Sign in'}
        </button>
      </p>
    </Gate>
  );
}
