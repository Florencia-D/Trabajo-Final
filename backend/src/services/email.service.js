// // src/services/email.service.js
// import nodemailer from "nodemailer";

// const {
//   SMTP_HOST,
//   SMTP_PORT,
//   SMTP_USER,
//   SMTP_PASS,
//   SMTP_FROM,
// } = process.env;

// // Transporter configurado para Gmail
// const transporter = nodemailer.createTransport({
//   host: SMTP_HOST,
//   port: Number(SMTP_PORT) || 587,
//   secure: false, // con 587 va STARTTLS
//   auth: {
//     user: SMTP_USER,
//     pass: SMTP_PASS,
//   },
// });

// /**
//  * Envía un email al cliente con el comprobante básico de ingreso
//  * @param {object} orden - registro de OrdenServicio (Prisma)
//  */
// export async function enviarEmailIngreso(orden) {
//   if (!orden.clienteEmail) return; // si no hay mail, no mando nada

//   const asunto = `Ingreso de equipo ${orden.codigo || ""}`.trim();

//   const html = `
//     <h2>Comprobante de ingreso de equipo</h2>
//     <p>Hola <strong>${orden.clienteNombre}</strong>,</p>
//     <p>Registramos el ingreso de tu equipo en <strong>Messina</strong>.</p>

//     <ul>
//       <li><strong>Código:</strong> ${orden.codigo}</li>
//       <li><strong>Fecha ingreso:</strong> ${new Date(
//         orden.fechaIngreso
//       ).toLocaleString("es-AR")}</li>
//       <li><strong>Sucursal:</strong> ${orden.sucursal?.Nombre ?? "—"}</li>
//       <li><strong>Equipo:</strong> ${orden.equipoTipo || "—"} ${
//     orden.marca || ""
//   } ${orden.modelo || ""}</li>
//       <li><strong>N° de serie:</strong> ${orden.n_serie || "—"}</li>
//       <li><strong>Motivo:</strong> ${orden.fallaReportada || "—"}</li>
//       <li><strong>Estado inicial:</strong> ${orden.estado}</li>
//     </ul>

//     <p>Cualquier consulta, podés responder a este correo.</p>
//     <p>Saludos,<br/>Messina Máquinas y Servicios</p>
//   `;

//   await transporter.sendMail({
//     from: SMTP_FROM || SMTP_USER,
//     to: orden.clienteEmail,
//     subject: asunto,
//     html,
//   });
// }
