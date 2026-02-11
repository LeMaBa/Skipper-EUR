import { describe, it, expect, vi, beforeEach } from 'vitest';
import { eInvoiceImportService } from './eInvoiceImportService';

// Mock authFetch
vi.mock('./authFetch', () => ({
  authFetch: vi.fn(),
}));

import { authFetch } from './authFetch';

beforeEach(() => {
  vi.restoreAllMocks();
});

describe('eInvoiceImportService.parseEInvoice', () => {
  it('should send file as FormData and return parsed result', async () => {
    const mockResult = {
      success: true,
      data: { invoice_number: 'RE-001', total: 119 },
      format: 'CII',
    };

    authFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockResult),
    });

    const file = new File(['<xml>'], 'invoice.xml', { type: 'text/xml' });
    const result = await eInvoiceImportService.parseEInvoice(file);

    expect(result).toEqual(mockResult);
    expect(authFetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/einvoice/parse'),
      expect.objectContaining({
        method: 'POST',
        body: expect.any(FormData),
      })
    );
  });

  it('should return error on non-ok response', async () => {
    authFetch.mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({ error: 'Invalid XML' }),
    });

    const file = new File(['bad'], 'bad.xml', { type: 'text/xml' });
    const result = await eInvoiceImportService.parseEInvoice(file);

    expect(result.success).toBe(false);
    expect(result.error).toBe('Invalid XML');
  });

  it('should handle network errors gracefully', async () => {
    authFetch.mockRejectedValue(new TypeError('Failed to fetch'));

    const file = new File(['data'], 'test.pdf', { type: 'application/pdf' });
    const result = await eInvoiceImportService.parseEInvoice(file);

    expect(result.success).toBe(false);
    expect(result.error).toContain('PDF-Service nicht erreichbar');
  });

  it('should handle timeout errors', async () => {
    const timeoutError = new DOMException('The operation was aborted', 'TimeoutError');
    authFetch.mockRejectedValue(timeoutError);

    const file = new File(['data'], 'test.pdf', { type: 'application/pdf' });
    const result = await eInvoiceImportService.parseEInvoice(file);

    expect(result.success).toBe(false);
    expect(result.error).toContain('Zeitüberschreitung');
  });

  it('should handle unknown errors with fallback message', async () => {
    authFetch.mockRejectedValue(new Error());

    const file = new File(['data'], 'test.pdf', { type: 'application/pdf' });
    const result = await eInvoiceImportService.parseEInvoice(file);

    expect(result.success).toBe(false);
    expect(result.error).toBeTruthy();
  });
});
