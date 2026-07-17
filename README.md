# MBA Logical Reasoning

A React, TypeScript, and Vite learning application for MBA logical reasoning.

## Content

- Advanced Analogy
- Advanced Coding–Decoding
- Advanced Number & Alphabet Series
- Public theory and solved examples
- Authenticated assignments with automatic scoring and explanations
- Division-based student results and admin CSV export

## Local development

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
```

The build output is generated in `dist`.

## Vercel configuration

- Framework: Vite
- Build command: `npm run build`
- Output directory: `dist`
- Node.js: 22.x

## Data and authentication note

This version uses browser local storage for temporary accounts, sessions, and results. Data is scoped to one browser and is not shared across devices. A server-side authentication and database service is required before using the application for sensitive or institution-wide student data.
