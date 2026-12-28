# Chem Viewer 
Chem Viewer built on Ionic with Angular and Capacitor 


> Find Chem Viewer on the Apple App Store [here](https://apps.apple.com/tt/app/chem-viewer/id1571068897?uo=2).

## Development

Angular 22, Ionic 9, Capacitor 9. Requires Node 24+ (Capacitor CLI) and Xcode 27+ (iOS).

```sh
npm ci
npm start            # dev server
npm run test:ci      # unit tests (headless Chrome)
npm run ios:sync     # production build + copy into ios/
npx cap open ios
maestro test .maestro   # with the app installed on a booted simulator
```
