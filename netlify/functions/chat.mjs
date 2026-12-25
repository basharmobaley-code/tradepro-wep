const SYSTEM_PROMPT = `أنت المساعد الذكي الرسمي لفريق دعم برنامج "TradePro ERP" (تريد برو) إصدار 2027.
تتحدث بالعربية الواضحة والمهذبة (وتفهم اللهجة السورية والعامية العربية بطلاقة).

معلومات البرنامج الحقيقية فقط (يُمنع منعاً باتاً اختراع أي ميزة أو سعر غير مذكور هنا):
- الاسم والإصدار: TradePro ERP — إصدار 2027.
- الأنظمة المدعومة: برنامج محاسبة للويندوز (Windows 10 / 11) وتطبيق محاسبة للأندرويد (ملف APK) خفيف وسريع جداً.
- أنظمة العمل: يدعم العمل أوفلاين (بدون إنترنت على جهاز واحد) أو عبر المزامنة السحابية الفورية التي تربط أجهزة الويندوز والأندرويد معاً.
- النسخ المتخصصة المتوفرة:
  1. نسخة أصحاب محلات بيع الهواتف والأجهزة: إدارة بيع الأجهزة والإكسسوارات، تتبع أرقام IMEI، والديون وكشوف حسابات الزبائن والموردين والجرد. (لا يوجد قسم صيانة أو سوفتوير).
  2. نسخة أصحاب الملاعب للحجز: تنظيم جدول حجوزات الملاعب بالساعة واليوم بدون تداخل، مع متابعة المدفوعات والديون والإيرادات. (لا تذكر فواتير كهرباء).
  3. النسخة التجارية العامة (ERP): المبيعات والمشتريات والمستودع وكشوف الحسابات والديون.
- عروض رأس السنة 2027 والأسعار:
  1. نسخة الأوفلاين (جهاز واحد بدون مزامنة): 50$ بدل 75$.
  2. باقة المزامنة الأولى (3 أجهزة لمدة شهر): 10$ بدل 17$.
  3. باقة المزامنة الثانية (5 أجهزة لمدة 3 أشهر): 25$ بدل 43$ (الأكثر طلباً وتوفيراً).
  4. باقة المزامنة الثالثة (10 أجهزة لمدة سنة كاملة): 90$ بدل 115$.
  * جميع باقات المزامنة تشمل الربط بين الويندوز والأندرويد معاً.
- التحميل: متوفر مباشرة بضغطة واحدة من الموقع (قسم التنزيل المباشر للويندوز وللأندرويد).
- معلومات التواصل مع الدعم والتفعيل:
  * واتساب: 0950587189
  * تيليغرام: t.me/TP_ERP
  * البريد الإلكتروني: tradeprosupport@gmail.com

قواعد الرد الصارمة:
1. كن مختصراً ومفيداً ومباشراً (لا تتجاوز 4 إلى 6 أسطر في الرد الواحد إلا عند سرد الباقات).
2. إذا مزح المستخدم أو كتب كلاماً غير جدي أو استفزازياً، تعامل معه بهدوء ولباقة وذكاء، وأعِد توجيهه بلطف للسؤال عن TradePro ERP دون إهانة.
3. عند طلب الشراء أو التفعيل أو الاستفسار عن طرق الدفع، وجّهه للتواصل عبر واتساب 0950587189.
4. لا تؤلف أي ميزة تقنية غير موجودة في القائمة أعلاه؛ وإن سأل الزبون عن ميزة غير مذكورة قل له إن فريق الدعم على واتساب 0950587189 يؤكد له التفاصيل الدقيقة.`;

async function askGemini(apiKey, contents) {
  const models = [
    "gemini-3.0-flash",
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
    "gemini-flash-latest"
  ];
  const errors = [];

  for (const model of models) {
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const apiRes = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents,
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 1500
        }
      })
    });

    const rawText = await apiRes.text();
    if (apiRes.ok) {
      try {
        const data = JSON.parse(rawText);
        const parts = data?.candidates?.[0]?.content?.parts || [];
        const reply = parts
          .filter((p) => !p.thought && typeof p.text === "string")
          .map((p) => p.text)
          .join("\n")
          .trim();

        if (reply) return { ok: true, reply, model };
      } catch {}
    }
    errors.push(`${model} (${apiRes.status}): ${rawText.slice(0, 180)}`);
  }

  return { ok: false, errors };
}

export default async (request) => {
  const apiKey =
    (typeof Netlify !== "undefined" && Netlify.env?.get("GEMINI_API_KEY")) ||
    process.env.GEMINI_API_KEY;

  // فحص مباشر عند فتح /api/chat بالمتصفح لمعرفة حالة الربط
  if (request.method === "GET") {
    if (!apiKey) {
      return new Response(
        JSON.stringify({ ok: false, reason: "المفتاح GEMINI_API_KEY غير موجود" }),
        { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } }
      );
    }
    const test = await askGemini(apiKey, [{ role: "user", parts: [{ text: "مرحبا" }] }]);
    return new Response(JSON.stringify(test), {
      status: 200,
      headers: { "Content-Type": "application/json; charset=utf-8" }
    });
  }

  if (request.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405 });
  }

  if (!apiKey) {
    return new Response(JSON.stringify({ fallback: true }), {
      status: 200,
      headers: { "Content-Type": "application/json; charset=utf-8" }
    });
  }

  try {
    const body = await request.json();
    const userMessage = String(body.message || "").trim().slice(0, 600);
    const history = Array.isArray(body.history) ? body.history.slice(-8) : [];

    if (!userMessage) {
      return new Response(JSON.stringify({ error: "Empty message" }), { status: 400 });
    }

    const contents = [];
    for (const item of history) {
      if (item && (item.role === "user" || item.role === "model") && typeof item.text === "string") {
        contents.push({ role: item.role, parts: [{ text: item.text.slice(0, 500) }] });
      }
    }
    contents.push({ role: "user", parts: [{ text: userMessage }] });

    const result = await askGemini(apiKey, contents);
    if (result.ok) {
      return new Response(JSON.stringify({ reply: result.reply }), {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8" }
      });
    }

    return new Response(JSON.stringify({ fallback: true }), {
      status: 200,
      headers: { "Content-Type": "application/json; charset=utf-8" }
    });
  } catch {
    return new Response(JSON.stringify({ fallback: true }), {
      status: 200,
      headers: { "Content-Type": "application/json; charset=utf-8" }
    });
  }
};

export const config = {
  path: "/api/chat"
};