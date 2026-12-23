/**
 * Cambiar el correo de la cuenta en dos pasos: contraseña actual + correo nuevo, y el código que
 * llega a ese correo. Hasta confirmarlo, la cuenta sigue con el anterior.
 */
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CustomButton, FORMA_BOTON_ORGANIC_PRINCIPAL } from '@/components/CustomButton';
import { CustomInput } from '@/components/CustomInput';
import { useToast } from '@/components/feedback/Toast';
import { CodigoPorMail } from '@/components/ui/CodigoPorMail';
import { EncabezadoPantalla } from '@/components/ui/EncabezadoPantalla';
import { FormularioConTeclado } from '@/components/ui/FormularioConTeclado';
import { PALETA } from '@/constants/theme';
import { useSesion } from '@/hooks/useSesion';
import { validarEmail } from '@/lib/validacionRegistro';
import { ApiError } from '@/services/api';
import { confirmarCambioEmail, obtenerPerfil, solicitarCambioEmail } from '@/services/usuarios';

export default function CambiarEmailScreen() {
  const router = useRouter();
  const toast = useToast();
  const { token, usuario, actualizarToken, actualizarUsuario } = useSesion();

  const [tienePassword, setTienePassword] = useState(true);
  const [cargando, setCargando] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [verPassword, setVerPassword] = useState(false);
  const [errores, setErrores] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | undefined>();
  const [enviando, setEnviando] = useState(false);
  /** Con valor, el código ya se mandó y se muestra el segundo paso. */
  const [pedido, setPedido] = useState<{ email: string; codigo?: string } | null>(null);

  useEffect(() => {
    if (!token) return;
    void obtenerPerfil(token)
      .then((respuesta) => setTienePassword(respuesta.usuario.tienePassword))
      .catch(() => setTienePassword(true))
      .finally(() => setCargando(false));
  }, [token]);

  const pedirCodigo = async (emailNuevo: string): Promise<void> => {
    if (!token) return;
    const respuesta = await solicitarCambioEmail(
      token,
      emailNuevo,
      tienePassword ? password : undefined,
    );
    setPedido({ email: emailNuevo, codigo: respuesta.codigo });
  };

  const enviar = async (): Promise<void> => {
    const siguiente = {
      email: validarEmail(email),
      password: tienePassword && !password ? 'Ingresá tu contraseña actual' : undefined,
    };
    setErrores(siguiente);
    if (siguiente.email || siguiente.password) return;

    setEnviando(true);
    setFormError(undefined);
    try {
      await pedirCodigo(email.trim().toLowerCase());
    } catch (error) {
      setFormError(
        error instanceof ApiError
          ? error.mensaje
          : 'No pudimos enviar el código. Revisá tu conexión e intentalo de nuevo.',
      );
    } finally {
      setEnviando(false);
    }
  };

  const confirmar = async (emailNuevo: string, codigo: string): Promise<void> => {
    if (!token) return;
    const sesion = await confirmarCambioEmail(token, emailNuevo, codigo);
    await actualizarToken(sesion.token);
    if (usuario) await actualizarUsuario({ ...usuario, email: emailNuevo });
    toast.mostrarExito('Tu correo se actualizó con éxito');
    router.back();
  };

  return (
    <View className="flex-1 bg-organic-bg">
      <SafeAreaView className="flex-1" edges={['top', 'bottom']}>
        <EncabezadoPantalla
          barra
          titulo="Cambiar correo"
          onVolver={() => (pedido ? setPedido(null) : router.back())}
        />

        {cargando ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={PALETA.accent[600]} />
          </View>
        ) : (
          <FormularioConTeclado
            showsVerticalScrollIndicator={false}
            contentContainerClassName="flex-grow px-6 pb-8 pt-6"
          >
            {pedido ? (
              <CodigoPorMail
                email={pedido.email}
                codigoDePrueba={pedido.codigo}
                textoBoton="Confirmar correo"
                onConfirmar={(codigo) => confirmar(pedido.email, codigo)}
                onReenviar={() => pedirCodigo(pedido.email)}
              />
            ) : (
              <>
                <Text className="mb-6 font-cuerpo text-[17px] leading-[24px] text-organic-neutral-600">
                  Tu correo actual es{' '}
                  <Text className="font-cuerpo-semi text-organic-neutral-800">
                    {usuario?.email}
                  </Text>
                  . Te vamos a enviar un código al nuevo para confirmarlo.
                </Text>

                <CustomInput
                  organic
                  label="Correo nuevo"
                  placeholder="tu@correo.com"
                  value={email}
                  onChangeText={(valor) => {
                    setEmail(valor);
                    setErrores((prev) => ({ ...prev, email: undefined }));
                  }}
                  error={errores.email}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  textContentType="emailAddress"
                  required
                />

                {tienePassword ? (
                  <CustomInput
                    organic
                    label="Contraseña actual"
                    placeholder="Tu contraseña actual"
                    value={password}
                    onChangeText={(valor) => {
                      setPassword(valor);
                      setErrores((prev) => ({ ...prev, password: undefined }));
                    }}
                    error={errores.password}
                    secureTextEntry={!verPassword}
                    autoCapitalize="none"
                    autoComplete="password"
                    textContentType="password"
                    rightIcon={
                      <Ionicons
                        name={verPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={24}
                        color={PALETA.neutral[500]}
                      />
                    }
                    onRightIconPress={() => setVerPassword((prev) => !prev)}
                    required
                  />
                ) : null}

                {formError ? (
                  <Text className="mb-3 font-cuerpo text-[15px] text-red-500">{formError}</Text>
                ) : null}

                <CustomButton
                  title="Enviar código"
                  variant="acento"
                  grande
                  style={FORMA_BOTON_ORGANIC_PRINCIPAL}
                  loading={enviando}
                  onPress={() => void enviar()}
                />
              </>
            )}
          </FormularioConTeclado>
        )}
      </SafeAreaView>
    </View>
  );
}
