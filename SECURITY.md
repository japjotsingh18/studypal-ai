# Security and privacy

## Published frontend

StudyPal AI is a static site. It has no shared API credentials or application database.

- Personal OpenRouter keys are held in a JavaScript closure for the current tab. Keys are not written to browser storage, cookies, URLs, or source code. The password field is cleared when settings close. Refresh and Disconnect remove the in-memory credential.
- Chat requests go only to `https://openrouter.ai/api/v1/chat/completions`. OpenRouter and the selected providers process the conversation under their own policies. Keys are validated by the first request, rather than by the Connect button.
- Conversation content is kept in memory and cleared on refresh or Disconnect. Clear chat removes the conversation without disconnecting the key.
- Task descriptions, focus sessions, timer progress, and game best scores are saved in local storage on the current browser. They are not uploaded by StudyPal. Do not use a shared browser for private study notes.
- User and AI content is rendered as text, never interpreted as HTML. The content security policy restricts scripts and styles to the same origin and connections to the same origin and OpenRouter. The published frontend includes no third-party scripts, fonts, analytics, or advertising.
- A personal browser key is accessible to the browser environment while connected. Use a dedicated key with a low spending limit, disconnect on shared devices, and revoke the key in OpenRouter if compromised. The app does not claim to protect secrets against a compromised browser or device.
- AI responses may be wrong. Review answers and avoid sending sensitive personal information.

## Legacy backend

The previous Flask implementation is retained for reference and is not used by the published frontend. Its origin checks are not production authentication, its SQLite history is not separated by user, and its process-local rate limiting is not suitable for distributed deployment. Review authentication, authorization, user isolation, HTTPS, error handling, and rate limiting before hosting it. Startup and response debugging no longer print API credentials or provider responses.

Never commit `.env` files or real keys. Report suspected problems privately to the repository owner, without including credentials in public issues.
