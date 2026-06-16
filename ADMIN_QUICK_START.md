# Admin Portal - Quick Start Guide

## 🚀 Access Admin Dashboard

### URL
```
http://localhost:5173/admin/login
```

### Default Admin Credentials
```
Email:    admin@fintrack.com
Password: admin123
```

## 📋 What You Can Do

### 1. View All Users
- Navigate to **Users** tab (👥)
- See list of all registered users with:
  - Name and email
  - Active/Inactive status
  - Last login time and IP
  - Total login count + failed attempts
  - Transaction count
  - Account creation date
- **Search**: Type name or email to filter
- **Filter**: Show All / Active / Inactive users

### 2. Manage Users
For each user, you can:
- **👁 View Details**: See full user profile, login history, transactions, and financial stats
- **🚫 Deactivate**: Prevent user from logging in (reversible)
- **✅ Activate**: Re-enable a deactivated user
- **🗑 Delete**: Permanently remove user and all their data (irreversible)

### 3. Monitor Platform
Navigate to **Overview** tab (📊) to see:
- **User Metrics**: Total users, active users, inactive users, active today
- **Transaction Data**: Total transactions, total income, total expense, net flow
- **Activity Chart**: 7-day login activity visualization
- **Recent Events**: Latest login attempts with timestamps and IP addresses

### 4. View Login History
Navigate to **Login History** tab (🔐) to see:
- All login attempts (successful and failed)
- User email and name
- Exact timestamp
- IP address
- Success/failure status

## ⚙️ Key Features

### User Search & Filter
```
Scenario: Find all inactive users from March
1. Click Filter → "Inactive"
2. View shows only deactivated users
3. Use search if looking for specific user
```

### User Details
```
Scenario: Investigate a user's activity
1. Click 👁 button on user row
2. Modal shows:
   - Profile information
   - All login history
   - Recent transactions
   - Financial statistics
   - Login success/failure ratio
```

### Deactivate User
```
Scenario: Temporarily disable a user
1. Click 🚫 button on user row
2. User.isActive status flipped to false
3. User cannot log in anymore
4. All user data preserved
5. Can be reactivated later with ✅ button
```

### Delete User
```
Scenario: Permanently remove a user
1. Click 🗑 button on user row
2. Confirmation modal appears
3. Warning shows: "This will delete all their transactions, goals, portfolio data, and login history"
4. Confirm deletion
5. Result: User + all data permanently deleted
```

### Refresh Data
```
Scenario: Update statistics
1. Click "↻ Refresh" button in top-right
2. All stats, user list, and history reloaded
3. Reflects any changes since last load
```

## 📊 Dashboard Sections

### Overview Tab
- **Stat Cards** (8 metrics):
  - 👥 Total Users with active count
  - ✅ Active Users (can log in)
  - 🚫 Inactive Users (deactivated)
  - 🌐 Active Today (logged in in last 24h)
  - 💳 Total Transactions across platform
  - 📈 Total Income platform-wide
  - 📉 Total Expense platform-wide
  - 💰 Net Flow (income - expense)

- **7-Day Activity Chart**: Bar chart showing daily login count

- **Recent Login Events** (8 latest):
  - User name and email
  - Exact timestamp
  - Success/Failed status
  - IP address

### Users Tab
- **Searchable Table** with 7 columns:
  - User (name + email with avatar)
  - Status (Active/Inactive badge)
  - Last Login (time ago + IP)
  - Logins (total + failed count)
  - Transactions (count)
  - Joined (date)
  - Actions (👁 📍 🗑 buttons)

- **Filter Chips** above table:
  - All (total count)
  - Active (count)
  - Inactive (count)

### Login History Tab
- **Complete Log** of all login attempts
- **Columns**: User | Email | Time | Status | IP
- **Sorted** by most recent first
- **Status Badges**: Green ✓ for success, Red ✗ for failed

## 🔐 Security & Permissions

### What Admins Can Do
✅ View all users  
✅ View detailed user activity  
✅ Deactivate users  
✅ Delete users (with data cascade)  
✅ View platform statistics  
✅ View all login history  
✅ Access /admin dashboard  

### What Regular Users Cannot Do
❌ Access /admin or /admin/login  
❌ View other users' data  
❌ Deactivate other users  
❌ Delete other users  
❌ View platform statistics  
❌ View login history  

### What Admin Users Are Protected From
❌ Cannot be deactivated by other admins  
❌ Cannot be deleted by other admins  
❌ Require separate admin override for such actions  

## 💡 Common Tasks

### Task 1: Find Inactive Users
```
1. Go to Users tab
2. Click "Inactive" filter chip
3. View all deactivated users (if any)
4. Can reactivate with ✅ button if needed
```

### Task 2: Monitor Daily Activity
```
1. Go to Overview tab
2. Check "Active Today" metric
3. Compare with "Total Users"
4. View 7-day chart to see trends
```

### Task 3: Investigate Failed Logins
```
1. Go to Login History tab
2. Look for Red "✗ Failed" badges
3. Note the IP addresses and timestamps
4. Identify any suspicious patterns
```

### Task 4: Check User Financial Activity
```
1. Go to Users tab
2. Click 👁 on target user
3. View their financial stats:
   - Total Income
   - Total Expense
   - Net Savings
   - Transaction Count
4. See recent transactions
```

### Task 5: Remove Problem User
```
1. Go to Users tab
2. Search for user if needed
3. Click 🗑 delete button
4. Confirm in modal dialog
5. User and all data permanently deleted
```

## ⏱️ Token Information

- **Token Type**: JWT (JSON Web Token)
- **Expiration**: 8 hours
- **Storage**: localStorage.ft_admin_token
- **Auto-Renewal**: Happens on login
- **On Expiration**: System redirects to /admin/login

If your session expires:
1. You'll be redirected to admin login page
2. Enter credentials again
3. New token generated
4. Session restored

## 🐛 Troubleshooting

### Can't Login?
- Check email: admin@fintrack.com
- Check password: admin123
- Clear browser cache
- Try incognito/private window

### Stats Loading Forever?
- Click Refresh button
- Check browser console (F12) for errors
- Verify backend server running on localhost:4000

### Can't Delete User?
- User might be an admin (protected)
- Regular users cannot delete admin users
- Check confirmation dialog for details

### Data Seems Outdated?
- Click "↻ Refresh" button to reload all data
- Stats calculated on-demand
- Data should update within seconds

## 📞 Need Help?

Check the comprehensive documentation:
```
/ADMIN_FEATURE.md
```

Contains:
- Full API endpoint specifications
- Detailed component documentation
- Security architecture details
- Performance considerations
- Testing scenarios
- Troubleshooting guide

---

**Happy Administrating!** 🛡️
