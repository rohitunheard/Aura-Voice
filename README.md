# Aura Voice - Production-Ready AI Voice Assistant

A low-latency, real-time voice-to-voice AI assistant mimicking advanced conversational modes. Aura Voice features responsive speech transcription, streaming completions, and comprehensive voice cloning support—ranging from cloud neural systems to private local models.

---

## 🌟 Key Features

*   **🎙️ Low-Latency Conversational Loop**: Capture speech from your microphone, transcribe it in real-time, generate streaming AI responses, and speak them aloud with minimal delay.
*   **🔊 Triple-Engine Voice Studio**:
    *   **ElevenLabs Integration**: Instant voice cloning and support for high-quality pre-made neural voices.
    *   **Gradium AI Integration**: Direct cloud-based custom voice cloning and streaming synthesis.
    *   **Local Zero-Shot F5-TTS**: Run a completely free, local, and private voice cloning server using your own GPU/CPU without cloud dependencies.
*   **📊 Real-Time Waveform Visualizations**: HTML5 Canvas visualizers tracking frequency changes during both mic recording and assistant audio playback.
*   **🛑 Interruption Control & Auto-Listen**: Real-time flow control allows you to talk over the assistant, instantly pausing its audio playback to listen to your input.
*   **⚙️ Advanced Assistant Customization**:
    *   Customize AI Personality (System Prompts).
    *   Adjust speaking speed (0.5x - 2.0x) and creativity levels (Temperature).
    *   Toggle between application API keys or provide your own directly from the UI.
*   **🎨 Glassmorphic Premium UI**: Beautiful dark-themed dashboard built with Vite, Tailwind CSS, TypeScript, and Framer Motion.

---

## 🛠️ Tech Stack

### Frontend
*   **Framework**: React (Vite, TypeScript)
*   **Styling**: Tailwind CSS, Lucide Icons
*   **Animations**: Framer Motion
*   **State & Routing**: React Query (TanStack), React Router DOM

### Backend
*   **Runtime**: Node.js (TypeScript)
*   **Framework**: Express.js
*   **Database**: MongoDB (Mongoose ODM)
*   **Authentication**: JSON Web Tokens (JWT), bcrypt

### AI & Speech Services
*   **Groq API**: Lightning-fast Llama-3.1 chat completions and Whisper Speech-to-Text.
*   **OpenAI API**: Standard GPT-4o completions and Whisper transcription.
*   **ElevenLabs**: High-fidelity custom voice cloning.
*   **Gradium AI**: Cloud neural voice cloning and streaming synthesis.
*   **F5-TTS**: Zero-shot open-source voice cloning server (Python/FastAPI).

---

## 🚀 Setup & Execution

### Prerequisites
*   Node.js (v18+)
*   MongoDB installed and running locally
*   Python 3.9+ (optional, for local F5-TTS cloner)

---

### 1. Backend Setup

1.  Navigate to the `backend` directory:
    ```bash
    cd backend
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Configure your environment variables in `.env`:
    ```env
    PORT=5000
    MONGO_URI=mongodb://localhost:27017/ai_voice_assistant
    JWT_SECRET=your_super_secret_jwt_key
    OPENAI_API_KEY=gsk_your_groq_or_openai_key
    ELEVENLABS_API_KEY=your_elevenlabs_key
    GRADIUM_API_KEY=your_gradium_key
    TTS_PROVIDER=fallback
    ```
4.  Start the development server:
    ```bash
    npm run dev
    ```

---

### 2. Frontend Setup

1.  Navigate to the `frontend` directory:
    ```bash
    cd ../frontend
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Start the React client:
    ```bash
    npm run dev
    ```
4.  Open **[http://localhost:5173](http://localhost:5173)** in your browser!

---

### 3. Local F5-TTS Voice Cloner (Optional / Free Clone Tier)

If you don't want to pay for ElevenLabs custom voice cloning, run F5-TTS locally:

1.  Install the required packages in your backend environment:
    ```bash
    pip install f5-tts fastapi uvicorn gtts
    ```
2.  Start the python server:
    ```bash
    python backend/f5_tts_server.py
    ```
    *(The Node.js server will automatically route local voice profiles to this server on port 8000).*

---

## 📂 Project Structure

```
├── backend/
│   ├── src/
│   │   ├── controllers/      # API Controllers (Auth, Chat, TTS, Voice)
│   │   ├── models/           # Mongoose Database Schemas (User, Chat, Settings)
│   │   ├── services/         # Third-party integrations (OpenAI, ElevenLabs, Gradium)
│   │   └── index.ts          # Main Express server entry
│   └── f5_tts_server.py      # Local Zero-Shot Voice Cloning API
├── frontend/
│   ├── src/
│   │   ├── components/       # Layouts, Waveforms, Sidebar
│   │   ├── contexts/         # Authentication Context
│   │   ├── hooks/            # Voice recording and playback handlers
│   │   └── pages/            # View Pages (Dashboard, Chat, Studio, Settings)
└── shared/
    └── types.ts              # Common TypeScript Interfaces
```
