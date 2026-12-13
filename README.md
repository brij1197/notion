# Notion Clone

**A Notion Clone built with Next.js, featuring AI-powered AutoComplete and Image Generation capabilities.**

## Getting Started

### Prerequisites

Make sure you have the following installed:

- Node.js 18 or higher
- PostgreSQL database
- Firebase project
- OpenAI API key
- Clerk account

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/your-username/notion-clone.git
   cd notion-clone
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   Create a `.env` file in the root directory and add the following variables:
   ```env
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your-clerk-publishable-key
   CLERK_SECRET_KEY=your-clerk-secret-key

   NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
   NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
   NEXT_PUBLIC_CLERK_SIGN_IN_FORCE_REDIRECT_URL=/dashboard
   NEXT_PUBLIC_CLERK_SIGN_UP_FORCE_REDIRECT_URL=/dashboard

   DATABASE_URL=your-database-url
   OPENAI_API_KEY=your-openai-api-key
   ```
   **Firebase Credentials (server only)**  
   Thumbnails are uploaded from the server with the Firebase Admin SDK. Create a service account
   (Firebase console > Project settings > Service accounts > Generate new private key) and add:
   ```env
   FIREBASE_PROJECT_ID=your-project-id
   FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxx@your-project-id.iam.gserviceaccount.com
   FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
   FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com
   ```
   Then deploy the locked-down Storage rules in `storage.rules` (paste them into
   Firebase console > Storage > Rules, or run `firebase deploy --only storage`).

   **Optional AI limits** (per user, defaults shown):
   ```env
   AI_COMPLETION_LIMIT_PER_HOUR=30
   AI_NOTEBOOK_LIMIT_PER_DAY=10
   ```

4. Create or update the database tables:
   ```bash
   npx drizzle-kit push
   ```

5. Run the development server:
   ```bash
   npm run dev
   ```

6. Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Technologies Used

- **Frontend**: Next.js, Shadcn
- **Backend**: Drizzle ORM, NeonDB
- **Authentication**: Clerk
- **AI Integration**: OpenAI (DALL-E), Vercel AI SDK
- **Storage**: Firebase Storage
- **Editor**: Tiptap Editor
