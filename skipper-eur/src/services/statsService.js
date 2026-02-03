import { supabase } from '../lib/supabaseClient'
import { incomeService } from './incomeService'
import { expenseService } from './expenseService'

export const statsService = {
  // Dashboard Zusammenfassung
  async getSummary(year) {
    const [incomeTotal, expenseTotal, incomeCount, expenseCount] = await Promise.all([
      incomeService.getSum(year),
      expenseService.getSum(year),

      supabase
        .from('income')
        .select('id', { count: 'exact', head: true })
        .gte('date', `${year}-01-01`)
        .lte('date', `${year}-12-31`),

      supabase
        .from('expenses')
        .select('id', { count: 'exact', head: true })
        .gte('date', `${year}-01-01`)
        .lte('date', `${year}-12-31`)
    ])

    return {
      income: incomeTotal,
      expenses: expenseTotal,
      profit: incomeTotal - expenseTotal,
      incomeCount: incomeCount.count || 0,
      expenseCount: expenseCount.count || 0
    }
  },

  // Ausgaben nach Kategorie
  async getExpensesByCategory(year) {
    return await expenseService.getByCategory(year)
  },

  // Einnahmen/Ausgaben pro Monat
  async getMonthlyStats(year) {
    const [income, expenses] = await Promise.all([
      supabase
        .from('income')
        .select('date, amount')
        .gte('date', `${year}-01-01`)
        .lte('date', `${year}-12-31`),

      supabase
        .from('expenses')
        .select('date, amount')
        .gte('date', `${year}-01-01`)
        .lte('date', `${year}-12-31`)
    ])

    // Nach Monat gruppieren
    const months = Array.from({ length: 12 }, (_, i) => ({
      month: i + 1,
      monthName: new Date(year, i).toLocaleDateString('de-DE', { month: 'long' }),
      income: 0,
      expenses: 0
    }))

    income.data?.forEach(item => {
      const month = new Date(item.date).getMonth()
      months[month].income += parseFloat(item.amount)
    })

    expenses.data?.forEach(item => {
      const month = new Date(item.date).getMonth()
      months[month].expenses += parseFloat(item.amount)
    })

    return months
  }
}
