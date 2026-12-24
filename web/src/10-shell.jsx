// Neuly brand mark (cloud icon only). The wordmark is real HTML text so it
// always sits on the same baseline as neighboring text at any size.
const logoMarkBase64 = "data:image/webp;base64,UklGRj4GAABXRUJQVlA4TDIGAAAvK8AKECo6/T9Zkhv+sSQ/WPg009NdXdW9ekC7mZ6REdRwWiCGo+ggmMDi9CsXr2Ggj2KHDktYDMfDo/xidyQctV9MDoDhHIqLzWH5mMZlfjBx3BAuXwIGoshvGJ0aw8Hx4ZAlyXbdNsvzl1eQd8ICeI+OzsW9goEA8tsblxhJkiJJkt+jHAuZXnmgpSxIkk3bsm3btm3btm3jWV/Xtm37Ptu2dW33BPCESApeS/daOXK9yJV6LdVrSvx69GKDtIgE5LAnDGdne+Tu2z6/R+dSqRdkJRuur0MdDocz8KEbu9vs3Wj27jV7vUf3Cz26H+tEXphixRMrSnD0Lk2Cw7FYhli2FstOPzyc7ff7vddg28G2W7btEidoN/ZuKPDyJFbrm8NuLP4Gs6w5K8EQ2XxCHc/mGGMs4yabG2F919eHw+HseRcHp0MX1z0Kggu4ZQ0GscDmgG2sQIDs5YTAjvu9ZkO2v6FuNZZdj2WPr4GH50+euNb2EbYLdgkQkKWWUiUjnRJcGWAvrIQxMYc6STpb7C+Fa4WN4tnde52TCGTmZVmyl1Hbldiu2csvURXb5Q70d7fGPHMqgEU7+i4pmEnRxaVv4LSZ2Xb0wZRr1jdc4k5jCG27IhAEE1wS3hUBt2E7Lu4F15VVYlUxwiXFXSmx6HOq1BAEr20RL+e530yCXjYJ3gfTGIzTiG6XiZj1rIXOwkbbm6c3ax+41G1VJLMBbjcOHm2ey+A9O0su4Sj88UKsftGfl9ixbnAj+FlUCVyHJrR3DMTcAfYj0o+y9X+eeHh+Ivx6vbv1+EHEbJakTICqSlD1CJovhN0MefO/FN1A99vm8H93/xx2HV9J3A36S5YazFOCIi/2o177jLdZyfnRrKQ2zyHv6b1XTyHiDjRoiPH5mpGuq6qXXJ7QrDwiBoRg9R7eFPbST9dDtuV5hH8f3F52Vbw85imbZxfzuoJzS3LpWsShlvD3rerlSAWpdxKz6MzrivQyCcLMrhAcOpUNaVWV4A845inYy9QaLCgEQy6RDZnJTXbVdk+YYEBVCF4h2SKJBiMfK/mRHyCJIIWvhKBWgrdIUV6kfgXH+t574ETBndHdtpgpjJGURFRFahlZBWlP87zMWZEOLy4uROp2G4vHzAwuTVR1AlXNl5dLVumtu1i9gsDGzIwUSPBTc5Y6UuZc67zMOWsvwVGsyiDQcq+ZaM3k025l52YpM1PZv7YrQyoL5matFanfpbL3kYZrFS+LXsqCKQumwcvpnCG8/Pf8/Py83UraLcIsAjw+GN9aCwQ+ZpckSikEDsyMdKzaDZd5+mAiRUo36DKbyayUQhDBTMBJcCxiu8Ipjj7QmYXXTOxmYf/9xAtjMPmq1Uy6zGYxq7UiRTAjcb6l4qXRdgwnJycnZuLuBsYksxQjbRIsP0Va/ojgN8HOBAT7BL+eBrP855/BbAQzmmSWTs1ZNWeV8gPzVSnlBfMXb8owwZOkdqvP85xzTzeYMHeDWR8BjyQSXE9qntXPi0tHLs1CGPEyhjT2LcFkMFPdIMN8VUt9wYzESDBCMEUw9nkwY8GMBDMdzH6twVwfA2HNJVIevhKR/zkRrT+kbs67nmSWFs3g9n5JMIuF5hlcdILt6Pyly/b6Bvrh/uXzbpKZuqpmcBwJ7WadlwVcfIKZmDftc3fz9IMYn7h/7mmSmSRjpR2MIpImBLKE5hkzBF2X5FzSBceTYCZSOqtBZ5XvYeoP8aWUxBwMKadDoOD0Vx/+EHGy7WiQ6oJZUS8PkKwTvCQgvVWCz7E6lwBBB9wNl45d61Zoa+/0ZkgIZqlWzWoW7YFYxYhK3YG7PIAkAe50ubycIbywHfWAmcylFFHvQbsz22cmOoKNnFWq2o6jD6kxH5+9RAyYJU9rqXrTPOdzn1mk9JgqkkkfWudURXImKBxoN9f8+PvHKypod673tRsD0pbUKh1f+I+ux99Hpe2iqutKTPxA84wM3KvTdV1vmufY9HE3nNda1eehu7WB+12rqlORVU+956/tYR5gcNzeM3Nz6j1fIV9hPGy7CwRb+h3eVnn723+iAW5W7SB8EIHI/XZHhlOb50i3O6rNcyg49fd202hWeTn17isSMymbSZ77AQ==";

const NeulyLogo = ({ height = 24, suffix, color = '#fff', link, style }) => {
  const Tag = link ? 'a' : 'span';
  return (
  <Tag {...(link || {})} aria-label={link ? 'Neuly home' : undefined} style={{ display: 'inline-flex', alignItems: 'center', gap: '9px', textDecoration: 'none', ...style }}>
    <img src={logoMarkBase64} alt="" style={{ height: `${Math.round(height * 1.15)}px`, width: 'auto' }} />
    <span style={{ fontSize: `${height}px`, fontWeight: 700, color, letterSpacing: '-0.5px', lineHeight: 1 }}>neuly</span>
    {suffix && <span style={{ fontSize: `${height}px`, fontWeight: 300, color: '#7dd3c0', lineHeight: 1 }}>{suffix}</span>}
  </Tag>
  );
};

// Homepage section backgrounds — each container gets its own texture so the
// page reads as distinct layers instead of one continuous dark field.
const sectionTextures = {
  // teal dot-grid with a soft glow falling from the top
  substances: {
    background: 'radial-gradient(rgba(125,211,192,0.09) 1px, transparent 1.5px), radial-gradient(ellipse 80% 55% at 50% 0%, rgba(125,211,192,0.07) 0%, transparent 60%), #0b100e',
    backgroundSize: '28px 28px, auto, auto',
    borderTop: '1px solid rgba(125,211,192,0.10)',
    borderBottom: '1px solid rgba(255,255,255,0.04)'
  },
  // fine blue blueprint grid
  research: {
    background: 'linear-gradient(rgba(168,197,226,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(168,197,226,0.045) 1px, transparent 1px), linear-gradient(180deg, #0a0f0d 0%, #0b0f13 100%)',
    backgroundSize: '44px 44px, 44px 44px, auto'
  },
  // warm amber wash drifting in from the top-right
  people: {
    background: 'radial-gradient(ellipse 70% 55% at 85% 0%, rgba(240,183,117,0.08) 0%, transparent 60%), radial-gradient(ellipse 50% 40% at 10% 100%, rgba(212,165,201,0.06) 0%, transparent 60%), linear-gradient(180deg, #0a0f0d 0%, #100e0c 100%)',
    borderTop: '1px solid rgba(240,183,117,0.08)'
  },
  // indigo glow + dots for the Care band
  care: {
    background: 'radial-gradient(rgba(92,106,196,0.10) 1px, transparent 1.5px), radial-gradient(ellipse 60% 80% at 50% 50%, rgba(92,106,196,0.10) 0%, transparent 70%), linear-gradient(180deg, #0a0f0d 0%, #0a0f17 50%, #0a0f0d 100%)',
    backgroundSize: '32px 32px, auto, auto',
    borderTop: '1px solid rgba(92,106,196,0.12)',
    borderBottom: '1px solid rgba(92,106,196,0.12)'
  },
  // teal spotlight behind the closing call-to-action
  finalCta: {
    background: 'radial-gradient(ellipse 55% 65% at 50% 45%, rgba(125,211,192,0.09) 0%, transparent 70%)'
  }
};

const sharedStyles = {
  container: { minHeight: '100vh', backgroundColor: '#0a0f0d', color: '#e8ebe9', fontFamily: '"DM Sans", sans-serif', position: 'relative' },
  section: { padding: '100px 40px', maxWidth: '1280px', margin: '0 auto' },
  sectionTitle: { fontFamily: '"Fraunces", serif', fontSize: '42px', fontWeight: 600, color: '#fff', marginBottom: '16px', textAlign: 'center' },
  sectionSubtitle: { fontSize: '18px', color: '#a0a8a4', textAlign: 'center', maxWidth: '600px', margin: '0 auto 48px', lineHeight: 1.7 },
  card: { padding: '28px', background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.06)', borderRadius: '20px', transition: 'all 0.3s' },
  button: { padding: '16px 32px', fontSize: '15px', fontWeight: 600, background: '#7dd3c0', color: '#0a0f0d', border: 'none', borderRadius: '30px', cursor: 'pointer', transition: 'all 0.2s' },
  buttonOutline: { padding: '16px 32px', fontSize: '15px', fontWeight: 600, background: 'transparent', color: '#7dd3c0', border: '1px solid rgba(125, 211, 192, 0.4)', borderRadius: '30px', cursor: 'pointer' },
  buttonDark: { padding: '16px 32px', fontSize: '15px', fontWeight: 600, background: '#1a1f1d', color: '#fff', border: 'none', borderRadius: '30px', cursor: 'pointer' },
};

const substanceColors = { 'Psilocybin': '#7dd3c0', 'MDMA': '#f0b775', 'Ketamine': '#a8c5e2', 'LSD': '#d4a5c9', 'Ayahuasca': '#98d4a0', 'Ibogaine': '#98d4a0', 'DMT': '#e8c898', '5-MeO-DMT': '#e8c898', 'Mescaline': '#d4a5c9', 'Cannabis': '#e8c898', 'All': '#7dd3c0', 'All Research': '#7dd3c0', 'Multiple': '#a8c5e2' };
const subColor = (sub) => substanceColors[sub] || '#98d4a0';

// ============================================================
// Live-data normalizers — map API records (see crawlers/src/models/types.ts)
// onto the display shapes the page components render.
// ============================================================
const fmtLocation = (loc) => {
  if (!loc) return '—';
  if (typeof loc === 'string') return loc;
  const parts = [loc.facility || loc.venue, loc.city, loc.state, loc.country].filter(Boolean);
  if (loc.remote) parts.push('Remote');
  return parts.length ? parts.join(', ') : '—';
};

const pickEmoji = (seed, set) => {
  let h = 7;
  for (const ch of String(seed || '')) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return set[Math.abs(h) % set.length];
};
const COMPANY_EMOJIS = ['🧬', '🔬', '💊', '🌿', '🧠', '⚗️', '🌱', '✨', '🍄', '🔭'];
const ROLE_EMOJIS = { 'Researcher': '🧑‍🔬', 'Executive': '💼', 'Clinician': '🩺', 'Advocate': '📣', 'Investor': '📈', 'Founder': '🚀' };
const EVENT_EMOJIS = { 'Conference': '🌐', 'Webinar': '🎙️', 'Workshop': '🛠️', 'Summit': '📈', 'Meetup': '🔄' };
const CURRENCY_SYMBOLS = { USD: '$', GBP: '£', EUR: '€', CAD: 'CA$', AUD: 'AU$' };

const fmtSalary = (r) => {
  if (!r || (r.min == null && r.max == null)) return 'Competitive';
  const sym = CURRENCY_SYMBOLS[r.currency] || '$';
  const k = (n) => `${sym}${Math.round(n / 1000)}K`;
  if (r.min != null && r.max != null) return `${k(r.min)} - ${k(r.max)}`;
  return k(r.min != null ? r.min : r.max);
};

const timeAgo = (dateStr) => {
  if (!dateStr) return 'Recently';
  const days = Math.max(0, Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000));
  if (days === 0) return 'Today';
  if (days === 1) return '1 day ago';
  if (days < 7) return `${days} days ago`;
  if (days < 30) { const w = Math.floor(days / 7); return `${w} week${w > 1 ? 's' : ''} ago`; }
  const m = Math.floor(days / 30);
  return `${m} month${m > 1 ? 's' : ''} ago`;
};

const normalizeCompany = (c) => ({
  id: c.id || c.name,
  name: c.name,
  type: c.type || 'Biotech',
  stage: c.stage || 'Private',
  ticker: c.ticker,
  founded: c.founded || '—',
  hq: fmtLocation(c.headquarters),
  employees: c.employeeCount || '—',
  substances: c.substances || [],
  description: c.description || '',
  focus: c.focus || '—',
  funding: (typeof c.funding === 'string' ? c.funding : c.funding && c.funding.total) || '—',
  website: (c.website || '').replace(/^https?:\/\//, '') || '—',
  logo: pickEmoji(c.name, COMPANY_EMOJIS),
  pipeline: (c.pipeline || []).map(p => ({
    name: p.drugName || p.name || '—',
    phase: p.phase || '—',
    indication: p.indication || '—',
    status: p.status || 'Active',
    expectedCompletion: p.expectedCompletion || ''
  })),
  news: c.news || [],
  team: (c.team || c.leadership || []).map(m => ({ name: m.name, role: m.role || m.title || '', personId: m.personId, source: m.source, imageUrl: m.imageUrl }))
});

const normalizePerson = (p) => ({
  id: p.id || p.name,
  name: p.name,
  role: p.role || 'Researcher',
  title: p.title || p.role || '',
  org: p.organization || p.org || '—',
  location: fmtLocation(p.location),
  bio: p.bio || '',
  expertise: p.expertise || [],
  papers: (p.publications && p.publications.count) != null ? p.publications.count : '—',
  citations: (p.publications && p.publications.citations) != null ? p.publications.citations.toLocaleString() + '+' : '—',
  image: ROLE_EMOJIS[p.role] || '👤',
  imageUrl: p.imageUrl,
  imageSource: p.imageSource,
  companyIds: p.companyIds || [],
  affiliations: p.affiliations || []
});

const normalizeStudy = (t) => {
  const substance = (t.substances && t.substances[0]) || 'Multiple';
  const rawStatus = t.status || '';
  const status = /recruit/i.test(rawStatus) ? 'Recruiting' : /complet/i.test(rawStatus) ? 'Completed' : /terminat|withdraw|suspend/i.test(rawStatus) ? 'Stopped' : 'Active';
  const locs = t.locations || [];
  const location = locs.length > 1 ? `${locs.length} sites` : locs.length === 1 ? fmtLocation(locs[0]) : '—';
  return {
    id: t.id || t.nctId,
    substance,
    color: subColor(substance),
    title: t.title,
    sponsor: t.sponsor || '—',
    phase: t.phase || 'N/A',
    status,
    location,
    enrollment: typeof t.enrollment === 'number' ? t.enrollment : null,
    nctId: t.nctId,
    rawStatus,
    url: t.url,
    studyType: t.studyType === 'OBSERVATIONAL' ? 'Observational' : t.studyType === 'EXPANDED_ACCESS' ? 'Expanded Access' : 'Interventional',
    hasResults: Boolean(t.hasResults),
    whyStopped: t.whyStopped
  };
};

const normalizeJob = (j) => ({
  id: j.id,
  title: j.title,
  company: j.company,
  companyLogo: pickEmoji(j.company, COMPANY_EMOJIS),
  type: j.type || 'Research',
  // ATS data often omits the country for US postings; a two-letter state
  // code implies United States so the location filter can match it.
  location: fmtLocation(j.location) + (j.location && j.location.state && !j.location.country ? ', United States' : ''),
  salary: fmtSalary(j.salaryRange),
  posted: timeAgo(j.postedDate),
  description: j.description || '',
  url: j.sourceUrl
});

const fmtEventDate = (e) => {
  if (!e.startDate) return 'TBA';
  const opts = { month: 'short', day: 'numeric' };
  const start = new Date(e.startDate + 'T12:00:00');
  const year = start.getFullYear();
  if (e.endDate && e.endDate !== e.startDate) {
    const end = new Date(e.endDate + 'T12:00:00');
    return `${start.toLocaleDateString('en-US', opts)} - ${end.toLocaleDateString('en-US', opts)}, ${year}`;
  }
  return `${start.toLocaleDateString('en-US', opts)}, ${year}`;
};

const normalizeEvent = (e) => ({
  id: e.id,
  title: e.title,
  type: e.type || 'Conference',
  format: e.format || 'In-Person',
  date: fmtEventDate(e),
  location: e.format === 'Virtual' ? 'Online' : fmtLocation(e.location),
  host: e.organizer || '—',
  description: e.description || '',
  price: e.price ? (e.price.isFree ? 'Free' : e.price.amount != null ? `${CURRENCY_SYMBOLS[e.price.currency] || '$'}${e.price.amount}+` : 'TBA') : 'TBA',
  image: EVENT_EMOJIS[e.type] || '📅',
  featured: (e.expectedAttendees || 0) >= 1000,
  attendees: e.expectedAttendees ? e.expectedAttendees.toLocaleString() + '+' : '—',
  website: e.website || e.registrationUrl
});

const AmbientBackground = () => (
  <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, pointerEvents: 'none', zIndex: 0, overflow: 'hidden' }}>
    <div style={{ position: 'absolute', borderRadius: '50%', filter: 'blur(120px)', animation: 'float 25s ease-in-out infinite', width: '800px', height: '800px', background: 'radial-gradient(circle, rgba(125, 211, 192, 0.12) 0%, transparent 70%)', top: '-300px', right: '-200px' }} />
    <div style={{ position: 'absolute', borderRadius: '50%', filter: 'blur(120px)', animation: 'float 20s ease-in-out infinite', width: '600px', height: '600px', background: 'radial-gradient(circle, rgba(168, 197, 226, 0.08) 0%, transparent 70%)', top: '40%', left: '-200px', animationDelay: '-7s' }} />
    <div style={{ position: 'absolute', borderRadius: '50%', filter: 'blur(100px)', animation: 'float 22s ease-in-out infinite', width: '500px', height: '500px', background: 'radial-gradient(circle, rgba(240, 183, 117, 0.06) 0%, transparent 70%)', bottom: '10%', right: '10%', animationDelay: '-12s' }} />
  </div>
);

// Primary tabs shown as buttons across the bottom on mobile/tablet;
// everything else lives in the "More" sheet.
const MOBILE_TABS = [
  ['dashboard', 'Home', '📊'],
  ['live', 'Live', '⚡'],
  ['research', 'Research', '🔬'],
  ['studies', 'Studies', '🧪']
];
const MOBILE_MORE_ITEMS = [
  ['find-a-trial', 'Find a Trial', '🧭'],
  ['datasets', 'My Datasets', '🗂️'],
  ['account', 'Account & API', '⚙️'],
  ['partners', 'Partner portal', '🤝'],
  ['pricing', 'Plans & Pricing', '💎'],
  ['care', 'Care', '🏥'],
  ['companies', 'Companies', '🏢'],
  ['people', 'People', '👥'],
  ['jobs', 'Jobs', '💼'],
  ['events', 'Events', '📅'],
  ['education', 'My Courses', '🎓']
];

const MobileTabBar = ({ user, signOut, currentPage, setCurrentPage }) => {
  const [sheetOpen, setSheetOpen] = useState(false);
  const morePages = MOBILE_MORE_ITEMS.map(([page]) => page);
  const moreActive = sheetOpen || morePages.includes(currentPage);

  const go = (page) => { setCurrentPage(page); setSheetOpen(false); window.scrollTo(0, 0); };

  return (
    <>
      {sheetOpen && (
        <>
          <div className="neuly-sheet-backdrop" onClick={() => setSheetOpen(false)} />
          <div className="neuly-sheet">
            <div className="grabber" />
            {MOBILE_MORE_ITEMS.map(([page, label, icon]) => (
              <button key={page} className="neuly-sheet-item" onClick={() => go(page)}>
                <span className="icon">{icon}</span>{label}
                {currentPage === page && <span style={{ marginLeft: 'auto', color: '#7dd3c0' }}>●</span>}
              </button>
            ))}
            <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', margin: '8px 0' }} />
            <button className="neuly-sheet-item danger" onClick={() => { signOut(); setSheetOpen(false); }}>
              <span className="icon">🚪</span>Sign Out
            </button>
          </div>
        </>
      )}
      <nav className="neuly-tabbar" aria-label="Main">
        {MOBILE_TABS.map(([page, label, icon]) => (
          <button key={page} className={`neuly-tab${currentPage === page && !sheetOpen ? ' active' : ''}`} onClick={() => go(page)}>
            <span className="icon">{icon}</span>{label}
          </button>
        ))}
        <button className={`neuly-tab${moreActive ? ' active' : ''}`} aria-expanded={sheetOpen} onClick={() => setSheetOpen(!sheetOpen)}>
          <span className="icon">⋯</span>More
        </button>
      </nav>
    </>
  );
};

const Navigation = ({ user, openAuth, signOut, currentPage, setCurrentPage }) => {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onDown = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [menuOpen]);
  const isMobile = useIsMobile();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navItems = user
    ? [['dashboard', 'Dashboard'], ['live', '● Live'], ['find-a-trial', 'Find a Trial'], ['research', 'Research'], ['companies', 'Companies'], ['people', 'People'], ['studies', 'Studies'], ['care', 'Care'], ['datasets', 'Datasets']]
    : [['find-a-trial', 'Find a Trial'], ['live', '● Live'], ['research', 'Research'], ['companies', 'Companies'], ['studies', 'Studies'], ['care', 'Care'], ['pricing', 'Pricing'], ['partners', 'For Partners']];

  // Mobile/tablet, signed in: iPhone-app chrome — slim top header with
  // the page context, tab buttons across the bottom.
  if (isMobile && user) {
    return (
      <>
        <nav style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100, padding: 'calc(10px + env(safe-area-inset-top)) 20px 10px', backgroundColor: 'rgba(10, 15, 13, 0.95)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <NeulyLogo height={20} link={pageLink('dashboard', setCurrentPage)} />
          <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'linear-gradient(135deg, #7dd3c0 0%, #a8c5e2 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', fontWeight: 600, color: '#0a0f0d' }}>{initialOf(user)}</div>
        </nav>
        <MobileTabBar user={user} signOut={signOut} currentPage={currentPage} setCurrentPage={setCurrentPage} />
      </>
    );
  }

  // Mobile/tablet, signed out: slim marketing header
  if (isMobile) {
    return (
      <nav style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100, padding: 'calc(10px + env(safe-area-inset-top)) 20px 10px', backgroundColor: scrolled ? 'rgba(10, 15, 13, 0.95)' : 'transparent', backdropFilter: scrolled ? 'blur(20px)' : 'none', WebkitBackdropFilter: scrolled ? 'blur(20px)' : 'none', transition: 'all 0.3s', borderBottom: scrolled ? '1px solid rgba(255,255,255,0.06)' : 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <NeulyLogo height={20} link={pageLink('home', setCurrentPage)} />
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <a className="hide-narrow" {...pageLink('find-a-trial', setCurrentPage)} style={{ color: '#a0a8a4', fontSize: '14px', fontWeight: 500, padding: '10px 8px', textDecoration: 'none', whiteSpace: 'nowrap' }}>Find a Trial</a>
          <button onClick={() => openAuth('login')} style={{ background: 'transparent', border: 'none', color: '#e8ebe9', fontSize: '14px', fontWeight: 500, cursor: 'pointer', padding: '10px 12px' }}>Log In</button>
          <button onClick={() => openAuth('signup')} style={{ background: '#7dd3c0', border: 'none', color: '#0a0f0d', fontSize: '14px', fontWeight: 600, padding: '10px 18px', borderRadius: '10px', cursor: 'pointer' }}>Join Free</button>
        </div>
      </nav>
    );
  }

  return (
    <nav style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100, padding: '16px 0', backgroundColor: scrolled ? 'rgba(10, 15, 13, 0.95)' : 'transparent', backdropFilter: scrolled ? 'blur(20px)' : 'none', transition: 'all 0.3s', borderBottom: scrolled ? '1px solid rgba(255,255,255,0.06)' : 'none' }}>
      <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <NeulyLogo height={24} link={pageLink(user ? 'dashboard' : 'home', setCurrentPage)} />
        <div style={{ display: 'flex', gap: '28px' }}>
          {navItems.map(([page, label]) => (
            <a key={page} {...pageLink(page, setCurrentPage)} aria-current={currentPage === page ? 'page' : undefined} style={{ color: currentPage === page ? '#7dd3c0' : '#a0a8a4', fontSize: '14px', fontWeight: 500, transition: 'color 0.2s', textDecoration: 'none', whiteSpace: 'nowrap' }}>{label}</a>
          ))}
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          {user ? (
            <div ref={menuRef} style={{ position: 'relative' }}>
              <button type="button" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-label="Account menu" style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', padding: '8px 16px', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'linear-gradient(135deg, #7dd3c0 0%, #a8c5e2 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', fontWeight: 600, color: '#0a0f0d' }}>{initialOf(user)}</div>
                <span style={{ color: '#fff', fontSize: '14px', fontWeight: 500 }}>{displayName(user).split(' ')[0]}</span>
              </button>
              {menuOpen && (
                <div style={{ position: 'absolute', top: '100%', right: 0, marginTop: '8px', width: '250px', maxHeight: '80vh', overflowY: 'auto', background: 'rgba(20,25,23,0.98)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', padding: '8px', animation: 'slideUp 0.2s' }}>
                  <div style={{ padding: '10px 16px 6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span style={{ fontSize: '12px', color: '#6b7370' }}>{user.email}</span><PlanBadge plan={user.plan} /></div>
                  {[['account', '⚙️ Account & API keys'], ['datasets', '🗂️ My Datasets'], ['partners', '🤝 Partner portal'], ['pricing', '💎 Plans & Pricing'], ...(user.role === 'admin' ? [['recruiting-console', '🎯 Recruiting console'], ['admin', '🛠️ Admin console']] : [])].map(([page, label]) => (
                    <a key={page} {...pageLink(page, setCurrentPage, () => setMenuOpen(false))} style={{ display: 'block', padding: '10px 16px', borderRadius: '8px', fontSize: '14px', color: '#e8ebe9', textDecoration: 'none' }}>{label}</a>
                  ))}
                  <a href="/docs" style={{ display: 'block', padding: '10px 16px', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', color: '#e8ebe9', textDecoration: 'none' }}>📘 API Documentation</a>
                  <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', margin: '8px 0' }} />
                  {[['dashboard', '📊 Dashboard'], ['live', '⚡ Industry Live'], ['research', '🔬 Research Agent'], ['companies', '🏢 Companies'], ['people', '👥 People'], ['jobs', '💼 Jobs'], ['events', '📅 Events'], ['education', '🎓 My Courses'], ['care', '🏥 Care Directory'], ['studies', '🧪 Clinical Studies']].map(([page, label]) => (
                    <a key={page} {...pageLink(page, setCurrentPage, () => setMenuOpen(false))} style={{ display: 'block', padding: '10px 16px', borderRadius: '8px', fontSize: '14px', color: '#a0a8a4', textDecoration: 'none' }}>{label}</a>
                  ))}
                  <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', marginTop: '8px', paddingTop: '8px' }}>
                    <button type="button" onClick={() => { signOut(); setMenuOpen(false); }} style={{ ...textButton, display: 'block', width: '100%', padding: '10px 16px', fontSize: '14px', color: '#e57373' }}>🚪 Sign Out</button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <button onClick={() => openAuth('login')} style={{ background: 'transparent', border: 'none', color: '#e8ebe9', fontSize: '14px', fontWeight: 500, cursor: 'pointer', padding: '10px 16px' }}>Log In</button>
              <button onClick={() => openAuth('signup')} style={{ background: '#7dd3c0', border: 'none', color: '#0a0f0d', fontSize: '14px', fontWeight: 600, padding: '10px 24px', borderRadius: '8px', cursor: 'pointer' }}>Join Free</button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

// Platform Screenshot Component
const PlatformScreenshot = () => {
  const counts = useApiData()?.stats?.counts || {};
  const compact = (n) => (n == null ? '—' : new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n));
  return (
  <div aria-hidden="true" style={{ position: 'relative', width: '500px', height: '360px', animation: 'floatScreen 6s ease-in-out infinite', perspective: '1000px' }}>
    <div style={{ background: 'linear-gradient(180deg, #1a1f1d 0%, #141918 100%)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 40px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.05)', overflow: 'hidden', transform: 'rotate(2deg)' }}>
      <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <div style={{ display: 'flex', gap: '6px' }}>
          <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#ff5f57' }} />
          <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#ffbd2e' }} />
          <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#28ca42' }} />
        </div>
        <div style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
          <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: '6px', padding: '6px 40px', fontSize: '11px', color: '#6b7370' }}>neuly.com/research</div>
        </div>
      </div>
      <div style={{ padding: '20px', background: '#0a0f0d' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          {[{ color: '#7dd3c0', label: 'Psilocybin' }, { color: '#f0b775', label: 'MDMA' }, { color: '#a8c5e2', label: 'Ketamine' }, { color: '#d4a5c9', label: 'Ayahuasca' }].map((item, i) => (
            <div key={i} style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '10px', padding: '14px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: `${item.color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: item.color }} />
              </div>
              <div>
                <div style={{ fontSize: '11px', fontWeight: 600, color: '#fff', marginBottom: '2px' }}>{item.label}</div>
                <div style={{ width: '40px', height: '6px', borderRadius: '3px', background: 'rgba(255,255,255,0.1)' }} />
              </div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: '16px', marginTop: '16px' }}>
          {[['Studies', counts.clinicalTrials], ['People', counts.people], ['News', counts.news]].map(([label, value]) => (
            <div key={label} style={{ flex: 1, background: 'rgba(125,211,192,0.05)', borderRadius: '8px', padding: '12px', textAlign: 'center' }}>
              <div style={{ fontSize: '16px', fontWeight: 600, color: '#7dd3c0' }}>{compact(value)}</div>
              <div style={{ fontSize: '10px', color: '#6b7370', marginTop: '2px' }}>{label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
    <div style={{ position: 'absolute', bottom: '-40px', left: '50%', transform: 'translateX(-50%)', width: '80%', height: '40px', background: 'radial-gradient(ellipse, rgba(125,211,192,0.3) 0%, transparent 70%)', filter: 'blur(20px)' }} />
  </div>
  );
};

// Live counts for the marketing hero — real numbers from the database
const HeroStats = () => {
  const apiData = useApiData();
  const counts = apiData?.stats?.counts;
  const fmt = (n) => n != null ? n.toLocaleString() : '—';
  return (
    <div style={{ display: 'flex', gap: '40px', flexWrap: 'wrap' }}>
      {[
        { value: fmt(counts?.clinicalTrials), label: 'Clinical Studies' },
        { value: fmt(counts?.researchPapers), label: 'Research Papers' },
        { value: fmt(counts?.companies), label: 'Companies Tracked' }
      ].map((stat, i) => (
        <div key={i}>
          <div style={{ fontFamily: '"Fraunces", serif', fontSize: '32px', fontWeight: 600, color: '#fff', marginBottom: '2px' }}>{stat.value}</div>
          <div style={{ fontSize: '13px', color: '#6b7370', fontWeight: 500 }}>{stat.label}</div>
        </div>
      ))}
    </div>
  );
};
