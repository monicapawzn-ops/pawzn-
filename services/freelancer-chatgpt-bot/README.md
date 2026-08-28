# Integración Freelancer → ChatGPT (starter)

Este servicio es un prototipo para recibir webhooks de una plataforma de freelancing (ej. Freelancer.com, Upwork) y generar respuestas y mejoras usando la API de OpenAI (ChatGPT). Está pensado como punto de partida: debes adaptar los endpoints de la plataforma de freelancing y las reglas de negocio.

Comportamiento incluido
- POST /webhook: recibe eventos (nuevo mensaje) y genera una respuesta sugerida.
- POST /optimize-profile: recibe JSON con los campos del perfil y devuelve una versión optimizada para la plataforma.
- POST /generate-proposal: recibe datos de una oferta y genera una propuesta personalizada.

Archivos incluidos en este directorio
- server.js: servidor Express con endpoints y llamadas a OpenAI
- prompts.md: prompts base para las funciones
- .env.example: variables necesarias
- package.json: dependencias básicas

Siguientes pasos
1. Configura variables en .env y secretos en GitHub (OPENAI_API_KEY, FREELANCER_API_TOKEN, FREELANCER_WEBHOOK_SECRET)
2. Ajusta fetchConversation y sendReply para usar los endpoints reales de tu plataforma
3. Decide si aplicar cambios automáticamente o solo sugerir (recomendado: sugerir para evitar errores automáticos)
4. Despliega en un servicio que soporte webhooks (Cloud Run, Railway, Render, VPS)

Notas de seguridad
- No commit tus claves. Usa GitHub Secrets o un vault.
- Considera modo "sugerencia" (humano confirma) para evitar respuestas automáticas en negociaciones.
