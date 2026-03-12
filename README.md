# flipbook-h5-demo

This repo now contains two parts:

- `packages/dom-flipbook`: reusable Vue 3 DOM-slot flipbook library
- `src/`: demo app consuming that library locally

## Commands

```bash
npm run dev
npm run build:demo
npm run build:lib
npm run build
```

## Library

The extracted library lives in `packages/dom-flipbook` and only supports page DOM passed through the `#pages` slot.
