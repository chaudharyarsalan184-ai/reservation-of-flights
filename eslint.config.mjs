import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier';

const config = [
  { ignores: ['.next/**', 'node_modules/**', 'next-env.d.ts'] },
  ...nextVitals,
  ...nextTs,
  prettier,
  {
    rules: {
      // Secrets must never reach the browser: the API client is server-only.
      'no-restricted-syntax': [
        'error',
        {
          selector: 'MemberExpression[property.name=/^NEXT_PUBLIC_(API|SKYFARES|WEBSITE)/]',
          message: 'API URL and website ID are server-only. Do not expose them with NEXT_PUBLIC_.',
        },
      ],
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
];

export default config;
