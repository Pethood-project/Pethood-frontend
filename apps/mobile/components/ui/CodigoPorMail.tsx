import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { CustomButton, FORMA_BOTON_ORGANIC_PRINCIPAL } from '@/components/CustomButton';
import { CustomInput } from '@/components/CustomInput';
import { useToast } from '@/components/feedback/Toast';
import { validarCodigoRecuperacion } from '@/lib/validacionRegistro';
import { ApiError } from '@/services/api';

const ESPERA_REENVIO_S = 30;

interface CodigoPorMailProps {
  /** A dónde se mandó el código. */
  email: string;
  /** Solo en desarrollo: el backend devuelve el código para probar sin configurar el mail. */
  codigoDePrueba?: string;
  textoBoton: string;
  /** Si lanza, el mensaje se muestra debajo del campo. */
  onConfirmar: (codigo: string) => Promise<void>;
  onReenviar: () => Promise<void>;
}

/** Ingreso del código de 6 dígitos que llega por mail, con reenvío. */
export function CodigoPorMail({
  email,
  codigoDePrueba,
  textoBoton,
  onConfirmar,
  onReenviar,
}: CodigoPorMailProps) {
  const toast = useToast();
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [enviando, setEnviando] = useState(false);
  const [reenviando, setReenviando] = useState(false);
  const [espera, setEspera] = useState(ESPERA_REENVIO_S);

  useEffect(() => {
    if (espera === 0) return;
    const temporizador = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(temporizador);
  }, [espera]);

  const mensajeDe = (err: unknown, respaldo: string): string =>
    err instanceof ApiError ? err.mensaje : respaldo;

  const confirmar = async (): Promise<void> => {
    const invalido = validarCodigoRecuperacion(codigo);
    setError(invalido);
    if (invalido) return;

    setEnviando(true);
    try {
      await onConfirmar(codigo);
    } catch (err) {
      setError(mensajeDe(err, 'No pudimos confirmar el código. Revisá tu conexión.'));
    } finally {
      setEnviando(false);
    }
  };

  const reenviar = async (): Promise<void> => {
    setReenviando(true);
    try {
      await onReenviar();
      setCodigo('');
      setError(undefined);
      setEspera(ESPERA_REENVIO_S);
      toast.mostrarExito('Te enviamos un código nuevo');
    } catch (err) {
      toast.mostrarError(mensajeDe(err, 'No pudimos enviar el código. Revisá tu conexión.'));
    } finally {
      setReenviando(false);
    }
  };

  const puedeReenviar = espera === 0 && !reenviando;

  return (
    <View>
      <Text className="mb-7 text-center font-cuerpo text-[17px] leading-[24px] text-organic-neutral-600">
        Ingresá el código de 6 dígitos que enviamos a{' '}
        <Text className="font-cuerpo-semi text-organic-neutral-800">{email}</Text>. Si no lo ves,
        fijate en el correo no deseado.
      </Text>

      {codigoDePrueba ? (
        <View className="mb-5 rounded-2xl border border-organic-accent-200 bg-organic-accent-100 px-4 py-3">
          <Text className="font-cuerpo text-[15px] text-organic-accent-800">
            Código de prueba:{' '}
            <Text className="font-cuerpo-bold tracking-widest">{codigoDePrueba}</Text>
          </Text>
        </View>
      ) : null}

      <CustomInput
        organic
        label="Código"
        placeholder="000000"
        value={codigo}
        onChangeText={(valor) => {
          setCodigo(valor.replace(/\D/g, '').slice(0, 6));
          setError(undefined);
        }}
        error={error}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={6}
        required
      />

      <View className="mt-2">
        <CustomButton
          title={textoBoton}
          variant="acento"
          grande
          style={FORMA_BOTON_ORGANIC_PRINCIPAL}
          loading={enviando}
          onPress={() => void confirmar()}
        />
      </View>

      <Pressable
        onPress={() => void reenviar()}
        disabled={!puedeReenviar}
        accessibilityRole="button"
        accessibilityState={{ disabled: !puedeReenviar }}
        className="mt-4 min-h-[44px] items-center justify-center"
      >
        <Text
          className={`font-cuerpo-semi text-[16px] ${
            puedeReenviar ? 'text-organic-accent-700' : 'text-organic-neutral-500'
          }`}
        >
          {espera > 0 ? `Reenviar código en ${espera} s` : 'Reenviar código'}
        </Text>
      </Pressable>
    </View>
  );
}
