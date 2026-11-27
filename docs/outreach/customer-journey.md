# Customer journey: WhatsApp outreach to signed client

How a business owner moves from the first WhatsApp message to a signed project, and who does what at each step.

| Related doc | Use it for |
|---|---|
| [message-templates.md](./message-templates.md) | Exact Arabic wording for every message mentioned here |
| [integration-spec.md](./integration-spec.md) | How the leadgen pipeline and the platform's lead inbox exchange data |
| [compliance.md](./compliance.md) | Consent, opt-out, pacing and data-protection rules. **Read it before scaling outreach.** |

> **Ground rules (apply at every step)**
> - A person sends every message. **The platform never sends WhatsApp messages automatically.**
> - Every claim must be true. Never invent prices, discounts, deadlines, results or client names, and never promise a free domain.
> - An opt-out is final. «لا شكرا», «ما يهمنيش», «stop», blocking or any clear refusal ends contact on every channel.
> - Goal of each step: **the next reply**, not the sale.

---

## Journey at a glance

```mermaid
flowchart TD
    A["Prospect qualified and approved in leadgen<br/>(leadgen: Approved)"] --> B["Step 1: personalised first message<br/>(leadgen: Sent)"]
    B --> C{"Reply within 3 days?"}
    C -- "No" --> D["One cold follow-up (day 3)"]
    D --> E{"Reply?"}
    E -- "No" --> Z["Stop. No further messages.<br/>(not pushed to the inbox)"]
    C -- "Yes" --> F{"Refusal or opt-out?"}
    E -- "Yes" --> F
    F -- "Yes" --> G["Polite close + confirmation<br/>(leadgen: Do not contact, inbox: lost + DNC)"]
    F -- "No: positive, neutral or a question" --> H["Step 2: pre-recorded voice note<br/>+ short text summary"]
    H --> I["Step 3: portfolio link<br/>(with ref + UTM)"]
    I --> J["Step 4: conversation playbook<br/>(inbox: contacted)"]
    W["Website visitor"] --> X["WhatsApp CTA (prefilled) or contact form"]
    X --> Y["Inbox: new"] --> J
    J --> K{"Interest signals?"}
    K -- "Asks price, details or an example" --> L["Inbox: interested"]
    K -- "Goes quiet" --> R["Warm follow-ups: day 3, day 7, final"]
    R -- "Replies" --> J
    R -- "No reply after final" --> Q["Inbox: lost"]
    L --> M["Call or focused WhatsApp discussion<br/>discovery, needs, proposal"]
    M --> N["Written quote sent<br/>(inbox: negotiation)"]
    N --> O{"Decision"}
    O -- "Yes" --> P["Inbox: won, project kickoff"]
    O -- "No, or silent after final follow-up" --> Q
```

| Step | Trigger | Sent by | Leadgen status | Inbox status |
|---|---|---|---|---|
| 1. First message | Lead approved by a human | Team member (from the leadgen queue) | `Approved` → `Sent` | not created yet |
| Cold follow-up | No reply 3 days after step 1 | Same | `Sent` | not created yet |
| 2. Voice note | Any non-refusal reply | Team member, manually | `Replied` | `contacted` (pushed by the integration) |
| 3. Portfolio link | Right after step 2 | Team member, manually | `Replied` | `contacted` |
| 4. Conversation | Lead keeps engaging | Team member | `Replied` | `contacted` → `interested` → `negotiation` → `won` / `lost` |

---

## Step 1: personalised first message

**Source:** written by the leadgen `lead-copywriter` agent, then **approved by a human** before it can be sent (`outreach.py approve`). The leadgen gatekeeper (`pipeline/outreach.py`) enforces daily caps, pacing, active hours (Sunday to Thursday, 09:00 to 18:00), no duplicates and opt-outs.

**What a good first message contains (30 to 45 words):**
1. Greeting + business name + who is writing (first name + role, for example «مصمم مواقع»).
2. **One true, specific observation** from their public page or listing: what they sell, «الطلب عبر الرسائل», a recent post. Never invent anything.
3. One pain point and the matching benefit (orders lost in DMs, hard to find online, menu not visible, booking by phone only).
4. An easy yes/no question: «هل أرسل لكم مثالاً؟».
5. A short opt-out line: «إن لم يهمّكم الأمر، أخبروني ولن أراسلكم مجدداً».

**Never in step 1:** a link, a price, a discount, a deadline, other clients' names, the words "AI" or "automatic", more than one emoji.

**If no reply:** one cold follow-up on day 3, then stop. Cold leads never get the day-7 or final follow-ups (those are for warm leads, see step 4).

Templates per niche: [message-templates.md, section 1](./message-templates.md#1-first-touch-messages-step-1).

---

## Step 2: pre-recorded general voice message

Sent **only after the lead replies** without refusing (for example «تفضل», «نعم», «واش تديرو؟», «شحال؟»). It is one general recording the team makes once and reuses, so it must sound warm and natural rather than read aloud.

**Always send together with:**
- a one-line intro before the audio («أرسل لكم رسالة صوتية قصيرة أشرح فيها ما نقدمه»), and
- a 4-bullet text summary after it, for people who cannot listen at work.

Both are in [message-templates.md, section 2](./message-templates.md#2-voice-note-companion-texts-step-2).

### Voice script outline (60 to 90 seconds, about 150 to 190 words)

Language: Modern Standard Arabic with a warm, conversational tone. A few common Darja or French words («الكوموند», «devis») are fine if they come naturally.

| Time | Section | Purpose | Key lines (adapt, don't read word for word) |
|---|---|---|---|
| 0:00–0:08 | Greeting and intro | Human, short, polite | «السلام عليكم ورحمة الله، معكم {{sender_name}} من {{agency_name}}. شكراً على ردّكم، وسأختصر عليكم في دقيقة.» |
| 0:08–0:20 | Why it matters | Frame the need without statistics or promises | «اليوم كثير من الزبائن يبحثون عن المحل أو الخدمة على الإنترنت قبل أن يتصلوا. موقع باسم نشاطكم يعطي صورة احترافية ويسهّل الوصول إليكم.» |
| 0:20–0:35 | Visual identity | Logo, colours, fonts, social templates | «إن احتجتم، نبدأ بالهوية البصرية: شعار، ألوان وخطوط موحّدة، وتصاميم لصفحاتكم على مواقع التواصل، حتى يُعرف نشاطكم من أول نظرة.» |
| 0:35–0:55 | Custom websites | Show the range and that it fits *their* trade | «بعدها نصمم موقعاً مخصصاً لنشاطكم: موقع تعريفي، أو قائمة طعام، أو متجر إلكتروني بطلبات ودفع عند الاستلام، أو حجز مواعيد، بالعربية أو الفرنسية، مع زر واتساب وموقعكم على الخريطة.» |
| 0:55–1:05 | Domain registration | Handle the steps; **no "free", no price** | «ونتكفّل بإجراءات حجز اسم النطاق، مثل ‎.com أو ‎.dz، وربطه بالموقع وإعداده تقنياً.» Optional, only if it is agency policy: «ويُسجَّل باسمكم». |
| 1:05–1:15 | Customisation and process | Reassure about control and fit | «نعرض عليكم التصميم قبل الإطلاق، ونعدّل معكم وفق ملاحظاتكم، ثم نشرح لكم طريقة استعمال الموقع.» |
| 1:15–1:30 | Call to action | Point to the link coming next and ask about their business | «سأرسل لكم الآن رابط أعمالنا. اطّلعوا عليه، وأخبروني عن نشاطكم وما تحتاجونه، وأقترح عليكم ما يناسبكم دون أي التزام. في أمان الله.» |

**Recording checklist**
- 60 to 90 seconds. Re-record rather than cut mid-sentence.
- Quiet room, phone 15 to 20 cm from the mouth, no background music.
- Smile while speaking. A natural pace beats perfect diction.
- Do not mention prices, timelines, "free", guarantees, rankings, sales results or client names.
- Process lines ("we show the design before launch", "we adjust with you") must match how the agency really works. Remove them if not.
- Forwarding a voice note shows a "Forwarded" label in WhatsApp. Decide whether to send it as a forwarded voice note or as an audio file, and keep the intro line honest: it is a general message.
- Re-record whenever the service list changes.

---

## Step 3: portfolio link message

Sent right after the voice note. It contains `{{portfolio_url}}`, an **attribution link** built for this lead:

```
[PORTFOLIO URL]?ref=<lead_ref>&utm_source=whatsapp&utm_medium=outreach&utm_campaign=<campaign>
```

- `<lead_ref>` is a random code with no personal data (see [integration-spec.md, attribution](./integration-spec.md#9-attribution-links)).
- The message asks one question so the conversation continues: which matters most for their business (website, visual identity, or both).
- Make sure the portfolio has Arabic Open Graph tags (title, description, image) so WhatsApp shows a clean preview.

Template: [message-templates.md, section 3](./message-templates.md#3-portfolio-link-message-step-3).

---

## Step 4: conversation playbook

From here the conversation is fully human. Reply within **2 business hours** during active hours where possible.

### 4.1 Discovery questions

Ask 2 or 3 at a time, never a long questionnaire. Order: business first, then needs, then logistics.

| # | Question (Arabic) | Why we ask |
|---|---|---|
| 1 | «ما هو نشاطكم بالضبط، ومن هم زبائنكم في الغالب؟» | Choose the website type and tone |
| 2 | «كيف يصلكم الزبائن اليوم: المحل، إنستغرام، فيسبوك، أو الهاتف؟» | Find the current channel and its pain point |
| 3 | «ما الذي تريدون أن يفعله الزبون في الموقع: يتعرّف عليكم، يطلب، يحجز، أو يطلب عرض سعر؟» | Map to features |
| 4 | «هل لديكم شعار وألوان خاصة بنشاطكم؟» | Visual identity needed? |
| 5 | «هل لديكم اسم نطاق (دومين)؟ وهل لديكم اسم معيّن في بالكم؟» | Domain registration needed? |
| 6 | «كم منتجاً أو خدمة تريدون عرضها تقريباً؟» | Catalogue size, e-commerce vs showcase |
| 7 | «بأي لغة: العربية، الفرنسية، أو الاثنتين؟» | Scope |
| 8 | «من سيحدّث المحتوى لاحقاً: أنتم أم نحن؟» | Admin panel and training |
| 9 | «هل هناك موقع أعجبكم شكله؟» | Design direction |
| 10 | «متى تودّون إطلاق الموقع؟» | Urgency, and whether a call is needed now |

Budget: do not ask in the first exchange. If they raise price, use the price reply (section 4.3).

### 4.2 Mapping needs to services

| What you hear | Recommend |
|---|---|
| No logo, or inconsistent visuals across pages | **Visual identity**: logo, colours, fonts, social templates |
| No domain, or only a Facebook or Instagram link | **Domain registration** (`.com` or `.dz`) and setup. The domain cost and yearly renewal are stated in the written quote, never "free" |
| "People ask me the same questions" or "I want to look serious" | **Showcase website** (site vitrine): about, services, gallery, map, WhatsApp button |
| Orders by DM or phone, lost messages | **E-commerce store**: catalogue, sizes and colours, order form with cash on delivery, orders in one place |
| Restaurant, café, pâtisserie | **Menu website**: menu, opening hours, map, WhatsApp order or table booking |
| Salon, clinic-style services, coach | **Booking website**: services list, gallery, appointment request via WhatsApp or a form |
| Real estate agency | **Listings website**: properties with photos and filters (city, type, sale or rent), contact per listing |
| Photographer, architect, decorator, event planner | **Portfolio website**: project galleries, services, quote request |
| "I want to change things myself" | Add an **admin panel** and a short training session |
| French-speaking clientele or exports | **Bilingual AR/FR** content |

**Feature checklist to confirm before quoting:** pages list · languages · catalogue or menu size · order or booking flow · WhatsApp button · Google Maps · contact form · admin panel · who supplies photos and text · domain and email needs · launch date.

Regulated professions (doctors, lawyers, pharmacists and similar): keep the website informational and avoid promotional claims. Their professional rules may restrict advertising, so check with the client.

### 4.3 Objection handling

Answer briefly, acknowledge first, then ask one question. Full wording is in [message-templates.md, section 5](./message-templates.md#5-reply-templates).

| Objection | Approach | Never |
|---|---|---|
| **Price** («شحال؟», «غالي») | The price depends on scope, so we don't give a number that might be wrong. Ask 3 quick questions, then send a **written quote**. Use official starting prices only if the agency has published them. | Invent a figure, give a discount to close, compare with competitors' prices |
| **«عندي صفحة فيسبوك تكفي»** | Agree that the page is useful. A website **complements** it: it belongs to them, can appear in Google search under their name, shows the menu or catalogue in an organised way, and does not depend on the algorithm or the account. Its link goes on the page. | Belittle Facebook, claim Google rankings or more sales |
| **Trust** («كيفاش نثق فيكم؟», «من وين جبت رقمي؟») | Portfolio link, written quote before any start, design shown before launch, offer a call. For "where did you get my number": say honestly which public page it was on, and offer to stop contact. | Pressure, fake reviews, name clients without their permission |
| **Time** («ما عنديش الوقت») | We do most of the work. We need a short call plus their photos and information. Ask when suits them and follow up only on that date. | Push a call now, send repeated reminders |
| **«نفكر ونرجع لك»** | Respect it. Ask permission for one check-in on a specific day. | Follow up without permission |
| **Already has a designer** | Wish them well, offer help later, close politely. | Criticise the other provider |

### 4.4 When to move to a call or a focused WhatsApp discussion

Propose a short call (10 to 15 minutes, phone or WhatsApp call, the lead chooses) when **any** of these happens:
- They ask about price twice, or ask "what's next?".
- They ask detailed feature questions (payments, delivery, admin panel, languages).
- More than about 6 back-and-forth messages without a clear scope.
- They mention a launch date, an opening, or a season (Ramadan, back-to-school, summer).
- An objection needs nuance (trust, comparing options).
- They send long voice notes. Answering live is easier.

Offer **two concrete slots** («هل يناسبكم {{slot_1}} أو {{slot_2}}؟»). After the call, send a short recap in WhatsApp (needs, proposed services, next step, date) and the written quote when ready.

### 4.5 Hand-off to the lead inbox

The platform's lead inbox (`leads` table) is the single place where sales progress is tracked once a lead engages.

| Event | Inbox status | Who updates | Notes field: what to write |
|---|---|---|---|
| Website form submitted, or WhatsApp CTA conversation logged | `new` | Platform (form) or team (CTA chat) | Source CTA, first request |
| Outreach lead replied (non-refusal) | `contacted` | Integration (automatic data push, no messaging) | Reply summary is appended automatically |
| Asks for price, details, an example or a call | `interested` | Team | Needs heard, services mapped (identity, domain, website type) |
| Discovery call done, or written quote sent | `negotiation` | Team | Quote reference, date, next step and its date |
| Agreement confirmed (signed quote or deposit, per agency policy) | `won` | Team | Start date, owner on our side |
| Declined, chose someone else, or silent after the final follow-up | `lost` | Team | Reason, in one line |
| Opt-out at any point | `lost` + **do not contact** | Integration or team | «طلب عدم التواصل», with date |

Rules:
- Update the status **the same day** the event happens.
- Write the **next step and its date** in notes for every `interested` or `negotiation` lead.
- Never move a `do not contact` lead back into active outreach. Only the person themselves can restart contact by messaging us.
- Keep notes factual and short: no chat transcripts and no sensitive personal details (see [compliance.md](./compliance.md)).

### 4.6 Warm follow-ups (leads who engaged, then went quiet)

| When (after our last unanswered message) | Purpose |
|---|---|
| Day 3 | Check they saw the portfolio and offer to answer questions |
| Day 7 | Low pressure: ask when a better time would be |
| Final (about day 14) | Close the loop and say it is the last message. Then mark `lost` |

Templates: [message-templates.md, section 4](./message-templates.md#4-follow-ups).

---

## Metrics to watch (weekly)

| Metric | Source |
|---|---|
| Reply rate (replies ÷ first messages sent) | leadgen `send_log.jsonl` + `Replied` statuses |
| Opt-out rate (opt-outs ÷ sent). **Rising opt-outs mean slow down and rewrite** | leadgen `Do not contact` |
| Portfolio visits per outreach campaign | Platform analytics, `utm_campaign` + `ref` |
| `contacted` → `interested` → `negotiation` → `won` conversion | Lead inbox |
| Inbound leads per CTA location | Inbox `source`, plus CTA click counts if tracked |
