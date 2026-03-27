import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#0F172A' },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen 
          name="camera" 
          options={{
            presentation: 'fullScreenModal',
          }}
        />
        <Stack.Screen 
          name="results" 
          options={{
            presentation: 'modal',
          }}
        />
        <Stack.Screen 
          name="detail" 
          options={{
            presentation: 'modal',
          }}
        />
        <Stack.Screen name="history" />
        <Stack.Screen 
          name="product-recommendation" 
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen 
          name="product-detail" 
          options={{
            presentation: 'modal',
          }}
        />
      </Stack>
    </>
  );
}