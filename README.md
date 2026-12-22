# Eduable
### AI-Powered Inclusive Learning Platform

**Making digital education more accessible, personalized, and inclusive.**

Eduable is an AI-powered educational platform designed to support students with diverse learning needs through assistive technologies and personalized AI-driven learning assistance. It combines accessibility features such as text-to-speech, speech-to-text, and dyslexia-friendly typography with intelligent study tools, PDF processing, and Retrieval-Augmented Generation (RAG).

The platform aims to reduce barriers to digital learning by allowing students to interact with educational content through different modes of learning.

---

## Table of Contents

- [Overview](#overview)
- [The Problem](#the-problem)
- [Our Approach](#our-approach)
- [Key Features](#key-features)
- [System Architecture](#system-architecture)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Error Monitoring and Observability](#error-monitoring-and-observability)
- [Application Screenshots](#application-screenshots)
- [Project Demo](#project-demo)
- [Hackathon Context](#hackathon-context)

---

## Overview

Traditional digital learning platforms often rely heavily on conventional reading and interaction methods. These interfaces may not adequately accommodate students who benefit from alternative ways of accessing and processing information.

Eduable approaches this challenge by bringing accessibility tools and AI-assisted learning into a unified platform.

### Project Objectives

- Make educational content accessible through multiple interaction modes.
- Support students who benefit from dyslexia-friendly reading interfaces.
- Enable voice-based interaction with learning materials.
- Provide AI-powered assistance for understanding study content.
- Allow students to organize, retrieve, and interact with their learning resources.
- Build a more inclusive and personalized digital learning experience.

## The Problem

Students have different learning preferences and accessibility requirements, but conventional educational interfaces often provide limited flexibility.

Some common challenges include:

- Dependence on text-heavy learning materials.
- Difficulty accessing lengthy PDF documents.
- Limited support for auditory learning and voice-based interaction.
- Reading barriers associated with conventional typography and visual presentation.
- Lack of context-aware assistance when studying individual learning materials.

Eduable addresses these challenges by combining assistive technologies with AI-powered educational tools.

## Our Approach

Eduable integrates three major components into one learning environment:

| Component | Approach |
|---|---|
| Accessibility | Text-to-speech, speech-to-text, dyslexia-friendly fonts, and visual accessibility options |
| Intelligent Learning | AI study assistance, PDF processing, contextual retrieval, and interactive chat |
| Personalized Experience | User authentication, profiles, notebooks, and accessibility preferences |

The goal is not simply to add AI to an educational platform, but to make the learning experience more adaptable to different student needs.

---

## Key Features

### 1. Accessibility and Assistive Technologies

Designed to provide alternative ways of consuming and interacting with educational content.

| Feature | Description |
|---|---|
| Text-to-Speech | Converts written content into speech for auditory learning. |
| Speech-to-Text | Enables voice input for notes and interactions. |
| Dyslexia-Friendly Typography | Integrates OpenDyslexic font support. |
| High-Contrast Modes | Provides alternative visual themes to improve readability. |
| Keyboard Navigation | Supports keyboard-based application interaction. |

### 2. AI-Powered Learning Assistance

AI capabilities help students interact with their study materials and obtain contextual learning support.

- **AI Study Assistant:** Uses OpenAI GPT models to assist students with learning-related queries.
- **Interactive Chat:** Provides a conversational interface for AI-assisted learning.
- **PDF Processing:** Extracts and processes educational content from PDF documents.
- **Retrieval-Augmented Generation (RAG):** Uses ChromaDB vector storage to retrieve relevant information and provide context-aware responses.
- **Smart Notebooks:** Helps students organize and manage their study materials.

### 3. Authentication and User Management

- **Google OAuth:** Enables Google-based authentication.
- **JWT Authentication:** Implements token-based authentication and session management.
- **User Profiles:** Supports personalized user experiences.

### 4. Error Monitoring and Observability

Application reliability is supported through Sentry integrations across the frontend and backend.

- **Frontend Monitoring:** Integrated `@sentry/react` for capturing and tracking frontend application errors.
- **Backend Monitoring:** Integrated the Sentry Python SDK with FastAPI to capture backend exceptions.
- **Performance Tracing:** Configured transaction tracing to monitor application performance.
- **Privacy-Conscious Configuration:** Set `send_default_pii=False` to disable automatic transmission of default personally identifiable information.
- **Environment-Based Configuration:** Manages Sentry DSNs through environment variables rather than committing them to the repository.

---

## System Architecture

Eduable follows a monorepo architecture that separates the frontend application from the backend API and its supporting services.

### Architecture Overview

```mermaid
flowchart TB
    USER["Student"]

    subgraph FRONTEND["Frontend - React + TypeScript"]
        UI["Application Interface"]
        ACCESS["Accessibility Features"]
        NOTE["Smart Notebooks"]
        CHAT["Interactive AI Chat"]
        UI --> ACCESS
        UI --> NOTE
        UI --> CHAT
    end

    subgraph BACKEND["Backend - FastAPI"]
        API["REST API"]
        AUTH["Authentication Services"]
        PDF["PDF Processing"]
        AI["AI and LLM Services"]
        RAG["RAG Service"]
    end

    VECTOR[("ChromaDB Vector Storage")]
    LLM["OpenAI GPT Models"]
    SENTRY["Sentry Monitoring"]

    USER --> UI
    CHAT <--> API
    NOTE <--> API
    API --> AUTH
    API --> PDF
    API --> AI
    AI --> RAG
    RAG <--> VECTOR
    AI <--> LLM
    FRONTEND -.-> SENTRY
    BACKEND -.-> SENTRY
```

*Conceptual overview of the platform's major components and integrations.*

### Application Flow

1. Students access the platform through the React-based frontend.
2. Accessibility settings provide alternative ways to interact with educational content.
3. Frontend requests are handled by the FastAPI backend.
4. Educational documents can be processed through the PDF processing services.
5. Relevant information can be retrieved through the RAG pipeline using ChromaDB.
6. AI services use the configured OpenAI models to support learning interactions.
7. Sentry integrations provide frontend and backend error monitoring.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript |
| Backend | Python, FastAPI |
| AI Integration | OpenAI GPT Models |
| Retrieval-Augmented Generation | RAG |
| Vector Storage | ChromaDB |
| Authentication | JWT, Google OAuth |
| Accessibility | OpenDyslexic, Text-to-Speech, Speech-to-Text |
| Document Processing | PDF Processing |
| Error Monitoring | Sentry, `@sentry/react` |

---

## Project Structure

Eduable uses a monorepo structure to organize its frontend and backend components.

```text
eduable/
│
├── backend/
│   ├── app/
│   │   ├── auth/          # JWT and OAuth authentication
│   │   ├── models/        # Database models
│   │   ├── routers/       # API endpoints
│   │   └── services/      # LLM, RAG, and TTS services
│   │
│   └── requirements.txt
│
├── frontend/
│   ├── public/            # Static assets
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── contexts/      # Auth, theme, and accessibility contexts
│   │   ├── pages/         # Application pages
│   │   └── lib/           # Utilities and API client
│   │
│   └── package.json
│
├── screenshots/
│   ├── backend-error-monitoring.png
│   └── frontend-error-monitoring.png
│
└── README.md
```

---

## Error Monitoring and Observability

Eduable integrates Sentry to provide visibility into application errors across both frontend and backend services.

### Backend Error Monitoring

The Sentry Python SDK is integrated with FastAPI to capture backend exceptions and support error investigation.

![Backend Error Monitoring](screenshots/backend-error-monitoring.png)

### Frontend Error Monitoring

The `@sentry/react` integration captures frontend application errors, helping identify issues that affect the user experience.

![Frontend Error Monitoring](screenshots/frontend-error-monitoring.png)

---

## Application Screenshots

### Learning Platform

![Eduable Application Preview](frontend/public/image.png)

### Additional Interface Preview

![Eduable Additional Preview](frontend/public/image2.png)

---

## Project Demo

Explore the platform through the project demonstration:

[**Watch Eduable – Project Demo on YouTube**](https://www.youtube.com/watch?v=P9p73WLaYOY)

---

## Hackathon Context

Eduable was developed as part of **Switchuation 2.0 – VIT Gravitas**, with a focus on using technology to make digital education more accessible and inclusive.

The project brings together accessibility-focused interface design, AI-powered learning assistance, document processing, and application monitoring into a unified educational platform.

---

**Repository:** [itz-Naziya/eduable](https://github.com/itz-Naziya/eduable)
