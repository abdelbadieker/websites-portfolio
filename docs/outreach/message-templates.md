# WhatsApp message templates (Arabic)

Copy-ready messages for each step of the [customer journey](./customer-journey.md). Each template has a **Modern Standard Arabic** version (warm, polite plural «كم») and, where useful, a light **Darja** variant marked «دارجة».

> **Before sending any template**
> 1. Replace every `{{variable}}`. Delete a line rather than leave a placeholder or guess a fact.
> 2. Every fact must be true and visible on the lead's public page or listing.
> 3. Never add prices (unless official, see 5.1), discounts, deadlines, "free" (especially for domains), guarantees, results, rankings or client names.
> 4. At most one emoji per message. No links in the first message.
> 5. If the person has refused or opted out, send **only** the closing template (5.8), then nothing else, ever.
> 6. Examples such as «مطعم النخيل» or «حمزة» are invented placeholders, not real leads.

## Variables

| Variable | Meaning | Example (invented) |
|---|---|---|
| `{{business_name}}` | Name as written on their page or listing | مطعم النخيل |
| `{{contact_name}}` | First name, **only** if they introduced themselves. Otherwise remove it | حمزة |
| `{{sender_name}}` | First name of the team member sending | (your name) |
| `{{sender_role}}` | «مصمم مواقع» or «مصممة مواقع» | مصمم مواقع |
| `{{agency_name}}` | Agency brand name | (agency) |
| `{{observation}}` | One true, specific fact from their public page | اطلعت على صفحة مطعمكم على خرائط Google |
| `{{product_type}}` | What they sell | ملابس نسائية |
| `{{specialty}}` | Professional field | التصوير الفوتوغرافي |
| `{{city}}` | City or area | وهران |
| `{{platform}}` | Where we saw them | إنستغرام / فيسبوك / خرائط Google |
| `{{benefit}}` | One-phrase benefit matching the niche | يطلبوا وحدهم / يحجزوا موعدهم |
| `{{portfolio_url}}` | Attribution link for this lead (see [integration-spec.md](./integration-spec.md#9-attribution-links)) | `https://<site>/?ref=…&utm_source=whatsapp&utm_medium=outreach&utm_campaign=…` |
| `{{slot_1}}`, `{{slot_2}}` | Two proposed call times | الأحد على 10 صباحاً |
| `{{day}}` | A check-in day the lead agreed to | الثلاثاء |
| `{{project_title}}` | Project shown on the website (website CTAs only) | (project name) |
| `{{ref}}` | Attribution code (website CTAs only, optional) | r7k2m9qx |

---

## 1. First-touch messages (step 1)

Target length is 30 to 45 words. Structure: greeting + who → true observation → benefit → easy question → opt-out.
The leadgen `lead-copywriter` personalises these. The current leadgen focus (clothing, shoe and bag shops) uses **1.2**.

### 1.1 Restaurant, café, pâtisserie

**فصحى**
```
السلام عليكم {{business_name}}،
معكم {{sender_name}} من {{agency_name}}، {{sender_role}}.
{{observation}}
موقع لمطعمكم يعرض قائمة الطعام وموقعكم على الخريطة، ويستقبل الطلبات والحجوزات عبر واتساب.
هل تودّون أن أريكم مثالاً؟
إن لم يهمّكم الأمر، أخبروني ولن أراسلكم مجدداً 🙏
```
`{{observation}}` example: «اطلعت على صفحة مطعمكم على خرائط Google وتقييمات زبائنكم.»

**دارجة**
```
السلام عليكم {{business_name}}، معاك {{sender_name}}، {{sender_role}}.
{{observation}}
موقع للمطعم فيه المنيو والبلاصة في الخريطة، والزبون يكوموندي ولا يحجز ديريكت في واتساب.
تحب نوريك مثال؟
إذا ما يهمكش، قولي برك 🙏
```

### 1.2 E-commerce and shops (Instagram sellers, boutiques)

**فصحى**
```
السلام عليكم {{business_name}}،
معكم {{sender_name}} من {{agency_name}}، {{sender_role}}.
لاحظت أنكم تبيعون {{product_type}} على {{platform}} وتستقبلون الطلبات في الرسائل.
متجر إلكتروني باسمكم يرى فيه الزبون السعر والمقاسات والألوان، ويطلب وحده مع الدفع عند الاستلام.
هل أرسل لكم مثالاً؟
إن لم يهمّكم الأمر، أخبروني ولن أراسلكم مجدداً 🙏
```

**دارجة**
```
السلام عليكم {{business_name}}، معاك {{sender_name}}، {{sender_role}}.
شفت بلي تبيعو {{product_type}} والكوموند في الـDM.
متجر باسمكم، الزبونة تشوف السومة والمقاسات والألوان وتكوموندي وحدها، والطلبات كامل في بلاصة وحدة.
نبعثلك مثال؟
إذا ما يهمكش، قولي برك 🙏
```

### 1.3 Services and professionals (photographer, architect, decorator, events)

**فصحى**
```
السلام عليكم {{business_name}}،
معكم {{sender_name}} من {{agency_name}}، {{sender_role}}.
اطلعت على أعمالكم في {{specialty}} على {{platform}}.
موقع احترافي باسمكم يجمع أعمالكم وخدماتكم في مكان واحد، ويسهّل على العملاء طلب موعد أو عرض سعر.
هل يهمّكم أن أريكم مثالاً؟
إن لم يهمّكم الأمر، أخبروني ولن أراسلكم مجدداً 🙏
```

**دارجة**
```
السلام عليكم {{business_name}}، معاك {{sender_name}}، {{sender_role}}.
شفت خدمتكم في {{specialty}} على {{platform}}.
موقع باسمكم يجمع الأعمال والخدمات، والكليان يطلب موعد ولا devis بسهولة.
تحب نوريك مثال؟
إذا ما يهمكش، قولي برك 🙏
```
Regulated professions (medical, legal): drop the promotional angle and keep it to "an informational site with your services, hours and contact".

### 1.4 Real estate agency

**فصحى**
```
السلام عليكم {{business_name}}،
معكم {{sender_name}} من {{agency_name}}، {{sender_role}}.
لاحظت أنكم تنشرون عروضاً عقارية في {{city}} على {{platform}}.
موقع لوكالتكم يعرض العقارات بالصور مع بحث حسب المدينة والنوع، ويصلكم كل طلب على واتساب.
هل أرسل لكم مثالاً؟
إن لم يهمّكم الأمر، أخبروني ولن أراسلكم مجدداً 🙏
```

**دارجة**
```
السلام عليكم {{business_name}}، معاكم {{sender_name}}، {{sender_role}}.
شفت بلي تنشرو عروض بيع وكراء في {{city}}.
موقع للوكالة فيه كامل العقارات بالتصاور، الزبون يختار المدينة والنوع، وكل طلب يوصلكم في واتساب.
نبعثلكم مثال؟
إذا ما يهمكمش، قولولي برك 🙏
```

### 1.5 Beauty and salon

**فصحى**
```
السلام عليكم {{business_name}}،
معكم {{sender_name}} من {{agency_name}}، {{sender_role}}.
اطلعت على صور أعمالكم الأخيرة على {{platform}}.
موقع خاص بالصالون يعرض خدماتكم وصور أعمالكم، وتحجز الزبونة موعدها بسهولة عبر واتساب.
هل تودّون أن أريكم مثالاً؟
إن لم يهمّكم الأمر، أخبروني ولن أراسلكم مجدداً 🙏
```

**دارجة**
```
السلام عليكم {{business_name}}، معاكم {{sender_name}}، {{sender_role}}.
شفت التصاور تاع خدمتكم في {{platform}}.
موقع للصالون فيه الخدمات والتصاور، والزبونة تحجز الموعد تاعها ساهل في واتساب.
تحبو نوريكم مثال؟
إذا ما يهمكمش، قولولي برك 🙏
```

---

## 2. Voice-note companion texts (step 2)

Send only after a non-refusal reply. The voice script outline is in [customer-journey.md](./customer-journey.md#step-2-pre-recorded-general-voice-message).

**Before the audio**
```
شكراً على ردّكم 🙏 أرسل لكم رسالة صوتية قصيرة (حوالي دقيقة) أشرح فيها ما نقدمه.
```
دارجة: `يعطيك الصحة على الرد 🙏 راني نبعثلك فوكال قصير (دقيقة تقريباً) نشرحلك فيه واش نديرو.`

**After the audio (text summary)**
```
باختصار لمن يفضّل القراءة:
• هوية بصرية: شعار، ألوان، وتصاميم لصفحاتكم
• موقع مخصص لنشاطكم: تعريفي، قائمة طعام، متجر، أو حجز مواعيد
• حجز اسم النطاق (‎.com أو ‎.dz) وإعداده
• تعديلات وفق ملاحظاتكم قبل الإطلاق
```

---

## 3. Portfolio-link message (step 3)

`{{portfolio_url}}` is the per-lead attribution link: `[PORTFOLIO URL]?ref=<lead_ref>&utm_source=whatsapp&utm_medium=outreach&utm_campaign=<campaign>`.

**فصحى**
```
هذا رابط أعمالنا 👇
{{portfolio_url}}
اطّلعوا عليه، ثم أخبروني: ما الذي يحتاجه {{business_name}} أكثر: موقع، هوية بصرية، أو الاثنان؟
```

**دارجة**
```
هاذي الخدمة تاعنا 👇
{{portfolio_url}}
شوفو، وقولولي واش يحتاج {{business_name}} أكثر: موقع، هوية (لوغو وألوان)، ولا الزوج؟
```

---

## 4. Follow-ups

| Lead type | Allowed follow-ups |
|---|---|
| **Cold** (never replied to step 1) | **One only**, on day 3 (4.1). Then stop for good. This matches the leadgen guide. |
| **Warm** (replied, then went quiet) | Day 3 (4.2), day 7 (4.3), final at about day 14 (4.4), counted from our last unanswered message |

### 4.1 Cold, day 3 (15 to 25 words)

**فصحى**
```
السلام عليكم، أردت فقط التأكد من وصول رسالتي 🙂 موقع باسم {{business_name}} يتيح لزبائنكم {{benefit}} دون انتظار ردّكم. هل يهمّكم؟
```
`{{benefit}}` examples: «الطلب وحدهم» · «حجز موعدهم» · «رؤية قائمة الطعام».

**دارجة**
```
السلام عليكم، غير نتأكد وصلتك رسالتي 🙂 موقع باسم {{business_name}} يخلي الزبون {{benefit}} بلا ما يستنى ردك. يهمك؟
```

### 4.2 Warm, day 3
```
السلام عليكم {{contact_name}}، هل سنحت لكم فرصة الاطلاع على الأعمال؟ إن كان لديكم أي سؤال، يسعدني أن أجيبكم هنا أو في مكالمة قصيرة.
```

### 4.3 Warm, day 7
```
السلام عليكم، لا أريد أن أثقل عليكم 🙂 إن لم يكن الوقت مناسباً الآن، أخبروني متى يناسبكم وسأتواصل معكم حينها.
```

### 4.4 Warm, final (about day 14)
**فصحى**
```
السلام عليكم {{contact_name}}، هذه آخر رسالة مني حتى لا أزعجكم. إن احتجتم يوماً موقعاً أو هوية بصرية لـ{{business_name}}، راسلوني هنا في أي وقت. بالتوفيق 🙏
```
**دارجة**
```
السلام عليكم، هاذي آخر رسالة باش ما نقلقكش. كي تحتاج موقع ولا لوغو لـ{{business_name}}، راني هنا. ربي يوفقك 🙏
```
After the final message, set the inbox status to `lost` (reason: no reply) and send nothing more.

---

## 5. Reply templates

### 5.1 Price question («شحال؟», «كم السعر؟»)
**فصحى**
```
سؤال في محلّه 🙂 السعر يتحدد حسب ما يحتاجه نشاطكم بالضبط، ولا أحب أن أعطيكم رقماً غير دقيق. أجيبوني عن 3 أسئلة وأرسل لكم عرض سعر مكتوباً وواضحاً:
1. أي نوع من المواقع: تعريفي، متجر، أو حجز مواعيد؟
2. هل لديكم شعار؟
3. هل لديكم اسم نطاق (دومين)؟
```
**دارجة**
```
سؤال في بلاصتو 🙂 السومة تتبدل على حساب واش يحتاج النشاط تاعك، وما نحبش نعطيك رقم ماشي دقيق. جاوبني على 3 أسئلة ونبعثلك devis واضح:
1) واش من موقع: تعريفي، متجر، ولا حجز؟
2) عندك لوغو؟
3) عندك دومين؟
```
Optional extra line, **only if the agency has published an official price list**: `باقاتنا تبدأ من {{official_starting_price}}، والسعر النهائي يكون في العرض المكتوب.` Without an official list, never give a number.

### 5.2 «أرسل لي التفاصيل»
```
بكل سرور. باختصار:
• هوية بصرية (شعار، ألوان، تصاميم)
• موقع مخصص: تعريفي، متجر، أو حجز مواعيد
• حجز اسم النطاق وإعداده
• تعديلات وفق ملاحظاتكم قبل الإطلاق
أعمالنا هنا: {{portfolio_url}}
ما هو نشاطكم بالضبط، وما الذي تودّون أن يقوم به الموقع؟
```

### 5.3 «شكون نتا؟», «من أنتم؟»
```
معكم {{sender_name}} من {{agency_name}}، نصمم مواقع وهويات بصرية للمحلات والمشاريع. أعمالنا هنا: {{portfolio_url}}
```

### 5.4 «من وين جبت رقمي؟» (be transparent)
```
رقمكم ظاهر في صفحتكم العامة على {{platform}}، ولهذا راسلتكم بخصوص نشاطكم. إن لم ترغبوا في التواصل، أخبروني ولن أراسلكم مجدداً.
```

### 5.5 «عندي صفحة فيسبوك تكفي»
```
صحيح، صفحة فيسبوك مفيدة جداً للتواصل مع زبائنكم 👍 الموقع لا يعوّضها بل يكمّلها: هو ملك لكم ولا يتأثر بتغيّر الخوارزميات أو مشاكل الحساب، ويمكن أن يظهر في بحث Google باسم نشاطكم، ويعرض منتجاتكم أو قائمتكم بشكل منظّم، ونضع رابطه في صفحتكم. هل تحبون أن أريكم مثالاً؟
```

### 5.6 Trust («كيفاش نثق فيكم؟»)
```
سؤال طبيعي 👍 يمكنكم الاطلاع على أعمالنا هنا: {{portfolio_url}}. قبل أي بداية نرسل لكم عرضاً مكتوباً بكل التفاصيل، ونريكم التصميم قبل الإطلاق. وإن أردتم، نتحدث في مكالمة قصيرة لتطرحوا كل أسئلتكم.
```
Keep the process sentences only if they describe how the agency really works.

### 5.7 Time, or «نفكر ونرجع لك»
**No time**
```
مفهوم، ولهذا نتكفّل نحن بأغلب العمل. نحتاج منكم فقط مكالمة قصيرة وبعض الصور والمعلومات عن نشاطكم. متى يناسبكم أن نتحدث؟
```
**Thinking about it**
```
تمام، خذوا وقتكم 🙂 هل يناسبكم أن أطمئن عليكم يوم {{day}}؟
```
Follow up only on the agreed day, and only once.

### 5.8 Not interested → polite close and opt-out confirmation
**فصحى**
```
شكراً على ردّكم، وأعتذر عن الإزعاج. لن نراسلكم مرة أخرى. بالتوفيق في عملكم 🙏
```
**دارجة**
```
سمحلي على الإزعاج، ما نزيدش نبعثلك. ربي يوفقك 🙏
```
**Then, the same day:** record the opt-out (leadgen `Do not contact`, inbox `lost` + do-not-contact). No follow-ups, no voice note, no link. If they did not reply at all, send nothing.

### 5.9 Already has a designer or agency
```
ممتاز، بالتوفيق معه 👍 إن احتجتم يوماً خدمة أخرى، أنا هنا. ولن أراسلكم مجدداً إلا إذا طلبتم.
```
Mark the lead `lost` (reason: has a provider). No further outreach.

### 5.10 Request to delete their data
Send **only after** the data has actually been deleted (see [compliance.md](./compliance.md#5-data-subject-requests)):
```
تم. حذفنا بياناتكم من قائمتنا، واحتفظنا برقمكم فقط في قائمة «عدم التواصل» حتى لا تصلكم أي رسالة منا مستقبلاً.
```

### 5.11 Move to a call
```
الأفضل أن نتحدث 10 دقائق لأفهم نشاطكم جيداً. هل يناسبكم {{slot_1}} أو {{slot_2}}؟ مكالمة عادية أو عبر واتساب، كما تفضّلون.
```
**Recap after the call**
```
شكراً على وقتكم 🙏 كما اتفقنا:
• الاحتياج: {{needs_summary}}
• المقترح: {{services}}
• الخطوة القادمة: {{next_step}} ({{date}})
```

---

## 6. Website prefilled WhatsApp messages

Written from the **visitor's** point of view. The visitor sees the text and chooses to send it, so these conversations are user-initiated.

| CTA location | Prefilled message |
|---|---|
| Floating button | السلام عليكم، لديّ استفسار حول خدماتكم. |
| Hero CTA | السلام عليكم، اطلعت على أعمالكم وأرغب في الحصول على موقع إلكتروني لنشاطي التجاري. |
| After projects | السلام عليكم، أعجبتني المشاريع المعروضة في موقعكم، وأرغب في مشروع مماثل لنشاطي التجاري. |
| Project detail (optional) | السلام عليكم، اطلعت على مشروع «{{project_title}}» وأرغب في موقع مشابه لنشاطي. |
| Final CTA | السلام عليكم، أرغب في بدء مشروعي معكم. متى يمكننا التحدث؟ |
| Service: visual identity | السلام عليكم، أرغب في تصميم هوية بصرية (شعار وألوان) لنشاطي التجاري. |
| Service: domain | السلام عليكم، أرغب في حجز اسم نطاق (دومين) لنشاطي التجاري وأودّ معرفة الخطوات. |
| Service: website | السلام عليكم، أرغب في موقع إلكتروني مخصص لنشاطي التجاري. |
| Service: online store (optional) | السلام عليكم، أرغب في متجر إلكتروني لبيع منتجاتي. |

**Optional suffixes** (add on a new line):
- Prompt the visitor to describe the business: `نشاطي: ` (the visitor completes it before sending).
- Attribution, only when the visit carried a valid `ref`: `المرجع: {{ref}}`. The team copies it into the inbox lead, which lets a WhatsApp conversation be matched to an outreach campaign.

**Implementation notes (for the web team)**
- Link format: `https://wa.me/<digits>?text=<encodeURIComponent(message)>`. `<digits>` is the admin-settings number in international format **without** `+`, spaces or leading zeros (for example `2135XXXXXXXX`).
- If no WhatsApp number is configured in admin settings, hide the WhatsApp CTAs (or fall back to the contact form). Never render a broken link.
- Keep the messages as editable defaults (admin settings or i18n file), not hard-coded strings scattered across components.
- Open in a new tab with `rel="noopener noreferrer"`.
- Never put a visitor's personal data in the URL.

---

## 7. Pre-send checklist

- [ ] All `{{variables}}` replaced. No invented facts.
- [ ] Sender identified (name + role + agency).
- [ ] No price, discount, deadline, "free", guarantee, result, ranking or client name.
- [ ] First message: no link, opt-out line present, 30 to 45 words.
- [ ] Lead is not `Do not contact` and has not refused before.
- [ ] Within active hours (Sunday to Thursday, 09:00 to 18:00; avoid Friday prayer and iftar time in Ramadan).
- [ ] Inbox status updated after the exchange.

**Words and phrases to avoid:** مجاني · مضمون · الأرخص · الأفضل في الجزائر · نضاعف مبيعاتك · عرض لفترة محدودة · آخر فرصة · ذكاء اصطناعي / رسالة آلية.
