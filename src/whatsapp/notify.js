'use strict';

function formatMessage({ url, price, size, contactMethod, phone, agencyInfo }) {
  const lines = [
    'Nueva propiedad en Idealista',
    '',
    `URL: ${url}`,
    `Precio: ${price ? `${price} €/mes` : 'No disponible'}`,
    `Tamaño: ${size ? `${size} m²` : 'No disponible'}`,
    `Contacto preferido: ${contactMethod || 'Sin preferencia'}`,
  ];

  if (phone) lines.push(`Telefono: ${phone}`);

  if (agencyInfo) {
    const { phones, emails, website } = agencyInfo;
    if (phones && phones.length) lines.push(`Agencia tel: ${phones.join(', ')}`);
    if (emails && emails.length) lines.push(`Agencia email: ${emails.join(', ')}`);
    if (website) lines.push(`Web agencia: ${website}`);
  }

  return lines.join('\n');
}

async function sendNotification(waClient, selfNumber, listing) {
  const message = formatMessage(listing);
  await waClient.sendMessage(`${selfNumber}@c.us`, message);
}

module.exports = { formatMessage, sendNotification };
