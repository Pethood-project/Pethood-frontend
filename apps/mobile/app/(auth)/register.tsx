import { Ionicons } from '@expo/vector-icons';
import type { ImagePickerAsset } from 'expo-image-picker';
import { Link, router, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CustomButton, FORMA_BOTON_ORGANIC_PRINCIPAL } from '@/components/CustomButton';
import { CustomInput } from '@/components/CustomInput';
import { FechaNacimientoPicker } from '@/components/FechaNacimientoPicker';
import { useToast } from '@/components/feedback/Toast';
import { Avatar } from '@/components/ui/Avatar';
import { EncabezadoPantalla } from '@/components/ui/EncabezadoPantalla';
import { FormularioConTeclado } from '@/components/ui/FormularioConTeclado';
import { SelectField } from '@/components/ui/SelectField';
import { PROVINCIAS, localidadesDe } from '@/constants/Provincias';
import { PALETA } from '@/constants/theme';
import {
  enmascararFechaNacimiento,
  fechaADdMmAaaa,
  fechaNacimientoMaxima,
  fechaNacimientoMinima,
  parsearDdMmAaaa,
  validarFechaNacimiento,
} from '@/lib/fechaNacimiento';
import {
  abrirSelectorImagen,
  assetAArchivoLocal,
  validarAssetImagen,
} from '@/lib/elegirImagen';
import type { ArchivoImagenLocal } from '@/lib/formDataImagen';
import {
  sanitizarNombrePersona,
  sanitizarTelefono,
  validarCalleAltura,
  validarConfirmacionPassword,
  validarEmail,
  validarNombrePersona,
  validarTelefono,
} from '@/lib/validacionRegistro';
import { ApiError } from '@/services/api';
import { registro } from '@/services/auth';
import { validarDni } from '@/shared/validation/documento';
import { LIMITES } from '@/shared/validation/limits';
import { validarPasswordNueva } from '@/shared/validation/password';

interface RegisterForm {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dni: string;
  birthDate: string;
  password: string;
  confirmPassword: string;
  provincia: string;
  localidad: string;
  calleAltura: string;
}

interface RegisterErrors {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  dni?: string;
  birthDate?: string;
  password?: string;
  confirmPassword?: string;
  calleAltura?: string;
  foto?: string;
}

/**
 * GUI-02 Crear cuenta — HU-1.1 y HU-1.5 (foto opcional). Diseño del artboard 02 (paleta
 * Organic): encabezado crema fijo con la flecha redonda, campos crema y botones grandes.
 */
export default function RegisterScreen() {
  const toast = useToast();
  const [form, setForm] = useState<RegisterForm>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    dni: '',
    birthDate: '',
    password: '',
    confirmPassword: '',
    provincia: '',
    localidad: '',
    calleAltura: '',
  });
  const [foto, setFoto] = useState<ArchivoImagenLocal | undefined>();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [fechaPicker, setFechaPicker] = useState(fechaNacimientoMaxima);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | undefined>();
  const [emailYaRegistrado, setEmailYaRegistrado] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});

  const fechaMinima = useMemo(() => fechaNacimientoMinima(), []);
  const fechaMaxima = useMemo(() => fechaNacimientoMaxima(), []);

  const formularioListo = useMemo(
    () =>
      !validarNombrePersona(form.firstName, 'nombre') &&
      !validarNombrePersona(form.lastName, 'apellido') &&
      !validarEmail(form.email) &&
      !validarTelefono(form.phone) &&
      !validarDni(form.dni) &&
      !validarFechaNacimiento(form.birthDate) &&
      !validarPasswordNueva(form.password) &&
      !validarConfirmacionPassword(form.password, form.confirmPassword),
    [form],
  );

  const setFieldError = (field: keyof RegisterErrors, message?: string): void => {
    setErrors((prev) => {
      if (prev[field] === message) return prev;
      return { ...prev, [field]: message };
    });
  };

  const handleNombreChange = (value: string): void => {
    const formateado = sanitizarNombrePersona(value);
    setForm((prev) => ({ ...prev, firstName: formateado }));
    setFieldError('firstName', formateado.trim() ? validarNombrePersona(formateado, 'nombre') : undefined);
  };

  const handleApellidoChange = (value: string): void => {
    const formateado = sanitizarNombrePersona(value);
    setForm((prev) => ({ ...prev, lastName: formateado }));
    setFieldError('lastName', formateado.trim() ? validarNombrePersona(formateado, 'apellido') : undefined);
  };

  const handleEmailChange = (value: string): void => {
    setForm((prev) => ({ ...prev, email: value }));
    setFieldError('email', value.trim() ? validarEmail(value) : undefined);
  };

  const handlePhoneChange = (value: string): void => {
    const formateado = sanitizarTelefono(value);
    setForm((prev) => ({ ...prev, phone: formateado }));
    setFieldError('phone', formateado ? validarTelefono(formateado) : undefined);
  };

  // Sólo dígitos: el DNI se carga sin puntos (HU-1.1, spec 027).
  const handleDniChange = (value: string): void => {
    const formateado = value.replace(/\D/g, '');
    setForm((prev) => ({ ...prev, dni: formateado }));
    setFieldError('dni', formateado ? (validarDni(formateado) ?? undefined) : undefined);
  };

  // Al cambiar de provincia se limpia la localidad: las del listado anterior ya no aplican.
  const handleProvinciaChange = (value: string): void => {
    setForm((prev) => ({ ...prev, provincia: value, localidad: '' }));
  };

  const handleLocalidadChange = (value: string): void => {
    setForm((prev) => ({ ...prev, localidad: value }));
  };

  const handleCalleAlturaChange = (value: string): void => {
    setForm((prev) => ({ ...prev, calleAltura: value }));
    setFieldError('calleAltura', value.trim() ? validarCalleAltura(value) : undefined);
  };

  const handleBirthDateChange = (value: string): void => {
    const birthDate = enmascararFechaNacimiento(value, form.birthDate);
    setForm((prev) => ({ ...prev, birthDate }));
    setFieldError('birthDate', birthDate ? validarFechaNacimiento(birthDate) : undefined);
  };

  const handlePasswordChange = (value: string): void => {
    setForm((prev) => ({ ...prev, password: value }));
    setErrors((prev) => ({
      ...prev,
      password: value ? (validarPasswordNueva(value) ?? undefined) : undefined,
      confirmPassword: form.confirmPassword
        ? validarConfirmacionPassword(value, form.confirmPassword)
        : prev.confirmPassword,
    }));
  };

  const handleConfirmPasswordChange = (value: string): void => {
    setForm((prev) => ({ ...prev, confirmPassword: value }));
    setFieldError(
      'confirmPassword',
      value ? validarConfirmacionPassword(form.password, value) : undefined,
    );
  };

  const aplicarFecha = (fecha: Date): void => {
    const limitada = fecha > fechaMaxima ? fechaMaxima : fecha < fechaMinima ? fechaMinima : fecha;
    setFechaPicker(limitada);
    setForm((prev) => ({ ...prev, birthDate: fechaADdMmAaaa(limitada) }));
    setFieldError('birthDate', undefined);
  };

  const abrirCalendario = (): void => {
    setFechaPicker(parsearDdMmAaaa(form.birthDate) ?? fechaMaxima);
    setShowDatePicker(true);
  };

  const seleccionarFecha = (fecha: Date): void => {
    aplicarFecha(fecha);
    setShowDatePicker(false);
  };

  const aplicarAsset = (asset: ImagePickerAsset): void => {
    const errorArchivo = validarAssetImagen(asset);
    if (errorArchivo) {
      setErrors((prev) => ({ ...prev, foto: errorArchivo }));
      return;
    }

    setFoto(assetAArchivoLocal(asset));
    setErrors((prev) => ({ ...prev, foto: undefined }));
  };

  const setErrorFoto = (mensaje: string): void => {
    setErrors((prev) => ({ ...prev, foto: mensaje }));
  };

  const abrirSelectorFoto = (): void => {
    abrirSelectorImagen({
      titulo: 'Foto de perfil',
      mensaje: '¿De dónde querés tomarla?',
      onElegida: aplicarAsset,
      onQuitar: foto ? () => setFoto(undefined) : undefined,
      onErrorPermisoGaleria: setErrorFoto,
      onErrorPermisoCamara: setErrorFoto,
    });
  };

  const validateForm = (): boolean => {
    const nextErrors: RegisterErrors = {
      firstName: validarNombrePersona(form.firstName, 'nombre'),
      lastName: validarNombrePersona(form.lastName, 'apellido'),
      email: validarEmail(form.email),
      phone: validarTelefono(form.phone),
      dni: validarDni(form.dni) ?? undefined,
      birthDate: validarFechaNacimiento(form.birthDate),
      password: validarPasswordNueva(form.password) ?? undefined,
      confirmPassword: validarConfirmacionPassword(form.password, form.confirmPassword),
      calleAltura: validarCalleAltura(form.calleAltura),
    };

    setErrors((prev) => ({ ...nextErrors, foto: prev.foto }));
    return !Object.values(nextErrors).some(Boolean);
  };

  const explicarQueFalta = (): void => {
    validateForm();
    toast.mostrarAdvertencia('Completá todos los campos obligatorios.');
  };

  const handleRegister = async (): Promise<void> => {
    if (!validateForm()) return;

    setLoading(true);
    setFormError(undefined);
    setEmailYaRegistrado(false);
    try {
      const respuesta = await registro(
        {
          nombre: form.firstName.trim(),
          apellido: form.lastName.trim(),
          email: form.email.trim(),
          password: form.password,
          fechaNacimiento: form.birthDate.trim(),
          telefono: form.phone.trim(),
          dni: form.dni.trim(),
          provincia: form.provincia.trim(),
          localidad: form.localidad.trim(),
          calleAltura: form.calleAltura.trim(),
        },
        foto,
      );
      router.replace({
        pathname: '/confirmar-email',
        params: {
          email: respuesta.email,
          ...(respuesta.codigo ? { codigo: respuesta.codigo } : {}),
        },
      } as unknown as Href);
    } catch (error) {
      const mensaje =
        error instanceof ApiError
          ? error.mensaje
          : 'No pudimos crear tu cuenta. Revisá tu conexión e intentalo de nuevo.';
      setFormError(mensaje);
      setEmailYaRegistrado(error instanceof ApiError && error.codigo === 'EMAIL_DUPLICADO');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-organic-bg">
      <SafeAreaView className="flex-1" edges={['top', 'bottom']}>
        <EncabezadoPantalla barra titulo="Crear cuenta" onVolver={() => router.back()} />

        <FormularioConTeclado
          showsVerticalScrollIndicator={false}
          contentContainerClassName="flex-grow px-6 pb-8 pt-5"
        >
          <Text className="mb-1.5 font-cuerpo text-[17px] text-organic-neutral-600">
            Completá tus datos para unirte a PetHood
          </Text>
          <Text className="mb-6 font-cuerpo text-[15px] text-organic-neutral-500">
            Los campos con <Text className="text-organic-accent-600">*</Text> son obligatorios
          </Text>

          <View className="mb-6 items-center">
            <Pressable
              onPress={abrirSelectorFoto}
              accessibilityRole="button"
              accessibilityLabel="Elegir foto de perfil"
              className="relative"
            >
              {foto ? (
                <Avatar uri={foto.uri} tamanio={112} variante="organic" tono="neutro" />
              ) : (
                <View className="h-28 w-28 items-center justify-center rounded-full border border-organic-neutral-300 bg-organic-neutral-100">
                  <Ionicons name="camera-outline" size={36} color={PALETA.accent[600]} />
                </View>
              )}
              <View className="absolute bottom-0 right-0 h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-organic-accent-600">
                <Ionicons name={foto ? 'pencil' : 'add'} size={16} color={PALETA.blanco} />
              </View>
            </Pressable>
            <Text className="mt-2 font-cuerpo text-[15px] text-organic-neutral-600">
              Foto de perfil (opcional)
            </Text>
            {foto && Platform.OS === 'web' ? (
              <Pressable
                onPress={() => setFoto(undefined)}
                accessibilityRole="button"
                accessibilityLabel="Quitar foto de perfil"
                className="mt-1"
              >
                <Text className="font-cuerpo-semi text-[15px] text-red-500">Quitar foto</Text>
              </Pressable>
            ) : null}
            {errors.foto ? (
              <Text className="mt-1.5 font-cuerpo text-[15px] text-red-500">{errors.foto}</Text>
            ) : null}
          </View>

          <View className="flex-row gap-3">
            <View className="flex-1">
              <CustomInput
                organic
                label="Nombre"
                placeholder="Tu nombre"
                value={form.firstName}
                onChangeText={handleNombreChange}
                onBlur={() =>
                  setFieldError('firstName', validarNombrePersona(form.firstName, 'nombre'))
                }
                error={errors.firstName}
                autoCapitalize="words"
                autoCorrect={false}
                autoComplete="given-name"
                textContentType="givenName"
                maxLength={50}
                required
              />
            </View>
            <View className="flex-1">
              <CustomInput
                organic
                label="Apellido"
                placeholder="Tu apellido"
                value={form.lastName}
                onChangeText={handleApellidoChange}
                onBlur={() =>
                  setFieldError('lastName', validarNombrePersona(form.lastName, 'apellido'))
                }
                error={errors.lastName}
                autoCapitalize="words"
                autoCorrect={false}
                autoComplete="family-name"
                textContentType="familyName"
                maxLength={50}
                required
              />
            </View>
          </View>

          <CustomInput
            organic
            label="Correo electrónico"
            placeholder="tu@correo.com"
            value={form.email}
            onChangeText={handleEmailChange}
            onBlur={() => setFieldError('email', validarEmail(form.email))}
            error={errors.email}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            required
          />

          <CustomInput
            organic
            label="Teléfono"
            placeholder="Ej. +2615123456"
            value={form.phone}
            onChangeText={handlePhoneChange}
            onBlur={() => setFieldError('phone', validarTelefono(form.phone))}
            error={errors.phone}
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            maxLength={16}
            required
          />

          <CustomInput
            organic
            label="DNI"
            placeholder="Sin puntos, ej. 30123456"
            value={form.dni}
            onChangeText={handleDniChange}
            onBlur={() => setFieldError('dni', validarDni(form.dni) ?? undefined)}
            error={errors.dni}
            keyboardType="number-pad"
            maxLength={8}
            required
          />

          <View className="mb-4">
            <SelectField
              organic
              grande
              label="Provincia"
              placeholder="Elegí tu provincia"
              opciones={PROVINCIAS.map((provincia) => ({
                valor: provincia.nombre,
                etiqueta: provincia.nombre,
              }))}
              valor={form.provincia || null}
              onChange={handleProvinciaChange}
              buscable
            />
          </View>

          <View className="mb-4">
            <SelectField
              organic
              grande
              label="Localidad"
              placeholder="Elegí tu localidad"
              opciones={localidadesDe(form.provincia).map((localidad) => ({
                valor: localidad,
                etiqueta: localidad,
              }))}
              valor={form.localidad || null}
              onChange={handleLocalidadChange}
              deshabilitado={!form.provincia}
              textoDeshabilitado="Elegí primero la provincia"
              buscable
            />
          </View>

          <CustomInput
            organic
            label="Calle y altura"
            placeholder="Ej. Av. San Martín 123"
            value={form.calleAltura}
            onChangeText={handleCalleAlturaChange}
            onBlur={() => setFieldError('calleAltura', validarCalleAltura(form.calleAltura))}
            error={errors.calleAltura}
            autoCapitalize="words"
            maxLength={LIMITES.usuario.calleAltura.max}
          />

          <CustomInput
            organic
            label="Fecha de nacimiento"
            placeholder="DD/MM/AAAA"
            value={form.birthDate}
            onChangeText={handleBirthDateChange}
            onBlur={() => setFieldError('birthDate', validarFechaNacimiento(form.birthDate))}
            error={errors.birthDate}
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={10}
            autoCorrect={false}
            rightIcon={<Ionicons name="calendar-outline" size={24} color={PALETA.accent[600]} />}
            onRightIconPress={abrirCalendario}
            required
          />

          <CustomInput
            organic
            label="Contraseña"
            placeholder="Mínimo 8 caracteres"
            value={form.password}
            onChangeText={handlePasswordChange}
            onBlur={() =>
              setFieldError('password', validarPasswordNueva(form.password) ?? undefined)
            }
            error={errors.password}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            rightIcon={
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={24}
                color={PALETA.neutral[500]}
              />
            }
            onRightIconPress={() => setShowPassword((prev) => !prev)}
            required
          />

          <CustomInput
            organic
            label="Repetí tu contraseña"
            placeholder="Volvé a escribirla"
            value={form.confirmPassword}
            onChangeText={handleConfirmPasswordChange}
            onBlur={() =>
              setFieldError(
                'confirmPassword',
                validarConfirmacionPassword(form.password, form.confirmPassword),
              )
            }
            error={errors.confirmPassword}
            secureTextEntry={!showConfirmPassword}
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            rightIcon={
              <Ionicons
                name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                size={24}
                color={PALETA.neutral[500]}
              />
            }
            onRightIconPress={() => setShowConfirmPassword((prev) => !prev)}
            required
          />

          {formError ? (
            <Text className="mb-3 font-cuerpo text-[15px] text-red-500">{formError}</Text>
          ) : null}

          {/* También es el camino de quien dio de baja su cuenta y quiere volver. */}
          {emailYaRegistrado ? (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/recuperar',
                  params: { email: form.email.trim() },
                } as unknown as Href)
              }
              accessibilityRole="button"
              className="mb-3 min-h-[44px] justify-center"
            >
              <Text className="font-cuerpo-semi text-[16px] text-organic-accent-700">
                ¿Es tu cuenta? Recuperá el acceso con un código
              </Text>
            </Pressable>
          ) : null}

          <View className="mt-4">
            <CustomButton
              title="Registrarme"
              variant="acento"
              grande
              style={FORMA_BOTON_ORGANIC_PRINCIPAL}
              loading={loading}
              disabled={!formularioListo}
              onPress={handleRegister}
              onPressDeshabilitado={explicarQueFalta}
            />
          </View>

          <View className="mt-6 items-center">
            <Text className="font-cuerpo text-[16px] text-organic-neutral-600">
              ¿Ya tenés cuenta?{' '}
              <Link href="/login" asChild>
                <Pressable>
                  <Text className="font-cuerpo-semi text-[16px] text-organic-accent-700">
                    Iniciá sesión
                  </Text>
                </Pressable>
              </Link>
            </Text>
          </View>
        </FormularioConTeclado>
      </SafeAreaView>

      <FechaNacimientoPicker
        visible={showDatePicker}
        value={fechaPicker}
        minimumDate={fechaMinima}
        maximumDate={fechaMaxima}
        onSelect={seleccionarFecha}
        onCancel={() => setShowDatePicker(false)}
      />
    </View>
  );
}
