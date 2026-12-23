export type RolUsuario = 'ADOPTANTE' | 'MIEMBRO_REFUGIO' | 'ADMIN';

/** El refugio en el que trabaja la persona. `null` en un adoptante. */
export interface RefugioDeSesion {
  id: number;
  nombre: string;
  /**
   * Activo, Pendiente_Verificacion, Suspendido o Inactivo. Solo con Activo el backend deja
   * usar el perfil de refugio (si no, 403 REFUGIO_NO_VERIFICADO). Opcional por si la sesión
   * guardada en el dispositivo es de una versión anterior.
   */
  estado?: string;
}

export interface Usuario {
  id: number;
  nombre: string;
  apellido: string;
  email: string;
  roles: RolUsuario[];
  imagenUrl?: string | null;
  telefono?: string | null;
  /** Dirección estructurada del perfil (para geocodificar). */
  provincia?: string | null;
  localidad?: string | null;
  calleAltura?: string | null;
  /** URL de Google Maps y coordenadas geocodificadas de la dirección. */
  mapaUrl?: string | null;
  latitud?: number | null;
  longitud?: number | null;
  /** Si el usuario confirmó que el link de Maps apunta a su dirección real. */
  ubicacionVerificada?: boolean;
  /**
   * Refugio al que pertenece, o `null`. Lo necesita GUI-31 para nombrarlo en la cabecera
   * del listado de chats. Opcional porque una sesión guardada antes de que el backend lo
   * mandara no lo tiene.
   */
  refugio?: RefugioDeSesion | null;
}

export interface DocumentosIdentidad {
  dniImagenUrl: string | null;
  selfieUrl: string | null;
}

export interface Perfil extends Usuario {
  telefono: string | null;
  /** Se carga una sola vez; `null` en cuentas viejas y de Google (spec 027). */
  dni: string | null;
  provincia: string | null;
  localidad: string | null;
  calleAltura: string | null;
  mapaUrl: string | null;
  latitud: number | null;
  longitud: number | null;
  ubicacionVerificada: boolean;
  imagenUrl: string | null;
  /** Identidad validada por un admin (HU-2.3, spec 002.1). */
  verificado: boolean;
  /** DNI y selfie subidos, con URL firmada de corta vida (5–10 min): no cachearla. */
  documentos: DocumentosIdentidad;
  tienePassword: boolean;
  mascotas: number;
  favoritos: number;
  valoracion: number | null;
}

export interface RespuestaPerfil {
  usuario: Perfil;
}

export interface RespuestaAuth {
  usuario: Usuario;
  token: string;
}

/** Se mandó un código por mail. `codigo` solo llega en desarrollo. */
export interface RespuestaCodigo {
  mensaje: string;
  codigo?: string;
}

/** Registrarse no abre sesión: falta confirmar el correo con el código. */
export interface RespuestaRegistro extends RespuestaCodigo {
  email: string;
}

export interface RegistroPayload {
  nombre: string;
  apellido: string;
  email: string;
  password: string;
  fechaNacimiento: string;
  telefono: string;
  /** Obligatorio (HU-1.1, spec 027): 7 u 8 dígitos. */
  dni: string;
  /** Dirección opcional; si vienen las tres, el backend geocodifica y guarda coordenadas. */
  provincia?: string;
  localidad?: string;
  calleAltura?: string;
}

export interface ActualizarPerfilPayload {
  nombre: string;
  apellido: string;
  telefono: string;
  provincia: string;
  localidad: string;
  calleAltura: string;
  ubicacionVerificada: boolean;
}

/** Resultado del preview de geocodificación (sin guardar). */
export interface UbicacionPreview {
  mapaUrl: string;
  latitud: number;
  longitud: number;
}
