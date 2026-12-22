# Eduable - AI-Powered Educational Platform

Eduable is an accessibility-focused educational platform that leverages AI to provide personalized learning experiences for students with diverse needs. The platform features advanced text-to-speech, speech-to-text, dyslexia-friendly fonts, and AI-powered study assistance.

## Project Structure

This is a monorepo containing both the backend API and frontend application:

```
switchuation/
├── backend/            # FastAPI backend with AI services
│   ├── app/            # Application code
│   │   ├── auth/       # Authentication (JWT + OAuth)
│   │   ├── models/     # Database models
│   │   ├── routers/    # API endpoints
│   │   └── services/   # LLM, RAG, TTS services
│   └── requirements.txt
│
└── frontend/            # React + TypeScript frontend
    ├── src/
    │   ├── components/  # UI components
    │   ├── contexts/    # React contexts (Auth, Theme, Accessibility)
    │   ├── pages/       # Application pages
    │   └── lib/         # Utilities and API client
    └── package.json
```

## Preview

![image](/frontend/public/image.png)
![image](/frontend/public/image2.png)

## Features

### Accessibility Features

- **Text-to-Speech**: Natural voice synthesis for reading content aloud
- **Speech-to-Text**: Voice input for notes and interactions
- **Dyslexia-Friendly Fonts**: OpenDyslexic font support
- **High Contrast Modes**: Multiple theme options for visual accessibility
- **Keyboard Navigation**: Full keyboard accessibility support

### Educational Features

- **AI Study Assistant**: Powered by OpenAI GPT models
- **Smart Notebooks**: Organize and manage study materials
- **PDF Processing**: Extract and analyze content from PDFs
- **RAG System**: Context-aware responses using ChromaDB vector storage
- **Interactive Chat**: Real-time AI assistance for learning

### Authentication & Security

- **Google OAuth**: Secure social login
- **JWT Authentication**: Token-based session management
- **User Profiles**: Personalized learning experiences
https://www.youtube.com/watch?v=P9p73WLaYOY

### Error Monitoring & Observability

- **Sentry Frontend Monitoring**: Integrated `@sentry/react` to capture and track frontend errors.
- **Sentry Backend Monitoring**: Integrated the Sentry Python SDK with FastAPI to capture backend exceptions.
- **Performance Tracing**: Configured transaction tracing for monitoring application performance.
- **Privacy-Conscious Configuration**: Disabled automatic transmission of default personally identifiable information (`send_default_pii=False`).
- **Environment-Based Configuration**: Sentry DSNs are managed through environment variables and are not committed to the repository.
