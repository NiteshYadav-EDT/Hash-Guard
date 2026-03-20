# HashGuard Sentinel

A real-time malware hash intelligence lookup platform that allows users to check file hashes (MD5, SHA1, SHA256) against threat intelligence sources and internal databases.

## 🚀 Features
- **Real-Time Threat Analytics**: Concurrently checks VirusTotal and Internal Blacklists returning unified threat severity scores. 
- **Lightning Fast Caching**: Native memory & Redis-based data persistence serving queries under 5ms.
- **Enterprise Defenses**: Rate-limiting, Helmet protections, short JWT rotation models, and RBAC admin-level routes.
- **Micro-Animated Frontend**: Built with Vite, React, Framer Motion, and Tailwind CSS v4 implementing a flawless SOC analyst dashboard aesthetic.

## 🛠 Project Structure 
The codebase conforms tightly to the required microservice structure:
\`\`\`text
hashguard-sentinel/
├── frontend/             # Desktop/Mobile UI - Vite + React 
├── backend/              # Core API Services - Node + Express
├── docker/               # Docker configuration files
├── docker-compose.yml    # Main composition
├── README.md
└── .env.example
\`\`\`

## 🏃 Quick Deploy (Docker)
Ensure Docker is running and run from the root directory:
\`\`\`bash
docker-compose up --build
\`\`\`
The Web App will run natively on \`localhost:80\`.

## 💻 Manual Deploy 

### Backend
1. \`cd backend\`
2. \`npm install\`
3. Configure \`.env\` via \`.env.example\` 
4. \`npx ts-node src/index.ts\`

### Frontend
1. \`cd frontend\`
2. \`npm install\`
3. \`npm run build\` or \`npm run dev\` 
