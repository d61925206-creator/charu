// Utility Functions

// Authentication
function getCurrentUser() {
    try {
        return JSON.parse(localStorage.getItem('cvms_current_user'));
    } catch (e) {
        return null;
    }
}

function setCurrentUser(user) {
    localStorage.setItem('cvms_current_user', JSON.stringify(user));
}

function logout() {
    localStorage.removeItem('cvms_current_user');
}

function isLoggedIn() {
    return getCurrentUser() !== null;
}

function requireRole(role) {
    const user = getCurrentUser();
    if (!user || user.role !== role) {
        window.location.href = '/login.html';
        return false;
    }
    return true;
}

// User Registration
function registerUser(email, password, name, role) {
    const users = DB.getAll('users');
    
    // Check if email exists
    if (users.some(u => u.email === email)) {
        throw new Error('Email already registered');
    }

    const newUser = DB.create('users', {
        email,
        password, // In production, hash this!
        name,
        role, // 'parent', 'hospital', 'admin'
        createdAt: new Date().toISOString()
    });

    return newUser;
}

function loginUser(email, password) {
    const users = DB.getAll('users');
    const user = users.find(u => u.email === email && u.password === password);
    
    if (!user) {
        throw new Error('Invalid email or password');
    }

    setCurrentUser(user);
    return user;
}

// Vaccine Checks
function checkUpcomingVaccines() {
    const user = getCurrentUser();
    if (!user || user.role !== 'parent') return;

    const children = DB.where('children', c => c.parentId === user.id);
    const today = new Date();

    children.forEach(child => {
        const pending = DB.where('vaccinations', v => v.childId === child.id && v.status === 'pending');

        pending.forEach(v => {
            const scheduled = new Date(v.scheduledDate);
            const diffTime = scheduled - today;
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

            // Only send once per day
            const notifKey = `notif_${v.id}_${new Date().toISOString().split('T')[0]}`;
            if (localStorage.getItem(notifKey)) return;

            if (diffDays <= 7 && diffDays > 0) {
                Notifications.send(
                    user.id,
                    "Upcoming Vaccine 💉",
                    `${child.name} is due for ${v.vaccine} in ${diffDays} days.`,
                    'warning'
                );
                localStorage.setItem(notifKey, 'true');
            } else if (diffDays <= 0) {
                Notifications.send(
                    user.id,
                    "Overdue Vaccine 🚨",
                    `${child.name} has missed the ${v.vaccine} dose!`,
                    'error'
                );
                localStorage.setItem(notifKey, 'true');
            }
        });
    });
}

// Date formatting
function formatDate(date, format = 'DD/MM/YYYY') {
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();

    if (format === 'DD/MM/YYYY') return `${day}/${month}/${year}`;
    if (format === 'YYYY-MM-DD') return `${year}-${month}-${day}`;
    if (format === 'DD MMM YYYY') {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${day} ${months[d.getMonth()]} ${year}`;
    }
    return d.toLocaleDateString();
}

// Calculate age
function calculateAge(dateOfBirth) {
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }

    return age;
}

// Modal functions
function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) {
        modal.classList.add('active');
    }
}

function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) {
        modal.classList.remove('active');
    }
}

// Animate counter
function animateCounter(element, target, duration = 1000) {
    let current = 0;
    const increment = target / (duration / 16);
    const interval = setInterval(() => {
        current += increment;
        if (current >= target) {
            element.textContent = target;
            clearInterval(interval);
        } else {
            element.textContent = Math.floor(current);
        }
    }, 16);
}

// Show notification
function showNotification(message, type = 'info') {
    Notifications.showToast(type === 'error' ? '⚠️ Error' : '✓ Success', message, type);
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    checkUpcomingVaccines();
});
