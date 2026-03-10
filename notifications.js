// Notification System
const Notifications = {
    send(userId, title, message, type = 'info') {
        const notes = DB.getAll('notifications');
        const newNote = {
            id: Date.now().toString(),
            userId,
            title,
            message,
            type, // 'info', 'success', 'warning', 'error'
            status: 'unread',
            timestamp: new Date().toISOString()
        };
        notes.unshift(newNote); // Latest first
        localStorage.setItem('cvms_notifications', JSON.stringify(notes));
        this.showToast(title, message, type);
        this.updateBell();
    },

    // Send appointment notification
    sendAppointmentNotification(userId, appointment, reminderType = 'reminder') {
        let title, message, type;
        
        if (reminderType === 'scheduled') {
            title = '📅 Appointment Scheduled';
            message = `Appointment for ${appointment.childName} on ${new Date(appointment.date).toLocaleDateString('en-IN')} at ${appointment.time}`;
            type = 'success';
        } else if (reminderType === 'upcoming-24h') {
            title = '⏰ Appointment Tomorrow';
            message = `${appointment.childName}'s vaccination appointment is tomorrow at ${appointment.time}`;
            type = 'warning';
        } else if (reminderType === 'upcoming-1h') {
            title = '🔔 Appointment Starting Soon';
            message = `${appointment.childName}'s appointment starts in 1 hour!`;
            type = 'warning';
        } else if (reminderType === 'reminder') {
            title = '📋 Appointment Reminder';
            message = `Don't forget: ${appointment.childName} has a vaccination appointment scheduled`;
            type = 'info';
        }
        
        this.send(userId, title, message, type);
    },

    // Send schedule update notification
    sendScheduleNotification(userId, vaccine, scheduledDate, action = 'updated') {
        let title, message, type;
        
        if (action === 'updated') {
            title = '📅 Schedule Updated';
            message = `${vaccine} schedule has been updated for ${new Date(scheduledDate).toLocaleDateString('en-IN')}`;
            type = 'info';
        } else if (action === 'overdue') {
            title = '⚠️ Overdue Vaccination';
            message = `${vaccine} is overdue since ${new Date(scheduledDate).toLocaleDateString('en-IN')}`;
            type = 'error';
        } else if (action === 'upcoming') {
            title = '📌 Upcoming Vaccination';
            message = `${vaccine} is scheduled for ${new Date(scheduledDate).toLocaleDateString('en-IN')}`;
            type = 'info';
        }
        
        this.send(userId, title, message, type);
    },

    // Schedule appointment reminder
    scheduleAppointmentReminder(appointment, reminderMinutesBefore = 24 * 60) {
        const appointmentTime = new Date(`${appointment.date}T${appointment.time}`);
        const reminderTime = new Date(appointmentTime.getTime() - reminderMinutesBefore * 60 * 1000);
        const now = new Date();
        
        if (reminderTime > now) {
            const timeUntilReminder = reminderTime.getTime() - now.getTime();
            
            setTimeout(() => {
                this.sendAppointmentNotification(appointment.userId, appointment, 'upcoming-24h');
            }, timeUntilReminder);
            
            return true;
        }
        return false;
    },

    showToast(title, message, type) {
        const toast = document.createElement('div');
        toast.className = `toast active toast-${type}`;
        toast.innerHTML = `
            <div style="font-weight:bold; margin-bottom:4px;">${title}</div>
            <div style="font-size:0.875rem; opacity:0.9;">${message}</div>
        `;
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 4000);
    },

    getUnreadCount(userId) {
        return DB.where('notifications', n => n.userId === userId && n.status === 'unread').length;
    },

    updateBell() {
        const user = getCurrentUser();
        if (!user) return;
        
        const bellDot = document.querySelector('.bell-dot');
        const unreadCount = this.getUnreadCount(user.id);
        
        if (bellDot) {
            if (unreadCount > 0) {
                bellDot.classList.add('active');
            } else {
                bellDot.classList.remove('active');
            }
        }
    },

    renderPanel() {
        const user = getCurrentUser();
        if (!user) return;

        const notes = DB.where('notifications', n => n.userId === user.id);
        const panel = document.querySelector('.notification-panel');
        
        if (!panel) return;

        if (notes.length === 0) {
            panel.innerHTML = '<div style="padding:20px; text-align:center; color:#999;">No notifications yet</div>';
            return;
        }

        panel.innerHTML = notes.map(note => `
            <div class="notification-item ${note.status === 'unread' ? 'unread' : ''}">
                <div style="font-weight:600; margin-bottom:4px;">${note.title}</div>
                <div style="color:#666; margin-bottom:4px;">${note.message}</div>
                <div style="font-size:0.75rem; color:#999;">${new Date(note.timestamp).toLocaleString()}</div>
            </div>
        `).join('');
    },

    toggle() {
        const panel = document.querySelector('.notification-panel');
        if (panel) {
            panel.classList.toggle('active');
            if (panel.classList.contains('active')) {
                this.renderPanel();
            }
        }
    },

    // Check for upcoming appointments and send reminders
    checkUpcomingAppointments(userId) {
        const appointments = DB.where('appointments', a => a.userId === userId && a.status !== 'completed');
        const now = new Date();
        
        appointments.forEach(appointment => {
            const appointmentTime = new Date(`${appointment.date}T${appointment.time}`);
            const hoursUntil = (appointmentTime.getTime() - now.getTime()) / (1000 * 60 * 60);
            
            // Send reminder if within 24 hours and hasn't been reminded
            if (hoursUntil > 0 && hoursUntil <= 24 && !appointment.reminderSent24h) {
                this.sendAppointmentNotification(userId, appointment, 'upcoming-24h');
                DB.update('appointments', appointment.id, { reminderSent24h: true });
            }
            
            // Send 1-hour reminder
            if (hoursUntil > 0 && hoursUntil <= 1 && !appointment.reminderSent1h) {
                this.sendAppointmentNotification(userId, appointment, 'upcoming-1h');
                DB.update('appointments', appointment.id, { reminderSent1h: true });
            }
        });
    },

    // Check vaccinations due soon and send schedule notifications
    checkUpcomingVaccinations(userId, childId) {
        const vaccinations = DB.where('vaccinations', v => v.childId === childId && v.status === 'pending');
        const now = new Date();
        
        vaccinations.forEach(vaccination => {
            const scheduledDate = new Date(vaccination.scheduledDate);
            const daysUntil = (scheduledDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
            
            // Send notification for vaccinations due within 7 days
            if (daysUntil > 0 && daysUntil <= 7 && !vaccination.reminderSent) {
                this.sendScheduleNotification(userId, vaccination.vaccineName, scheduledDate, 'upcoming');
                DB.update('vaccinations', vaccination.id, { reminderSent: true });
            }
            
            // Alert for overdue vaccinations
            if (daysUntil < 0 && vaccination.status === 'pending') {
                this.sendScheduleNotification(userId, vaccination.vaccineName, scheduledDate, 'overdue');
                DB.update('vaccinations', vaccination.id, { status: 'overdue' });
            }
        });
    }
};

// Initialize notifications on load
document.addEventListener('DOMContentLoaded', () => {
    Notifications.updateBell();
    
    // Check for reminders every 5 minutes
    const userId = localStorage.getItem('userId');
    if (userId) {
        setInterval(() => {
            Notifications.checkUpcomingAppointments(userId);
            const childId = localStorage.getItem('currentChildId');
            if (childId) {
                Notifications.checkUpcomingVaccinations(userId, childId);
            }
        }, 5 * 60 * 1000);
    }
});
