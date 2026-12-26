export default async (request, context) => {
  if (request.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405, headers: { "content-type": "application/json" }
    });
  }

  try {
    const body = await request.json();
    const question = String(body.question || "").trim();
    if (!question || question.length > 1500) {
      return new Response(JSON.stringify({ error: "Please enter a question (up to 1,500 characters)." }), {
        status: 400, headers: { "content-type": "application/json" }
      });
    }

    const key = Netlify.env.get("GEMINI_API_KEY");
    if (!key) {
      return new Response(JSON.stringify({ error: "AI service is not configured." }), {
        status: 500, headers: { "content-type": "application/json" }
      });
    }

    const prompt = `You are ASLI, an informational assistant about medicines and travelling with medicines to the United Arab Emirates.
Answer the user's question in clear, simple English. Be cautious and never diagnose, prescribe, recommend starting/stopping/changing a medicine, or claim that a medicine is genuine or safe.
IMPORTANT LIMITATIONS:
- You do NOT have live access to the UAE medicine registration directory, current recalls, official alerts, batch databases, pharmacy records, or the user's medicine pack.
- Never say that you searched or checked those databases, and never invent a registration status, recall, batch result, expiry date, approval, permit requirement, dosage, or legal limit.
- If the answer depends on a current official decision or a specific medicine, say it must be confirmed with the official UAE authority or a pharmacist. Ask for active ingredient and exact product details if needed.
- Explain that an expiry date must be read from the actual package; the AI cannot verify it from a medicine name.
- For emergencies, advise calling 998 in the UAE.
- Include brief next steps and relevant official links from this list when useful:
  1. UAE Emirates Drug Establishment (EDE): https://www.ede.gov.ae/en
  2. EDE Drug Directory: https://services.ede.gov.ae/drugdirectory?lang=en-US
  3. UAE controlled medicines and travel information: https://u.ae/en/information-and-services/health-and-fitness/drugs-and-controlled-medicines
  4. EDE legislation and circulars: https://www.ede.gov.ae/en/legislations
Return ONLY valid JSON with this exact shape:
{"answer":"...","sources":[{"title":"...","url":"https://..."}]}
User question: ${question}`;

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(key),
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, responseMimeType: "application/json" }
        })
      }
    );

    const data = await response.json();
    if (!response.ok) {
      return new Response(JSON.stringify({ error: "The AI provider could not answer right now." }), {
        status: 502, headers: { "content-type": "application/json" }
      });
    }

    const raw = data.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "";
    let parsed;
    try { parsed = JSON.parse(raw); }
    catch { throw new Error("Invalid AI response"); }

    const answer = String(parsed.answer || "Please check with an official UAE source or pharmacist.");
    const allowed = new Set([
      "https://www.ede.gov.ae/en",
      "https://services.ede.gov.ae/drugdirectory?lang=en-US",
      "https://u.ae/en/information-and-services/health-and-fitness/drugs-and-controlled-medicines",
      "https://www.ede.gov.ae/en/legislations"
    ]);
    const sources = Array.isArray(parsed.sources)
      ? parsed.sources.filter(x => allowed.has(x.url)).map(x => ({
          title: String(x.title || "Official UAE source"),
          url: x.url
        }))
      : [];

    return new Response(JSON.stringify({ answer, sources }), {
      status: 200, headers: { "content-type": "application/json; charset=utf-8" }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: "Sorry, ASLI could not answer just now. Please try again or check the official UAE sources." }), {
      status: 500, headers: { "content-type": "application/json; charset=utf-8" }
    });
  }
};
