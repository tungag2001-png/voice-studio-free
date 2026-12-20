# Voice Studio AI Gateway setup

GitHub Pages is static hosting and cannot keep an ElevenLabs API key secret. The optional AI mode therefore uses a separate Cloudflare Worker as a secure proxy.

## 1. Create the Worker
1. Sign in to Cloudflare and open Workers & Pages.
2. Create a Worker named `voice-studio-ai`.
3. Replace its starter code with the contents of `worker.js` from this package.
4. In Worker Settings → Variables and Secrets, add two **Secrets**:
   - `ELEVENLABS_API_KEY`: your ElevenLabs API key.
   - `VOICE_STUDIO_ACCESS_TOKEN`: create a long random password/token of your own (at least 32 characters).
   Do not put either secret in GitHub. The access token is entered into the app's password field; the ElevenLabs key stays only in Cloudflare.
5. Deploy the Worker and copy its `https://....workers.dev` URL.

## 2. Connect the website
1. Open https://tungag2001-png.github.io/voice-studio-free/ in Safari.
2. In “Giọng AI tự nhiên”, paste the Worker URL, your private access token, and a Voice ID you are permitted to use.
3. Enter text and tap “TẠO GIỌNG AI MP3”.

The website remembers only the Worker URL and Voice ID in this browser. The ElevenLabs key remains in the Worker secret store. Text is sent to Cloudflare Worker and then to ElevenLabs for synthesis.

## 3. Free plan and usage
ElevenLabs currently advertises 10,000 credits/month on its free plan. Free-tier use is non-commercial and requires attribution under ElevenLabs' terms. Do not use free-tier generated audio in monetized videos, paid client work, or ads unless your plan/license permits it. Confirm current terms and quota in your account.

## Notes
- The free iPhone voice mode remains available without this Worker.
- Flash v2.5 supports Vietnamese.
- The Worker only accepts requests from the GitHub Pages origin above. If you use a custom domain, update `ALLOWED_ORIGIN` in `worker.js`.
- The Worker checks a private access token in addition to the website origin. This is suitable for personal testing, not a public multi-user service; add Cloudflare rate limiting before distributing it widely.
