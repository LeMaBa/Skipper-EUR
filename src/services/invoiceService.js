import { supabase } from '../lib/supabaseClient'
import { auditService } from './auditService'
import { invoicePdfService } from './invoicePdfService'
import { settingsService } from './settingsService'

export const invoiceService = {
  // PDF im Hintergrund archivieren (nicht-blockierend)
  async archivePdfInBackground(invoiceId) {
    try {
      console.log('🎯 Starting background PDF archiving for invoice:', invoiceId)

      // Warte kurz, damit der Trigger den Hash setzen kann
      await new Promise(resolve => setTimeout(resolve, 500))

      const invoice = await this.getById(invoiceId)
      console.log('📄 Invoice loaded:', invoice.invoice_number)
      console.log('🔒 Locked:', invoice.locked)
      console.log('🔐 Hash:', invoice.invoice_hash ? `${invoice.invoice_hash.substring(0, 16)}...` : 'NULL')

      if (!invoice.invoice_hash) {
        console.warn('⚠️ Hash not yet available, waiting 1 more second...')
        await new Promise(resolve => setTimeout(resolve, 1000))
        const invoiceRetry = await this.getById(invoiceId)
        console.log('🔐 Hash (retry):', invoiceRetry.invoice_hash ? `${invoiceRetry.invoice_hash.substring(0, 16)}...` : 'NULL')

        if (!invoiceRetry.invoice_hash) {
          throw new Error('Hash not available after waiting - trigger may have failed')
        }

        const settings = await settingsService.get()
        console.log('⚙️ Settings loaded')

        const pdfPath = await invoicePdfService.savePdfToStorage(invoiceRetry, settings)
        console.log('✅ PDF archived successfully at:', pdfPath)
        return pdfPath
      }

      const settings = await settingsService.get()
      console.log('⚙️ Settings loaded')

      const pdfPath = await invoicePdfService.savePdfToStorage(invoice, settings)
      console.log('✅ PDF archived successfully at:', pdfPath)

      return pdfPath
    } catch (error) {
      console.error('❌ Background PDF archiving failed:', error)
      console.error('Error details:', error.message, error.stack)
      throw error
    }
  },

  // Alle Rechnungen abrufen
  async getAll(year = null) {
    let query = supabase
      .from('invoices')
      .select(`
        *,
        customer:customers(id, name, company, email),
        items:invoice_items(*)
      `)
      .order('invoice_date', { ascending: false })

    if (year) {
      query = query
        .gte('invoice_date', `${year}-01-01`)
        .lte('invoice_date', `${year}-12-31`)
    }

    const { data, error } = await query

    if (error) throw error
    return data || []
  },

  // Einzelne Rechnung abrufen
  async getById(id) {
    const { data, error } = await supabase
      .from('invoices')
      .select(`
        *,
        customer:customers(*),
        items:invoice_items(*)
      `)
      .eq('id', id)
      .single()

    if (error) throw error
    return data
  },

  // Rechnung erstellen
  async create(invoiceData) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    // Rechnungsnummer generieren wenn nicht vorhanden
    if (!invoiceData.invoice_number) {
      const year = new Date(invoiceData.invoice_date).getFullYear()
      const { data: numberData, error: numberError } = await supabase
        .rpc('generate_invoice_number', {
          p_user_id: user.id,
          p_year: year
        })

      if (numberError) throw numberError
      invoiceData.invoice_number = numberData
    }

    const { data, error } = await supabase
      .from('invoices')
      .insert([{ ...invoiceData, user_id: user.id }])
      .select()
      .single()

    if (error) throw error
    return data
  },

  // Rechnung aktualisieren
  async update(id, invoiceData) {
    // Prüfen ob Rechnung gesperrt ist
    const isLocked = await auditService.isInvoiceLocked(id)
    if (isLocked) {
      throw new Error('Diese Rechnung ist gesperrt und kann nicht mehr bearbeitet werden.')
    }

    const { data, error } = await supabase
      .from('invoices')
      .update(invoiceData)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  // Rechnung löschen
  async delete(id) {
    // Prüfen ob Rechnung gesperrt ist
    const isLocked = await auditService.isInvoiceLocked(id)
    if (isLocked) {
      throw new Error('Diese Rechnung ist gesperrt und kann nicht gelöscht werden.')
    }

    const { error } = await supabase
      .from('invoices')
      .delete()
      .eq('id', id)

    if (error) throw error
  },

  // Rechnungspositionen hinzufügen/aktualisieren
  async saveItems(invoiceId, items) {
    // Alte Items löschen
    await supabase
      .from('invoice_items')
      .delete()
      .eq('invoice_id', invoiceId)

    // Neue Items einfügen
    if (items && items.length > 0) {
      const itemsToInsert = items.map((item, index) => ({
        invoice_id: invoiceId,
        description: item.description,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total: parseFloat(item.quantity) * parseFloat(item.unit_price),
        sort_order: index
      }))

      const { error } = await supabase
        .from('invoice_items')
        .insert(itemsToInsert)

      if (error) throw error
    }

    // Rechnung mit Items neu laden
    return await this.getById(invoiceId)
  },

  // Status ändern
  async updateStatus(id, status) {
    // Vorherigen Status laden (um zu wissen, ob Einnahme gelöscht werden muss)
    const oldInvoice = await this.getById(id)
    const oldStatus = oldInvoice.status

    // Status in Datenbank aktualisieren
    const { data, error } = await supabase
      .from('invoices')
      .update({ status })
      .eq('id', id)
      .select()
      .single()

    if (error) throw error

    // TODO: PDF-Archivierung vorübergehend deaktiviert
    // Problem: pdfmake Callbacks funktionieren nicht zuverlässig im Browser
    // Lösung: Später mit Supabase Edge Function server-seitig implementieren
    // Für jetzt: PDFs werden bei Bedarf on-the-fly generiert

    // if (status === 'sent') {
    //   this.archivePdfInBackground(id).catch(pdfError => {
    //     console.error('Fehler beim PDF-Archivieren:', pdfError)
    //   })
    // }

    // Einnahmen-Verwaltung basierend auf Status-Änderung
    // Fall 1: Status wechselt VON "paid" zu etwas anderem → Einnahme löschen
    if (oldStatus === 'paid' && status !== 'paid') {
      console.log('🗑️ Status changed from paid to', status, '- deleting income entry')

      const { error: deleteError } = await supabase
        .from('income')
        .delete()
        .eq('invoice_id', id)

      if (deleteError) {
        console.error('Error deleting income:', deleteError)
        // Nicht kritisch - weitermachen
      }
    }

    // Fall 2: Status wechselt ZU "paid" → Einnahme erstellen (falls nicht vorhanden)
    if (status === 'paid' && oldStatus !== 'paid') {
      console.log('💰 Status changed to paid - creating income entry')

      const invoice = await this.getById(id)

      // Prüfen ob bereits eine Einnahme existiert
      const { data: existingIncome, error: checkError } = await supabase
        .from('income')
        .select('id')
        .eq('invoice_id', id)
        .maybeSingle()

      // Nur erstellen wenn noch keine Einnahme existiert
      if (!existingIncome && !checkError) {
        // Einnahme erstellen
        const { data: { user } } = await supabase.auth.getUser()

        const { error: insertError } = await supabase
          .from('income')
          .insert([{
            user_id: user.id,
            date: new Date().toISOString().split('T')[0],
            description: invoice.customer?.name || 'Unbekannter Kunde',
            occasion: `Rechnung ${invoice.invoice_number}`,
            amount: invoice.total_amount,
            invoice_id: id
          }])

        if (insertError) {
          console.error('Error creating income:', insertError)
          throw insertError
        }
      }
    }

    return data
  },

  // Statistiken
  async getStats(year = null) {
    let query = supabase
      .from('invoices')
      .select('status, total_amount')

    if (year) {
      query = query
        .gte('invoice_date', `${year}-01-01`)
        .lte('invoice_date', `${year}-12-31`)
    }

    const { data, error } = await query

    if (error) throw error

    const stats = {
      total: data?.length || 0,
      draft: data?.filter(inv => inv.status === 'draft').length || 0,
      sent: data?.filter(inv => inv.status === 'sent').length || 0,
      paid: data?.filter(inv => inv.status === 'paid').length || 0,
      overdue: data?.filter(inv => inv.status === 'overdue').length || 0,
      cancelled: data?.filter(inv => inv.status === 'cancelled').length || 0,
      totalAmount: data?.reduce((sum, inv) => sum + parseFloat(inv.total_amount), 0) || 0,
      paidAmount: data?.filter(inv => inv.status === 'paid').reduce((sum, inv) => sum + parseFloat(inv.total_amount), 0) || 0
    }

    return stats
  },

  // Überfällige Rechnungen automatisch markieren
  async markOverdue() {
    const today = new Date().toISOString().split('T')[0]

    const { data, error } = await supabase
      .from('invoices')
      .update({ status: 'overdue' })
      .eq('status', 'sent')
      .lt('due_date', today)
      .select()

    if (error) throw error
    return data
  }
}
