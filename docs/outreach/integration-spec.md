# Integration spec: leadgen pipeline ↔ platform lead inbox

**Status:** draft v1. Specification only, nothing here is implemented yet.
**Owners:** platform backend (endpoint, schema) · leadgen maintainer (client script).
**Endpoint:** `POST /api/integrations/leads` and `GET /api/integrations/leads?since=` on the portfolio platform (Next.js 16 route handler, Supabase).

---

## 1. Purpose and non-goals

**Purpose**
- Push engaged outreach leads (replies, opt-outs) from the local leadgen pipeline into the platform's `leads` inbox, so sales follow-up happens in one place.
- Pull inbound leads and status changes back, so leadgen never cold-messages someone who already contacted us or opted out, and so campaigns can be measured with `ref` and UTM values.

**Non-goals (hard rules)**
- The endpoint **never sends WhatsApp, SMS or email** and never triggers anything that does. It only stores and returns lead data.
- It is not a public API. No browser, CORS or third-party access.
- It does not copy chat transcripts. A one-line reply summary is the maximum.

---

## 2. Overview

```mermaid
sequenceDiagram
    autonumber
    participant LG as leadgen (local PC)
    participant API as Platform API
    participant DB as Supabase (leads)
    participant Team as Admin inbox (team)
    Note over LG,Team: WhatsApp sending stays outside the platform
    LG->>API: POST /api/integrations/leads (Bearer token), Replied or Do not contact
    API->>DB: upsert by external_id, or merge by phone
    API-->>LG: per-item results
    Team->>DB: status updates (interested, negotiation, won, lost, do not contact)
    LG->>API: GET /api/integrations/leads?since=watermark
    API->>DB: rows with updated_at newer than since
    API-->>LG: changed leads (minimal fields)
    LG->>LG: apply opt-outs through pipeline/outreach.py (gatekeeper)
```

---

## 3. Data model additions (proposed)

The `leads` table already has: `id, name, business_name, phone, email, business_category, requested_service, message, status, notes, source, ref, utm_source, utm_medium, utm_campaign, created_at, updated_at`.

The integration needs these additions (to be confirmed by the platform backend owner):

| Column or index | Type | Why |
|---|---|---|
| `external_id` | `text null`, **unique** where not null, max 128 | Idempotency key for integration upserts |
| `do_not_contact` | `boolean not null default false` | Suppression flag. The integration may set it to `true` but **never** back to `false` |
| `outreach_status` | `text null` (`Sent`, `Replied`, `Do not contact`) | Raw leadgen status, shown as a badge in the inbox |
| `outreach_updated_at` | `timestamptz null` | Ordering and replay guard (see 5.3) |
| `updated_at` trigger | `before update` → `now()` | Required for `GET ?since=` |
| Index `(updated_at, id)` | btree | GET pagination |
| Index `phone` | btree | Merge lookup |

**Conventions**
- `phone` is stored in E.164 (`+2135XXXXXXXX`) for **every** insert, including website form leads. Normalise local formats (`05…`, `00213…`, spaces).
- `source` values (platform owns the final enum): `website_form`, `whatsapp_cta`, `outreach`, `manual`.
- `business_category`: `restaurant`, `ecommerce`, `services`, `real_estate`, `beauty`, `other`.
- `requested_service`: align with the platform's enum. Suggested: `identity`, `domain`, `website`, `ecommerce`, `other`.

---

## 4. Authentication and transport

| Item | Rule |
|---|---|
| Header | `Authorization: Bearer <INTEGRATION_API_TOKEN>` |
| Token | At least 32 random bytes (for example `openssl rand -base64 48`). Server env only, **never** prefixed `NEXT_PUBLIC_` |
| Environments | Different tokens for Production and Preview. Local dev uses its own value in `.env.local` |
| Transport | HTTPS only. Requests over plain HTTP are rejected |
| Content type | `application/json; charset=utf-8` (UTF-8 required for Arabic) |
| Request id | Optional `X-Request-Id` from the client, echoed back. The server generates one if absent |
| Caching | Responses carry `Cache-Control: no-store`. The route is dynamic |
| Kill switch | Admin setting `integrations.leads_enabled` (default **off**). When off, both endpoints return `403 integration_disabled` |

---

## 5. `POST /api/integrations/leads`

Upserts 1 to 50 leads per request.

### 5.1 Request

```http
POST /api/integrations/leads HTTP/1.1
Host: <site-domain>
Authorization: Bearer <INTEGRATION_API_TOKEN>
Content-Type: application/json; charset=utf-8
X-Request-Id: 2f0c6f3e-1d4b-4a59-9a57-000000000001
```

```json
{
  "leads": [
    {
      "external_id": "leadgen:EXAMPLE_PLACE_ID_001",
      "business_name": "مطعم النخيل (مثال)",
      "phone": "+2135XXXXXXX1",
      "business_category": "restaurant",
      "outreach_status": "Replied",
      "event_at": "2026-11-20T10:42:00+01:00",
      "sent_at": "2026-11-18T09:15:00+01:00",
      "replied_at": "2026-11-20T10:42:00+01:00",
      "reply_summary": "سأل عن السعر وطلب مثالاً",
      "status_hint": "interested",
      "ref": "r7k2m9qx",
      "utm_campaign": "restaurant-oran-2026-11",
      "context": { "source_platform": "google_maps", "city": "Oran", "niche": "restaurant" }
    },
    {
      "external_id": "leadgen:EXAMPLE_PLACE_ID_002",
      "business_name": "متجر الياسمين (مثال)",
      "phone": "+2135XXXXXXX2",
      "outreach_status": "Do not contact",
      "do_not_contact": true,
      "event_at": "2026-11-21T14:05:00+01:00"
    }
  ]
}
```
*All names, numbers and ids above are invented examples. `X` stands for a digit: real requests carry full E.164 numbers, and tests use fictional fixture numbers only.*

### 5.2 Item fields

| Field | Type and validation | Required | Notes |
|---|---|---|---|
| `external_id` | string, `^leadgen:[A-Za-z0-9._:-]{1,120}$` | yes | `"leadgen:" + place_id`. The idempotency key |
| `business_name` | string, 1 to 200 | yes | |
| `phone` | E.164, `^\+[1-9]\d{7,14}$` (Algerian mobile: `^\+213[567]\d{8}$`) | yes | |
| `outreach_status` | `Sent` · `Replied` · `Do not contact` | yes | Other leadgen statuses are rejected (`unsupported_status`) |
| `event_at` | ISO 8601 with offset | yes | Time of the latest outreach event. Ordering key. Must not be more than 5 minutes in the future |
| `name` | string, max 120 | no | Contact person, if known |
| `email` | email, max 254 | no | Rarely known |
| `business_category` | enum (section 3) | no | Default `other` |
| `requested_service` | enum (section 3) | no | |
| `sent_at`, `followup_sent_at`, `replied_at` | ISO 8601 with offset | no | |
| `reply_summary` | string, max 300, single line | no | Untrusted text. Stored escaped, rendered as plain text |
| `status_hint` | `interested` | no | Only with `outreach_status: "Replied"`, when a human judged the reply as interest |
| `do_not_contact` | boolean | no | Must be `true` when `outreach_status` is `Do not contact` |
| `ref` | `^[a-z0-9]{8,16}$` | no | Attribution code (section 9) |
| `utm_campaign` | `^[a-z0-9-]{1,64}$` | no | |
| `context` | object: `source_platform` (`google_maps`, `instagram`, `facebook`, `other`), `city` (max 80), `niche` (max 80) | no | Written once into `notes` on create |

Set by the server, not accepted from the client: `source = "outreach"`, `utm_source = "whatsapp"`, `utm_medium = "outreach"` (on create only), `created_at`, `updated_at`.
Unknown fields → `validation_failed`. Schemas are strict, so typos surface early.

### 5.3 Processing rules (per item, one transaction each)

1. **Validate** the item. On failure, record a per-item error and continue with the next item.
2. **Find** the row by `external_id`.
   - Found but `phone` differs → per-item `external_id_conflict`. Nothing is changed.
3. Not found → **find by `phone`** among rows where `external_id` is null (for example a website form lead).
   - Found → **merge**: attach `external_id`. Keep that row's existing `source`, `ref` and `utm_*` (first touch wins). Action `merged`.
   - Phone found but already linked to another `external_id` → per-item `phone_conflict`.
4. Neither found → **insert** with the mapped status (section 6). Action `created`.
5. **Ordering and replay guard:** if the row's `outreach_updated_at >= event_at`, return `unchanged` and write nothing. A retried request is therefore always safe.
6. **Apply:** status per the precedence rules (6.2), `outreach_status`, `outreach_updated_at = event_at`, `do_not_contact` (false → true only), and append one line to `notes`:
   - Reply: `[outreach 2026-11-20 10:42] رد: <reply_summary>`
   - Opt-out: `[outreach 2026-11-21 14:05] طلب عدم التواصل`
   - On create with `context`: `[outreach] المصدر: Google Maps · Oran · restaurant`
7. **Return** the per-item result.

Idempotency summary: `external_id` identifies the lead, `event_at` identifies the version. Sending the same item twice gives `unchanged` the second time. Sending an older item after a newer one also gives `unchanged`.

### 5.4 Response

`200 OK` when the request itself is valid, even if some items failed. The client must check `ok` for each item.

```json
{
  "request_id": "2f0c6f3e-1d4b-4a59-9a57-000000000001",
  "received": 2,
  "results": [
    {
      "index": 0,
      "external_id": "leadgen:EXAMPLE_PLACE_ID_001",
      "ok": true,
      "action": "created",
      "id": "0b7e3c2a-0000-4000-8000-000000000001",
      "status": "interested",
      "do_not_contact": false
    },
    {
      "index": 1,
      "external_id": "leadgen:EXAMPLE_PLACE_ID_002",
      "ok": false,
      "error": { "code": "validation_failed", "field": "business_name", "message": "required" }
    }
  ]
}
```

`action` values: `created`, `updated`, `merged`, `unchanged`.

---

## 6. Status mapping

### 6.1 leadgen → platform

| leadgen status | Pushed? | Platform status on create | Other effects |
|---|---|---|---|
| `New`, `Drafted`, `Approved` | **No** | none | Prospects never contacted. Data minimisation |
| `On hold`, `Skipped` | **No** | none | Internal leadgen states |
| `Sent` | Only if `PUSH_ON_SENT` is enabled (default **off**) | `contacted` | `outreach_status = Sent` |
| `Replied` | **Yes** | `contacted`, or `interested` with `status_hint` | Reply summary appended to notes |
| `Do not contact` | **Yes** | `lost` | `do_not_contact = true`, opt-out note |

Pushing only engaged leads (`Replied`, `Do not contact`) keeps people who never answered out of the platform. The portfolio link (and its `ref`) is only sent after a reply anyway.

### 6.2 Precedence (how an update may change an existing row)

Rank: `new` (0) < `contacted` (1) < `interested` (2) < `negotiation` (3) < `won` / `lost` (terminal).

| Incoming | Effect on current status |
|---|---|
| `Sent` or `Replied` | Raise to `contacted` only if the current status is `new`. Never lower |
| `Replied` + `status_hint: interested` | Raise to `interested` only if the current status is `new` or `contacted` |
| `Do not contact` | Set `do_not_contact = true` **always**. Status becomes `lost` unless it is `won` (a client asking to stop marketing messages stays a client) |
| Anything, when the current status is `negotiation`, `won` or `lost` | Status unchanged (except the opt-out rule above). The note is still appended |

Humans own every move beyond `interested`. The integration never reopens a terminal lead and never clears `do_not_contact`.

### 6.3 platform → leadgen (applied by the pull client)

| Platform state | leadgen action (always through `pipeline/outreach.py`) |
|---|---|
| `do_not_contact = true` | `outreach.py opt-out <place_id>` → `Do not contact` |
| Inbound lead (`source` ≠ `outreach`) whose phone matches a leadgen prospect in `New`, `Drafted` or `Approved` | Skip cold outreach: mark `Skipped` with the note "inbound lead on platform". **Needs a new gatekeeper command** (for example `outreach.py skip <place_id> <reason>`) |
| `interested`, `negotiation`, `won` on an outreach lead | No leadgen change. Used for reporting only |
| `lost` without do-not-contact | No change. Cold leads get at most one follow-up anyway |

---

## 7. `GET /api/integrations/leads`

Returns leads changed since a timestamp, oldest first.

### 7.1 Query parameters

| Param | Rules |
|---|---|
| `since` | ISO 8601 with offset. Required on the first page. Rows with `updated_at > since` |
| `cursor` | Opaque cursor from `next_cursor`. When present, `since` and `scope` are taken from it |
| `limit` | 1 to 100, default 50 |
| `scope` | `inbound` (default: `source` ≠ `outreach`) or `all` (also returns outreach rows, needed to learn about opt-outs set by the team) |

Order: `updated_at asc, id asc`. The cursor encodes the last `(updated_at, id)`.

### 7.2 Response

```json
{
  "request_id": "9a1d…",
  "server_time": "2026-11-22T08:00:03Z",
  "leads": [
    {
      "id": "0b7e3c2a-0000-4000-8000-000000000003",
      "external_id": null,
      "business_name": "صالون الورد (مثال)",
      "name": "حمزة (مثال)",
      "phone": "+2135XXXXXXX3",
      "business_category": "beauty",
      "requested_service": "website",
      "status": "new",
      "do_not_contact": false,
      "source": "website_form",
      "ref": "r7k2m9qx",
      "utm_source": "whatsapp",
      "utm_medium": "outreach",
      "utm_campaign": "beauty-oran-2026-11",
      "created_at": "2026-11-21T18:20:11Z",
      "updated_at": "2026-11-21T18:20:11Z"
    }
  ],
  "next_cursor": null
}
```

Deliberately **not** returned: `email`, `message`, `notes`. The pipeline only needs what it takes to suppress, de-duplicate and attribute.

**Watermark handling (client):** store the largest `updated_at` seen (not `server_time`). Next run, query `since = watermark − 2 minutes` to absorb clock and commit-order skew, and de-duplicate by `(id, updated_at)`.

---

## 8. Errors and rate limits

### 8.1 Error envelope (non-2xx)

```json
{ "error": { "code": "rate_limited", "message": "Too many requests", "request_id": "…" } }
```

| HTTP | `code` | When | Client action |
|---|---|---|---|
| 400 | `invalid_json` | Body is not valid JSON | Fix. Do not retry |
| 400 | `invalid_request` | Wrong top-level shape (missing `leads`, empty array) | Fix |
| 400 | `invalid_since` / `invalid_cursor` | Bad GET parameters | Fix |
| 401 | `unauthorized` | Missing or wrong token | **Stop** and alert the owner. Do not retry in a loop |
| 403 | `integration_disabled` | Kill switch is off | Stop. Retry only after the owner re-enables it |
| 405 | `method_not_allowed` | Method other than GET or POST | Fix |
| 413 | `payload_too_large` | More than 50 items or more than 256 KB | Split the batch |
| 415 | `unsupported_media_type` | Not `application/json` | Fix |
| 429 | `rate_limited` | Limit exceeded. `Retry-After` header is set | Wait `Retry-After` seconds |
| 500 | `internal_error` | Server bug | Retry with backoff (safe, idempotent) |
| 503 | `service_unavailable` | Database or maintenance | Retry with backoff |

Per-item codes (inside `results[].error`): `validation_failed` (with `field`), `unsupported_status`, `external_id_conflict`, `phone_conflict`. A human resolves conflicts in the admin inbox.

### 8.2 Rate limits (proposed defaults, per token)

| Limit | Value |
|---|---|
| POST requests | 30 per minute |
| GET requests | 60 per minute |
| Items per POST | 50 |
| Item upserts per day | 2,000 |
| Body size | 256 KB |

Response headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`, and `Retry-After` on 429.
Implementation note: in-memory counters do not work across serverless instances. Use a shared store (a Supabase table or RPC, or a KV service).

---

## 9. Attribution links

### 9.1 Convention

```
<PORTFOLIO_URL>?ref=<lead_ref>&utm_source=whatsapp&utm_medium=outreach&utm_campaign=<campaign>
```

| Param | Rule | Example |
|---|---|---|
| `ref` | Random, **non-identifying**, 8 to 16 characters `[a-z0-9]`. Generated once per lead and stored on the leadgen lead and in the platform row | `r7k2m9qx` |
| `utm_source` | Always `whatsapp` | |
| `utm_medium` | Always `outreach` | |
| `utm_campaign` | `<niche>-<city>-<yyyy-mm>`, lowercase `[a-z0-9-]`, max 64 | `fashion-oran-2026-11` |
| `utm_content` (optional) | Message step | `step3` |

Never put a phone number, name or business name in a URL.

### 9.2 Site-side capture (platform)

1. On landing, read `ref` and `utm_*`. Validate them against the patterns above and silently ignore invalid values.
2. Keep the **first touch of the session** in `sessionStorage` (no cookie by default; a longer-lived cookie needs a mention in the privacy notice).
3. Optionally remove the params from the address bar with `history.replaceState`, so a visitor who shares the page does not share the `ref`.
4. The contact form sends them as hidden fields. The server re-validates and stores `source = "website_form"`, `ref` and `utm_*` on the lead.
5. WhatsApp CTAs may append `المرجع: <ref>` to the prefilled text when a valid `ref` exists (see [message-templates.md, section 6](./message-templates.md#6-website-prefilled-whatsapp-messages)).
6. When a form lead arrives with a `ref` that belongs to an outreach lead and the **same phone**, update that row (status → `interested` if it is `new` or `contacted`) rather than creating a duplicate. A different phone creates a new row that keeps the `ref`.
7. Send UTMs to analytics if you like, but do **not** send `ref` to third-party analytics. It is a pseudonymous identifier tied to a person in our database.

Optional (open question): a short link `/r/<ref>` that redirects to the full URL, which keeps WhatsApp messages short.

---

## 10. Security

- **Secrets:** the token lives only in server env (Vercel) and in `leadgen/.env` (git-ignored, and not copied in the transfer zip). Never in `config.json`, the Google Sheet, logs, URLs or docs.
- **Comparison:** hash both values with SHA-256 and compare with `crypto.timingSafeEqual`. Reject empty or short tokens before comparing.
- **Rotation:** every 90 days or at once on suspicion. Optionally accept `INTEGRATION_API_TOKEN_PREVIOUS` for a 24-hour overlap.
- **Server-only code:** the route handler runs on the Node runtime, imports `server-only`, and uses the Supabase secret key in server code only. RLS stays on: public and anon roles cannot read `leads`.
- **Input:** strict zod schemas, length limits, phone normalisation, control characters stripped. `reply_summary` and `context` are untrusted text and always rendered escaped in the admin UI.
- **No browser access:** no CORS headers. Requests carrying an `Origin` header are rejected.
- **Logging:** request id, counts, actions, error codes and latency only. **Never** tokens, phones, names, emails or reply text.
- **Abuse:** alert the owner after 10 `401` responses in an hour, and block the source IP temporarily.
- **Least data:** GET omits `email`, `message` and `notes`. POST accepts no transcripts.
- **Audit (recommended):** an `integration_events` table (request id, timestamp, counts per action, error codes) with no personal data.
- **No outbound messaging:** the endpoint must not call any WhatsApp, SMS or email API.

---

## 11. Pipeline client: pseudo-code (Python, `urllib`)

Illustrative only, not drop-in code. In leadgen it would live as a new script (for example `pipeline/portfolio_sync.py`) owned by the leadgen maintainer. It **reads** `data/leads.json`, writes only its own state files, and changes leadgen statuses only through `pipeline/outreach.py`.

```python
"""portfolio_sync.py (PSEUDO-CODE)

  python -I pipeline/portfolio_sync.py push [--live]   leadgen -> platform (Replied, Do not contact)
  python -I pipeline/portfolio_sync.py pull [--live]   platform -> leadgen (opt-outs, inbound leads)
Dry run by default: prints counts and sends or changes nothing.
"""
import datetime as dt
import json
import os
import pathlib
import secrets
import subprocess
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
LEADS = ROOT / "data" / "leads.json"                        # read-only here
PUSH_STATE = ROOT / "data" / "portfolio_push_state.json"    # {external_id: fingerprint}
PULL_STATE = ROOT / "data" / "portfolio_pull_state.json"    # {"watermark": iso}
ALGIERS = dt.timezone(dt.timedelta(hours=1))                # Algeria: UTC+01:00, no DST
PUSH_ON_SENT = False                                        # data minimisation: engaged leads only
BATCH = 50


def env(name):
    """Environment first, then leadgen/.env (git-ignored). Never config.json."""
    if name in os.environ:
        return os.environ[name]
    for line in (ROOT / ".env").read_text(encoding="utf-8").splitlines():
        key, _, value = line.partition("=")
        if key.strip() == name:
            return value.strip()
    raise KeyError(name)


BASE_URL = env("PORTFOLIO_API_BASE")             # https://<site-domain>
TOKEN = env("PORTFOLIO_INTEGRATION_TOKEN")       # same value as the server's INTEGRATION_API_TOKEN


class IntegrationError(Exception):
    pass


def api(method, path, body=None, query=None, attempts=4):
    url = BASE_URL.rstrip("/") + path + ("?" + urllib.parse.urlencode(query) if query else "")
    if not url.startswith("https://"):
        raise IntegrationError("refusing a non-HTTPS URL")
    data = None if body is None else json.dumps(body, ensure_ascii=False).encode("utf-8")
    headers = {"Authorization": f"Bearer {TOKEN}", "Accept": "application/json",
               "User-Agent": "leadgen-portfolio-sync/1"}
    if data is not None:
        headers["Content-Type"] = "application/json; charset=utf-8"
    for attempt in range(attempts):
        request = urllib.request.Request(url, data=data, method=method, headers=headers)
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                return json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as error:
            if error.code == 429 or error.code >= 500:          # safe to retry: idempotent
                time.sleep(min(int(error.headers.get("Retry-After") or 5 * 2 ** attempt), 300))
                continue
            try:
                code = json.loads(error.read().decode("utf-8"))["error"]["code"]
            except Exception:
                code = "unknown"
            raise IntegrationError(f"HTTP {error.code} {code}")  # 4xx: stop; never log bodies or tokens
        except urllib.error.URLError:
            time.sleep(5 * 2 ** attempt)
    raise IntegrationError("gave up after retries")


# ---------- mapping leadgen -> platform ----------

def plain(text):
    decomposed = unicodedata.normalize("NFKD", text or "")
    return "".join(c for c in decomposed if not unicodedata.combining(c)).lower()


CATEGORIES = [  # first match wins; keywords follow config.json niche_value
    ("restaurant", ("restaurant", "pizzeria", "fast food", "fast-food", "cafe", "patisserie", "traiteur")),
    ("beauty", ("cosmetique", "maquill", "coiff", "beaute", "esthetique")),
    ("real_estate", ("immobili",)),
    ("ecommerce", ("boutique", "vetement", "chaussure", "maroquinerie", "magasin", "e-commerce",
                   "ecommerce", "vente en ligne")),
    ("services", ("photograph", "architect", "decorat", "design", "video", "graphi", "wedding",
                  "evenement", "artist")),
]


def category(niche):
    text = plain(niche)
    return next((name for name, keys in CATEGORIES if any(k in text for k in keys)), "other")


def iso(local_stamp):
    """leadgen stores 'YYYY-MM-DD HH:MM' in local (Algeria) time."""
    if not local_stamp:
        return None
    return dt.datetime.strptime(local_stamp, "%Y-%m-%d %H:%M").replace(tzinfo=ALGIERS).isoformat()


def fingerprint(lead):
    """Changes whenever something worth pushing changes."""
    keys = ("status", "sent_at", "followup_sent_at", "replied_at", "reply_summary", "ref")
    return "|".join(str(lead.get(k) or "") for k in keys)


def to_item(lead, now_iso):
    stamps = [s for s in (iso(lead.get(k)) for k in ("sent_at", "followup_sent_at", "replied_at")) if s]
    opted_out = lead["status"] == "Do not contact"
    item = {
        "external_id": f"leadgen:{lead['place_id']}",
        "business_name": lead["name"],
        "phone": lead["phone"],                      # already E.164 (+213...) in leadgen
        "business_category": category(lead.get("niche")),
        "outreach_status": lead["status"],
        "event_at": now_iso if opted_out or not stamps else max(stamps),  # opt-outs carry no timestamp
        "sent_at": iso(lead.get("sent_at")),
        "followup_sent_at": iso(lead.get("followup_sent_at")),
        "replied_at": iso(lead.get("replied_at")),
        "reply_summary": (lead.get("reply_summary") or "").replace("\n", " ")[:300] or None,
        "do_not_contact": opted_out,
        "ref": lead.get("ref"),
        "utm_campaign": lead.get("utm_campaign"),
        "context": {"city": lead.get("city"), "niche": lead.get("niche"),
                    "source_platform": "instagram" if lead.get("source") == "instagram" else "google_maps"},
        # optional: "status_hint": "interested" when a human marked the reply HOT
    }
    return {k: v for k, v in item.items() if v not in (None, "")}


# ---------- push ----------

def push(live=False):
    store = json.loads(LEADS.read_text(encoding="utf-8"))
    state = json.loads(PUSH_STATE.read_text(encoding="utf-8")) if PUSH_STATE.exists() else {}
    statuses = {"Replied", "Do not contact"} | ({"Sent"} if PUSH_ON_SENT else set())
    now_iso = dt.datetime.now(ALGIERS).isoformat(timespec="seconds")
    pending = [(lead, to_item(lead, now_iso)) for lead in store.values()
               if lead["status"] in statuses
               and state.get(f"leadgen:{lead['place_id']}") != fingerprint(lead)]
    print(f"{len(pending)} lead(s) to push" + ("" if live else " (dry run, nothing sent)"))
    if not live:
        return
    for start in range(0, len(pending), BATCH):
        chunk = pending[start:start + BATCH]
        result = api("POST", "/api/integrations/leads", {"leads": [item for _, item in chunk]})
        for row in result["results"]:
            lead, item = chunk[row["index"]]
            if row["ok"]:
                state[item["external_id"]] = fingerprint(lead)
            else:
                print(f"not pushed: {item['external_id']} -> {row['error']['code']}")  # no phone or name
        PUSH_STATE.write_text(json.dumps(state, indent=1), encoding="utf-8")
        time.sleep(2)                                    # stay well under the rate limit


# ---------- pull ----------

def gatekeeper(live, command, place_id, *extra):
    """leadgen statuses change only through pipeline/outreach.py, never by editing leads.json."""
    if not live:
        print(f"would run: outreach.py {command} <place_id>")
        return
    subprocess.run([sys.executable, "-I", str(ROOT / "pipeline" / "outreach.py"), command, place_id, *extra],
                   check=True)


def pull(live=False):
    store = json.loads(LEADS.read_text(encoding="utf-8"))
    by_phone = {lead["phone"]: lead for lead in store.values() if lead.get("phone")}
    state = json.loads(PULL_STATE.read_text(encoding="utf-8")) if PULL_STATE.exists() else {}
    watermark = dt.datetime.fromisoformat(state.get("watermark", "2026-01-01T00:00:00+00:00"))
    newest = watermark
    query = {"since": (watermark - dt.timedelta(minutes=2)).isoformat(), "limit": 100, "scope": "all"}
    while True:
        page = api("GET", "/api/integrations/leads", query=query)
        for remote in page["leads"]:
            newest = max(newest, dt.datetime.fromisoformat(remote["updated_at"].replace("Z", "+00:00")))
            local = by_phone.get(remote["phone"])
            if local is None:
                continue
            if remote["do_not_contact"] and local["status"] != "Do not contact":
                gatekeeper(live, "opt-out", local["place_id"])
            elif remote["source"] != "outreach" and local["status"] in ("New", "Drafted", "Approved"):
                gatekeeper(live, "skip", local["place_id"], "inbound lead on platform")  # new command needed
        if not page["next_cursor"]:
            break
        query = {"cursor": page["next_cursor"], "limit": 100}
    if live:
        PULL_STATE.write_text(json.dumps({"watermark": newest.isoformat()}), encoding="utf-8")


# ---------- attribution ----------

REF_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"     # no 0/o or 1/l/i look-alikes


def new_ref(existing_refs):
    """Random and non-identifying. Generate once per lead, then store it on the lead as `ref`."""
    while True:
        ref = "".join(secrets.choice(REF_ALPHABET) for _ in range(8))
        if ref not in existing_refs:
            return ref


def campaign_name(niche_slug, city_slug, when):
    return f"{niche_slug}-{city_slug}-{when:%Y-%m}"   # e.g. fashion-oran-2026-11


def attribution_url(portfolio_url, ref, campaign):
    parts = urllib.parse.urlsplit(portfolio_url)
    query = dict(urllib.parse.parse_qsl(parts.query))
    query.update({"ref": ref, "utm_source": "whatsapp", "utm_medium": "outreach", "utm_campaign": campaign})
    return urllib.parse.urlunsplit(parts._replace(query=urllib.parse.urlencode(query)))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    {"push": push, "pull": pull}[sys.argv[1]](live="--live" in sys.argv)
```

**Scheduling (suggested):** run `pull` then `push` once or twice a day, as its own scheduled task separate from any sending. Keep the dry run until every item in section 12 is checked.

---

## 12. Checklist before enabling automation

Every box must be ticked, and the owner's go-ahead recorded with a date, before `--live` or the kill switch is turned on.

**Platform**
- [ ] Migration applied: `external_id` (unique), `do_not_contact`, `outreach_status`, `outreach_updated_at`, `updated_at` trigger, indexes.
- [ ] Phone normalised to E.164 on every insert (form and integration).
- [ ] POST and GET implemented per this spec, with tests for replay, out-of-order events, merge by phone, conflicts, opt-out precedence and the `won` exception.
- [ ] `INTEGRATION_API_TOKEN` set in Vercel: different values for Production and Preview, at least 32 random bytes, not `NEXT_PUBLIC_`, absent from the repo and logs.
- [ ] Kill switch in admin settings, default **off**, tested.
- [ ] Rate limiting backed by a shared store.
- [ ] RLS verified: anon and public cannot read `leads`. Admin-only access.
- [ ] Inbox shows the `outreach_status` badge and a clear **do not contact** marker. WhatsApp actions are hidden for do-not-contact leads.
- [ ] Logs checked for redaction (no phones, names or tokens).
- [ ] Site captures `ref` and UTMs per 9.2, and the contact form stores them.

**Pipeline (leadgen, owned by its maintainer)**
- [ ] Sync script with dry run by default. It reads `leads.json` read-only and writes only its own state files.
- [ ] Token stored in `leadgen/.env` (git-ignored, excluded from the transfer zip), never in `config.json`.
- [ ] `ref` (and `utm_campaign`) generated and stored per lead when the step-3 link is built. `apply_updates.py` must allow these fields.
- [ ] Gatekeeper command for skipping inbound leads (`outreach.py skip`), or a decision not to use it.
- [ ] Opt-outs from the platform applied only through `outreach.py opt-out`.
- [ ] End-to-end test against a Preview deployment using **fictional fixture leads only** (no real lead data).

**Compliance and operations**
- [ ] Legal review of [compliance.md](./compliance.md) done (Law 18-07, ANPDP formalities, cross-border transfers).
- [ ] Arabic privacy notice published on the site (form, WhatsApp contact, attribution parameters, retention, rights).
- [ ] Opt-out propagation verified both ways within 24 hours.
- [ ] Retention rules defined and scheduled.
- [ ] Monitoring: the owner is alerted on 401, 403 or 5xx spikes and on sync failures.
- [ ] Rollback tested: kill switch off plus token revoked stops everything.
- [ ] Confirmed in writing: nothing in this integration sends WhatsApp messages.

---

## 13. Open questions

1. Will the backend owner accept the schema additions in section 3 (especially `external_id` and `do_not_contact`)?
2. Push from `Sent` (more measurement) or only from `Replied` (less data)? This spec defaults to `Replied`.
3. Final enums for `source`, `business_category` and `requested_service`.
4. Should `status_hint: interested` be set by a human only (recommended) or by reply keywords?
5. Short attribution link `/r/<ref>`: yes or no?
6. Retention periods for `lost` and outreach-originated leads (see [compliance.md](./compliance.md)).
