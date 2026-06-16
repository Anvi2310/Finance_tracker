# 🎯 Demo User Accounts for Admin Management

## Overview

Admin can now manage **5 demo user accounts** in the Admin Dashboard. These accounts demonstrate various states (active, inactive) and have transaction history for realistic testing.

---

## 🔐 Admin Access

### Login as Admin
```
URL:      http://localhost:5173/admin/login
Email:    admin@fintrack.com
Password: admin123
```

After login, go to **Users** tab (👥) to see all demo accounts.

---

## 📊 Demo Accounts

### 1. ✅ John Smith (ACTIVE)
```
Email:        john.smith@example.com
Password:     password123
Status:       ✅ ACTIVE
Joined:       March 15, 2026
Transactions: 8
Balance:      ₹83,451

What Admin Can Do:
- View John's profile and activity
- See his 8 transactions
- Deactivate his account (prevent login)
- Delete his account (remove all data)
```

**John's Data**:
- Salary: ₹75,000 (income)
- Freelance Project: ₹15,000 (income)
- Various expenses: Groceries, Coffee, Uber, Netflix, Gym
- Net Balance: ₹83,451

---

### 2. ✅ Sarah Johnson (ACTIVE)
```
Email:        sarah.johnson@example.com
Password:     demo@123
Status:       ✅ ACTIVE
Joined:       February 10, 2026
Transactions: 6
Balance:      ₹68,800

What Admin Can Do:
- View Sarah's profile and activity
- See her 6 transactions
- Inspect her spending patterns
- Deactivate or delete if needed
```

**Sarah's Data**:
- Salary: ₹65,000 (income)
- Bonus: ₹25,000 (income)
- Expenses: Flight, Medical, Course, Groceries
- Net Balance: ₹68,800

---

### 3. 🚫 Mike Davis (INACTIVE)
```
Email:        mike.davis@example.com
Password:     user123
Status:       🚫 INACTIVE (Deactivated)
Joined:       January 20, 2026
Transactions: 0 (No activity)

What Admin Can Do:
- View Mike's profile (locked account)
- Reactivate account (✅ button) to let him login again
- Delete account (remove completely)
- Note: Cannot login while inactive
```

**Why Inactive?**
- Account deactivated by admin
- Demonstrates admin control over user access

---

### 4. ✅ Emily Brown (ACTIVE - New User)
```
Email:        emily.brown@example.com
Password:     test@456
Status:       ✅ ACTIVE
Joined:       April 22, 2026 (Recently joined)
Transactions: 3
Balance:      ₹46,150

What Admin Can Do:
- Monitor new user activity
- View onboarding transactions
- Track early spending patterns
- Deactivate or delete if needed
```

**Emily's Data**:
- Initial Salary: ₹55,000 (income)
- Work Desk Setup: ₹8,000 (expense)
- Welcome Lunch: ₹850 (expense)
- Net Balance: ₹46,150

---

### 5. 🚫 Robert Wilson (INACTIVE)
```
Email:        robert.wilson@example.com
Password:     jane789
Status:       🚫 INACTIVE (Deactivated)
Joined:       April 1, 2026
Transactions: 0

What Admin Can Do:
- View Robert's profile
- Reactivate account to restore access
- Delete account permanently
- Demonstrate inactive user management
```

---

## 🎮 Testing Admin Management Features

### Test 1: View Active Users
```
1. Login as admin (admin@fintrack.com / admin123)
2. Go to Users tab (👥)
3. You should see:
   ✅ John Smith - ACTIVE
   ✅ Sarah Johnson - ACTIVE
   ✅ Emily Brown - ACTIVE
   🚫 Mike Davis - INACTIVE
   🚫 Robert Wilson - INACTIVE
```

### Test 2: Search for a User
```
1. On Users tab, type "John" in search box
2. Table filters to show only John Smith
3. Clear search to see all users again
```

### Test 3: Filter by Status
```
1. Click "Active" chip → Shows 3 active users
2. Click "Inactive" chip → Shows 2 inactive users
3. Click "All" chip → Shows all 5 users
```

### Test 4: View User Details
```
1. Click 👁 button on any user (e.g., John Smith)
2. Modal opens showing:
   - Profile information
   - Login history
   - Transactions (if any)
   - Financial statistics
3. Close modal with ✕ button
```

### Test 5: Deactivate an Active User
```
1. Find John Smith (ACTIVE)
2. Click 🚫 button (red, currently says "ACTIVE")
3. Confirm in popup
4. Status changes to "🚫 INACTIVE"
5. John can no longer login
6. All his data is preserved
```

### Test 6: Reactivate an Inactive User
```
1. Find Mike Davis (currently INACTIVE)
2. Click ✅ button (green, currently says "INACTIVE")
3. Status changes back to "✅ ACTIVE"
4. Mike can now login again
```

### Test 7: Delete a User
```
1. Find Robert Wilson (or any user)
2. Click 🗑 button
3. Confirmation dialog appears with warning
4. Click "Delete Permanently"
5. User removed completely
6. All their data deleted (cascade)
```

### Test 8: Monitor Dashboard Statistics
```
1. Go to Overview tab (📊)
2. See statistics updated:
   - Total Users: 5
   - Active Users: 3
   - Inactive Users: 2
   - Total Transactions: 71
   - Income/Expense breakdown
```

---

## 💡 Admin Control Capabilities

### Actions on Active Users
- ✅ View full profile
- ✅ See transaction history
- ✅ Inspect login history
- ✅ View financial statistics
- ✅ **Deactivate** (prevent login)
- ✅ **Delete** (permanent removal)

### Actions on Inactive Users
- ✅ View full profile (read-only)
- ✅ See transaction history
- ✅ Inspect login history
- ✅ **Reactivate** (restore login access)
- ✅ **Delete** (permanent removal)

### Admin Cannot
- ❌ Delete other admin accounts
- ❌ Deactivate admin accounts
- ❌ Modify transaction data directly
- ❌ Change user passwords

---

## 📈 Demo User Scenarios

### Scenario 1: Monitor Active User
```
Admin wants to check John Smith's activity:
1. Go to Users tab
2. Click 👁 on John Smith
3. View his profile, login history, and transactions
4. See he has healthy balance of ₹83,451
5. Close modal
```

### Scenario 2: Disable Problematic Account
```
Admin wants to temporarily disable Mike Davis:
1. Find Mike Davis (already inactive for demo)
2. View his profile to see why
3. Keep him deactivated to prevent abuse
4. Can reactivate later if needed
```

### Scenario 3: New User Onboarding
```
Admin monitors Emily Brown's first transactions:
1. Go to Users tab
2. Click 👁 on Emily Brown
3. See her recent transactions and balance
4. Check if transactions are appropriate
5. See she's settling in well (₹46,150 balance)
```

### Scenario 4: User Account Termination
```
Admin needs to permanently remove Robert Wilson:
1. Find Robert Wilson
2. Click 🗑 button
3. Read warning about cascade deletion
4. Confirm deletion
5. User and all associated data removed
```

---

## 🔍 What Each Demo User Shows

### John Smith
- **Active user** with regular transactions
- **Diverse spending**: Food, travel, subscriptions, health, shopping
- **Income sources**: Salary and freelance
- **Realistic balance**: ₹83,451
- **Use Case**: Testing active user management

### Sarah Johnson
- **Long-term user** (joined February)
- **Major expenses**: Flight, medical, online course
- **Bonus income**: Shows variable income
- **Professional spending**: Office related
- **Use Case**: Testing high-value transactions

### Mike Davis
- **Inactive/deactivated** account
- **Long-time user** (joined January)
- **No recent activity**: Can reactivate to resume
- **Use Case**: Testing account deactivation

### Emily Brown
- **Recently joined** (April 22)
- **New user onboarding**: Small transaction set
- **Work-related**: Office setup expense
- **Use Case**: Testing new user monitoring

### Robert Wilson
- **Inactive account** with no transactions
- **Demonstration**: Clean inactive user
- **Use Case**: Testing account deletion

---

## 🚀 Quick Admin Tasks

### Task: Find all active users
```
1. Click "Active" filter
2. See: John, Sarah, Emily (3 users)
```

### Task: Check platform activity
```
1. Go to Overview tab
2. See 71 total transactions
3. View income/expense breakdown
4. Check 7-day activity chart
```

### Task: View user spending pattern
```
1. Click 👁 on John Smith
2. See all 8 transactions
3. Notice spending categories
4. See login history
```

### Task: Manage account access
```
1. Find Mike Davis (INACTIVE)
2. Click ✅ to reactivate
3. He can now login
4. Click 🚫 to deactivate again
```

### Task: Permanently remove user
```
1. Find Robert Wilson
2. Click 🗑
3. Confirm deletion
4. Account removed with all data
```

---

## 📝 Admin Checklist

Use this checklist when testing admin features:

- [ ] Login to admin portal
- [ ] View all 5 demo users
- [ ] Search for specific user
- [ ] Filter by active/inactive status
- [ ] Click details on John Smith
- [ ] Review his transaction history
- [ ] Deactivate an active user
- [ ] Reactivate an inactive user
- [ ] View platform overview stats
- [ ] Check login history
- [ ] Test delete function
- [ ] Verify cascade deletion

---

## 🎓 Learning Outcomes

After testing these demo accounts, you'll understand:

✅ How to view all platform users  
✅ How to search and filter users  
✅ How to inspect user activity  
✅ How to activate/deactivate accounts  
✅ How to permanently delete users  
✅ How admin controls work  
✅ How user data flows through the system  
✅ How to monitor platform statistics  

---

## 🔒 Security Notes

- Admin password stored as bcryptjs hash
- Regular users cannot access admin features
- Only authenticated admins can manage users
- Deactivated users cannot login
- Deleted users' data is permanently removed
- All actions logged in login history

---

## 📞 Quick Reference

| Account | Email | Password | Status | Txns |
|---------|-------|----------|--------|------|
| Admin | admin@fintrack.com | admin123 | ✅ | - |
| John Smith | john.smith@example.com | password123 | ✅ | 8 |
| Sarah Johnson | sarah.johnson@example.com | demo@123 | ✅ | 6 |
| Mike Davis | mike.davis@example.com | user123 | 🚫 | 0 |
| Emily Brown | emily.brown@example.com | test@456 | ✅ | 3 |
| Robert Wilson | robert.wilson@example.com | jane789 | 🚫 | 0 |

---

## ✨ Next Steps

1. **Test as Admin**: Log in with admin@fintrack.com / admin123
2. **Explore Users**: Go to Users tab and see all accounts
3. **Manage Accounts**: Try activating/deactivating users
4. **Review Data**: Click details to see transaction history
5. **Test Features**: Use search, filter, delete, etc.

Enjoy testing the Admin User Management system! 🎉
