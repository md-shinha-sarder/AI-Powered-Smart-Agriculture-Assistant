import { useEffect, useRef, useState } from 'react'
import { Activity, ArrowRight, Bot, Check, ChevronDown, CircleHelp, CloudSun, FileImage, Home, LayoutDashboard, Leaf, LoaderCircle, Plus, Send, Settings2, ShieldCheck, Sprout, Stethoscope, Trash2, UserRound, Waves, X } from 'lucide-react'
import './FarmAdvisor.css'

const crops = ['Rice', 'Wheat', 'Tomato', 'Potato', 'Maize', 'Chili', 'Jute', 'Other']
const stages = ['Seedling', 'Vegetative', 'Flowering', 'Fruiting / grain filling', 'Harvest']
const prompts = [
  { icon: Stethoscope, title: 'Diagnose a crop problem', question: 'The leaves on my crop are turning yellow. What should I check first?' },
  { icon: Waves, title: 'Plan irrigation', question: 'How can I tell whether my field needs irrigation today?' },
  { icon: Sprout, title: 'Improve soil health', question: 'What practical steps can improve soil health for my next planting?' },
]
const storageKey = 'fieldwise-conversations-v1'
const emptyMessages = []

function readConversations() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    return Array.isArray(stored) ? stored : []
  } catch {
    return []
  }
}

function buildLocalAdvice({ crop, stage, region, language, hasPhoto }) {
  const location = region || 'your area'
  if (language === 'Bangla') {
    return `${crop}-এর ${stage} পর্যায়ে, প্রথমে পাতা, কান্ড ও মাটির রকম পর্যবেক্ষণ করুন।\n\nসম্ভাব্য কারণ: আলোচনায় দেওয়া লক্ষণ অনুযায়ী পানি-পুষ্টি জনিত চাপ, রোগ বা পোকা থাকতে পারে।\n\nযা করবেন:\n• অতিরিক্ত পানি এবং পানি নিষ্কাশনের সমস্যা পরীক্ষা করুন।\n• পাতা-পোকা, ময়লা দাগ এবং মাটি শুকনো/অতি ভেজা কিনা দেখুন।\n• একটি দাগ বা আক্রান্ত অংশকে সুস্থ অংশ থেকে আলাদা রেখে উপসর্গের পরিবর্তন পর্যবেক্ষণ করুন।\n• সন্দেহজনক রাসায়নিক না দিয়ে পর্যবেক্ষণ, পরিচ্ছন্নতা এবং স্থানীয় সারের পরামর্শ অনুসরণ করুন।\n\n${hasPhoto ? 'আপলোড করা ছবির দৃশ্যমান অংশের ভিত্তিতে: ফোকাস করা পাতা-পড়া ছবি থাকলে আলাদা ছত্রাক বা পোকার লক্ষণ শনাক্ত করা সহজ হবে। ' : ''}${location}-এর স্থানীয় কৃষি কর্মকর্তা বা কৃষি সম্প্রসারণ অফিসারের সহায়তা নিন, বিশেষ করে দ্রুত ছড়িয়ে পড়া বা পোকা/রোগের উচ্চ ঝুঁকি থাকলে।`
  }
  return `For ${crop} at the ${stage.toLowerCase()} stage, start with observation of the leaves, stems, soil moisture and spread of the symptoms.\n\nLikely concern: the description could indicate water stress, nutrient imbalance, a pest or a disease. It is not possible to confirm a diagnosis without a clear photo or field inspection.\n\nSafe next steps:\n• Check drainage and avoid overwatering or watering during the hottest part of the day.\n• Inspect leaf undersides and stems for insects, webbing or irregular spots.\n• Compare healthy and affected plants, and record changes over 2–3 days.\n• Improve airflow, remove seriously damaged plant material, and avoid unapproved chemical treatments.\n\n${hasPhoto ? 'For the uploaded photo, use a second sharp, close image in natural light if the symptoms are not clearly visible. ' : ''}For location-specific guidance in ${location}, consult a local agricultural extension officer, especially if symptoms spread quickly or could affect a large area.`
}

function FarmAdvisor() {
  const [page, setPage] = useState('home')
  const [authMode, setAuthMode] = useState('login')
  const [userName, setUserName] = useState('Farm visitor')
  const [profileNotice, setProfileNotice] = useState('')
  const [conversations, setConversations] = useState(readConversations)
  const [activeId, setActiveId] = useState(null)
  const [crop, setCrop] = useState('Rice')
  const [stage, setStage] = useState('Vegetative')
  const [region, setRegion] = useState('')
  const [language, setLanguage] = useState('English')
  const [question, setQuestion] = useState('')
  const [photo, setPhoto] = useState(null)
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState('')
  const messagesEndRef = useRef(null)
  const fileInputRef = useRef(null)
  const activeConversation = conversations.find((item) => item.id === activeId)
  const messages = activeConversation?.messages ?? emptyMessages

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(conversations))
  }, [conversations])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, loading])

  useEffect(() => {
    if (page === 'advisor' && question) document.querySelector('#question-input')?.focus()
  }, [page, question])

  function updateConversation(id, transform) {
    setConversations((current) => current.map((item) => item.id === id ? transform(item) : item))
  }

  function startConversation() {
    setActiveId(null)
    setQuestion('')
    setPhoto(null)
    setNotice('')
  }

  async function submitQuestion(event) {
    event.preventDefault()
    const text = question.trim()
    if (!text || loading) return

    const id = activeId ?? crypto.randomUUID()
    const userMessage = { id: crypto.randomUUID(), role: 'user', text, photoName: photo?.name ?? '', createdAt: Date.now() }
    const existing = conversations.find((item) => item.id === id)
    if (existing) {
      updateConversation(id, (item) => ({ ...item, messages: [...item.messages, userMessage], updatedAt: Date.now() }))
    } else {
      setConversations((current) => [{ id, title: text.slice(0, 52), updatedAt: Date.now(), messages: [userMessage] }, ...current])
      setActiveId(id)
    }

    setQuestion('')
    setNotice('')
    setLoading(true)
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 350))
      const answer = buildLocalAdvice({ crop, stage, region, language, hasPhoto: Boolean(photo) })
      updateConversation(id, (item) => ({
        ...item,
        updatedAt: Date.now(),
        messages: [...item.messages, { id: crypto.randomUUID(), role: 'assistant', text: answer, createdAt: Date.now() }],
      }))
    } finally {
      setLoading(false)
      setPhoto(null)
    }
  }

  function removeConversation(id, event) {
    event.stopPropagation()
    setConversations((current) => current.filter((item) => item.id !== id))
    if (activeId === id) startConversation()
  }

  function choosePrompt(text) {
    setQuestion(text)
    setPage('advisor')
    document.querySelector('#question-input')?.focus()
  }

  function signInPreview(event) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const name = formData.get('name') || formData.get('email')?.toString().split('@')[0]
    if (name) setUserName(name.toString())
    setPage('dashboard')
  }

  const frameProps = { page, setPage, conversations, activeId, setActiveId, removeConversation, startConversation, userName }
  let pageContent
  if (page === 'advisor') {
    pageContent = <div className="workspace-grid">
        <section className="advisor-column">
          <div className="advisor-heading">
            <div className="advisor-avatar"><Bot size={20} /></div>
            <div><p className="eyebrow">YOUR AGRICULTURE ADVISOR</p><h1>What is happening in your field?</h1><p>Describe a crop issue and get clear next steps shaped around your farm.</p></div>
          </div>

          <div className="context-bar">
            <label><span>Crop</span><select value={crop} onChange={(event) => setCrop(event.target.value)}>{crops.map((item) => <option key={item}>{item}</option>)}</select></label>
            <span className="context-separator" />
            <label><span>Growth stage</span><select value={stage} onChange={(event) => setStage(event.target.value)}>{stages.map((item) => <option key={item}>{item}</option>)}</select></label>
            <span className="context-separator" />
            <label className="location-label"><span>Farm location</span><input value={region} onChange={(event) => setRegion(event.target.value)} placeholder="Add area or district" /></label>
          </div>

          <div className={`conversation-panel ${messages.length ? 'has-messages' : ''}`}>
            {messages.length === 0 ? <div className="welcome-state">
              <span className="welcome-kicker"><span />FIELDWISE AI</span>
              <h2>Better decisions<br />start with a good question.</h2>
              <p>Tell me what you see, when it started, and what you have already tried. A crop photo can help me understand the problem.</p>
              <div className="prompt-list">{prompts.map(({ icon: Icon, title, question: prompt }) => <button className="prompt-card" key={title} onClick={() => choosePrompt(prompt)}><span className="prompt-icon"><Icon size={17} /></span><span><strong>{title}</strong><small>{prompt}</small></span><ArrowUpIcon /></button>)}</div>
            </div> : <div className="message-list">{messages.map((message) => <article className={`message message-${message.role} ${message.failed ? 'message-failed' : ''}`} key={message.id}>
              <span className="message-avatar">{message.role === 'assistant' ? <Bot size={16} /> : 'F'}</span>
              <div className="message-body"><span className="message-author">{message.role === 'assistant' ? 'Fieldwise advisor' : 'You'}</span><p>{message.text}</p>{message.photoName && <span className="attached-name"><FileImage size={13} />{message.photoName}</span>}</div>
            </article>)}{loading && <div className="thinking-state"><span className="message-avatar"><Bot size={16} /></span><span><LoaderCircle size={16} className="spin" /> Reviewing your field details...</span></div>}<div ref={messagesEndRef} /></div>}
          </div>

          <form className="question-composer" onSubmit={submitQuestion}>
            {photo && <div className="photo-chip"><FileImage size={16} /><span>{photo.name}</span><button type="button" onClick={() => setPhoto(null)} aria-label="Remove photo"><X size={14} /></button></div>}
            <textarea id="question-input" value={question} onChange={(event) => setQuestion(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit() } }} placeholder="Describe a problem, ask for a plan, or share what you observe..." rows={3} maxLength={3000} />
            <div className="composer-toolbar">
              <div className="composer-options"><button type="button" className="photo-button" onClick={() => fileInputRef.current?.click()}><FileImage size={15} /><span>Add crop photo</span></button><input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(event) => { const selected = event.target.files?.[0]; if (selected && selected.size > 3 * 1024 * 1024) { setNotice('Choose a crop photo smaller than 3 MB.'); event.target.value = ''; return } setPhoto(selected ?? null); setNotice('') }} /><label className="language-select">Reply in<select value={language} onChange={(event) => setLanguage(event.target.value)}><option>English</option><option>Bangla</option></select><ChevronDown size={12} /></label></div>
              <span className="character-count">{question.length}/3000</span>
              <button className="send-button" type="submit" disabled={!question.trim() || loading} aria-label="Send question">{loading ? <LoaderCircle size={17} className="spin" /> : <Send size={17} />}</button>
            </div>
            {notice && <p className="request-notice">{notice}</p>}
          </form>
          <p className="advisory-disclaimer"><ShieldCheck size={13} /> AI guidance can be wrong. Confirm high-risk treatment decisions with a local agriculture expert.</p>
        </section>

        <aside className="insight-column">
          <section className="field-photo-card"><img src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=85" alt="Green agricultural fields under a bright sky" /><div className="photo-overlay"><span>FIELD NOTES</span><strong>Every field<br />has a story.</strong></div><span className="photo-index">01 / 04</span></section>
          <section className="guidance-card"><div className="card-heading"><span className="mini-icon"><Activity size={15} /></span><span>GET MORE USEFUL ADVICE</span></div><h2>A little context<br />goes a long way.</h2><ul><li><Check size={14} />Mention when the issue began</li><li><Check size={14} />Describe affected leaves or stems</li><li><Check size={14} />Share recent rain or watering</li><li><Check size={14} />Attach a clear, close photo</li></ul><div className="context-tip"><CloudSun size={16} /><span>Add your district for locally relevant guidance.</span></div></section>
          <section className="trust-card"><span className="trust-icon"><ShieldCheck size={18} /></span><div><strong>Advice with care</strong><p>Suggestions are educational, not a substitute for local expertise or product labels.</p></div></section>
          <div className="api-footnote"><span className="api-led led-ready" />Answers are generated locally. No API key required.</div>
        </aside>
      </div>
  } else if (page === 'dashboard') {
    pageContent = <DashboardPage userName={userName} onAsk={choosePrompt} onOpenAdvisor={() => setPage('advisor')} />
  } else if (page === 'profile') {
    pageContent = <ProfilePage userName={userName} setUserName={setUserName} notice={profileNotice} setNotice={setProfileNotice} />
  } else if (page === 'admin') {
    pageContent = <AdminPage />
  } else if (page === 'login' || page === 'register') {
    pageContent = <AuthPage mode={authMode} setMode={(mode) => { setAuthMode(mode); setPage(mode) }} onSubmit={signInPreview} onGuest={() => setPage('dashboard')} />
  } else {
    pageContent = <LandingPage onGetStarted={() => setPage('dashboard')} onSignIn={() => { setAuthMode('login'); setPage('login') }} onAsk={choosePrompt} />
  }

  return <AppFrame {...frameProps}>{pageContent}</AppFrame>
}

function AppFrame({ page, setPage, conversations, activeId, setActiveId, removeConversation, startConversation, userName, children }) {
  const titles = { home: 'Home', dashboard: 'Dashboard', advisor: 'AI advisor', profile: 'My profile', admin: 'Admin panel', login: 'Sign in', register: 'Create account' }
  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#home" onClick={(event) => { event.preventDefault(); setPage('home') }}>
        <span className="brand-icon"><Sprout size={20} /></span>
        <span className="brand-name">Fieldwise<small>SMART AGRICULTURE</small></span>
      </a>
      <button className="new-chat-button" onClick={() => { startConversation(); setPage('advisor') }}><Plus size={17} /> New question <span>+</span></button>
      <div className="sidebar-label">WORKSPACE</div>
      <nav className="primary-nav" aria-label="Main navigation">
        <button className={page === 'home' ? 'nav-active' : ''} onClick={() => setPage('home')}><Home size={16} />Home</button>
        <button className={page === 'dashboard' ? 'nav-active' : ''} onClick={() => setPage('dashboard')}><LayoutDashboard size={16} />Dashboard</button>
        <button className={page === 'advisor' ? 'nav-active' : ''} onClick={() => setPage('advisor')}><Bot size={16} />AI advisor</button>
        <button className={page === 'profile' ? 'nav-active' : ''} onClick={() => setPage('profile')}><UserRound size={16} />My profile</button>
        <button className={page === 'admin' ? 'nav-active' : ''} onClick={() => setPage('admin')}><Settings2 size={16} />Admin panel</button>
      </nav>
      <div className="sidebar-label recent-label">RECENT QUESTIONS</div>
      <div className="conversation-list">
        {conversations.map((conversation) => <button className={`conversation-item ${activeId === conversation.id ? 'conversation-active' : ''}`} key={conversation.id} onClick={() => { setActiveId(conversation.id); setPage('advisor') }}>
          <span>{conversation.title}</span><Trash2 size={14} onClick={(event) => removeConversation(conversation.id, event)} aria-label="Delete conversation" />
        </button>)}
        {conversations.length === 0 && <p className="empty-history">Your questions will be saved here.</p>}
      </div>
      <div className="sidebar-foot"><span className="avatar">{userName.charAt(0).toUpperCase()}</span><span><strong>{userName}</strong><small>Farmer workspace</small></span><button className="profile-shortcut" onClick={() => setPage('profile')} aria-label="Open profile"><CircleHelp size={16} /></button></div>
    </aside>
    <main className="main-workspace">
      <header className="topbar">
        <div className="breadcrumbs"><strong>Fieldwise</strong><span className="breadcrumb-divider">/</span><span>{titles[page] ?? 'Home'}</span></div>
        <div className="connection-status status-ready"><i />Prototype preview</div>
      </header>
      {children}
    </main>
  </div>
}

function LandingPage({ onGetStarted, onSignIn, onAsk }) {
  return <div className="page-content landing-page">
    <section className="landing-hero">
      <div className="landing-copy">
        <span className="welcome-kicker"><span />SMARTER FARMING, ONE STEP AT A TIME</span>
        <h1>Good decisions grow<br />from healthy fields.</h1>
        <p>Get practical crop-care guidance, learn what to look for, and make more confident decisions throughout the growing season.</p>
        <div className="landing-actions"><button className="primary-action" onClick={onGetStarted}>Explore your dashboard <ArrowRight size={16} /></button><button className="text-action" onClick={onSignIn}>Sign in</button></div>
        <div className="landing-proof"><span><Check size={14} />Bangla and English support</span><span><Check size={14} />Guidance for local farms</span></div>
      </div>
      <div className="landing-image"><img src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=85" alt="Green farmland stretching toward the horizon" /><div className="image-caption"><Sprout size={17} /><span><strong>Grow with confidence</strong><small>Knowledge for every season</small></span></div></div>
    </section>
    <section className="landing-features">
      <div className="section-intro"><span className="eyebrow">YOUR FARM, SUPPORTED</span><h2>Start with what your crops need.</h2><p>Useful tools, clear steps, and advice that keeps farmer decisions at the center.</p></div>
      <div className="feature-grid">
        <button className="feature-tile" onClick={() => onAsk('My crop has visible spots or discoloration. What should I inspect first?')}><span className="feature-icon"><Stethoscope size={19} /></span><strong>Check a crop concern</strong><span>Describe symptoms and get safe next steps.</span><ArrowRight size={15} /></button>
        <button className="feature-tile" onClick={() => onAsk('Help me plan watering for my crop based on its growth stage and recent weather.')}><span className="feature-icon"><Waves size={19} /></span><strong>Plan crop care</strong><span>Ask about watering, soil, or crop growth.</span><ArrowRight size={15} /></button>
        <button className="feature-tile" onClick={onGetStarted}><span className="feature-icon"><LayoutDashboard size={19} /></span><strong>Keep your field notes</strong><span>Review questions and keep farm details close.</span><ArrowRight size={15} /></button>
      </div>
    </section>
    <p className="prototype-note"><ShieldCheck size={14} />Educational guidance only. Confirm high-risk treatment decisions with a local agriculture expert.</p>
  </div>
}

function DashboardPage({ userName, onAsk, onOpenAdvisor }) {
  return <div className="page-content dashboard-page">
    <div className="page-heading"><div><span className="eyebrow">YOUR FIELD DESK</span><h1>Good day, {userName}.</h1><p>A clear view of your field tools and the next step for your crops.</p></div><button className="primary-action" onClick={onOpenAdvisor}><Plus size={16} /> Ask the advisor</button></div>
    <section className="dashboard-hero">
      <div><span className="welcome-kicker"><span />FIELDWISE ADVISOR</span><h2>Noticed something<br />different in your crop?</h2><p>Share what changed, when it began, and your crop’s growth stage for practical guidance.</p><button className="light-action" onClick={() => onAsk('I noticed a change in my crop. Help me figure out what information to check first.')}>Describe a crop issue <ArrowRight size={15} /></button></div>
      <div className="dashboard-hero-art"><Sprout size={92} strokeWidth={1} /><span>CARE FOR<br />WHAT YOU GROW</span></div>
    </section>
    <div className="section-title-row"><div><span className="eyebrow">YOUR FARMING TOOLS</span><h2>What would you like to work on?</h2></div></div>
    <div className="dashboard-tools">
      <button className="dashboard-tool" onClick={() => onAsk('My crop has spots or discoloration. What should I observe before seeking a diagnosis?')}><span className="feature-icon"><Stethoscope size={19} /></span><strong>Crop health</strong><p>Describe symptoms and learn what to inspect.</p><span className="tool-link">Open advisor <ArrowRight size={14} /></span></button>
      <button className="dashboard-tool" onClick={() => onAsk('How can I decide whether my field needs irrigation today?')}><span className="feature-icon"><Waves size={19} /></span><strong>Watering guidance</strong><p>Think through crop stage, soil, and recent rain.</p><span className="tool-link">Ask a question <ArrowRight size={14} /></span></button>
      <button className="dashboard-tool" onClick={() => onAsk('What information should I consider before choosing fertilizer for my crop?')}><span className="feature-icon"><Leaf size={19} /></span><strong>Soil & nutrients</strong><p>Explore practical soil and nutrient questions.</p><span className="tool-link">Ask a question <ArrowRight size={14} /></span></button>
    </div>
    <div className="dashboard-bottom">
      <section className="dashboard-card"><div className="card-title"><span className="feature-icon"><CloudSun size={18} /></span><div><span className="eyebrow">ADVICE THAT HELPS</span><h3>Give your question a little context</h3></div></div><ul className="dashboard-checklist"><li><Check size={14} />Choose a crop and growth stage</li><li><Check size={14} />Mention your area and recent weather</li><li><Check size={14} />Describe what changed and when</li></ul></section>
      <section className="dashboard-card history-card"><span className="eyebrow">RECENT FIELD NOTES</span><h3>Your questions, in one place.</h3><p>Questions you ask the advisor are saved in this browser so you can return to them.</p><button className="text-action" onClick={onOpenAdvisor}>View your advisor <ArrowRight size={14} /></button></section>
    </div>
    <p className="prototype-note"><ShieldCheck size={14} />This design preview uses local example content; no farm sensor or weather data is connected.</p>
  </div>
}

function AuthPage({ mode, setMode, onSubmit, onGuest }) {
  const registering = mode === 'register'
  return <div className="auth-page">
    <section className="auth-card">
      <span className="brand-icon auth-brand-icon"><Sprout size={20} /></span>
      <span className="eyebrow">{registering ? 'JOIN FIELDWISE' : 'WELCOME BACK'}</span>
      <h1>{registering ? 'Create your farm account' : 'Sign in to Fieldwise'}</h1>
      <p>{registering ? 'Set up a profile to keep your farm details together.' : 'Return to your field desk and saved questions.'}</p>
      <div className="auth-tabs"><button className={!registering ? 'auth-tab-active' : ''} onClick={() => setMode('login')}>Sign in</button><button className={registering ? 'auth-tab-active' : ''} onClick={() => setMode('register')}>Create account</button></div>
      <form className="auth-form" onSubmit={onSubmit}>
        {registering && <label>Full name<input name="name" autoComplete="name" placeholder="Your name" required /></label>}
        <label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></label>
        <label>Password<input name="password" type="password" autoComplete={registering ? 'new-password' : 'current-password'} placeholder="At least 8 characters" minLength="8" required /></label>
        {registering && <label>Farm area or district<input name="district" placeholder="e.g. Khulna" /></label>}
        <button className="primary-action auth-submit" type="submit">{registering ? 'Preview account setup' : 'Preview sign in'} <ArrowRight size={15} /></button>
      </form>
      <p className="auth-preview-note"><ShieldCheck size={14} />Preview only: account access is not connected to a backend yet.</p>
      <button className="guest-action" onClick={onGuest}>Continue as a guest</button>
    </section>
    <div className="auth-side-note"><Leaf size={19} /><span>Practical guidance<br />for every growing season.</span></div>
  </div>
}

function ProfilePage({ userName, setUserName, notice, setNotice }) {
  function saveProfile(event) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const name = formData.get('name')?.toString().trim()
    if (name) setUserName(name)
    setNotice('Profile preview saved in this session. Account syncing is not connected yet.')
  }
  return <div className="page-content profile-page">
    <div className="page-heading"><div><span className="eyebrow">YOUR FIELD DESK</span><h1>Profile & farm details</h1><p>Keep the context you share with your agriculture advisor up to date.</p></div></div>
    <div className="profile-layout">
      <section className="profile-card">
        <div className="profile-card-heading"><span className="profile-avatar"><UserRound size={23} /></span><div><h2>Personal information</h2><p>These details are shown in this local UI preview.</p></div></div>
        <form className="profile-form" onSubmit={saveProfile}>
          <label>Full name<input name="name" defaultValue={userName} autoComplete="name" required /></label>
          <label>Email address<input name="email" type="email" placeholder="Add your email address" autoComplete="email" /></label>
          <label>Farm area or district<input name="district" placeholder="e.g. Khulna" /></label>
          <label>Preferred language<select name="language" defaultValue="English"><option>English</option><option>Bangla</option></select></label>
          <button className="primary-action" type="submit">Save preview <Check size={15} /></button>
          {notice && <p className="profile-notice" role="status">{notice}</p>}
        </form>
      </section>
      <aside className="profile-help-card"><span className="feature-icon"><ShieldCheck size={19} /></span><h2>Your information stays in this preview</h2><p>This prototype does not send profile data to a server. Farm records, account security, and syncing will be added with the backend.</p></aside>
    </div>
  </div>
}

function AdminPage() {
  const [category, setCategory] = useState('Crops')
  const [notice, setNotice] = useState('')
  const entries = {
    Crops: [['Rice', 'Crop profile'], ['Wheat', 'Crop profile'], ['Tomato', 'Crop profile']],
    Diseases: [['Leaf spot', 'Disease reference'], ['Blight', 'Disease reference'], ['Rust', 'Disease reference']],
    'Care guidance': [['Watering by growth stage', 'Farming recommendation'], ['Safe treatment reminders', 'Farmer guidance'], ['Soil preparation basics', 'Farming recommendation']],
  }
  return <div className="page-content admin-page">
    <div className="page-heading"><div><span className="eyebrow">CONTENT MANAGEMENT</span><h1>Admin panel</h1><p>Review the reference content that supports farmer guidance.</p></div><button className="primary-action" onClick={() => setNotice('Adding and publishing records will be available when the admin backend is connected.')}><Plus size={16} /> Add entry</button></div>
    <div className="admin-preview-banner"><ShieldCheck size={17} /><span><strong>Design preview</strong><small>These example records are static. Admin permissions and changes are not connected.</small></span></div>
    <div className="admin-summary">
      <article><span className="feature-icon"><Sprout size={18} /></span><span className="eyebrow">REFERENCE LIBRARY</span><strong>Crop profiles</strong><small>Information organized by crop</small></article>
      <article><span className="feature-icon"><Activity size={18} /></span><span className="eyebrow">DISEASE GUIDES</span><strong>Symptoms & care</strong><small>Reviewed guidance for common issues</small></article>
      <article><span className="feature-icon"><ShieldCheck size={18} /></span><span className="eyebrow">CONTENT SAFETY</span><strong>Expert review</strong><small>Verify advice before publishing</small></article>
    </div>
    <section className="admin-records">
      <div className="admin-records-heading"><div><span className="eyebrow">KNOWLEDGE BASE</span><h2>Manage reference content</h2></div><div className="admin-tabs" role="tablist" aria-label="Content category">{Object.keys(entries).map((item) => <button key={item} role="tab" aria-selected={category === item} className={category === item ? 'admin-tab-active' : ''} onClick={() => { setCategory(item); setNotice('') }}>{item}</button>)}</div></div>
      <div className="admin-list">{entries[category].map(([name, description]) => <div className="admin-row" key={name}><span className="admin-row-icon"><Leaf size={16} /></span><span className="admin-row-text"><strong>{name}</strong><small>{description}</small></span><span className="admin-row-status"><i />Example</span><button onClick={() => setNotice('Editing reference content will be available when the admin backend is connected.')}>Review</button></div>)}</div>
      {notice && <p className="admin-notice" role="status">{notice}</p>}
    </section>
  </div>
}

function ArrowUpIcon() {
  return <span className="prompt-arrow">↗</span>
}

export default FarmAdvisor