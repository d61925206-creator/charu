// Vaccination Schedule - 25 vaccines as per UIP (India)
const UIP_SCHEDULE = [
    { vaccine: 'BCG', age: '0', unit: 'At Birth', dose: 1 },
    { vaccine: 'OPV/IPV 1', age: '6 weeks', dose: 1 },
    { vaccine: 'Pentavalent 1', age: '6 weeks', dose: 1 },
    { vaccine: 'PCV 1', age: '6 weeks', dose: 1 },
    { vaccine: 'Rotavirus 1', age: '6 weeks', dose: 1 },
    { vaccine: 'OPV/IPV 2', age: '10 weeks', dose: 2 },
    { vaccine: 'Pentavalent 2', age: '10 weeks', dose: 2 },
    { vaccine: 'PCV 2', age: '10 weeks', dose: 2 },
    { vaccine: 'Rotavirus 2', age: '10 weeks', dose: 2 },
    { vaccine: 'OPV/IPV 3', age: '14 weeks', dose: 3 },
    { vaccine: 'Pentavalent 3', age: '14 weeks', dose: 3 },
    { vaccine: 'PCV 3', age: '14 weeks', dose: 3 },
    { vaccine: 'OPV 4', age: '16-24 months', dose: 4 },
    { vaccine: 'DPT Booster 1', age: '16-24 months', dose: 1 },
    { vaccine: 'PCV Booster', age: '16-24 months', dose: 1 },
    { vaccine: 'Measles/MR 1', age: '9-12 months', dose: 1 },
    { vaccine: 'Measles/MR 2', age: '16-24 months', dose: 2 },
    { vaccine: 'JE', age: '9-12 months', dose: 1 },
    { vaccine: 'OPV 5', age: '4-6 years', dose: 5 },
    { vaccine: 'DPT Booster 2', age: '4-6 years', dose: 2 },
    { vaccine: 'Japanese Encephalitis Booster', age: '16-24 months', dose: 1 },
    { vaccine: 'Vitamin A 1', age: '9-12 months', dose: 1 },
    { vaccine: 'Vitamin A 2', age: '16-24 months', dose: 2 },
    { vaccine: 'Typhoid', age: '9-12 months', dose: 1 },
    { vaccine: 'Varicella', age: '12-15 months', dose: 1 }
];

// Calculate scheduled date based on child's DOB and age requirement
function calculateScheduledDate(dob, ageDescription) {
    const birthDate = new Date(dob);
    let scheduledDate = new Date(birthDate);

    if (ageDescription === '0' || ageDescription === 'At Birth') {
        return dob;
    } else if (ageDescription === '6 weeks') {
        scheduledDate.setDate(scheduledDate.getDate() + 42);
    } else if (ageDescription === '10 weeks') {
        scheduledDate.setDate(scheduledDate.getDate() + 70);
    } else if (ageDescription === '14 weeks') {
        scheduledDate.setDate(scheduledDate.getDate() + 98);
    } else if (ageDescription === '9-12 months') {
        scheduledDate.setMonth(scheduledDate.getMonth() + 9);
    } else if (ageDescription === '12-15 months') {
        scheduledDate.setMonth(scheduledDate.getMonth() + 12);
    } else if (ageDescription === '16-24 months') {
        scheduledDate.setMonth(scheduledDate.getMonth() + 16);
    } else if (ageDescription === '4-6 years') {
        scheduledDate.setFullYear(scheduledDate.getFullYear() + 4);
    }

    return scheduledDate.toISOString().split('T')[0];
}

// Generate full vaccination schedule for a child
function generateVaccinationSchedule(dob) {
    return UIP_SCHEDULE.map(vaccine => ({
        vaccine: vaccine.vaccine,
        dose: vaccine.dose,
        ageGroup: vaccine.age,
        scheduledDate: calculateScheduledDate(dob, vaccine.age),
        status: 'pending',
        batchNumber: null,
        hospitalId: null,
        completedDate: null
    }));
}

// App Logic
const AppLogic = {
    // 1. Register a new child and auto-generate schedule
    registerChild(childData) {
        // Validate
        if (!childData.name || !childData.dob || !childData.parentId) {
            throw new Error('Missing required child data');
        }

        // Save Child
        const newChild = DB.create('children', {
            name: childData.name,
            dob: childData.dob,
            gender: childData.gender || 'Unknown',
            aadhaar: childData.aadhaar || '',
            parentId: childData.parentId,
            createdAt: new Date().toISOString()
        });

        // Generate Schedule based on DOB
        const schedule = generateVaccinationSchedule(childData.dob);

        // Save each vaccine to DB
        schedule.forEach(v => {
            DB.create('vaccinations', {
                childId: newChild.id,
                ...v
            });
        });

        // Send Notification
        Notifications.send(
            childData.parentId,
            "Child Registered! 👶",
            `Immunization schedule created for ${childData.name}. 25 vaccines scheduled.`,
            'success'
        );

        return newChild;
    },

    // 2. Hospital marks vaccine as complete
    completeVaccination(vaccineId, hospitalId, batchNumber) {
        const vaccine = DB.getById('vaccinations', vaccineId);
        if (!vaccine) throw new Error('Vaccine not found');

        const child = DB.getById('children', vaccine.childId);
        if (!child) throw new Error('Child not found');

        DB.update('vaccinations', vaccineId, {
            status: 'completed',
            completedDate: new Date().toISOString().split('T')[0],
            batchNumber: batchNumber,
            hospitalId: hospitalId
        });

        // Notify Parent
        Notifications.send(
            child.parentId,
            "Vaccination Update ✅",
            `${vaccine.vaccine} (Dose ${vaccine.dose}) completed for ${child.name}.`,
            'success'
        );

        return DB.getById('vaccinations', vaccineId);
    },

    // 3. Get all vaccinations for a child
    getChildVaccines(childId) {
        return DB.where('vaccinations', v => v.childId === childId)
            .sort((a, b) => new Date(a.scheduledDate) - new Date(b.scheduledDate));
    },

    // 4. Get vaccination statistics
    getVaccinationStats(childId) {
        const vaccines = this.getChildVaccines(childId);
        return {
            total: vaccines.length,
            completed: vaccines.filter(v => v.status === 'completed').length,
            pending: vaccines.filter(v => v.status === 'pending').length,
            overdue: vaccines.filter(v => {
                return v.status === 'pending' && new Date(v.scheduledDate) < new Date();
            }).length
        };
    },

    // 5. Check if child is due for vaccine
    isDueForVaccine(childId) {
        const vaccines = this.getChildVaccines(childId);
        const today = new Date();
        return vaccines.some(v => v.status === 'pending' && new Date(v.scheduledDate) <= today);
    }
};
