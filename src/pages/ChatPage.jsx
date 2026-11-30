import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Send, Sparkles } from 'lucide-react'
import { useApp } from '../context/app-context.js'
import { askAdvisor } from '../lib/ai.js'

const suggestions = [
  'Why are my tomato leaves yellow?',
  'Best time to plant potato?',
  'How often should I water rice?',
]

export default function ChatPage() {
  const { session, conversations, language, recordMessage, t } = useApp()
  const [messages, setMessages] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const hydrated = useRef(false)
  const logRef = useRef(null)

  useEffect(() => {
    if (hydrated.current || !session || conversations.length === 0) return
    hydrated.current = true
    setMessages(conversations[0].messages)
    setActiveId(conversations[0].id)
  }, [conversations, session])

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight
  }, [messages, loading])

  async function sendText(raw) {
    const text = raw.trim()
    if (!text || loading) return
    setQuestion('')
    const userMessage = { id: crypto.randomUUID(), role: 'user', text, createdAt: Date.now(), photoName: '' }
    setMessages((current) => [...current, userMessage])
    setLoading(true)

    const conversationId = activeId || crypto.randomUUID()
    const isNew = !activeId
    if (isNew) setActiveId(conversationId)

    if (session) {
      await recordMessage({
        id: conversationId,
        title: text.slice(0, 70),
        context: { crop: '', stage: '', region: '', language },
        message: userMessage,
        isNew,
      })
    }

    const answer = await askAdvisor({ question: text, crop: '', stage: '', region: '', language, hasPhoto: false })
    const reply = { id: crypto.randomUUID(), role: 'assistant', text: answer, createdAt: Date.now(), photoName: '' }
    setMessages((current) => [...current, reply])
    setLoading(false)

    if (session) {
      await recordMessage({
        id: conversationId,
        title: text.slice(0, 70),
        context: { crop: '', stage: '', region: '', language },
        message: reply,
        isNew: false,
      })
    }
  }

  function submit(event) {
    event.preventDefault()
    sendText(question)
  }

  return <div className="page">
    <div className="page-head">
      <div>
        <h1>{t('chatTitle')}</h1>
        <p>{t('chatNote')}</p>
      </div>
    </div>

    <div className="chat-layout">
      <section className="chat-card">
        <div className="chat-head">
          <h2>{t('chatTitle')}</h2>
          {activeId && <button className="link small" type="button" onClick={() => { setActiveId(null); setMessages([]) }}>New question</button>}
        </div>

        <div className="chat-log" ref={logRef}>
          {messages.length === 0 && <div className="msg msg-assistant">
            Hello! Ask me anything about your crops.
            <span className="msg-time">Smart Agri</span>
          </div>}
          {messages.map((message) => <div key={message.id} className={`msg ${message.role === 'user' ? 'msg-user' : 'msg-assistant'}`}>
            {message.text}
          </div>)}
          {loading && <div className="msg msg-assistant">Thinking…</div>}
        </div>

        <p className="chat-note">{t('chatNote')}</p>

        <form className="chat-form" onSubmit={submit}>
          <input
            className="chat-input"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder={t('chatPlaceholder')}
            aria-label={t('chatPlaceholder')}
          />
          <button className="btn btn-primary" type="submit" disabled={!question.trim() || loading}>
            <Send size={14} /> {t('send')}
          </button>
        </form>
      </section>

      <aside className="chat-side">
        <section className="side-card">
          <h2>{t('tryAsking')}</h2>
          {suggestions.map((suggestion) => <button
            className="suggest-btn"
            key={suggestion}
            type="button"
            onClick={() => sendText(suggestion)}
            disabled={loading}
          >{suggestion}</button>)}
        </section>

        <section className="tip-box">
          <h2><AlertTriangle size={16} /> {t('goodToKnow')}</h2>
          <p>{t('goodToKnowText')}</p>
        </section>

        <section className="side-card">
          <h2><Sparkles size={15} /> {t('featureChat')}</h2>
          <p className="hint">{t('featureChatText')}</p>
        </section>
      </aside>
    </div>
  </div>
}
