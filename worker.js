const ALLOWED_ORIGIN = "https://tungag2001-png.github.io";
const DEFAULT_VOICE_ID = "3VnrjnYrskPMDsapTr8X"; // Tung Dang — Vietnamese male, deep and warm.

function cors(origin) {
  return {
    "Access-Control-Allow-Origin": origin === ALLOWED_ORIGIN ? ALLOWED_ORIGIN : "null",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}

function json(data, status, headers) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...headers,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

function clamp01(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(1, Math.max(0, number)) : fallback;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = cors(origin);
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      if (origin !== ALLOWED_ORIGIN) return new Response(null, { status: 403, headers });
      return new Response(null, { status: 204, headers });
    }

    // Safe origin-less health probes for direct checks and monitoring.
    // Only expose whether secrets exist, never their values.
    if (url.pathname === "/health" && request.method === "GET" &&
        (origin === ALLOWED_ORIGIN || origin === "")) {
      return json({
        ok: true,
        service: "Voice Studio AI Gateway",
        apiKeyConfigured: Boolean(env.ELEVENLABS_API_KEY),
        accessTokenConfigured: Boolean(env.VOICE_STUDIO_ACCESS_TOKEN)
      }, 200, headers);
    }

    if (origin !== ALLOWED_ORIGIN) {
      return json({ error: "Origin không được phép." }, 403, headers);
    }

    if (url.pathname !== "/tts" && url.pathname !== "/voices" && url.pathname !== "/usage") {
      return json({ error: "Không tìm thấy endpoint." }, 404, headers);
    }

    const expectedToken = env.VOICE_STUDIO_ACCESS_TOKEN;
    const authHeader = request.headers.get("Authorization") || "";
    if (!expectedToken || authHeader !== "Bearer " + expectedToken) {
      return json({ error: "Mã truy cập không đúng hoặc Worker chưa có Secret VOICE_STUDIO_ACCESS_TOKEN." }, 401, headers);
    }

    if (!env.ELEVENLABS_API_KEY) {
      return json({ error: "Worker chưa có Secret ELEVENLABS_API_KEY." }, 503, headers);
    }

    if (url.pathname === "/voices") {
      if (request.method !== "GET") return json({ error: "Phương thức không được hỗ trợ." }, 405, headers);
      const voiceUrl = new URL("https://api.elevenlabs.io/v2/voices");
      voiceUrl.searchParams.set("page_size", "100");
      voiceUrl.searchParams.set("language", "vi");
      voiceUrl.searchParams.set("sort", "name");
      voiceUrl.searchParams.set("sort_direction", "asc");
      voiceUrl.searchParams.set("include_total_count", "false");

      try {
        const response = await fetch(voiceUrl, {
          headers: { "xi-api-key": env.ELEVENLABS_API_KEY, "Accept": "application/json" }
        });
        if (!response.ok) {
          const detail = (await response.text()).slice(0, 800);
          const message = response.status === 429
            ? "ElevenLabs đang giới hạn yêu cầu hoặc đã hết hạn mức. Hãy kiểm tra tài khoản."
            : "Không tải được danh sách giọng từ ElevenLabs (HTTP " + response.status + "): " + detail;
          return json({ error: message }, response.status === 429 ? 429 : 502, headers);
        }
        const data = await response.json();
        const voices = Array.isArray(data.voices) ? data.voices : [];
        return json({
          voices: voices.map(voice => ({
            voice_id: voice.voice_id,
            name: voice.name || "Giọng không tên",
            category: voice.category || "",
            labels: voice.labels || {},
            description: voice.description || "",
            preview_url: voice.preview_url || ""
          })).filter(voice => typeof voice.voice_id === "string" && voice.voice_id.length > 0),
          has_more: Boolean(data.has_more)
        }, 200, headers);
      } catch (error) {
        return json({ error: "Lỗi kết nối ElevenLabs khi tải danh sách giọng: " + String(error?.message || error) }, 502, headers);
      }
    }
    if (url.pathname === "/usage") {
      if (request.method !== "GET") return json({ error: "Phương thức không được hỗ trợ." }, 405, headers);
      try {
        const response = await fetch("https://api.elevenlabs.io/v1/user/subscription", {
          headers: { "xi-api-key": env.ELEVENLABS_API_KEY, "Accept": "application/json" }
        });
        if (!response.ok) {
          const detail = (await response.text()).slice(0, 800);
          return json({ error: "Không đọc được hạn mức ElevenLabs (HTTP " + response.status + "): " + detail }, 502, headers);
        }
        const data = await response.json();
        const used = Number.isFinite(Number(data.character_count)) ? Number(data.character_count) : null;
        const limit = Number.isFinite(Number(data.character_limit)) ? Number(data.character_limit) : null;
        return json({
          tier: data.tier || "unknown",
          status: data.status || "unknown",
          character_count: used,
          character_limit: limit,
          remaining_characters: used !== null && limit !== null ? Math.max(0, limit - used) : null,
          next_reset_unix: data.next_character_count_reset_unix || null,
          max_credit_limit_extension: data.max_credit_limit_extension ?? null,
          can_extend_character_limit: Boolean(data.can_extend_character_limit)
        }, 200, headers);
      } catch (error) {
        return json({ error: "Lỗi kết nối khi kiểm tra hạn mức ElevenLabs: " + String(error?.message || error) }, 502, headers);
      }
    }


    if (request.method !== "POST") return json({ error: "Phương thức không được hỗ trợ." }, 405, headers);
    if (!(request.headers.get("Content-Type") || "").toLowerCase().includes("application/json")) {
      return json({ error: "Content-Type phải là application/json." }, 415, headers);
    }
    const declaredLength = Number(request.headers.get("Content-Length") || 0);
    if (declaredLength > 150000) return json({ error: "Yêu cầu quá lớn." }, 413, headers);

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "Nội dung JSON không hợp lệ." }, 400, headers);
    }

    const text = typeof body.text === "string" ? body.text.trim() : "";
    const requestedVoiceId = typeof body.voice_id === "string" ? body.voice_id.trim() : "";
    const voiceId = requestedVoiceId || DEFAULT_VOICE_ID;
    if (!text || text.length > 30000) {
      return json({ error: "Văn bản trống hoặc vượt quá giới hạn 30.000 ký tự." }, 400, headers);
    }
    if (!/^[a-zA-Z0-9_-]{5,80}$/.test(voiceId)) {
      return json({ error: "Voice ID không hợp lệ." }, 400, headers);
    }

    const requestedModel = body.model_id;
    const modelId = ["eleven_v4", "eleven_v3", "eleven_flash_v2_5"].includes(requestedModel)
      ? requestedModel
      : "eleven_v4";
    const narrationStyle = body.narration_style === "serious_documentary" ? "serious_documentary" : "natural";
    if (modelId === "eleven_v3" && text.length > 2850) {
      return json({ error: "Eleven v3 phù hợp đoạn ngắn và giới hạn 2.850 ký tự trong Voice Studio. Hãy chia nhỏ văn bản hoặc chọn Eleven v4 / Flash v2.5." }, 400, headers);
    }

    const settings = body.voice_settings || {};
    // Generic voice direction only; never imitate a specific real speaker.
    const ttsText = narrationStyle === "serious_documentary" && modelId === "eleven_v4"
      ? "[low, grounded, steady serious documentary narration] [slowly] " + text
      : narrationStyle === "serious_documentary" && modelId === "eleven_v3"
        ? "[Low, steady, serious documentary narration. Deliberate pacing, precise emphasis, restrained urgency.] " + text
        : text;
    const voiceSettings = {
      stability: clamp01(settings.stability, 0.62),
      similarity_boost: 0.85
    };
    // Style and speaker boost are used on v2/v3; v4 only accepts stability and similarity_boost.
    if (modelId !== "eleven_v4") {
      voiceSettings.style = clamp01(settings.style, 0.05);
      voiceSettings.use_speaker_boost = true;
    }
    // Flash v2.5 supports a speed multiplier. v3/v4 do not.
    if (modelId === "eleven_flash_v2_5") {
      voiceSettings.speed = Math.min(1.2, Math.max(0.7, Number.isFinite(Number(settings.speed)) ? Number(settings.speed) : 0.93));
    }
    const payload = {
      text: ttsText,
      model_id: modelId,
      language_code: "vi",
      voice_settings: voiceSettings
    };

    try {
      const api = await fetch(
        "https://api.elevenlabs.io/v1/text-to-speech/" + encodeURIComponent(voiceId) + "?output_format=mp3_44100_128",
        {
          method: "POST",
          headers: {
            "xi-api-key": env.ELEVENLABS_API_KEY,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg"
          },
          body: JSON.stringify(payload)
        }
      );

      if (!api.ok) {
        const detail = (await api.text()).slice(0, 1000);
        let message = "ElevenLabs trả lỗi HTTP " + api.status + ": " + detail;
        if (api.status === 429) message = "Bạn đã chạm giới hạn tốc độ hoặc hạn mức ElevenLabs. Hãy kiểm tra số credits còn lại.";
        if (api.status === 401 || api.status === 403) message = "API key ElevenLabs không hợp lệ hoặc tài khoản không có quyền dùng giọng này.";
        return json({ error: message }, api.status === 429 ? 429 : 502, headers);
      }

      return new Response(api.body, {
        status: 200,
        headers: {
          ...headers,
          "Content-Type": "audio/mpeg",
          "Cache-Control": "no-store",
          "Content-Disposition": 'attachment; filename="voice-studio-ai.mp3"'
        }
      });
    } catch (error) {
      return json({ error: "Không kết nối được ElevenLabs: " + String(error?.message || error) }, 502, headers);
    }
  }
};
