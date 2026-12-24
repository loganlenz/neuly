// Lightweight toasts: notify('Saved') from anywhere
const notify = (message, tone = 'ok') => window.dispatchEvent(new CustomEvent('neuly:toast', { detail: { message, tone, id: Date.now() + Math.random() } }));
const ToastHost = () => {
  const [toasts, setToasts] = useState([]);
  useEffect(() => {
    const onToast = (e) => {
      setToasts(prev => [...prev, e.detail]);
      setTimeout(() => setToasts(prev => prev.filter(t => t.id !== e.detail.id)), 4200);
    };
    window.addEventListener('neuly:toast', onToast);
    return () => window.removeEventListener('neuly:toast', onToast);
  }, []);
  if (toasts.length === 0) return null;
  return (
    <div style={{ position: 'fixed', top: '84px', right: '20px', zIndex: 400, display: 'flex', flexDirection: 'column', gap: '8px', maxWidth: '360px' }}>
      {toasts.map(t => (
        <div key={t.id} style={{ padding: '12px 16px', borderRadius: '12px', fontSize: '14px', animation: 'slideUp 0.2s', background: t.tone === 'error' ? 'rgba(229,115,115,0.15)' : 'rgba(125,211,192,0.15)', border: `1px solid ${t.tone === 'error' ? 'rgba(229,115,115,0.4)' : 'rgba(125,211,192,0.4)'}`, color: t.tone === 'error' ? '#e57373' : '#7dd3c0', backdropFilter: 'blur(12px)' }}>{t.message}</div>
      ))}
    </div>
  );
};

// Fetch helper that surfaces server errors (api.get swallows them)
const useFetch = (endpoint, deps = []) => {
  const [state, setState] = useState({ data: null, error: null, loading: Boolean(endpoint) });
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!endpoint) { setState({ data: null, error: null, loading: false }); return; }
    let cancelled = false;
    setState(prev => ({ ...prev, loading: true }));
    api.send('GET', endpoint)
      .then(data => { if (!cancelled) setState({ data, error: null, loading: false }); })
      .catch(err => { if (!cancelled) setState({ data: null, error: err.message, loading: false }); });
    return () => { cancelled = true; };
  }, [endpoint, version, ...deps]);
  return { ...state, reload: () => setVersion(v => v + 1) };
};

const PLAN_COLORS = { free: '#a0a8a4', pro: '#7dd3c0', enterprise: '#f0b775' };
const PlanBadge = ({ plan, style }) => (
  <span style={{ padding: '4px 10px', fontSize: '11px', fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', borderRadius: '6px', background: `${PLAN_COLORS[plan] || '#a0a8a4'}20`, color: PLAN_COLORS[plan] || '#a0a8a4', ...style }}>{plan || 'free'}</span>
);

const fieldStyle = { width: '100%', padding: '12px 14px', fontSize: '14px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#fff', outline: 'none', fontFamily: '"DM Sans", sans-serif' };
const smallButton = { ...sharedStyles.button, padding: '10px 18px', fontSize: '13px', borderRadius: '10px' };
const smallOutline = { ...sharedStyles.buttonOutline, padding: '10px 18px', fontSize: '13px', borderRadius: '10px' };
const dangerOutline = { ...smallOutline, color: '#e57373', border: '1px solid rgba(229,115,115,0.4)' };
const labelStyle = { display: 'block', fontSize: '12px', color: '#6b7370', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' };
const pageShell = (isMobile) => ({ position: 'relative', zIndex: 1, paddingTop: '100px', minHeight: '100vh' });
const pageInner = (isMobile) => ({ padding: isMobile ? '20px 16px' : '40px', maxWidth: '1280px', margin: '0 auto' });

// Dataset display helpers (which fields to show per table)
const ENTITY_TYPE_LABELS = { clinical_trials: 'Clinical trials', research_papers: 'Research papers', companies: 'Companies', people: 'People', jobs: 'Jobs', events: 'Events', educational_resources: 'Courses', legislation: 'Legislation', funding_events: 'Funding', grants: 'Grants', care_providers: 'Care providers', news: 'News', market_quotes: 'Quotes' };
const rowTitle = (r) => r.title || r.name || r.companyName || (r.ticker ? `${r.ticker} (${r.companyName})` : r.id);
const rowMeta = (type, r) => {
  switch (type) {
    case 'clinical_trials': return [r.nctId, r.phase, r.status, r.studyType === 'OBSERVATIONAL' ? 'Observational' : null, r.sponsor].filter(Boolean).join(' · ');
    case 'research_papers': return [r.journal, r.year, (r.publicationType || []).includes('Preprint') ? 'Preprint' : null].filter(Boolean).join(' · ');
    case 'companies': return [r.type, r.stage, r.ticker ? `$${r.ticker}` : null, r.headquarters && r.headquarters.country].filter(Boolean).join(' · ');
    case 'people': return [r.title, r.organization].filter(Boolean).join(' · ');
    case 'jobs': return [r.company, fmtLocation(r.location)].filter(Boolean).join(' · ');
    case 'events': return [r.startDate, r.format, r.organizer].filter(Boolean).join(' · ');
    case 'legislation': return [r.jurisdiction, r.billNumber, r.status, r.lastActionDate].filter(Boolean).join(' · ');
    case 'funding_events': return [r.formType, r.filedAt, r.totalAmountSold ? `$${Number(r.totalAmountSold).toLocaleString()} sold` : null].filter(Boolean).join(' · ');
    case 'grants': return [r.organization, r.fiscalYear, r.awardAmount ? `$${Number(r.awardAmount).toLocaleString()}` : null].filter(Boolean).join(' · ');
    case 'care_providers': return [r.type, fmtLocation(r.location), r.verified ? 'Verified' : null].filter(Boolean).join(' · ');
    case 'news': return [r.publisher, (r.publishedAt || '').slice(0, 10), r.category].filter(Boolean).join(' · ');
    case 'market_quotes': return [r.price != null ? r.price.toFixed(2) : null, r.changePercent != null ? `${r.changePercent > 0 ? '+' : ''}${r.changePercent.toFixed(2)}%` : null].filter(Boolean).join(' · ');
    default: return '';
  }
};
const rowUrl = (r) => r.url || r.website || r.sourceUrl || r.applicationUrl || r.registrationUrl;

const EntityRows = ({ type, rows, limit = 25 }) => (
  <div style={{ display: 'flex', flexDirection: 'column' }}>
    {rows.slice(0, limit).map((r, i) => {
      const url = rowUrl(r);
      return (
        <div key={r.id || i} style={{ padding: '12px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
          <div style={{ fontSize: '14px', color: '#fff', fontWeight: 500, lineHeight: 1.4 }}>
            {url ? <a href={url} target="_blank" rel="noopener" style={{ color: '#fff', textDecoration: 'none' }}>{rowTitle(r)}</a> : rowTitle(r)}
          </div>
          <div style={{ fontSize: '12px', color: '#6b7370', marginTop: '3px' }}>{rowMeta(type, r)}</div>
        </div>
      );
    })}
    {rows.length > limit && <div style={{ fontSize: '12px', color: '#6b7370', padding: '10px 0' }}>…and {rows.length - limit} more (export to see everything)</div>}
  </div>
);

// ---- Datasets context: the user's datasets + "add to dataset" everywhere
const DatasetsContext = createContext({ datasets: [], limits: null, reload: () => {}, create: async () => null, addItem: async () => null });
const useDatasets = () => useContext(DatasetsContext);
const DatasetsProvider = ({ user, children }) => {
  const [datasets, setDatasets] = useState([]);
  const [limits, setLimits] = useState(null);
  const reload = async () => {
    if (!user) { setDatasets([]); setLimits(null); return; }
    try {
      const res = await api.send('GET', '/datasets');
      setDatasets(res.data || []);
      setLimits(res.limits || null);
    } catch (err) { /* account features may be unavailable */ }
  };
  useEffect(() => { reload(); }, [user && user.id, user && user.plan]);
  const create = async (name, description) => {
    const res = await api.post('/datasets', { name, description });
    setDatasets(prev => [res.data, ...prev]);
    return res.data;
  };
  const addItem = async (datasetId, entity) => {
    const res = await api.post(`/datasets/${datasetId}/items`, entity);
    setDatasets(prev => prev.map(d => d.id === datasetId ? { ...d, itemCount: (d.itemCount || 0) + 1 } : d));
    return res.data;
  };
  return React.createElement(DatasetsContext.Provider, { value: { datasets, limits, reload, create, addItem } }, children);
};

// "+ Dataset" button: pick an existing dataset or create one inline
const AddToDatasetButton = ({ entityType, entityId, entityTitle, style, compact }) => {
  const { datasets, create, addItem } = useDatasets();
  const { requireAuth, user } = useContext(AuthActionsContext);
  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [busy, setBusy] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  const add = async (datasetId) => {
    setBusy(true);
    try {
      await addItem(datasetId, { entityType, entityId: String(entityId), entityTitle });
      notify(`Added to dataset`);
      setOpen(false);
    } catch (err) { notify(err.message, 'error'); }
    setBusy(false);
  };
  const createAndAdd = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setBusy(true);
    try {
      const ds = await create(newName.trim());
      await addItem(ds.id, { entityType, entityId: String(entityId), entityTitle });
      notify(`Created "${ds.name}" and added`);
      setNewName('');
      setOpen(false);
    } catch (err) { notify(err.message, 'error'); }
    setBusy(false);
  };

  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-block' }}>
      <button onClick={() => { if (!user) { requireAuth('signup'); return; } setOpen(!open); }} style={{ ...sharedStyles.buttonOutline, ...style }} title="Add to one of your datasets">{compact ? '+ Dataset' : '+ Add to Dataset'}</button>
      {open && (
        <div style={{ position: 'absolute', top: '100%', right: 0, marginTop: '8px', width: '280px', background: 'rgba(20,25,23,0.98)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', padding: '10px', zIndex: 50, animation: 'slideUp 0.15s', textAlign: 'left' }}>
          <div style={{ fontSize: '11px', color: '#6b7370', textTransform: 'uppercase', letterSpacing: '0.5px', padding: '4px 8px 8px' }}>Add to dataset</div>
          {datasets.length === 0 && <div style={{ fontSize: '13px', color: '#a0a8a4', padding: '4px 8px 10px' }}>You have no datasets yet — create one below.</div>}
          <div style={{ maxHeight: '180px', overflowY: 'auto' }}>
            {datasets.map(d => (
              <div key={d.id} {...pressable(() => !busy && add(d.id))} style={{ padding: '9px 8px', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', color: '#e8ebe9', display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.name}</span>
                <span style={{ color: '#6b7370', fontSize: '12px', flexShrink: 0, marginLeft: '8px' }}>{d.itemCount || 0}</span>
              </div>
            ))}
          </div>
          <form onSubmit={createAndAdd} style={{ display: 'flex', gap: '6px', marginTop: '8px', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '10px' }}>
            <input aria-label="New dataset name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="New dataset name" style={{ ...fieldStyle, padding: '9px 10px', fontSize: '13px' }} />
            <button type="submit" disabled={busy} style={{ ...smallButton, padding: '9px 12px', whiteSpace: 'nowrap' }}>Create</button>
          </form>
        </div>
      )}
    </div>
  );
};

// Auth actions reachable from deep components (Add to Dataset, gated CTAs)
const AuthActionsContext = createContext({ user: null, requireAuth: () => {}, setUser: () => {} });

// ============================================================
// PRICING
// ============================================================
const PricingPage = ({ user, openAuth, setCurrentPage }) => {
  const isMobile = useIsMobile();
  const { data } = useFetch('/billing/plans');
  const [busy, setBusy] = useState(null);
  const plans = (data && data.data) || [];
  const billingEnabled = data && data.billingEnabled;

  const choose = async (plan) => {
    if (plan.id === 'free') { if (!user) openAuth('signup'); else setCurrentPage('dashboard'); return; }
    if (!user) { openAuth('signup'); return; }
    if (user.plan === plan.id) { setCurrentPage('account'); return; }
    if (!billingEnabled || !plan.stripeConfigured) {
      window.location.href = `mailto:hello@neuly.com?subject=Neuly ${plan.name} plan&body=Hi — I'd like to upgrade ${user.email} to the ${plan.name} plan.`;
      return;
    }
    setBusy(plan.id);
    try {
      const res = await api.post('/billing/checkout', { plan: plan.id });
      window.location.href = res.url;
    } catch (err) { notify(err.message, 'error'); setBusy(null); }
  };

  return (
    <div style={pageShell(isMobile)}>
      <div style={pageInner(isMobile)}>
        <div style={{ textAlign: 'center', marginBottom: '48px' }}>
          <h1 style={{ fontFamily: '"Fraunces", serif', fontSize: isMobile ? '34px' : '46px', fontWeight: 600, color: '#fff', marginBottom: '14px' }}>The data layer for psychedelic medicine</h1>
          <p style={{ fontSize: isMobile ? '15px' : '18px', color: '#a0a8a4', maxWidth: '680px', margin: '0 auto', lineHeight: 1.6 }}>Every trial, paper, company, executive, bill, filing and headline — refreshed continuously. Free to explore, priced for the professionals who build on it.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)', gap: '24px', alignItems: 'stretch' }}>
          {plans.map(plan => {
            const current = user && user.plan === plan.id;
            const highlight = plan.id === 'pro';
            return (
              <div key={plan.id} style={{ ...sharedStyles.card, padding: '32px', display: 'flex', flexDirection: 'column', border: highlight ? '1px solid rgba(125,211,192,0.5)' : sharedStyles.card.border, background: highlight ? 'linear-gradient(180deg, rgba(125,211,192,0.08), rgba(255,255,255,0.02))' : sharedStyles.card.background, position: 'relative' }}>
                {highlight && <div style={{ position: 'absolute', top: '-12px', left: '50%', transform: 'translateX(-50%)', background: '#7dd3c0', color: '#0a0f0d', fontSize: '11px', fontWeight: 700, padding: '4px 12px', borderRadius: '12px', letterSpacing: '0.5px' }}>MOST POPULAR</div>}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h2 style={{ fontFamily: '"Fraunces", serif', fontSize: '26px', color: '#fff' }}>{plan.name}</h2>
                  {current && <span style={{ fontSize: '11px', color: '#7dd3c0', fontWeight: 600 }}>CURRENT PLAN</span>}
                </div>
                <p style={{ fontSize: '14px', color: '#6b7370', margin: '6px 0 20px' }}>{plan.tagline}</p>
                <div style={{ marginBottom: '24px' }}>
                  <span style={{ fontFamily: '"Fraunces", serif', fontSize: '42px', fontWeight: 600, color: '#fff' }}>{plan.priceMonthly === 0 ? '$0' : `$${plan.priceMonthly}`}</span>
                  <span style={{ fontSize: '14px', color: '#6b7370' }}> / month{plan.id === 'enterprise' ? ' · per team' : ''}</span>
                </div>
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '28px', flex: 1 }}>
                  {plan.features.map((f, i) => (
                    <li key={i} style={{ display: 'flex', gap: '10px', fontSize: '14px', color: '#a0a8a4', lineHeight: 1.5 }}><span style={{ color: PLAN_COLORS[plan.id] }}>✓</span>{f}</li>
                  ))}
                </ul>
                <button onClick={() => choose(plan)} disabled={busy === plan.id} style={{ ...(highlight || current ? sharedStyles.button : sharedStyles.buttonOutline), width: '100%', opacity: busy === plan.id ? 0.6 : 1 }}>
                  {current ? 'Manage plan' : plan.id === 'free' ? (user ? 'Included' : 'Start free') : !billingEnabled || !plan.stripeConfigured ? `Contact us for ${plan.name}` : busy === plan.id ? 'Opening checkout…' : `Upgrade to ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>

        <div style={{ ...sharedStyles.card, marginTop: '40px', display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr 1fr', gap: '24px' }}>
          {[
            ['What is a dataset?', 'A named collection you build: hand-pick trials, companies or people, or attach saved queries ("all Phase 3 psilocybin trials") that stay current as our crawlers land new rows. Export it, share it, or pull it through the API.'],
            ['What does the API cover?', 'Every table on the site with the same filters, a change feed for keeping your warehouse in sync, a readout calendar, and — on Enterprise — bulk downloads of entire tables. See the docs at /docs.'],
            ['Where does the data come from?', 'ClinicalTrials.gov, PubMed and Europe PMC, preprint servers, OpenAlex, SEC EDGAR (filings, Form D, Forms 3/4/5), NIH RePORTER, LegiScan, the Federal Register, state regulators, company job boards and news feeds. Every record carries its source.']
          ].map(([q, a]) => (
            <div key={q}><h4 style={{ fontSize: '15px', color: '#fff', marginBottom: '8px' }}>{q}</h4><p style={{ fontSize: '14px', color: '#a0a8a4', lineHeight: 1.6 }}>{a}</p></div>
          ))}
        </div>
        <p style={{ textAlign: 'center', fontSize: '13px', color: '#6b7370', marginTop: '24px' }}>Developers: read the <a href="/docs" style={{ color: '#7dd3c0' }}>API documentation</a>. Enterprise and data-licensing questions: <a href="mailto:hello@neuly.com" style={{ color: '#7dd3c0' }}>hello@neuly.com</a>.</p>
      </div>
    </div>
  );
};

// ============================================================
// ACCOUNT
// ============================================================
const AccountPage = ({ user, setUser, setCurrentPage, signOut }) => {
  const isMobile = useIsMobile();
  const [tab, setTab] = useState(() => (new URLSearchParams(window.location.search).get('tab') || 'profile'));
  useEffect(() => {
    const upgraded = new URLSearchParams(window.location.search).get('upgraded');
    if (upgraded) {
      notify(`Welcome to Neuly ${upgraded.charAt(0).toUpperCase() + upgraded.slice(1)} — your plan is now active.`);
      api.send('GET', '/auth/me').then(res => setUser(res.user)).catch(() => undefined);
      window.history.replaceState({}, '', '/account?tab=billing');
      setTab('billing');
    }
  }, []);
  const TABS = [['profile', 'Profile'], ['billing', 'Plan & Billing'], ['api', 'API Keys'], ['alerts', 'Alerts'], ['security', 'Security']];
  return (
    <div style={pageShell(isMobile)}>
      <div style={pageInner(isMobile)}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '32px' }}>
          <div>
            <h1 style={{ fontFamily: '"Fraunces", serif', fontSize: isMobile ? '30px' : '38px', fontWeight: 600, color: '#fff' }}>Account</h1>
            <p style={{ fontSize: '14px', color: '#6b7370', marginTop: '4px' }}>{user.email} · <PlanBadge plan={user.plan} /> {user.role === 'admin' && <span style={{ marginLeft: '6px', color: '#f0b775', fontSize: '12px', fontWeight: 600 }}>ADMIN</span>}</p>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            {user.role === 'admin' && <button onClick={() => setCurrentPage('recruiting-console')} style={smallOutline}>Recruiting console</button>}
            {user.role === 'admin' && <button onClick={() => setCurrentPage('admin')} style={smallOutline}>Admin console</button>}
            <button onClick={() => setCurrentPage('datasets')} style={smallOutline}>My datasets</button>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', marginBottom: '28px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          {TABS.map(([key, label]) => (
            <button key={key} onClick={() => setTab(key)} style={{ flexShrink: 0, padding: '12px 18px', background: 'transparent', border: 'none', borderBottom: tab === key ? '2px solid #7dd3c0' : '2px solid transparent', color: tab === key ? '#7dd3c0' : '#a0a8a4', fontSize: '14px', fontWeight: 600, cursor: 'pointer', marginBottom: '-1px' }}>{label}</button>
          ))}
        </div>
        {tab === 'profile' && <ProfileTabWithRequests user={user} setUser={setUser} />}
        {tab === 'billing' && <BillingTab user={user} setCurrentPage={setCurrentPage} />}
        {tab === 'api' && <ApiKeysTab user={user} setCurrentPage={setCurrentPage} />}
        {tab === 'alerts' && <AlertsTab user={user} setCurrentPage={setCurrentPage} />}
        {tab === 'security' && <SecurityTab user={user} signOut={signOut} />}
      </div>
    </div>
  );
};

const ProfileTab = ({ user, setUser }) => {
  const [name, setName] = useState(user.name || '');
  const [organization, setOrganization] = useState(user.organization || '');
  const [newsletter, setNewsletter] = useState(user.newsletterOptIn !== false);
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api.send('PATCH', '/auth/me', { name, organization, newsletterOptIn: newsletter });
      setUser(res.user);
      notify('Profile saved');
    } catch (err) { notify(err.message, 'error'); }
    setBusy(false);
  };
  return (
    <form onSubmit={save} style={{ ...sharedStyles.card, maxWidth: '560px' }}>
      <div style={{ marginBottom: '16px' }}><label htmlFor="account-name" style={labelStyle}>Name</label><input id="account-name" value={name} onChange={(e) => setName(e.target.value)} style={fieldStyle} /></div>
      <div style={{ marginBottom: '16px' }}><label htmlFor="account-org" style={labelStyle}>Organization</label><input id="account-org" value={organization} onChange={(e) => setOrganization(e.target.value)} placeholder="Company, fund, clinic or university" style={fieldStyle} /></div>
      <div style={{ marginBottom: '16px' }}><label htmlFor="account-email" style={labelStyle}>Email</label><input id="account-email" value={user.email} disabled style={{ ...fieldStyle, color: '#6b7370' }} /></div>
      <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', color: '#a0a8a4', marginBottom: '24px', cursor: 'pointer' }}>
        <input type="checkbox" checked={newsletter} onChange={(e) => setNewsletter(e.target.checked)} /> Send me the weekly Neuly digest (what changed across trials, policy, funding and research)
      </label>
      <button type="submit" disabled={busy} style={smallButton}>{busy ? 'Saving…' : 'Save changes'}</button>
    </form>
  );
};
const ProfileTabWithRequests = ({ user, setUser }) => (<><ProfileTab user={user} setUser={setUser} /><MyRequests /></>);

const BillingTab = ({ user, setCurrentPage }) => {
  const { data } = useFetch('/billing/plans');
  const [busy, setBusy] = useState(false);
  const plan = ((data && data.data) || []).find(p => p.id === user.plan);
  const openPortal = async () => {
    setBusy(true);
    try { const res = await api.post('/billing/portal'); window.location.href = res.url; }
    catch (err) { notify(err.message, 'error'); setBusy(false); }
  };
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
      <div style={sharedStyles.card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h3 style={{ fontSize: '18px', color: '#fff' }}>Current plan</h3><PlanBadge plan={user.plan} />
        </div>
        {plan && <p style={{ fontSize: '14px', color: '#a0a8a4', marginBottom: '16px' }}>{plan.tagline} · {plan.priceMonthly === 0 ? 'Free' : `$${plan.priceMonthly}/month`}</p>}
        {user.planStatus === 'past_due' && <p style={{ fontSize: '13px', color: '#f0b775', marginBottom: '12px' }}>Your last payment failed — update your card in the billing portal to keep Pro features.</p>}
        <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
          {(plan ? plan.features : []).map((f, i) => <li key={i} style={{ fontSize: '13px', color: '#a0a8a4' }}>✓ {f}</li>)}
        </ul>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {user.plan === 'free' ? <button onClick={() => setCurrentPage('pricing')} style={smallButton}>Upgrade</button> : <button onClick={openPortal} disabled={busy} style={smallButton}>{busy ? 'Opening…' : 'Manage billing'}</button>}
          <button onClick={() => setCurrentPage('pricing')} style={smallOutline}>Compare plans</button>
        </div>
      </div>
      <div style={sharedStyles.card}>
        <h3 style={{ fontSize: '18px', color: '#fff', marginBottom: '12px' }}>What your plan unlocks</h3>
        {plan ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            {[
              ['Datasets', plan.maxDatasets === null ? 'Unlimited' : plan.maxDatasets],
              ['Items per dataset', plan.maxDatasetItems === null ? 'Unlimited' : plan.maxDatasetItems],
              ['Alerts', plan.maxAlerts === null ? 'Unlimited' : plan.maxAlerts],
              ['Change history', plan.changesWindowDays === null ? 'Full' : `${plan.changesWindowDays} days`],
              ['API requests / day', plan.apiDailyQuota ? plan.apiDailyQuota.toLocaleString() : 'No API'],
              ['Exports', plan.exports ? 'CSV & JSON' : 'Pro+'],
              ['Bulk downloads', plan.bulkDownloads ? 'Every table' : 'Enterprise'],
              ['Share links', plan.sharing ? 'Yes' : 'Pro+']
            ].map(([k, v]) => (
              <div key={k} style={{ padding: '12px', background: 'rgba(255,255,255,0.02)', borderRadius: '10px' }}><div style={{ fontSize: '11px', color: '#6b7370', textTransform: 'uppercase' }}>{k}</div><div style={{ fontSize: '15px', color: '#fff', fontWeight: 600, marginTop: '2px' }}>{v}</div></div>
            ))}
          </div>
        ) : <p style={{ fontSize: '14px', color: '#6b7370' }}>Loading…</p>}
      </div>
    </div>
  );
};

const ApiKeysTab = ({ user, setCurrentPage }) => {
  const keys = useFetch('/keys');
  const usage = useFetch('/keys/usage');
  const [label, setLabel] = useState('');
  const [created, setCreated] = useState(null);
  const [busy, setBusy] = useState(false);
  const hasApi = keys.data && keys.data.quota && keys.data.quota.apiAccess;
  const createKey = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api.post('/keys', { label });
      setCreated(res);
      setLabel('');
      keys.reload();
      notify('API key created — copy it now, it is shown once');
    } catch (err) { notify(err.message, 'error'); }
    setBusy(false);
  };
  const revoke = async (id) => {
    if (!window.confirm('Revoke this key? Requests using it will fail immediately.')) return;
    try { await api.del(`/keys/${id}`); keys.reload(); notify('Key revoked'); } catch (err) { notify(err.message, 'error'); }
  };
  const rows = (keys.data && keys.data.data) || [];
  const daily = (usage.data && usage.data.daily) || [];
  const maxDay = Math.max(1, ...daily.map(d => d.requests));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={sharedStyles.card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
          <div>
            <h3 style={{ fontSize: '18px', color: '#fff' }}>REST API</h3>
            <p style={{ fontSize: '14px', color: '#a0a8a4', marginTop: '4px' }}>Base URL <code style={{ color: '#7dd3c0' }}>{window.location.origin}/api/v1</code> · <a href="/docs" target="_blank" rel="noopener" style={{ color: '#7dd3c0' }}>Documentation</a> · <a href="/api/openapi.json" target="_blank" rel="noopener" style={{ color: '#7dd3c0' }}>OpenAPI spec</a></p>
          </div>
          {usage.data && <div style={{ textAlign: 'right' }}><div style={{ fontSize: '12px', color: '#6b7370' }}>Today</div><div style={{ fontFamily: '"Fraunces", serif', fontSize: '24px', color: '#fff' }}>{usage.data.today.requests.toLocaleString()} <span style={{ fontSize: '13px', color: '#6b7370' }}>/ {usage.data.quota.daily.toLocaleString()}</span></div></div>}
        </div>
        {!hasApi && keys.data && (
          <div style={{ padding: '16px', background: 'rgba(240,183,117,0.08)', border: '1px solid rgba(240,183,117,0.3)', borderRadius: '12px', fontSize: '14px', color: '#f0b775', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <span>API access is included in Pro (2,000 requests/day) and Enterprise (100,000/day + bulk downloads).</span>
            <button onClick={() => setCurrentPage('pricing')} style={smallButton}>See plans</button>
          </div>
        )}
        {hasApi && (
          <form onSubmit={createKey} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <input aria-label="Key label (e.g. warehouse sync)" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Key label (e.g. warehouse sync)" style={{ ...fieldStyle, flex: 1, minWidth: '220px' }} />
            <button type="submit" disabled={busy} style={smallButton}>{busy ? 'Creating…' : 'Create API key'}</button>
          </form>
        )}
        {created && (
          <div style={{ marginTop: '16px', padding: '16px', background: 'rgba(125,211,192,0.08)', border: '1px solid rgba(125,211,192,0.3)', borderRadius: '12px' }}>
            <div style={{ fontSize: '13px', color: '#7dd3c0', marginBottom: '8px' }}>Your new key — copy it now. For security it will not be shown again.</div>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
              <code style={{ fontSize: '13px', color: '#fff', background: 'rgba(0,0,0,0.3)', padding: '8px 12px', borderRadius: '8px', wordBreak: 'break-all' }}>{created.key}</code>
              <button onClick={() => { navigator.clipboard && navigator.clipboard.writeText(created.key); notify('Copied'); }} style={smallOutline}>Copy</button>
            </div>
            <pre style={{ marginTop: '12px', fontSize: '12px', color: '#a0a8a4', whiteSpace: 'pre-wrap' }}>{`curl "${window.location.origin}/api/v1/clinical-trials?substance=Psilocybin&limit=5" \\\n  -H "Authorization: Bearer ${created.key}"`}</pre>
          </div>
        )}
      </div>
      {rows.length > 0 && (
        <div style={sharedStyles.card}>
          <h3 style={{ fontSize: '16px', color: '#fff', marginBottom: '12px' }}>Your keys</h3>
          {rows.map(k => (
            <div key={k.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid rgba(255,255,255,0.05)', gap: '12px', flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: '14px', color: k.revokedAt ? '#6b7370' : '#fff', textDecoration: k.revokedAt ? 'line-through' : 'none' }}>{k.label || 'Untitled key'} <span style={{ fontSize: '12px', color: '#6b7370' }}>· {k.id.slice(0, 12)}…</span></div>
                <div style={{ fontSize: '12px', color: '#6b7370' }}>Created {timeAgo(k.createdAt)} · {k.lastUsedAt ? `last used ${timeAgo(k.lastUsedAt)}` : 'never used'} · {k.requestsToday} today · {k.requests30d} in 30 days</div>
              </div>
              {!k.revokedAt && <button onClick={() => revoke(k.id)} style={dangerOutline}>Revoke</button>}
            </div>
          ))}
        </div>
      )}
      {daily.length > 0 && (
        <div style={sharedStyles.card}>
          <h3 style={{ fontSize: '16px', color: '#fff', marginBottom: '12px' }}>Requests — last 30 days</h3>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '4px', height: '80px' }}>
            {daily.map(d => <div key={d.day} title={`${d.day}: ${d.requests}`} style={{ flex: 1, background: '#7dd3c0', opacity: 0.8, borderRadius: '3px 3px 0 0', height: `${Math.max(3, (d.requests / maxDay) * 100)}%` }} />)}
          </div>
        </div>
      )}
    </div>
  );
};

const ALERT_TYPES = [['', 'Everything'], ['clinical_trials', 'Clinical trials'], ['research_papers', 'Research papers'], ['companies', 'Companies'], ['people', 'People'], ['legislation', 'Legislation'], ['funding_events', 'Funding'], ['grants', 'Grants'], ['jobs', 'Jobs'], ['news', 'News & filings'], ['market_quotes', 'Stock moves'], ['care_providers', 'Care providers']];
const AlertsTab = ({ user, setCurrentPage }) => {
  const alerts = useFetch('/alerts');
  const [entityType, setEntityType] = useState('');
  const [keyword, setKeyword] = useState('');
  const [busy, setBusy] = useState(false);
  const create = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { await api.post('/alerts', { entityType: entityType || null, keyword }); setKeyword(''); alerts.reload(); notify('Alert saved — you will be emailed hourly when matching changes land'); }
    catch (err) { notify(err.message, 'error'); }
    setBusy(false);
  };
  const remove = async (id) => { try { await api.del(`/alerts/${id}`); alerts.reload(); } catch (err) { notify(err.message, 'error'); } };
  const rows = (alerts.data && alerts.data.data) || [];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <form onSubmit={create} style={sharedStyles.card}>
        <h3 style={{ fontSize: '18px', color: '#fff', marginBottom: '6px' }}>Email alerts</h3>
        <p style={{ fontSize: '14px', color: '#a0a8a4', marginBottom: '16px' }}>Every crawl is diffed against the last. Pick a dataset and an optional keyword and we email you the matching changes each hour — new trials, status changes, filings, bills, funding rounds, stock moves.{user.plan === 'free' ? ' Free includes 1 alert; Pro is unlimited.' : ''}</p>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <select aria-label="Record type" value={entityType} onChange={(e) => setEntityType(e.target.value)} style={{ ...fieldStyle, width: 'auto', minWidth: '180px' }}>{ALERT_TYPES.map(([v, l]) => <option key={v} value={v} style={{ background: '#1a1f1d' }}>{l}</option>)}</select>
          <input aria-label="Keyword (optional): COMPASS, psilocybin, Oregon…" value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Keyword (optional): COMPASS, psilocybin, Oregon…" style={{ ...fieldStyle, flex: 1, minWidth: '220px' }} />
          <button type="submit" disabled={busy} style={smallButton}>{busy ? 'Saving…' : 'Add alert'}</button>
        </div>
      </form>
      <div style={sharedStyles.card}>
        <h3 style={{ fontSize: '16px', color: '#fff', marginBottom: '12px' }}>Active alerts ({rows.length})</h3>
        {rows.length === 0 && <p style={{ fontSize: '14px', color: '#6b7370' }}>No alerts yet.</p>}
        {rows.map(a => (
          <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
            <div><div style={{ fontSize: '14px', color: '#fff' }}>{(ALERT_TYPES.find(([v]) => v === (a.entity_type || '')) || [])[1] || a.entity_type}{a.keyword ? ` · “${a.keyword}”` : ''}</div><div style={{ fontSize: '12px', color: '#6b7370' }}>Last notified {timeAgo(a.last_notified_at)}</div></div>
            <button onClick={() => remove(a.id)} style={dangerOutline}>Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
};

const SecurityTab = ({ user, signOut }) => {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [busy, setBusy] = useState(false);
  const change = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { await api.post('/auth/password', { currentPassword: current, newPassword: next }); setCurrent(''); setNext(''); notify('Password updated'); }
    catch (err) { notify(err.message, 'error'); }
    setBusy(false);
  };
  const deleteAccount = async () => {
    if (!confirmPw) { notify('Enter your password to confirm', 'error'); return; }
    if (!window.confirm('Delete your account and all datasets, alerts and API keys? This cannot be undone.')) return;
    try { await api.send('DELETE', '/auth/me', { password: confirmPw }); notify('Account deleted'); signOut(); }
    catch (err) { notify(err.message, 'error'); }
  };
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
      <form onSubmit={change} style={sharedStyles.card}>
        <h3 style={{ fontSize: '18px', color: '#fff', marginBottom: '16px' }}>Change password</h3>
        <div style={{ marginBottom: '12px' }}><input aria-label="Current password" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} placeholder="Current password" autoComplete="current-password" style={fieldStyle} /></div>
        <div style={{ marginBottom: '16px' }}><input aria-label="New password (8+ characters)" type="password" value={next} onChange={(e) => setNext(e.target.value)} placeholder="New password (8+ characters)" minLength={8} autoComplete="new-password" style={fieldStyle} /></div>
        <button type="submit" disabled={busy} style={smallButton}>{busy ? 'Updating…' : 'Update password'}</button>
      </form>
      <div style={{ ...sharedStyles.card, border: '1px solid rgba(229,115,115,0.25)' }}>
        <h3 style={{ fontSize: '18px', color: '#fff', marginBottom: '6px' }}>Delete account</h3>
        <p style={{ fontSize: '13px', color: '#a0a8a4', marginBottom: '16px' }}>Removes your profile, datasets, alerts, saved items and API keys. Active subscriptions should be cancelled in the billing portal first.</p>
        <div style={{ marginBottom: '12px' }}><input aria-label="Confirm with your password" type="password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} placeholder="Confirm with your password" style={fieldStyle} /></div>
        <button onClick={deleteAccount} style={dangerOutline}>Delete my account</button>
      </div>
    </div>
  );
};

// ============================================================
// RESET PASSWORD (landing page from the email link)
// ============================================================
const ResetPasswordPage = ({ onAuthed, openAuth }) => {
  const token = new URLSearchParams(window.location.search).get('token') || '';
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try { const res = await api.post('/auth/reset', { token, password }); notify('Password reset — you are signed in'); onAuthed(res.user); }
    catch (err) { setError(err.message); setBusy(false); }
  };
  return (
    <div style={{ position: 'relative', zIndex: 1, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '120px 20px 60px' }}>
      <form onSubmit={submit} style={{ ...sharedStyles.card, width: '420px', maxWidth: '100%', padding: '32px' }}>
        <NeulyLogo height={20} />
        <h2 style={{ fontFamily: '"Fraunces", serif', fontSize: '26px', color: '#fff', margin: '16px 0 6px' }}>Choose a new password</h2>
        {!token ? <p style={{ fontSize: '14px', color: '#e57373' }}>This link is missing its token. Request a new one from <button type="button" onClick={() => openAuth('forgot')} style={{ ...textButton, color: '#7dd3c0', cursor: 'pointer' }}>Forgot password</button>.</p> : (
          <>
            <p style={{ fontSize: '14px', color: '#6b7370', marginBottom: '20px' }}>Links work once and expire after an hour.</p>
            <div style={{ marginBottom: '16px' }}><input aria-label="New password (8+ characters)" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password (8+ characters)" autoComplete="new-password" style={authInputStyle} /></div>
            {error && <div style={{ marginBottom: '16px', padding: '12px 16px', fontSize: '13px', color: '#e57373', background: 'rgba(229,115,115,0.1)', border: '1px solid rgba(229,115,115,0.3)', borderRadius: '10px' }}>{error}</div>}
            <button type="submit" disabled={busy} style={{ ...sharedStyles.button, width: '100%' }}>{busy ? 'Resetting…' : 'Reset password'}</button>
          </>
        )}
      </form>
    </div>
  );
};

// ============================================================
// DATASETS
// ============================================================
const QUERY_FIELDS = {
  clinical_trials: ['substance', 'phase', 'status', 'studyType', 'sponsor', 'condition', 'country', 'search'],
  research_papers: ['substance', 'year', 'journal', 'type', 'author', 'search'],
  companies: ['substance', 'type', 'stage', 'country', 'search'],
  people: ['role', 'expertise', 'organization', 'company', 'search'],
  jobs: ['type', 'company', 'remote', 'country', 'search'],
  events: ['type', 'format', 'upcoming', 'search'],
  legislation: ['jurisdiction', 'substance', 'status', 'search'],
  funding_events: ['substance', 'formType', 'minAmount', 'search'],
  grants: ['substance', 'fiscalYear', 'agency', 'organization', 'search'],
  care_providers: ['type', 'state', 'country', 'substance', 'verified', 'search'],
  news: ['category', 'substance', 'company', 'search'],
  market_quotes: ['ticker', 'company']
};

const DatasetsPage = ({ user, openAuth, setCurrentPage }) => {
  const isMobile = useIsMobile();
  const { datasets, limits, reload, create } = useDatasets();
  const [selected, setSelected] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);

  if (!user) {
    return (
      <div style={pageShell(isMobile)}><div style={{ ...pageInner(isMobile), textAlign: 'center', paddingTop: '80px' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>🗂️</div>
        <h1 style={{ fontFamily: '"Fraunces", serif', fontSize: '36px', color: '#fff', marginBottom: '12px' }}>Build your own datasets</h1>
        <p style={{ fontSize: '16px', color: '#a0a8a4', maxWidth: '560px', margin: '0 auto 28px', lineHeight: 1.6 }}>Hand-pick trials, companies, people and papers, or save live queries that keep growing as our crawlers find new matches. Export, share, or pull them through the API.</p>
        <button onClick={() => openAuth('signup')} style={sharedStyles.button}>Create a free account</button>
      </div></div>
    );
  }

  const createDataset = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try { const ds = await create(name.trim(), description.trim()); setName(''); setDescription(''); setSelected(ds.id); notify('Dataset created'); }
    catch (err) { notify(err.message, 'error'); }
    setBusy(false);
  };

  if (selected) {
    return <DatasetDetail id={selected} user={user} onBack={() => { setSelected(null); reload(); }} setCurrentPage={setCurrentPage} />;
  }

  const atLimit = limits && limits.maxDatasets !== null && datasets.length >= limits.maxDatasets;
  return (
    <div style={pageShell(isMobile)}>
      <div style={pageInner(isMobile)}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px', marginBottom: '28px' }}>
          <div>
            <h1 style={{ fontFamily: '"Fraunces", serif', fontSize: isMobile ? '30px' : '38px', fontWeight: 600, color: '#fff' }}>My Datasets</h1>
            <p style={{ fontSize: '14px', color: '#6b7370', marginTop: '4px' }}>{datasets.length} dataset{datasets.length === 1 ? '' : 's'}{limits && limits.maxDatasets !== null ? ` of ${limits.maxDatasets} on the ${user.plan} plan` : ''}. Add items from any card with “+ Dataset”.</p>
          </div>
          <a href="/docs#datasets" target="_blank" rel="noopener" style={{ ...smallOutline, textDecoration: 'none' }}>Use via API →</a>
        </div>

        <form onSubmit={createDataset} style={{ ...sharedStyles.card, display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '28px' }}>
          <input aria-label="New dataset name — e.g. Phase 3 psilocybin programs" value={name} onChange={(e) => setName(e.target.value)} placeholder="New dataset name — e.g. Phase 3 psilocybin programs" style={{ ...fieldStyle, flex: 2, minWidth: '220px' }} />
          <input aria-label="Description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description (optional)" style={{ ...fieldStyle, flex: 3, minWidth: '220px' }} />
          <button type="submit" disabled={busy || atLimit} style={{ ...smallButton, opacity: atLimit ? 0.5 : 1 }}>{atLimit ? 'Plan limit reached' : busy ? 'Creating…' : 'Create dataset'}</button>
          {atLimit && <button type="button" onClick={() => setCurrentPage('pricing')} style={smallOutline}>Upgrade for unlimited</button>}
        </form>

        {datasets.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#6b7370' }}>
            <div style={{ fontSize: '48px', marginBottom: '12px' }}>🗂️</div>
            <p style={{ fontSize: '15px' }}>No datasets yet. Create one above, then add items while browsing companies, people and studies.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
            {datasets.map(d => (
              <div key={d.id} {...pressable(() => setSelected(d.id))} style={{ ...sharedStyles.card, cursor: 'pointer' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', marginBottom: '8px' }}>
                  <h3 style={{ fontSize: '18px', color: '#fff', fontWeight: 600 }}>{d.name}</h3>
                  {d.isPublic && <span style={{ fontSize: '11px', color: '#7dd3c0', fontWeight: 600, flexShrink: 0 }}>SHARED</span>}
                </div>
                {d.description && <p style={{ fontSize: '13px', color: '#a0a8a4', marginBottom: '12px', lineHeight: 1.5 }}>{d.description}</p>}
                <div style={{ fontSize: '12px', color: '#6b7370' }}>{d.itemCount || 0} items · {d.queryCount || 0} live quer{d.queryCount === 1 ? 'y' : 'ies'} · updated {timeAgo(d.updatedAt)}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const DatasetDetail = ({ id, user, onBack, setCurrentPage }) => {
  const isMobile = useIsMobile();
  const { data, error, loading, reload } = useFetch(`/datasets/${id}`);
  const { limits } = useDatasets();
  const [queryType, setQueryType] = useState('clinical_trials');
  const [queryParams, setQueryParams] = useState({});
  const [queryLabel, setQueryLabel] = useState('');
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  useEffect(() => { if (data && data.data) { setName(data.data.name); setDescription(data.data.description || ''); } }, [data && data.data && data.data.updatedAt]);

  const ds = data && data.data;
  const canExport = limits && limits.exports;
  const canShare = limits && limits.sharing;

  const addQuery = async (e) => {
    e.preventDefault();
    const params = Object.fromEntries(Object.entries(queryParams).filter(([, v]) => v && v.trim()));
    if (Object.keys(params).length === 0) { notify('Set at least one filter', 'error'); return; }
    try { await api.post(`/datasets/${id}/queries`, { entityType: queryType, params, label: queryLabel }); setQueryParams({}); setQueryLabel(''); reload(); notify('Live query added'); }
    catch (err) { notify(err.message, 'error'); }
  };
  const removeItem = async (itemId) => { try { await api.del(`/datasets/${id}/items/${itemId}`); reload(); } catch (err) { notify(err.message, 'error'); } };
  const removeQuery = async (qid) => { try { await api.del(`/datasets/${id}/queries/${qid}`); reload(); } catch (err) { notify(err.message, 'error'); } };
  const saveMeta = async (e) => {
    e.preventDefault();
    try { await api.send('PATCH', `/datasets/${id}`, { name, description }); setEditing(false); reload(); notify('Saved'); } catch (err) { notify(err.message, 'error'); }
  };
  const toggleShare = async () => {
    if (!canShare) { notify('Share links are a Pro feature', 'error'); setCurrentPage('pricing'); return; }
    try { await api.send('PATCH', `/datasets/${id}`, { isPublic: !ds.isPublic }); reload(); } catch (err) { notify(err.message, 'error'); }
  };
  const remove = async () => {
    if (!window.confirm(`Delete "${ds.name}"?`)) return;
    try { await api.del(`/datasets/${id}`); notify('Dataset deleted'); onBack(); } catch (err) { notify(err.message, 'error'); }
  };
  const exportAs = (format) => {
    if (!canExport) { notify('Exports are a Pro feature', 'error'); setCurrentPage('pricing'); return; }
    window.open(`${API_BASE_URL}/datasets/${id}/export?format=${format}`, '_blank');
  };

  return (
    <div style={pageShell(isMobile)}>
      <div style={pageInner(isMobile)}>
        <button onClick={onBack} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'transparent', border: 'none', color: '#6b7370', fontSize: '14px', cursor: 'pointer', marginBottom: '24px' }}><span style={{ fontSize: '18px' }}>←</span> All datasets</button>
        {loading && !data && <p style={{ color: '#6b7370' }}>Loading…</p>}
        {error && <p style={{ color: '#e57373' }}>{error}</p>}
        {ds && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
              <div style={{ flex: 1, minWidth: '260px' }}>
                {editing ? (
                  <form onSubmit={saveMeta} style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxWidth: '560px' }}>
                    <input aria-label="Dataset name" value={name} onChange={(e) => setName(e.target.value)} style={fieldStyle} />
                    <input aria-label="Description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" style={fieldStyle} />
                    <div style={{ display: 'flex', gap: '8px' }}><button type="submit" style={smallButton}>Save</button><button type="button" onClick={() => setEditing(false)} style={smallOutline}>Cancel</button></div>
                  </form>
                ) : (
                  <>
                    <h1 style={{ fontFamily: '"Fraunces", serif', fontSize: isMobile ? '28px' : '36px', fontWeight: 600, color: '#fff' }}>{ds.name} <button type="button" aria-label="Rename dataset" onClick={() => setEditing(true)} style={{ ...textButton, fontSize: '13px', color: '#6b7370', cursor: 'pointer', fontFamily: '"DM Sans", sans-serif', marginLeft: '8px' }}>edit</button></h1>
                    {ds.description && <p style={{ fontSize: '15px', color: '#a0a8a4', marginTop: '6px' }}>{ds.description}</p>}
                    <p style={{ fontSize: '13px', color: '#6b7370', marginTop: '8px' }}>{data.items.length} picked items · {data.queries.length} live quer{data.queries.length === 1 ? 'y' : 'ies'} · {data.total} rows right now{data.missing && data.missing.length > 0 ? ` · ${data.missing.length} item${data.missing.length === 1 ? '' : 's'} no longer in the database` : ''}</p>
                  </>
                )}
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button onClick={() => exportAs('csv')} style={smallOutline} title={canExport ? '' : 'Pro feature'}>Export CSV{canExport ? '' : ' ★'}</button>
                <button onClick={() => exportAs('json')} style={smallOutline} title={canExport ? '' : 'Pro feature'}>Export JSON{canExport ? '' : ' ★'}</button>
                <button onClick={toggleShare} style={ds.isPublic ? smallButton : smallOutline}>{ds.isPublic ? 'Shared · make private' : `Share link${canShare ? '' : ' ★'}`}</button>
                <button onClick={remove} style={dangerOutline}>Delete</button>
              </div>
            </div>
            {ds.isPublic && ds.shareUrl && (
              <div style={{ ...sharedStyles.card, padding: '14px 18px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '13px', color: '#7dd3c0' }}>Public link</span>
                <code style={{ fontSize: '13px', color: '#fff' }}>{window.location.origin}{ds.shareUrl}</code>
                <button onClick={() => { navigator.clipboard && navigator.clipboard.writeText(`${window.location.origin}${ds.shareUrl}`); notify('Link copied'); }} style={{ ...smallOutline, padding: '6px 12px' }}>Copy</button>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1.4fr', gap: '24px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                <form onSubmit={addQuery} style={sharedStyles.card}>
                  <h3 style={{ fontSize: '16px', color: '#fff', marginBottom: '6px' }}>Add a live query</h3>
                  <p style={{ fontSize: '13px', color: '#6b7370', marginBottom: '14px' }}>Rows matching these filters are part of the dataset and refresh automatically as crawls land.</p>
                  <select aria-label="Dataset" value={queryType} onChange={(e) => { setQueryType(e.target.value); setQueryParams({}); }} style={{ ...fieldStyle, marginBottom: '10px' }}>{Object.keys(QUERY_FIELDS).map(t => <option key={t} value={t} style={{ background: '#1a1f1d' }}>{ENTITY_TYPE_LABELS[t]}</option>)}</select>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '10px' }}>
                    {QUERY_FIELDS[queryType].map(f => <input aria-label={f} key={f} value={queryParams[f] || ''} onChange={(e) => setQueryParams({ ...queryParams, [f]: e.target.value })} placeholder={f} style={{ ...fieldStyle, padding: '9px 12px', fontSize: '13px' }} />)}
                  </div>
                  <input aria-label="Label (optional)" value={queryLabel} onChange={(e) => setQueryLabel(e.target.value)} placeholder="Label (optional)" style={{ ...fieldStyle, marginBottom: '10px' }} />
                  <button type="submit" style={smallButton}>Add query</button>
                </form>
                <div style={sharedStyles.card}>
                  <h3 style={{ fontSize: '16px', color: '#fff', marginBottom: '12px' }}>Live queries ({data.queries.length})</h3>
                  {data.queries.length === 0 && <p style={{ fontSize: '13px', color: '#6b7370' }}>None yet.</p>}
                  {data.queries.map(q => (
                    <div key={q.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <div><div style={{ fontSize: '14px', color: '#fff' }}>{q.label || ENTITY_TYPE_LABELS[q.entityType]}</div><div style={{ fontSize: '12px', color: '#6b7370' }}>{ENTITY_TYPE_LABELS[q.entityType]} · {Object.entries(q.params).map(([k, v]) => `${k}=${v}`).join(', ')}</div></div>
                      <button onClick={() => removeQuery(q.id)} style={{ ...dangerOutline, padding: '4px 10px', fontSize: '12px', alignSelf: 'center' }}>Remove</button>
                    </div>
                  ))}
                </div>
                <div style={sharedStyles.card}>
                  <h3 style={{ fontSize: '16px', color: '#fff', marginBottom: '12px' }}>Picked items ({data.items.length})</h3>
                  {data.items.length === 0 && <p style={{ fontSize: '13px', color: '#6b7370' }}>Use “+ Dataset” on any company, person or study card.</p>}
                  {data.items.map(it => (
                    <div key={it.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <div><div style={{ fontSize: '14px', color: '#fff' }}>{it.entityTitle}</div><div style={{ fontSize: '12px', color: '#6b7370' }}>{ENTITY_TYPE_LABELS[it.entityType] || it.entityType} · added {timeAgo(it.addedAt)}</div></div>
                      <button onClick={() => removeItem(it.id)} style={{ ...dangerOutline, padding: '4px 10px', fontSize: '12px', alignSelf: 'center' }}>Remove</button>
                    </div>
                  ))}
                </div>
              </div>
              <div style={sharedStyles.card}>
                <h3 style={{ fontSize: '16px', color: '#fff', marginBottom: '4px' }}>Resolved rows</h3>
                <p style={{ fontSize: '12px', color: '#6b7370', marginBottom: '12px' }}>What this dataset contains right now, live from the database.</p>
                {Object.entries(data.rows || {}).filter(([, rows]) => rows.length > 0).length === 0 && <p style={{ fontSize: '14px', color: '#6b7370' }}>Empty — add items or a live query.</p>}
                {Object.entries(data.rows || {}).filter(([, rows]) => rows.length > 0).map(([type, rows]) => (
                  <div key={type} style={{ marginBottom: '20px' }}>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#7dd3c0', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px' }}>{ENTITY_TYPE_LABELS[type] || type} · {rows.length}</div>
                    <EntityRows type={type} rows={rows} />
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

const SharedDatasetPage = ({ slug, openAuth }) => {
  const isMobile = useIsMobile();
  const { data, error, loading } = useFetch(`/datasets/shared/${encodeURIComponent(slug)}`);
  return (
    <div style={pageShell(isMobile)}>
      <div style={pageInner(isMobile)}>
        {loading && <p style={{ color: '#6b7370' }}>Loading…</p>}
        {error && <div style={{ textAlign: 'center', padding: '60px 20px' }}><h1 style={{ fontFamily: '"Fraunces", serif', fontSize: '32px', color: '#fff' }}>Dataset not found</h1><p style={{ color: '#6b7370', marginTop: '8px' }}>This link may have been made private.</p></div>}
        {data && (
          <>
            <div style={{ marginBottom: '24px' }}>
              <div style={{ fontSize: '12px', color: '#7dd3c0', fontWeight: 600, letterSpacing: '0.5px', marginBottom: '8px' }}>SHARED DATASET · by {data.dataset.owner}</div>
              <h1 style={{ fontFamily: '"Fraunces", serif', fontSize: isMobile ? '30px' : '40px', fontWeight: 600, color: '#fff' }}>{data.dataset.name}</h1>
              {data.dataset.description && <p style={{ fontSize: '16px', color: '#a0a8a4', marginTop: '8px' }}>{data.dataset.description}</p>}
              <p style={{ fontSize: '13px', color: '#6b7370', marginTop: '8px' }}>{data.total} rows · {data.queries.length} live quer{data.queries.length === 1 ? 'y' : 'ies'} · updated {timeAgo(data.dataset.updatedAt)} · built on Neuly</p>
            </div>
            <div style={sharedStyles.card}>
              {Object.entries(data.data || {}).filter(([, rows]) => rows.length > 0).map(([type, rows]) => (
                <div key={type} style={{ marginBottom: '24px' }}>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#7dd3c0', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px' }}>{ENTITY_TYPE_LABELS[type] || type} · {rows.length}</div>
                  <EntityRows type={type} rows={rows} limit={100} />
                </div>
              ))}
            </div>
            <div style={{ textAlign: 'center', marginTop: '32px' }}>
              <p style={{ fontSize: '15px', color: '#a0a8a4', marginBottom: '16px' }}>Build your own datasets from every trial, paper, company and filing in psychedelic medicine.</p>
              <button onClick={() => openAuth('signup')} style={sharedStyles.button}>Start free on Neuly</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

// ============================================================
// ADMIN CONSOLE
// ============================================================
const AdminPage = ({ user, setCurrentPage }) => {
  const isMobile = useIsMobile();
  const overview = useFetch('/admin/overview');
  const [search, setSearch] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const users = useFetch(`/admin/users?limit=50${searchTerm ? `&search=${encodeURIComponent(searchTerm)}` : ''}`);
  const crawls = useFetch('/admin/crawl-requests');
  const audit = useFetch('/admin/audit?limit=25');
  if (user.role !== 'admin') { setCurrentPage('dashboard'); return null; }

  const setPlan = async (id, plan) => { try { await api.send('PATCH', `/admin/users/${id}`, { plan }); users.reload(); overview.reload(); notify('Plan updated'); } catch (err) { notify(err.message, 'error'); } };
  const setRole = async (id, role) => { try { await api.send('PATCH', `/admin/users/${id}`, { role }); users.reload(); notify('Role updated'); } catch (err) { notify(err.message, 'error'); } };
  const runCrawler = async (crawler) => { try { const res = await api.post('/admin/crawl', { crawler }); notify(res.message); crawls.reload(); } catch (err) { notify(err.message, 'error'); } };

  const [adminTab, setAdminTab] = useState('platform');
  const o = overview.data;
  const freshnessReport = useFetch('/freshness');
  const freshness = (freshnessReport.data && freshnessReport.data.data) || [];
  return (
    <div style={pageShell(isMobile)}>
      <div style={pageInner(isMobile)}>
        <h1 style={{ fontFamily: '"Fraunces", serif', fontSize: isMobile ? '30px' : '38px', fontWeight: 600, color: '#fff', marginBottom: '6px' }}>Admin console</h1>
        <p style={{ fontSize: '14px', color: '#6b7370', marginBottom: '20px' }}>Users, plans, API usage, crawler control and the marketplace. Every action here is written to the audit log.</p>
        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          {[['platform', 'Platform'], ['marketplace', 'Partners & leads']].map(([key, label]) => (
            <button key={key} onClick={() => setAdminTab(key)} style={{ padding: '12px 18px', background: 'transparent', border: 'none', borderBottom: adminTab === key ? '2px solid #7dd3c0' : '2px solid transparent', color: adminTab === key ? '#7dd3c0' : '#a0a8a4', fontSize: '14px', fontWeight: 600, cursor: 'pointer', marginBottom: '-1px' }}>{label}</button>
          ))}
        </div>
        {adminTab === 'marketplace' && <AdminMarketplaceTab />}

        {adminTab === 'platform' && o && (
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(6, 1fr)', gap: '12px', marginBottom: '28px' }}>
            {[
              ['Users', o.users.total], ['New (7d)', o.users.last7d], ['Pro / Ent', `${o.users.byPlan.pro} / ${o.users.byPlan.enterprise}`],
              ['Est. MRR', `$${o.users.estimatedMrr.toLocaleString()}`], ['API req (7d)', o.api.requests7d.toLocaleString()], ['Datasets', o.datasets]
            ].map(([k, v]) => (
              <div key={k} style={{ ...sharedStyles.card, padding: '16px', textAlign: 'center' }}><div style={{ fontFamily: '"Fraunces", serif', fontSize: '24px', color: '#7dd3c0' }}>{v}</div><div style={{ fontSize: '12px', color: '#6b7370' }}>{k}</div></div>
            ))}
          </div>
        )}

        {adminTab === 'platform' && <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1.3fr 1fr', gap: '24px' }}>
          <div style={sharedStyles.card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '14px', flexWrap: 'wrap' }}>
              <h3 style={{ fontSize: '18px', color: '#fff' }}>Users {users.data ? `(${users.data.total})` : ''}</h3>
              <form onSubmit={(e) => { e.preventDefault(); setSearchTerm(search); }} style={{ display: 'flex', gap: '8px' }}>
                <input aria-label="Search email, name, org" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search email, name, org" style={{ ...fieldStyle, padding: '8px 12px', fontSize: '13px', width: '220px' }} />
                <button type="submit" style={{ ...smallOutline, padding: '8px 12px' }}>Search</button>
              </form>
            </div>
            <div style={{ overflowX: 'auto' }}>
              {((users.data && users.data.data) || []).map(u => (
                <div key={u.id} style={{ display: 'grid', gridTemplateColumns: '1.6fr 110px 100px 60px', gap: '10px', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.05)', minWidth: '520px' }}>
                  <div><div style={{ fontSize: '14px', color: '#fff' }}>{u.email}</div><div style={{ fontSize: '12px', color: '#6b7370' }}>{[u.name, u.organization].filter(Boolean).join(' · ') || '—'} · joined {timeAgo(u.createdAt)}{u.lastLoginAt ? ` · active ${timeAgo(u.lastLoginAt)}` : ''} · {u.apiKeys} keys · {u.datasets} datasets</div></div>
                  <select aria-label="Plan" value={u.plan} onChange={(e) => setPlan(u.id, e.target.value)} style={{ ...fieldStyle, padding: '6px 8px', fontSize: '12px' }}>{['free', 'pro', 'enterprise'].map(p => <option key={p} value={p} style={{ background: '#1a1f1d' }}>{p}</option>)}</select>
                  <select aria-label="Role" value={u.role} onChange={(e) => setRole(u.id, e.target.value)} disabled={u.id === user.id} style={{ ...fieldStyle, padding: '6px 8px', fontSize: '12px' }}>{['user', 'admin'].map(r => <option key={r} value={r} style={{ background: '#1a1f1d' }}>{r}</option>)}</select>
                  <span style={{ fontSize: '11px', color: u.planStatus === 'active' ? '#7dd3c0' : '#f0b775' }}>{u.planStatus}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={sharedStyles.card}>
              <h3 style={{ fontSize: '18px', color: '#fff', marginBottom: '6px' }}>Run a crawler now</h3>
              <p style={{ fontSize: '12px', color: '#6b7370', marginBottom: '12px' }}>Queued for the scheduler worker; runs in the crawler's lane within 30 seconds.</p>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {((crawls.data && crawls.data.crawlers) || []).map(c => <button key={c} onClick={() => runCrawler(c)} style={{ ...smallOutline, padding: '6px 12px', fontSize: '12px' }}>{c}</button>)}
              </div>
              <div style={{ marginTop: '14px' }}>
                {((crawls.data && crawls.data.data) || []).slice(0, 8).map(r => (
                  <div key={r.id} style={{ fontSize: '12px', color: r.error ? '#e57373' : '#a0a8a4', padding: '5px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <strong style={{ color: '#fff' }}>{r.crawler}</strong> · requested {timeAgo(r.requested_at)}{r.started_at ? (r.finished_at ? ` · ${r.error ? 'failed' : 'done'}` : ' · running') : ' · queued'}{r.requested_by ? ` · ${r.requested_by}` : ''}
                  </div>
                ))}
              </div>
            </div>
            <div style={sharedStyles.card}>
              <h3 style={{ fontSize: '18px', color: '#fff', marginBottom: '12px' }}>Data freshness</h3>
              {(freshness || []).map(f => (
                <div key={f.type} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', padding: '5px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                  <span style={{ color: '#a0a8a4' }}>{f.type.replace(/_/g, ' ')}</span>
                  <span style={{ color: f.lastError ? '#e57373' : '#7dd3c0' }}>{f.count.toLocaleString()} · {f.lastSuccessAt ? liveAgo(f.lastSuccessAt) : 'never'}{f.lastError ? ' · error' : ''}</span>
                </div>
              ))}
            </div>
            <div style={sharedStyles.card}>
              <h3 style={{ fontSize: '18px', color: '#fff', marginBottom: '12px' }}>Audit log</h3>
              {((audit.data && audit.data.data) || []).map(a => (
                <div key={a.id} style={{ fontSize: '12px', color: '#a0a8a4', padding: '5px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}><strong style={{ color: '#fff' }}>{a.action}</strong> · {a.actor || 'system'} · {a.target || ''} · {timeAgo(a.created_at)}</div>
              ))}
            </div>
          </div>
        </div>}
      </div>
    </div>
  );
};

// ============================================================
// Phase two: entity links, external-link interstitial, avatars,
// lead capture, partner portal
// ============================================================

// Mirrors entityPath() in crawlers/src/web/seoPages.ts — every record
// has its own server-rendered page on Neuly.
const slugifyJs = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const entityPath = (type, item) => {
  const id = encodeURIComponent(item.entityId || item.id || '');
  switch (type) {
    case 'clinical_trials': return `/trials/${encodeURIComponent(item.nctId || item.entityId || item.id)}`;
    case 'companies': return `/company-profiles/${slugifyJs(item.name || item.entityTitle || item.id)}`;
    case 'market_quotes': return `/company-profiles/${slugifyJs(item.companyName || (item.entityTitle || '').replace(/^.*\(|\)$/g, '') || item.id)}`;
    case 'research_papers': return `/papers/${id}`;
    case 'people': return `/people/${id}`;
    case 'jobs': return `/jobs/${id}`;
    case 'events': return `/events/${id}`;
    case 'legislation': return `/bills/${id}`;
    case 'funding_events': return `/funding/${id}`;
    case 'grants': return `/grants/${id}`;
    case 'care_providers': return `/care/${id}`;
    case 'news': return `/news/${id}`;
    default: return null;
  }
};
const goToEntity = (type, item) => { const p = entityPath(type, item); if (p) window.location.href = p; };

// ---- External-link interstitial: every outbound link passes through here
const openExternal = (url) => {
  if (!url) return;
  let target = String(url);
  if (!/^https?:\/\//i.test(target)) target = `https://${target.replace(/^\/+/, '')}`;
  try { if (new URL(target).host === window.location.host) { window.location.href = target; return; } } catch (e) { return; }
  window.dispatchEvent(new CustomEvent('neuly:external', { detail: { url: target } }));
};
