// ============================================================
// RECRUITING CONSOLE  (/recruiting-console — staff only)
// Targeting: which studies need recruiting help, who to call, and who to
// reach for them. Contacts: the outreach CRM. Participants: people who
// raised their hand. Spotlights: what the site features.
// Data: /api/recruiting/staff/*
// ============================================================

const TIER_COLORS = { hot: '#e57373', warm: '#f0b775', watch: '#a0a8a4' };
const CONTACT_STAGE_LABELS = { new: 'New', researching: 'Researching', contacted: 'Contacted', replied: 'Replied', meeting: 'Meeting', proposal: 'Proposal', partner: 'Partner', not_interested: 'Not interested' };
const PARTICIPANT_STAGE_LABELS = { new: 'New', contacted: 'Contacted', prescreened: 'Pre-screened', referred: 'Referred to site', enrolled: 'Enrolled', not_eligible: 'Not eligible', withdrawn: 'Withdrawn' };
const CONTACT_KIND_LABELS = { study_contact: 'Study contact', site_contact: 'Site contact', investigator: 'Investigator', sponsor: 'Sponsor', other: 'Other' };
const consoleCard = { ...sharedStyles.card, padding: '20px' };
const cellLabel = { fontSize: '11px', fontWeight: 700, letterSpacing: '0.5px', color: '#6b7370', marginBottom: '6px' };
const selectStyle = { ...fieldStyle, width: 'auto', padding: '10px 12px', fontSize: '13px' };
const optStyle = { background: '#1a1f1d' };
const copyText = (text, what = 'Copied') => { navigator.clipboard.writeText(text).then(() => notify(what), () => notify('Could not copy', 'error')); };
const exportHref = (path, params) => `${API_BASE_URL}/recruiting/staff/${path}${qs({ ...params, format: 'csv' })}`;

const ScoreBadge = ({ opportunity }) => (
  <div title={opportunity.signals.join(' · ')} style={{ width: '46px', height: '46px', borderRadius: '12px', flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: `${TIER_COLORS[opportunity.tier]}1f`, border: `1px solid ${TIER_COLORS[opportunity.tier]}55` }}>
    <span style={{ fontSize: '17px', fontWeight: 700, color: TIER_COLORS[opportunity.tier], lineHeight: 1 }}>{opportunity.score}</span>
    <span style={{ fontSize: '9px', fontWeight: 700, color: TIER_COLORS[opportunity.tier], letterSpacing: '0.5px' }}>{opportunity.tier.toUpperCase()}</span>
  </div>
);

const StageBar = ({ stages, labels, active, onPick }) => (
  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
    <button onClick={() => onPick('')} style={{ padding: '8px 14px', fontSize: '13px', borderRadius: '10px', cursor: 'pointer', background: !active ? 'rgba(125,211,192,0.16)' : 'rgba(255,255,255,0.04)', border: `1px solid ${!active ? 'rgba(125,211,192,0.5)' : 'rgba(255,255,255,0.1)'}`, color: !active ? '#7dd3c0' : '#c8cecb' }}>All <strong>{Object.values(stages || {}).reduce((a, b) => a + b, 0)}</strong></button>
    {Object.keys(labels).map(st => (
      <button key={st} onClick={() => onPick(st)} style={{ padding: '8px 14px', fontSize: '13px', borderRadius: '10px', cursor: 'pointer', background: active === st ? 'rgba(125,211,192,0.16)' : 'rgba(255,255,255,0.04)', border: `1px solid ${active === st ? 'rgba(125,211,192,0.5)' : 'rgba(255,255,255,0.1)'}`, color: active === st ? '#7dd3c0' : '#c8cecb' }}>{labels[st]} <strong>{(stages && stages[st]) || 0}</strong></button>
    ))}
  </div>
);

// ---- Targets ------------------------------------------------------------

const outreachMailto = (contact, trial) => {
  const first = (contact.name || '').split(/[ ,]/)[0];
  const subject = `${trial.nctId}: helping your study reach people who are looking for it`;
  const body = [
    `Hi ${first && !/^(study|program|clinical|research|site|contact)/i.test(first) ? first : 'there'},`,
    '',
    `I'm with Neuly, a research platform for psychedelic and natural-medicine science. Your study ${trial.nctId} ("${trial.title}") is listed with us, and people looking for studies like it use our trial finder every day.`,
    '',
    'We can spotlight the study to the people most likely to qualify near your sites and pass interested, pre-screened volunteers to your team. Would a short call this week be useful?',
    '',
    `Your listing: ${window.location.origin}/trials/${trial.nctId}`,
    '',
    'Best,'
  ].join('\n');
  return `mailto:${contact.email || ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
};

const TargetDetail = ({ nctId, onClose, onChanged }) => {
  const detail = useFetch(`/recruiting/staff/targets/${nctId}`);
  const dialog = useDialog(onClose, `Study ${nctId}`);
  const [candidates, setCandidates] = useState(null);
  const [spot, setSpot] = useState({ headline: '', blurb: '', sponsored: false, priority: 0, endsAt: '' });
  const d = detail.data;
  const importContacts = async () => {
    try { const res = await api.post('/recruiting/staff/contacts/import', { nctIds: [nctId] }); notify(`${res.created} contacts added, ${res.linked} linked`); detail.reload(); onChanged && onChanged(); } catch (err) { notify(err.message, 'error'); }
  };
  const loadCandidates = async () => {
    try { setCandidates(await api.send('GET', `/recruiting/staff/candidates?nctId=${nctId}`)); } catch (err) { notify(err.message, 'error'); }
  };
  const saveSpotlight = async () => {
    try { await api.send('PUT', `/recruiting/staff/spotlights/${nctId}`, { ...spot, endsAt: spot.endsAt || null }); notify('Study is now spotlighted across the site'); onChanged && onChanged(); } catch (err) { notify(err.message, 'error'); }
  };
  const block = { padding: '16px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '14px', marginBottom: '14px' };

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 2000, display: 'flex', justifyContent: 'flex-end' }}>
      <div {...dialog} style={{ width: '760px', maxWidth: '100%', height: '100%', overflowY: 'auto', background: '#141918', borderLeft: '1px solid rgba(255,255,255,0.1)', padding: '28px', animation: 'fadeIn 0.2s' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
          <div style={{ fontSize: '12px', color: '#7dd3c0', fontWeight: 700, letterSpacing: '0.5px' }}>{nctId} · TARGET BRIEF</div>
          <button onClick={onClose} aria-label="Close" style={{ background: 'transparent', border: 'none', color: '#6b7370', fontSize: '26px', cursor: 'pointer', lineHeight: 1 }}>×</button>
        </div>
        {detail.loading && !d && <div style={{ padding: '60px 0', color: '#6b7370', textAlign: 'center' }}>Loading…</div>}
        {detail.error && <EmptyState icon="⚠️" title="Could not load this study" body={detail.error} />}
        {d && (
          <>
            <h2 style={{ fontFamily: '"Fraunces", serif', fontSize: '24px', color: '#fff', margin: '8px 0 10px', lineHeight: 1.3 }}>{d.trial.title}</h2>
            <TrialChips trial={d.trial} />
            <p style={{ fontSize: '13px', color: '#6b7370', margin: '10px 0 18px' }}>{[d.trial.sponsor, d.trial.sponsorClass, d.trial.enrollment ? `target ${fmtCount(d.trial.enrollment)}` : null].filter(Boolean).join(' · ')} · <a href={`/trials/${nctId}`} target="_blank" rel="noreferrer" style={{ color: '#7dd3c0' }}>Neuly page</a> · <a href={d.trial.url} target="_blank" rel="noreferrer" style={{ color: '#7dd3c0' }}>ClinicalTrials.gov</a></p>

            <div style={{ ...block, display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
              <ScoreBadge opportunity={d.opportunity} />
              <div style={{ flex: 1 }}>
                <div style={cellLabel}>WHY THIS STUDY</div>
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {d.opportunity.signals.length === 0 && <li style={{ fontSize: '13px', color: '#6b7370' }}>No pressure signals — open and on schedule.</li>}
                  {d.opportunity.signals.map((s, i) => <li key={i} style={{ fontSize: '13px', color: '#c8cecb' }}>• {s}</li>)}
                </ul>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '14px' }}>
              {[['Open sites', `${d.opportunity.metrics.openSites} / ${d.opportunity.metrics.totalSites}`],
                ['Months left', d.opportunity.metrics.monthsToPrimaryCompletion != null ? Math.round(d.opportunity.metrics.monthsToPrimaryCompletion) : '—'],
                ['Needed / month', d.opportunity.metrics.enrollPerMonth != null ? d.opportunity.metrics.enrollPerMonth : '—'],
                ['Neuly leads', d.demand.leads], ['Member views', d.demand.memberViews], ['Registry matches', d.demand.registryCandidates],
                ['Contacts on record', d.opportunity.metrics.contactCount], ['In CRM', d.crmContacts.length]].map(([k, v]) => (
                <div key={k} style={{ padding: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '12px' }}>
                  <div style={{ fontSize: '11px', color: '#6b7370' }}>{k}</div>
                  <div style={{ fontSize: '18px', color: '#fff', fontWeight: 600 }}>{v}</div>
                </div>
              ))}
            </div>

            <div style={block}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', gap: '10px', flexWrap: 'wrap' }}>
                <div style={{ ...cellLabel, marginBottom: 0 }}>WHO TO CONTACT ({d.contacts.length})</div>
                <button onClick={importContacts} style={{ ...smallOutline, padding: '8px 14px' }}>Add all to CRM</button>
              </div>
              {d.contacts.length === 0 && <p style={{ fontSize: '13px', color: '#6b7370' }}>The registry lists no contact for this study.</p>}
              {d.contacts.map((c, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', padding: '8px 0', borderTop: i ? '1px solid rgba(255,255,255,0.05)' : 'none', alignItems: 'center', flexWrap: 'wrap' }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '14px', color: '#fff' }}>{c.name || c.email} <span style={{ fontSize: '12px', color: '#6b7370' }}>· {c.role || CONTACT_KIND_LABELS[c.kind]}</span></div>
                    <div style={{ fontSize: '12px', color: '#a0a8a4' }}>{[c.organization, [c.city, c.state].filter(Boolean).join(', '), c.phone].filter(Boolean).join(' · ')}</div>
                  </div>
                  {c.email && <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                    <button onClick={() => copyText(c.email, 'Email copied')} style={{ ...smallOutline, padding: '6px 12px', fontSize: '12px' }}>Copy</button>
                    <a href={outreachMailto(c, d.trial)} style={{ ...smallOutline, padding: '6px 12px', fontSize: '12px', textDecoration: 'none' }}>Draft email</a>
                  </div>}
                </div>
              ))}
            </div>

            <div style={block}>
              <div style={cellLabel}>AUDIENCE — WHO TO REACH</div>
              <p style={{ fontSize: '14px', color: '#c8cecb', marginBottom: '10px' }}>Ages {d.brief.audience.ages} · {sexLabel(d.brief.audience.sex)} · {d.brief.audience.healthyVolunteers ? 'healthy volunteers accepted' : 'must have the condition'} · {(d.brief.audience.conditionGroups.length ? d.brief.audience.conditionGroups : d.brief.audience.conditions).slice(0, 4).join(', ')}</p>
              {d.brief.keyExclusions.length > 0 && <><div style={cellLabel}>SCREEN OUT EARLY</div><ul style={{ listStyle: 'none', marginBottom: '12px' }}>{d.brief.keyExclusions.slice(0, 4).map((x, i) => <li key={i} style={{ fontSize: '12px', color: '#a0a8a4', lineHeight: 1.5, marginBottom: '4px' }}>✕ {x.length > 180 ? `${x.slice(0, 177)}…` : x}</li>)}</ul></>}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                <div style={{ ...cellLabel, marginBottom: 0 }}>GEO TARGETS ({d.brief.geoTargets.length} · 50 MI RADIUS)</div>
                {d.brief.geoTargets.length > 0 && <button onClick={() => copyText(d.brief.geoTargets.map(g => [g.city, g.state, g.zip, g.country, g.lat, g.lng, g.radiusMiles].join('\t')).join('\n'), 'Geo targets copied')} style={{ ...smallOutline, padding: '6px 12px', fontSize: '12px' }}>Copy list</button>}
              </div>
              <p style={{ fontSize: '13px', color: '#a0a8a4', margin: '8px 0 12px', lineHeight: 1.6 }}>{d.brief.geoTargets.slice(0, 14).map(g => [g.city, g.state || g.country].filter(Boolean).join(', ')).join(' · ') || 'No open site listed yet'}{d.brief.geoTargets.length > 14 ? ` · +${d.brief.geoTargets.length - 14} more` : ''}</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                <div style={{ ...cellLabel, marginBottom: 0 }}>SEARCH KEYWORDS ({d.brief.keywords.length})</div>
                <button onClick={() => copyText(d.brief.keywords.join('\n'), 'Keywords copied')} style={{ ...smallOutline, padding: '6px 12px', fontSize: '12px' }}>Copy list</button>
              </div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', margin: '8px 0 12px' }}>{d.brief.keywords.slice(0, 14).map(k => <Chip key={k}>{k}</Chip>)}</div>
              <div style={cellLabel}>DRAFT MESSAGING</div>
              {d.brief.messaging.map((m, i) => <p key={i} style={{ fontSize: '13px', color: '#c8cecb', lineHeight: 1.6 }}>{m}</p>)}
              <div style={{ ...cellLabel, marginTop: '12px' }}>CHANNELS</div>
              <ul style={{ listStyle: 'none' }}>{d.brief.channels.map((c, i) => <li key={i} style={{ fontSize: '13px', color: '#a0a8a4', lineHeight: 1.6 }}>• {c}</li>)}</ul>
              <p style={{ fontSize: '12px', color: '#f0b775', marginTop: '12px', lineHeight: 1.5 }}>⚠ {d.brief.compliance}</p>
            </div>

            <div style={block}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <div style={{ ...cellLabel, marginBottom: 0 }}>REGISTRY MEMBERS WHO PRE-MATCH ({d.demand.registryCandidates})</div>
                <button onClick={loadCandidates} style={{ ...smallOutline, padding: '8px 14px' }}>Show them</button>
              </div>
              <p style={{ fontSize: '12px', color: '#6b7370', marginTop: '6px' }}>Only members who opted in to be contacted by Neuly's recruiting team. Viewing this list is logged.</p>
              {candidates && candidates.data.length === 0 && <p style={{ fontSize: '13px', color: '#6b7370', marginTop: '10px' }}>No opted-in member matches yet ({candidates.registrySize} in the registry).</p>}
              {candidates && candidates.data.map(c => (
                <div key={c.userId} style={{ padding: '8px 0', borderTop: '1px solid rgba(255,255,255,0.05)', marginTop: '8px', fontSize: '13px', color: '#c8cecb' }}>
                  {c.name || c.email} · <a href={`mailto:${c.email}`} style={{ color: '#7dd3c0' }}>{c.email}</a>
                  <div style={{ fontSize: '12px', color: '#6b7370' }}>{[c.age != null ? `age ${c.age}` : null, c.sex, c.location, c.distanceMiles != null ? `${c.distanceMiles} mi from the nearest site` : null, (c.conditions || []).join(', ')].filter(Boolean).join(' · ')}</div>
                </div>
              ))}
            </div>

            <div style={block}>
              <div style={cellLabel}>SPOTLIGHT THIS STUDY ON THE SITE</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <input aria-label="Headline (optional — defaults to the study title)" value={spot.headline} onChange={(e) => setSpot({ ...spot, headline: e.target.value })} placeholder="Headline (optional — defaults to the study title)" style={fieldStyle} />
                <textarea aria-label="Plain-language blurb (optional — defaults to the registry summary)" value={spot.blurb} onChange={(e) => setSpot({ ...spot, blurb: e.target.value })} rows={2} placeholder="Plain-language blurb (optional — defaults to the registry summary)" style={{ ...fieldStyle, resize: 'vertical', fontFamily: '"DM Sans", sans-serif' }} />
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <label style={{ fontSize: '13px', color: '#a0a8a4', display: 'flex', gap: '8px', alignItems: 'center' }}><input type="checkbox" checked={spot.sponsored} onChange={(e) => setSpot({ ...spot, sponsored: e.target.checked })} /> Paid placement (labelled "Sponsored")</label>
                  <label style={{ fontSize: '13px', color: '#a0a8a4', display: 'flex', gap: '8px', alignItems: 'center' }}>Ends <input type="date" value={spot.endsAt} onChange={(e) => setSpot({ ...spot, endsAt: e.target.value })} style={{ ...fieldStyle, width: 'auto', padding: '8px 10px' }} /></label>
                  <button onClick={saveSpotlight} style={{ ...sharedStyles.button, padding: '10px 20px', fontSize: '13px', marginLeft: 'auto' }}>Spotlight it</button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

const TargetsTab = ({ overview }) => {
  const [filters, setFilters] = useState({ search: '', substance: '', condition: '', state: '', sponsorClass: '', tier: '', hasEmail: '' });
  const [query, setQuery] = useState(filters);
  const [page, setPage] = useState(1);
  const [openNct, setOpenNct] = useState(null);
  const list = useFetch(`/recruiting/staff/targets${qs({ ...query, page, limit: 40 })}`, [JSON.stringify(query), page]);
  const set = (k, v) => { const next = { ...filters, [k]: v }; setFilters(next); if (k !== 'search') { setQuery(next); setPage(1); } };
  const rows = (list.data && list.data.data) || [];
  const total = (list.data && list.data.total) || 0;
  const tiers = (list.data && list.data.tiers) || {};
  const importShown = async () => {
    try { const res = await api.post('/recruiting/staff/contacts/import', { nctIds: rows.map(r => r.nctId), emailOnly: true }); notify(`${res.created} contacts added to the CRM, ${res.linked} linked`); list.reload(); } catch (err) { notify(err.message, 'error'); }
  };
  return (
    <>
      <p style={{ fontSize: '14px', color: '#a0a8a4', marginBottom: '16px', maxWidth: '820px', lineHeight: 1.6 }}>Open studies ranked by how much they are likely to need recruiting help: time left against the enrolment target, how long they have been open, timeline slips, sponsor type, and whether there is someone to contact. Scores come from the public registry — they are a reason to call, not a diagnosis.</p>
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '14px', alignItems: 'center' }}>
        <form onSubmit={(e) => { e.preventDefault(); setQuery(filters); setPage(1); }} style={{ flex: 1, minWidth: '220px' }}><input aria-label="Search sponsor, title, NCT ID, facility…" value={filters.search} onChange={(e) => set('search', e.target.value)} placeholder="Search sponsor, title, NCT ID, facility…" style={fieldStyle} /></form>
        <select aria-label="Tier" value={filters.tier} onChange={(e) => set('tier', e.target.value)} style={selectStyle}><option value="" style={optStyle}>All tiers</option>{['hot', 'warm', 'watch'].map(t => <option key={t} value={t} style={optStyle}>{t[0].toUpperCase() + t.slice(1)} ({tiers[t] != null ? tiers[t] : '…'})</option>)}</select>
        <select aria-label="Medicine" value={filters.substance} onChange={(e) => set('substance', e.target.value)} style={selectStyle}><option value="" style={optStyle}>Any medicine</option>{((overview && overview.bySubstance) || []).map(s => <option key={s.substance} value={s.substance} style={optStyle}>{s.substance} ({s.count})</option>)}</select>
        <select aria-label="Condition" value={filters.condition} onChange={(e) => set('condition', e.target.value)} style={selectStyle}><option value="" style={optStyle}>Any condition</option>{((overview && overview.byCondition) || []).map(c => <option key={c.slug} value={c.slug} style={optStyle}>{c.label} ({c.count})</option>)}</select>
        <select aria-label="State" value={filters.state} onChange={(e) => set('state', e.target.value)} style={selectStyle}><option value="" style={optStyle}>Any state</option>{((overview && overview.byState) || []).map(s => <option key={s.state} value={s.state} style={optStyle}>{s.state} ({s.count})</option>)}</select>
        <select aria-label="Sponsor type" value={filters.sponsorClass} onChange={(e) => set('sponsorClass', e.target.value)} style={selectStyle}>{[['', 'Any sponsor'], ['INDUSTRY', 'Industry'], ['OTHER', 'Academic / other'], ['NIH', 'NIH'], ['FED', 'Federal'], ['NETWORK', 'Network']].map(([v, l]) => <option key={v} value={v} style={optStyle}>{l}</option>)}</select>
        <label style={{ fontSize: '13px', color: '#a0a8a4', display: 'flex', gap: '6px', alignItems: 'center' }}><input type="checkbox" checked={filters.hasEmail === 'true'} onChange={(e) => set('hasEmail', e.target.checked ? 'true' : '')} /> Has email</label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '12px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '13px', color: '#6b7370' }}>{fmtCount(total)} studies · <span style={{ color: TIER_COLORS.hot }}>{tiers.hot || 0} hot</span> · <span style={{ color: TIER_COLORS.warm }}>{tiers.warm || 0} warm</span> · {tiers.watch || 0} watch</span>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button onClick={importShown} disabled={rows.length === 0} style={{ ...smallOutline, padding: '8px 14px' }}>Add these {rows.length} studies' contacts to CRM</button>
          <a href={exportHref('targets', query)} style={{ ...smallOutline, padding: '8px 14px', textDecoration: 'none' }}>Export CSV</a>
        </div>
      </div>
      {list.error && <EmptyState icon="⚠️" title="Could not load targets" body={list.error} />}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {rows.map(r => (
          <div key={r.id} {...pressable(() => setOpenNct(r.nctId))} style={{ ...consoleCard, display: 'flex', gap: '16px', alignItems: 'flex-start', cursor: 'pointer' }}>
            <ScoreBadge opportunity={r.opportunity} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '15px', fontWeight: 600, color: '#fff', marginBottom: '4px' }}>{r.title}</div>
              <div style={{ fontSize: '12px', color: '#a0a8a4', marginBottom: '6px' }}>{[r.nctId, r.sponsor, r.phase, r.status, r.enrollment ? `target ${fmtCount(r.enrollment)}` : null, r.states.length ? `${r.states.slice(0, 3).join(', ')}${r.states.length > 3 ? ` +${r.states.length - 3}` : ''}` : r.countries.slice(0, 2).join(', ')].filter(Boolean).join(' · ')}</div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {r.opportunity.signals.slice(0, 4).map((s, i) => <span key={i} style={{ fontSize: '11px', color: '#c8cecb', background: 'rgba(255,255,255,0.05)', padding: '3px 8px', borderRadius: '6px' }}>{s}</span>)}
                {r.crmContacts > 0 && <Chip color="#7dd3c0">{r.crmContacts} in CRM</Chip>}
                {r.leads > 0 && <Chip color="#d4a5c9">{r.leads} lead{r.leads === 1 ? '' : 's'}</Chip>}
              </div>
            </div>
            <div style={{ fontSize: '12px', color: '#a0a8a4', textAlign: 'right', flexShrink: 0, maxWidth: '220px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {r.primaryContact ? <>{r.primaryContact.name || '—'}<br /><span style={{ color: r.primaryContact.email ? '#7dd3c0' : '#6b7370' }}>{r.primaryContact.email || r.primaryContact.phone || 'no email listed'}</span></> : <span style={{ color: '#6b7370' }}>No contact listed</span>}
            </div>
          </div>
        ))}
      </div>
      {!list.loading && rows.length === 0 && !list.error && <EmptyState icon="🎯" title="No studies match those filters" body="Loosen a filter to see more targets." />}
      {total > 40 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', alignItems: 'center', marginTop: '20px' }}>
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} style={{ ...smallOutline, opacity: page <= 1 ? 0.4 : 1 }}>← Previous</button>
          <span style={{ fontSize: '13px', color: '#6b7370' }}>Page {page} of {Math.ceil(total / 40)}</span>
          <button disabled={page * 40 >= total} onClick={() => setPage(page + 1)} style={{ ...smallOutline, opacity: page * 40 >= total ? 0.4 : 1 }}>Next →</button>
        </div>
      )}
      {openNct && <TargetDetail nctId={openNct} onClose={() => setOpenNct(null)} onChanged={() => list.reload()} />}
    </>
  );
};

// ---- Sites & geography ----------------------------------------------------

const GeographyTab = ({ overview }) => {
  const geo = useFetch('/recruiting/staff/geography');
  const [siteQuery, setSiteQuery] = useState({ search: '', state: '', openOnly: 'true' });
  const [applied, setApplied] = useState(siteQuery);
  const sites = useFetch(`/recruiting/staff/sites${qs({ ...applied, limit: 60 })}`, [JSON.stringify(applied)]);
  const states = (geo.data && geo.data.states) || [];
  const max = Math.max(1, ...states.map(s => s.openTrials));
  const th = { fontSize: '11px', fontWeight: 700, letterSpacing: '0.5px', color: '#6b7370', textAlign: 'left', padding: '8px 10px' };
  const td = { fontSize: '13px', color: '#c8cecb', padding: '8px 10px', borderTop: '1px solid rgba(255,255,255,0.05)' };
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '20px', alignItems: 'start' }}>
      <div style={consoleCard}>
        <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#fff', marginBottom: '4px' }}>Where studies need people</h3>
        <p style={{ fontSize: '13px', color: '#6b7370', marginBottom: '14px' }}>Open studies and sites by US state, against Neuly members registered for trial matching there. Many studies and few members is where to grow the audience.</p>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><th style={th}>STATE</th><th style={th}>OPEN STUDIES</th><th style={{ ...th, textAlign: 'right' }}>SITES</th><th style={{ ...th, textAlign: 'right' }}>MEMBERS</th></tr></thead>
            <tbody>
              {states.slice(0, 55).map(s => (
                <tr key={s.state}>
                  <td style={td}>{s.state}</td>
                  <td style={td}><div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><div style={{ height: '8px', width: `${Math.max(2, (s.openTrials / max) * 140)}px`, background: '#7dd3c0', borderRadius: '4px', opacity: 0.8 }} /><span>{s.openTrials}</span></div></td>
                  <td style={{ ...td, textAlign: 'right' }}>{s.openSites}</td>
                  <td style={{ ...td, textAlign: 'right', color: s.registeredMembers > 0 ? '#7dd3c0' : '#6b7370' }}>{s.registeredMembers}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {geo.data && geo.data.countries.length > 0 && <p style={{ fontSize: '12px', color: '#6b7370', marginTop: '14px', lineHeight: 1.6 }}>Outside the US: {geo.data.countries.slice(0, 12).map(c => `${c.region} (${c.openTrials})`).join(' · ')}</p>}
      </div>
      <div style={consoleCard}>
        <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#fff', marginBottom: '4px' }}>Site network</h3>
        <p style={{ fontSize: '13px', color: '#6b7370', marginBottom: '14px' }}>Facilities running tracked studies, busiest first. A site with several open studies is one relationship that fills many trials.</p>
        <form onSubmit={(e) => { e.preventDefault(); setApplied(siteQuery); }} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
          <input aria-label="Search facility or city…" value={siteQuery.search} onChange={(e) => setSiteQuery({ ...siteQuery, search: e.target.value })} placeholder="Search facility or city…" style={{ ...fieldStyle, flex: 1, minWidth: '160px' }} />
          <select aria-label="State" value={siteQuery.state} onChange={(e) => { const next = { ...siteQuery, state: e.target.value }; setSiteQuery(next); setApplied(next); }} style={selectStyle}><option value="" style={optStyle}>Any state</option>{((overview && overview.byState) || []).map(s => <option key={s.state} value={s.state} style={optStyle}>{s.state}</option>)}</select>
          <label style={{ fontSize: '13px', color: '#a0a8a4', display: 'flex', gap: '6px', alignItems: 'center' }}><input type="checkbox" checked={siteQuery.openOnly === 'true'} onChange={(e) => { const next = { ...siteQuery, openOnly: e.target.checked ? 'true' : '' }; setSiteQuery(next); setApplied(next); }} /> Open now</label>
        </form>
        <div style={{ fontSize: '12px', color: '#6b7370', marginBottom: '8px' }}>{sites.data ? `${fmtCount(sites.data.total)} facilities` : 'Loading…'}</div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {((sites.data && sites.data.data) || []).map(s => (
            <div key={s.key} style={{ padding: '10px 0', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '14px', color: '#fff' }}>{s.facility}</div>
                <div style={{ fontSize: '12px', color: '#6b7370' }}>{[s.city, s.state, s.country].filter(Boolean).join(', ')} · {s.substances.filter(x => x !== 'Other').slice(0, 4).join(', ')}</div>
                <div style={{ fontSize: '11px', color: '#6b7370', marginTop: '2px' }}>{s.nctIds.slice(0, 6).join(' · ')}</div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontSize: '15px', color: '#7dd3c0', fontWeight: 600 }}>{s.openTrialCount} open</div>
                <div style={{ fontSize: '11px', color: '#6b7370' }}>{s.trialCount} total · {s.contactCount} contacts</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ---- Contacts (outreach CRM) ----------------------------------------------

const ContactPanel = ({ id, onClose, onChanged }) => {
  const contact = useFetch(`/recruiting/staff/contacts/${id}`);
  const dialog = useDialog(onClose, 'Contact');
  const [note, setNote] = useState('');
  const [noteType, setNoteType] = useState('note');
  const c = contact.data;
  const patch = async (body, message) => {
    try { await api.send('PATCH', `/recruiting/staff/contacts/${id}`, body); contact.reload(); onChanged(); if (message) notify(message); } catch (err) { notify(err.message, 'error'); }
  };
  const log = async (e) => {
    e.preventDefault();
    try { await api.post(`/recruiting/staff/contacts/${id}/activities`, { type: noteType, body: note }); setNote(''); contact.reload(); onChanged(); } catch (err) { notify(err.message, 'error'); }
  };
  const remove = async () => {
    if (!window.confirm('Delete this contact and its history?')) return;
    try { await api.del(`/recruiting/staff/contacts/${id}`); onChanged(); onClose(); notify('Contact deleted'); } catch (err) { notify(err.message, 'error'); }
  };
  const ACTIVITY_ICONS = { note: '📝', email: '✉️', call: '📞', meeting: '🤝', stage: '➡️' };
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 2000, display: 'flex', justifyContent: 'flex-end' }}>
      <div {...dialog} style={{ width: '560px', maxWidth: '100%', height: '100%', overflowY: 'auto', background: '#141918', borderLeft: '1px solid rgba(255,255,255,0.1)', padding: '28px', animation: 'fadeIn 0.2s' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ fontSize: '12px', color: '#7dd3c0', fontWeight: 700, letterSpacing: '0.5px' }}>CONTACT</div>
          <button onClick={onClose} aria-label="Close" style={{ background: 'transparent', border: 'none', color: '#6b7370', fontSize: '26px', cursor: 'pointer', lineHeight: 1 }}>×</button>
        </div>
        {!c && <div style={{ padding: '60px 0', color: '#6b7370', textAlign: 'center' }}>{contact.error || 'Loading…'}</div>}
        {c && (
          <>
            <h2 style={{ fontFamily: '"Fraunces", serif', fontSize: '24px', color: '#fff', margin: '6px 0 4px' }}>{c.name || c.email}</h2>
            <p style={{ fontSize: '13px', color: '#a0a8a4', marginBottom: '4px' }}>{[c.role, c.organization].filter(Boolean).join(' · ')}</p>
            <p style={{ fontSize: '13px', color: '#6b7370', marginBottom: '16px' }}>{[[c.city, c.state, c.country].filter(Boolean).join(', '), CONTACT_KIND_LABELS[c.kind], `source: ${c.source}`].filter(Boolean).join(' · ')}</p>
            {c.doNotContact && <div style={{ padding: '10px 14px', background: 'rgba(229,115,115,0.1)', border: '1px solid rgba(229,115,115,0.3)', borderRadius: '10px', color: '#e57373', fontSize: '13px', marginBottom: '14px' }}>Do not contact — this person asked not to hear from us.</div>}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '18px' }}>
              {c.email && !c.doNotContact && <a href={c.studies[0] ? outreachMailto(c, c.studies[0]) : `mailto:${c.email}`} onClick={() => api.post(`/recruiting/staff/contacts/${id}/activities`, { type: 'email', body: 'Opened an email draft' }).then(() => { contact.reload(); onChanged(); }).catch(() => undefined)} style={{ ...sharedStyles.button, padding: '10px 18px', fontSize: '13px', textDecoration: 'none' }}>✉️ Draft email</a>}
              {c.email && <button onClick={() => copyText(c.email, 'Email copied')} style={{ ...smallOutline, padding: '10px 14px' }}>{c.email}</button>}
              {c.phone && <a href={`tel:${c.phone}`} style={{ ...smallOutline, padding: '10px 14px', textDecoration: 'none' }}>📞 {c.phone}</a>}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '14px' }}>
              <div><div style={cellLabel}>STAGE</div><select aria-label="Stage" value={c.stage} onChange={(e) => patch({ stage: e.target.value }, 'Stage updated')} style={fieldStyle}>{Object.entries(CONTACT_STAGE_LABELS).map(([v, l]) => <option key={v} value={v} style={optStyle}>{l}</option>)}</select></div>
              <div><div style={cellLabel}>NEXT FOLLOW-UP</div><input type="date" aria-label="Next follow-up" value={c.nextFollowUp || ''} onChange={(e) => patch({ nextFollowUp: e.target.value || null }, 'Follow-up set')} style={fieldStyle} /></div>
            </div>
            <div style={cellLabel}>TAGS (COMMA SEPARATED)</div>
            <input aria-label="e.g. psilocybin, west-coast, warm-intro" defaultValue={(c.tags || []).join(', ')} onBlur={(e) => { if (e.target.value !== (c.tags || []).join(', ')) patch({ tags: e.target.value.split(',').map(t => t.trim()).filter(Boolean) }, 'Tags saved'); }} placeholder="e.g. psilocybin, west-coast, warm-intro" style={{ ...fieldStyle, marginBottom: '14px' }} />
            <div style={cellLabel}>NOTES</div>
            <textarea aria-label="What they care about, who introduced you, pricing discussed…" defaultValue={c.notes || ''} onBlur={(e) => { if (e.target.value !== (c.notes || '')) patch({ notes: e.target.value }, 'Notes saved'); }} rows={3} placeholder="What they care about, who introduced you, pricing discussed…" style={{ ...fieldStyle, resize: 'vertical', fontFamily: '"DM Sans", sans-serif', marginBottom: '14px' }} />
            <label style={{ fontSize: '13px', color: '#a0a8a4', display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '20px' }}><input type="checkbox" checked={c.doNotContact} onChange={(e) => patch({ doNotContact: e.target.checked }, e.target.checked ? 'Marked do-not-contact' : 'Do-not-contact removed')} /> Do not contact</label>

            {c.studies.length > 0 && <>
              <div style={cellLabel}>STUDIES ({c.studies.length})</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
                {c.studies.map(t => (
                  <a key={t.nctId} href={`/trials/${t.nctId}`} target="_blank" rel="noreferrer" style={{ display: 'flex', gap: '12px', alignItems: 'center', padding: '10px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '12px', textDecoration: 'none' }}>
                    <ScoreBadge opportunity={t.opportunity} />
                    <div style={{ minWidth: 0 }}><div style={{ fontSize: '13px', color: '#fff' }}>{t.title}</div><div style={{ fontSize: '12px', color: '#6b7370' }}>{[t.nctId, t.status, t.phase].filter(Boolean).join(' · ')}</div></div>
                  </a>
                ))}
              </div>
            </>}

            <div style={cellLabel}>ACTIVITY</div>
            <form onSubmit={log} style={{ display: 'flex', gap: '8px', marginBottom: '14px', flexWrap: 'wrap' }}>
              <select aria-label="Activity type" value={noteType} onChange={(e) => setNoteType(e.target.value)} style={selectStyle}>{[['note', 'Note'], ['email', 'Emailed'], ['call', 'Called'], ['meeting', 'Met']].map(([v, l]) => <option key={v} value={v} style={optStyle}>{l}</option>)}</select>
              <input aria-label="What happened?" value={note} onChange={(e) => setNote(e.target.value)} placeholder="What happened?" style={{ ...fieldStyle, flex: 1, minWidth: '160px' }} />
              <button type="submit" style={{ ...sharedStyles.button, padding: '10px 18px', fontSize: '13px' }}>Log</button>
            </form>
            {c.activities.length === 0 && <p style={{ fontSize: '13px', color: '#6b7370' }}>Nothing logged yet.</p>}
            {c.activities.map(a => (
              <div key={a.id} style={{ padding: '10px 0', borderTop: '1px solid rgba(255,255,255,0.05)', fontSize: '13px', color: '#c8cecb' }}>
                {ACTIVITY_ICONS[a.type]} {a.body || a.type}
                <div style={{ fontSize: '11px', color: '#6b7370', marginTop: '2px' }}>{new Date(a.createdAt).toLocaleString()}{a.by ? ` · ${a.by}` : ''}</div>
              </div>
            ))}
            <button onClick={remove} style={{ background: 'transparent', border: 'none', color: '#e57373', fontSize: '13px', cursor: 'pointer', marginTop: '24px', padding: 0 }}>Delete contact</button>
          </>
        )}
      </div>
    </div>
  );
};

const ContactsTab = () => {
  const [stage, setStage] = useState('');
  const [search, setSearch] = useState('');
  const [applied, setApplied] = useState('');
  const [due, setDue] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ name: '', email: '', organization: '', role: '', nctIds: '' });
  const params = { stage, search: applied, due: due ? 'true' : '' };
  const list = useFetch(`/recruiting/staff/contacts${qs({ ...params, limit: 100 })}`, [stage, applied, due]);
  const rows = (list.data && list.data.data) || [];
  const add = async (e) => {
    e.preventDefault();
    try { await api.post('/recruiting/staff/contacts', { ...draft, nctIds: draft.nctIds.split(',').map(s => s.trim()).filter(Boolean) }); setDraft({ name: '', email: '', organization: '', role: '', nctIds: '' }); setAdding(false); list.reload(); notify('Contact added'); } catch (err) { notify(err.message, 'error'); }
  };
  const today = new Date().toISOString().slice(0, 10);
  return (
    <>
      <p style={{ fontSize: '14px', color: '#a0a8a4', marginBottom: '16px', maxWidth: '820px', lineHeight: 1.6 }}>Study teams, site coordinators, investigators and sponsors you are working. Add them from a target ("Add all to CRM") or by hand, move them through the pipeline, and log every touch.</p>
      <StageBar stages={list.data && list.data.stages} labels={CONTACT_STAGE_LABELS} active={stage} onPick={setStage} />
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '14px', alignItems: 'center' }}>
        <form onSubmit={(e) => { e.preventDefault(); setApplied(search); }} style={{ flex: 1, minWidth: '220px' }}><input aria-label="Search name, email, organisation, notes…" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email, organisation, notes…" style={fieldStyle} /></form>
        <button onClick={() => setDue(!due)} style={{ ...smallOutline, padding: '10px 14px', background: due ? 'rgba(240,183,117,0.15)' : 'transparent', color: '#f0b775', borderColor: 'rgba(240,183,117,0.4)' }}>⏰ Follow-ups due ({(list.data && list.data.followUpsDue) || 0})</button>
        <button onClick={() => setAdding(!adding)} style={{ ...smallOutline, padding: '10px 14px' }}>+ Add contact</button>
        <a href={exportHref('contacts', params)} style={{ ...smallOutline, padding: '10px 14px', textDecoration: 'none' }}>Export CSV</a>
      </div>
      {adding && (
        <form onSubmit={add} style={{ ...consoleCard, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px', marginBottom: '14px', alignItems: 'center' }}>
          <input aria-label="Name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Name" style={fieldStyle} />
          <input aria-label="Email" type="email" value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} placeholder="Email" style={fieldStyle} />
          <input aria-label="Organisation" value={draft.organization} onChange={(e) => setDraft({ ...draft, organization: e.target.value })} placeholder="Organisation" style={fieldStyle} />
          <input aria-label="Role" value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value })} placeholder="Role" style={fieldStyle} />
          <input aria-label="NCT IDs (comma separated)" value={draft.nctIds} onChange={(e) => setDraft({ ...draft, nctIds: e.target.value })} placeholder="NCT IDs (comma separated)" style={fieldStyle} />
          <button type="submit" style={{ ...sharedStyles.button, padding: '12px 18px', fontSize: '13px' }}>Save contact</button>
        </form>
      )}
      {list.error && <EmptyState icon="⚠️" title="Could not load contacts" body={list.error} />}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {rows.map(c => {
          const overdue = c.nextFollowUp && c.nextFollowUp <= today && !c.doNotContact;
          return (
            <div key={c.id} {...pressable(() => setOpenId(c.id))} style={{ ...consoleCard, padding: '14px 18px', display: 'flex', gap: '14px', alignItems: 'center', cursor: 'pointer', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '220px' }}>
                <div style={{ fontSize: '14px', color: '#fff', fontWeight: 600 }}>{c.name || c.email} {c.doNotContact && <Chip color="#e57373">Do not contact</Chip>}</div>
                <div style={{ fontSize: '12px', color: '#a0a8a4' }}>{[c.role, c.organization, c.email].filter(Boolean).join(' · ')}</div>
              </div>
              <div style={{ fontSize: '12px', color: '#6b7370', minWidth: '150px' }}>{c.nctIds.slice(0, 2).join(', ')}{c.nctIds.length > 2 ? ` +${c.nctIds.length - 2}` : ''}</div>
              {c.nextFollowUp && <span style={{ fontSize: '12px', color: overdue ? '#f0b775' : '#6b7370' }}>{overdue ? '⏰ ' : ''}{c.nextFollowUp}</span>}
              <Chip color={c.stage === 'partner' ? '#7dd3c0' : c.stage === 'not_interested' ? '#6b7370' : c.stage === 'new' ? '#a0a8a4' : '#f0b775'}>{CONTACT_STAGE_LABELS[c.stage]}</Chip>
            </div>
          );
        })}
      </div>
      {!list.loading && rows.length === 0 && !list.error && <EmptyState icon="📇" title="No contacts here yet" body="Open the Targets tab, pick a study, and add its study team to the CRM — or add someone by hand." />}
      {list.data && list.data.total > rows.length && <p style={{ fontSize: '12px', color: '#6b7370', marginTop: '12px', textAlign: 'center' }}>Showing {rows.length} of {fmtCount(list.data.total)} — search or filter to narrow, or export the CSV.</p>}
      {openId && <ContactPanel id={openId} onClose={() => setOpenId(null)} onChanged={() => list.reload()} />}
    </>
  );
};

// ---- Participants -----------------------------------------------------------

const ParticipantsTab = () => {
  const [stage, setStage] = useState('');
  const [search, setSearch] = useState('');
  const [applied, setApplied] = useState('');
  const list = useFetch(`/recruiting/staff/participants${qs({ stage, search: applied })}`, [stage, applied]);
  const rows = (list.data && list.data.data) || [];
  const update = async (id, body, message) => {
    try { await api.send('PATCH', `/recruiting/staff/participants/${id}`, body); list.reload(); if (message) notify(message); } catch (err) { notify(err.message, 'error'); }
  };
  return (
    <>
      <p style={{ fontSize: '14px', color: '#a0a8a4', marginBottom: '16px', maxWidth: '820px', lineHeight: 1.6 }}>People who asked to be connected with a study, with the pre-screen answers they gave in the trial finder. Work each one through to a referral — every person here consented to their details being shared with the study team.</p>
      <StageBar stages={list.data && list.data.stages} labels={PARTICIPANT_STAGE_LABELS} active={stage} onPick={setStage} />
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '14px' }}>
        <form onSubmit={(e) => { e.preventDefault(); setApplied(search); }} style={{ flex: 1, minWidth: '220px' }}><input aria-label="Search name, email, study or NCT ID…" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email, study or NCT ID…" style={fieldStyle} /></form>
        <a href={exportHref('participants', { stage, search: applied })} style={{ ...smallOutline, padding: '10px 14px', textDecoration: 'none' }}>Export CSV</a>
      </div>
      {list.error && <EmptyState icon="⚠️" title="Could not load participants" body={list.error} />}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {rows.map(p => {
          const pre = (p.details && p.details.prescreen) || {};
          return (
            <div key={p.id} style={consoleCard}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '14px', flexWrap: 'wrap', alignItems: 'flex-start' }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: '15px', color: '#fff', fontWeight: 600 }}>{p.contact.name} <span style={{ fontSize: '12px', color: '#6b7370', fontWeight: 400 }}>· {new Date(p.createdAt).toLocaleDateString()}</span></div>
                  <div style={{ fontSize: '13px', color: '#a0a8a4', margin: '2px 0 6px' }}><a href={`mailto:${p.contact.email}`} style={{ color: '#7dd3c0' }}>{p.contact.email}</a>{p.contact.phone ? ` · ${p.contact.phone}` : ''}{p.contact.location ? ` · ${p.contact.location}` : ''}</div>
                  <div style={{ fontSize: '13px', color: '#c8cecb', marginBottom: '6px' }}>→ {p.study}</div>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {pre.age != null && <Chip>age {pre.age}</Chip>}
                    {!pre.age && p.details.ageRange && <Chip>{p.details.ageRange}</Chip>}
                    {pre.sex && <Chip>{pre.sex}</Chip>}
                    {pre.distanceMiles != null && <Chip color="#7dd3c0">{pre.distanceMiles} mi from {pre.nearestSite || 'the nearest site'}</Chip>}
                    {(pre.conditions || p.details.condition) && <Chip color="#d4a5c9">{pre.conditions || p.details.condition}</Chip>}
                    {pre.healthy === true && <Chip color="#a8c5e2">healthy volunteer</Chip>}
                    {p.details.preferredContact && <Chip>prefers {p.details.preferredContact}</Chip>}
                  </div>
                  {p.details.message && <p style={{ fontSize: '13px', color: '#a0a8a4', marginTop: '8px', lineHeight: 1.5 }}>"{p.details.message}"</p>}
                </div>
                <select aria-label="Stage" value={p.stage} onChange={(e) => update(p.id, { stage: e.target.value }, 'Stage updated')} style={selectStyle}>{Object.entries(PARTICIPANT_STAGE_LABELS).map(([v, l]) => <option key={v} value={v} style={optStyle}>{l}</option>)}</select>
              </div>
              <input aria-label="Staff note (called 3/4, left voicemail; referred to site coordinator…)" defaultValue={p.staffNotes || ''} onBlur={(e) => { if (e.target.value !== (p.staffNotes || '')) update(p.id, { staffNotes: e.target.value }, 'Note saved'); }} placeholder="Staff note (called 3/4, left voicemail; referred to site coordinator…)" style={{ ...fieldStyle, marginTop: '12px', fontSize: '13px' }} />
            </div>
          );
        })}
      </div>
      {!list.loading && rows.length === 0 && !list.error && <EmptyState icon="🙋" title="No participant requests here yet" body='They arrive when someone presses "I am interested" on a study in the trial finder or the Studies page.' />}
    </>
  );
};

// ---- Spotlights -------------------------------------------------------------

const SpotlightsTab = () => {
  const featured = useFetch('/recruiting/staff/spotlights');
  const [preview, setPreview] = useState(null);
  const [form, setForm] = useState({ nctId: '', headline: '', blurb: '', sponsored: false, priority: 0, endsAt: '' });
  const loadPreview = () => api.get('/recruiting/spotlights?limit=6').then(d => setPreview((d && d.data) || []));
  useEffect(() => { loadPreview(); }, []);
  const save = async (e) => {
    e.preventDefault();
    try { await api.send('PUT', `/recruiting/staff/spotlights/${form.nctId.trim().toUpperCase()}`, { ...form, endsAt: form.endsAt || null }); setForm({ nctId: '', headline: '', blurb: '', sponsored: false, priority: 0, endsAt: '' }); featured.reload(); loadPreview(); notify('Spotlight saved'); } catch (err) { notify(err.message, 'error'); }
  };
  const remove = async (nctId) => { try { await api.del(`/recruiting/staff/spotlights/${nctId}`); featured.reload(); loadPreview(); notify('Spotlight removed'); } catch (err) { notify(err.message, 'error'); } };
  const rows = (featured.data && featured.data.data) || [];
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '20px', alignItems: 'start' }}>
      <div style={consoleCard}>
        <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#fff', marginBottom: '4px' }}>Featured studies</h3>
        <p style={{ fontSize: '13px', color: '#6b7370', marginBottom: '14px', lineHeight: 1.6 }}>Featured studies lead every spotlight they qualify for — the homepage, the trial finder's landing pages, matching substance and condition pages, and the weekly digest. Everything else is chosen automatically from open studies. Paid placements are labelled "Sponsored".</p>
        <form onSubmit={save} style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '18px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: '8px' }}>
            <input aria-label="NCT ID, e.g. NCT06512194" required value={form.nctId} onChange={(e) => setForm({ ...form, nctId: e.target.value })} placeholder="NCT ID, e.g. NCT06512194" style={fieldStyle} />
            <input aria-label="Priority" type="number" value={form.priority} onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })} title="Higher shows first" placeholder="Priority" style={fieldStyle} />
          </div>
          <input aria-label="Headline (optional)" value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} placeholder="Headline (optional)" style={fieldStyle} />
          <textarea aria-label="Plain-language blurb (optional)" value={form.blurb} onChange={(e) => setForm({ ...form, blurb: e.target.value })} rows={2} placeholder="Plain-language blurb (optional)" style={{ ...fieldStyle, resize: 'vertical', fontFamily: '"DM Sans", sans-serif' }} />
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
            <label style={{ fontSize: '13px', color: '#a0a8a4', display: 'flex', gap: '8px', alignItems: 'center' }}><input type="checkbox" checked={form.sponsored} onChange={(e) => setForm({ ...form, sponsored: e.target.checked })} /> Paid placement</label>
            <label style={{ fontSize: '13px', color: '#a0a8a4', display: 'flex', gap: '8px', alignItems: 'center' }}>Ends <input type="date" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} style={{ ...fieldStyle, width: 'auto', padding: '8px 10px' }} /></label>
            <button type="submit" style={{ ...sharedStyles.button, padding: '10px 20px', fontSize: '13px', marginLeft: 'auto' }}>Feature study</button>
          </div>
        </form>
        {rows.length === 0 && <p style={{ fontSize: '13px', color: '#6b7370' }}>Nothing featured — spotlights are fully automatic right now.</p>}
        {rows.map(r => (
          <div key={r.nctId} style={{ padding: '12px 0', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between', gap: '12px', alignItems: 'center' }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '14px', color: '#fff' }}>{r.headline || r.title || r.nctId}</div>
              <div style={{ fontSize: '12px', color: '#6b7370' }}>{[r.nctId, r.status, r.sponsored ? 'Sponsored' : 'Featured', `priority ${r.priority}`, r.endsAt ? `ends ${new Date(r.endsAt).toLocaleDateString()}` : null].filter(Boolean).join(' · ')}</div>
            </div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexShrink: 0 }}>
              <Chip color={r.live ? '#7dd3c0' : '#6b7370'}>{r.live ? 'Live' : 'Not showing'}</Chip>
              <button onClick={() => remove(r.nctId)} style={{ background: 'transparent', border: 'none', color: '#e57373', fontSize: '13px', cursor: 'pointer' }}>Remove</button>
            </div>
          </div>
        ))}
      </div>
      <div style={consoleCard}>
        <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#fff', marginBottom: '4px' }}>What the homepage shows now</h3>
        <p style={{ fontSize: '13px', color: '#6b7370', marginBottom: '14px' }}>Live preview of the "Recruiting now" strip.</p>
        {(preview || []).map(t => (
          <div key={t.id} style={{ padding: '10px 0', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
            <div style={{ fontSize: '14px', color: '#fff' }}>{t.spotlight.headline || t.title}</div>
            <div style={{ fontSize: '12px', color: '#6b7370' }}>{[t.nctId, t.substances.join(', '), t.spotlight.why, t.places.slice(0, 2).join(' / ')].filter(Boolean).join(' · ')}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

const RecruitingConsolePage = ({ user, setCurrentPage }) => {
  const isMobile = useIsMobile();
  const overview = useRecruitingOverview();
  const [tab, setTab] = useState(() => new URLSearchParams(window.location.search).get('tab') || 'targets');
  if (user.role !== 'admin') { setCurrentPage('dashboard'); return null; }
  const TABS = [['targets', '🎯 Targets'], ['geography', '🗺️ Sites & geography'], ['contacts', '📇 Contacts'], ['participants', '🙋 Participants'], ['spotlights', '✨ Spotlights']];
  return (
    <div style={pageShell(isMobile)}>
      <div style={pageInner(isMobile)}>
        <h1 style={{ fontFamily: '"Fraunces", serif', fontSize: isMobile ? '30px' : '38px', fontWeight: 600, color: '#fff', marginBottom: '6px' }}>Recruiting console</h1>
        <p style={{ fontSize: '14px', color: '#6b7370', marginBottom: '20px' }}>
          {overview ? `${fmtCount(overview.recruiting)} studies recruiting · ${fmtCount(overview.notYetRecruiting)} opening soon · ${fmtCount(overview.openSites)} open sites · ${overview.usStates} US states · ${overview.countries} countries` : 'Loading the registry…'} · ClinicalTrials.gov, refreshed hourly
        </p>
        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', flexWrap: 'wrap' }}>
          {TABS.map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} style={{ padding: '10px 18px', fontSize: '14px', fontWeight: 600, borderRadius: '12px', cursor: 'pointer', background: tab === id ? '#7dd3c0' : 'rgba(255,255,255,0.04)', color: tab === id ? '#0a0f0d' : '#c8cecb', border: `1px solid ${tab === id ? '#7dd3c0' : 'rgba(255,255,255,0.1)'}` }}>{label}</button>
          ))}
        </div>
        {tab === 'targets' && <TargetsTab overview={overview} />}
        {tab === 'geography' && <GeographyTab overview={overview} />}
        {tab === 'contacts' && <ContactsTab />}
        {tab === 'participants' && <ParticipantsTab />}
        {tab === 'spotlights' && <SpotlightsTab />}
      </div>
    </div>
  );
};
