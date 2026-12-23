import { appendArchivoImagen, type ArchivoImagenLocal } from '@/lib/formDataImagen';
import { apiFetch } from '@/services/api';
import type {
  ActualizarPerfilPayload,
  DocumentosIdentidad,
  RespuestaCodigo,
  RespuestaPerfil,
  UbicacionPreview,
} from '@/types/auth';

/**
 * Sube o reemplaza el DNI y/o la selfie para la verificación de identidad (spec 002.1).
 * Con la cuenta ya verificada el backend responde USUARIO_YA_VERIFICADO: solo un admin los
 * puede dar de baja.
 */
export async function subirDocumentos(
  token: string,
  archivos: { dni?: ArchivoImagenLocal; selfie?: ArchivoImagenLocal },
): Promise<{ mensaje: string; documentos: DocumentosIdentidad }> {
  const form = new FormData();
  if (archivos.dni) await appendArchivoImagen(form, 'dni_imagen', archivos.dni);
  if (archivos.selfie) await appendArchivoImagen(form, 'selfie', archivos.selfie);

  return apiFetch('/usuarios/me/documentos', { method: 'POST', token, body: form });
}

export function obtenerPerfil(token: string): Promise<RespuestaPerfil> {
  return apiFetch<RespuestaPerfil>('/usuarios/me', {
    method: 'GET',
    token,
  });
}

export async function actualizarPerfil(
  token: string,
  payload: ActualizarPerfilPayload,
  imagen?: ArchivoImagenLocal,
): Promise<RespuestaPerfil> {
  const form = new FormData();
  form.append('nombre', payload.nombre);
  form.append('apellido', payload.apellido);
  form.append('telefono', payload.telefono);
  form.append('provincia', payload.provincia);
  form.append('localidad', payload.localidad);
  form.append('calleAltura', payload.calleAltura);
  form.append('ubicacionVerificada', payload.ubicacionVerificada ? 'true' : 'false');

  if (imagen) {
    await appendArchivoImagen(form, 'imagen', imagen);
  }

  return apiFetch<RespuestaPerfil>('/usuarios/me', {
    method: 'PATCH',
    token,
    body: form,
  });
}

/**
 * Corrige a mano el link de Google Maps del perfil. El backend recalcula latitud/longitud a
 * partir del link nuevo (lápiz de "Ubicación" en Mi Perfil).
 */
/**
 * Carga el DNI, sólo si todavía no tiene (spec 027). Con DNI cargado el backend responde
 * DNI_YA_CARGADO: lo corrige un admin.
 */
export function cargarDni(token: string, dni: string): Promise<RespuestaPerfil> {
  return apiFetch<RespuestaPerfil>('/usuarios/me/dni', {
    method: 'PATCH',
    token,
    body: { dni: dni.trim() },
  });
}

export function actualizarUbicacion(token: string, mapaUrl: string): Promise<RespuestaPerfil> {
  return apiFetch<RespuestaPerfil>('/usuarios/me/ubicacion', {
    method: 'PATCH',
    token,
    body: { mapaUrl },
  });
}

/**
 * Geocodifica la dirección sin guardarla, para mostrar el link de Maps y que el usuario lo
 * verifique antes de guardar (Datos personales).
 */
export function previewUbicacion(
  token: string,
  direccion: { provincia: string; localidad: string; calleAltura: string },
): Promise<{ ubicacion: UbicacionPreview }> {
  return apiFetch<{ ubicacion: UbicacionPreview }>('/usuarios/me/ubicacion/preview', {
    method: 'POST',
    token,
    body: direccion,
  });
}

/** Cierra las sesiones de los demás dispositivos y devuelve el token nuevo para este. */
export function cambiarPassword(
  token: string,
  passwordNueva: string,
  passwordActual?: string,
): Promise<{ token: string }> {
  return apiFetch<{ token: string }>('/usuarios/me/password', {
    method: 'PATCH',
    token,
    body: {
      passwordNueva,
      ...(passwordActual ? { passwordActual } : {}),
    },
  });
}

/** Primer paso para cambiar el correo: manda un código al nuevo. */
export function solicitarCambioEmail(
  token: string,
  emailNuevo: string,
  passwordActual?: string,
): Promise<RespuestaCodigo> {
  return apiFetch<RespuestaCodigo>('/usuarios/me/email', {
    method: 'POST',
    token,
    body: { emailNuevo, ...(passwordActual ? { passwordActual } : {}) },
  });
}

/** Cambia el correo, cierra las demás sesiones y devuelve el token nuevo para esta. */
export function confirmarCambioEmail(
  token: string,
  emailNuevo: string,
  codigo: string,
): Promise<{ token: string }> {
  return apiFetch<{ token: string }>('/usuarios/me/email/confirmar', {
    method: 'POST',
    token,
    body: { emailNuevo, codigo },
  });
}

export function darDeBajaCuenta(token: string): Promise<void> {
  return apiFetch<void>('/usuarios/me', {
    method: 'DELETE',
    token,
  });
}
