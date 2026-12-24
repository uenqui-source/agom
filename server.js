// Teach Me Agom: servidor do site e ponte com a IA. Sem dependências (Node 18+).
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");

try { // lê o .env, se existir
  for (const l of fs.readFileSync(path.join(__dirname, ".env"), "utf8").split("\n")) {
    const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m && m[2] && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
} catch {}

// Todos usam o formato de chat da OpenAI. Para outro provedor, acrescente uma linha.
const PROVIDERS = {
  gemini: { url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", key: "GEMINI_API_KEY", model: "gemini-flash-latest" },
  groq: { url: "https://api.groq.com/openai/v1/chat/completions", key: "GROQ_API_KEY", model: "openai/gpt-oss-120b" },
  openrouter: { url: "https://openrouter.ai/api/v1/chat/completions", key: "OPENROUTER_API_KEY", model: "openrouter/free" },
};
const env = process.env;
const PORT = env.PORT || 3000;
const LIMIT = Number(env.RATE_PER_MINUTE) || 20;
const MAX_TOKENS = Number(env.MAX_TOKENS) || 6000;

function parseJSON(t) {
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  return JSON.parse(t.slice(a, b + 1));
}

async function askAI(prompt) {
  const name = env.AI_PROVIDER || "gemini", p = PROVIDERS[name];
  if (!p || !env[p.key]) throw { status: 503, msg: `Provedor "${name}" sem chave configurada` };
  const body = { model: env.AI_MODEL || p.model, max_tokens: MAX_TOKENS,
    messages: [{ role: "user", content: prompt }], response_format: { type: "json_object" } };
  let last;
  for (let i = 0; i < 2; i++) {
    const r = await fetch(env.AI_BASE_URL || p.url, {
      method: "POST", signal: AbortSignal.timeout(90000),
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + env[p.key] },
      body: JSON.stringify(body),
    });
    if (!r.ok) {
      const detail = (await r.text()).slice(0, 300);
      last = { status: r.status === 429 ? 429 : 502, msg: `${name} ${r.status}: ${detail}` };
      if (r.status === 400) { delete body.response_format; continue; } // modelo sem modo JSON
      throw last;
    }
    const d = await r.json();
    try { return parseJSON(d.choices[0].message.content); }
    catch { last = { status: 502, msg: "A IA não devolveu um JSON válido" }; }
  }
  throw last;
}

const hits = new Map();
setInterval(() => hits.clear(), 60000).unref();
const hash = s => crypto.createHash("sha256").update(s).digest();
const send = (res, status, obj) => {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(obj));
};

http.createServer((req, res) => {
  if (req.method === "POST" && req.url === "/api/ai") {
    const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress).split(",").pop().trim();
    hits.set(ip, (hits.get(ip) || 0) + 1);
    if (hits.get(ip) > LIMIT) return send(res, 429, { error: "Muitos pedidos" });
    if (env.APP_PASSWORD) {
      let pw = "";
      try { pw = decodeURIComponent(req.headers["x-app-password"] || ""); } catch {}
      if (!crypto.timingSafeEqual(hash(pw), hash(env.APP_PASSWORD))) return send(res, 401, { error: "Senha" });
    }
    let raw = "";
    req.on("data", c => { raw += c; if (raw.length > 100000) req.destroy(); });
    req.on("end", async () => {
      let prompt;
      try { prompt = JSON.parse(raw).prompt; } catch {}
      if (typeof prompt !== "string" || !prompt) return send(res, 400, { error: "Pedido inválido" });
      try { send(res, 200, { data: await askAI(prompt) }); }
      catch (e) { console.error(e.msg || e.message); send(res, e.status || 502, { error: "Falha na IA" }); }
    });
    return;
  }
  if (req.method === "GET" && ["/", "/index.html"].includes(req.url.split("?")[0])) {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return fs.createReadStream(path.join(__dirname, "public", "index.html")).pipe(res);
  }
  res.writeHead(404); res.end("Não encontrado");
}).listen(PORT, () => {
  console.log(`Teach Me Agom em http://localhost:${PORT}`);
  if (!env.APP_PASSWORD) console.warn("Aviso: sem APP_PASSWORD, qualquer visitante pode usar a sua chave.");
});
