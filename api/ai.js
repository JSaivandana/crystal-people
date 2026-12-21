// Vercel serverless function: keeps the Groq key off the client and builds prompts server-side.
const SYSTEM = `You are an HR writing assistant for Crystal Group, a cold-chain logistics company.
Be specific, fair, and constructive. Use only the facts given. Never invent incidents. Plain text, no markdown.`

const dims = (r) => `Output Quality ${r.output_quality}/5, Attendance ${r.attendance}/5, Teamwork ${r.teamwork}/5`
const history = (rows = []) => rows.length ? rows.map((r) => `${r.month.slice(0, 7)}: ${dims(r)}. Feedback: ${r.comment}`).join('\n') : 'No previous reviews.'

const prompts = {
  draft: ({ name, scores, notes, past }) => `Draft the manager's written feedback for ${name}'s monthly review.
This month: ${dims(scores)}.
Manager's rough notes: ${notes || '(none)'}
Past reviews (newest first):
${history(past)}

Write 3-4 sentences in the manager's voice, addressed to ${name}. Mention what improved or slipped versus last month, name one strength, and give one concrete action for next month. If scores are low, stay respectful and focus on support.`,
  summary: ({ name, past }) => `Summarise ${name}'s performance journey for ${name} to read.
Reviews (newest first):
${history(past)}

Write under 90 words: the overall trend, their strongest area, and one focus for next month. Address them as "you".`,
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })
  const { task, payload } = req.body || {}
  if (!prompts[task]) return res.status(400).json({ error: 'Unknown task' })
  try {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({
        model: 'openai/gpt-oss-120b', temperature: 0.4, max_completion_tokens: 1500, reasoning_effort: 'low',
        messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: prompts[task](payload) }],
      }),
    })
    const data = await r.json()
    if (!r.ok) return res.status(502).json({ error: data.error?.message || 'AI provider error' })
    res.json({ text: data.choices[0].message.content.trim() })
  } catch (e) {
    res.status(500).json({ error: 'AI service unreachable' })
  }
}
