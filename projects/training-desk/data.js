window.TRAINING_DESK = {
  sites: {
    harbor: "Harbor plant",
    ridge: "Ridge plant",
    yard: "Yard plant"
  },
  roles: {
    packer: "Packer",
    lead: "Shift lead",
    maint: "Maintenance",
    quality: "Quality"
  },
  targets: { packer: 10, quality: 10, lead: 14, maint: 14 },
  cohorts: [
    { site: "harbor", role: "packer", name: "Harbor packers · days", window: "q", starts: 28, complete: 26, solo: 18, overdue: 3 },
    { site: "harbor", role: "packer", name: "Harbor packers · nights", window: "q", starts: 22, complete: 20, solo: 19, overdue: 7 },
    { site: "harbor", role: "lead", name: "Harbor leads", window: "q", starts: 6, complete: 6, solo: 13, overdue: 1 },
    { site: "harbor", role: "maint", name: "Harbor maintenance", window: "q", starts: 5, complete: 5, solo: 16, overdue: 2 },
    { site: "harbor", role: "quality", name: "Harbor quality", window: "q", starts: 8, complete: 8, solo: 11, overdue: 0 },
    { site: "ridge", role: "packer", name: "Ridge packers", window: "q", starts: 24, complete: 23, solo: 9, overdue: 1 },
    { site: "ridge", role: "lead", name: "Ridge leads", window: "q", starts: 5, complete: 5, solo: 12, overdue: 0 },
    { site: "ridge", role: "maint", name: "Ridge maintenance", window: "q", starts: 4, complete: 4, solo: 13, overdue: 0 },
    { site: "ridge", role: "quality", name: "Ridge quality", window: "q", starts: 7, complete: 6, solo: 10, overdue: 1 },
    { site: "yard", role: "packer", name: "Yard packers", window: "q", starts: 18, complete: 16, solo: 12, overdue: 2 },
    { site: "yard", role: "lead", name: "Yard leads", window: "q", starts: 4, complete: 3, solo: 15, overdue: 1 },
    { site: "yard", role: "maint", name: "Yard maintenance", window: "q", starts: 6, complete: 6, solo: 14, overdue: 3 },
    { site: "yard", role: "quality", name: "Yard quality", window: "q", starts: 5, complete: 5, solo: 9, overdue: 0 },
    { site: "harbor", role: "packer", name: "Harbor packers · days", window: "m", starts: 9, complete: 8, solo: 17, overdue: 3 },
    { site: "harbor", role: "packer", name: "Harbor packers · nights", window: "m", starts: 8, complete: 7, solo: 20, overdue: 6 },
    { site: "harbor", role: "lead", name: "Harbor leads", window: "m", starts: 2, complete: 2, solo: 13, overdue: 1 },
    { site: "harbor", role: "maint", name: "Harbor maintenance", window: "m", starts: 2, complete: 2, solo: 15, overdue: 2 },
    { site: "harbor", role: "quality", name: "Harbor quality", window: "m", starts: 3, complete: 3, solo: 11, overdue: 0 },
    { site: "ridge", role: "packer", name: "Ridge packers", window: "m", starts: 8, complete: 8, solo: 9, overdue: 1 },
    { site: "ridge", role: "lead", name: "Ridge leads", window: "m", starts: 1, complete: 1, solo: 12, overdue: 0 },
    { site: "ridge", role: "maint", name: "Ridge maintenance", window: "m", starts: 1, complete: 1, solo: 13, overdue: 0 },
    { site: "ridge", role: "quality", name: "Ridge quality", window: "m", starts: 2, complete: 2, solo: 10, overdue: 1 },
    { site: "yard", role: "packer", name: "Yard packers", window: "m", starts: 6, complete: 5, solo: 12, overdue: 2 },
    { site: "yard", role: "lead", name: "Yard leads", window: "m", starts: 1, complete: 1, solo: 15, overdue: 1 },
    { site: "yard", role: "maint", name: "Yard maintenance", window: "m", starts: 2, complete: 2, solo: 14, overdue: 2 },
    { site: "yard", role: "quality", name: "Yard quality", window: "m", starts: 2, complete: 2, solo: 9, overdue: 0 }
  ]
};
