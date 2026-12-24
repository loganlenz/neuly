const { useState, useEffect, useRef, createContext, useContext } = React;

// Mobile/tablet detection — drives the iOS-style app chrome
const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(() => window.matchMedia('(max-width: 1024px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1024px)');
    const onChange = (e) => setIsMobile(e.matches);
    mq.addEventListener ? mq.addEventListener('change', onChange) : mq.addListener(onChange);
    return () => mq.removeEventListener ? mq.removeEventListener('change', onChange) : mq.removeListener(onChange);
  }, []);
  return isMobile;
};

// API Configuration. Resolution order:
//   1. <meta name="neuly-api-base"> — for a static-hosted frontend (e.g.
//      Netlify) pointing at a separately deployed API server. Ignored on
//      localhost so local development always talks to its own server.
//   2. same-origin /api — production default; the Express server serves
//      this file and the API together
//   3. localhost:3001 — when opened directly as a local file
const apiBaseMeta = document.querySelector('meta[name="neuly-api-base"]');
const isLocalhost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
const API_BASE_URL = (apiBaseMeta && apiBaseMeta.content && !isLocalhost)
  ? apiBaseMeta.content.replace(/\/+$/, '') + '/api'
  : window.location.protocol === 'file:' ? 'http://localhost:3001/api' : '/api';
// The live stream goes straight to the API server: a static host's proxy
// (Netlify) cuts long-lived responses. It is public, so it needs no cookie.
const liveBaseMeta = document.querySelector('meta[name="neuly-live-base"]');
const LIVE_BASE_URL = (liveBaseMeta && liveBaseMeta.content && !isLocalhost)
  ? liveBaseMeta.content.replace(/\/+$/, '') + '/api'
  : API_BASE_URL;

// ---- Shared interaction helpers ----

// Props for an in-app link: a real href (open in new tab, copy link,
// crawlable) that switches page without a reload on a plain click.
const pageLink = (page, setCurrentPage, after) => ({
  href: PAGE_PATHS[page] || '/',
  onClick: (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (setCurrentPage) setCurrentPage(page);
    window.scrollTo(0, 0);
    if (after) after();
  }
});

// Makes a card-like <div> usable from the keyboard. Prefer <a>/<button>;
// this is for containers that hold their own links or buttons.
const pressable = (action, role = 'button') => ({
  role,
  tabIndex: 0,
  onClick: action,
  onKeyDown: (e) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || (e.key === ' ' && role === 'button')) { e.preventDefault(); action(e); }
  }
});

// Dialog behaviour for the panel of a modal: focus moves in and back out,
// Tab stays inside, Escape closes.
const useDialog = (onClose, label, open = true) => {
  const ref = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open) return undefined;
    const opener = document.activeElement;
    const start = ref.current;
    if (start && !start.contains(opener)) (start.querySelector('input, select, textarea') || start).focus({ preventScroll: true });
    const onKey = (e) => {
      const panel = ref.current;
      const dialogs = document.querySelectorAll('[role="dialog"]');
      if (!panel || dialogs[dialogs.length - 1] !== panel) return; // only the topmost dialog reacts
      if (e.key === 'Escape') { close.current(); return; }
      if (e.key !== 'Tab') return;
      const items = Array.from(panel.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]')).filter(el => el.offsetParent !== null);
      if (items.length === 0) return;
      const active = document.activeElement;
      const inside = panel.contains(active) && active !== panel;
      if (e.shiftKey ? (!inside || active === items[0]) : (!inside || active === items[items.length - 1])) {
        e.preventDefault();
        items[e.shiftKey ? items.length - 1 : 0].focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      if (opener && opener.isConnected && opener.focus) opener.focus({ preventScroll: true });
    };
  }, [open]);
  return { ref, role: 'dialog', 'aria-modal': true, 'aria-label': label, tabIndex: -1, onClick: (e) => e.stopPropagation() };
};

// A <button> that looks like inline text
const textButton = { background: 'none', border: 'none', padding: 0, font: 'inherit', color: '#7dd3c0', cursor: 'pointer', textAlign: 'inherit' };

// API Helper Functions. credentials: 'include' carries the session
// cookie so accounts work even when the frontend is hosted on a
// different origin than the API.
const api = {
  async get(endpoint) {
    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, { credentials: 'include' });
      if (!response.ok) throw new Error('API request failed');
      return await response.json();
    } catch (error) {
      console.error(`API Error: ${endpoint}`, error);
      return null;
    }
  },

  // Mutating requests throw with the server's error message so forms
  // (signup/login, save buttons) can surface it to the user.
  async send(method, endpoint, body) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method,
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) throw new Error((data && data.error) || `Request failed (${response.status})`);
    return data;
  },
  post(endpoint, body) { return this.send('POST', endpoint, body); },
  del(endpoint) { return this.send('DELETE', endpoint); },

  async getDashboard() {
    return this.get('/dashboard');
  },

  async getClinicalTrials(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.get(`/clinical-trials${query ? '?' + query : ''}`);
  },

  async getResearchPapers(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.get(`/research${query ? '?' + query : ''}`);
  },

  async getCompanies(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.get(`/companies${query ? '?' + query : ''}`);
  },

  async getPeople(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.get(`/people${query ? '?' + query : ''}`);
  },

  async getJobs(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.get(`/jobs${query ? '?' + query : ''}`);
  },

  async getEvents(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.get(`/events${query ? '?' + query : ''}`);
  },

  async getEducation(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.get(`/education${query ? '?' + query : ''}`);
  },

  async search(query) {
    return this.get(`/search?q=${encodeURIComponent(query)}`);
  }
};

// Data Context for sharing API data across components
const DataContext = createContext(null);

// Datasets held in context, the API call that loads each, and the
// change-log entity types that should trigger a refetch of it.
const DATASET_LOADERS = {
  companies: () => api.getCompanies({ limit: 1000 }),
  people: () => api.getPeople({ limit: 2000 }),
  clinicalTrials: () => api.getClinicalTrials({ limit: 3000 }),
  researchPapers: () => api.getResearchPapers({ limit: 2000 }),
  jobs: () => api.getJobs({ limit: 1000 }),
  events: () => api.getEvents({ limit: 500 }),
  education: () => api.getEducation({ limit: 500 })
};
const ENTITY_TO_DATASET = {
  companies: 'companies', people: 'people', clinical_trials: 'clinicalTrials', research_papers: 'researchPapers',
  jobs: 'jobs', events: 'events', educational_resources: 'education'
};
// A cold-start crawl lands thousands of changes in bursts; refetch a
// dataset at most this often so the browser isn't hammered.
const MIN_REFETCH_MS = 30000;

const DataProvider = ({ children }) => {
  const [apiData, setApiData] = useState({
    companies: [],
    people: [],
    clinicalTrials: [],
    researchPapers: [],
    jobs: [],
    events: [],
    education: [],
    stats: null,
    loading: true,
    error: null,
    usingApi: false,
    attempts: 0,
    // Live layer: streamed change events, per-dataset freshness, and a
    // version counter pages watch to refetch their own endpoints.
    liveEvents: [],
    liveTypes: [],
    freshness: [],
    liveVersion: 0,
    lastSync: null,
    liveStatus: 'connecting'
  });

  useEffect(() => {
    let cancelled = false;
    let attempt = 0;
    let source = null;
    let pollTimer = null;
    let refetchTimer = null;
    const pendingKeys = new Set();
    const lastFetchedAt = {};
    let pollCursor = new Date().toISOString();

    const fetchData = async () => {
      try {
        const dashboard = await api.getDashboard();
        if (!dashboard || !dashboard.counts) throw new Error('API unreachable');

        if (cancelled) return true;
        // Counts first: the page has numbers to show while the lists load
        lastFetchedAt.__stats = Date.now();
        setApiData(prev => ({ ...prev, stats: dashboard }));

        const keys = Object.keys(DATASET_LOADERS);
        const results = await Promise.all(keys.map(k => DATASET_LOADERS[k]()));
        if (cancelled) return true;
        const loaded = {};
        keys.forEach((k, i) => { loaded[k] = results[i]?.data || []; lastFetchedAt[k] = Date.now(); });

        setApiData(prev => ({
          ...prev,
          ...loaded,
          loading: false,
          error: null,
          usingApi: true,
          attempts: 0,
          lastSync: new Date().toISOString()
        }));
        return true;
      } catch (error) {
        if (!cancelled) {
          setApiData(prev => ({ ...prev, loading: false, error: error.message, usingApi: false, attempts: prev.attempts + 1 }));
        }
        return false;
      }
    };

    // Refetch only the datasets the new changes touched, plus the
    // dashboard counts ('__stats'), each throttled to MIN_REFETCH_MS.
    const loaderFor = (k) => (k === '__stats' ? api.getDashboard() : DATASET_LOADERS[k]());
    const flushRefetch = async () => {
      refetchTimer = null;
      const now = Date.now();
      const waiting = [...pendingKeys];
      const due = waiting.filter(k => !lastFetchedAt[k] || now - lastFetchedAt[k] >= MIN_REFETCH_MS);
      const deferred = waiting.filter(k => !due.includes(k));
      due.forEach(k => { pendingKeys.delete(k); lastFetchedAt[k] = now; });
      if (deferred.length > 0) {
        const wait = Math.max(1000, ...deferred.map(k => MIN_REFETCH_MS - (now - lastFetchedAt[k])));
        refetchTimer = setTimeout(flushRefetch, wait);
      }
      if (due.length === 0) return;
      const results = await Promise.all(due.map(loaderFor));
      if (cancelled) return;
      setApiData(prev => {
        const next = { ...prev, lastSync: new Date().toISOString() };
        due.forEach((k, i) => {
          const res = results[i];
          if (k === '__stats') { if (res && res.counts) next.stats = res; }
          else if (res && res.data) next[k] = res.data;
        });
        return next;
      });
    };

    const scheduleRefetch = (types) => {
      pendingKeys.add('__stats');
      (types || []).forEach(t => { if (ENTITY_TO_DATASET[t]) pendingKeys.add(ENTITY_TO_DATASET[t]); });
      if (!refetchTimer) refetchTimer = setTimeout(flushRefetch, 2000);
    };

    const applyChanges = (payload) => {
      if (!payload) return;
      const events = payload.events || [];
      if (events.length === 0 && !payload.freshness) return;
      setApiData(prev => {
        const known = new Set(prev.liveEvents.map(e => e.id));
        const fresh = events.filter(e => !known.has(e.id));
        return {
          ...prev,
          liveEvents: [...fresh, ...prev.liveEvents].slice(0, 300),
          liveTypes: payload.types || prev.liveTypes,
          freshness: payload.freshness || prev.freshness,
          liveVersion: events.length > 0 ? prev.liveVersion + 1 : prev.liveVersion,
          lastSync: new Date().toISOString()
        };
      });
      if (events.length > 0) scheduleRefetch(payload.types || events.map(e => e.entityType));
    };

    // Fallback when streaming isn't available (old browsers, proxies
    // that buffer SSE): poll the change log once a minute.
    const startPolling = () => {
      if (pollTimer || cancelled) return;
      setApiData(prev => ({ ...prev, liveStatus: 'polling' }));
      const tick = async () => {
        const res = await api.get(`/changes?since=${encodeURIComponent(pollCursor)}&limit=200`);
        const events = (res && res.data) || [];
        if (events.length > 0) {
          pollCursor = events.reduce((max, e) => (e.detectedAt > max ? e.detectedAt : max), pollCursor);
          const fresh = await api.get('/freshness');
          applyChanges({ events, types: [...new Set(events.map(e => e.entityType))], freshness: fresh && fresh.data });
        }
      };
      pollTimer = setInterval(tick, 60000);
    };

    const startStream = () => {
      if (typeof EventSource === 'undefined') { startPolling(); return; }
      let failures = 0;
      source = new EventSource(`${LIVE_BASE_URL}/live`);
      source.addEventListener('hello', (e) => {
        failures = 0;
        let data = null;
        try { data = JSON.parse(e.data); } catch (err) { /* ignore malformed frame */ }
        if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
        setApiData(prev => ({ ...prev, liveStatus: 'streaming', freshness: (data && data.freshness) || prev.freshness }));
      });
      source.addEventListener('changes', (e) => {
        try { applyChanges(JSON.parse(e.data)); } catch (err) { /* ignore malformed frame */ }
      });
      source.onerror = () => {
        failures += 1;
        // EventSource reconnects on its own; after repeated failures
        // keep data flowing through polling in the meantime.
        if (failures >= 3) startPolling();
      };
    };

    // Keep retrying with backoff until the API answers — the data layer
    // is the product, so there is no static fallback.
    const run = async () => {
      const ok = await fetchData();
      if (!ok && !cancelled) {
        attempt += 1;
        const delay = Math.min(15000, 2000 * attempt);
        setTimeout(run, delay);
      } else if (ok && !cancelled) {
        startStream();
      }
    };
    run();
    // Signed-out visitors receive short previews; reload everything
    // once they sign in (and shrink back on sign-out).
    const onAuth = () => { fetchData(); };
    window.addEventListener('neuly:auth', onAuth);
    return () => {
      cancelled = true;
      window.removeEventListener('neuly:auth', onAuth);
      if (source) source.close();
      if (pollTimer) clearInterval(pollTimer);
      if (refetchTimer) clearTimeout(refetchTimer);
    };
  }, []);

  return React.createElement(DataContext.Provider, { value: apiData }, children);
};

const useApiData = () => useContext(DataContext);

// ============================================================
// Accounts — real signup/login against /api/auth/* with session cookies
// ============================================================
const displayName = (user) => (user && (user.name || (user.email || '').split('@')[0])) || 'there';
const initialOf = (user) => (displayName(user)[0] || 'N').toUpperCase();

const authInputStyle = { width: '100%', padding: '14px 18px', fontSize: '15px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff', outline: 'none', fontFamily: '"DM Sans", sans-serif' };

const AuthModal = ({ mode, setMode, onClose, onAuthed }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const isSignup = mode === 'signup';
  const dialog = useDialog(onClose, mode === 'forgot' ? 'Reset your password' : isSignup ? 'Create your account' : 'Log in');
  const isForgot = mode === 'forgot';

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      if (isForgot) {
        await api.post('/auth/forgot', { email });
        setSent(true);
        setBusy(false);
        return;
      }
      const res = isSignup
        ? await api.post('/auth/signup', { name, email, password })
        : await api.post('/auth/login', { email, password });
      onAuthed(res.user);
    } catch (err) {
      setError(err.message === 'Failed to fetch' ? 'Could not reach the Neuly API — try again in a moment.' : err.message);
      setBusy(false);
    }
  };

  if (isForgot) {
    return (
      <div onClick={onClose} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 300, padding: '24px' }}>
        <div {...dialog} style={{ background: 'linear-gradient(180deg, #1a1f1d 0%, #141918 100%)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '24px', padding: '32px', width: '420px', maxWidth: '100%', animation: 'slideUp 0.25s' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <NeulyLogo height={20} />
            <button onClick={onClose} aria-label="Close" style={{ background: 'transparent', border: 'none', color: '#6b7370', fontSize: '24px', cursor: 'pointer', lineHeight: 1 }}>×</button>
          </div>
          <h2 style={{ fontFamily: '"Fraunces", serif', fontSize: '26px', fontWeight: 600, color: '#fff', margin: '16px 0 6px' }}>Reset your password</h2>
          {sent ? (
            <p style={{ fontSize: '14px', color: '#a0a8a4', lineHeight: 1.6 }}>If <strong style={{ color: '#fff' }}>{email}</strong> has a Neuly account, a reset link is on its way. It works once and expires in an hour.</p>
          ) : (
            <form onSubmit={submit}>
              <p style={{ fontSize: '14px', color: '#6b7370', marginBottom: '20px' }}>Enter your email and we'll send a one-time reset link.</p>
              <div style={{ marginBottom: '18px' }}>
                <input aria-label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" autoComplete="email" style={authInputStyle} />
              </div>
              {error && <div role="alert" style={{ marginBottom: '18px', padding: '12px 16px', fontSize: '13px', color: '#e57373', background: 'rgba(229,115,115,0.1)', border: '1px solid rgba(229,115,115,0.3)', borderRadius: '10px' }}>{error}</div>}
              <button type="submit" disabled={busy} style={{ ...sharedStyles.button, width: '100%', padding: '15px', opacity: busy ? 0.6 : 1 }}>{busy ? 'Sending…' : 'Send reset link'}</button>
            </form>
          )}
          <p style={{ fontSize: '13px', color: '#6b7370', textAlign: 'center', marginTop: '20px' }}>
            <button type="button" onClick={() => { setError(null); setMode('login'); }} style={{ ...textButton, fontWeight: 500 }}>Back to log in</button>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div onClick={onClose} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 300, padding: '24px' }}>
      <div {...dialog} style={{ background: 'linear-gradient(180deg, #1a1f1d 0%, #141918 100%)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '24px', padding: '32px', width: '420px', maxWidth: '100%', animation: 'slideUp 0.25s' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <NeulyLogo height={20} />
          <button onClick={onClose} aria-label="Close" style={{ background: 'transparent', border: 'none', color: '#6b7370', fontSize: '24px', cursor: 'pointer', lineHeight: 1 }}>×</button>
        </div>
        <h2 style={{ fontFamily: '"Fraunces", serif', fontSize: '26px', fontWeight: 600, color: '#fff', margin: '16px 0 6px' }}>{isSignup ? 'Create your free account' : 'Welcome back'}</h2>
        <p style={{ fontSize: '14px', color: '#6b7370', marginBottom: '24px' }}>{isSignup ? 'Track studies, save companies, and get research alerts.' : 'Log in to your Neuly account.'}</p>
        <form onSubmit={submit}>
          {isSignup && (
            <div style={{ marginBottom: '14px' }}>
              <input aria-label="Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" autoComplete="name" style={authInputStyle} />
            </div>
          )}
          <div style={{ marginBottom: '14px' }}>
            <input aria-label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" autoComplete="email" style={authInputStyle} />
          </div>
          <div style={{ marginBottom: isSignup ? '18px' : '8px' }}>
            <input aria-label={isSignup ? 'Password (8+ characters)' : 'Password'} type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={isSignup ? 'Password (8+ characters)' : 'Password'} autoComplete={isSignup ? 'new-password' : 'current-password'} style={authInputStyle} />
          </div>
          {!isSignup && (
            <div style={{ textAlign: 'right', marginBottom: '18px' }}>
              <button type="button" onClick={() => { setError(null); setMode('forgot'); }} style={{ ...textButton, fontSize: '13px', color: '#a0a8a4' }}>Forgot password?</button>
            </div>
          )}
          {error && (
            <div role="alert" style={{ marginBottom: '18px', padding: '12px 16px', fontSize: '13px', color: '#e57373', background: 'rgba(229,115,115,0.1)', border: '1px solid rgba(229,115,115,0.3)', borderRadius: '10px' }}>{error}</div>
          )}
          <button type="submit" disabled={busy} style={{ ...sharedStyles.button, width: '100%', padding: '15px', opacity: busy ? 0.6 : 1 }}>
            {busy ? 'One moment…' : isSignup ? 'Create Free Account' : 'Log In'}
          </button>
        </form>
        {isSignup && <p style={{ fontSize: '12px', color: '#8a938f', textAlign: 'center', marginTop: '14px', lineHeight: 1.5 }}>By creating an account you agree to the <a href="/terms" target="_blank" style={{ color: '#7dd3c0' }}>Terms</a> and <a href="/privacy" target="_blank" style={{ color: '#7dd3c0' }}>Privacy Policy</a>.</p>}
        <p style={{ fontSize: '13px', color: '#6b7370', textAlign: 'center', marginTop: '20px' }}>
          {isSignup ? 'Already have an account? ' : "Don't have an account? "}
          <button type="button" onClick={() => { setError(null); setMode(isSignup ? 'login' : 'signup'); }} style={{ ...textButton, fontWeight: 500 }}>{isSignup ? 'Log in' : 'Sign up free'}</button>
        </p>
      </div>
    </div>
  );
};

// ============================================================
// Saved / followed items — persisted per-user via /api/saves
// ============================================================
const SavesContext = createContext({ items: [], toggle: () => {}, find: () => null, remove: () => {} });
const useSaves = () => useContext(SavesContext);

const SavesProvider = ({ user, requireAuth, children }) => {
  const [items, setItems] = useState([]);

  useEffect(() => {
    let cancelled = false;
    if (!user) { setItems([]); return; }
    api.get('/saves').then(res => { if (!cancelled && res && res.data) setItems(res.data); });
    return () => { cancelled = true; };
  }, [user && user.id]);

  const find = (entityType, entityId, kind = 'save') =>
    items.find(s => s.entityType === entityType && s.entityId === String(entityId) && s.kind === kind) || null;

  const toggle = async (entity, kind = 'save') => {
    if (!user) { requireAuth('signup'); return; }
    const existing = find(entity.entityType, entity.entityId, kind);
    try {
      if (existing) {
        setItems(prev => prev.filter(s => s.id !== existing.id));
        await api.del(`/saves/${existing.id}`);
      } else {
        const res = await api.post('/saves', { ...entity, entityId: String(entity.entityId), kind });
        setItems(prev => [res.data, ...prev.filter(s => s.id !== res.data.id)]);
      }
    } catch (err) {
      console.error('Save failed', err);
      const fresh = await api.get('/saves');
      if (fresh && fresh.data) setItems(fresh.data);
    }
  };

  const remove = async (id) => {
    setItems(prev => prev.filter(s => s.id !== id));
    try { await api.del(`/saves/${id}`); } catch (err) { console.error('Remove failed', err); }
  };

  return React.createElement(SavesContext.Provider, { value: { items, toggle, find, remove } }, children);
};

// One button for every Save/Follow surface: outline when inactive,
// filled when active. Signed-out clicks open the signup modal.
const SaveButton = ({ entityType, entityId, entityTitle, kind = 'save', style }) => {
  const { toggle, find } = useSaves();
  const active = Boolean(find(entityType, entityId, kind));
  const label = kind === 'follow' ? (active ? 'Following' : 'Follow') : (active ? 'Saved ✓' : 'Save');
  return (
    <button onClick={() => toggle({ entityType, entityId, entityTitle }, kind)} style={{ ...(active ? sharedStyles.button : sharedStyles.buttonOutline), ...style }}>
      {label}
    </button>
  );
};
