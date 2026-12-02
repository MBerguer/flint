# Flint Racer — Guía Mobile (iOS / TestFlight / Android)

## 1. Probar HOY gratis en tu iPhone o Android (sin cuenta de Apple, sin Xcode)

1. Corré el servidor expuesto en tu red local Wi-Fi:
   ```bash
   npm run dev -- --host --port 5173
   ```
2. Abrí en **Safari (iPhone)** o **Chrome (Android)** la URL `http://<IP-de-tu-Mac>:5173/?flow=1`.
3. En iPhone: tocá **Compartir → Agregar a pantalla de inicio** (*Add to Home Screen*).
4. Abrí el ícono **Flint Racer**: arranca en **pantalla completa sin barras de Safari**, orientación horizontal, con controles táctiles arcade (`◀ ▶`, `DRIFT/BRAKE`, `GAS`, `FIRE`, `MINE`, `NITRO`) y soporte automático para mandos Bluetooth (Xbox / PS5 / Backbone).

*(Para probar los controles táctiles en desktop agregá `?touch=1` a la URL.)*

## 2. Empaquetar app nativa con Capacitor (iOS & Android)

El archivo [`capacitor.config.ts`](../capacitor.config.ts) ya está configurado (`appId: com.mberguer.flintracer`, `webDir: dist`).

```bash
npm install @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
npm run build
npx cap add ios
npx cap add android
npx cap sync
```

### iOS — Probar en tu iPhone por cable (GRATIS, sin Apple Developer pago)
1. Instalá **Xcode** desde el Mac App Store.
2. Ejecutá `npx cap open ios`.
3. En **Signing & Capabilities**, elegí tu Apple ID personal gratuito como Team.
4. Conectá tu iPhone por USB y presioná **Run (▶)** (la firma gratuita dura 7 días y se renueva al volver a darle Run).

### iOS — Subir a TestFlight (requiere Apple Developer Program, USD 99/año)
1. En Xcode: `Product → Archive → Distribute App → App Store Connect → Upload`.
2. En **App Store Connect → TestFlight**, habilitá testers internos o un enlace público de beta.

### Android — APK directo gratis o Google Play (.aab)
1. Ejecutá `npx cap open android` (o compilá con Gradle en GitHub Actions `ubuntu-latest`).
2. `Build → Build APK(s)` para instalar gratis directo en cualquier Android, o `Generate Signed App Bundle (.aab)` para Google Play Console.
