# JanaSabha — AI-Powered Public Petition Platform (POC)

A proof-of-concept application that lets Kerala citizens submit petitions to their elected representatives using voice input in Malayalam or English.

## What it does

**Citizen flow**

1. Choose **state**, **body type** (Legislative Assembly / Panchayat / Municipality…), and **member**
2. Enter WhatsApp number for status updates
3. Pick one of three paths:
   - **Draft with voice** — speak the problem; AI drafts the petition
   - **Draft with details** — jot rough notes; AI drafts the petition
   - **Submit petition** — paste a ready-written petition
4. Review / edit, then submit to the selected member

**Member dashboard**

- Log in with registered phone + OTP
- View petitions (state, body type, member), filter, update status + comment
- WhatsApp notifies the citizen on submit and status changes

## Tech stack


| Layer                     | Tool                        |
| ------------------------- | --------------------------- |
| Frontend + API routes     | Next.js 16 (App Router)     |
| Database                  | SQLite via `better-sqlite3` |
| Speech-to-Text            | OpenAI Whisper API          |
| Petition draft generation | OpenAI GPT-4o               |
| Text-to-Speech            | OpenAI TTS API              |


## Getting started (Docker — recommended)

Avoids local Node / `better-sqlite3` native build issues. Needs [Docker Desktop](https://www.docker.com/products/docker-desktop/) (or Docker Engine + Compose).

```bash
git clone <repo-url>
cd janasabha

# OpenAI key (Compose reads .env for variable substitution)
cp .env.example .env
# Edit .env and set:
# OPENAI_API_KEY=sk-...   # optional while MOCK_OPENAI=true
# MOCK_OPENAI=true        # default — no API credits needed for testing

docker compose up --build
```


|                  | URL                                                                |
| ---------------- | ------------------------------------------------------------------ |
| Citizen page     | [http://localhost:3000](http://localhost:3000)                     |
| Member dashboard | [http://localhost:3000/dashboard](http://localhost:3000/dashboard) |


**Useful commands**

```bash
docker compose up --build      # build image and start
docker compose up -d --build   # same, detached
docker compose logs -f app     # follow logs
docker compose down            # stop and remove container
```

**Notes**

- Image uses **Node 20** and compiles `better-sqlite3` inside the container.
- SQLite is persisted on the host at `./data/janasabha.db` (mounted to `/app/data`).
- Get an API key at [platform.openai.com](https://platform.openai.com). ~$5 credits is enough for POC testing.

## Getting started (local Node)

Requires **Node.js 20+**. Older versions (e.g. Node 12/19) will fail installing `better-sqlite3` / running Next.js 16.

```bash
cd janasabha
cp .env.example .env.local
# MOCK_OPENAI=true by default (no credits needed).
# Set MOCK_OPENAI=false and OPENAI_API_KEY=sk-... for real OpenAI.

npm install
npm run dev
```

Same URLs as above: [http://localhost:3000](http://localhost:3000) and [/dashboard](http://localhost:3000/dashboard).

### Mock mode

With `MOCK_OPENAI=true` (default when unset), all OpenAI calls are faked:


| API            | Mock behaviour                                              |
| -------------- | ----------------------------------------------------------- |
| Transcribe     | Fixed transcript about panchayat road potholes              |
| Generate draft | Formal petition requesting pothole repair (category: Roads) |
| TTS            | Silent audio stub                                           |


Set `MOCK_OPENAI=false` when you have API credits and want live Whisper / GPT / TTS.

### WhatsApp status updates

Citizens enter a WhatsApp mobile number with their petition. On submit and whenever a member changes status, JanaSabha sends an update.


| Setting                             | Behaviour                                                                                    |
| ----------------------------------- | -------------------------------------------------------------------------------------------- |
| `MOCK_WHATSAPP=true` (default)      | Message logged to the server console (no real send)                                          |
| `MOCK_WHATSAPP=false` + Twilio vars | Real WhatsApp via Twilio (`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_FROM`) |

### Member dashboard login (OTP)

The dashboard requires phone + OTP login. Only registered members can sign in.

| Setting | Behaviour |
|---|---|
| `MOCK_OTP=true` (default) | OTP is always `123456` (shown in UI + server logs) |
| `MOCK_OTP=false` | Random 6-digit OTP sent via WhatsApp |
| `DEMO_MEMBER_PHONE` | Seeded member phone (default `9999999999`) |

**Try it:** open [/dashboard](http://localhost:3000/dashboard) → enter `9999999999` → OTP `123456`.

Petition list (`GET`) and status updates (`PATCH`) require a logged-in member session. Citizen submit (`POST`) stays public.

## Project structure

```
janasabha/
├── src/
│   ├── app/
│   │   ├── page.tsx                     # Citizen petition flow
│   │   ├── dashboard/page.tsx           # Member login + inbox
│   │   └── api/
│   │       ├── auth/                    # request-otp, verify-otp, me, logout
│   │       ├── transcribe/route.ts      # Whisper STT
│   │       ├── generate-draft/route.ts  # GPT-4o draft + correction
│   │       ├── tts/route.ts             # OpenAI TTS
│   │       └── petitions/
│   │           ├── route.ts             # GET (auth) / POST (public)
│   │           └── [id]/route.ts        # PATCH status (auth)
│   └── lib/
│       ├── db.ts                        # SQLite + member seed
│       ├── auth.ts                      # OTP + sessions
│       ├── whatsapp.ts                  # WhatsApp notifications
│       └── mock-openai.ts               # Mock OpenAI
├── Dockerfile
├── docker-compose.yml
├── .dockerignore
├── .env.example
└── README.md
```

## POC iterations

- **Iteration 1** — Record audio → transcribe (Whisper)
- **Iteration 2** — Transcript → formal petition draft (GPT-4o)
- **Iteration 3** — Read draft aloud (OpenAI TTS)
- **Iteration 4** — Voice/text corrections → updated draft
- **Iteration 5** — Submit petition → member dashboard with categorization

## Notes

This is a POC — no authentication, no production optimizations. The OpenAI Whisper `language: 'ml'` parameter improves Malayalam transcription accuracy. For the final product, replace OpenAI APIs with self-hosted open-source models (AI4Bharat Indic Whisper, Llama 3.1, IndicTTS).