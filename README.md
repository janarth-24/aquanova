# Califnco Water Purifier E-Commerce System

A complete full-stack Water Purifier E-Commerce platform built with **React Native (Expo + Expo Router + TypeScript)**, **React (Vite + TypeScript)**, **Firebase (Auth, Firestore, Cloud Functions, FCM)**, **Razorpay (Test Mode)**, **OpenStreetMap**, **Cloudinary**, and **n8n AI Instagram Automation**.

## Project Structure

- `shared/` — Shared TypeScript interfaces and status/role types (`@califnco/shared`).
- `mobile/` — Customer & Dealer Mobile App (Expo Router + TypeScript).
- `admin/` — Responsive Admin Web Panel (React + Vite + TypeScript).
- `backend/` — Firebase project (`firestore.rules`, `firestore.indexes.json`, `functions/`).
- `automation/` — n8n workflow JSON, Google Sheets template, and Instagram Graph API guide.

## Local Development

### 1. Environment Variables
- Copy `admin/.env.example` → `admin/.env`
- Copy `mobile/.env.example` → `mobile/.env`
- Copy `backend/functions/.env.example` → `backend/functions/.env` (for Razorpay test keys & optional Email/SMS webhooks)

### 2. Run Admin Web Panel
```bash
cd admin
npm install
npm run dev
```

### 3. Run Mobile App
```bash
cd mobile
npm install
npx expo start
```

### 4. Build & Typecheck Verification
```bash
cd shared && npm run typecheck
cd backend/functions && npm run build
cd admin && npm run build
cd mobile && npx tsc --noEmit
```

## Security Highlights
- **Role-Based Access Control:** `firestore.rules` blocks self-promotion to `admin` or `dealer`.
- **Server-Side Pricing & Stock:** `createOrder` Cloud Function calculates retail/wholesale prices, 18% GST, delivery fees, and deducts stock inside an atomic Firestore transaction.
- **Razorpay HMAC Verification:** `verifyRazorpayPayment` verifies cryptographic signatures using `RAZORPAY_KEY_SECRET` on the server only.

## Output Screenshots

### Admin Web Panel (Dashboard & Analytics)
![Admin Dashboard](docs/screenshots/admin-dashboard.png)

### Customer & Dealer Mobile App (Home & Catalog)
![Mobile Home](docs/screenshots/mobile-home.png)
![Mobile Catalog](docs/screenshots/mobile-catalog.png)

## Deployment
- **Admin Panel (Vercel):** `cd admin && vercel --prod` (configured with `admin/vercel.json`).
- **Backend (Firebase):** `cd backend && firebase deploy --only firestore,functions`.
- **Android APK (EAS Build):** `cd mobile && eas build -p android --profile preview` (configured with `mobile/eas.json`).
- **n8n Automation:** Import `automation/califnco-instagram-workflow.json` into n8n Cloud/Railway/Docker.
