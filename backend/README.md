# Backend

This directory contains the backend API and server code.

## Structure (To be implemented)

```
backend/
├── src/
│   ├── controllers/     # Request handlers
│   ├── models/          # Data models
│   ├── routes/          # API route definitions
│   ├── services/        # Business logic
│   ├── middleware/      # Custom middleware
│   └── utils/           # Utility functions
├── config/              # Configuration files
├── tests/               # Test files
└── package.json         # Backend dependencies
```

## Planned Features

- User authentication & authorization
- Post management (CRUD operations)
- Comment system
- User profiles
- Image upload handling
- Database integration

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- A Supabase project (sign up at [supabase.com](https://supabase.com))

### Database Setup

**IMPORTANT:** You need to create the database tables in Supabase before the backend can work.

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor** (in the left sidebar)
3. Click **New Query**
4. Copy the entire contents of `../database_schema.sql` from the project root
5. Paste it into the SQL Editor
6. Click **Run** (or press `Ctrl+Enter`)

This will create all the required tables:
- `streaks` - User streak tracking
- `profiles` - User profile information
- `posts` - Daily workout posts
- `post_media` - Post images/media
- `comments` - Post comments
- `follows` - User follow relationships
- `likes` - Post likes

### Environment Variables

Create a `.env` file in the project root (same level as `backend/` and `frontend/`) with:

```env
SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
SUPABASE_ANON_KEY=your_anon_key
FRONTEND_URL=http://localhost:3000
```

You can find these values in your Supabase project settings under **API**.

### Install Dependencies

```bash
cd backend
npm install
```

### Run the Server

```bash
npm start
```

