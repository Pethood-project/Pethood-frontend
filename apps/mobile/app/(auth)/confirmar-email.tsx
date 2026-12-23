import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CodigoPorMail } from '@/components/ui/CodigoPorMail';
import { EncabezadoPantalla } from '@/components/ui/EncabezadoPantalla';
import { FormularioConTeclado } from '@/components/ui/FormularioConTeclado';
import { PALETA } from '@/constants/theme';
import { useSesion } from '@/hooks/useSesion';
import { confirmarEmail, reenviarCodigo } from '@/services/auth';

/**
 * Último paso del registro: el código de 6 dígitos que llega por mail. También se llega desde
 * el login si la cuenta quedó sin confirmar. Recién con el código se abre la sesión.
 */
export default function ConfirmarEmailScreen() {
  const router = useRouter();
  const { establecerSesion } = useSesion();
  const params = useLocalSearchParams<{ email?: string; codigo?: string }>();
  const email = typeof params.email === 'string' ? params.email : '';
  const [codigoDePrueba, setCodigoDePrueba] = useState(params.codigo);

  const volver = (): void => {
    if (router.canGoBack()) router.back();
    else router.replace('/login');
  };

  return (
    <View className="flex-1 bg-organic-bg">
      <SafeAreaView className="flex-1" edges={['top', 'bottom']}>
        <EncabezadoPantalla barra titulo="Confirmá tu correo" onVolver={volver} />

        <FormularioConTeclado
          showsVerticalScrollIndicator={false}
          contentContainerClassName="flex-grow px-6 pb-8 pt-8"
        >
          <View className="mb-5 h-20 w-20 items-center justify-center self-center rounded-full bg-organic-accent-100">
            <Ionicons name="mail-outline" size={36} color={PALETA.accent[600]} />
          </View>

          <Text className="mb-1 text-center font-titulo text-[26px] leading-[32px] text-organic-neutral-900">
            Revisá tu correo
          </Text>

          <CodigoPorMail
            email={email}
            codigoDePrueba={codigoDePrueba}
            textoBoton="Confirmar y entrar"
            onConfirmar={async (codigo) => {
              const sesion = await confirmarEmail(email, codigo);
              await establecerSesion(sesion.token, sesion.usuario);
              router.replace('/(tabs)');
            }}
            onReenviar={async () => setCodigoDePrueba((await reenviarCodigo(email)).codigo)}
          />
        </FormularioConTeclado>
      </SafeAreaView>
    </View>
  );
}
