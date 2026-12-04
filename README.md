# Findy workspace

Monorepo gồm backend và frontend của Findy.

| Thư mục | Mô tả | Package manager | Node |
| --- | --- | --- | --- |
| [`findy_be/`](findy_be) | Backend NestJS + Prisma + Redis | pnpm | 22 |
| [`findy_fe/`](findy_fe) | Frontend React (Vite) + server Node nhỏ cho `/api/*` | npm | 24 |

Mỗi thư mục là một project độc lập (có `package.json`, lockfile, ESLint, Prettier, Dockerfile riêng). Xem README trong từng thư mục để biết cách chạy.

## Làm việc trong workspace

```bash
npm install                         # root: cài husky + commitlint (git hooks)
(cd findy_be && pnpm install)
(cd findy_fe && npm install)
```

- **Git hooks** (`.husky/`): `pre-commit` chạy `lint-staged` của package có file staged; `commit-msg` chạy commitlint (`<type>(<scope>): <subject>`).
- **CI/CD** (`.github/workflows/`): `be-*.yml` và `fe-*.yml`, chỉ chạy khi file của package tương ứng thay đổi.
- **Tag release:** backend `be-vX.Y.Z`, frontend `fe-vX.Y.Z`.
- **Docker image:** `ghcr.io/<owner>/<repo>/be` và `.../fe`.
- **`.claude/`, `harness.db`, `chrome-profile/`:** công cụ cục bộ, không commit.
