# Project Structure

This document outlines the frontend and backend organization of the gymReal application.

## 📁 Project Layout

```
gymReal/
├── frontend/          # Next.js frontend application
│   ├── app/           # Next.js App Router pages
│   ├── components/    # React components
│   ├── hooks/         # Custom React hooks
│   ├── lib/           # Utility functions
│   ├── public/        # Static assets
│   └── styles/        # CSS files
├── backend/           # Backend API (to be implemented)
└── README.md          # Main project README
```

## 📱 Frontend

All frontend code is currently implemented and functional. Located in the `frontend/` directory.

### Frontend Components

#### App Pages (`frontend/app/`)
- **`app/page.tsx`** - Main entry point, handles screen navigation and state
- **`app/layout.tsx`** - Root layout with metadata and theme setup
- **`app/globals.css`** - Global styles

#### UI Components (`frontend/components/`)
- **Screen Components:**
  - `login-form.tsx` - Login/authentication screen
  - `feed-screen.tsx` - Main feed displaying posts
  - `capture-screen.tsx` - Camera/post capture interface
  - `comments-screen.tsx` - Comments view for posts
  - `profile-screen.tsx` - User profile page
  - `post-confirmation-screen.tsx` - Post submission confirmation

- **Navigation & Layout:**
  - `bottom-nav.tsx` - Bottom navigation bar
  - `feed-top-bar.tsx` - Top bar for feed screen

- **Content:**
  - `post-card.tsx` - Individual post display component

- **Theme:**
  - `theme-provider.tsx` - Theme context provider

#### UI Library (`frontend/components/ui/`)
Reusable UI components built with Radix UI and Tailwind CSS:
- Form components (button, input, textarea, select, checkbox, etc.)
- Layout components (card, dialog, sheet, drawer, etc.)
- Feedback components (toast, alert, progress, spinner, etc.)
- Navigation components (tabs, navigation-menu, breadcrumb, etc.)
- And many more...

#### Hooks (`frontend/hooks/`)
- `use-mobile.ts` - Mobile detection hook
- `use-toast.ts` - Toast notification hook

#### Utilities (`frontend/lib/`)
- `utils.ts` - Shared utility functions (e.g., `cn()` for class merging)

#### Styles
- `frontend/app/globals.css` - Global CSS styles
- `frontend/styles/globals.css` - Additional global styles

#### Assets (`frontend/public/`)
- Placeholder images and logos
- User avatars
- Sample workout images

### Frontend Configuration
- `frontend/components.json` - shadcn/ui component configuration
- `frontend/tsconfig.json` - TypeScript configuration
- `frontend/next.config.mjs` - Next.js configuration
- `frontend/postcss.config.mjs` - PostCSS configuration
- `frontend/package.json` - Dependencies and scripts

---

## 🔧 Backend

Backend is not yet implemented. This section is reserved for future backend development. Located in the `backend/` directory.

### Backend Structure (Planned)

The backend will be a separate service with its own structure. See `backend/README.md` for details.

**Planned Endpoints:**
- Authentication endpoints
  - Login
  - Sign up
  - Logout
  - Token refresh
  
- Post management
  - GET `/api/posts` - Fetch all posts
  - POST `/api/posts` - Create new post
  - GET `/api/posts/:id` - Get single post
  - PUT `/api/posts/:id` - Update post
  - DELETE `/api/posts/:id` - Delete post
  
- User management
  - GET `/api/users/:id` - Get user profile
  - PUT `/api/users/:id` - Update user profile
  
- Comment management
  - GET `/api/comments?postId=:id` - Get comments for a post
  - POST `/api/comments` - Create comment
  - DELETE `/api/comments/:id` - Delete comment

### Backend Services (To be created)
- Database models and schemas
- Authentication service
- Post service
- User service
- Comment service
- File upload service (for images)

### Backend Configuration (To be added)
- Database configuration
- Environment variables (`.env`)
- API middleware
- Error handling
- Validation schemas

---

## 🚀 Running the Application

### Frontend Development

1. Navigate to the frontend directory:
   ```powershell
   cd frontend
   ```

2. Install dependencies (if not already done):
   ```powershell
   npm install
   ```

3. Run the development server:
   ```powershell
   npm run dev
   ```

The app will be available at `http://localhost:3000`

### Production Build

From the `frontend/` directory:
```powershell
npm run build
npm start
```

### Backend Development

Backend setup instructions will be added here once implementation begins.

---

## 📝 Notes

- This is a Next.js 16 application using the App Router
- Frontend is fully functional with mock data (located in `frontend/`)
- Backend will be a separate service (located in `backend/`)
- All components use TypeScript for type safety
- Styling is done with Tailwind CSS
- Frontend and backend are completely separated for easier team collaboration

