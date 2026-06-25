# CarbonLedger 🌱

> **CarbonLedger is an AI-powered financial bank for your emissions. Built on Gemini, it gamifies sustainability through autonomous receipt scanning, smart AI eco-swaps, and dynamic carbon credit scoring.**

Climate change often induces a sense of "eco-anxiety"—a feeling that the problem is too abstract and large for individual actions to matter. While people enthusiastically optimize a three-digit financial credit score, their environmental impact remains invisible. **CarbonLedger** bridges this gap. By combining cutting-edge LLM capabilities with a beautiful, gamified UI, CarbonLedger makes shrinking your footprint rewarding, intuitive, and highly engaging.

---

## 🌟 Key Features

### 🤖 Conversational "Carbon Banker" Onboarding
Instead of filling out boring, static forms, users are greeted by an intelligent AI Carbon Banker. This AI converses with the user to understand their lifestyle—diet, commute, shopping habits—and autonomously extracts a structured JSON profile. Based on this, the AI calculates a personalized, realistic monthly $CO_2$ budget and assigns the user a "Carbon Archetype" (e.g., *Urban Commuter*, *Eco-Warrior*).

### 📸 Multi-Modal Receipt Scanning
Tracking emissions shouldn't feel like a chore. Users can upload a photo of a messy, crumpled grocery or shopping receipt. Using Google Gemini 2.5 Flash's powerful vision capabilities, CarbonLedger instantly:
1. Performs OCR to read the items.
2. Identifies and categorizes the products.
3. Estimates the exact kilogram $CO_2$ equivalent for each item.
4. Logs it directly into the user's transaction ledger.

### 📈 Dynamic Carbon Credit Score Engine
CarbonLedger evaluates user behavior to generate a dynamic score ranging from 300 to 850 (similar to a FICO score). The proprietary algorithm actively rewards behavioral improvements by weighing:
- **Budget Adherence:** Staying under the AI-assigned monthly limits.
- **Emission Trends:** Analyzing week-over-week trajectory to reward consistent reduction.
- **Green Actions:** The frequency of logging sustainable "Smart Swaps".

### 🏦 The Savings Ledger & AI Statements
When users successfully swap a high-emission activity for a low-emission one (e.g., taking the metro instead of a cab), the $CO_2$ saved is deposited into a "Savings Ledger." At the end of every month, the AI analyzes the user's ledger and generates a personalized "Banker's Note"—a comprehensive text summary detailing their environmental trajectory, congratulating wins, and offering actionable insights for the next month.

---

## 🛠 Architecture & Tech Stack

CarbonLedger is built using a modern, fully decoupled full-stack architecture to ensure scalability, security, and extremely fast UI interactions.

### Artificial Intelligence
*   **Google Gemini 2.5 Flash API:** The core foundational model powering all reasoning, natural language processing, and OCR vision tasks.
*   **Google Genkit:** The powerful AI orchestration framework utilized to manage multi-turn chat sessions, handle tool-calling, parse multi-modal receipt inputs, and enforce strict structured JSON outputs from the LLM.

### Frontend
*   **React & TypeScript:** For a robust, component-based, and strictly-typed UI architecture.
*   **Vite:** For ultra-fast development tooling and optimized production bundling.
*   **Tailwind CSS:** For a sleek, responsive, and highly customizable dark-mode aesthetic.
*   **Framer Motion:** For premium micro-animations and seamless page transitions that make the app feel alive.
*   **Recharts:** For clear, interactive data visualization of emission trends.

### Backend & Database
*   **Node.js & Express.js:** A lightweight, RESTful backend architecture.
*   **Firebase Cloud Firestore:** A NoSQL document database used to securely store hierarchical user profiles, transaction ledgers, and generated AI statements.
*   **Firebase Authentication:** For secure, seamless user sign-ins (Google OAuth / Email).

### Hosting & DevOps
*   **Microsoft Azure App Service:** The Node.js API backend is containerized and hosted on a scalable Azure Linux instance.
*   **Firebase Hosting:** The React frontend is bundled and deployed to Firebase's global CDN for lightning-fast delivery.
*   **GitHub Actions:** Continuous Integration and Continuous Deployment (CI/CD) pipelines connected directly to the Azure backend.

---

## ⚙️ Local Development Setup

### Prerequisites
- **Node.js** (v20 LTS or higher)
- A **Firebase Project** with Firestore and Authentication enabled.
- A **Google Gemini API Key**.

### 1. Clone the repository
```bash
git clone https://github.com/YOUR_USERNAME/carbonledger.git
cd carbonledger
```

### 2. Install dependencies
```bash
npm install
```

### 3. Environment Configuration
Create a `.env` file in the root directory and add your environment variables:
```env
VITE_API_URL=http://localhost:3000
```
*Note: Ensure your Firebase `serviceAccountKey.json` is placed in the root directory so the backend can securely authenticate with your Firestore database.*

### 4. Start the Application
Run the full-stack application. Our setup utilizes a Vite middleware wrapper around the Express server for seamless local development:
```bash
npm run dev
```
The application will instantly be available at `http://localhost:3000`.

---

## 🔮 What's Next?
- **Financial API Integration:** Integrating with APIs like Plaid to automatically pull and categorize bank and credit card transactions for zero-friction tracking.
- **Offset Integrations:** Allowing users to seamlessly purchase verified carbon offsets to neutralize their remaining footprint directly from their "Savings Bank."
- **Community Leaderboards:** Household pooling and social features to encourage friendly competition.

---
*Built with ❤️ to gamify sustainability.*
