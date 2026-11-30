import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Bot,
  Camera,
  Check,
  Clock,
  FileImage,
  Leaf,
  LoaderCircle,
  LogOut,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Sprout,
  Trash2,
  Upload,
  UserRound,
  Users,
  X,
} from 'lucide-react'
import './FarmAdvisor.css'
import './common/common.css'
import Footer from './common/Footer.jsx'
import AdminLoginPage from './pages/AdminLoginPage.jsx'
import {
  friendlyAuthError,
  isGoogleProviderEnabled,
  isMissingTableError,
  isSupabaseConfigured,
  supabase,
} from './lib/supabase.js'

const crops = ['Rice', 'Potato', 'Tomato', 'Brinjal', 'Maize', 'Jute']
const stages = ['Seedling', 'Vegetative', 'Flowering', 'Fruiting / grain filling', 'Harvest']
const storageKey = 'fieldwise-conversations-v2'
const diagnosisStorageKey = 'smartagri-diagnoses-v1'
const emptyMessages = []
const setupIssueMessage = 'The Supabase tables are not created yet. Run supabase/schema.sql in the Supabase SQL editor to enable saving and the admin panel.'
const knowledgeCategories = ['Crops', 'Diseases', 'Care guidance']

const cropGuidance = [
  { crop: 'Rice', tips: ['Keep the field at 2–3 cm water during vegetative growth and drain before harvest.', 'Watch for diamond-shaped leaf spots that can signal blast, especially after cool, humid nights.'] },
  { crop: 'Potato', tips: ['Earth up the rows so tubers stay covered and do not turn green.', 'Avoid watering late in the day; wet leaves overnight favour late blight.'] },
  { crop: 'Tomato', tips: ['Stake plants and prune lower leaves so air moves through the canopy.', 'Water at the base, not on the leaves, to reduce leaf-spot diseases.'] },
  { crop: 'Brinjal', tips: ['Inspect leaf undersides for aphids and whiteflies twice a week.', 'Rotate with a non-solanaceous crop to reduce soil-borne disease.'] },
  { crop: 'Maize', tips: ['Apply nitrogen in split doses at knee-high and tasselling stages.', 'Check the whorl for fall armyworm damage early in the morning.'] },
  { crop: 'Jute', tips: ['Thin seedlings 15–20 days after sowing so plants are not crowded.', 'Harvest at the early pod stage for the best fibre quality.'] },
]

const copy = {
  English: {
    navHome: 'Home',
    navDiagnose: 'Diagnose',
    navGuidance: 'Guidance',
    navChat: 'Chat',
    navHistory: 'History',
    navAdmin: 'Admin',
    logIn: 'Log in',
    register: 'Register',
    signOut: 'Sign out',
    guest: 'Guest',
    heroTitleA: 'Check your crop leaf',
    heroTitleB: 'in a few seconds.',
    heroText: 'Upload a photo of a leaf, choose your crop, and get a likely disease, a confidence level and simple care tips.',
    diagnoseLeaf: 'Diagnose a Leaf',
    exampleTag: 'Example result',
    likelyResult: 'Likely result',
    confidence: 'Confidence',
    earlyInfo: 'Early information only',
    featurePhoto: 'Photo diagnosis',
    featurePhotoText: 'Upload or capture a leaf photo and get a likely disease.',
    featureGuide: 'Crop guidance',
    featureGuideText: 'Fertilizer, watering and cultivation tips for your crop.',
    featureChat: 'Chat assistant',
    featureChatText: 'Ask everyday farming questions in Bangla or English.',
    landingNote: 'Results are early information, not a professional diagnosis. When unsure, seek your local agricultural extension officer.',
    loginTitle: 'Log in',
    loginSub: 'Welcome back',
    email: 'Email',
    password: 'Password',
    loginBtn: 'Log in',
    newHere: 'New here?',
    createAccount: 'Create an account',
    or: 'or',
    continueGoogle: 'Continue with Google',
    continueGuest: 'Continue as guest',
    adminSignIn: 'Administrator sign in',
    registerTitle: 'Create an account',
    registerSub: 'Save your diagnoses and use them later.',
    fullName: 'Full name',
    passwordHint: 'At least 8 characters',
    preferredLanguage: 'Preferred language',
    bangla: 'Bangla',
    english: 'English',
    createBtn: 'Create account',
    haveAccount: 'Already have an account?',
    dashboardHello: 'Hello',
    dashboardToday: 'What would you like to do today?',
    cardDiagnose: 'Diagnose a Leaf',
    cardDiagnoseText: 'Upload or capture a photo',
    cardGuidance: 'Crop Guidance',
    cardGuidanceText: 'Fertilizer, water, tips',
    cardChat: 'Chat Assistant',
    cardChatText: 'Ask a farming question',
    cardHistory: 'My History',
    cardHistoryText: 'Saved diagnoses',
    recentDiagnoses: 'Recent diagnoses',
    date: 'Date',
    crop: 'Crop',
    result: 'Result',
    confidenceShort: 'Confidence',
    viewAll: 'View all',
    farmingTip: 'Farming tip',
    tipText: 'Photograph one leaf in daylight, close up and in focus. A clear photo gives a more reliable result.',
    tipNote: 'Results are early information only.',
    noDiagnoses: 'No diagnoses yet. Start with a leaf photo.',
    stepCrop: 'Choose crop',
    stepPhoto: 'Add photo',
    stepResult: 'Result',
    step1: 'Step 1. Choose your crop',
    supported: 'Only the crops in this list are supported in version 1.',
    step2: 'Step 2. Add a leaf photo',
    dropText: 'Drag a photo here or choose a file',
    upload: 'Upload photo',
    camera: 'Use camera',
    photoTips: 'Tips: one leaf, good light, no blur. JPG or PNG, up to 5 MB.',
    analyze: 'Analyze',
    analyzing: 'Analyzing…',
    errorTitle: 'We could not reach the AI service.',
    errorText: 'Please try again in a moment.',
    errorHint: 'The AI server needs a GEMINI_API_KEY or OPENROUTER_API_KEY in .env and npm run server running.',
    tryAgain: 'Try again',
    chooseAnother: 'Choose another photo',
    askAssistant: 'Ask the assistant',
    newCheck: 'Diagnose another leaf',
    resultTitle: 'Likely result',
    resultNote: 'This is early information, not a confirmed diagnosis.',
    guidanceTitle: 'Crop guidance',
    guidanceSub: 'Practical advice on fertilizer, water and cultivation.',
    chatTitle: 'Chat assistant',
    chatSub: 'Ask about a problem in your field.',
    chatPlaceholder: 'Describe a problem or ask a question…',
    historyTitle: 'My history',
    historySub: 'Your saved questions and diagnoses.',
    historyEmpty: 'Nothing saved yet.',
    conversations: 'Saved conversations',
    noConversations: 'Your questions will appear here after you sign in and ask one.',
    profileTitle: 'Profile & farm details',
    profileSub: 'Keep the context you share with your advisor up to date.',
    saveChanges: 'Save changes',
    accountRole: 'Account role',
    farmer: 'Farmer',
    administrator: 'Administrator',
    adminPanel: 'Admin panel',
    manageUsers: 'Users',
    manageKnowledge: 'Knowledge base',
    overview: 'Overview',
    refresh: 'Refresh',
    addEntry: 'Add entry',
    category: 'Category',
    title: 'Title',
    shortDescription: 'Short description',
    content: 'Content',
    published: 'Published',
    draft: 'Draft',
    publish: 'Publish',
    unpublish: 'Unpublish',
    delete: 'Delete',
    makeAdmin: 'Make admin',
    makeFarmer: 'Make farmer',
    you: 'You',
    accounts: 'Accounts',
    questions: 'Questions',
    knowledge: 'Knowledge',
  },
  Bangla: {
    navHome: 'হোম',
    navDiagnose: 'রোগ নির্ণয়',
    navGuidance: 'পরামর্শ',
    navChat: 'চ্যাট',
    navHistory: 'ইতিহাস',
    navAdmin: 'অ্যাডমিন',
    logIn: 'লগ ইন',
    register: 'নিবন্ধন',
    signOut: 'লগ আউট',
    guest: 'অতিথি',
    heroTitleA: 'আপনার ফসলের পাতা পরীক্ষা করুন',
    heroTitleB: 'কয়েক সেকেন্ডে।',
    heroText: 'একটি পাতার ছবি আপলোড করুন, ফসল বেছে নিন, এবং সম্ভাব্য রোগ, আস্থার মাত্রা ও সহজ পরিচর্যার পরামর্শ পান।',
    diagnoseLeaf: 'পাতা পরীক্ষা করুন',
    exampleTag: 'উদাহরণ ফলাফল',
    likelyResult: 'সম্ভাব্য ফলাফল',
    confidence: 'আস্থা',
    earlyInfo: 'শুধুমাত্র প্রাথমিক তথ্য',
    featurePhoto: 'ছবি দিয়ে রোগ নির্ণয়',
    featurePhotoText: 'পাতার ছবি আপলোড বা তুলুন এবং সম্ভাব্য রোগ জানুন।',
    featureGuide: 'ফসল পরিচর্যা',
    featureGuideText: 'সার, পানি ও চাষাবাদের পরামর্শ আপনার ফসলের জন্য।',
    featureChat: 'চ্যাট সহকারী',
    featureChatText: 'বাংলা বা ইংরেজিতে দৈনন্দিন কৃষি প্রশ্ন করুন।',
    landingNote: 'ফলাফল প্রাথমিক তথ্য, পেশাদার রোগ নির্ণয় নয়। সন্দেহ হলে স্থানীয় কৃষি সম্প্রসারণ কর্মকর্তার পরামর্শ নিন।',
    loginTitle: 'লগ ইন',
    loginSub: 'আবার স্বাগতম',
    email: 'ইমেইল',
    password: 'পাসওয়ার্ড',
    loginBtn: 'লগ ইন',
    newHere: 'নতুন ব্যবহারকারী?',
    createAccount: 'অ্যাকাউন্ট খুলুন',
    or: 'অথবা',
    continueGoogle: 'Google দিয়ে চালিয়ে যান',
    continueGuest: 'অতিথি হিসেবে চালিয়ে যান',
    adminSignIn: 'অ্যাডমিন লগ ইন',
    registerTitle: 'অ্যাকাউন্ট খুলুন',
    registerSub: 'আপনার রোগ নির্ণয় সংরক্ষণ করুন এবং পরে ব্যবহার করুন।',
    fullName: 'পূর্ণ নাম',
    passwordHint: 'কমপক্ষে ৮ অক্ষর',
    preferredLanguage: 'পছন্দের ভাষা',
    bangla: 'বাংলা',
    english: 'ইংরেজি',
    createBtn: 'অ্যাকাউন্ট তৈরি করুন',
    haveAccount: 'আগে থেকেই অ্যাকাউন্ট আছে?',
    dashboardHello: 'হ্যালো',
    dashboardToday: 'আজ আপনি কী করতে চান?',
    cardDiagnose: 'পাতা পরীক্ষা করুন',
    cardDiagnoseText: 'ছবি আপলোড বা তুলুন',
    cardGuidance: 'ফসল পরিচর্যা',
    cardGuidanceText: 'সার, পানি, টিপস',
    cardChat: 'চ্যাট সহকারী',
    cardChatText: 'কৃষি প্রশ্ন করুন',
    cardHistory: 'আমার ইতিহাস',
    cardHistoryText: 'সংরক্ষিত রোগ নির্ণয়',
    recentDiagnoses: 'সাম্প্রতিক রোগ নির্ণয়',
    date: 'তারিখ',
    crop: 'ফসল',
    result: 'ফলাফল',
    confidenceShort: 'আস্থা',
    viewAll: 'সব দেখুন',
    farmingTip: 'কৃষি টিপস',
    tipText: 'দিনের আলোয় একটি পাতা কাছ থেকে স্পষ্টভাবে ছবি তুলুন। পরিষ্কার ছবি বেশি নির্ভরযোগ্য ফলাফল দেয়।',
    tipNote: 'ফলাফল শুধুমাত্র প্রাথমিক তথ্য।',
    noDiagnoses: 'এখনো কোনো রোগ নির্ণয় নেই। একটি পাতার ছবি দিয়ে শুরু করুন।',
    stepCrop: 'ফসল বেছে নিন',
    stepPhoto: 'ছবি যোগ করুন',
    stepResult: 'ফলাফল',
    step1: 'ধাপ ১. আপনার ফসল বেছে নিন',
    supported: 'সংস্করণ ১-এ শুধুমাত্র এই ফসলগুলো সমর্থিত।',
    step2: 'ধাপ ২. একটি পাতার ছবি যোগ করুন',
    dropText: 'এখানে ছবি টেনে আনুন বা ফাইল বেছে নিন',
    upload: 'ছবি আপলোড করুন',
    camera: 'ক্যামেরা ব্যবহার করুন',
    photoTips: 'টিপস: একটি পাতা, ভালো আলো, ঝাপসা নয়। JPG বা PNG, সর্বোচ্চ ৫ MB।',
    analyze: 'বিশ্লেষণ করুন',
    analyzing: 'বিশ্লেষণ চলছে…',
    errorTitle: 'আমরা AI সেবায় পৌঁছাতে পারিনি।',
    errorText: 'একটু পরে আবার চেষ্টা করুন।',
    errorHint: 'AI সার্ভারের জন্য .env-এ GEMINI_API_KEY বা OPENROUTER_API_KEY এবং `npm run server` প্রয়োজন।',
    tryAgain: 'আবার চেষ্টা করুন',
    chooseAnother: 'অন্য ছবি বেছে নিন',
    askAssistant: 'সহকারীকে জিজ্ঞাসা করুন',
    newCheck: 'আরেকটি পাতা পরীক্ষা করুন',
    resultTitle: 'সম্ভাব্য ফলাফল',
    resultNote: 'এটি প্রাথমিক তথ্য, নিশ্চিত রোগ নির্ণয় নয়।',
    guidanceTitle: 'ফসল পরিচর্যা',
    guidanceSub: 'সার, পানি ও পরিচর্যার ব্যবহারিক পরামর্শ।',
    chatTitle: 'চ্যাট সহকারী',
    chatSub: 'আপনার মাঠের সমস্যা সম্পর্কে জিজ্ঞাসা করুন।',
    chatPlaceholder: 'সমস্যা বর্ণনা করুন বা প্রশ্ন করুন…',
    historyTitle: 'আমার ইতিহাস',
    historySub: 'আপনার সংরক্ষিত প্রশ্ন ও রোগ নির্ণয়।',
    historyEmpty: 'এখনো কিছু সংরক্ষিত হয়নি।',
    conversations: 'সংরক্ষিত প্রশ্ন',
    noConversations: 'লগ ইন করে প্রশ্ন করলে সেগুলো এখানে দেখা যাবে।',
    profileTitle: 'প্রোফাইল ও খামারের তথ্য',
    profileSub: 'আপনার পরামর্শদাতার সাথে শেয়ার করা তথ্য হালনাগাদ রাখুন।',
    saveChanges: 'সংরক্ষণ করুন',
    accountRole: 'অ্যাকাউন্টের ধরন',
    farmer: 'কৃষক',
    administrator: 'অ্যাডমিন',
    adminPanel: 'অ্যাডমিন প্যানেল',
    manageUsers: 'ব্যবহারকারী',
    manageKnowledge: 'জ্ঞানভান্ডার',
    overview: 'সারসংক্ষেপ',
    refresh: 'রিফ্রেশ',
    addEntry: 'যোগ করুন',
    category: 'বিভাগ',
    title: 'শিরোনাম',
    shortDescription: 'সংক্ষিপ্ত বিবরণ',
    content: 'বিস্তারিত',
    published: 'প্রকাশিত',
    draft: 'খসড়া',
    publish: 'প্রকাশ করুন',
    unpublish: 'প্রকাশ বন্ধ',
    delete: 'মুছুন',
    makeAdmin: 'অ্যাডমিন করুন',
    makeFarmer: 'কৃষক করুন',
    you: 'আপনি',
    accounts: 'অ্যাকাউন্ট',
    questions: 'প্রশ্ন',
    knowledge: 'জ্ঞানভাণ্ডার',
  },
}

function storageKeyFor(userId) {
  return `${storageKey}:${userId ?? 'guest'}`
}

function diagnosisKeyFor(userId) {
  return `${diagnosisStorageKey}:${userId ?? 'guest'}`
}

function authCallbackDetected() {
  if (typeof window === 'undefined') return false
  const params = new URLSearchParams(window.location.search)
  return params.has('code') || window.location.hash.includes('access_token')
}

function readLocalConversations(userId) {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKeyFor(userId)) ?? '[]')
    return Array.isArray(stored) ? stored : []
  } catch {
    return []
  }
}

function readLocalDiagnoses(userId) {
  try {
    const stored = JSON.parse(localStorage.getItem(diagnosisKeyFor(userId)) ?? '[]')
    return Array.isArray(stored) ? stored : []
  } catch {
    return []
  }
}

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })
}

function initials(name, email) {
  const source = (name || email || 'F').trim()
  return source.charAt(0).toUpperCase() || 'F'
}

function readFileAsPayload(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const match = String(reader.result).match(/^data:([^;]+);base64,(.*)$/)
      if (!match) {
        reject(new Error('Could not read that image.'))
        return
      }
      resolve({ mimeType: match[1], data: match[2] })
    }
    reader.onerror = () => reject(new Error('Could not read that image.'))
    reader.readAsDataURL(file)
  })
}

function buildLocalAdvice({ crop, stage, region, language, hasPhoto }) {
  const location = region || 'your area'
  if (language === 'Bangla') {
    return `${crop}-এর ${stage} পর্যায়ে, প্রথমে পাতা, কান্ড ও মাটির রকম পর্যবেক্ষণ করুন।\n\nসম্ভাব্য কারণ: আলোচনায় দেওয়া লক্ষণ অনুযায়ী পানি-পুষ্টি জনিত চাপ, রোগ বা পোকা থাকতে পারে।\n\nযা করবেন:\n• অতিরিক্ত পানি এবং পানি নিষ্কাশনের সমস্যা পরীক্ষা করুন।\n• পাতা-পোকা, ময়লা দাগ এবং মাটি শুকনো/অতি ভেজা কিনা দেখুন।\n• একটি দাগ বা আক্রান্ত অংশকে সুস্থ অংশ থেকে আলাদা রেখে উপসর্গের পরিবর্তন পর্যবেক্ষণ করুন।\n• সন্দেহজনক রাসায়নিক না দিয়ে পর্যবেক্ষণ, পরিচ্ছন্নতা এবং স্থানীয় সারের পরামর্শ অনুসরণ করুন।\n\n${hasPhoto ? 'আপলোড করা ছবির দৃশ্যমান অংশের ভিত্তিতে: ফোকাস করা পাতা-পড়া ছবি থাকলে আলাদা ছত্রাক বা পোকার লক্ষণ শনাক্ত করা সহজ হবে। ' : ''}${location}-এর স্থানীয় কৃষি কর্মকর্তা বা কৃষি সম্প্রসারণ অফিসারের সহায়তা নিন, বিশেষ করে দ্রুত ছড়িয়ে পড়া বা পোকা/রোগের উচ্চ ঝুঁকি থাকলে।`
  }
  return `For ${crop} at the ${stage.toLowerCase()} stage, start with observation of the leaves, stems, soil moisture and spread of the symptoms.\n\nLikely concern: the description could indicate water stress, nutrient imbalance, a pest or a disease. It is not possible to confirm a diagnosis without a clear photo or field inspection.\n\nSafe next steps:\n• Check drainage and avoid overwatering or watering during the hottest part of the day.\n• Inspect leaf undersides and stems for insects, webbing or irregular spots.\n• Compare healthy and affected plants, and record changes over 2–3 days.\n• Improve airflow, remove seriously damaged plant material, and avoid unapproved chemical treatments.\n\n${hasPhoto ? 'For the uploaded photo, use a second sharp, close image in natural light if the symptoms are not clearly visible. ' : ''}For location-specific guidance in ${location}, consult a local agricultural extension officer, especially if symptoms spread quickly or could affect a large area.`
}

async function askAdvisor(payload) {
  try {
    const response = await fetch('/api/advice', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (response.ok) {
      const data = await response.json()
      if (data?.answer) return data.answer
    }
  } catch {
    // The AI server is optional; fall back to local guidance.
  }
  return buildLocalAdvice({
    crop: payload.crop,
    stage: payload.stage,
    region: payload.region,
    language: payload.language,
    hasPhoto: Boolean(payload.hasPhoto),
  })
}

function mapConversation(row) {
  const messages = [...(row.messages ?? [])]
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
    .map((message) => ({
      id: message.id,
      role: message.role,
      text: message.content,
      photoName: message.photo_name ?? '',
      createdAt: new Date(message.created_at).getTime(),
    }))
  return {
    id: row.id,
    title: row.title,
    updatedAt: new Date(row.updated_at).getTime(),
    messages,
  }
}

function useGoogleReady() {
  const [ready, setReady] = useState(null)
  useEffect(() => {
    let active = true
    isGoogleProviderEnabled().then((value) => {
      if (active) setReady(value)
    })
    return () => {
      active = false
    }
  }, [])
  return ready
}

const agentWelcome = {
  id: 'agent-welcome',
  role: 'assistant',
  text: 'Hi! I am your Smart Agri agent. Ask me about a crop, or tell me to open Diagnose, Guidance, Chat, History or the admin panel.',
}

function agentIntent(text, { isAdmin }) {
  const q = text.toLowerCase().trim()
  const nav = /\b(open|go to|take me to|show me|navigate to|start|launch)\b/.test(q)
  if (/what can you do|how can you help|capabilities|help me get started|^help$/.test(q)) {
    return { reply: 'I can answer crop questions, start a leaf diagnosis, and open pages for you. Try “open diagnose”, “show my history”, or ask “why are my rice leaves yellow?”.' }
  }
  if (nav && /\badmin\b/.test(q)) {
    return isAdmin
      ? { reply: 'Opening the admin panel.', page: 'admin' }
      : { reply: 'The admin panel needs an administrator account. I will open the admin sign-in page.', page: 'admin-login' }
  }
  if (nav && /(diagnose|leaf check|photo|scan)/.test(q)) return { reply: 'Opening the leaf diagnosis page.', page: 'diagnose' }
  if (nav && /(guidance|tip|fertiliz|water)/.test(q)) return { reply: 'Opening crop guidance.', page: 'guidance' }
  if (nav && /(history|saved|recent)/.test(q)) return { reply: 'Opening your history.', page: 'history' }
  if (nav && /(profile|account|my details)/.test(q)) return { reply: 'Opening your profile.', page: 'profile' }
  if (nav && /(dashboard|home)/.test(q)) return { reply: 'Opening your dashboard.', page: 'dashboard' }
  if (nav && /(chat|advisor|new question|ask)/.test(q)) return { reply: 'Opening the chat assistant.', page: 'chat' }
  if (nav && /(login|log in|sign in|google)/.test(q)) return { reply: 'Opening the sign-in page.', page: 'login' }
  if (/(supabase|database|table|schema|setup|not working|missing)/.test(q)) {
    return { reply: 'If saving or the admin panel is unavailable, the Supabase tables may not exist yet. Run supabase/schema.sql in the Supabase SQL editor, then refresh. The full checklist is in SUPABASE_SETUP.md.' }
  }
  return null
}

export default function FarmAdvisor() {
  const [page, setPage] = useState(() => (authCallbackDetected() ? 'dashboard' : 'home'))
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [authLoading, setAuthLoading] = useState(Boolean(supabase))
  const [conversations, setConversations] = useState([])
  const [diagnoses, setDiagnoses] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [crop, setCrop] = useState('Rice')
  const [stage, setStage] = useState('Vegetative')
  const [region, setRegion] = useState('')
  const [language, setLanguage] = useState('English')
  const [question, setQuestion] = useState('')
  const [diagnosePhoto, setDiagnosePhoto] = useState(null)
  const [chatPhoto, setChatPhoto] = useState(null)
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState('')
  const [setupIssue, setSetupIssue] = useState('')
  const [aiReady, setAiReady] = useState(false)
  const [step, setStep] = useState(1)
  const [analyzing, setAnalyzing] = useState(false)
  const [analyzeError, setAnalyzeError] = useState('')
  const [result, setResult] = useState(null)
  const messagesEndRef = useRef(null)
  const fileInputRef = useRef(null)
  const cameraInputRef = useRef(null)

  const userId = session?.user?.id
  const activeConversation = conversations.find((item) => item.id === activeId)
  const messages = activeConversation?.messages ?? emptyMessages
  const userName = profile?.full_name || session?.user?.user_metadata?.full_name || session?.user?.email?.split('@')[0] || 'Guest'
  const isAdmin = profile?.role === 'admin'
  const t = (key) => copy[language]?.[key] ?? copy.English[key] ?? key

  useEffect(() => {
    if (!supabase) return
    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      setAuthLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession)
      if (event === 'SIGNED_OUT') {
        setProfile(null)
        setConversations([])
        setDiagnoses([])
        setActiveId(null)
      }
    })
    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    let active = true
    fetch('/api/health')
      .then((response) => response.json())
      .then((data) => { if (active) setAiReady(Boolean(data?.configured)) })
      .catch(() => { if (active) setAiReady(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!userId || !supabase) return
    let active = true
    async function loadProfile() {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle()
      if (!active) return
      if (data) {
        setProfile(data)
        if (data.language) setLanguage(data.language === 'Bangla' ? 'Bangla' : 'English')
        return
      }
      if (error && isMissingTableError(error)) setSetupIssue(setupIssueMessage)
      const meta = session?.user?.user_metadata ?? {}
      const fallback = {
        id: userId,
        email: session?.user?.email ?? '',
        full_name: meta.full_name || meta.name || session?.user?.email?.split('@')[0] || '',
        avatar_url: meta.avatar_url || '',
      }
      const { data: created } = await supabase
        .from('profiles')
        .upsert(fallback, { onConflict: 'id', ignoreDuplicates: true })
        .select()
        .maybeSingle()
      if (active) setProfile(created ?? fallback)
    }
    loadProfile()
    return () => { active = false }
  }, [userId, session])

  useEffect(() => {
    if (!userId || !supabase) return
    let active = true
    async function loadConversations() {
      const { data, error } = await supabase
        .from('conversations')
        .select('id,title,updated_at,messages(id,role,content,photo_name,created_at)')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false })
      if (!active) return
      if (error) {
        if (isMissingTableError(error)) setSetupIssue(setupIssueMessage)
        setConversations(readLocalConversations(userId))
        return
      }
      setConversations((data ?? []).map(mapConversation))
    }
    loadConversations()
    return () => { active = false }
  }, [userId])

  useEffect(() => {
    let active = true
    async function loadDiagnoses() {
      if (!userId || !supabase) {
        const local = readLocalDiagnoses(userId)
        if (active) setDiagnoses(local)
        return
      }
      const { data, error } = await supabase
        .from('diagnoses')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50)
      if (!active) return
      if (error) {
        setDiagnoses(readLocalDiagnoses(userId))
        return
      }
      setDiagnoses(data ?? [])
    }
    loadDiagnoses()
    return () => { active = false }
  }, [userId])

  useEffect(() => {
    if (userId && !setupIssue) return
    try {
      localStorage.setItem(storageKeyFor(userId), JSON.stringify(conversations))
    } catch {
      // Ignore storage quota errors.
    }
  }, [conversations, userId, setupIssue])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, loading])

  useEffect(() => {
    if (authCallbackDetected()) window.history.replaceState({}, '', window.location.pathname)
  }, [])

  function navigate(next) {
    const protectedPages = ['history', 'profile', 'admin']
    if (protectedPages.includes(next) && !session) {
      setPage('login')
      return
    }
    setPage(next)
  }

  function startConversation() {
    setActiveId(null)
    setQuestion('')
    setChatPhoto(null)
    setNotice('')
  }

  function startDiagnosis() {
    setStep(1)
    setResult(null)
    setAnalyzeError('')
    setDiagnosePhoto(null)
    navigate('diagnose')
  }

  function chooseCrop(nextCrop) {
    setCrop(nextCrop)
    setStep((current) => (current < 2 ? 2 : current))
    setResult(null)
    setAnalyzeError('')
  }

  function selectPhoto(file) {
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setAnalyzeError('Use a JPG, PNG or WebP photo.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setAnalyzeError('Choose a photo smaller than 5 MB.')
      return
    }
    setDiagnosePhoto((current) => {
      if (current?.url) URL.revokeObjectURL(current.url)
      return { name: file.name, file, url: URL.createObjectURL(file) }
    })
    setAnalyzeError('')
    setStep((current) => (current < 2 ? 2 : current))
    setResult(null)
  }

  function clearPhoto() {
    setDiagnosePhoto((current) => {
      if (current?.url) URL.revokeObjectURL(current.url)
      return null
    })
    setResult(null)
    setAnalyzeError('')
    setStep(1)
  }

  async function addDiagnosis(entry) {
    setDiagnoses((current) => [entry, ...current].slice(0, 50))
    if (supabase && userId) {
      const { error } = await supabase.from('diagnoses').insert({
        id: entry.id,
        user_id: userId,
        crop: entry.crop,
        result: entry.result,
        confidence: entry.confidence,
        summary: entry.summary,
        photo_name: entry.photoName || null,
      })
      if (!error) return
    }
    try {
      const local = readLocalDiagnoses(userId)
      localStorage.setItem(diagnosisKeyFor(userId), JSON.stringify([entry, ...local].slice(0, 50)))
    } catch {
      // Ignore storage quota errors.
    }
  }

  async function analyzePhoto() {
    if (!diagnosePhoto || analyzing) return
    setAnalyzing(true)
    setAnalyzeError('')
    try {
      const image = await readFileAsPayload(diagnosePhoto.file)
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ crop, image }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data?.error || 'The AI service is unavailable.')
      if (!data?.result) throw new Error('The AI service returned no result.')
      const entry = {
        id: crypto.randomUUID(),
        crop,
        result: data.result,
        confidence: Number(data.confidence) || 0,
        summary: data.summary || '',
        photoName: diagnosePhoto.name,
        created_at: new Date().toISOString(),
      }
      setResult(entry)
      setStep(3)
      addDiagnosis(entry)
    } catch (error) {
      setAnalyzeError(error.message || 'The AI service is unavailable.')
    } finally {
      setAnalyzing(false)
    }
  }

  async function submitQuestion(event) {
    event.preventDefault()
    const text = question.trim()
    if (!text || loading) return

    const id = activeId ?? crypto.randomUUID()
    const userMessage = { id: crypto.randomUUID(), role: 'user', text, photoName: chatPhoto?.name ?? '', createdAt: Date.now() }
    const existing = conversations.find((item) => item.id === id)
    const title = existing?.title ?? text.slice(0, 52)
    const now = Date.now()

    if (existing) {
      setConversations((current) => current.map((item) => item.id === id
        ? { ...item, messages: [...item.messages, userMessage], updatedAt: now }
        : item))
    } else {
      setConversations((current) => [{ id, title, updatedAt: now, messages: [userMessage] }, ...current])
      setActiveId(id)
    }

    setQuestion('')
    setNotice('')
    setLoading(true)

    if (supabase && userId && !setupIssue) {
      try {
        if (existing) {
          await supabase.from('conversations').update({ updated_at: new Date(now).toISOString(), crop, stage, region, language }).eq('id', id)
        } else {
          const { error } = await supabase.from('conversations').insert({ id, user_id: userId, title, crop, stage, region, language })
          if (error) throw error
        }
        const { error: messageError } = await supabase.from('messages').insert({
          id: userMessage.id,
          conversation_id: id,
          role: 'user',
          content: text,
          photo_name: userMessage.photoName || null,
        })
        if (messageError) throw messageError
      } catch (error) {
        if (isMissingTableError(error)) setSetupIssue(setupIssueMessage)
        else setNotice(`Could not save this question: ${error.message}`)
      }
    }

    try {
      const answer = await askAdvisor({ question: text, crop, stage, region, language, hasPhoto: Boolean(chatPhoto) })
      const assistantMessage = { id: crypto.randomUUID(), role: 'assistant', text: answer, createdAt: Date.now() }
      setConversations((current) => current.map((item) => item.id === id
        ? { ...item, messages: [...item.messages, assistantMessage], updatedAt: Date.now() }
        : item))
      if (supabase && userId && !setupIssue) {
        try {
          await supabase.from('messages').insert({
            id: assistantMessage.id,
            conversation_id: id,
            role: 'assistant',
            content: answer,
          })
          await supabase.from('conversations').update({ updated_at: new Date().toISOString() }).eq('id', id)
        } catch (error) {
          if (isMissingTableError(error)) setSetupIssue(setupIssueMessage)
        }
      }
    } finally {
      setLoading(false)
      setChatPhoto(null)
    }
  }

  async function removeConversation(id, event) {
    event?.stopPropagation()
    setConversations((current) => current.filter((item) => item.id !== id))
    if (activeId === id) startConversation()
    if (supabase && userId && !setupIssue) {
      const { error } = await supabase.from('conversations').delete().eq('id', id)
      if (error && !isMissingTableError(error)) setNotice(`Could not delete the question: ${error.message}`)
    }
  }

  async function saveProfile(patch) {
    if (!supabase || !userId) throw new Error('Sign in again to save your profile.')
    const { data, error } = await supabase
      .from('profiles')
      .update(patch)
      .eq('id', userId)
      .select()
      .maybeSingle()
    if (error) throw error
    setProfile((current) => ({ ...(current ?? {}), ...patch, ...(data ?? {}) }))
    if (patch.language) setLanguage(patch.language === 'Bangla' ? 'Bangla' : 'English')
  }

  async function signOut() {
    try {
      if (supabase) await supabase.auth.signOut()
    } catch {
      // Ignore network errors while signing out.
    }
    setProfile(null)
    setConversations([])
    setDiagnoses([])
    setActiveId(null)
    setPage('home')
  }

  function askAssistantAboutResult() {
    if (!result) return
    setQuestion(`My ${result.crop} leaf was flagged as "${result.result}" with ${Math.round(result.confidence)}% confidence. What should I check next, and what safe steps can I take?`)
    navigate('chat')
  }

  const headerProps = { page, navigate, language, setLanguage, session, profile, userName, signOut, t }

  let pageContent
  if (authLoading) {
    pageContent = <div className="page loading-page"><LoaderCircle size={22} className="spin" /><span>Loading…</span></div>
  } else if (page === 'login') {
    pageContent = <LoginPage navigate={navigate} t={t} />
  } else if (page === 'register') {
    pageContent = <RegisterPage navigate={navigate} t={t} language={language} setLanguage={setLanguage} />
  } else if (page === 'diagnose') {
    pageContent = <DiagnosePage
      t={t}
      crop={crop}
      onChooseCrop={chooseCrop}
      step={step}
      setStep={setStep}
      photo={diagnosePhoto}
      onSelectPhoto={selectPhoto}
      onClearPhoto={clearPhoto}
      fileInputRef={fileInputRef}
      cameraInputRef={cameraInputRef}
      analyzing={analyzing}
      analyzeError={analyzeError}
      onAnalyze={analyzePhoto}
      result={result}
      onAskAssistant={askAssistantAboutResult}
      onNewCheck={startDiagnosis}
      aiReady={aiReady}
    />
  } else if (page === 'guidance') {
    pageContent = <GuidancePage t={t} onAsk={(text) => { setQuestion(text); navigate('chat') }} />
  } else if (page === 'chat') {
    pageContent = <ChatPage
      t={t}
      crop={crop}
      setCrop={setCrop}
      stage={stage}
      setStage={setStage}
      region={region}
      setRegion={setRegion}
      language={language}
      setLanguage={setLanguage}
      messages={messages}
      loading={loading}
      question={question}
      setQuestion={setQuestion}
      photo={chatPhoto}
      setPhoto={setChatPhoto}
      fileInputRef={fileInputRef}
      notice={notice}
      setNotice={setNotice}
      onSubmit={submitQuestion}
      conversations={conversations}
      activeId={activeId}
      setActiveId={setActiveId}
      removeConversation={removeConversation}
      startConversation={startConversation}
      messagesEndRef={messagesEndRef}
      userName={userName}
      aiReady={aiReady}
    />
  } else if (page === 'history') {
    pageContent = <HistoryPage
      t={t}
      diagnoses={diagnoses}
      conversations={conversations}
      onOpenConversation={(id) => { setActiveId(id); navigate('chat') }}
      onDiagnose={startDiagnosis}
    />
  } else if (page === 'profile') {
    pageContent = <ProfilePage key={profile?.updated_at ?? profile?.id ?? 'none'} t={t} profile={profile} session={session} onSave={saveProfile} onSignOut={signOut} setupIssue={setupIssue} />
  } else if (page === 'admin') {
    pageContent = <AdminPage t={t} profile={profile} session={session} onAdminLogin={() => setPage('admin-login')} setupIssue={setupIssue} />
  } else if (page === 'admin-login') {
    pageContent = <AdminLoginPage navigate={setPage} onUserLogin={() => setPage('login')} />
  } else if (page === 'dashboard') {
    pageContent = <DashboardPage
      t={t}
      userName={userName}
      diagnoses={diagnoses}
      onDiagnose={startDiagnosis}
      onGuidance={() => navigate('guidance')}
      onChat={() => navigate('chat')}
      onHistory={() => navigate('history')}
    />
  } else {
    pageContent = <LandingPage
      t={t}
      session={session}
      onDiagnose={startDiagnosis}
      onLogin={() => navigate('login')}
      onGuidance={() => navigate('guidance')}
      onChat={() => navigate('chat')}
    />
  }

  return <div className="app-shell">
    <SiteHeader {...headerProps} />
    <main className="site-main">
      {setupIssue && page !== 'login' && page !== 'admin-login' && <div className="setup-banner" role="status"><ShieldCheck size={15} /><span>{setupIssue}</span></div>}
      {pageContent}
    </main>
    <Footer />
    {page !== 'login' && page !== 'register' && page !== 'admin-login' && <FloatingAgent
      onNavigate={navigate}
      onNewQuestion={() => { startConversation(); navigate('chat') }}
      context={{ crop, stage, region, language }}
      userName={userName}
      isAdmin={isAdmin}
      aiReady={aiReady}
    />}
  </div>
}

function SiteHeader({ page, navigate, language, setLanguage, session, profile, userName, signOut, t }) {
  const activePage = page === 'admin' ? 'admin' : page
  const links = [
    { id: 'home', label: t('navHome') },
    { id: 'diagnose', label: t('navDiagnose') },
    { id: 'guidance', label: t('navGuidance') },
    { id: 'chat', label: t('navChat') },
  ]
  if (session) links.push({ id: 'history', label: t('navHistory') })
  if (profile?.role === 'admin') links.push({ id: 'admin', label: t('navAdmin') })

  return <header className="site-header">
    <div className="header-inner">
      <button className="brand" type="button" onClick={() => navigate('home')}>
        <span className="brand-mark"><Leaf size={16} /></span>
        <span className="brand-text">Smart Agri Assistant</span>
      </button>
      <nav className="site-nav" aria-label="Main navigation">
        {links.map((link) => <button
          type="button"
          key={link.id}
          className={activePage === link.id ? 'nav-active' : ''}
          onClick={() => navigate(link.id)}
        >{link.label}</button>)}
      </nav>
      <div className="header-actions">
        <div className="lang-toggle" role="group" aria-label="Language">
          <button type="button" className={language === 'English' ? 'lang-on' : ''} onClick={() => setLanguage('English')}>EN</button>
          <span aria-hidden="true">|</span>
          <button type="button" className={language === 'Bangla' ? 'lang-on' : ''} onClick={() => setLanguage('Bangla')}>BN</button>
        </div>
        {session ? <div className="user-chip">
          <button className="user-chip-main" type="button" onClick={() => navigate('profile')}>
            <span className="user-avatar">{initials(userName, session?.user?.email)}</span>
            <span className="user-name">{userName}</span>
          </button>
          <button className="icon-button" type="button" onClick={signOut} aria-label={t('signOut')} title={t('signOut')}><LogOut size={15} /></button>
        </div> : <>
          <button className="btn btn-outline btn-sm" type="button" onClick={() => navigate('login')}>{t('logIn')}</button>
          <button className="btn btn-primary btn-sm" type="button" onClick={() => navigate('register')}>{t('register')}</button>
        </>}
      </div>
    </div>
  </header>
}

function LandingPage({ t, session, onDiagnose, onLogin, onGuidance, onChat }) {
  return <div className="page landing-page">
    <section className="hero">
      <div className="hero-copy">
        <h1>{t('heroTitleA')}<br />{t('heroTitleB')}</h1>
        <p>{t('heroText')}</p>
        <div className="hero-actions">
          <button className="btn btn-primary" type="button" onClick={onDiagnose}>{t('diagnoseLeaf')}</button>
          {!session && <button className="btn btn-outline" type="button" onClick={onLogin}>{t('logIn')}</button>}
        </div>
      </div>
      <aside className="example-card" aria-label={t('exampleTag')}>
        <span className="example-tag">{t('exampleTag')}</span>
        <div className="example-body">
          <LeafIllustration />
          <div className="example-info">
            <small>{t('likelyResult')}</small>
            <strong>Rice Blast</strong>
            <div className="confidence-row"><span>{t('confidence')}</span><b>87%</b></div>
            <div className="confidence-bar"><i style={{ width: '87%' }} /></div>
            <span className="early-note">{t('earlyInfo')}</span>
          </div>
        </div>
      </aside>
    </section>

    <section className="feature-row">
      <article className="feature-card">
        <span className="feature-icon"><Camera size={18} /></span>
        <div><strong>{t('featurePhoto')}</strong><p>{t('featurePhotoText')}</p></div>
      </article>
      <article className="feature-card">
        <span className="feature-icon"><Sprout size={18} /></span>
        <div><strong>{t('featureGuide')}</strong><p>{t('featureGuideText')}</p></div>
      </article>
      <article className="feature-card">
        <span className="feature-icon"><Bot size={18} /></span>
        <div><strong>{t('featureChat')}</strong><p>{t('featureChatText')}</p></div>
      </article>
    </section>
    <div className="feature-links">
      <button type="button" className="link" onClick={onDiagnose}>{t('diagnoseLeaf')} <ArrowRight size={13} /></button>
      <button type="button" className="link" onClick={onGuidance}>{t('navGuidance')} <ArrowRight size={13} /></button>
      <button type="button" className="link" onClick={onChat}>{t('navChat')} <ArrowRight size={13} /></button>
    </div>
    <p className="landing-note">{t('landingNote')}</p>
  </div>
}

function LeafIllustration() {
  return <svg className="leaf-art" viewBox="0 0 120 120" role="img" aria-label="Rice leaf with spots">
    <path d="M96 20C64 22 30 42 22 76c-4 18 4 26 12 26 34 0 62-34 62-82Z" fill="#4f8f4a" />
    <path d="M96 20C72 40 48 66 34 102" stroke="#e8f3e4" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    <circle cx="58" cy="52" r="4.2" fill="#8a5a2b" opacity="0.9" />
    <circle cx="70" cy="64" r="3.4" fill="#8a5a2b" opacity="0.9" />
    <circle cx="48" cy="70" r="3.8" fill="#8a5a2b" opacity="0.9" />
    <circle cx="62" cy="80" r="3" fill="#8a5a2b" opacity="0.9" />
    <circle cx="76" cy="48" r="2.6" fill="#8a5a2b" opacity="0.9" />
  </svg>
}

function LoginPage({ navigate, t }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const googleReady = useGoogleReady()

  async function signInWithGoogle() {
    if (!supabase) {
      setError('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.')
      return
    }
    setError('')
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (oauthError) setError(friendlyAuthError(oauthError.message))
  }

  async function submit(event) {
    event.preventDefault()
    if (!supabase) {
      setError('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.')
      return
    }
    const form = new FormData(event.currentTarget)
    const email = form.get('email')?.toString().trim()
    const password = form.get('password')?.toString()
    setLoading(true)
    setError('')
    setNotice('')
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
      if (signInError) throw signInError
      navigate('dashboard')
    } catch (authError) {
      setError(friendlyAuthError(authError.message))
    } finally {
      setLoading(false)
    }
  }

  return <div className="auth-page">
    <section className="auth-card">
      <h1>{t('loginTitle')}</h1>
      <p className="auth-sub">{t('loginSub')}</p>

      {!isSupabaseConfigured && <div className="notice-error">
        <b>Supabase is not configured.</b>
        <span>Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to the project .env file.</span>
      </div>}

      <form className="auth-form" onSubmit={submit}>
        <label>{t('email')}<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></label>
        <label>{t('password')}<input name="password" type="password" autoComplete="current-password" placeholder="••••••••" required /></label>
        <button className="btn btn-primary btn-block" type="submit" disabled={loading || !isSupabaseConfigured}>
          {loading ? <LoaderCircle size={15} className="spin" /> : t('loginBtn')}
        </button>
      </form>

      <p className="auth-alt">{t('newHere')} <button className="link" type="button" onClick={() => navigate('register')}>{t('createAccount')}</button></p>

      <div className="auth-divider"><span>{t('or')}</span></div>

      <button className="btn btn-outline btn-block google-btn" type="button" onClick={signInWithGoogle} disabled={!isSupabaseConfigured || googleReady === false}>
        <GoogleMark /> {t('continueGoogle')}
      </button>
      {googleReady === false && <p className="hint">Google sign-in is not enabled in Supabase yet. Use email and password for now.</p>}

      <button className="btn btn-ghost btn-block" type="button" onClick={() => navigate('dashboard')}>{t('continueGuest')}</button>

      {notice && <p className="auth-success" role="status">{notice}</p>}
      {error && <p className="auth-error" role="alert">{error}</p>}

      <button className="link small center" type="button" onClick={() => navigate('admin-login')}>{t('adminSignIn')}</button>
    </section>
  </div>
}

function RegisterPage({ navigate, t, language, setLanguage }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const googleReady = useGoogleReady()

  async function signInWithGoogle() {
    if (!supabase) {
      setError('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.')
      return
    }
    setError('')
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (oauthError) setError(friendlyAuthError(oauthError.message))
  }

  async function submit(event) {
    event.preventDefault()
    if (!supabase) {
      setError('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.')
      return
    }
    const form = new FormData(event.currentTarget)
    const email = form.get('email')?.toString().trim()
    const password = form.get('password')?.toString()
    const fullName = form.get('name')?.toString().trim()
    const preferred = form.get('language')?.toString() === 'Bangla' ? 'Bangla' : 'English'

    setLoading(true)
    setError('')
    setNotice('')
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName || email.split('@')[0], language: preferred },
          emailRedirectTo: window.location.origin,
        },
      })
      if (signUpError) throw signUpError
      setLanguage(preferred)
      if (!data.session) {
        setNotice('Account created. Check your email to confirm it, then sign in.')
        return
      }
      navigate('dashboard')
    } catch (authError) {
      setError(friendlyAuthError(authError.message))
    } finally {
      setLoading(false)
    }
  }

  return <div className="auth-page">
    <section className="auth-card auth-card-wide">
      <h1>{t('registerTitle')}</h1>
      <p className="auth-sub">{t('registerSub')}</p>

      {!isSupabaseConfigured && <div className="notice-error">
        <b>Supabase is not configured.</b>
        <span>Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to the project .env file.</span>
      </div>}

      <form className="auth-form" onSubmit={submit}>
        <label>{t('fullName')}<input name="name" autoComplete="name" placeholder="Your name" required /></label>
        <label>{t('email')}<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></label>
        <label>{t('password')}<input name="password" type="password" autoComplete="new-password" placeholder={t('passwordHint')} minLength="8" required /></label>
        <fieldset className="lang-field">
          <legend>{t('preferredLanguage')}</legend>
          <label className="radio-row"><input type="radio" name="language" value="Bangla" defaultChecked={language === 'Bangla'} /> {t('bangla')}</label>
          <label className="radio-row"><input type="radio" name="language" value="English" defaultChecked={language !== 'Bangla'} /> {t('english')}</label>
        </fieldset>
        <button className="btn btn-primary btn-block" type="submit" disabled={loading || !isSupabaseConfigured}>
          {loading ? <LoaderCircle size={15} className="spin" /> : t('createBtn')}
        </button>
      </form>

      <p className="auth-alt">{t('haveAccount')} <button className="link" type="button" onClick={() => navigate('login')}>{t('logIn')}</button></p>

      <div className="auth-divider"><span>{t('or')}</span></div>
      <button className="btn btn-outline btn-block google-btn" type="button" onClick={signInWithGoogle} disabled={!isSupabaseConfigured || googleReady === false}>
        <GoogleMark /> {t('continueGoogle')}
      </button>
      {googleReady === false && <p className="hint">Google sign-in is not enabled in Supabase yet. Use email and password for now.</p>}

      {notice && <p className="auth-success" role="status">{notice}</p>}
      {error && <p className="auth-error" role="alert">{error}</p>}
    </section>
  </div>
}

function DashboardPage({ t, userName, diagnoses, onDiagnose, onGuidance, onChat, onHistory }) {
  const recent = diagnoses.slice(0, 4)
  return <div className="page dashboard-page">
    <div className="page-head">
      <div><h1>{t('dashboardHello')}, {userName}</h1><p className="lead">{t('dashboardToday')}</p></div>
    </div>

    <div className="quick-grid">
      <button type="button" className="quick-card quick-primary" onClick={onDiagnose}>
        <span className="quick-icon"><Camera size={19} /></span>
        <strong>{t('cardDiagnose')}</strong>
        <span className="quick-sub">{t('cardDiagnoseText')}</span>
      </button>
      <button type="button" className="quick-card" onClick={onGuidance}>
        <span className="quick-icon"><Sprout size={19} /></span>
        <strong>{t('cardGuidance')}</strong>
        <span className="quick-sub">{t('cardGuidanceText')}</span>
      </button>
      <button type="button" className="quick-card" onClick={onChat}>
        <span className="quick-icon"><Bot size={19} /></span>
        <strong>{t('cardChat')}</strong>
        <span className="quick-sub">{t('cardChatText')}</span>
      </button>
      <button type="button" className="quick-card" onClick={onHistory}>
        <span className="quick-icon"><Clock size={19} /></span>
        <strong>{t('cardHistory')}</strong>
        <span className="quick-sub">{t('cardHistoryText')}</span>
      </button>
    </div>

    <div className="dashboard-lower">
      <section className="card recent-card">
        <div className="card-head"><h2>{t('recentDiagnoses')}</h2>{recent.length > 0 && <button className="link" type="button" onClick={onHistory}>{t('viewAll')}</button>}</div>
        {recent.length === 0
          ? <div className="empty-state">
            <Leaf size={22} />
            <p>{t('noDiagnoses')}</p>
            <button className="btn btn-primary btn-sm" type="button" onClick={onDiagnose}>{t('diagnoseLeaf')}</button>
          </div>
          : <table className="data-table">
            <thead><tr><th>{t('date')}</th><th>{t('crop')}</th><th>{t('result')}</th><th>{t('confidenceShort')}</th></tr></thead>
            <tbody>{recent.map((item) => <tr key={item.id}>
              <td>{formatDate(item.created_at)}</td>
              <td>{item.crop}</td>
              <td>{item.result}</td>
              <td><span className="confidence-pill">{Math.round(item.confidence)}%</span></td>
            </tr>)}</tbody>
          </table>}
      </section>

      <aside className="card tip-card">
        <div className="tip-head"><Leaf size={16} /><strong>{t('farmingTip')}</strong></div>
        <p>{t('tipText')}</p>
        <p className="muted small">{t('tipNote')}</p>
      </aside>
    </div>
  </div>
}

function DiagnosePage({ t, crop, onChooseCrop, step, setStep, photo, onSelectPhoto, onClearPhoto, fileInputRef, cameraInputRef, analyzing, analyzeError, onAnalyze, result, onAskAssistant, onNewCheck, aiReady }) {
  return <div className="page diagnose-page">
    <ol className="stepper">
      <li className={step >= 1 ? 'step-done' : ''}><i>1</i>{t('stepCrop')}</li>
      <li className={step >= 2 ? 'step-done' : ''}><i>2</i>{t('stepPhoto')}</li>
      <li className={step >= 3 ? 'step-done' : ''}><i>3</i>{t('stepResult')}</li>
    </ol>

    <div className="diagnose-grid">
      <section className="card">
        <h2>{t('step1')}</h2>
        <div className="crop-grid">
          {crops.map((item) => <button
            type="button"
            key={item}
            className={`crop-chip ${crop === item ? 'crop-active' : ''}`}
            onClick={() => onChooseCrop(item)}
          ><Leaf size={15} />{item}</button>)}
        </div>
        <p className="hint">{t('supported')}</p>
      </section>

      <section className="card">
        {step === 3 && result
          ? <ResultPanel t={t} result={result} onAskAssistant={onAskAssistant} onNewCheck={onNewCheck} />
          : <>
            <h2>{t('step2')}</h2>

            {analyzeError && <div className="alert-error" role="alert">
              <AlertTriangle size={16} />
              <div>
                <strong>{t('errorTitle')}</strong>
                <span>{analyzeError === 'The AI service is unavailable.' ? t('errorText') : analyzeError}</span>
                {!aiReady && <small>{t('errorHint')}</small>}
              </div>
            </div>}

            {photo
              ? <div className="photo-preview">
                <img src={photo.url} alt={photo.name} />
                <button type="button" className="photo-remove" onClick={onClearPhoto} aria-label="Remove photo"><X size={14} /></button>
                <span className="photo-name">{photo.name}</span>
              </div>
              : <div className="dropzone" onClick={() => fileInputRef.current?.click()} role="button" tabIndex={0} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') fileInputRef.current?.click() }}>
                <Upload size={26} />
                <span>{t('dropText')}</span>
              </div>}

            <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(event) => { onSelectPhoto(event.target.files?.[0]); event.target.value = '' }} />
            <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" hidden onChange={(event) => { onSelectPhoto(event.target.files?.[0]); event.target.value = '' }} />

            <div className="photo-actions">
              <button className="btn btn-outline" type="button" onClick={() => fileInputRef.current?.click()}><Upload size={14} />{t('upload')}</button>
              <button className="btn btn-outline" type="button" onClick={() => cameraInputRef.current?.click()}><Camera size={14} />{t('camera')}</button>
            </div>
            <p className="hint">{t('photoTips')}</p>

            <button className="btn btn-primary btn-block" type="button" onClick={onAnalyze} disabled={!photo || analyzing}>
              {analyzing ? <><LoaderCircle size={15} className="spin" /> {t('analyzing')}</> : t('analyze')}
            </button>
            {step === 2 && <button className="link small center" type="button" onClick={() => setStep(1)}>← {t('stepCrop')}</button>}
          </>}
      </section>
    </div>
  </div>
}

function ResultPanel({ t, result, onAskAssistant, onNewCheck }) {
  const confidence = Math.max(0, Math.min(100, Math.round(result.confidence)))
  return <div className="result-panel">
    <span className="eyebrow">{t('resultTitle')}</span>
    <h2>{result.result}</h2>
    <div className="confidence-row"><span>{t('confidence')}</span><b>{confidence}%</b></div>
    <div className="confidence-bar"><i style={{ width: `${confidence}%` }} /></div>
    {result.summary && <p className="result-summary">{result.summary}</p>}
    <p className="muted small">{t('resultNote')}</p>
    <div className="result-actions">
      <button className="btn btn-primary" type="button" onClick={onAskAssistant}>{t('askAssistant')}</button>
      <button className="btn btn-outline" type="button" onClick={onNewCheck}>{t('newCheck')}</button>
    </div>
  </div>
}

function GuidancePage({ t, onAsk }) {
  return <div className="page guidance-page">
    <div className="page-head">
      <div><h1>{t('guidanceTitle')}</h1><p className="lead">{t('guidanceSub')}</p></div>
    </div>
    <div className="guide-grid">
      {cropGuidance.map((entry) => <article className="card guide-card" key={entry.crop}>
        <div className="guide-head"><span className="feature-icon"><Leaf size={16} /></span><h2>{entry.crop}</h2></div>
        <ul>{entry.tips.map((tip) => <li key={tip}><Check size={13} />{tip}</li>)}</ul>
        <button className="link" type="button" onClick={() => onAsk(`I grow ${entry.crop}. What care steps matter most this week?`)}>{t('navChat')} <ArrowRight size={13} /></button>
      </article>)}
    </div>
    <section className="card knowledge-card">
      <div className="card-head"><h2>{t('knowledge')}</h2><BookOpen size={16} /></div>
      <KnowledgeList />
    </section>
  </div>
}

function KnowledgeList() {
  const [entries, setEntries] = useState(null)
  useEffect(() => {
    let active = true
    async function loadEntries() {
      if (!supabase) {
        if (active) setEntries([])
        return
      }
      const { data, error } = await supabase
        .from('knowledge_base')
        .select('*')
        .eq('published', true)
        .order('created_at', { ascending: false })
        .limit(12)
      if (active) setEntries(error ? [] : (data ?? []))
    }
    loadEntries()
    return () => { active = false }
  }, [])

  if (entries === null) return <p className="muted small"><LoaderCircle size={13} className="spin" /> Loading reference entries…</p>
  if (entries.length === 0) return <p className="muted small">Reference entries added by an administrator will appear here.</p>
  return <div className="knowledge-list">
    {entries.map((entry) => <article key={entry.id}>
      <span className="eyebrow">{entry.category}</span>
      <strong>{entry.title}</strong>
      {entry.description && <p>{entry.description}</p>}
      {entry.content && <p className="muted small">{entry.content}</p>}
    </article>)}
  </div>
}

function ChatPage({ t, crop, setCrop, stage, setStage, region, setRegion, language, setLanguage, messages, loading, question, setQuestion, photo, setPhoto, fileInputRef, notice, setNotice, onSubmit, conversations, activeId, setActiveId, removeConversation, startConversation, messagesEndRef, userName, aiReady }) {
  return <div className="page chat-page">
    <div className="page-head chat-head">
      <div><h1>{t('chatTitle')}</h1><p className="lead">{t('chatSub')}</p></div>
      <button className="btn btn-outline btn-sm" type="button" onClick={startConversation}><Plus size={14} /> New question</button>
    </div>

    <div className="chat-grid">
      <section className="card chat-card">
        <div className="chat-context">
          <label>{t('crop')}<select value={crop} onChange={(event) => setCrop(event.target.value)}>{crops.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label>Stage<select value={stage} onChange={(event) => setStage(event.target.value)}>{stages.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label>Location<input value={region} onChange={(event) => setRegion(event.target.value)} placeholder="Area or district" /></label>
        </div>

        <div className="chat-messages">
          {messages.length === 0
            ? <div className="chat-welcome">
              <span className="feature-icon"><Bot size={18} /></span>
              <h2>{t('chatTitle')}</h2>
              <p>{t('chatSub')}</p>
              <div className="suggestion-list">
                <button type="button" onClick={() => setQuestion('Why are my rice leaves turning yellow?')}>Why are my rice leaves turning yellow?</button>
                <button type="button" onClick={() => setQuestion('How do I know if my field needs water today?')}>How do I know if my field needs water today?</button>
                <button type="button" onClick={() => setQuestion('What can I do about spots on tomato leaves?')}>What can I do about spots on tomato leaves?</button>
              </div>
            </div>
            : <div className="message-list">{messages.map((message) => <article className={`message message-${message.role}`} key={message.id}>
              <span className="message-avatar">{message.role === 'assistant' ? <Bot size={15} /> : initials(userName)}</span>
              <div className="message-body">
                <span className="message-author">{message.role === 'assistant' ? 'Smart Agri' : 'You'}</span>
                <p>{message.text}</p>
                {message.photoName && <span className="attached-name"><FileImage size={12} />{message.photoName}</span>}
              </div>
            </article>)}
              {loading && <div className="thinking-state"><span className="message-avatar"><Bot size={15} /></span><span><LoaderCircle size={15} className="spin" /> Reviewing your field details…</span></div>}
              <div ref={messagesEndRef} />
            </div>}
        </div>

        <form className="chat-composer" onSubmit={onSubmit}>
          {photo && <div className="photo-chip"><FileImage size={14} /><span>{photo.name}</span><button type="button" onClick={() => setPhoto(null)} aria-label="Remove photo"><X size={13} /></button></div>}
          <textarea value={question} onChange={(event) => setQuestion(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit() } }} placeholder={t('chatPlaceholder')} rows={2} maxLength={3000} />
          <div className="composer-row">
            <button className="icon-button" type="button" onClick={() => fileInputRef.current?.click()} aria-label="Add crop photo"><FileImage size={16} /></button>
            <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(event) => { const selected = event.target.files?.[0]; if (selected && selected.size > 3 * 1024 * 1024) { setNotice('Choose a crop photo smaller than 3 MB.'); event.target.value = ''; return } if (selected) setPhoto({ name: selected.name, url: URL.createObjectURL(selected), file: selected }); setNotice('') }} />
            <select className="reply-lang" value={language} onChange={(event) => setLanguage(event.target.value)} aria-label="Reply language">
              <option value="English">English</option>
              <option value="Bangla">বাংলা</option>
            </select>
            <button className="btn btn-primary btn-sm send-btn" type="submit" disabled={!question.trim() || loading}>
              {loading ? <LoaderCircle size={14} className="spin" /> : <><Send size={14} /> {t('send')}</>}
            </button>
          </div>
          {notice && <p className="request-notice">{notice}</p>}
        </form>
        <p className="chat-note"><ShieldCheck size={12} /> {aiReady ? 'AI advisor connected.' : 'Local guidance mode. Add an AI key and run npm run server.'}</p>
      </section>

      <aside className="chat-side">
        <section className="card">
          <div className="card-head"><h3>{t('conversations')}</h3></div>
          <div className="conversation-list">
            {conversations.map((conversation) => <button className={`conversation-item ${activeId === conversation.id ? 'conversation-active' : ''}`} type="button" key={conversation.id} onClick={() => setActiveId(conversation.id)}>
              <span>{conversation.title}</span>
              <Trash2 size={13} onClick={(event) => removeConversation(conversation.id, event)} aria-label="Delete conversation" />
            </button>)}
            {conversations.length === 0 && <p className="muted small">{t('noConversations')}</p>}
          </div>
        </section>
        <section className="card tip-card">
          <div className="tip-head"><Leaf size={16} /><strong>{t('farmingTip')}</strong></div>
          <p>{t('tipText')}</p>
        </section>
      </aside>
    </div>
  </div>
}

function HistoryPage({ t, diagnoses, conversations, onOpenConversation, onDiagnose }) {
  return <div className="page history-page">
    <div className="page-head">
      <div><h1>{t('historyTitle')}</h1><p className="lead">{t('historySub')}</p></div>
    </div>

    <section className="card">
      <div className="card-head"><h2>{t('recentDiagnoses')}</h2><button className="btn btn-outline btn-sm" type="button" onClick={onDiagnose}>{t('diagnoseLeaf')}</button></div>
      {diagnoses.length === 0
        ? <div className="empty-state"><Leaf size={22} /><p>{t('noDiagnoses')}</p></div>
        : <table className="data-table">
          <thead><tr><th>{t('date')}</th><th>{t('crop')}</th><th>{t('result')}</th><th>{t('confidenceShort')}</th></tr></thead>
          <tbody>{diagnoses.map((item) => <tr key={item.id}>
            <td>{formatDate(item.created_at)}</td>
            <td>{item.crop}</td>
            <td>{item.result}</td>
            <td><span className="confidence-pill">{Math.round(item.confidence)}%</span></td>
          </tr>)}</tbody>
        </table>}
    </section>

    <section className="card">
      <div className="card-head"><h2>{t('conversations')}</h2><Clock size={16} /></div>
      {conversations.length === 0
        ? <div className="empty-state"><Bot size={22} /><p>{t('noConversations')}</p></div>
        : <div className="history-list">{conversations.map((conversation) => <button className="history-row" type="button" key={conversation.id} onClick={() => onOpenConversation(conversation.id)}>
          <span className="history-icon"><Bot size={15} /></span>
          <span className="history-text"><strong>{conversation.title}</strong><small>{formatDate(conversation.updatedAt)} · {conversation.messages.length} messages</small></span>
          <ArrowRight size={15} />
        </button>)}</div>}
    </section>
  </div>
}

function ProfilePage({ t, profile, session, onSave, onSignOut, setupIssue }) {
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    full_name: profile?.full_name ?? '',
    district: profile?.district ?? '',
    language: profile?.language ?? 'English',
  })

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await onSave(form)
      setNotice('Profile saved to Supabase.')
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  return <div className="page profile-page">
    <div className="page-head">
      <div><h1>{t('profileTitle')}</h1><p className="lead">{t('profileSub')}</p></div>
    </div>
    <div className="profile-layout">
      <section className="card">
        <div className="profile-heading">
          <span className="user-avatar large">{initials(form.full_name, session?.user?.email)}</span>
          <div><h2>{form.full_name || session?.user?.email}</h2><p className="muted small">{profile?.role === 'admin' ? t('administrator') : t('farmer')}</p></div>
        </div>
        <form className="profile-form" onSubmit={submit}>
          <label>{t('fullName')}<input name="full_name" value={form.full_name} onChange={(event) => setForm((current) => ({ ...current, full_name: event.target.value }))} placeholder="Your name" /></label>
          <label>{t('email')}<input name="email" type="email" value={session?.user?.email ?? ''} readOnly /></label>
          <label>Farm area or district<input name="district" value={form.district} onChange={(event) => setForm((current) => ({ ...current, district: event.target.value }))} placeholder="e.g. Khulna" /></label>
          <label>{t('preferredLanguage')}<select name="language" value={form.language} onChange={(event) => setForm((current) => ({ ...current, language: event.target.value }))}><option>English</option><option>Bangla</option></select></label>
          <label>{t('accountRole')}<input value={profile?.role === 'admin' ? t('administrator') : t('farmer')} readOnly /></label>
          <button className="btn btn-primary" type="submit" disabled={saving}>{saving ? <LoaderCircle size={15} className="spin" /> : t('saveChanges')}</button>
          {notice && <p className="auth-success" role="status">{notice}</p>}
          {error && <p className="auth-error" role="alert">{error}</p>}
          {setupIssue && <p className="auth-error" role="alert">{setupIssue}</p>}
        </form>
      </section>
      <aside className="card">
        <span className="feature-icon"><ShieldCheck size={18} /></span>
        <h2>Your data stays in your account</h2>
        <p className="muted">Profile details, questions and advisor replies are stored in Supabase and protected with row-level security so only you can read them.</p>
        <button className="btn btn-outline" type="button" onClick={onSignOut}><LogOut size={14} /> {t('signOut')}</button>
      </aside>
    </div>
  </div>
}

function AdminPage({ t, profile, session, onAdminLogin, setupIssue }) {
  if (session && !profile) {
    return <div className="page loading-page"><LoaderCircle size={22} className="spin" /><span>Checking administrator access…</span></div>
  }
  if (!profile || profile.role !== 'admin') {
    return <div className="page">
      <div className="page-head"><div><h1>{t('adminPanel')}</h1><p className="lead">Manage users and reference content.</p></div></div>
      <section className="card admin-gate">
        <span className="feature-icon"><ShieldCheck size={18} /></span>
        <strong>Administrator access required</strong>
        <p className="muted">Sign in with an administrator email and password to open this panel.</p>
        <button className="btn btn-primary" type="button" onClick={onAdminLogin}>Go to admin login</button>
      </section>
    </div>
  }
  return <AdminConsole t={t} setupIssue={setupIssue} profile={profile} />
}

function AdminConsole({ t, setupIssue, profile }) {
  const [tab, setTab] = useState('overview')
  const [stats, setStats] = useState({ users: 0, conversations: 0, messages: 0 })
  const [users, setUsers] = useState([])
  const [knowledge, setKnowledge] = useState([])
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  async function loadAll() {
    setLoading(true)
    setError('')
    try {
      const [usersResult, conversationsResult, messagesResult, knowledgeResult] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('conversations').select('*', { count: 'exact', head: true }),
        supabase.from('messages').select('*', { count: 'exact', head: true }),
        supabase.from('knowledge_base').select('*').order('created_at', { ascending: false }),
      ])
      if (usersResult.error) throw usersResult.error
      if (knowledgeResult.error) throw knowledgeResult.error
      setUsers(usersResult.data ?? [])
      setKnowledge(knowledgeResult.data ?? [])
      setStats({
        users: usersResult.data?.length ?? 0,
        conversations: conversationsResult.count ?? 0,
        messages: messagesResult.count ?? 0,
      })
    } catch (loadError) {
      if (isMissingTableError(loadError)) setError(setupIssueMessage)
      else setError(loadError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(loadAll, 0)
    return () => window.clearTimeout(timer)
  }, [])

  async function updateRole(user, role) {
    setNotice('')
    setError('')
    if (user.id === profile.id) {
      setError('You cannot change your own administrator role.')
      return
    }
    const { error: updateError } = await supabase.from('profiles').update({ role }).eq('id', user.id)
    if (updateError) {
      setError(updateError.message)
      return
    }
    setUsers((current) => current.map((item) => item.id === user.id ? { ...item, role } : item))
    setNotice(`${user.full_name || user.email} is now ${role === 'admin' ? 'an administrator' : 'a farmer'}.`)
  }

  async function deleteKnowledge(entry) {
    setNotice('')
    setError('')
    const { error: deleteError } = await supabase.from('knowledge_base').delete().eq('id', entry.id)
    if (deleteError) {
      setError(deleteError.message)
      return
    }
    setKnowledge((current) => current.filter((item) => item.id !== entry.id))
    setNotice(`Removed “${entry.title}”.`)
  }

  async function togglePublished(entry) {
    const { error: updateError } = await supabase.from('knowledge_base').update({ published: !entry.published }).eq('id', entry.id)
    if (updateError) {
      setError(updateError.message)
      return
    }
    setKnowledge((current) => current.map((item) => item.id === entry.id ? { ...item, published: !item.published } : item))
  }

  async function createKnowledge(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    setNotice('')
    setError('')
    const form = new FormData(formElement)
    const payload = {
      category: form.get('category')?.toString() || 'Crops',
      title: form.get('title')?.toString().trim(),
      description: form.get('description')?.toString().trim(),
      content: form.get('content')?.toString().trim(),
      published: true,
    }
    if (!payload.title) {
      setError('Give the entry a title.')
      return
    }
    const { data, error: insertError } = await supabase.from('knowledge_base').insert(payload).select().single()
    if (insertError) {
      setError(insertError.message)
      return
    }
    setKnowledge((current) => [data, ...current])
    setNotice(`Added “${data.title}”.`)
    formElement.reset()
  }

  return <div className="page admin-page">
    <div className="page-head">
      <div><h1>{t('adminPanel')}</h1><p className="lead">Live data from your Supabase project.</p></div>
      <button className="btn btn-outline btn-sm" type="button" onClick={loadAll}><RefreshCw size={14} /> {t('refresh')}</button>
    </div>
    {setupIssue && <div className="setup-banner"><ShieldCheck size={15} /><span>{setupIssue}</span></div>}
    {error && <p className="auth-error" role="alert">{error}</p>}
    {notice && <p className="auth-success" role="status">{notice}</p>}

    <div className="admin-summary">
      <article className="card"><span className="feature-icon"><Users size={17} /></span><span className="eyebrow">{t('accounts')}</span><strong>{loading ? '—' : stats.users}</strong><small>Profiles in Supabase</small></article>
      <article className="card"><span className="feature-icon"><Bot size={17} /></span><span className="eyebrow">{t('questions')}</span><strong>{loading ? '—' : stats.conversations}</strong><small>Saved conversations</small></article>
      <article className="card"><span className="feature-icon"><BookOpen size={17} /></span><span className="eyebrow">{t('knowledge')}</span><strong>{loading ? '—' : knowledge.length}</strong><small>Reference entries</small></article>
    </div>

    <section className="card">
      <div className="card-head admin-card-head">
        <h2>{t('adminPanel')}</h2>
        <div className="admin-tabs" role="tablist" aria-label="Admin sections">
          <button role="tab" aria-selected={tab === 'overview'} className={tab === 'overview' ? 'admin-tab-active' : ''} onClick={() => setTab('overview')}>{t('overview')}</button>
          <button role="tab" aria-selected={tab === 'users'} className={tab === 'users' ? 'admin-tab-active' : ''} onClick={() => setTab('users')}>{t('manageUsers')}</button>
          <button role="tab" aria-selected={tab === 'knowledge'} className={tab === 'knowledge' ? 'admin-tab-active' : ''} onClick={() => setTab('knowledge')}>{t('manageKnowledge')}</button>
        </div>
      </div>

      {tab === 'overview' && <div className="admin-list">
        <div className="admin-row"><span className="admin-row-icon"><Bot size={15} /></span><span className="admin-row-text"><strong>{stats.messages} advisor messages</strong><small>Messages saved across all farmer conversations</small></span></div>
        <div className="admin-row"><span className="admin-row-icon"><Leaf size={15} /></span><span className="admin-row-text"><strong>{knowledge.filter((item) => item.published).length} published entries</strong><small>Visible in the reference library</small></span></div>
        <div className="admin-row"><span className="admin-row-icon"><ShieldCheck size={15} /></span><span className="admin-row-text"><strong>Row-level security active</strong><small>Farmers can only read their own conversations</small></span></div>
      </div>}

      {tab === 'users' && <div className="admin-list">
        {users.map((user) => <div className="admin-row" key={user.id}>
          <span className="admin-row-icon"><UserRound size={15} /></span>
          <span className="admin-row-text"><strong>{user.full_name || 'Unnamed farmer'}</strong><small>{user.email} · joined {formatDate(user.created_at)}</small></span>
          <span className="admin-row-status"><i />{user.role === 'admin' ? t('administrator') : t('farmer')}</span>
          {user.id === profile.id
            ? <span className="admin-row-status">{t('you')}</span>
            : <button className="btn btn-outline btn-xs" type="button" onClick={() => updateRole(user, user.role === 'admin' ? 'user' : 'admin')}>{user.role === 'admin' ? t('makeFarmer') : t('makeAdmin')}</button>}
        </div>)}
        {!loading && users.length === 0 && <p className="muted small">No profiles yet. Sign in with a farmer account to create the first profile.</p>}
      </div>}

      {tab === 'knowledge' && <div className="knowledge-admin">
        <form className="knowledge-form" onSubmit={createKnowledge}>
          <h3>{t('addEntry')}</h3>
          <label>{t('category')}<select name="category" defaultValue="Crops">{knowledgeCategories.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label>{t('title')}<input name="title" placeholder="e.g. Rice blast" required /></label>
          <label>{t('shortDescription')}<input name="description" placeholder="One line summary" /></label>
          <label>{t('content')}<textarea name="content" rows={3} placeholder="Guidance shown to farmers" /></label>
          <button className="btn btn-primary" type="submit"><Plus size={14} /> {t('addEntry')}</button>
        </form>
        <div className="admin-list">
          {knowledge.map((entry) => <div className="admin-row" key={entry.id}>
            <span className="admin-row-icon"><Leaf size={15} /></span>
            <span className="admin-row-text"><strong>{entry.title}</strong><small>{entry.category} · {entry.published ? t('published') : t('draft')}</small></span>
            <button className="btn btn-outline btn-xs" type="button" onClick={() => togglePublished(entry)}>{entry.published ? t('unpublish') : t('publish')}</button>
            <button className="btn btn-outline btn-xs" type="button" onClick={() => deleteKnowledge(entry)}>{t('delete')}</button>
          </div>)}
          {!loading && knowledge.length === 0 && <p className="muted small">No reference entries yet. Add the first one above.</p>}
        </div>
      </div>}
    </section>
  </div>
}

function FloatingAgent({ onNavigate, onNewQuestion, context, userName, isAdmin, aiReady }) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([agentWelcome])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const listRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const node = listRef.current
    if (node) node.scrollTop = node.scrollHeight
  }, [messages, open, busy])

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  function push(role, text) {
    setMessages((current) => [...current, { id: crypto.randomUUID(), role, text }])
  }

  async function send(text) {
    const clean = text.trim()
    if (!clean || busy) return
    setInput('')
    push('user', clean)
    setBusy(true)
    const intent = agentIntent(clean, { isAdmin })
    if (intent) {
      push('assistant', intent.reply)
      if (intent.newQuestion) onNewQuestion()
      if (intent.page) onNavigate(intent.page)
      setBusy(false)
      return
    }
    try {
      const answer = await askAdvisor({ question: clean, ...context, hasPhoto: false })
      push('assistant', answer)
    } catch {
      push('assistant', 'I could not reach the advisor just now. Please try again in a moment.')
    } finally {
      setBusy(false)
    }
  }

  function submit(event) {
    event.preventDefault()
    send(input)
  }

  const quickActions = [
    { label: 'Diagnose a leaf', run: () => { onNavigate('diagnose'); push('assistant', 'Opening the leaf diagnosis page.') } },
    { label: 'Ask a question', run: () => { onNavigate('chat'); push('assistant', 'Opening the chat assistant.') } },
    { label: 'Help', run: () => push('assistant', agentIntent('help', { isAdmin }).reply) },
  ]

  return <>
    {open && <section className="agent-panel" aria-label="Smart Agri AI agent">
      <header className="agent-panel-header">
        <span className="agent-panel-avatar"><Bot size={16} /></span>
        <span className="agent-panel-title"><strong>Smart Agri agent</strong><small><i className={aiReady ? 'agent-online' : ''} />{aiReady ? 'AI connected' : 'Local guidance mode'}</small></span>
        <button type="button" className="agent-close" onClick={() => setOpen(false)} aria-label="Close agent"><X size={15} /></button>
      </header>
      <div className="agent-messages" ref={listRef}>
        {messages.map((message) => <div className={`agent-message agent-${message.role}`} key={message.id}>
          <span className="agent-message-avatar">{message.role === 'assistant' ? <Bot size={13} /> : initials(userName)}</span>
          <p>{message.text}</p>
        </div>)}
        {busy && <div className="agent-message agent-assistant"><span className="agent-message-avatar"><Bot size={13} /></span><p className="agent-thinking"><LoaderCircle size={13} className="spin" /> Thinking…</p></div>}
      </div>
      <div className="agent-quick-actions">
        {quickActions.map((action) => <button type="button" key={action.label} onClick={action.run}>{action.label}</button>)}
        {isAdmin && <button type="button" onClick={() => { onNavigate('admin'); push('assistant', 'Opening the admin panel.') }}>Admin panel</button>}
      </div>
      <form className="agent-composer" onSubmit={submit}>
        <input ref={inputRef} value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask about your crop or ask me to open a page…" maxLength={1200} />
        <button type="submit" disabled={!input.trim() || busy} aria-label="Send message">{busy ? <LoaderCircle size={14} className="spin" /> : <Send size={14} />}</button>
      </form>
      <p className="agent-note"><ShieldCheck size={11} /> Educational guidance. Confirm high-risk decisions with a local expert.</p>
    </section>}
    <button type="button" className={`agent-fab ${open ? 'agent-fab-open' : ''}`} onClick={() => setOpen((current) => !current)} aria-label={open ? 'Close AI agent' : 'Open AI agent'}>
      {open ? <X size={18} /> : <Bot size={19} />}
      {!open && <span>AI agent</span>}
    </button>
  </>
}

function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59A14.5 14.5 0 0 1 9.77 24c0-1.6.28-3.14.76-4.59l-7.98-6.19A23.94 23.94 0 0 0 0 24c0 3.88.93 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  )
}
