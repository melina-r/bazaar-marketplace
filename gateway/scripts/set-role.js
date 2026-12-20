// Setea el custom claim `role` para un usuario de Firebase Auth.
// Lee GOOGLE_APPLICATION_CREDENTIALS desde el .env del repo (mismo que usa el gateway).
// Uso:
//   node scripts/set-role.js <UID> <customer|admin|superadmin>
// Ejemplo:
//   node scripts/set-role.js abc123XYZ superadmin
//
// Importante: después de cambiar el claim, el usuario tiene que volver a loguearse
// (o forzar refresh del ID token) para que el nuevo `role` viaje en el token.

require('dotenv').config();
const admin = require('firebase-admin');

const VALID_ROLES = new Set(['customer', 'admin', 'superadmin']);

const [, , uid, role] = process.argv;
if (!uid || !role) {
  console.error('Uso: node scripts/set-role.js <uid> <customer|admin|superadmin>');
  process.exit(1);
}
if (!VALID_ROLES.has(role)) {
  console.error(`Rol inválido: "${role}". Usá uno de: ${[...VALID_ROLES].join(', ')}`);
  process.exit(1);
}

admin.initializeApp();

admin.auth().setCustomUserClaims(uid, { role })
  .then(() => admin.auth().getUser(uid))
  .then((user) => {
    console.log(`✓ Claim seteado: ${user.email ?? '(sin email)'} (${uid}) → role=${role}`);
    console.log('  El usuario debe volver a loguearse para que el claim viaje en su ID token.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('✗ Error:', err.message ?? err);
    process.exit(1);
  });
