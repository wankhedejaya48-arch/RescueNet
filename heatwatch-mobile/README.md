# React + TypeScript + Vite

## HeatWatch development

The mobile web app calls the existing FastAPI service through `VITE_API_BASE_URL`.

- Browser development: `VITE_API_BASE_URL=http://127.0.0.1:8001`
- Android on a physical device: set it to the laptop's reachable LAN address, for example `http://192.168.1.20:8001`, then rebuild and sync Capacitor.

Start the backend bound to the LAN interface for Android testing:

```text
uvicorn main:app --host 0.0.0.0 --port 8001
```

Do not use `localhost` or `127.0.0.1` in an Android build because those addresses point to the device itself.

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
