export function printOvertakelse({ keyLines, keyNumber, lockArea, keyType, propertyName, tenantName, contactPerson, antallNokler, dato, notes }, existingWin = null) {
  const logoUrl = `${window.location.origin}/logo.png`
  const html = `
    <!DOCTYPE html>
    <html lang="no">
    <head>
      <meta charset="UTF-8" />
      <title>Overtakelseskjema - ${propertyName}</title>
      <style>
        body { font-family: Arial, sans-serif; font-size: 13px; color: #111; max-width: 680px; margin: 40px auto; padding: 0 24px; }
        .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 28px; }
        .header-left h1 { font-size: 18px; margin: 0 0 4px; }
        .header-left .sub { color: #555; font-size: 12px; }
        .header-right img { height: 52px; width: auto; }
        .section { margin-bottom: 20px; }
        .label { font-weight: bold; font-size: 11px; text-transform: uppercase; letter-spacing: .4px; color: #555; margin-bottom: 3px; }
        .value { font-size: 14px; border-bottom: 1px solid #ccc; padding-bottom: 4px; min-height: 22px; }
        .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px 24px; margin-bottom: 20px; }
        .agreement { background: #f8f8f8; border: 1px solid #ddd; border-radius: 6px; padding: 16px 18px; font-size: 13px; line-height: 1.7; margin-bottom: 28px; }
        .sig-section { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; margin-top: 40px; }
        .sig-line { border-bottom: 1px solid #333; margin-bottom: 6px; height: 40px; }
        .sig-label { font-size: 11px; color: #555; }
        .footer { margin-top: 40px; font-size: 11px; color: #888; border-top: 1px solid #eee; padding-top: 10px; }
        @media print { body { margin: 20px; } }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="header-left">
          <h1>Overtakelseskjema - Nøkler</h1>
          <div class="sub">Cetho Eiendom AS &nbsp;|&nbsp; Utstedt: ${dato}</div>
        </div>
        <div class="header-right">
          <img src="${logoUrl}" alt="Cetho Eiendom" onerror="this.style.display='none'" />
        </div>
      </div>

      <div class="grid">
        <div>
          <div class="label">Eiendom</div>
          <div class="value">${propertyName}</div>
        </div>
        <div>
          <div class="label">Leietaker</div>
          <div class="value">${tenantName || ''}</div>
        </div>
        <div style="grid-column: span 2">
          <div class="label">Nøkler utlevert</div>
          ${(keyLines && keyLines.length > 1)
            ? `<table style="width:100%;border-collapse:collapse;margin-top:4px">
                <thead><tr>
                  <th style="text-align:left;font-size:11px;color:#555;padding:4px 8px;background:#f0f0f0">Nøkkel-ID</th>
                  <th style="text-align:left;font-size:11px;color:#555;padding:4px 8px;background:#f0f0f0">Type</th>
                  <th style="text-align:left;font-size:11px;color:#555;padding:4px 8px;background:#f0f0f0">Område</th>
                  <th style="text-align:left;font-size:11px;color:#555;padding:4px 8px;background:#f0f0f0">Antall</th>
                </tr></thead>
                <tbody>${keyLines.map(k => `<tr>
                  <td style="padding:4px 8px;border-bottom:1px solid #eee">${k.keyNumber}</td>
                  <td style="padding:4px 8px;border-bottom:1px solid #eee">${k.keyType || '-'}</td>
                  <td style="padding:4px 8px;border-bottom:1px solid #eee">${k.lockArea || '-'}</td>
                  <td style="padding:4px 8px;border-bottom:1px solid #eee">${k.antall}</td>
                </tr>`).join('')}</tbody>
              </table>`
            : `<div class="value">${keyNumber}${keyType ? ` (${keyType})` : ''}${lockArea ? ` - ${lockArea}` : ''}</div>`
          }
        </div>
        <div>
          <div class="label">Antall nøkler totalt</div>
          <div class="value">${antallNokler}</div>
        </div>
        <div>
          <div class="label">Dato utlevert</div>
          <div class="value">${dato}</div>
        </div>
        ${contactPerson ? `<div>
          <div class="label">Kontaktperson / ansvarlig</div>
          <div class="value">${contactPerson}</div>
        </div>` : ''}
      </div>

      ${notes ? `<div class="section"><div class="label">Merknad</div><div class="value">${notes}</div></div>` : ''}

      <div class="agreement">
        Leietaker bekrefter å ha mottatt <strong>${antallNokler} nøkkel(er)</strong> til <strong>${propertyName}</strong> den <strong>${dato}</strong>. Leietaker aksepterer
        ansvar for nøklene og skal returnere dem i henhold til kontrakt. Leietaker forplikter seg til å ikke kopiere
        nøklene.
        <br /><br />
        <strong>Leietaker:</strong> ${tenantName || '___________________________'}<br />
        <strong>Eiendom:</strong> ${propertyName}<br />
        <strong>Nøkkel:</strong> ${keyNumber}${keyType ? ` (${keyType})` : ''}${lockArea ? ` - ${lockArea}` : ''}<br />
        <strong>Dato:</strong> ${dato}
      </div>

      <div style="margin-bottom: 28px; font-size: 12px; color: #444; border-left: 3px solid #ccc; padding-left: 12px; line-height: 1.6;">
        <strong>Konsekvenser ved tap av nøkler:</strong><br />
        Leietaker er ansvarlig for alle kostnader knyttet til tap av nøkler. Tap av én nøkkel medfører ansvar for erstatning av denne. Tap av to eller flere nøkler medfører ansvar for utskifting av hele låssystemet.
      </div>

      <div class="sig-section">
        <div>
          <div class="sig-line"></div>
          <div class="sig-label">Leietakers signatur &nbsp;&nbsp; Dato: ___________</div>
          <div style="margin-top: 32px;">
            <div class="sig-line"></div>
            <div class="sig-label">Navn med blokkbokstaver</div>
          </div>
        </div>
        <div>
          <div class="sig-line"></div>
          <div class="sig-label">Utleiers signatur &nbsp;&nbsp; Dato: ___________</div>
          <div style="margin-top: 32px;">
            <div class="sig-line"></div>
            <div class="sig-label">Navn med blokkbokstaver</div>
          </div>
        </div>
      </div>

      <div class="footer">Cetho Eiendom AS</div>
      <script>window.onload = () => { window.print() }</script>
    </body>
    </html>
  `
  const win = existingWin || window.open('', '_blank')
  win.document.write(html)
  win.document.close()
}

