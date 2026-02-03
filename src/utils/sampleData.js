export const sampleIncome = [
  {
    id: '1',
    date: '2026-04-20',
    description: 'Charter-Unternehmen XY',
    occasion: 'Törn Kroatien',
    amount: 800,
    createdAt: new Date('2026-04-20').toISOString(),
    updatedAt: new Date('2026-04-20').toISOString()
  },
  {
    id: '2',
    date: '2026-06-15',
    description: 'Segelschule ABC',
    occasion: 'Ausbildungstörn Ostsee',
    amount: 600,
    createdAt: new Date('2026-06-15').toISOString(),
    updatedAt: new Date('2026-06-15').toISOString()
  },
  {
    id: '3',
    date: '2026-08-10',
    description: 'Privat-Charter Müller',
    occasion: 'Familien-Törn Mallorca',
    amount: 1100,
    createdAt: new Date('2026-08-10').toISOString(),
    updatedAt: new Date('2026-08-10').toISOString()
  }
];

export const sampleExpenses = [
  {
    id: '1',
    date: '2026-01-10',
    description: 'SSS Prüfungsgebühr',
    category: 'Fortbildung',
    receiptNo: 'R-001',
    amount: 180,
    createdAt: new Date('2026-01-10').toISOString(),
    updatedAt: new Date('2026-01-10').toISOString()
  },
  {
    id: '2',
    date: '2026-01-15',
    description: 'Flug Berlin - Split',
    category: 'Reisekosten',
    receiptNo: 'R-002',
    amount: 250,
    createdAt: new Date('2026-01-15').toISOString(),
    updatedAt: new Date('2026-01-15').toISOString()
  },
  {
    id: '3',
    date: '2026-01-15',
    description: 'Flug Split - Berlin',
    category: 'Reisekosten',
    receiptNo: 'R-003',
    amount: 250,
    createdAt: new Date('2026-01-15').toISOString(),
    updatedAt: new Date('2026-01-15').toISOString()
  },
  {
    id: '4',
    date: '2026-04-14',
    description: 'Hotel Split (1 Nacht)',
    category: 'Unterkunft',
    receiptNo: 'R-004',
    amount: 85,
    createdAt: new Date('2026-04-14').toISOString(),
    updatedAt: new Date('2026-04-14').toISOString()
  },
  {
    id: '5',
    date: '2026-03-01',
    description: 'Seekarten Kroatien',
    category: 'Arbeitsmittel',
    receiptNo: 'R-005',
    amount: 75,
    createdAt: new Date('2026-03-01').toISOString(),
    updatedAt: new Date('2026-03-01').toISOString()
  },
  {
    id: '6',
    date: '2026-02-15',
    description: 'Skipperhaftpflicht 2026',
    category: 'Versicherung',
    receiptNo: 'R-006',
    amount: 150,
    createdAt: new Date('2026-02-15').toISOString(),
    updatedAt: new Date('2026-02-15').toISOString()
  },
  {
    id: '7',
    date: '2026-03-20',
    description: 'Segeljacke (50% gewerbl.)',
    category: 'Kleidung (anteilig)',
    receiptNo: 'R-007',
    amount: 200,
    createdAt: new Date('2026-03-20').toISOString(),
    updatedAt: new Date('2026-03-20').toISOString()
  }
];

/**
 * Lädt die Beispieldaten in den LocalStorage
 */
export const loadSampleData = () => {
  localStorage.setItem('skipper_eur_income', JSON.stringify(sampleIncome));
  localStorage.setItem('skipper_eur_expenses', JSON.stringify(sampleExpenses));

  // Reload page to load the data
  window.location.reload();
};

/**
 * Löscht alle Daten aus dem LocalStorage
 */
export const clearAllData = () => {
  if (confirm('Möchten Sie wirklich alle Daten löschen? Diese Aktion kann nicht rückgängig gemacht werden.')) {
    localStorage.removeItem('skipper_eur_income');
    localStorage.removeItem('skipper_eur_expenses');
    window.location.reload();
  }
};
