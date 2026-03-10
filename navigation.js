// Navigation System
const Navigation = {
    // Define all pages
    pages: {
        'index': { title: 'Home', path: 'index.html', icon: '🏠' },
        'demo': { title: 'Demo', path: 'demo.html', icon: '🎬' },
        'dashboard': { title: 'Dashboard', path: 'dashboard.html', icon: '📊' },
        'children': { title: 'Children', path: 'children.html', icon: '👶' },
        'vaccinations': { title: 'Vaccinations', path: 'vaccinations.html', icon: '💉' },
        'appointments': { title: 'Appointments', path: 'appointments.html', icon: '📅' },
        'certificates': { title: 'Certificates', path: 'certificates.html', icon: '📜' },
        'profile': { title: 'Profile', path: 'profile.html', icon: '👤' },
        'settings': { title: 'Settings', path: 'settings.html', icon: '⚙️' },
        'help': { title: 'Help', path: 'help.html', icon: '❓' },
        'login': { title: 'Login', path: 'login.html', icon: '🔐' },
        'signup': { title: 'Sign Up', path: 'signup.html', icon: '✍️' }
    },

    // Get current page
    getCurrentPage() {
        const path = window.location.pathname;
        const filename = path.split('/').pop() || 'index.html';
        return filename.replace('.html', '');
    },

    // Build navigation header
    buildHeader() {
        const header = document.createElement('header');
        header.className = 'header';
        header.innerHTML = `
            <div class="container">
                <div class="header-content">
                    <a href="index.html" class="logo">
                        <i class="fas fa-syringe"></i>
                        <span>VaxTracker</span>
                    </a>
                    
                    <nav class="nav">
                        <a href="index.html" class="nav-link">Home</a>
                        <a href="demo.html" class="nav-link">Demo</a>
                        <a href="dashboard.html" class="nav-link">Dashboard</a>
                        <a href="vaccinations.html" class="nav-link">Vaccinations</a>
                        <a href="appointments.html" class="nav-link">Appointments</a>
                        <a href="help.html" class="nav-link">Help</a>
                    </nav>
                    
                    <div class="user-menu">
                        <a href="profile.html" class="btn btn-sm btn-outline" title="Profile">
                            <i class="fas fa-user"></i> Profile
                        </a>
                        <a href="login.html" class="btn btn-sm btn-primary" id="logoutNav" title="Logout">
                            <i class="fas fa-sign-out-alt"></i> Logout
                        </a>
                    </div>
                </div>
            </div>
        `;
        return header;
    },

    // Build sidebar for app pages
    buildSidebar() {
        const sidebar = document.createElement('aside');
        sidebar.className = 'sidebar';
        sidebar.innerHTML = `
            <div class="sidebar-header">
                <i class="fas fa-syringe" style="font-size: 1.5rem;"></i>
                <span class="sidebar-title">VaxTracker</span>
            </div>

            <nav class="sidebar-nav">
                <a href="dashboard.html" class="sidebar-link active">
                    <i class="fas fa-chart-line"></i>
                    Dashboard
                </a>
                <a href="children.html" class="sidebar-link">
                    <i class="fas fa-child"></i>
                    Children
                </a>
                <a href="vaccinations.html" class="sidebar-link">
                    <i class="fas fa-syringe"></i>
                    Vaccinations
                </a>
                <a href="appointments.html" class="sidebar-link">
                    <i class="fas fa-calendar-check"></i>
                    Appointments
                </a>
                <a href="certificates.html" class="sidebar-link">
                    <i class="fas fa-certificate"></i>
                    Certificates
                </a>
                <hr style="margin: 1rem 0; border: none; border-top: 1px solid rgba(255,255,255,0.2);">
                <a href="settings.html" class="sidebar-link">
                    <i class="fas fa-cog"></i>
                    Settings
                </a>
                <a href="help.html" class="sidebar-link">
                    <i class="fas fa-question-circle"></i>
                    Help
                </a>
                <a href="profile.html" class="sidebar-link">
                    <i class="fas fa-user"></i>
                    Profile
                </a>
            </nav>

            <div class="sidebar-footer">
                <a href="login.html" class="btn btn-secondary btn-sm" style="width: 100%;">
                    <i class="fas fa-sign-out-alt"></i>
                    Logout
                </a>
            </div>
        `;
        return sidebar;
    },

    // Set active navigation link
    setActiveNav() {
        const currentPage = this.getCurrentPage();
        
        // Update header nav
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
            if (link.href.includes(currentPage)) {
                link.classList.add('active');
            }
        });
        
        // Update sidebar nav
        document.querySelectorAll('.sidebar-link').forEach(link => {
            link.classList.remove('active');
            if (link.href.includes(currentPage)) {
                link.classList.add('active');
            }
        });
    },

    // Initialize navigation on all pages
    init() {
        // Check if we should skip navigation (login/signup pages)
        const currentPage = this.getCurrentPage();
        if (['login', 'signup', 'index'].includes(currentPage)) {
            return;
        }

        // For demo and app pages, add the navigation
        if (document.querySelector('.page-container')) {
            // This is an app page, add sidebar
            const container = document.querySelector('body');
            if (!container.querySelector('.sidebar')) {
                const sidebar = this.buildSidebar();
                container.insertBefore(sidebar, container.firstChild);
            }
        }

        // Set active navigation
        setTimeout(() => this.setActiveNav(), 100);
    }
};

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
    Navigation.init();
});
