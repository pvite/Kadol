// Recibe el formulario de contacto.html y lo envía por correo con Resend.
import { Resend } from 'resend';

const TO = process.env.CONTACT_TO || 'contacto@kadol.cl';
const FROM = process.env.CONTACT_FROM || 'Formulario Kadöl <formulario@kadoluniformes.cl>';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const resend = new Resend(process.env.RESEND_API_KEY);

const reply = (body, status = 200) => Response.json(body, { status });

const escapeHtml = (value) =>
  value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

async function readFields(request) {
  const type = request.headers.get('content-type') || '';
  if (type.includes('application/json')) return request.json();
  return Object.fromEntries(await request.formData());
}

export async function POST(request) {
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) {
    return reply({ success: false, message: 'Origen no permitido.' }, 403);
  }

  let data;
  try {
    data = await readFields(request);
  } catch {
    return reply({ success: false, message: 'Solicitud inválida.' }, 400);
  }

  const line = (name, max) => String(data[name] ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

  // Campo trampa: si un bot lo llena, respondemos OK sin enviar nada.
  if (line('_honey', 200)) return reply({ success: true });

  const nombre = line('nombre', 120);
  const telefono = line('telefono', 40);
  const email = line('email', 160);
  const familia = line('familia', 120);
  const mensaje = String(data.mensaje ?? '').trim().slice(0, 5000);

  if (!nombre || !telefono || !EMAIL_RE.test(email)) {
    return reply({ success: false, message: 'Faltan datos obligatorios.' }, 400);
  }

  const rows = [
    ['Nombre', nombre],
    ['Teléfono', telefono],
    ['Correo', email],
    ['Familia', familia],
    ['Mensaje', mensaje],
  ].filter(([, value]) => value);

  const html =
    '<h2 style="font-family:Arial,sans-serif">Nuevo contacto desde kadoluniformes.cl</h2>' +
    '<table style="font-family:Arial,sans-serif;font-size:14px;border-collapse:collapse">' +
    rows
      .map(
        ([label, value]) =>
          `<tr><th align="left" style="padding:6px 16px 6px 0;vertical-align:top">${label}</th>` +
          `<td style="padding:6px 0;white-space:pre-wrap">${escapeHtml(value)}</td></tr>`,
      )
      .join('') +
    '</table>';
  const text = rows.map(([label, value]) => `${label}: ${value}`).join('\n');

  const { error } = await resend.emails.send({
    from: FROM,
    to: [TO],
    replyTo: email,
    subject: `Nuevo contacto desde kadoluniformes.cl: ${nombre}`,
    html,
    text,
  });

  if (error) {
    console.error('Resend no pudo enviar el formulario:', error);
    return reply({ success: false, message: 'No se pudo enviar el mensaje.' }, 502);
  }

  return reply({ success: true });
}
