# Vixter Admin Backoffice

A comprehensive admin dashboard for managing the Vixter platform.

## Features

- **Dashboard**: Real-time statistics and overview
- **User Management**: View, search, and manage user accounts (suspend/activate)
- **KYC Review**: Approve or reject user verification documents
- **Transaction Monitoring**: View and approve/deny withdrawal requests
- **Pack Content Moderation**: Remove inappropriate packs and content
- **Support Tickets**: View and reply to user support requests

## Security

This backoffice uses a separate `admins` collection in Firestore for authentication, providing an additional security layer separate from the main application.

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Firebase Admin Users

Before you can log in, you need to create admin users in Firestore:

1. Go to Firebase Console → Firestore Database
2. Create a new collection called `admins`
3. Add a document for each admin user with their UID as the document ID:

```
Collection: admins
Document ID: <your-firebase-user-uid>
Fields:
  - email: "admin@example.com"
  - name: "Admin Name"
  - createdAt: (timestamp)
```

**Important**: The document ID MUST be the Firebase Auth UID of the user you want to grant admin access to.

### 3. Create Admin User in Firebase Auth

1. Go to Firebase Console → Authentication
2. Add a new user with email and password
3. Copy the UID of this user
4. Use this UID as the document ID in the `admins` collection (step 2)

### 4. Run Development Server

```bash
npm run dev
```

The backoffice will be available at `http://localhost:5173`

### 5. Login

Use the credentials of the user you created in Firebase Authentication that also exists in the `admins` collection.

## Deployment to Vercel

### 1. Install Vercel CLI (if not already installed)

```bash
npm install -g vercel
```

### 2. Login to Vercel

```bash
vercel login
```

### 3. Deploy

```bash
npm run build
vercel --prod
```

Or push to GitHub and connect to Vercel:

1. Push code to GitHub repository
2. Go to Vercel Dashboard
3. Import the repository
4. Set build command: `npm run build`
5. Set output directory: `dist`
6. Deploy

## Project Structure

```
vixterBack/
├── src/
│   ├── config/
│   │   └── firebase.js          # Firebase configuration
│   ├── contexts/
│   │   └── AuthContext.jsx      # Admin authentication
│   ├── components/
│   │   ├── Layout.jsx           # Main layout with sidebar
│   │   ├── ProtectedRoute.jsx   # Route protection
│   │   ├── DataTable.jsx        # Reusable table
│   │   ├── Modal.jsx            # Modal component
│   │   ├── ImageViewer.jsx      # Document viewer
│   │   └── StatusBadge.jsx      # Status indicators
│   ├── pages/
│   │   ├── Login.jsx            # Login page
│   │   ├── Dashboard.jsx        # Statistics dashboard
│   │   ├── Users.jsx            # User management
│   │   ├── KYCReview.jsx        # KYC approval
│   │   ├── Transactions.jsx     # Transaction monitoring
│   │   ├── Packs.jsx            # Content moderation
│   │   └── Support.jsx          # Support tickets
│   └── styles/                  # CSS files
├── App.jsx                      # Main app with routing
└── main.jsx                     # Entry point
```

## Admin Features

### User Management
- View all users
- Search by name, email, or username
- Filter by account type, KYC status, or account status
- Suspend or activate user accounts

### KYC Review
- View pending KYC verification requests
- Review uploaded documents (ID front, back, selfie)
- Approve or reject KYC with reason
- View user CPF and personal information

### Transaction Monitoring
- View all transactions
- Filter by type (deposit, withdrawal, purchase)
- Approve withdrawal requests (manual payment)
- Deny withdrawals

### Pack Content Moderation
- View all content packs
- Preview pack images/videos
- Remove packs that violate content policy
- Restore removed packs
- Content policy enforcement:
  - No minors
  - No extreme violence or gore
  - No animal abuse
  - No drug abuse
  - No illegal content

### Support Tickets
- View all support tickets
- Filter by status (open, in progress, closed)
- Reply to tickets
- View attachments (images, PDFs)
- Close or reopen tickets

## Firestore Collections Used

- `admins` - Admin user UIDs (for authentication)
- `users` - All user accounts
- `wallets` - User wallet balances
- `transactions` - Transaction history
- `supportTickets` - Support tickets with replies
- `packs` - Content packs
- `services` - Service offerings

## Notes

- Email notifications are not implemented yet (to be added later)
- Withdrawal approvals only update status (manual payment processing required)
- Packs are visible by default (no pre-approval needed)

## Support

For issues or questions, contact the development team.
