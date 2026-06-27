'use strict';
const Anthropic = require('@anthropic-ai/sdk');
const { ANTHROPIC_API_KEY } = require('../config');

const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY });

async function inferContactMethod(description) {
  if (!description || description.trim().length < 10) {
    return 'Sin preferencia de contacto';
  }

  const msg = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 128,
    messages: [{
      role: 'user',
      content: `Lee esta descripción de un alquiler y determina cómo prefiere ser contactado el anunciante. Responde SOLO con una frase corta en español (máximo 15 palabras). Si no hay indicación, responde "Sin preferencia de contacto".

Descripción: ${description.slice(0, 1000)}

Método preferido:`,
    }],
  });

  return msg.content[0].text.trim();
}

module.exports = { inferContactMethod };
