# Teach Me Agom

## Rodar no computador
1. Instale o Node.js 18 ou mais novo.
2. Copie `.env.example` para `.env` e preencha `AI_PROVIDER` e a chave dele.
3. Rode `npm start` e abra http://localhost:3000

Chaves: Gemini em aistudio.google.com, Groq em console.groq.com, OpenRouter em openrouter.ai.

## Publicar (exemplo: Render)
1. Envie a pasta para um repositório no GitHub (o `.env` fica de fora).
2. No Render, crie um "Web Service" com o repositório. Build: `npm install`. Start: `npm start`.
3. Em "Environment", cadastre as variáveis do `.env.example`, incluindo `APP_PASSWORD`.

Qualquer hospedagem com Node ou Docker serve. Hospedagem só de arquivos estáticos (GitHub Pages) não serve.

## Trocar de IA
Mude `AI_PROVIDER` (gemini, groq, openrouter) e reinicie. Deixe `AI_MODEL` vazio ou use um modelo desse provedor.
Os modelos padrão mudam com o tempo: se der erro 404, confira o nome atual no site do provedor.

## Progresso
Fica no navegador. Para trazer o da versão antiga: Progresso > Gerar backup lá, Restaurar aqui (um por idioma).

## Voz
O áudio usa as vozes do aparelho. O microfone usa o reconhecimento do navegador (Chrome, Edge, Safari),
exige HTTPS ou localhost e pode enviar o áudio ao fabricante do navegador. No Firefox o botão não aparece.
