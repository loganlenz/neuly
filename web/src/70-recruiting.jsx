// ============================================================
// RECRUITING — the participant side
// Trial finder, study detail with a plain-language pre-screen, the
// trial-match registry, and the spotlights shown around the site.
// Data: /api/recruiting/* (ClinicalTrials.gov, refreshed hourly).
// ============================================================

const STATUS_TONES = { 'Recruiting': '#7dd3c0', 'Not Yet Recruiting': '#f0b775', 'Enrolling by Invitation': '#a8c5e2' };
const fmtCount = (n) => (typeof n === 'number' ? n.toLocaleString('en-US') : '—');
const sexLabel = (s) => (s === 'FEMALE' ? 'Women only' : s === 'MALE' ? 'Men only' : 'All sexes');
const qs = (params) => {
  const out = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0)) out.set(k, Array.isArray(v) ? v.join(',') : String(v)); });
  const s = out.toString();
  return s ? `?${s}` : '';
};

// One shared copy of the recruiting overview (counts, condition list, states)
let recruitingOverviewPromise = null;
const useRecruitingOverview = () => {
  const [overview, setOverview] = useState(null);
  useEffect(() => {
    let cancelled = false;
    if (!recruitingOverviewPromise) recruitingOverviewPromise = api.get('/recruiting/overview');
    recruitingOverviewPromise.then(d => { if (!cancelled) setOverview(d); if (!d) recruitingOverviewPromise = null; });
    return () => { cancelled = true; };
  }, []);
  return overview;
};

const TrialChips = ({ trial, extra }) => (
  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
    {(trial.substances || []).filter(s => s !== 'Other').slice(0, 2).map(s => <Chip key={s} color={subColor(s)}>{s}</Chip>)}
    <Chip color={STATUS_TONES[trial.status] || '#a0a8a4'}>{trial.status}</Chip>
    {trial.phase && <Chip>{trial.phase}</Chip>}
    {trial.studyType === 'OBSERVATIONAL' && <Chip color="#a8c5e2">Observational</Chip>}
    {extra}
  </div>
);

// A study card: used by spotlights, finder results and the dashboard
const TrialCardView = ({ trial, match, spotlight, onOpen, compact }) => {
  const places = trial.places || [];
  const where = match && match.nearestSite && match.nearestSite.distanceMiles != null
    ? `${match.nearestSite.distanceMiles} mi · ${[match.nearestSite.city, match.nearestSite.state].filter(Boolean).join(', ')}`
    : places.length > 0 ? `${places.slice(0, 2).join(' · ')}${trial.openSiteCount > 2 ? ` +${trial.openSiteCount - 2} more` : ''}` : 'Location to be announced';
  return (
    <div {...pressable(() => onOpen(trial))}
      style={{ ...sharedStyles.card, padding: compact ? '20px' : '24px', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '12px', minWidth: 0 }}>
      <TrialChips trial={trial} extra={spotlight && (spotlight.sponsored || spotlight.featured) ? <Chip color="#d4a5c9">{spotlight.sponsored ? 'Sponsored' : 'Featured'}</Chip> : null} />
      <h3 style={{ fontSize: compact ? '15px' : '17px', fontWeight: 600, color: '#fff', lineHeight: 1.4 }}>{(spotlight && spotlight.headline) || trial.title}</h3>
      {!compact && ((spotlight && spotlight.blurb) || trial.summary) && (
        <p style={{ fontSize: '13px', color: '#a0a8a4', lineHeight: 1.6, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{(spotlight && spotlight.blurb) || trial.summary}</p>
      )}
      <div style={{ fontSize: '13px', color: '#a0a8a4', display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <span>📍 {where}</span>
        <span>👤 Ages {trial.ages}{trial.sex !== 'ALL' ? ` · ${sexLabel(trial.sex)}` : ''}{trial.healthyVolunteers ? ' · healthy volunteers accepted' : ''}</span>
      </div>
      {match && match.reasons.length > 0 && (
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {match.reasons.map((r, i) => <span key={i} style={{ fontSize: '12px', color: '#7dd3c0', background: 'rgba(125,211,192,0.08)', border: '1px solid rgba(125,211,192,0.2)', padding: '3px 9px', borderRadius: '999px' }}>✓ {r}</span>)}
        </div>
      )}
      {match && match.cautions.length > 0 && <div style={{ fontSize: '12px', color: '#f0b775' }}>⚠ {match.cautions.join(' · ')}</div>}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginTop: 'auto', paddingTop: '4px' }}>
        <span style={{ fontSize: '12px', color: '#6b7370', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{spotlight && !spotlight.featured ? `${spotlight.why} · ` : ''}{trial.sponsor || trial.nctId}</span>
        <span style={{ fontSize: '13px', fontWeight: 600, color: '#7dd3c0', whiteSpace: 'nowrap' }}>See if I may qualify →</span>
      </div>
    </div>
  );
};

const CriteriaList = ({ title, items, tone }) => {
  const [open, setOpen] = useState(false);
  if (!items || items.length === 0) return null;
  const shown = open ? items : items.slice(0, 5);
  return (
    <div style={{ marginBottom: '18px' }}>
      <div style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.5px', color: tone, marginBottom: '8px' }}>{title} ({items.length})</div>
      <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {shown.map((item, i) => <li key={i} style={{ fontSize: '13px', color: '#c8cecb', lineHeight: 1.55, paddingLeft: '18px', position: 'relative' }}><span style={{ position: 'absolute', left: 0, color: tone }}>{tone === '#e57373' ? '✕' : '✓'}</span>{item}</li>)}
      </ul>
      {items.length > 5 && <button onClick={() => setOpen(!open)} style={{ background: 'transparent', border: 'none', color: '#7dd3c0', fontSize: '13px', cursor: 'pointer', marginTop: '8px', padding: 0 }}>{open ? 'Show fewer' : `Show all ${items.length}`}</button>}
    </div>
  );
};

// Study detail: what it is, who can join, where, and how to raise a hand
const TrialDetailModal = ({ nctId, origin, prescreen, onClose }) => {
  const { user, requireAuth } = useContext(AuthActionsContext);
  const [trial, setTrial] = useState(null);
  const [failed, setFailed] = useState(false);
  const [allSites, setAllSites] = useState(false);
  useEffect(() => {
    let cancelled = false;
    setTrial(null); setFailed(false);
    api.get(`/recruiting/trials/${encodeURIComponent(nctId)}${qs(origin || {})}`).then(d => { if (!cancelled) { if (d) setTrial(d); else setFailed(true); } });
    return () => { cancelled = true; };
  }, [nctId, user && user.id]);
  const dialog = useDialog(onClose, 'Study details');

  const sites = trial ? trial.sites : [];
  const openSiteList = sites.filter(s => s.open);
  const siteList = allSites ? sites : (openSiteList.length > 0 ? openSiteList : sites).slice(0, 6);
  const nearest = openSiteList[0];
  const leadPrescreen = trial ? { ...(prescreen || {}), ...(nearest && nearest.distanceMiles != null ? { distanceMiles: nearest.distanceMiles, nearestSite: [nearest.facility, nearest.city, nearest.state].filter(Boolean).join(', ') } : {}) } : prescreen;
  const label = { fontSize: '12px', fontWeight: 700, letterSpacing: '0.5px', color: '#6b7370', marginBottom: '8px' };

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', zIndex: 2000, padding: '4vh 16px', overflowY: 'auto' }}>
      <div {...dialog} style={{ background: 'linear-gradient(180deg, #1a1f1d 0%, #141918 100%)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '24px', padding: '30px', width: '780px', maxWidth: '100%', animation: 'slideUp 0.25s' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', alignItems: 'flex-start' }}>
          <div style={{ fontSize: '12px', color: '#7dd3c0', fontWeight: 700, letterSpacing: '0.5px' }}>{nctId} · CLINICALTRIALS.GOV</div>
          <button onClick={onClose} aria-label="Close" style={{ background: 'transparent', border: 'none', color: '#6b7370', fontSize: '26px', cursor: 'pointer', lineHeight: 1 }}>×</button>
        </div>
        {failed && <EmptyState icon="🔍" title="That study could not be loaded" body="It may have been withdrawn from the registry. Try the finder again." />}
        {!trial && !failed && <div style={{ padding: '60px 0', textAlign: 'center', color: '#6b7370' }}>Loading study…</div>}
        {trial && (
          <>
            <h2 style={{ fontFamily: '"Fraunces", serif', fontSize: '26px', color: '#fff', margin: '8px 0 12px', lineHeight: 1.3 }}>{trial.title}</h2>
            <TrialChips trial={trial} />
            <p style={{ fontSize: '13px', color: '#6b7370', margin: '10px 0 18px' }}>{[trial.sponsor, trial.enrollment ? `${fmtCount(trial.enrollment)} participants planned` : null, trial.interventions.slice(0, 3).map(i => i.name).join(', ')].filter(Boolean).join(' · ')}</p>
            {trial.description && <p style={{ fontSize: '14px', color: '#c8cecb', lineHeight: 1.7, marginBottom: '22px' }}>{trial.description}</p>}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '22px' }}>
              {[['Ages', trial.ages], ['Sex', sexLabel(trial.sex)], ['Healthy volunteers', trial.healthyVolunteers === true ? 'Accepted' : trial.healthyVolunteers === false ? 'Not accepted' : 'Not stated']].map(([k, v]) => (
                <div key={k} style={{ padding: '14px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '12px' }}>
                  <div style={{ fontSize: '11px', color: '#6b7370', marginBottom: '4px' }}>{k}</div>
                  <div style={{ fontSize: '15px', color: '#fff', fontWeight: 600 }}>{v}</div>
                </div>
              ))}
            </div>

            <div style={label}>WHO CAN TAKE PART</div>
            <CriteriaList title="YOU MAY QUALIFY IF" items={trial.eligibility.criteria.inclusion} tone="#7dd3c0" />
            <CriteriaList title="YOU MAY NOT QUALIFY IF" items={trial.eligibility.criteria.exclusion} tone="#e57373" />
            {trial.eligibility.criteria.inclusion.length + trial.eligibility.criteria.exclusion.length === 0 && <p style={{ fontSize: '13px', color: '#6b7370', marginBottom: '18px' }}>The sponsor has not published detailed criteria. The study team will go through them with you.</p>}

            <div style={label}>WHERE {openSiteList.length > 0 ? `· ${openSiteList.length} OPEN SITE${openSiteList.length === 1 ? '' : 'S'}` : ''}</div>
            {sites.length === 0 && <p style={{ fontSize: '13px', color: '#6b7370', marginBottom: '18px' }}>No sites are listed yet.</p>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '8px' }}>
              {siteList.map((s, i) => (
                <div key={i} style={{ padding: '12px 14px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '14px', color: '#fff', fontWeight: 500 }}>{s.facility || 'Study site'}</div>
                    <div style={{ fontSize: '12px', color: '#6b7370' }}>{[s.city, s.state, s.country].filter(Boolean).join(', ')}</div>
                    {(s.contacts || []).filter(c => c.email || c.phone).slice(0, 2).map((c, j) => (
                      <div key={j} style={{ fontSize: '12px', color: '#a0a8a4', marginTop: '4px' }}>{[c.name, c.role].filter(Boolean).join(' · ')}{c.email && <> · <a href={`mailto:${c.email}`} style={{ color: '#7dd3c0' }}>{c.email}</a></>}{c.phone && <> · {c.phone}</>}</div>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexShrink: 0 }}>
                    {s.distanceMiles != null && <span style={{ fontSize: '13px', color: '#fff', fontWeight: 600 }}>{fmtCount(s.distanceMiles)} mi</span>}
                    <Chip color={s.open ? '#7dd3c0' : '#6b7370'}>{s.open ? 'Open' : (s.status || 'Closed').replace(/_/g, ' ').toLowerCase()}</Chip>
                  </div>
                </div>
              ))}
            </div>
            {sites.length > siteList.length && <button onClick={() => setAllSites(true)} style={{ background: 'transparent', border: 'none', color: '#7dd3c0', fontSize: '13px', cursor: 'pointer', padding: 0, marginBottom: '14px' }}>Show all {sites.length} sites</button>}

            <div style={{ ...label, marginTop: '14px' }}>STUDY TEAM</div>
            {trial.contactsLocked ? (
              <div style={{ padding: '14px 16px', background: 'rgba(125,211,192,0.06)', border: '1px solid rgba(125,211,192,0.2)', borderRadius: '12px', fontSize: '13px', color: '#a0a8a4', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                <span>Create a free account to see the study team's contact details, or let us pass your interest to them.</span>
                <button onClick={() => requireAuth('signup')} style={smallOutline}>Create account</button>
              </div>
            ) : (
              <div style={{ fontSize: '13px', color: '#a0a8a4', marginBottom: '20px', lineHeight: 1.7 }}>
                {(trial.contacts || []).map((c, i) => <div key={i}>{[c.name, c.role].filter(Boolean).join(' · ')}{c.email && <> · <a href={`mailto:${c.email}`} style={{ color: '#7dd3c0' }}>{c.email}</a></>}{c.phone && <> · {c.phone}</>}</div>)}
                {(trial.investigators || []).slice(0, 3).map((o, i) => <div key={`o${i}`}>{o.name}{o.role ? ` · ${o.role}` : ''}{o.affiliation ? ` · ${o.affiliation}` : ''}</div>)}
                {(trial.contacts || []).length + (trial.investigators || []).length === 0 && <span style={{ color: '#6b7370' }}>No central contact is listed — see the site contacts above.</span>}
              </div>
            )}

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
              {trial.isOpen && <LeadButton kind="study_interest" entityType="clinical_trials" entityId={trial.id} entityTitle={`${trial.nctId} — ${trial.title}`} prescreen={leadPrescreen} label="I'm interested — contact me" style={{ padding: '13px 24px' }} />}
              <button onClick={() => { window.location.href = `/trials/${trial.nctId}`; }} style={{ ...sharedStyles.buttonOutline, padding: '13px 20px' }}>Full record</button>
              <SaveButton entityType="clinical_trials" entityId={trial.id} entityTitle={trial.title} style={{ padding: '13px 20px' }} />
              <button onClick={() => openExternal(trial.url)} style={{ background: 'transparent', border: 'none', color: '#a0a8a4', fontSize: '13px', cursor: 'pointer', textDecoration: 'underline' }}>View on ClinicalTrials.gov</button>
            </div>
            <p style={{ fontSize: '12px', color: '#6b7370', marginTop: '18px', lineHeight: 1.6 }}>Neuly shows the registry record as the sponsor published it. This is not medical advice and not a determination of eligibility — only the study team can confirm whether you qualify. Taking part in research is always voluntary.</p>
          </>
        )}
      </div>
    </div>
  );
};

// Holds the "which study is open" state for any list of study cards
const useTrialDetail = (origin, prescreen, initialNct = null) => {
  const [openNct, setOpenNct] = useState(initialNct);
  const open = (trial) => { trackView('clinical_trials', trial.id, trial.title); setOpenNct(trial.nctId); };
  const modal = openNct ? <TrialDetailModal nctId={openNct} origin={origin} prescreen={prescreen} onClose={() => setOpenNct(null)} /> : null;
  return { open, modal };
};

// ------------------------------------------------------------
// Spotlight strips
// ------------------------------------------------------------

// "Recruiting now" — homepage, and reusable for a substance, condition or sponsor
const RecruitingSpotlightSection = ({ setCurrentPage, substance, condition, sponsor, limit = 6, title, subtitle, bare }) => {
  const [items, setItems] = useState(null);
  const overview = useRecruitingOverview();
  const detail = useTrialDetail();
  useEffect(() => {
    let cancelled = false;
    api.get(`/recruiting/spotlights${qs({ substance, condition, sponsor, limit })}`).then(d => { if (!cancelled) setItems((d && d.data) || []); });
    return () => { cancelled = true; };
  }, [substance, condition, sponsor, limit]);
  if (items && items.length === 0) return null;

  const grid = (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
      {(items || Array.from({ length: Math.min(limit, 3) })).map((t, i) => t
        ? <TrialCardView key={t.id} trial={t} spotlight={t.spotlight} onOpen={detail.open} />
        : <div key={i} style={{ ...sharedStyles.card, height: '240px', opacity: 0.5 }} />)}
    </div>
  );
  if (bare) return <>{grid}{detail.modal}</>;

  return (
    <section style={sharedStyles.section}>
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}><LivePill label="RECRUITING NOW" /></div>
      <h2 style={sharedStyles.sectionTitle}>{title || 'Studies looking for participants'}</h2>
      <p style={sharedStyles.sectionSubtitle}>{subtitle || (overview
        ? `${fmtCount(overview.recruiting)} studies are enrolling right now at ${fmtCount(overview.openSites)} sites in ${overview.countries} countries. Find the ones you could join.`
        : 'Studies that are enrolling right now, straight from ClinicalTrials.gov. Find the ones you could join.')}</p>
      {overview && !substance && !condition && (
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center', marginBottom: '32px' }}>
          {overview.byCondition.slice(0, 8).map(c => (
            <button key={c.slug} onClick={() => { window.history.pushState({}, '', `/find-a-trial?condition=${c.slug}`); setCurrentPage('find-a-trial'); window.scrollTo(0, 0); }}
              style={{ padding: '8px 14px', fontSize: '13px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '999px', color: '#c8cecb', cursor: 'pointer' }}>
              {c.label} <span style={{ color: '#6b7370' }}>{c.count}</span>
            </button>
          ))}
        </div>
      )}
      {grid}
      <div style={{ textAlign: 'center', marginTop: '36px' }}>
        <button onClick={() => { setCurrentPage('find-a-trial'); window.scrollTo(0, 0); }} style={sharedStyles.button}>Find a study near me</button>
      </div>
      {detail.modal}
    </section>
  );
};

// Dashboard card: studies matching the member's saved trial-match profile
const MatchedTrialsCard = ({ setCurrentPage }) => {
  const [state, setState] = useState(null);
  const detail = useTrialDetail();
  useEffect(() => {
    let cancelled = false;
    api.get('/recruiting/profile/matches?limit=3').then(d => { if (!cancelled) setState(d || { data: [], total: 0, hasProfile: false }); });
    return () => { cancelled = true; };
  }, []);
  if (!state) return null;
  const goFinder = () => { setCurrentPage('find-a-trial'); window.scrollTo(0, 0); };
  return (
    <div style={{ ...sharedStyles.card, marginBottom: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '16px', flexWrap: 'wrap' }}>
        <div>
          <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#fff' }}>{state.hasProfile ? `Studies that match you${state.total ? ` · ${state.total}` : ''}` : 'Get matched to recruiting studies'}</h3>
          <p style={{ fontSize: '13px', color: '#6b7370', marginTop: '4px' }}>{state.hasProfile ? 'From your trial-match profile. We email you when a new one opens.' : 'Tell us your age, location and what you are looking for — we will show the studies you could join and tell you when new ones open.'}</p>
        </div>
        <button onClick={goFinder} style={smallOutline}>{state.hasProfile ? 'Open the trial finder' : 'Set up my profile'}</button>
      </div>
      {state.hasProfile && state.data.length === 0 && <p style={{ fontSize: '13px', color: '#6b7370' }}>Nothing open matches right now. Widen your radius or conditions in the finder, or wait for our email.</p>}
      {state.data.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
          {state.data.map(m => <TrialCardView key={m.trial.id} trial={m.trial} match={m} onOpen={detail.open} compact />)}
        </div>
      )}
      {detail.modal}
    </div>
  );
};

// ------------------------------------------------------------
// TRIAL FINDER  (/find-a-trial — public)
// ------------------------------------------------------------
const RADIUS_OPTIONS = [[25, '25 miles'], [50, '50 miles'], [100, '100 miles'], [250, '250 miles'], [500, '500 miles'], [3000, 'Anywhere']];
const FINDER_SUBSTANCES = ['Psilocybin', 'MDMA', 'Ketamine', 'LSD', 'DMT', 'Ibogaine', 'Ayahuasca', 'Cannabis', 'Kratom'];

const TrialFinderPage = ({ user, openAuth, setCurrentPage }) => {
  const isMobile = useIsMobile();
  const overview = useRecruitingOverview();
  const initial = (() => {
    const p = new URLSearchParams(window.location.search);
    return {
      conditions: (p.get('condition') || p.get('conditions') || '').split(',').map(s => s.trim()).filter(Boolean),
      substance: p.get('substance') || '', state: p.get('state') || '', zip: p.get('zip') || '',
      age: p.get('age') || '', sex: '', healthy: false, radius: 100, customCondition: ''
    };
  })();
  const [form, setForm] = useState(initial);
  const [coords, setCoords] = useState(null); // { lat, lng } from the browser
  const [locating, setLocating] = useState(false);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState(null);
  const [profileOpts, setProfileOpts] = useState({ consent: false, notify: true, share: false });
  const [savingProfile, setSavingProfile] = useState(false);
  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const conditionList = () => [...form.conditions, ...(form.customCondition.trim() ? [form.customCondition.trim()] : [])];
  const queryFor = (f, c) => ({
    age: f.age, sex: f.sex, healthy: f.healthy ? 'true' : '', conditions: [...f.conditions, ...(f.customCondition.trim() ? [f.customCondition.trim()] : [])],
    substances: f.substance, radius: f.radius,
    ...(c ? { lat: c.lat, lng: c.lng } : f.zip ? { zip: f.zip } : f.state ? { state: f.state } : {})
  });
  const origin = coords ? { lat: coords.lat, lng: coords.lng } : form.zip ? { zip: form.zip } : form.state ? { state: form.state } : null;
  const prescreen = { age: form.age ? Number(form.age) : undefined, sex: form.sex || undefined, healthy: form.healthy || undefined, conditions: conditionList() };
  // Deep link from the server-rendered trial pages: /find-a-trial?trial=NCT…
  const detail = useTrialDetail(origin, prescreen, (new URLSearchParams(window.location.search).get('trial') || '').toUpperCase() || null);

  const search = async (f = form, c = coords) => {
    setLoading(true);
    const data = await api.get(`/recruiting/match${qs(queryFor(f, c))}`);
    setResults(data || { data: [], total: 0, failed: true });
    setLoading(false);
  };

  // First load: the member's saved profile if there is one, else whatever the URL asked for
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let f = initial;
      if (user) {
        const res = await api.get('/recruiting/profile');
        if (cancelled) return;
        const p = res && res.profile;
        if (p) {
          setProfile(p);
          setProfileOpts({ consent: true, notify: p.notify, share: p.shareWithRecruiters });
          if (initial.conditions.length === 0 && !initial.substance && !initial.state) {
            f = { ...initial, conditions: p.conditions || [], substance: (p.substances || [])[0] || '', age: p.age != null ? String(p.age) : '', sex: p.sex || '', healthy: p.healthy === true, zip: p.zip || '', state: p.zip ? '' : (p.state || ''), radius: p.radiusMiles || 100 };
            setForm(f);
          }
        } else { setProfile(null); }
      }
      if (!cancelled) search(f, null);
    })();
    return () => { cancelled = true; };
  }, [user && user.id]);

  const useMyLocation = () => {
    if (!navigator.geolocation) { notify('Your browser cannot share a location — enter a ZIP instead', 'error'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => { const c = { lat: Math.round(pos.coords.latitude * 100) / 100, lng: Math.round(pos.coords.longitude * 100) / 100 }; setCoords(c); setLocating(false); search(form, c); },
      () => { setLocating(false); notify('We could not get your location — enter a ZIP or pick a state', 'error'); },
      { maximumAge: 600000, timeout: 10000 }
    );
  };

  const toggleCondition = (slug) => set('conditions', form.conditions.includes(slug) ? form.conditions.filter(c => c !== slug) : [...form.conditions, slug]);

  const saveProfile = async () => {
    if (!user) { openAuth('signup'); return; }
    if (!profileOpts.consent) { notify('Please tick the consent box to save your profile', 'error'); return; }
    setSavingProfile(true);
    try {
      const res = await api.send('PUT', '/recruiting/profile', { ...queryFor(form, coords), conditions: conditionList(), substances: form.substance ? [form.substance] : [], healthy: form.healthy, consent: true, notify: profileOpts.notify, shareWithRecruiters: profileOpts.share });
      setProfile(res.profile);
      notify(res.locationUnresolved ? 'Profile saved — we could not place that ZIP, so matches are not filtered by distance' : 'Profile saved. We will email you when a matching study opens.');
    } catch (err) { notify(err.message, 'error'); }
    setSavingProfile(false);
  };
  const deleteProfile = async () => {
    try { await api.del('/recruiting/profile'); setProfile(null); setProfileOpts({ consent: false, notify: true, share: false }); notify('Your trial-match profile was deleted'); } catch (err) { notify(err.message, 'error'); }
  };

  const conditions = (overview && overview.conditions) || [];
  const shownConditions = conditions.filter(c => c.count > 0 || form.conditions.includes(c.slug));
  const labelStyle = { fontSize: '12px', fontWeight: 700, letterSpacing: '0.5px', color: '#6b7370', marginBottom: '8px', display: 'block' };
  const panel = { ...sharedStyles.card, padding: isMobile ? '20px' : '24px' };

  return (
    <div style={pageShell(isMobile)}>
      <div style={pageInner(isMobile)}>
        <div style={{ textAlign: 'center', marginBottom: '36px' }}>
          <div style={{ display: 'inline-flex', marginBottom: '14px' }}><LivePill label="RECRUITING NOW" /></div>
          <h1 style={{ fontFamily: '"Fraunces", serif', fontSize: isMobile ? '32px' : '44px', fontWeight: 600, color: '#fff', marginBottom: '12px' }}>Find a study you could join</h1>
          <p style={{ fontSize: isMobile ? '15px' : '18px', color: '#a0a8a4', maxWidth: '680px', margin: '0 auto', lineHeight: 1.6 }}>
            {overview ? `${fmtCount(overview.recruiting)} studies are enrolling now and ${fmtCount(overview.notYetRecruiting)} more open soon, across ${fmtCount(overview.openSites)} sites in ${overview.countries} countries.` : 'Every psychedelic and natural-medicine study that is enrolling.'} Answer a few questions and we will show the ones that fit — nothing is saved unless you ask.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '380px 1fr', gap: '24px', alignItems: 'start' }}>
          {/* ---- The questions ---- */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', position: isMobile ? 'static' : 'sticky', top: '96px' }}>
            <form onSubmit={(e) => { e.preventDefault(); search(); }} style={panel}>
              <div style={labelStyle}>WHAT ARE YOU LOOKING FOR HELP WITH?</div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '10px' }}>
                {shownConditions.slice(0, 14).map(c => {
                  const on = form.conditions.includes(c.slug);
                  return <button type="button" key={c.slug} aria-pressed={on} onClick={() => toggleCondition(c.slug)} style={{ padding: '7px 12px', fontSize: '13px', borderRadius: '999px', cursor: 'pointer', background: on ? 'rgba(125,211,192,0.16)' : 'rgba(255,255,255,0.04)', border: `1px solid ${on ? 'rgba(125,211,192,0.5)' : 'rgba(255,255,255,0.1)'}`, color: on ? '#7dd3c0' : '#c8cecb' }}>{c.label}</button>;
                })}
              </div>
              <input aria-label="Something else (e.g. cluster headache)" value={form.customCondition} onChange={(e) => set('customCondition', e.target.value)} placeholder="Something else (e.g. cluster headache)" style={{ ...fieldStyle, marginBottom: '10px' }} />
              <label style={{ display: 'flex', gap: '10px', alignItems: 'center', fontSize: '13px', color: '#a0a8a4', cursor: 'pointer', marginBottom: '18px' }}>
                <input type="checkbox" checked={form.healthy} onChange={(e) => set('healthy', e.target.checked)} /> I am a healthy volunteer (no diagnosis)
              </label>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '18px' }}>
                <div><label htmlFor="finder-age" style={labelStyle}>AGE</label><input id="finder-age" type="number" min="0" max="120" value={form.age} onChange={(e) => set('age', e.target.value)} placeholder="e.g. 34" style={fieldStyle} /></div>
                <div><label htmlFor="finder-sex" style={labelStyle}>SEX</label>
                  <select id="finder-sex" value={form.sex} onChange={(e) => set('sex', e.target.value)} style={fieldStyle}>
                    {[['', 'Prefer not to say'], ['female', 'Female'], ['male', 'Male'], ['other', 'Other']].map(([v, l]) => <option key={v} value={v} style={{ background: '#1a1f1d' }}>{l}</option>)}
                  </select>
                </div>
              </div>

              <div style={labelStyle}>WHERE ARE YOU?</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                <input aria-label="US ZIP code" value={form.zip} onChange={(e) => { setCoords(null); setForm(prev => ({ ...prev, zip: e.target.value.replace(/[^\d]/g, '').slice(0, 5), state: '' })); }} inputMode="numeric" placeholder="US ZIP code" style={fieldStyle} />
                <select aria-label="State" value={form.state} onChange={(e) => { setCoords(null); setForm(prev => ({ ...prev, state: e.target.value, zip: '' })); }} style={fieldStyle}>
                  <option value="" style={{ background: '#1a1f1d' }}>or a state</option>
                  {((overview && overview.states) || []).map(s => <option key={s.abbr} value={s.name} style={{ background: '#1a1f1d' }}>{s.name}</option>)}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '18px' }}>
                <button type="button" onClick={useMyLocation} disabled={locating} style={{ ...smallOutline, padding: '11px 12px', color: coords ? '#0a0f0d' : '#7dd3c0', background: coords ? '#7dd3c0' : 'transparent' }}>{locating ? 'Locating…' : coords ? '✓ Using my location' : '📍 Use my location'}</button>
                <select aria-label="Distance" value={form.radius} onChange={(e) => set('radius', Number(e.target.value))} disabled={!coords && !form.zip} style={{ ...fieldStyle, opacity: !coords && !form.zip ? 0.5 : 1 }}>
                  {RADIUS_OPTIONS.map(([v, l]) => <option key={v} value={v} style={{ background: '#1a1f1d' }}>Within {l.toLowerCase()}</option>)}
                </select>
              </div>

              <label htmlFor="finder-medicine" style={labelStyle}>A PARTICULAR MEDICINE? (OPTIONAL)</label>
              <select id="finder-medicine" value={form.substance} onChange={(e) => set('substance', e.target.value)} style={{ ...fieldStyle, marginBottom: '18px' }}>
                <option value="" style={{ background: '#1a1f1d' }}>Any</option>
                {FINDER_SUBSTANCES.map(s => <option key={s} value={s} style={{ background: '#1a1f1d' }}>{s}</option>)}
              </select>
              <button type="submit" disabled={loading} style={{ ...sharedStyles.button, width: '100%', padding: '14px', opacity: loading ? 0.6 : 1 }}>{loading ? 'Searching…' : 'Show matching studies'}</button>
            </form>

            {/* ---- The registry ---- */}
            <div style={panel}>
              <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#fff', marginBottom: '6px' }}>{profile ? '✓ You are on the match list' : 'Tell me when a matching study opens'}</h3>
              <p style={{ fontSize: '13px', color: '#a0a8a4', lineHeight: 1.6, marginBottom: '14px' }}>{profile ? `Saved ${new Date(profile.updatedAt).toLocaleDateString()}. Change your answers above and save again to update it.` : 'Save these answers as your trial-match profile. New studies open every week — we will email you the ones that fit.'}</p>
              <label style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', fontSize: '13px', color: '#a0a8a4', lineHeight: 1.5, cursor: 'pointer', marginBottom: '8px' }}>
                <input type="checkbox" checked={profileOpts.notify} onChange={(e) => setProfileOpts({ ...profileOpts, notify: e.target.checked })} style={{ marginTop: '3px' }} /><span>Email me when a matching study opens</span>
              </label>
              <label style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', fontSize: '13px', color: '#a0a8a4', lineHeight: 1.5, cursor: 'pointer', marginBottom: '8px' }}>
                <input type="checkbox" checked={profileOpts.share} onChange={(e) => setProfileOpts({ ...profileOpts, share: e.target.checked })} style={{ marginTop: '3px' }} /><span>Neuly's recruiting team may contact me about studies I appear to match (optional)</span>
              </label>
              <label style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', fontSize: '13px', color: '#a0a8a4', lineHeight: 1.5, cursor: 'pointer', marginBottom: '14px' }}>
                <input type="checkbox" checked={profileOpts.consent} onChange={(e) => setProfileOpts({ ...profileOpts, consent: e.target.checked })} style={{ marginTop: '3px' }} /><span>I agree that Neuly may store these answers (age, sex, conditions of interest and approximate location) to match me to studies. I can delete them at any time. <a href="/privacy" target="_blank" style={{ color: '#7dd3c0' }}>Privacy policy</a></span>
              </label>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button onClick={saveProfile} disabled={savingProfile} style={{ ...sharedStyles.button, padding: '12px 22px', fontSize: '14px', opacity: savingProfile ? 0.6 : 1 }}>{!user ? 'Create a free account to save' : profile ? 'Update my profile' : 'Save my profile'}</button>
                {profile && <button onClick={deleteProfile} style={{ background: 'transparent', border: 'none', color: '#e57373', fontSize: '13px', cursor: 'pointer' }}>Delete my profile</button>}
              </div>
            </div>
          </div>

          {/* ---- The matches ---- */}
          <div style={{ minWidth: 0 }}>
            {results && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '12px', marginBottom: '16px', flexWrap: 'wrap' }}>
                <h2 style={{ fontSize: '20px', fontWeight: 600, color: '#fff' }}>{fmtCount(results.total)} {results.total === 1 ? 'study' : 'studies'} you could join</h2>
                <span style={{ fontSize: '13px', color: '#6b7370' }}>{results.location ? `Within ${results.radiusMiles >= 3000 ? 'any distance' : `${results.radiusMiles} mi`} of ${results.location.label}` : 'Anywhere'}</span>
              </div>
            )}
            {results && results.locationUnresolved && <div style={{ padding: '12px 16px', background: 'rgba(240,183,117,0.08)', border: '1px solid rgba(240,183,117,0.3)', borderRadius: '12px', fontSize: '13px', color: '#f0b775', marginBottom: '16px' }}>We could not place that ZIP code, so these are not filtered by distance. Try "Use my location" or pick a state.</div>}
            {results && results.location && results.location.precision === 'zip3' && <div style={{ fontSize: '12px', color: '#6b7370', marginBottom: '12px' }}>Distances are measured from the centre of {results.location.label}.</div>}
            {!results && <div style={{ padding: '80px 0', textAlign: 'center', color: '#6b7370' }}>Finding studies…</div>}
            {results && results.failed && <EmptyState icon="📡" title="The finder is offline" body="We could not reach the study database. Please try again in a moment." />}
            {results && !results.failed && results.total === 0 && <EmptyState icon="🔍" title="Nothing open matches yet" body="Try a wider radius, fewer conditions, or any medicine. Or save your profile and we will email you when a matching study opens." />}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {results && results.data.map(m => <TrialCardView key={m.trial.id} trial={m.trial} match={m} onOpen={detail.open} />)}
            </div>
            {results && results.limited && (
              <div style={{ ...sharedStyles.card, marginTop: '16px', textAlign: 'center' }}>
                <h3 style={{ fontSize: '17px', color: '#fff', fontWeight: 600, marginBottom: '6px' }}>{fmtCount(results.total - results.data.length)} more studies match</h3>
                <p style={{ fontSize: '14px', color: '#a0a8a4', marginBottom: '16px' }}>Create a free account to see every match, the study teams' contact details, and get an email when a new one opens.</p>
                <button onClick={() => openAuth('signup')} style={sharedStyles.button}>Create a free account</button>
              </div>
            )}
            {results && <p style={{ fontSize: '12px', color: '#6b7370', marginTop: '20px', lineHeight: 1.6 }}>{results.disclaimer} Source: ClinicalTrials.gov, refreshed hourly.</p>}
          </div>
        </div>
      </div>
      {detail.modal}
    </div>
  );
};
