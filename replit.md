# Code Quiz Post Generator

## Overview

A professional web application for generating code quiz social media posts. Users can create visually appealing "guess the output" quiz images with customizable templates, syntax-highlighted code, multiple choice options, and AI-powered quiz generation. The app features real-time preview, multiple export aspect ratios, and a modern dashboard interface with dark/light theme support.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18+ with TypeScript, bundled with Vite
- **Styling**: Tailwind CSS with custom design tokens and CSS variables for theming
- **UI Components**: shadcn/ui components built on Radix UI primitives
- **State Management**: Zustand with persistence middleware for quiz form state
- **Animations**: Framer Motion for smooth transitions and micro-interactions
- **Routing**: Wouter for lightweight client-side routing

### Backend Architecture
- **Server**: Express.js with TypeScript
- **API Design**: RESTful endpoints under `/api/` prefix
- **AI Integration**: Google Gemini API for generating programming quiz questions
- **Development**: Vite middleware for HMR during development
- **Production**: Static file serving from built assets

### Data Flow Pattern
- Quiz state managed entirely client-side via Zustand store
- AI quiz generation happens server-side via `/api/generate-quiz` endpoint
- Image export handled client-side using html2canvas
- No persistent user data storage currently (in-memory storage scaffold exists)

### Key Design Decisions

**Split-Pane Dashboard Layout**
- Desktop: 30/70 split with sticky editor controls and scrollable preview
- Mobile: Tab-based navigation between Edit and Preview modes
- Responsive breakpoints handled via Tailwind's `lg:` prefix

**Template System**
- Templates defined as TypeScript objects with color tokens
- Each template specifies background, typography colors, code styling, and effects
- Supports glassmorphism and neon glow visual effects

**Code Preview Rendering**
- Uses react-syntax-highlighter with Prism themes
- Preview canvas renders at fixed pixel dimensions for export consistency
- Zoom/scale controls adjust viewport without affecting export quality

**Theme System**
- CSS custom properties for light/dark mode switching
- Theme state persisted in Zustand store
- Class-based dark mode toggle on document root

## External Dependencies

### AI Services
- **Google Gemini API**: Powers the AI quiz generator feature. Requires `GEMINI_API_KEY` environment variable. Generates code snippets, multiple choice options, correct answers, and explanations.

### Database
- **PostgreSQL**: Configured via Drizzle ORM with connection through `DATABASE_URL` environment variable. Currently has minimal schema (users table) but infrastructure is ready for expansion.

### Key NPM Packages
- **html2canvas**: Client-side image export from DOM elements
- **react-syntax-highlighter**: Code syntax highlighting with multiple themes
- **file-saver**: Triggering file downloads for exported images
- **zustand**: Lightweight state management with persistence
- **@tanstack/react-query**: Server state management for API calls

### CDN Resources
- **DevIcon CDN**: Programming language logos (`https://cdn.jsdelivr.net/gh/devicons/devicon/icons/`)
- **Google Fonts**: Inter (UI text) and JetBrains Mono (code display)

### Build Tools
- **Vite**: Development server and production bundler
- **esbuild**: Server-side code bundling for production
- **Drizzle Kit**: Database migrations and schema management