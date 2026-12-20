# HW-38-react — Книга контактів (нормалізований стан)

React + Redux Toolkit. Контакти зберігаються на бекенді [mockapi.io](https://mockapi.io/) (ресурс `contacts`).

- Деплой: https://aretmbarsukov.github.io/HW-38-react/

## Запуск

1. `cp .env.example .env` і вкажіть `REACT_APP_API_URL` (базовий URL mockapi, без `/contacts`).
2. `npm install`
3. `npm start`

## Деплой на GitHub Pages

Settings → Secrets and variables → Actions → **Variables** → `REACT_APP_API_URL`.
Workflow `.github/workflows/deploy.yml` збирає проєкт і публікує гілку `gh-pages`.

## Форма стану

Контакти нормалізовані через `createEntityAdapter` (Redux Toolkit), відсортовані за іменем:

```
{
  contacts: {
    ids: ["2", "1"],
    entities: { "1": { id, name, phone }, "2": { id, name, phone } },
    isLoading: false,
    error: null
  },
  filter: ""
}
```
