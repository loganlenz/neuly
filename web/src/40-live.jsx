const Sparkline = ({ points, width = 96, height = 28 }) => {
  const values = (points || []).map(p => p.close).filter(v => typeof v === 'number');
  if (values.length < 2) return <div style={{ width, height }} />;
  const min = Math.min(...values), max = Math.max(...values);
  const span = max - min || 1;
  const d = values.map((v, i) => `${i === 0 ? 'M' : 'L'}${((i / (values.length - 1)) * width).toFixed(1)},${(height - 2 - ((v - min) / span) * (height - 4)).toFixed(1)}`).join(' ');
  const color = values[values.length - 1] >= values[0] ? '#7dd3c0' : '#e57373';
  return <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true"><path d={d} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" /></svg>;
};

const LivePill = ({ label }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 14px', background: 'rgba(125,211,192,0.12)', border: '1px solid rgba(125,211,192,0.3)', borderRadius: '20px', fontSize: '12px', fontWeight: 600, color: '#7dd3c0', letterSpacing: '0.04em' }}>
    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#7dd3c0', animation: 'pulse 1.6s ease-in-out infinite' }} />
    {label}
  </span>
);

const Chip = ({ children, color = '#a0a8a4' }) => (
  <span style={{ padding: '4px 10px', fontSize: '11px', fontWeight: 600, background: `${color}1f`, color, borderRadius: '5px', whiteSpace: 'nowrap' }}>{children}</span>
);

const EmptyState = ({ icon = '📡', title, body }) => (
  <div style={{ textAlign: 'center', padding: '56px 24px' }}>
    <div style={{ fontSize: '40px', marginBottom: '12px' }}>{icon}</div>
    <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#fff', marginBottom: '6px' }}>{title}</h3>
    <p style={{ fontSize: '14px', color: '#6b7370', maxWidth: '460px', margin: '0 auto' }}>{body}</p>
  </div>
);

const openUrl = (url) => openExternal(url);

const rowStyle = { ...sharedStyles.card, padding: '18px 22px', display: 'flex', gap: '16px', alignItems: 'flex-start', cursor: 'pointer' };

const NewsList = ({ items, compact }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: compact ? '10px' : '12px' }}>
    {items.map(n => (
      <div key={n.id} {...pressable(() => goToEntity('news', n), 'link')} style={rowStyle} title="Open on Neuly">
        <div style={{ fontSize: '22px', lineHeight: 1 }}>{n.category === 'SEC Filing' ? '📑' : '📰'}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: compact ? '14px' : '15px', fontWeight: 600, color: '#fff', lineHeight: 1.4, marginBottom: '6px' }}>{n.title}</div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', color: '#6b7370' }}>{n.publisher || n.source} · {liveAgo(n.publishedAt)}</span>
            {!compact && (n.substances || []).slice(0, 3).map(s => <Chip key={s} color={subColor(s)}>{s}</Chip>)}
            {!compact && (n.companies || []).slice(0, 2).map(c => <Chip key={c} color="#a8c5e2">{c}</Chip>)}
          </div>
        </div>
      </div>
    ))}
  </div>
);

const MarketTicker = ({ quotes }) => {
  if (!quotes || quotes.length === 0) return null;
  return (
    <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '6px', scrollbarWidth: 'thin' }}>
      {quotes.map(q => (
        <div key={q.id} title={q.companyName} style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '12px' }}>
          <span style={{ fontWeight: 700, color: '#fff', fontSize: '13px' }}>{q.ticker}</span>
          <span style={{ color: '#a0a8a4', fontSize: '13px' }}>{q.price.toFixed(2)}</span>
          <span style={{ color: moveColor(q.changePercent), fontSize: '12px', fontWeight: 600 }}>{fmtPct(q.changePercent)}</span>
        </div>
      ))}
    </div>
  );
};

const ChangeFeed = ({ events }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
    {events.map(e => {
      const meta = LIVE_ENTITY_META[e.entityType] || { icon: '•', label: e.entityType, color: '#a0a8a4' };
      return (
        <div key={e.id} {...pressable(() => goToEntity(e.entityType, e), 'link')} style={{ ...sharedStyles.card, padding: '14px 18px', display: 'flex', gap: '14px', alignItems: 'center', cursor: entityPath(e.entityType, e) ? 'pointer' : 'default' }} title="Open on Neuly">
          <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: `${meta.color}1a`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', flexShrink: 0 }}>{meta.icon}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '14px', color: '#e8ebe9', lineHeight: 1.45, overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.summary}</div>
            <div style={{ display: 'flex', gap: '8px', marginTop: '4px', alignItems: 'center' }}>
              <Chip color={meta.color}>{meta.label}</Chip>
              <Chip color={e.changeType === 'added' ? '#7dd3c0' : e.changeType === 'removed' ? '#e57373' : '#f0b775'}>{e.changeType === 'added' ? 'New' : e.changeType === 'removed' ? 'Removed' : 'Updated'}</Chip>
              <span style={{ fontSize: '12px', color: '#6b7370' }}>{liveAgo(e.detectedAt)}</span>
            </div>
          </div>
        </div>
      );
    })}
  </div>
);

const LiveFeedTab = () => {
  const apiData = useApiData();
  const { data, loading } = useLiveEndpoint('/changes?limit=150');
  const [typeFilter, setTypeFilter] = useState('all');
  const streamed = (apiData && apiData.liveEvents) || [];
  const merged = [...streamed, ...((data && data.data) || [])];
  const seen = new Set();
  const events = merged
    .filter(e => (seen.has(e.id) ? false : (seen.add(e.id), true)))
    .filter(e => typeFilter === 'all' || e.entityType === typeFilter)
    .sort((a, b) => b.detectedAt.localeCompare(a.detectedAt))
    .slice(0, 200);
  const types = ['all', ...Object.keys(LIVE_ENTITY_META)];
  return (
    <div>
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
        {types.map(t => (
          <button key={t} onClick={() => setTypeFilter(t)} style={{ padding: '8px 14px', fontSize: '12px', fontWeight: 600, borderRadius: '20px', cursor: 'pointer', border: '1px solid rgba(255,255,255,0.08)', background: typeFilter === t ? '#7dd3c0' : 'rgba(255,255,255,0.03)', color: typeFilter === t ? '#0a0f0d' : '#a0a8a4' }}>
            {t === 'all' ? 'Everything' : `${LIVE_ENTITY_META[t].icon} ${LIVE_ENTITY_META[t].label}`}
          </button>
        ))}
      </div>
      {loading && events.length === 0
        ? <EmptyState icon="⏳" title="Loading the change feed…" body="Pulling every change detected across trials, papers, filings, bills, jobs and more." />
        : events.length === 0
          ? <EmptyState title="No changes in this window yet" body="New crawl results stream in here the moment they land — trials change status, bills move, companies file, jobs open." />
          : <ChangeFeed events={events} />}
    </div>
  );
};

const NewsTab = ({ category }) => {
  const [search, setSearch] = useState('');
  const [substance, setSubstance] = useState('All');
  const params = new URLSearchParams({ limit: '200' });
  if (category) params.set('category', category);
  if (substance !== 'All') params.set('substance', substance);
  const { data, loading } = useLiveEndpoint(`/news?${params.toString()}`, ['news']);
  const items = ((data && data.data) || []).filter(n => !search || n.title.toLowerCase().includes(search.toLowerCase()) || (n.companies || []).some(c => c.toLowerCase().includes(search.toLowerCase())));
  return (
    <div>
      <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <input aria-label={category === 'SEC Filing' ? 'Filter filings by company…' : 'Filter headlines or companies…'} type="text" placeholder={category === 'SEC Filing' ? 'Filter filings by company…' : 'Filter headlines or companies…'} value={search} onChange={(e) => setSearch(e.target.value)} style={{ flex: 1, minWidth: '220px', padding: '12px 16px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff', fontSize: '14px', outline: 'none' }} />
        <select aria-label="Substance" value={substance} onChange={(e) => setSubstance(e.target.value)} style={{ padding: '12px 16px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#a0a8a4', fontSize: '14px' }}>
          {['All', 'Psilocybin', 'MDMA', 'Ketamine', 'LSD', 'DMT', '5-MeO-DMT', 'Ibogaine', 'Ayahuasca', 'Mescaline', 'Kratom', 'Cannabis'].map(s => <option key={s} value={s}>{s === 'All' ? 'All substances' : s}</option>)}
        </select>
      </div>
      {loading ? <EmptyState icon="⏳" title="Loading…" body="" />
        : items.length === 0
          ? <EmptyState icon={category === 'SEC Filing' ? '📑' : '📰'} title={category === 'SEC Filing' ? 'No filings yet' : 'No headlines yet'} body="The news crawler runs every 15 minutes; items appear here as soon as the first run completes." />
          : <NewsList items={items} />}
    </div>
  );
};

const MarketsTab = () => {
  const { data, loading } = useLiveEndpoint('/markets', ['market_quotes']);
  const quotes = (data && data.data) || [];
  const summary = (data && data.summary) || {};
  const isMobile = useIsMobile();
  if (loading) return <EmptyState icon="⏳" title="Loading quotes…" body="" />;
  if (quotes.length === 0) return <EmptyState icon="📈" title="No quotes yet" body="Quotes refresh every 5 minutes during US market hours for every tracked public company." />;
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2, minmax(0, 1fr))' : 'repeat(4, 1fr)', gap: '14px', marginBottom: '24px' }}>
        {[
          { label: 'Sector move (equal-weight)', value: fmtPct(summary.sectorChangePercent), color: moveColor(summary.sectorChangePercent) },
          { label: 'Advancers', value: summary.advancers ?? 0, color: '#7dd3c0' },
          { label: 'Decliners', value: summary.decliners ?? 0, color: '#e57373' },
          { label: 'Quotes as of', value: summary.asOf ? liveAgo(summary.asOf) : '—', color: '#a8c5e2' }
        ].map((s, i) => (
          <div key={i} style={{ ...sharedStyles.card, padding: '18px', textAlign: 'center' }}>
            <div style={{ fontFamily: '"Fraunces", serif', fontSize: '26px', fontWeight: 600, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: '12px', color: '#6b7370' }}>{s.label}</div>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {quotes.map(q => (
          <div key={q.id} style={{ ...sharedStyles.card, padding: '16px 20px', display: 'grid', gridTemplateColumns: isMobile ? '1fr auto' : '90px 1fr 110px 110px 120px 100px', gap: '16px', alignItems: 'center' }}>
            <div style={{ fontWeight: 700, color: '#fff', fontSize: '15px' }}>{q.ticker}</div>
            {isMobile
              ? <div style={{ textAlign: 'right' }}><div style={{ color: '#fff', fontWeight: 600 }}>{q.price.toFixed(2)} <span style={{ fontSize: '11px', color: '#6b7370' }}>{q.currency}</span></div><div style={{ color: moveColor(q.changePercent), fontSize: '13px', fontWeight: 600 }}>{fmtPct(q.changePercent)}</div></div>
              : <>
                  <div style={{ minWidth: 0 }}><div style={{ color: '#e8ebe9', fontSize: '14px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{q.companyName}</div><div style={{ color: '#6b7370', fontSize: '12px' }}>{q.exchange}</div></div>
                  <div style={{ color: '#fff', fontWeight: 600 }}>{q.price.toFixed(2)} <span style={{ fontSize: '11px', color: '#6b7370' }}>{q.currency}</span></div>
                  <div style={{ color: moveColor(q.changePercent), fontWeight: 600 }}>{fmtPct(q.changePercent)}</div>
                  <Sparkline points={q.history} width={110} />
                  <div style={{ color: '#6b7370', fontSize: '12px' }}>{q.volume != null ? `${(q.volume / 1e6).toFixed(2)}M vol` : '—'}</div>
                </>}
          </div>
        ))}
      </div>
      <p style={{ fontSize: '12px', color: '#4a524e', marginTop: '16px' }}>Delayed quotes. Tickers are resolved against the SEC's current CIK → ticker map and verified against the listing name, so renamed or recycled symbols are never misattributed.</p>
    </div>
  );
};

const PolicyTab = () => {
  const [jurisdiction, setJurisdiction] = useState('All');
  const { data, loading } = useLiveEndpoint('/legislation?limit=300', ['legislation']);
  const bills = (data && data.data) || [];
  const jurisdictions = ['All', ...Array.from(new Set(bills.map(b => b.jurisdiction))).sort()];
  const shown = bills.filter(b => jurisdiction === 'All' || b.jurisdiction === jurisdiction);
  if (loading) return <EmptyState icon="⏳" title="Loading…" body="" />;
  return (
    <div>
      <select aria-label="Jurisdiction" value={jurisdiction} onChange={(e) => setJurisdiction(e.target.value)} style={{ padding: '12px 16px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#a0a8a4', fontSize: '14px', marginBottom: '20px' }}>
        {jurisdictions.map(j => <option key={j} value={j}>{j === 'All' ? `All jurisdictions (${bills.length})` : j}</option>)}
      </select>
      {shown.length === 0 ? <EmptyState icon="🏛️" title="No bills or rules yet" body="State bills (LegiScan) and federal DEA/FDA/HHS actions (Federal Register) are checked hourly." /> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {shown.map(b => (
            <div key={b.id} {...pressable(() => goToEntity('legislation', b), 'link')} style={rowStyle}>
              <div style={{ fontSize: '22px' }}>🏛️</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                  <Chip color="#c084fc">{b.jurisdiction}</Chip>
                  <Chip color="#a0a8a4">{b.billNumber}</Chip>
                  {b.status && <Chip color="#f0b775">{b.status}</Chip>}
                  {(b.substances || []).slice(0, 3).map(s => <Chip key={s} color={subColor(s)}>{s}</Chip>)}
                </div>
                <div style={{ fontSize: '15px', fontWeight: 600, color: '#fff', lineHeight: 1.4 }}>{b.title}</div>
                <div style={{ fontSize: '12px', color: '#6b7370', marginTop: '4px' }}>{b.lastAction ? `${b.lastAction} · ` : ''}{fmtDate(b.lastActionDate)}{b.agencies && b.agencies.length ? ` · ${b.agencies.join(', ')}` : ''}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const FundingTab = () => {
  const { data, loading } = useLiveEndpoint('/funding?limit=200', ['funding_events']);
  const rounds = (data && data.data) || [];
  if (loading) return <EmptyState icon="⏳" title="Loading…" body="" />;
  if (rounds.length === 0) return <EmptyState icon="💰" title="No funding filings yet" body="SEC Form D filings by every tracked company are checked hourly on weekdays." />;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {rounds.map(f => (
        <div key={f.id} {...pressable(() => goToEntity('funding_events', f), 'link')} style={rowStyle}>
          <div style={{ fontSize: '22px' }}>💰</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '15px', fontWeight: 600, color: '#fff' }}>{f.companyName}</div>
            <div style={{ fontSize: '12px', color: '#6b7370', marginTop: '4px' }}>Form {f.formType} · filed {fmtDate(f.filedAt)}{f.industryGroup ? ` · ${f.industryGroup}` : ''}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontFamily: '"Fraunces", serif', fontSize: '20px', fontWeight: 600, color: '#f0b775' }}>{fmtMoney(f.totalAmountSold)}</div>
            <div style={{ fontSize: '11px', color: '#6b7370' }}>{f.totalOfferingAmount ? `of ${fmtMoney(f.totalOfferingAmount)} offered` : 'raised'}</div>
          </div>
        </div>
      ))}
    </div>
  );
};

const GrantsTab = () => {
  const { data, loading } = useLiveEndpoint('/grants?limit=200', ['grants']);
  const grants = (data && data.data) || [];
  if (loading) return <EmptyState icon="⏳" title="Loading…" body="" />;
  if (grants.length === 0) return <EmptyState icon="🎯" title="No grants yet" body="NIH RePORTER awards for psychedelic research refresh daily." />;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {grants.map(g => (
        <div key={g.id} {...pressable(() => goToEntity('grants', g), 'link')} style={rowStyle}>
          <div style={{ fontSize: '22px' }}>🎯</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '15px', fontWeight: 600, color: '#fff', lineHeight: 1.4 }}>{g.title}</div>
            <div style={{ fontSize: '12px', color: '#6b7370', marginTop: '4px' }}>{(g.piNames || []).slice(0, 2).join(', ')}{g.organization ? ` · ${g.organization}` : ''}{g.fiscalYear ? ` · FY${g.fiscalYear}` : ''}</div>
          </div>
          <div style={{ fontFamily: '"Fraunces", serif', fontSize: '20px', fontWeight: 600, color: '#7dd3c0' }}>{fmtMoney(g.awardAmount)}</div>
        </div>
      ))}
    </div>
  );
};

const ReadoutsTab = () => {
  const { data, loading } = useLiveEndpoint('/readouts?limit=200', ['clinical_trials']);
  const readouts = (data && data.data) || [];
  if (loading) return <EmptyState icon="⏳" title="Loading…" body="" />;
  if (readouts.length === 0) return <EmptyState icon="🗓️" title="No upcoming readouts" body="Expected results windows are derived from registered trial completion dates, refreshed every 2 hours." />;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {readouts.map(r => (
        <div key={r.trialId || r.nctId} {...pressable(() => goToEntity('clinical_trials', r), 'link')} style={rowStyle}>
          <div style={{ minWidth: '96px', textAlign: 'center' }}>
            <div style={{ fontFamily: '"Fraunces", serif', fontSize: '17px', fontWeight: 600, color: '#f0b775' }}>{r.expectedReadoutStart ? new Date(r.expectedReadoutStart).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : '—'}</div>
            <div style={{ fontSize: '11px', color: '#6b7370' }}>{r.expectedReadoutEnd ? `to ${new Date(r.expectedReadoutEnd).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}` : ''}</div>
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
              {r.phase && <Chip color="#a8c5e2">{r.phase}</Chip>}
              {(r.substances || []).slice(0, 3).map(s => <Chip key={s} color={subColor(s)}>{s}</Chip>)}
            </div>
            <div style={{ fontSize: '15px', fontWeight: 600, color: '#fff', lineHeight: 1.4 }}>{r.title}</div>
            <div style={{ fontSize: '12px', color: '#6b7370', marginTop: '4px' }}>{r.sponsor}{r.nctId ? ` · ${r.nctId}` : ''}{r.status ? ` · ${r.status}` : ''}{r.enrollment ? ` · n=${r.enrollment}` : ''}</div>
          </div>
        </div>
      ))}
    </div>
  );
};

const FreshnessTab = () => {
  const apiData = useApiData();
  const { data, loading } = useLiveEndpoint('/freshness');
  useMinuteTick();
  const rows = (apiData && apiData.freshness && apiData.freshness.length ? apiData.freshness : (data && data.data)) || [];
  if (loading && rows.length === 0) return <EmptyState icon="⏳" title="Loading…" body="" />;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {rows.map(r => {
        const meta = LIVE_ENTITY_META[r.type] || { icon: '•', color: '#a0a8a4' };
        const healthy = r.lastSuccessAt && !r.lastError;
        return (
          <div key={r.type} style={{ ...sharedStyles.card, padding: '16px 20px', display: 'flex', gap: '16px', alignItems: 'center' }}>
            <div style={{ fontSize: '22px' }}>{meta.icon}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '15px', fontWeight: 600, color: '#fff' }}>{DATASET_LABELS[r.type] || r.type}</div>
              <div style={{ fontSize: '12px', color: '#6b7370', marginTop: '2px' }}>{(r.cadence || []).join(' · ') || 'Curated'}</div>
              {r.lastError && <div style={{ fontSize: '12px', color: '#e57373', marginTop: '4px' }}>Last run failed: {String(r.lastError).slice(0, 140)}</div>}
            </div>
            <div style={{ textAlign: 'right', flexShrink: 0 }}>
              <div style={{ fontFamily: '"Fraunces", serif', fontSize: '20px', fontWeight: 600, color: meta.color }}>{(r.count || 0).toLocaleString()}</div>
              <div style={{ fontSize: '12px', color: healthy ? '#7dd3c0' : r.lastError ? '#e57373' : '#6b7370' }}>{r.lastSuccessAt ? `updated ${liveAgo(r.lastSuccessAt)}` : 'awaiting first crawl'}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

const LIVE_TABS = [
  ['feed', '⚡ Live Feed'],
  ['news', '📰 News'],
  ['filings', '📑 SEC Filings'],
  ['markets', '📈 Markets'],
  ['policy', '🏛️ Policy'],
  ['funding', '💰 Funding'],
  ['grants', '🎯 Grants'],
  ['readouts', '🗓️ Readouts'],
  ['status', '🩺 Data Status']
];

const LivePage = () => {
  const apiData = useApiData();
  const isMobile = useIsMobile();
  const [tab, setTab] = useState('feed');
  const { data: marketData } = useLiveEndpoint('/markets', ['market_quotes']);
  useMinuteTick();
  const counts = (apiData && apiData.stats && apiData.stats.counts) || {};
  const status = apiData ? apiData.liveStatus : 'connecting';
  const statusLabel = status === 'streaming' ? 'STREAMING LIVE' : status === 'polling' ? 'LIVE · POLLING' : 'CONNECTING';

  const tiles = [
    { label: 'Trials', value: counts.clinicalTrials, color: '#f0b775' },
    { label: 'Papers', value: counts.researchPapers, color: '#a8c5e2' },
    { label: 'Companies', value: counts.companies, color: '#7dd3c0' },
    { label: 'Headlines & filings', value: counts.news, color: '#a8c5e2' },
    { label: 'Bills & rules', value: counts.legislation, color: '#c084fc' },
    { label: 'Funding rounds', value: counts.fundingEvents, color: '#f0b775' }
  ];

  const body = {
    feed: <LiveFeedTab />,
    news: <NewsTab category="News" />,
    filings: <NewsTab category="SEC Filing" />,
    markets: <MarketsTab />,
    policy: <PolicyTab />,
    funding: <FundingTab />,
    grants: <GrantsTab />,
    readouts: <ReadoutsTab />,
    status: <FreshnessTab />
  }[tab];

  return (
    <div style={{ position: 'relative', zIndex: 1, paddingTop: '100px', minHeight: '100vh' }}>
      <div style={{ padding: isMobile ? '20px 16px' : '40px', maxWidth: '1280px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ marginBottom: '16px' }}><LivePill label={statusLabel} /></div>
          <h1 style={{ fontFamily: '"Fraunces", serif', fontSize: isMobile ? '32px' : '42px', fontWeight: 600, color: '#fff', marginBottom: '12px' }}>Industry Live</h1>
          <p style={{ fontSize: isMobile ? '15px' : '18px', color: '#a0a8a4', maxWidth: '680px', margin: '0 auto' }}>
            Every trial, paper, filing, bill, funding round, headline and stock move in psychedelic medicine — updated the moment our crawlers detect it.
          </p>
          <p style={{ fontSize: '12px', color: '#4a524e', marginTop: '10px' }}>Last sync {liveAgo(apiData && apiData.lastSync)}</p>
        </div>

        <div style={{ marginBottom: '24px' }}><MarketTicker quotes={(marketData && marketData.data) || []} /></div>

        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2, minmax(0, 1fr))' : 'repeat(6, 1fr)', gap: '12px', marginBottom: '28px' }}>
          {tiles.map(t => (
            <div key={t.label} style={{ ...sharedStyles.card, padding: '16px', textAlign: 'center' }}>
              <div style={{ fontFamily: '"Fraunces", serif', fontSize: '24px', fontWeight: 600, color: t.color }}>{t.value != null ? Number(t.value).toLocaleString() : '—'}</div>
              <div style={{ fontSize: '12px', color: '#6b7370' }}>{t.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', marginBottom: '24px', paddingBottom: '4px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          {LIVE_TABS.map(([key, label]) => (
            <button key={key} onClick={() => setTab(key)} style={{ flexShrink: 0, padding: '12px 16px', background: 'transparent', border: 'none', borderBottom: tab === key ? '2px solid #7dd3c0' : '2px solid transparent', color: tab === key ? '#7dd3c0' : '#a0a8a4', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}>{label}</button>
          ))}
        </div>

        {body}
      </div>
    </div>
  );
};

// Homepage band: live headlines + market ticker, linking into the Live page
const LiveHomeSection = ({ setCurrentPage }) => {
  const { data: newsData } = useLiveEndpoint('/news?limit=6&category=News', ['news']);
  const { data: marketData } = useLiveEndpoint('/markets', ['market_quotes']);
  const isMobile = useIsMobile();
  useMinuteTick();
  const news = (newsData && newsData.data) || [];
  const quotes = (marketData && marketData.data) || [];
  if (news.length === 0 && quotes.length === 0) return null;
  return (
    <section style={{ ...sharedStyles.section, padding: isMobile ? '60px 16px' : '80px 40px', position: 'relative', zIndex: 1 }}>
      <div style={{ textAlign: 'center', marginBottom: '32px' }}>
        <div style={{ marginBottom: '16px' }}><LivePill label="LIVE" /></div>
        <h2 style={{ ...sharedStyles.sectionTitle, fontSize: isMobile ? '30px' : '42px' }}>What's happening right now</h2>
        <p style={sharedStyles.sectionSubtitle}>Headlines, SEC filings and stock moves across the psychedelic medicine industry, refreshed continuously.</p>
      </div>
      <div style={{ marginBottom: '20px' }}><MarketTicker quotes={quotes} /></div>
      <NewsList items={news} compact />
      <div style={{ textAlign: 'center', marginTop: '28px' }}>
        <button onClick={() => { setCurrentPage('live'); window.scrollTo(0, 0); }} style={sharedStyles.buttonOutline}>Open Industry Live →</button>
      </div>
    </section>
  );
};

// Company profile band: live quote + the company's latest news & filings
const CompanyLiveStrip = ({ company }) => {
  const { data: newsData } = useLiveEndpoint(`/news?company=${encodeURIComponent(company.name)}&limit=8`, ['news']);
  const { data: marketData } = useLiveEndpoint(company.ticker || company.stage === 'Public' ? '/markets' : null, ['market_quotes']);
  const news = (newsData && newsData.data) || [];
  const quote = ((marketData && marketData.data) || []).find(q => q.companyId === company.id || (company.ticker && q.ticker === String(company.ticker).toUpperCase()));
  if (news.length === 0 && !quote) return null;
  return (
    <div style={{ ...sharedStyles.card, marginBottom: '40px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: news.length ? '20px' : 0 }}>
        <LivePill label="LIVE" />
        {quote && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <span style={{ fontWeight: 700, color: '#fff' }}>{quote.ticker}</span>
            <span style={{ fontFamily: '"Fraunces", serif', fontSize: '24px', color: '#fff' }}>{quote.price.toFixed(2)} <span style={{ fontSize: '12px', color: '#6b7370' }}>{quote.currency}</span></span>
            <span style={{ color: moveColor(quote.changePercent), fontWeight: 600 }}>{fmtPct(quote.changePercent)}</span>
            <Sparkline points={quote.history} width={120} height={32} />
          </div>
        )}
      </div>
      {news.length > 0 && <NewsList items={news} compact />}
    </div>
  );
};

const Footer = ({ setCurrentPage }) => (
  <footer style={{ borderTop: '1px solid rgba(255,255,255,0.06)', padding: '60px 40px 40px', position: 'relative', zIndex: 1 }}>
    <div style={{ maxWidth: '1280px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '24px' }}>
      <NeulyLogo height={18} />
      <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', fontSize: '13px' }}>
        {[['pricing', 'Pricing'], ['partners', 'For clinics & study teams'], ['datasets', 'Datasets'], ['live', 'Industry Live'], ['account', 'Account']].map(([page, label]) => (
          <a key={page} {...pageLink(page, setCurrentPage)} style={{ color: '#a0a8a4', textDecoration: 'none' }}>{label}</a>
        ))}
        <a href="/docs" style={{ color: '#a0a8a4', textDecoration: 'none' }}>API Docs</a>
        <a href="/readouts-calendar" style={{ color: '#a0a8a4', textDecoration: 'none' }}>Readout Calendar</a>
        <a href="/disclaimer" style={{ color: '#a0a8a4', textDecoration: 'none' }}>Medical Disclaimer</a>
        <a href="/privacy" style={{ color: '#a0a8a4', textDecoration: 'none' }}>Privacy</a>
        <a href="/terms" style={{ color: '#a0a8a4', textDecoration: 'none' }}>Terms</a>
      </div>
      <p style={{ fontSize: '13px', color: '#7d8682' }}>© {new Date().getFullYear()} Neuly. For information only — not medical advice.</p>
    </div>
  </footer>
);

// ============================================================
// Launch surface: routing, toasts, datasets, pricing, account, admin
// ============================================================

// URL <-> page mapping. Server-rendered routes (/substances, /trials,
// /company-profiles, /policy, /readouts-calendar, /docs) never reach the
// SPA, so only app pages are listed here.
const PAGE_PATHS = {
  home: '/', dashboard: '/dashboard', live: '/live', research: '/research', companies: '/companies',
  people: '/people', education: '/education', care: '/care', studies: '/studies', jobs: '/jobs',
  events: '/events', pricing: '/pricing', account: '/account', datasets: '/datasets', admin: '/admin',
  'reset-password': '/reset-password', partners: '/partners', 'find-a-trial': '/find-a-trial',
  'recruiting-console': '/recruiting-console'
};
// Pages a signed-out visitor may see; everything else needs an account.
const PUBLIC_PAGES = new Set(['home', 'pricing', 'reset-password', 'shared-dataset', 'partners', 'find-a-trial']);
const pageFromLocation = () => {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path.startsWith('/datasets/shared/')) return { page: 'shared-dataset', slug: decodeURIComponent(path.split('/')[3] || '') };
  const entry = Object.entries(PAGE_PATHS).find(([, p]) => p === path);
  return { page: entry ? entry[0] : 'home' };
};
