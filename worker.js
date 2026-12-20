const ALLOWED_ORIGIN = "https://tungag2001-png.github.io";
function cors(origin) {
  return {
    "Access-Control-Allow-Origin": origin === ALLOWED_ORIGIN ? ALLOWED_ORIGIN : "null",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = cors(origin);
    headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization";
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    const url = new URL(request.url);
    if (origin !== ALLOWED_ORIGIN) return new Response(JSON.stringify({error:"Origin không được phép"}), {status:403,headers:{...headers,"Content-Type":"application/json"}});
    if (url.pathname !== "/tts" || request.method !== "POST") return new Response("Not found", {status:404,headers});
    const auth = request.headers.get("Authorization") || "";
    if (!env.VOICE_STUDIO_ACCESS_TOKEN || auth !== "Bearer " + env.VOICE_STUDIO_ACCESS_TOKEN) return new Response(JSON.stringify({error:"Mã truy cập không đúng"}), {status:401,headers:{...headers,"Content-Type":"application/json"}});
    if (!env.ELEVENLABS_API_KEY) return new Response(JSON.stringify({error:"Worker chưa được cấu hình ELEVENLABS_API_KEY"}), {status:503,headers:{...headers,"Content-Type":"application/json"}});
    let body;
    try { body = await request.json(); } catch { return new Response(JSON.stringify({error:"JSON không hợp lệ"}), {status:400,headers:{...headers,"Content-Type":"application/json"}}); }
    const text = typeof body.text === "string" ? body.text.trim() : "";
    const voiceId = typeof body.voice_id === "string" ? body.voice_id.trim() : "";
    if (!text || text.length > 30000 || !/^[a-zA-Z0-9_-]{5,80}$/.test(voiceId)) return new Response(JSON.stringify({error:"Văn bản trống/quá dài hoặc Voice ID không hợp lệ"}), {status:400,headers:{...headers,"Content-Type":"application/json"}});
    const settings = body.voice_settings || {};
    const payload = {
      text, model_id: "eleven_flash_v2_5", language_code: "vi",
      voice_settings: {
        stability: Math.min(1,Math.max(0,Number(settings.stability ?? 0.45))),
        similarity_boost: 0.8,
        style: Math.min(1,Math.max(0,Number(settings.style ?? 0.35))),
        use_speaker_boost: true
      }
    };
    const api = await fetch("https://api.elevenlabs.io/v1/text-to-speech/"+encodeURIComponent(voiceId)+"?output_format=mp3_44100_128", {
      method:"POST",
      headers:{"xi-api-key":env.ELEVENLABS_API_KEY,"Content-Type":"application/json","Accept":"audio/mpeg"},
      body:JSON.stringify(payload)
    });
    if (!api.ok) {
      const detail = (await api.text()).slice(0,1200);
      return new Response(JSON.stringify({error:"ElevenLabs "+api.status+": "+detail}), {status:api.status,headers:{...headers,"Content-Type":"application/json"}});
    }
    return new Response(api.body,{status:200,headers:{...headers,"Content-Type":"audio/mpeg","Cache-Control":"no-store","Content-Disposition":"attachment; filename=voice-studio-ai.mp3"}});
  }
};