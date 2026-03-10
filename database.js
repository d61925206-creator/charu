// Simple localStorage-based Database
const DB = {
    init() {
        const collections = ['users', 'children', 'vaccinations', 'appointments', 'notifications'];
        collections.forEach(col => {
            if (!localStorage.getItem(`cvms_${col}`)) {
                localStorage.setItem(`cvms_${col}`, JSON.stringify([]));
            }
        });
    },

    getAll(collection) {
        try {
            return JSON.parse(localStorage.getItem(`cvms_${collection}`) || '[]');
        } catch (e) {
            return [];
        }
    },

    getById(collection, id) {
        const items = this.getAll(collection);
        return items.find(item => item.id === id);
    },

    where(collection, predicate) {
        return this.getAll(collection).filter(predicate);
    },

    create(collection, data) {
        const items = this.getAll(collection);
        const newItem = {
            id: Date.now().toString(),
            ...data,
            createdAt: new Date().toISOString()
        };
        items.push(newItem);
        localStorage.setItem(`cvms_${collection}`, JSON.stringify(items));
        return newItem;
    },

    update(collection, id, updates) {
        const items = this.getAll(collection);
        const index = items.findIndex(item => item.id === id);
        if (index !== -1) {
            items[index] = { ...items[index], ...updates, updatedAt: new Date().toISOString() };
            localStorage.setItem(`cvms_${collection}`, JSON.stringify(items));
            return items[index];
        }
        return null;
    },

    delete(collection, id) {
        const items = this.getAll(collection);
        const filtered = items.filter(item => item.id !== id);
        localStorage.setItem(`cvms_${collection}`, JSON.stringify(filtered));
        return true;
    }
};

// Initialize database
DB.init();
