import { supabase } from '../lib/supabaseClient'
import { invoiceService } from './invoiceService'
import logger from '../utils/logger'

export const quoteService = {
  async getAll(year = null) {
    let query = supabase
      .from('quotes')
      .select(`
        *,
        customer:customers(id, name, company, email),
        items:quote_items(*)
      `)
      .order('quote_date', { ascending: false })

    if (year) {
      query = query
        .gte('quote_date', `${year}-01-01`)
        .lte('quote_date', `${year}-12-31`)
    }

    const { data, error } = await query

    if (error) throw error
    return data || []
  },

  async getById(id) {
    const { data, error } = await supabase
      .from('quotes')
      .select(`
        *,
        customer:customers(*),
        items:quote_items(*)
      `)
      .eq('id', id)
      .single()

    if (error) throw error
    return data
  },

  async create(quoteData) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    if (!quoteData.quote_number) {
      const year = new Date(quoteData.quote_date).getFullYear()
      const { data: numberData, error: numberError } = await supabase
        .rpc('generate_quote_number', {
          p_user_id: user.id,
          p_year: year
        })

      if (numberError) throw numberError
      quoteData.quote_number = numberData
    }

    const { data, error } = await supabase
      .from('quotes')
      .insert([{ ...quoteData, user_id: user.id }])
      .select()
      .single()

    if (error) throw error
    return data
  },

  async update(id, quoteData) {
    const existing = await this.getById(id)
    if (existing.status !== 'draft') {
      throw new Error('Nur Angebote im Status "Entwurf" können bearbeitet werden.')
    }

    const { data, error } = await supabase
      .from('quotes')
      .update(quoteData)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  async delete(id) {
    const existing = await this.getById(id)
    if (existing.status !== 'draft') {
      throw new Error('Nur Angebote im Status "Entwurf" können gelöscht werden.')
    }

    const { error } = await supabase
      .from('quotes')
      .delete()
      .eq('id', id)

    if (error) throw error
  },

  async saveItems(quoteId, items) {
    await supabase
      .from('quote_items')
      .delete()
      .eq('quote_id', quoteId)

    if (items && items.length > 0) {
      const itemsToInsert = items.map((item, index) => ({
        quote_id: quoteId,
        description: item.description,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total: parseFloat(item.quantity) * parseFloat(item.unit_price),
        sort_order: index
      }))

      const { error } = await supabase
        .from('quote_items')
        .insert(itemsToInsert)

      if (error) throw error
    }

    return await this.getById(quoteId)
  },

  async updateStatus(id, status) {
    const { data, error } = await supabase
      .from('quotes')
      .update({ status })
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  async getStats(year = null) {
    let query = supabase
      .from('quotes')
      .select('status, total_amount')

    if (year) {
      query = query
        .gte('quote_date', `${year}-01-01`)
        .lte('quote_date', `${year}-12-31`)
    }

    const { data, error } = await query

    if (error) throw error

    return {
      total: data?.length || 0,
      draft: data?.filter(q => q.status === 'draft').length || 0,
      sent: data?.filter(q => q.status === 'sent').length || 0,
      accepted: data?.filter(q => q.status === 'accepted').length || 0,
      declined: data?.filter(q => q.status === 'declined').length || 0,
      expired: data?.filter(q => q.status === 'expired').length || 0,
      converted: data?.filter(q => q.status === 'converted').length || 0,
      totalAmount: data?.reduce((sum, q) => sum + parseFloat(q.total_amount), 0) || 0,
      acceptedAmount: data?.filter(q => q.status === 'accepted').reduce((sum, q) => sum + parseFloat(q.total_amount), 0) || 0
    }
  },

  /**
   * Angebot in Rechnung umwandeln
   * 1. Quote laden mit Items
   * 2. Invoice erstellen
   * 3. Invoice Items kopieren
   * 4. Quote Status -> converted
   */
  async convertToInvoice(quoteId) {
    const quote = await this.getById(quoteId)

    if (quote.status !== 'accepted') {
      throw new Error('Nur angenommene Angebote können in Rechnungen umgewandelt werden.')
    }

    // Rechnung erstellen
    const invoiceData = {
      customer_id: quote.customer_id,
      invoice_date: new Date().toISOString().split('T')[0],
      due_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      status: 'draft',
      tax_rate: quote.tax_rate,
      subtotal: quote.subtotal,
      tax_amount: quote.tax_amount,
      total_amount: quote.total_amount,
      greeting: quote.greeting,
      notes: quote.notes,
      terms: 'Zahlbar innerhalb von 14 Tagen ohne Abzug.',
      template_id: quote.template_id
    }

    const invoice = await invoiceService.create(invoiceData)

    // Items kopieren
    if (quote.items && quote.items.length > 0) {
      const items = quote.items.map(item => ({
        description: item.description,
        quantity: item.quantity,
        unit_price: item.unit_price
      }))
      await invoiceService.saveItems(invoice.id, items)
    }

    // Quote als converted markieren
    await supabase
      .from('quotes')
      .update({
        status: 'converted',
        converted_invoice_id: invoice.id
      })
      .eq('id', quoteId)

    logger.info(`Quote ${quote.quote_number} converted to invoice ${invoice.invoice_number}`)

    return invoice
  }
}
