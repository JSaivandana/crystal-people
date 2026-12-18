import { useEffect, useState } from 'react'
import { allUsers, employees } from './users.js'
import { supabase, askAI, monthKey, monthLabel } from './supabase.js'

const DIMS = [['output_quality', 'Output quality'], ['attendance', 'Attendance'], ['teamwork', 'Teamwork']]
const chipCls = (n) => (n <= 2 ? 'chip lo' : n >= 4 ? 'chip hi' : 'chip')

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(sessionStorage.getItem('cp_user') || 'null'))
  const login = (u) => { sessionStorage.setItem('cp_user', JSON.stringify(u)); setUser(u) }
  const logout = () => { sessionStorage.removeItem('cp_user'); setUser(null) }
  if (!user) return <Login onLogin={login} />
  return (
    <>
      <header className="top"><b>Crystal People</b><div><span>{user.name}</span><button className="btn ghost sm" style={{ color: '#fff', borderColor: '#fff' }} onClick={logout}>Sign out</button></div></header>
      <main className="wrap">{user.role === 'manager' ? <Manager /> : <Employee user={user} />}</main>
    </>
  )
}

function Login({ onLogin }) {
  const [username, setUsername] = useState('manager')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const submit = (e) => {
    e.preventDefault()
    const u = allUsers.find((x) => x.username === username && x.password === password)
    u ? onLogin(u) : setErr('Wrong username or password.')
  }
  return (
    <form className="login" onSubmit={submit}>
      <h1>Crystal People</h1><p>Monthly check-ins for the team.</p>
      <label htmlFor="u">Sign in as</label>
      <select id="u" value={username} onChange={(e) => setUsername(e.target.value)}>
        {allUsers.map((u) => <option key={u.id} value={u.username}>{u.name} ({u.role})</option>)}
      </select>
      <label htmlFor="p">Password</label>
      <input id="p" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
      {err && <div className="err">{err}</div>}
      <div className="row"><button className="btn">Sign in</button></div>
      <p className="sub" style={{ marginTop: 16 }}>Demo: manager / manager123. Employees: emp1–emp20 / crystal123.</p>
    </form>
  )
}

function Manager() {
  const [sel, setSel] = useState(employees[0])
  const [all, setAll] = useState([])
  const [scores, setScores] = useState({ output_quality: 3, attendance: 3, teamwork: 3 })
  const [notes, setNotes] = useState('')
  const [comment, setComment] = useState('')
  const [aiUsed, setAiUsed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const month = monthKey()

  const load = async () => {
    const { data, error } = await supabase.from('reviews').select('*').order('month', { ascending: false })
    if (error) setMsg({ type: 'err', text: error.message }); else setAll(data)
  }
  useEffect(() => { load() }, [])

  const past = all.filter((r) => r.employee_id === sel.id)
  const existing = past.find((r) => r.month === month)
  const reviewedIds = new Set(all.filter((r) => r.month === month).map((r) => r.employee_id))

  useEffect(() => { // load the current month's review for editing, or reset the form
    setScores(existing ? { output_quality: existing.output_quality, attendance: existing.attendance, teamwork: existing.teamwork } : { output_quality: 3, attendance: 3, teamwork: 3 })
    setComment(existing?.comment || ''); setNotes(''); setAiUsed(!!existing?.ai_assisted); setMsg({ type: '', text: '' })
  }, [sel.id, all.length]) // eslint-disable-line

  const draft = async () => {
    setBusy(true); setMsg({ type: '', text: '' })
    try {
      const text = await askAI('draft', { name: sel.name.split(' ')[0], scores, notes, past: past.filter((r) => r.month !== month).slice(0, 3) })
      setComment(text); setAiUsed(true)
    } catch (e) { setMsg({ type: 'err', text: `AI draft failed: ${e.message}. You can still write the comment yourself.` }) }
    setBusy(false)
  }

  const submit = async () => {
    if (!comment.trim()) return setMsg({ type: 'err', text: 'Add a comment before saving.' })
    const row = { employee_id: sel.id, employee_name: sel.name, month, ...scores, comment: comment.trim(), ai_assisted: aiUsed }
    const { error } = await supabase.from('reviews').upsert(row, { onConflict: 'employee_id,month' })
    if (error) return setMsg({ type: 'err', text: error.message })
    setMsg({ type: 'ok', text: `Saved ${sel.name}'s review for ${monthLabel(month)}.` }); load()
  }

  return (
    <div className="grid">
      <section className="panel" style={{ padding: 0 }}>
        <div style={{ padding: '18px 22px 8px' }}><h2>Team</h2><p className="sub">{reviewedIds.size} of {employees.length} reviewed for {monthLabel(month)}</p></div>
        {employees.map((e) => (
          <button key={e.id} className={`emp ${sel.id === e.id ? 'on' : ''}`} onClick={() => setSel(e)}>
            {e.name}{reviewedIds.has(e.id) && <span className="done">Done</span>}
          </button>
        ))}
      </section>
      <section className="panel">
        <h2>Review for {sel.name}</h2>
        <p className="sub">{monthLabel(month)}{existing && ' · editing the saved review'}</p>
        {DIMS.map(([k, label]) => (
          <div className="rate" key={k}>
            <strong>{label}</strong>
            <div className="dots" role="radiogroup" aria-label={label}>
              {[1, 2, 3, 4, 5].map((n) => <button key={n} role="radio" aria-checked={scores[k] === n} className={`dot ${scores[k] === n ? 'on' : ''}`} onClick={() => setScores({ ...scores, [k]: n })}>{n}</button>)}
            </div>
          </div>
        ))}
        <label htmlFor="notes">Rough notes for the AI (optional)</label>
        <input id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. handled the cold-room audit well, late twice" />
        <div className="row"><button className="btn ghost" disabled={busy} onClick={draft}>{busy ? 'Drafting…' : 'Draft feedback with AI'}</button><span className="sub" style={{ margin: 0 }}>Uses these scores and the last 3 reviews. You can edit the result.</span></div>
        <label htmlFor="c">Written comment</label>
        <textarea id="c" value={comment} onChange={(e) => { setComment(e.target.value) }} />
        <div className="row"><button className="btn" onClick={submit}>{existing ? 'Update review' : 'Submit review'}</button></div>
        {msg.text && <div className={msg.type === 'err' ? 'err' : 'okmsg'}>{msg.text}</div>}
      </section>
    </div>
  )
}

function Employee({ user }) {
  const [rows, setRows] = useState(null)
  const [summary, setSummary] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    supabase.from('reviews').select('*').eq('employee_id', user.id).order('month', { ascending: false })
      .then(({ data, error }) => error ? setErr(error.message) : setRows(data))
  }, [user.id])

  const avg = (r) => ((r.output_quality + r.attendance + r.teamwork) / 3).toFixed(1)
  const summarise = async () => {
    setBusy(true); setErr('')
    try { setSummary(await askAI('summary', { name: user.name.split(' ')[0], past: rows.slice(0, 6) })) }
    catch (e) { setErr(`Couldn't generate the summary: ${e.message}`) }
    setBusy(false)
  }

  if (!rows) return <p>{err || 'Loading your reviews…'}</p>
  return (
    <section className="panel">
      <h2>Hi {user.name.split(' ')[0]}</h2>
      <p className="sub">Your monthly reviews, newest first.</p>
      {rows.length > 0 && <div className="row" style={{ marginTop: 0 }}><button className="btn" disabled={busy} onClick={summarise}>{busy ? 'Reading your reviews…' : 'Explain my progress'}</button></div>}
      {summary && <div className="aibox">{summary}</div>}
      {err && <div className="err">{err}</div>}
      {rows.length === 0 ? <p>No reviews yet. Your manager's feedback will show up here after your first monthly check-in.</p> : (
        <div className="tl">
          {rows.map((r, i) => {
            const prev = rows[i + 1]; const diff = prev ? (avg(r) - avg(prev)).toFixed(1) : null
            return (
              <article className="item" key={r.id}>
                <h3>{monthLabel(r.month)} <span className="sub" style={{ margin: 0 }}>· average {avg(r)}{diff !== null && ` (${diff >= 0 ? '+' : ''}${diff} vs last month)`}</span></h3>
                <div className="chips">{DIMS.map(([k, l]) => <span key={k} className={chipCls(r[k])}>{l} {r[k]}/5</span>)}</div>
                <p className="quote">{r.comment}</p>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
