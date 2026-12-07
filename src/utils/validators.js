export function validarEmailSENA(email) {
  return email.trim().toLowerCase().endsWith('@sena.edu.co');
}

export function validarLongitudMinima(valor, min = 8) {
  return valor.trim().length >= min;
}

export function validarArchivoImagen(file) {
  return ['image/png', 'image/jpeg'].includes(file.type);
}

export function validarExtensionesPermitidas(file, permitidas = ['pdf', 'xlsx', 'xls', 'csv']) {
  const ext = file.name.split('.').pop().toLowerCase();
  return permitidas.includes(ext);
}
