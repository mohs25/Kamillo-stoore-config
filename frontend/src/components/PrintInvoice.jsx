import { useTranslation } from 'react-i18next';
import { money } from '../utils/format';

export function printInvoice(invoice, settings, language, dir) {
  const rows = invoice.sale.items.map((item) => `
    <tr>
      <td style="padding:8px;border-bottom:1px solid #ddd;text-align:${dir === 'rtl' ? 'right' : 'left'}">${item.product_name}</td>
      <td style="padding:8px;border-bottom:1px solid #ddd;text-align:center">${item.quantity}</td>
      <td style="padding:8px;border-bottom:1px solid #ddd;text-align:center">${money(item.unit_price, settings.currency)}</td>
      <td style="padding:8px;border-bottom:1px solid #ddd;text-align:center">${money(item.line_total, settings.currency)}</td>
    </tr>
  `).join('');

  const logoHtml = settings.company_logo && settings.print_show_logo !== 'false'
    ? `<img src="${settings.company_logo}" style="max-height:80px;margin-bottom:12px" />`
    : '';

  const phoneHtml = settings.print_phone && settings.print_show_phone !== 'false'
    ? `<p style="margin:2px 0;font-size:13px;color:#555">${settings.print_phone}</p>`
    : '';

  const headerHtml = settings.print_header
    ? `<div style="margin-bottom:16px;padding-bottom:12px;border-bottom:1px solid #ddd;font-size:13px;color:#555">${settings.print_header}</div>`
    : '';

  const footerHtml = settings.print_footer
    ? `<div style="margin-top:16px;padding-top:12px;border-top:1px solid #ddd;font-size:13px;color:#555">${settings.print_footer}</div>`
    : '';

  const notesHtml = invoice.sale.notes && settings.print_show_notes !== 'false'
    ? `<p style="margin-top:12px;font-size:13px;color:#555"><strong>${language === 'ar' ? 'ملاحظات:' : 'Notes:'}</strong> ${invoice.sale.notes}</p>`
    : '';

  const paperSize = settings.print_paper_size || 'a4';
  const width = paperSize === '80mm' ? '80mm' : '210mm';
  const fontSize = paperSize === '80mm' ? '12px' : '14px';

  const popup = window.open('', '_blank', 'width=900,height=700');
  if (!popup) return;

  popup.document.write(`
    <html dir="${dir}" lang="${language}">
    <head>
      <title>${invoice.sale.invoice_number}</title>
      <style>
        @page { margin: 10mm; size: ${paperSize === '80mm' ? '80mm 297mm' : 'A4'}; }
        * { box-sizing: border-box; }
        body {
          font-family: ${language === 'ar' ? '"Traditional Arabic", Arial, sans-serif' : 'Arial, sans-serif'};
          padding: 20px;
          color: #111;
          width: ${width};
          margin: 0 auto;
          font-size: ${fontSize};
          line-height: 1.5;
        }
        .invoice-header { text-align: center; margin-bottom: 20px; }
        .invoice-header h1 { margin: 0; font-size: 22px; color: #0f766e; }
        .invoice-info { display: flex; justify-content: space-between; margin-bottom: 16px; padding: 12px; background: #f8fafc; border-radius: 6px; }
        table { width: 100%; border-collapse: collapse; margin: 16px 0; }
        th { background: #0f766e; color: white; padding: 10px 8px; text-align: ${dir === 'rtl' ? 'right' : 'left'}; font-size: 13px; }
        td { padding: 8px; border-bottom: 1px solid #e2e8f0; }
        .totals { text-align: ${dir === 'rtl' ? 'left' : 'right'}; margin-top: 12px; font-size: 16px; }
        .totals .grand-total { font-size: 22px; font-weight: bold; color: #0f766e; margin-top: 4px; }
        @media print {
          body { padding: 0; }
          .no-print { display: none; }
        }
      </style>
    </head>
    <body>
      <div class="no-print" style="text-align:center;margin-bottom:16px;padding:8px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:6px">
        <button onclick="window.print()" style="padding:8px 24px;background:#0f766e;color:white;border:none;border-radius:4px;cursor:pointer;font-size:14px">
          ${language === 'ar' ? 'طباعة' : 'Print'}
        </button>
        ${paperSize === '80mm' ? `<span style="margin:0 8px;color:#666">|</span><span style="color:#666;font-size:13px">80mm</span>` : ''}
      </div>

      ${headerHtml}

      <div class="invoice-header">
        ${logoHtml}
        <h1>${settings.company_name || 'ERP'}</h1>
        ${phoneHtml}
      </div>

      <div class="invoice-info">
        <div>
          <strong>${language === 'ar' ? 'رقم الفاتورة' : 'Invoice'}:</strong> ${invoice.sale.invoice_number}<br/>
          <strong>${language === 'ar' ? 'التاريخ' : 'Date'}:</strong> ${new Date(invoice.sale.created_at).toLocaleDateString(language === 'ar' ? 'ar-DZ' : 'en-DZ')}
        </div>
        <div style="text-align:${dir === 'rtl' ? 'left' : 'right'}">
          <strong>${language === 'ar' ? 'العميل' : 'Customer'}:</strong> ${invoice.sale.customer_name || (language === 'ar' ? 'زبون عادي' : 'Walk-in')}
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>${language === 'ar' ? 'المنتج' : 'Product'}</th>
            <th style="text-align:center">${language === 'ar' ? 'الكمية' : 'Qty'}</th>
            <th style="text-align:center">${language === 'ar' ? 'السعر' : 'Price'}</th>
            <th style="text-align:center">${language === 'ar' ? 'المجموع' : 'Total'}</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>

      <div class="totals">
        <div>${language === 'ar' ? 'المجموع الفرعي' : 'Subtotal'}: ${money(invoice.sale.subtotal, settings.currency)}</div>
        ${invoice.sale.discount > 0 ? `<div>${language === 'ar' ? 'الخصم' : 'Discount'}: -${money(invoice.sale.discount, settings.currency)}</div>` : ''}
        <div class="grand-total">${language === 'ar' ? 'الإجمالي' : 'Total'}: ${money(invoice.sale.total, settings.currency)}</div>
      </div>

      ${notesHtml}
      ${footerHtml}
    </body>
    </html>
  `);
  popup.document.close();
}
