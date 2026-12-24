const ExternalLinkModal = () => {
  const [url, setUrl] = useState(null);
  const { user, requireAuth } = useContext(AuthActionsContext);
  useEffect(() => {
    const onOpen = (e) => setUrl(e.detail.url);
    // Catch plain anchors too (care websites, paper links, …)
    const onClick = (e) => {
      const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      const href = a.getAttribute('href') || '';
      if (!/^https?:\/\//i.test(href)) return;
      try { if (new URL(href).host === window.location.host) return; } catch (err) { return; }
      e.preventDefault();
      setUrl(href);
    };
    window.addEventListener('neuly:external', onOpen);
    document.addEventListener('click', onClick, true);
    return () => { window.removeEventListener('neuly:external', onOpen); document.removeEventListener('click', onClick, true); };
  }, []);
  const dialog = useDialog(() => setUrl(null), 'Leaving Neuly', Boolean(url));
  if (!url) return null;
  let host = url;
  try { host = new URL(url).host.replace(/^www\./, ''); } catch (e) { /* keep */ }
  return (
    <div onClick={() => setUrl(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.78)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 350, padding: '20px' }}>
      <div {...dialog} style={{ background: 'linear-gradient(180deg, #1a1f1d 0%, #141918 100%)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '20px', padding: '28px', width: '460px', maxWidth: '100%', animation: 'slideUp 0.2s' }}>
        <div style={{ fontSize: '12px', color: '#f0b775', fontWeight: 700, letterSpacing: '0.5px', marginBottom: '8px' }}>LEAVING NEULY</div>
        <h3 style={{ fontFamily: '"Fraunces", serif', fontSize: '24px', color: '#fff', marginBottom: '8px' }}>You're about to visit {host}</h3>
        <p style={{ fontSize: '14px', color: '#a0a8a4', lineHeight: 1.6, marginBottom: '6px' }}>This link leaves Neuly.com for an external site we don't control. Neuly does not endorse, verify or take responsibility for its content.</p>
        <p style={{ fontSize: '12px', color: '#6b7370', wordBreak: 'break-all', marginBottom: '20px' }}>{url}</p>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {user
            ? <a href={url} target="_blank" rel="noopener noreferrer" onClick={(e) => { e.stopPropagation(); window.open(url, '_blank', 'noopener'); e.preventDefault(); setUrl(null); }} style={{ ...sharedStyles.button, padding: '12px 24px', textDecoration: 'none', display: 'inline-block' }}>Continue to {host}</a>
            : <button onClick={() => { setUrl(null); requireAuth('signup'); }} style={{ ...sharedStyles.button, padding: '12px 24px' }}>Create a free account to continue</button>}
          <button onClick={() => setUrl(null)} style={{ ...sharedStyles.buttonOutline, padding: '12px 24px' }}>Stay on Neuly</button>
        </div>
      </div>
    </div>
  );
};

// ---- Avatars: real headshot when we have one, deterministic initials otherwise
const AVATAR_GRADIENTS = ['linear-gradient(135deg, #7dd3c0, #a8c5e2)', 'linear-gradient(135deg, #f0b775, #d4a5c9)', 'linear-gradient(135deg, #98d4a0, #7dd3c0)', 'linear-gradient(135deg, #c084fc, #a8c5e2)', 'linear-gradient(135deg, #e8c898, #f0b775)'];
const Avatar = ({ name, imageUrl, size = 56, style }) => {
  const [broken, setBroken] = useState(false);
  const initials = String(name || '?').replace(/^(dr|prof|professor)\.?\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?';
  let h = 3; for (const ch of String(name || '')) h = (h * 31 + ch.charCodeAt(0)) | 0;
  const base = { width: `${size}px`, height: `${size}px`, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', ...style };
  if (imageUrl && !broken) return <img src={imageUrl} alt={name} loading="lazy" onError={() => setBroken(true)} style={{ ...base, objectFit: 'cover', border: '2px solid rgba(255,255,255,0.1)' }} />;
  return <div style={{ ...base, background: AVATAR_GRADIENTS[Math.abs(h) % AVATAR_GRADIENTS.length], color: '#0a0f0d', fontWeight: 700, fontSize: `${Math.round(size * 0.36)}px`, letterSpacing: '0.5px' }}>{initials}</div>;
};

// ---- Interest tracking (signed-in only; everything is behind an account)
const trackView = (entityType, entityId, entityTitle) => {
  api.post('/track/view', { entityType, entityId: String(entityId), entityTitle }).catch(() => undefined);
};

// ---- Lead capture: "Request information" (care) / "I'm interested" (study)
const LeadModal = ({ kind, entityType, entityId, entityTitle, onClose, user, prescreen }) => {
  const isStudy = kind === 'study_interest';
  const dialog = useDialog(onClose, isStudy ? 'Tell the study team you are interested' : `Connect with ${entityTitle}`);
  const [form, setForm] = useState({ name: (user && user.name) || '', email: (user && user.email) || '', phone: '', location: '', condition: (prescreen && Array.isArray(prescreen.conditions) ? prescreen.conditions.join(', ').replace(/-/g, ' ') : ''), interest: '', ageRange: '', preferredContact: 'email', message: '', availability: '' });
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [error, setError] = useState(null);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    if (!consent) { setError(isStudy ? 'Please confirm you are happy for the study team to contact you.' : 'Please confirm you are happy for the provider to contact you.'); return; }
    setBusy(true); setError(null);
    try {
      const res = await api.post('/leads', {
        kind, entityType, entityId: String(entityId), entityTitle, consent: true,
        contact: { name: form.name, email: form.email, phone: form.phone, location: form.location },
        details: { condition: form.condition, interest: form.interest, ageRange: form.ageRange, preferredContact: form.preferredContact, message: form.message, availability: form.availability, prescreen }
      });
      setDone(res.message);
    } catch (err) { setError(err.message); }
    setBusy(false);
  };
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 320, padding: '20px', overflowY: 'auto' }}>
      <form {...dialog} onSubmit={submit} style={{ background: 'linear-gradient(180deg, #1a1f1d 0%, #141918 100%)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '24px', padding: '30px', width: '520px', maxWidth: '100%', animation: 'slideUp 0.25s', maxHeight: '92vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
          <div>
            <div style={{ fontSize: '12px', color: '#7dd3c0', fontWeight: 700, letterSpacing: '0.5px' }}>{isStudy ? 'STUDY PARTICIPATION' : 'REQUEST INFORMATION'}</div>
            <h2 style={{ fontFamily: '"Fraunces", serif', fontSize: '24px', color: '#fff', margin: '6px 0 4px' }}>{isStudy ? 'Tell the study team you are interested' : `Connect with ${entityTitle}`}</h2>
            <p style={{ fontSize: '13px', color: '#6b7370' }}>{isStudy ? `${entityTitle}` : 'We pass your request to the provider, who will contact you directly.'}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" style={{ background: 'transparent', border: 'none', color: '#6b7370', fontSize: '24px', cursor: 'pointer', lineHeight: 1 }}>×</button>
        </div>
        {done ? (
          <div style={{ marginTop: '20px' }}>
            <div style={{ padding: '18px', background: 'rgba(125,211,192,0.1)', border: '1px solid rgba(125,211,192,0.3)', borderRadius: '12px', color: '#7dd3c0', fontSize: '14px', marginBottom: '16px' }}>✓ {done}</div>
            <button type="button" onClick={onClose} style={{ ...sharedStyles.button, width: '100%' }}>Done</button>
          </div>
        ) : (
          <div style={{ marginTop: '18px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <input aria-label="Full name" required value={form.name} onChange={set('name')} placeholder="Full name" style={fieldStyle} />
              <input aria-label="Email" required type="email" value={form.email} onChange={set('email')} placeholder="Email" style={fieldStyle} />
              <input aria-label="Phone (optional)" value={form.phone} onChange={set('phone')} placeholder="Phone (optional)" style={fieldStyle} />
              <input aria-label="City, state / country" value={form.location} onChange={set('location')} placeholder="City, state / country" style={fieldStyle} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <input aria-label={isStudy ? 'Diagnosis / condition' : 'What are you seeking help with?'} value={form.condition} onChange={set('condition')} placeholder={isStudy ? 'Diagnosis / condition' : 'What are you seeking help with?'} style={fieldStyle} />
              {isStudy
                ? <select aria-label="Age range" value={form.ageRange} onChange={set('ageRange')} style={fieldStyle}><option value="">Age range</option>{['18–24', '25–34', '35–44', '45–54', '55–64', '65+'].map(a => <option key={a} value={a} style={{ background: '#1a1f1d' }}>{a}</option>)}</select>
                : <select aria-label="I'm interested in" value={form.interest} onChange={set('interest')} style={fieldStyle}><option value="">I'm interested in…</option>{['Treatment', 'A consultation', 'Pricing & insurance', 'A retreat / program', 'Referring a patient', 'Other'].map(a => <option key={a} value={a} style={{ background: '#1a1f1d' }}>{a}</option>)}</select>}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <select aria-label="Preferred contact" value={form.preferredContact} onChange={set('preferredContact')} style={fieldStyle}>{[['email', 'Contact me by email'], ['phone', 'Contact me by phone'], ['either', 'Either is fine']].map(([v, l]) => <option key={v} value={v} style={{ background: '#1a1f1d' }}>{l}</option>)}</select>
              <input aria-label={isStudy ? 'When could you start?' : 'Best time to reach you'} value={form.availability} onChange={set('availability')} placeholder={isStudy ? 'When could you start?' : 'Best time to reach you'} style={fieldStyle} />
            </div>
            <textarea aria-label={isStudy ? 'Anything the study team should know (previous treatments, travel, questions)' : 'Tell them a little about what you are looking for'} value={form.message} onChange={set('message')} rows={3} placeholder={isStudy ? 'Anything the study team should know (previous treatments, travel, questions)' : 'Tell them a little about what you are looking for'} style={{ ...fieldStyle, resize: 'vertical', fontFamily: '"DM Sans", sans-serif' }} />
            <label style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', fontSize: '13px', color: '#a0a8a4', lineHeight: 1.5, cursor: 'pointer' }}>
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} style={{ marginTop: '3px' }} />
              <span>I agree that Neuly may share these details with {isStudy ? 'the study team / sponsor' : 'this provider'} so they can contact me. Neuly is not a medical provider and this is not medical advice. <a href="/privacy" target="_blank" style={{ color: '#7dd3c0' }}>Privacy policy</a></span>
            </label>
            {error && <div style={{ padding: '12px 16px', fontSize: '13px', color: '#e57373', background: 'rgba(229,115,115,0.1)', border: '1px solid rgba(229,115,115,0.3)', borderRadius: '10px' }}>{error}</div>}
            <button type="submit" disabled={busy} style={{ ...sharedStyles.button, width: '100%', padding: '14px', opacity: busy ? 0.6 : 1 }}>{busy ? 'Sending…' : isStudy ? "I'm interested — contact me" : 'Send my request'}</button>
          </div>
        )}
      </form>
    </div>
  );
};

// Button that opens the lead modal (prompts sign-up when signed out) and logs the view
const LeadButton = ({ kind, entityType, entityId, entityTitle, label, style, outline, prescreen }) => {
  const { user, requireAuth } = useContext(AuthActionsContext);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    // Deep links from the server pages: /care?inquire=<id>, /studies?interest=<id>
    const params = new URLSearchParams(window.location.search);
    const wanted = params.get(kind === 'study_interest' ? 'interest' : 'inquire');
    if (user && wanted && wanted === String(entityId)) { setOpen(true); window.history.replaceState({}, '', window.location.pathname); }
  }, [user && user.id]);
  return (
    <>
      <button onClick={() => { if (!user) { requireAuth('signup'); return; } trackView(entityType, entityId, entityTitle); setOpen(true); }} style={{ ...(outline ? sharedStyles.buttonOutline : sharedStyles.button), ...style }}>{label}</button>
      {open && user && <LeadModal kind={kind} entityType={entityType} entityId={entityId} entityTitle={entityTitle} onClose={() => setOpen(false)} user={user} prescreen={prescreen} />}
    </>
  );
};

// ============================================================
// CARE DIRECTORY — live data from /api/care with inquiry capture
// ============================================================
const CARE_TYPE_COLORS = { 'Clinic': '#5c6ac4', 'Service Center': '#7dd3c0', 'Telehealth': '#a8c5e2', 'Retreat': '#c084fc', 'Healing Center': '#98d4a0', 'Research Center': '#f0b775', 'Other': '#a0a8a4' };
const CarePageLive = ({ user }) => {
  const isMobile = useIsMobile();
  const { data, loading } = useLiveEndpoint('/care?limit=1000', ['care_providers']);
  const [selectedType, setSelectedType] = useState('All');
  const [selectedCountry, setSelectedCountry] = useState('All');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState(null);
  const providers = (data && data.data) || [];
  const types = ['All', ...Array.from(new Set(providers.map(p => p.type))).sort()];
  const countries = ['All', ...Array.from(new Set(providers.map(p => p.location && p.location.country).filter(Boolean))).sort()];
  const filtered = providers.filter(p =>
    (selectedType === 'All' || p.type === selectedType) &&
    (selectedCountry === 'All' || (p.location && p.location.country) === selectedCountry) &&
    (!verifiedOnly || p.verified) &&
    (!search || p.name.toLowerCase().includes(search.toLowerCase()) || (p.location && (p.location.city || '').toLowerCase().includes(search.toLowerCase())) || (p.services || []).some(s => s.toLowerCase().includes(search.toLowerCase())))
  );
  const toggle = (p) => { const next = expanded === p.id ? null : p.id; setExpanded(next); if (next && user) trackView('care_providers', p.id, p.name); };
  return (
    <div style={pageShell(isMobile)}>
      <div style={pageInner(isMobile)}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}><div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}><NeulyLogo height={32} suffix="care" /></div><h1 style={{ fontFamily: '"Fraunces", serif', fontSize: isMobile ? '32px' : '42px', fontWeight: 600, color: '#fff', marginBottom: '12px' }}>Care Directory</h1><p style={{ fontSize: '16px', color: '#a0a8a4', maxWidth: '640px', margin: '0 auto', lineHeight: 1.6 }}>Licensed psilocybin service centers, ketamine clinics, telehealth platforms, retreats and research centers. Verified rows come straight from state regulators. Request information and the provider contacts you.</p></div>
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)', gap: '16px', marginBottom: '28px' }}>
          {[{ label: 'Providers', value: providers.length, icon: '🏥' }, { label: 'Regulator-verified', value: providers.filter(p => p.verified).length, icon: '✅' }, { label: 'Countries', value: countries.length - 1, icon: '🌍' }, { label: 'Care types', value: types.length - 1, icon: '🧭' }].map((stat, i) => (<div key={i} style={{ ...sharedStyles.card, textAlign: 'center', padding: '18px' }}><span style={{ fontSize: '22px' }}>{stat.icon}</span><div style={{ fontSize: '26px', fontWeight: 700, color: '#fff', margin: '6px 0 2px' }}>{stat.value}</div><div style={{ fontSize: '11px', color: '#6b7370', textTransform: 'uppercase', letterSpacing: '1px' }}>{stat.label}</div></div>))}
        </div>
        <div style={{ display: 'flex', gap: '10px', marginBottom: '24px', flexWrap: 'wrap', alignItems: 'center' }}>
          <input aria-label="Search by name, city or service…" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, city or service…" style={{ ...fieldStyle, flex: 1, minWidth: '220px' }} />
          <select aria-label="Type" value={selectedType} onChange={(e) => setSelectedType(e.target.value)} style={{ ...fieldStyle, width: 'auto' }}>{types.map(t => <option key={t} value={t} style={{ background: '#1a1f1d' }}>{t === 'All' ? 'All types' : t}</option>)}</select>
          <select aria-label="Country" value={selectedCountry} onChange={(e) => setSelectedCountry(e.target.value)} style={{ ...fieldStyle, width: 'auto' }}>{countries.map(c => <option key={c} value={c} style={{ background: '#1a1f1d' }}>{c === 'All' ? 'All countries' : c}</option>)}</select>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#a0a8a4', cursor: 'pointer' }}><input type="checkbox" checked={verifiedOnly} onChange={(e) => setVerifiedOnly(e.target.checked)} /> Verified only</label>
          <span style={{ fontSize: '13px', color: '#6b7370', marginLeft: 'auto' }}>{filtered.length} providers</span>
        </div>
        {loading && providers.length === 0 && <p style={{ color: '#6b7370', textAlign: 'center', padding: '40px' }}>Loading providers…</p>}
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)', gap: '20px' }}>
          {filtered.map(p => {
            const color = CARE_TYPE_COLORS[p.type] || '#5c6ac4';
            const where = [p.location && p.location.city, p.location && p.location.state, p.location && p.location.country].filter(Boolean).join(', ');
            const open = expanded === p.id;
            return (
              <div key={p.id} style={{ ...sharedStyles.card }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '10px' }}>
                  <div>
                    <h3 style={{ fontSize: '19px', fontWeight: 600, color: '#fff', marginBottom: '6px', cursor: 'pointer' }} onClick={() => toggle(p)}>{p.name}</h3>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '12px', padding: '4px 10px', borderRadius: '12px', background: `${color}22`, color, fontWeight: 600 }}>{p.type}</span>
                      {p.verified && <span style={{ fontSize: '12px', padding: '4px 10px', borderRadius: '12px', background: 'rgba(125,211,192,0.15)', color: '#7dd3c0', fontWeight: 600 }}>✓ Verified{p.licenseType ? ` · ${p.licenseType}` : ''}</span>}
                      {p.acceptsInsurance && <span style={{ fontSize: '12px', padding: '4px 10px', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', color: '#a0a8a4' }}>Insurance</span>}
                    </div>
                  </div>
                  <a href={entityPath('care_providers', p)} style={{ fontSize: '12px', color: '#6b7370', textDecoration: 'none', whiteSpace: 'nowrap' }}>Profile →</a>
                </div>
                {p.description && <p style={{ fontSize: '13px', color: '#a0a8a4', marginBottom: '12px', lineHeight: 1.55 }}>{open ? p.description : `${p.description.slice(0, 160)}${p.description.length > 160 ? '…' : ''}`}</p>}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}>{(p.substances || []).filter(s => s !== 'Other').map(s => <Chip key={s} color={subColor(s)}>{s}</Chip>)}{(p.services || []).slice(0, open ? 20 : 3).map(s => <Chip key={s} color="#a0a8a4">{s}</Chip>)}</div>
                {open && (
                  <div style={{ fontSize: '13px', color: '#a0a8a4', marginBottom: '12px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                    {p.licenseNumber && <div><span style={{ color: '#6b7370' }}>Licence:</span> {p.licenseNumber}{p.licenseStatus ? ` (${p.licenseStatus})` : ''}</div>}
                    {p.phone && <div><span style={{ color: '#6b7370' }}>Phone:</span> {p.phone}</div>}
                    {p.email && <div><span style={{ color: '#6b7370' }}>Email:</span> {p.email}</div>}
                    {p.source && <div><span style={{ color: '#6b7370' }}>Source:</span> {p.source}</div>}
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '14px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '12px', color: '#6b7370' }}>📍 {where || '—'}</span>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button onClick={() => toggle(p)} style={{ ...sharedStyles.buttonOutline, padding: '8px 14px', fontSize: '13px' }}>{open ? 'Less' : 'Details'}</button>
                    {p.website && <button onClick={() => { if (user) trackView('care_providers', p.id, p.name); openExternal(p.website); }} style={{ ...sharedStyles.buttonOutline, padding: '8px 14px', fontSize: '13px' }}>Website ↗</button>}
                    <LeadButton kind="care_inquiry" entityType="care_providers" entityId={p.id} entityTitle={p.name} label="Request information" style={{ padding: '8px 16px', fontSize: '13px' }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {!loading && filtered.length === 0 && <div style={{ textAlign: 'center', padding: '60px', color: '#6b7370' }}><p style={{ fontSize: '18px' }}>No providers match your filters</p></div>}
        <div style={{ ...sharedStyles.card, marginTop: '36px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <div><h3 style={{ fontSize: '17px', color: '#fff', marginBottom: '4px' }}>Run a clinic, service center or retreat?</h3><p style={{ fontSize: '13px', color: '#a0a8a4' }}>Claim your listing to see who is looking at it and receive patient inquiries.</p></div>
          <a href="/partners" style={{ ...smallButton, textDecoration: 'none' }}>Claim your listing →</a>
        </div>
      </div>
    </div>
  );
};

// ============================================================
// PARTNER PORTAL — institutions claim listings, see activity, unlock leads
// ============================================================
const centsToUsd = (c) => `$${(Number(c || 0) / 100).toLocaleString('en-US', { minimumFractionDigits: 0 })}`;
const PartnersPage = ({ user, openAuth, setCurrentPage }) => {
  const isMobile = useIsMobile();
  const claims = useFetch(user ? '/partners/claims' : null, [user && user.id]);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [picked, setPicked] = useState(null);
  const [organization, setOrganization] = useState((user && user.organization) || '');
  const [contactEmail, setContactEmail] = useState((user && user.email) || '');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [active, setActive] = useState(() => new URLSearchParams(window.location.search).get('claim'));
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('unlocked')) { notify('Payment received — the lead is unlocked below.'); window.history.replaceState({}, '', `/partners${params.get('claim') ? `?claim=${params.get('claim')}` : ''}`); }
  }, []);
  useEffect(() => {
    if (!user || query.trim().length < 2) { setResults([]); return; }
    const t = setTimeout(() => { api.send('GET', `/partners/search?q=${encodeURIComponent(query.trim())}`).then(r => setResults(r.data || [])).catch(() => setResults([])); }, 250);
    return () => clearTimeout(t);
  }, [query, user && user.id]);

  if (!user) {
    return (
      <div style={pageShell(isMobile)}><div style={{ ...pageInner(isMobile), maxWidth: '900px' }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <div style={{ fontSize: '12px', color: '#7dd3c0', fontWeight: 700, letterSpacing: '0.6px', marginBottom: '12px' }}>FOR CLINICS, SERVICE CENTERS, RETREATS & STUDY TEAMS</div>
          <h1 style={{ fontFamily: '"Fraunces", serif', fontSize: isMobile ? '32px' : '44px', color: '#fff', marginBottom: '14px' }}>Meet the people already looking for you</h1>
          <p style={{ fontSize: '16px', color: '#a0a8a4', lineHeight: 1.7, maxWidth: '640px', margin: '0 auto 28px' }}>Every member of Neuly browsing care providers and clinical studies is signed in. Claim your listing to see who is viewing it, receive inquiries from people who want your care or want to join your study, and pay only for the introductions you unlock.</p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}><button onClick={() => openAuth('signup')} style={sharedStyles.button}>Create a partner account</button><button onClick={() => openAuth('login')} style={sharedStyles.buttonOutline}>Log in</button></div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)', gap: '16px' }}>
          {[['1. Claim', 'Find your clinic, center, retreat, study or company and claim it. We verify every claim by hand.'], ['2. Watch', 'See views, unique viewers and the segments looking at your listing — free, forever.'], ['3. Connect', 'Patients and prospective participants raise their hand. Unlock their contact details per lead; no subscription.']].map(([h, b]) => (
            <div key={h} style={sharedStyles.card}><h3 style={{ fontSize: '17px', color: '#fff', marginBottom: '8px' }}>{h}</h3><p style={{ fontSize: '14px', color: '#a0a8a4', lineHeight: 1.6 }}>{b}</p></div>
          ))}
        </div>
      </div></div>
    );
  }

  const submitClaim = async (e) => {
    e.preventDefault();
    if (!picked || !organization.trim()) { notify('Pick a listing and enter your organization', 'error'); return; }
    setBusy(true);
    try { const res = await api.post('/partners/claims', { entityType: picked.entityType, entityId: picked.entityId, organization, contactEmail, message }); notify(res.message); setPicked(null); setQuery(''); setMessage(''); claims.reload(); }
    catch (err) { notify(err.message, 'error'); }
    setBusy(false);
  };
  const rows = (claims.data && claims.data.data) || [];
  if (active) {
    const claim = rows.find(c => c.id === active);
    return <PartnerActivity claimId={active} claim={claim} onBack={() => { setActive(null); window.history.replaceState({}, '', '/partners'); claims.reload(); }} />;
  }
  return (
    <div style={pageShell(isMobile)}>
      <div style={pageInner(isMobile)}>
        <div style={{ marginBottom: '28px' }}>
          <h1 style={{ fontFamily: '"Fraunces", serif', fontSize: isMobile ? '30px' : '38px', fontWeight: 600, color: '#fff' }}>Partner portal</h1>
          <p style={{ fontSize: '14px', color: '#6b7370', marginTop: '4px' }}>Claim listings, watch activity, unlock inquiries. Every claim is verified by Neuly before activity is shown.</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1.2fr', gap: '24px' }}>
          <form onSubmit={submitClaim} style={sharedStyles.card}>
            <h3 style={{ fontSize: '18px', color: '#fff', marginBottom: '6px' }}>Claim a listing</h3>
            <p style={{ fontSize: '13px', color: '#6b7370', marginBottom: '14px' }}>Care providers, clinical studies (by NCT id, title or sponsor) and companies.</p>
            <input aria-label="Search your clinic, study or company…" value={query} onChange={(e) => { setQuery(e.target.value); setPicked(null); }} placeholder="Search your clinic, study or company…" style={{ ...fieldStyle, marginBottom: '8px' }} />
            {results.length > 0 && !picked && (
              <div style={{ border: '1px solid rgba(255,255,255,0.08)', borderRadius: '10px', marginBottom: '10px', maxHeight: '220px', overflowY: 'auto' }}>
                {results.map(r => <div key={`${r.entityType}:${r.entityId}`} {...pressable(() => { setPicked(r); setQuery(r.title); })} style={{ padding: '10px 12px', cursor: 'pointer', borderBottom: '1px solid rgba(255,255,255,0.05)' }}><div style={{ fontSize: '14px', color: '#fff' }}>{r.title}</div><div style={{ fontSize: '12px', color: '#6b7370' }}>{ENTITY_TYPE_LABELS[r.entityType]} · {r.subtitle}</div></div>)}
              </div>
            )}
            {picked && <div style={{ fontSize: '13px', color: '#7dd3c0', marginBottom: '10px' }}>✓ {ENTITY_TYPE_LABELS[picked.entityType]} selected</div>}
            <input aria-label="Your organization (legal name)" value={organization} onChange={(e) => setOrganization(e.target.value)} placeholder="Your organization (legal name)" style={{ ...fieldStyle, marginBottom: '8px' }} />
            <input aria-label="Where should new leads be sent?" type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="Where should new leads be sent?" style={{ ...fieldStyle, marginBottom: '8px' }} />
            <textarea aria-label="Your role and how we can verify you (optional)" value={message} onChange={(e) => setMessage(e.target.value)} rows={2} placeholder="Your role and how we can verify you (optional)" style={{ ...fieldStyle, marginBottom: '12px', resize: 'vertical', fontFamily: '"DM Sans", sans-serif' }} />
            <button type="submit" disabled={busy} style={smallButton}>{busy ? 'Submitting…' : 'Submit claim'}</button>
          </form>
          <div style={sharedStyles.card}>
            <h3 style={{ fontSize: '18px', color: '#fff', marginBottom: '12px' }}>Your listings ({rows.length})</h3>
            {rows.length === 0 && <p style={{ fontSize: '14px', color: '#6b7370' }}>No claims yet. Search for your listing on the left.</p>}
            {rows.map(c => (
              <div key={c.id} {...(c.status === 'approved' ? pressable(() => { setActive(c.id); window.history.replaceState({}, '', `/partners?claim=${c.id}`); }) : {})} style={{ padding: '14px 0', borderBottom: '1px solid rgba(255,255,255,0.05)', cursor: c.status === 'approved' ? 'pointer' : 'default' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', alignItems: 'flex-start' }}>
                  <div><div style={{ fontSize: '15px', color: '#fff', fontWeight: 600 }}>{c.entityTitle}</div><div style={{ fontSize: '12px', color: '#6b7370' }}>{ENTITY_TYPE_LABELS[c.entityType]} · {c.organization} · claimed {timeAgo(c.createdAt)}</div></div>
                  <span style={{ fontSize: '11px', fontWeight: 700, padding: '4px 10px', borderRadius: '10px', background: c.status === 'approved' ? 'rgba(125,211,192,0.15)' : c.status === 'rejected' ? 'rgba(229,115,115,0.15)' : 'rgba(240,183,117,0.15)', color: c.status === 'approved' ? '#7dd3c0' : c.status === 'rejected' ? '#e57373' : '#f0b775', textTransform: 'uppercase' }}>{c.status}</span>
                </div>
                {c.stats && <div style={{ display: 'flex', gap: '18px', marginTop: '8px', fontSize: '13px', color: '#a0a8a4' }}><span><strong style={{ color: '#fff' }}>{c.stats.views30d}</strong> views · 30d</span><span><strong style={{ color: '#fff' }}>{c.stats.viewers30d}</strong> people</span><span><strong style={{ color: '#7dd3c0' }}>{c.stats.leadsTotal}</strong> leads</span><span>{c.stats.leadsUnlocked} unlocked</span><span style={{ marginLeft: 'auto', color: '#7dd3c0' }}>Open →</span></div>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const PartnerActivity = ({ claimId, claim, onBack }) => {
  const isMobile = useIsMobile();
  const { data, error, loading, reload } = useFetch(`/partners/claims/${claimId}/activity`);
  const [busy, setBusy] = useState(null);
  const unlock = async (leadId) => {
    setBusy(leadId);
    try {
      const res = await api.post(`/partners/leads/${leadId}/unlock`, { claimId });
      if (res.alreadyUnlocked) { reload(); return; }
      window.location.href = res.url;
    } catch (err) { notify(err.message, 'error'); setBusy(null); }
  };
  const maxViews = Math.max(1, ...(((data && data.daily) || []).map(d => d.views)));
  return (
    <div style={pageShell(isMobile)}>
      <div style={pageInner(isMobile)}>
        <button onClick={onBack} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'transparent', border: 'none', color: '#6b7370', fontSize: '14px', cursor: 'pointer', marginBottom: '20px' }}><span style={{ fontSize: '18px' }}>←</span> All listings</button>
        {loading && !data && <p style={{ color: '#6b7370' }}>Loading…</p>}
        {error && <p style={{ color: '#e57373' }}>{error}</p>}
        {data && (
          <>
            <div style={{ marginBottom: '24px' }}>
              <div style={{ fontSize: '12px', color: '#7dd3c0', fontWeight: 700, letterSpacing: '0.5px' }}>{ENTITY_TYPE_LABELS[data.claim.entityType]} · {data.claim.organization}</div>
              <h1 style={{ fontFamily: '"Fraunces", serif', fontSize: isMobile ? '26px' : '34px', color: '#fff', marginTop: '4px' }}>{data.claim.entityTitle}</h1>
              <p style={{ fontSize: '13px', color: '#6b7370', marginTop: '6px' }}>Lead price for this listing: <strong style={{ color: '#fff' }}>{centsToUsd(data.claim.leadPriceCents)}</strong> per unlocked inquiry. Activity is free.</p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)', gap: '12px', marginBottom: '24px' }}>
              {[['Views (all time)', data.totals.viewsAllTime], ['Unique viewers', data.totals.viewersAllTime], ['Inquiries', data.totals.leads], ['Unlocked', data.totals.unlocked]].map(([k, v]) => <div key={k} style={{ ...sharedStyles.card, padding: '16px', textAlign: 'center' }}><div style={{ fontFamily: '"Fraunces", serif', fontSize: '26px', color: '#7dd3c0' }}>{v}</div><div style={{ fontSize: '12px', color: '#6b7370' }}>{k}</div></div>)}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
              <div style={sharedStyles.card}>
                <h3 style={{ fontSize: '16px', color: '#fff', marginBottom: '12px' }}>Views — last 30 days</h3>
                {data.daily.length === 0 ? <p style={{ fontSize: '13px', color: '#6b7370' }}>No views yet.</p> : <div style={{ display: 'flex', alignItems: 'flex-end', gap: '3px', height: '90px' }}>{data.daily.map(d => <div key={d.day} title={`${d.day}: ${d.views} views, ${d.viewers} people`} style={{ flex: 1, background: '#7dd3c0', opacity: 0.85, borderRadius: '3px 3px 0 0', height: `${Math.max(4, (d.views / maxViews) * 100)}%` }} />)}</div>}
              </div>
              <div style={sharedStyles.card}>
                <h3 style={{ fontSize: '16px', color: '#fff', marginBottom: '12px' }}>Who is looking</h3>
                {data.segments.length === 0 ? <p style={{ fontSize: '13px', color: '#6b7370' }}>Segments appear as viewers accumulate.</p> : data.segments.map(s => <div key={s.segment} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}><span style={{ color: '#a0a8a4' }}>{s.segment}</span><span style={{ color: '#fff' }}>{s.viewers}</span></div>)}
              </div>
            </div>
            <div style={sharedStyles.card}>
              <h3 style={{ fontSize: '16px', color: '#fff', marginBottom: '4px' }}>Inquiries ({data.leads.length})</h3>
              <p style={{ fontSize: '12px', color: '#6b7370', marginBottom: '14px' }}>Contact details are revealed when you unlock an inquiry. {data.billingEnabled ? 'Payment is by card through Stripe.' : 'Online payment is not configured yet — email hello@neuly.com to unlock.'}</p>
              {data.leads.length === 0 && <p style={{ fontSize: '14px', color: '#6b7370' }}>No inquiries yet. They appear here the moment someone requests information.</p>}
              {data.leads.map(l => (
                <div key={l.id} style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1.4fr 1fr auto', gap: '12px', alignItems: 'center', padding: '14px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <div>
                    <div style={{ fontSize: '15px', color: '#fff', fontWeight: 600 }}>{l.contact.name}{l.unlocked ? '' : <span style={{ fontSize: '11px', color: '#f0b775', marginLeft: '8px' }}>LOCKED</span>}</div>
                    <div style={{ fontSize: '12px', color: '#6b7370' }}>{l.kind === 'study_interest' ? 'Study participation' : 'Care inquiry'} · {timeAgo(l.createdAt)}{l.contact.location ? ` · ${l.contact.location}` : ''}{l.details.condition ? ` · ${l.details.condition}` : ''}{l.details.ageRange ? ` · ${l.details.ageRange}` : ''}</div>
                    {l.unlocked ? (
                      <div style={{ fontSize: '13px', color: '#a0a8a4', marginTop: '6px' }}>{l.contact.email}{l.contact.phone ? ` · ${l.contact.phone}` : ''}{l.details.preferredContact ? ` · prefers ${l.details.preferredContact}` : ''}{l.details.message ? <div style={{ marginTop: '4px', color: '#e8ebe9' }}>“{l.details.message}”</div> : null}</div>
                    ) : (
                      <div style={{ fontSize: '13px', color: '#6b7370', marginTop: '6px' }}>{l.contact.emailDomain ? `@${l.contact.emailDomain}` : ''}{l.details.messagePreview ? ` · “${l.details.messagePreview}”` : ''}</div>
                    )}
                  </div>
                  <div style={{ fontSize: '12px', color: '#6b7370' }}>{l.details.interest || ''}{l.details.availability ? ` · ${l.details.availability}` : ''}</div>
                  <div>{l.unlocked ? <span style={{ fontSize: '12px', color: '#7dd3c0' }}>✓ Unlocked {l.unlockedAt ? timeAgo(l.unlockedAt) : ''}</span> : <button onClick={() => unlock(l.id)} disabled={busy === l.id} style={{ ...smallButton, whiteSpace: 'nowrap' }}>{busy === l.id ? 'Opening…' : `Unlock · ${centsToUsd(l.priceCents)}`}</button>}</div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

// ---- Admin: marketplace tab
const AdminMarketplaceTab = () => {
  const overview = useFetch('/admin/marketplace/overview');
  const claims = useFetch('/admin/marketplace/claims');
  const leads = useFetch('/admin/marketplace/leads?limit=100');
  const [prices, setPrices] = useState({});
  const setStatus = async (id, status) => { try { await api.send('PATCH', `/admin/marketplace/claims/${id}`, { status }); claims.reload(); overview.reload(); notify(`Claim ${status}`); } catch (err) { notify(err.message, 'error'); } };
  const savePrice = async (id) => { const v = prices[id]; try { await api.send('PATCH', `/admin/marketplace/claims/${id}`, { leadPriceCents: v === '' ? null : Math.round(Number(v) * 100) }); claims.reload(); notify('Price saved'); } catch (err) { notify(err.message, 'error'); } };
  const setLeadStatus = async (id, status) => { try { await api.send('PATCH', `/admin/marketplace/leads/${id}`, { status }); leads.reload(); } catch (err) { notify(err.message, 'error'); } };
  const comp = async (leadId, claimId) => { try { await api.post(`/admin/marketplace/leads/${leadId}/comp`, { claimId }); leads.reload(); notify('Lead comped to partner'); } catch (err) { notify(err.message, 'error'); } };
  const o = overview.data;
  const approvedByEntity = {};
  for (const c of (claims.data && claims.data.data) || []) if (c.status === 'approved') (approvedByEntity[`${c.entityType}:${c.entityId}`] = approvedByEntity[`${c.entityType}:${c.entityId}`] || []).push(c);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {o && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px' }}>
          {[['Pending claims', o.claims.pending || 0], ['Approved', o.claims.approved || 0], ['Leads', o.leads.reduce((n, l) => n + l.n, 0)], ['Leads (7d)', o.leads.reduce((n, l) => n + l.last7d, 0)], ['Lead revenue', centsToUsd(o.revenue.paidCents)], ['Views (7d)', o.views.views_7d]].map(([k, v]) => <div key={k} style={{ ...sharedStyles.card, padding: '14px', textAlign: 'center' }}><div style={{ fontFamily: '"Fraunces", serif', fontSize: '22px', color: '#7dd3c0' }}>{v}</div><div style={{ fontSize: '11px', color: '#6b7370' }}>{k}</div></div>)}
        </div>
      )}
      <div style={sharedStyles.card}>
        <h3 style={{ fontSize: '18px', color: '#fff', marginBottom: '12px' }}>Listing claims</h3>
        {((claims.data && claims.data.data) || []).map(c => (
          <div key={c.id} style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr auto', gap: '12px', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
            <div><div style={{ fontSize: '14px', color: '#fff' }}>{c.entityTitle}</div><div style={{ fontSize: '12px', color: '#6b7370' }}>{ENTITY_TYPE_LABELS[c.entityType]} · {c.organization} · {c.userEmail} → leads to {c.contactEmail} · {timeAgo(c.createdAt)}{c.message ? ` · “${c.message}”` : ''}</div></div>
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}><span style={{ fontSize: '12px', color: '#6b7370' }}>$</span><input value={prices[c.id] !== undefined ? prices[c.id] : (c.leadPriceCents / 100)} onChange={(e) => setPrices({ ...prices, [c.id]: e.target.value })} style={{ ...fieldStyle, padding: '6px 8px', fontSize: '12px', width: '80px' }} /><button onClick={() => savePrice(c.id)} style={{ ...smallOutline, padding: '6px 10px', fontSize: '12px' }}>Set</button></div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, alignSelf: 'center', color: c.status === 'approved' ? '#7dd3c0' : c.status === 'rejected' ? '#e57373' : '#f0b775' }}>{c.status.toUpperCase()}</span>
              {c.status !== 'approved' && <button onClick={() => setStatus(c.id, 'approved')} style={{ ...smallButton, padding: '6px 10px', fontSize: '12px' }}>Approve</button>}
              {c.status !== 'rejected' && <button onClick={() => setStatus(c.id, 'rejected')} style={{ ...dangerOutline, padding: '6px 10px', fontSize: '12px' }}>Reject</button>}
            </div>
          </div>
        ))}
        {claims.data && claims.data.data.length === 0 && <p style={{ fontSize: '13px', color: '#6b7370' }}>No claims yet.</p>}
      </div>
      <div style={sharedStyles.card}>
        <h3 style={{ fontSize: '18px', color: '#fff', marginBottom: '12px' }}>Leads</h3>
        {((leads.data && leads.data.data) || []).map(l => {
          const partners = approvedByEntity[`${l.entityType}:${l.entityId}`] || [];
          return (
            <div key={l.id} style={{ padding: '12px 0', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'grid', gridTemplateColumns: '1.6fr 1fr auto', gap: '12px', alignItems: 'center' }}>
              <div><div style={{ fontSize: '14px', color: '#fff' }}>{l.contact.name} <span style={{ color: '#6b7370' }}>· {l.contact.email}{l.contact.phone ? ` · ${l.contact.phone}` : ''}</span></div><div style={{ fontSize: '12px', color: '#6b7370' }}>{l.kind === 'study_interest' ? 'Study' : 'Care'} → {l.entityTitle} · {timeAgo(l.createdAt)}{l.details.condition ? ` · ${l.details.condition}` : ''} · {l.partners} partner{l.partners === 1 ? '' : 's'} · {l.purchases.filter(p => ['paid', 'comped'].includes(p.status)).length} unlocked</div></div>
              <select aria-label="Status" value={l.status} onChange={(e) => setLeadStatus(l.id, e.target.value)} style={{ ...fieldStyle, padding: '6px 8px', fontSize: '12px' }}>{['new', 'contacted', 'closed', 'spam'].map(s => <option key={s} value={s} style={{ background: '#1a1f1d' }}>{s}</option>)}</select>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>{partners.map(p => <button key={p.id} onClick={() => comp(l.id, p.id)} style={{ ...smallOutline, padding: '6px 10px', fontSize: '11px' }}>Comp → {p.organization.slice(0, 18)}</button>)}</div>
            </div>
          );
        })}
        {leads.data && leads.data.data.length === 0 && <p style={{ fontSize: '13px', color: '#6b7370' }}>No leads yet.</p>}
      </div>
    </div>
  );
};

// ---- Account: the user's own requests
const MyRequests = () => {
  const { data } = useFetch('/leads/mine');
  const rows = (data && data.data) || [];
  if (rows.length === 0) return null;
  return (
    <div style={{ ...sharedStyles.card, maxWidth: '560px', marginTop: '24px' }}>
      <h3 style={{ fontSize: '16px', color: '#fff', marginBottom: '10px' }}>Your requests</h3>
      {rows.map(r => <div key={r.id} style={{ fontSize: '13px', color: '#a0a8a4', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}><span style={{ color: '#fff' }}>{r.entityTitle}</span> · {r.kind === 'study_interest' ? 'study participation' : 'care inquiry'} · {timeAgo(r.createdAt)} · <span style={{ color: '#7dd3c0' }}>{r.status}</span></div>)}
    </div>
  );
};
