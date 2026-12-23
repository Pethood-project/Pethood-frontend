import { appendArchivoImagen, type ArchivoImagenLocal } from '@/lib/formDataImagen';
import { apiFetch } from '@/services/api';
import type {
  RegistroPayload,
  RespuestaAuth,
  RespuestaCodigo,
  RespuestaRegistro,
} from '@/types/auth';

export function login(email: string, password: string): Promise<RespuestaAuth> {
  return apiFetch<RespuestaAuth>('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
}

export async function registro(
  payload: RegistroPayload,
  imagen?: ArchivoImagenLocal,
): Promise<RespuestaRegistro> {
  const form = new FormData();
  form.append('nombre', payload.nombre);
  form.append('apellido', payload.apellido);
  form.append('email', payload.email);
  form.append('password', payload.password);
  form.append('fechaNacimiento', payload.fechaNacimiento);
  form.append('telefono', payload.telefono);
  form.append('dni', payload.dni);
  form.append('provincia', payload.provincia ?? '');
  form.append('localidad', payload.localidad ?? '');
  form.append('calleAltura', payload.calleAltura ?? '');

  if (imagen) {
    await appendArchivoImagen(form, 'imagen', imagen);
  }

  return apiFetch<RespuestaRegistro>('/auth/registro', {
    method: 'POST',
    body: form,
  });
}

/** Con el código que llegó por mail confirma la cuenta y abre la sesión. */
export function confirmarEmail(email: string, codigo: string): Promise<RespuestaAuth> {
  return apiFetch<RespuestaAuth>('/auth/confirmar-email', {
    method: 'POST',
    body: { email, codigo },
  });
}

export function reenviarCodigo(email: string): Promise<RespuestaCodigo> {
  return apiFetch<RespuestaCodigo>('/auth/reenviar-codigo', { method: 'POST', body: { email } });
}

export function loginGoogle(idToken: string): Promise<RespuestaAuth> {
  return apiFetch<RespuestaAuth>('/auth/google', {
    method: 'POST',
    body: { idToken },
  });
}

export function logout(token: string): Promise<void> {
  return apiFetch<void>('/auth/logout', {
    method: 'POST',
    token,
  });
}

export function solicitarRecuperacion(email: string): Promise<RespuestaCodigo> {
  return apiFetch<RespuestaCodigo>('/auth/recuperar', {
    method: 'POST',
    body: { email },
  });
}

export function resetearPassword(
  email: string,
  codigo: string,
  password: string,
): Promise<void> {
  return apiFetch<void>('/auth/resetear', {
    method: 'POST',
    body: { email, codigo, password },
  });
}
