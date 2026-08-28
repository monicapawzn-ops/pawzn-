require('dotenv').config();
const express = require('express');
const axios = require('axios');
const crypto = require('crypto');

const app = express();
app.use(express.json());

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';
const FREELANCER_API_TOKEN = process.env.FREELANCER_API_TOKEN; // OAuth token or API key for Freelancer.com
const FREELANCER_WEBHOOK_SECRET = process.env.FREELANCER_WEBHOOK_SECRET; // secreto para validar webhooks

if (!OPENAI_API_KEY) {
  console.warn('Warning: OPENAI_API_KEY is not set. Set it in .env');
}

// Helper: call OpenAI Chat Completions
async function openaiChat(messages, max_tokens = 600) {
  const resp = await axios.post('https://api.openai.com/v1/chat/completions', {
    model: OPENAI_MODEL,
    messages,
    max_tokens
  }, {
    headers: {
      Authorization: `Bearer ${OPENAI_API_KEY}`,
      'Content-Type': 'application/json'
    }
  });
  return resp.data;
}

// Validate webhook signature (basic HMAC using FREELANCER_WEBHOOK_SECRET)
function validateWebhook(req) {
  if (!FREELANCER_WEBHOOK_SECRET) return true; // skip if not set
  const signature = req.headers['x-webhook-signature'] || req.headers['x-signature'];
  if (!signature) return false;
  const payload = JSON.stringify(req.body);
  const expected = crypto.createHmac('sha256', FREELANCER_WEBHOOK_SECRET).update(payload).digest('hex');
  return signature === expected;
}

// Placeholder: fetch conversation from Freelancer.com API
async function fetchConversation(conversationId) {
  // TODO: Ajusta este método usando la API de Freelancer.com
  // Ejemplo (no es endpoint real, revisa la doc de Freelancer.com):
  // const r = await axios.get(`https://www.freelancer.com/api/messages/threads/${conversationId}`, { headers: { Authorization: `Bearer ${FREELANCER_API_TOKEN}` } });
  // return r.data;
  return 'Contexto de la conversación (placeholder)';
}

// Placeholder: send reply to Freelancer.com conversation
async function sendReply(conversationId, text) {
  // TODO: Ajusta este método usando la API de Freelancer.com
  // Ejemplo:
  // await axios.post(`https://www.freelancer.com/api/messages/threads/${conversationId}/messages`, { message: text }, { headers: { Authorization: `Bearer ${FREELANCER_API_TOKEN}` } });
  console.log('Enviar respuesta (placeholder) to', conversationId, '\n', text);
}

// Webhook endpoint: recibe eventos desde Freelancer.com (nuevo mensaje)
app.post('/webhook', async (req, res) => {
  try {
    if (!validateWebhook(req)) return res.status(401).json({ error: 'invalid signature' });

    const event = req.body;
    // Ajusta según el payload real de Freelancer.com
    // Ejemplo esperado: { type: 'message', conversation_id, message: {text, sender_id, ...} }

    if (event.type !== 'message') return res.json({ ok: true, skipped: true });

    const conversationId = event.conversation_id || event.thread_id || event.data?.conversation_id;
    const incomingText = event.message?.text || event.data?.text || event.data?.message_text || '';

    const conversationContext = await fetchConversation(conversationId);

    const system = { role: 'system', content: 'Eres un asistente que ayuda a un freelancer a redactar respuestas profesionales y breves en español. Propón una respuesta clara, cordial y orientada a cerrar la oportunidad.' };
    const userMsg = { role: 'user', content: `Mensaje del cliente:

${incomingText}

Contexto:
${conversationContext}

Devuelve únicamente la respuesta sugerida en español y un breve resumen de puntos a destacar.` };

    const openaiResp = await openaiChat([system, userMsg], 400);
    const replyText = openaiResp.choices?.[0]?.message?.content || openaiResp.choices?.[0]?.text || '';

    // Por defecto operamos en modo SUGERENCIA: devolvemos la sugerencia en JSON y no la enviamos automáticamente.
    // Si quieres enviar automáticamente, cambia la lógica para llamar a sendReply(conversationId, replyText)

    res.json({ suggested_reply: replyText, auto_send: false });
  } catch (err) {
    console.error(err?.response?.data || err.message || err);
    res.status(500).json({ error: 'server_error' });
  }
});

// Optimize profile
app.post('/optimize-profile', async (req, res) => {
  try {
    const profile = req.body; // { name, title, overview, skills: [], portfolio: [] }

    const system = { role: 'system', content: 'Eres un experto en optimización de perfiles de freelancing. Mejoras títulos, extractos, orden de skills y llamadas a la acción para aumentar conversiones.' };
    const userMsg = { role: 'user', content: `Perfil actual (JSON):

${JSON.stringify(profile, null, 2)}

Devuelve un objeto JSON con campos optimizados: { title, overview, skills, profile_summary, changes }.
- title: título optimizado (máx 100 caracteres)
- overview: extracto optimizado
- skills: lista ordenada
- profile_summary: texto listo para pegar
- changes: lista breve de los cambios aplicados` };

    const openaiResp = await openaiChat([system, userMsg], 400);
    const optimized = openaiResp.choices?.[0]?.message?.content || openaiResp.choices?.[0]?.text || '';

    // Intentamos parsear JSON devuelto por el modelo
    let parsed = null;
    try { parsed = JSON.parse(optimized); } catch (e) { parsed = { raw: optimized }; }

    res.json({ optimized: parsed });
  } catch (err) {
    console.error(err?.response?.data || err.message || err);
    res.status(500).json({ error: 'server_error' });
  }
});

// Generate proposal
app.post('/generate-proposal', async (req, res) => {
  try {
    const { job_title, job_description, budget, currency = 'USD', tone = 'profesional', extras } = req.body;

    const system = { role: 'system', content: 'Eres un asistente que redacta propuestas comerciales para proyectos freelance. Deben ser claras, persuasivas y adaptadas al cliente.' };
    const userMsg = { role: 'user', content: `Información de la oferta:

Título: ${job_title}
Descripción: ${job_description}
Presupuesto: ${budget} ${currency}
Tono: ${tone}
Extras: ${extras || 'ninguno'}

Devuelve un objeto JSON con: { cover_letter, pricing_breakdown, milestones, call_to_action }.` };

    const openaiResp = await openaiChat([system, userMsg], 600);
    const proposal = openaiResp.choices?.[0]?.message?.content || openaiResp.choices?.[0]?.text || '';

    let parsed = null;
    try { parsed = JSON.parse(proposal); } catch (e) { parsed = { raw: proposal }; }

    res.json({ proposal: parsed });
  } catch (err) {
    console.error(err?.response?.data || err.message || err);
    res.status(500).json({ error: 'server_error' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server listening on ${PORT}`));
