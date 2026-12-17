import { Stack, usePathname } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { EncuestaProvider } from '../src/features/encuesta/store';
import { Arranque } from '../src/components/Arranque';
import { Marco } from '../src/components/Marco';
import { AuthProvider, useAuth } from '../src/lib/auth';
import { useAbrirAviso } from '../src/lib/abrirAviso';
import { limpiarEnDirecto } from '../src/lib/temporizadorEnDirecto';
import { colors } from '../src/theme';
import { apuntarUso, pantallaDeRuta } from '../src/lib/uso';

// Animación del logo al abrir la app, hasta saber si hay sesión (Inicio se va cargando por detrás).
function AnimacionArranque() {
  const { cargando } = useAuth();
  return <Arranque listo={!cargando} />;
}

// Cuenta cada pantalla que se abre (solo su nombre), con sesión iniciada.
function MedirPantallas() {
  const ruta = usePathname();
  const { sesion } = useAuth();
  useEffect(() => {
    if (!sesion) return;
    const p = pantallaDeRuta(ruta);
    if (p) apuntarUso(p);
  }, [ruta, sesion]);
  return null;
}

export default function Layout() {
  useAbrirAviso();
  // iPhone: quita de la pantalla de bloqueo los temporizadores que ya han terminado.
  useEffect(() => {
    limpiarEnDirecto();
    const sub = AppState.addEventListener('change', (e) => e === 'active' && limpiarEnDirecto());
    return () => sub.remove();
  }, []);
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <EncuestaProvider>
          <StatusBar style="dark" />
          <Marco>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.bg },
              animation: 'slide_from_right',
            }}
          >
            <Stack.Screen name="index" options={{ animation: 'fade' }} />
            <Stack.Screen name="(tabs)" options={{ animation: 'fade', gestureEnabled: false }} />
            <Stack.Screen name="auth" options={{ animation: 'fade' }} />
            {/* Receta, menú completo y especial llevan la misma barra de abajo: se abren con un fundido rápido
                para que la barra no se mueva ni parezca que se recarga. */}
            <Stack.Screen name="receta/[id]" options={{ animation: 'fade', animationDuration: 150 }} />
            <Stack.Screen name="menu" options={{ animation: 'fade', animationDuration: 150 }} />
            <Stack.Screen name="especial" options={{ animation: 'fade', animationDuration: 150 }} />
            <Stack.Screen name="recetario" options={{ animation: 'fade', animationDuration: 150 }} />
            <Stack.Screen name="actividad" options={{ animation: 'fade', animationDuration: 150 }} />
            <Stack.Screen name="sesion" options={{ animation: 'fade', animationDuration: 150 }} />
            <Stack.Screen name="semana" options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="cocinar" options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="tutorial" options={{ animation: 'fade', gestureEnabled: false }} />
            <Stack.Screen name="suscripcion" options={{ animation: 'slide_from_bottom' }} />
          </Stack>
          </Marco>
          <AnimacionArranque />
          <MedirPantallas />
        </EncuestaProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
