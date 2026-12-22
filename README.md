# Une todo app pour tester Cloud π Native

Projet de démonstration pour essayer la plateforme [Cloud π Native](https://cloud-pi-native.fr/) (DSO), l'offre DevSecOps du ministère de l'Intérieur et des Outre-mer. L'application elle-même compte peu. Elle sert à faire tourner une chaîne complète sur la plateforme : tests dans GitLab, images dans Harbor, déploiement Helm sur Kubernetes.

L'application est une liste de tâches :

- `apps/server` : API HTTP (Effect + Drizzle) sur Postgres, port 3000, métriques Prometheus sur `/metrics`.
- `apps/web` : interface Vue servie par nginx sur le port 8080, qui relaie `/api/` vers le serveur.
- `apps/e2e` : tests Playwright de bout en bout.
- `helm/` : chart qui déploie le serveur, le web et un cluster Postgres [CloudNativePG](https://cloudnative-pg.io).

## Développement local

Le monorepo utilise [Vite+](https://viteplus.dev) (`vp`) et pnpm.

```bash
vp install
vp run --filter server db:up        # Postgres dans Docker
vp run --filter server db:migrate
vp run dev                          # serveur + web
```

Vérifications :

```bash
vp check                            # format, lint, types
vp run -r test                      # tests unitaires
vp run e2e                          # Playwright (Chromium : vp exec --filter e2e playwright install chromium)
```

## CI

Le pipeline est dans `.gitlab-ci-dso.yml` et tourne sur le GitLab de Cloud π Native. Il s'appuie sur le [catalogue CI de la plateforme](https://github.com/cloud-pi-native/gitlab-ci-catalog) (`vault-ci.yml`, `kaniko-ci.yml`).

| Étape         | Jobs                                                                  |
| ------------- | --------------------------------------------------------------------- |
| `read-secret` | `read_secret` lit dans Vault les accès Harbor et Nexus                |
| `test`        | `check` (format, lint, types, tests unitaires) et `e2e` (Playwright)  |
| `build`       | `image-server` et `image-web` construisent les images et les poussent |

- Les images Docker Hub passent par le miroir Harbor `$REMOTE_DOCKER_HUB_REGISTRY`, dans les jobs comme dans les Dockerfiles (argument `DOCKER_HUB`).
- pnpm installe les paquets depuis le groupe npm Nexus du projet (`NPM_REGISTRY`, par défaut `https://${NEXUS_HOSTNAME}/repository/${PROJECT_PATH}-npm-group/`). L'adresse est en HTTPS : en HTTP, pnpm 12 n'envoie pas les identifiants pour les archives des paquets. Ce groupe doit contenir `npm-proxy`, un proxy de npmjs.org. Les scopes listés dans `PRIVATE_GROUPS` viennent du Nexus du projet, comme dans `node-npm.yml`.
- Kaniko construit les deux images et les pousse dans Harbor : `$IMAGE_REPOSITORY/todo-example-app-server` et `$IMAGE_REPOSITORY/todo-example-app-web`. Le tag vaut le tag Git sur un pipeline de tag, le SHA court du commit sinon. Les images ne sont pas construites sur les merge requests.

## Images et déploiement

```bash
docker build -f apps/server/Dockerfile -t todo-example-app-server .
docker build -f apps/web/Dockerfile -t todo-example-app-web .
```

Les deux builds partent de la racine du dépôt. L'image serveur lance aussi les migrations (`node dist/migrate.mjs`). Le chart les exécute dans un Job Helm avant chaque mise à jour.

```bash
helm upgrade --install todo ./helm -n todo --create-namespace \
  --set server.image.repository=<harbor>/<projet>/todo-example-app-server \
  --set web.image.repository=<harbor>/<projet>/todo-example-app-web \
  --set imageTag=<tag>
```

L'opérateur CloudNativePG doit être installé sur le cluster. Tous les réglages (ingress, métriques, base externe) sont dans `helm/values.yaml`.
