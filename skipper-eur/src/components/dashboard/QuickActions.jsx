import { useState } from 'react';
import { Plus } from 'lucide-react';
import Modal from '../shared/Modal';
import IncomeForm from '../income/IncomeForm';
import ExpenseForm from '../expenses/ExpenseForm';
import { useApp } from '../../context/AppContext';
import InvoiceForm from "../invoices/InvoiceForm.jsx";

const QuickActions = () => {
  const { addIncome, addExpense, addInvoce } = useApp();
  const [isIncomeModalOpen, setIsIncomeModalOpen] = useState(false);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);

  const handleIncomeSubmit = (formData) => {
    addIncome(formData);
    setIsIncomeModalOpen(false);
  };

  const handleExpenseSubmit = (formData) => {
    addExpense(formData);
    setIsExpenseModalOpen(false);
  };

  const handleInvoiceSubmit = (formData) => {
      addInvoce(formData);
      setIsInvoiceModalOpen(false);
  }

  return (
    <>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Schnellaktionen</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                  onClick={() => setIsInvoiceModalOpen(true)}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-600 transition-colors"
              >
                  <Plus size={20}/>
                  Rechnung Anlegen
              </button>
              <button
                  onClick={() => setIsIncomeModalOpen(true)}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-success text-white rounded-lg hover:bg-green-600 transition-colors"
              >
                  <Plus size={20}/>
                  Einnahme hinzufügen
              </button>
              <button
                  onClick={() => setIsExpenseModalOpen(true)}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-danger text-white rounded-lg hover:bg-red-600 transition-colors"
              >
                  <Plus size={20}/>
                  Ausgabe hinzufügen
              </button>
          </div>
      </div>

        {/* Invoce Modal */}
        <Modal
            isOpen={isInvoiceModalOpen}
            onClose={() => setIsInvoiceModalOpen(false)}
            title="Neue Rechnung"
        >
            <InvoiceForm
                onSubmit={handleInvoiceSubmit}
                onCancel={() => setIsInvoiceModalOpen(false)}
            />
        </Modal>

        {/* Income Modal */}
        <Modal
            isOpen={isIncomeModalOpen}
            onClose={() => setIsIncomeModalOpen(false)}
            title="Neue Einnahme"
        >
            <IncomeForm
                onSubmit={handleIncomeSubmit}
                onCancel={() => setIsIncomeModalOpen(false)}
            />
        </Modal>

      {/* Expense Modal */}
      <Modal
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
        title="Neue Ausgabe"
      >
        <ExpenseForm
          onSubmit={handleExpenseSubmit}
          onCancel={() => setIsExpenseModalOpen(false)}
        />
      </Modal>
    </>
  );
};

export default QuickActions;
