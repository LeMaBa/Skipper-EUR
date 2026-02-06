const { ImapFlow } = require('imapflow');
const { decrypt } = require('../utils/encryption');
const { supabase } = require('./supabaseClient');

const PDF_SERVICE_URL = process.env.PDF_SERVICE_URL || 'http://localhost:3002';

/**
 * IMAP-Verbindung erstellen
 */
function createClient(imapConfig) {
  const password = imapConfig.imap_password_encrypted
    ? decrypt(imapConfig.imap_password_encrypted)
    : imapConfig.imap_password;

  return new ImapFlow({
    host: imapConfig.imap_host,
    port: imapConfig.imap_port || 993,
    secure: imapConfig.imap_secure !== false,
    auth: {
      user: imapConfig.imap_user,
      pass: password
    },
    logger: false
  });
}

/**
 * IMAP-Verbindung testen
 */
async function verifyConnection(imapConfig) {
  const client = createClient(imapConfig);

  try {
    await client.connect();
    await client.logout();
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error.message || 'IMAP-Verbindung fehlgeschlagen'
    };
  }
}

/**
 * Anhang an pdf-service senden zum Parsen
 */
async function parseAttachment(buffer, filename) {
  try {
    const FormData = (await import('form-data')).default;
    const form = new FormData();
    form.append('file', buffer, { filename });

    const response = await fetch(`${PDF_SERVICE_URL}/api/einvoice/parse`, {
      method: 'POST',
      body: form,
      headers: form.getHeaders()
    });

    if (!response.ok) {
      return { success: false, error: `Parse-Service HTTP ${response.status}` };
    }

    const result = await response.json();
    return result;
  } catch (error) {
    console.error(`Error parsing attachment ${filename}:`, error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Neue Nachrichten aus IMAP-Postfach abrufen
 */
async function fetchNewMessages(userId, imapConfig) {
  if (!supabase) {
    return { fetched: 0, errors: ['Supabase nicht konfiguriert'] };
  }

  const client = createClient(imapConfig);
  const errors = [];
  let fetched = 0;

  try {
    await client.connect();

    const folder = imapConfig.imap_folder || 'INBOX';
    const lock = await client.getMailboxLock(folder);

    try {
      // UNSEEN-Nachrichten suchen (oder seit letztem Poll)
      let searchCriteria = { seen: false };
      if (imapConfig.imap_last_poll) {
        searchCriteria = {
          or: [
            { seen: false },
            { since: new Date(imapConfig.imap_last_poll) }
          ]
        };
      }

      const messages = [];
      for await (const msg of client.fetch(searchCriteria, {
        envelope: true,
        bodyStructure: true,
        source: true,
        uid: true
      })) {
        messages.push(msg);
      }

      for (const msg of messages) {
        try {
          const envelope = msg.envelope;
          const uid = String(msg.uid);
          const messageId = envelope.messageId || '';

          // Absender
          const from = envelope.from?.[0] || {};
          const fromAddress = from.address || 'unknown';
          const fromName = from.name || null;

          // Betreff und Datum
          const subject = envelope.subject || '(Kein Betreff)';
          const date = envelope.date || new Date();

          // Body-Text und Anhänge aus der Nachricht extrahieren
          const source = msg.source;
          const { bodyText, attachments } = await extractFromSource(source);

          // Anhänge parsen (nur PDF/XML)
          const parsedAttachments = [];
          let bestExpenseData = null;

          for (const att of attachments) {
            const ext = att.filename.toLowerCase().split('.').pop();
            const isParseable = ['pdf', 'xml'].includes(ext);

            const attachmentInfo = {
              filename: att.filename,
              contentType: att.contentType,
              size: att.content.length,
              parsed: null
            };

            if (isParseable) {
              const parseResult = await parseAttachment(att.content, att.filename);
              attachmentInfo.parsed = {
                success: parseResult.success || false,
                data: parseResult.data || null,
                format: parseResult.format || null
              };

              // Bestes Parse-Ergebnis als Expense-Daten verwenden
              if (parseResult.success && parseResult.data && !bestExpenseData) {
                bestExpenseData = parseResult.data;
              }
            }

            parsedAttachments.push(attachmentInfo);
          }

          // In inbox_messages speichern (ON CONFLICT skip)
          const { error: insertError } = await supabase
            .from('inbox_messages')
            .upsert({
              user_id: userId,
              message_uid: uid,
              from_address: fromAddress,
              from_name: fromName,
              subject: subject,
              date: date,
              body_text: bodyText ? bodyText.substring(0, 2000) : null,
              attachments: parsedAttachments,
              parsed_expense_data: bestExpenseData,
              message_id: messageId
            }, {
              onConflict: 'user_id,message_uid',
              ignoreDuplicates: true
            });

          if (insertError) {
            // Duplikat ist OK, andere Fehler loggen
            if (!insertError.message?.includes('duplicate') && !insertError.message?.includes('unique')) {
              errors.push(`Nachricht ${uid}: ${insertError.message}`);
            }
          } else {
            fetched++;
          }
        } catch (msgError) {
          errors.push(`Nachricht verarbeiten: ${msgError.message}`);
        }
      }

      // imap_last_poll aktualisieren
      await supabase
        .from('email_settings')
        .update({ imap_last_poll: new Date().toISOString() })
        .eq('user_id', userId);

    } finally {
      lock.release();
    }

    await client.logout();
  } catch (error) {
    errors.push(`IMAP-Fehler: ${error.message}`);
  }

  return { fetched, errors };
}

/**
 * E-Mail-Quelle parsen um Body-Text und Anhänge zu extrahieren
 */
async function extractFromSource(source) {
  const { simpleParser } = await import('mailparser');
  const parsed = await simpleParser(source);

  const bodyText = parsed.text || '';

  const attachments = (parsed.attachments || []).map(att => ({
    filename: att.filename || 'unnamed',
    contentType: att.contentType || 'application/octet-stream',
    content: att.content // Buffer
  }));

  return { bodyText, attachments };
}

module.exports = {
  verifyConnection,
  fetchNewMessages,
  parseAttachment
};
