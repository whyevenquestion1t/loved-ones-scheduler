# Kubernetes hosting

The API and the mobile web preview run as containers on any cluster that can pull from GitHub Container Registry and install a Helm release. That includes GKE, EKS, DOKS, k3s, and kind. Pull requests get an isolated namespace, database, and hostname. Closing the pull request removes them.

## What is deployed

| Piece                                    | Image                                          | Kubernetes                                          |
| ---------------------------------------- | ---------------------------------------------- | --------------------------------------------------- |
| SvelteKit API (`@sveltejs/adapter-node`) | `ghcr.io/<owner>/loved-ones-scheduler`         | Deployment, Service, probes on `GET /api/health`    |
| Mobile web preview (Vite build, nginx)   | `ghcr.io/<owner>/loved-ones-scheduler-preview` | Deployment, Service, probes on `GET /healthz`       |
| Prisma migrations                        | same API image, command `/app/migrate.sh`      | Helm hook Job                                       |
| Preview Postgres                         | `postgres:16-alpine`                           | StatefulSet and headless Service, only when enabled |

The chart is `deploy/helm/loved-ones`. `values.yaml` is the shared default. `values-prod.yaml` turns on two replicas, a horizontal pod autoscaler, TLS, and an external database. `values-preview.yaml` turns on one replica, `pullPolicy: Always`, and a database that lives only in that namespace.

Private settings (`DATABASE_URL`, Stripe, OpenAI, Twilio) are read when the process starts. They are not baked into the image. `PUBLIC_APP_URL`, `ORIGIN`, and `CORS_ORIGINS` are set by the chart from the ingress hosts. Checkout may return to localhost, `PUBLIC_APP_URL`, or an origin listed in `CORS_ORIGINS`.

### Hostnames

Production, from `values-prod.yaml`:

- `PROD_DOMAIN` serves the SvelteKit app and `/api`
- `preview.PROD_DOMAIN` serves the mobile web client, which calls the API host

A pull request `42` on domain `preview.example.com`:

- `https://pr-42.preview.example.com/` is the mobile web app
- `https://pr-42.preview.example.com/api/...` is the API on that same host
- `https://pr-42-api.preview.example.com/` is the SvelteKit app, including `GET /api/health`

`previewEnv.routing=split` points the web container at the dedicated API host instead of the same-origin `/api` path. Both hosts are still created. A single wildcard `*.preview.example.com` covers `pr-42` and `pr-42-api`.

With the bundled database, the migration hook is `post-install,pre-upgrade` because Postgres does not exist yet during `pre-install`. The API pod also runs `/app/migrate.sh` as an init container and waits until the database accepts connections. Production uses an external `DATABASE_URL` and a `pre-install,pre-upgrade` hook. The chart refuses to render `pre-install` together with the bundled database.

## GitHub configuration

Secrets (Settings → Secrets and variables → Actions → Secrets):

| Name                    | Used for                                                                                                                           |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `KUBECONFIG`            | Raw kubeconfig YAML, or the same file base64-encoded. When this is empty, image jobs still pass and the cluster steps are skipped. |
| `DATABASE_URL`          | Production only. Example: `postgresql://loved:secret@db.example.com:5432/loved_ones?schema=public`                                 |
| `OPENAI_API_KEY`        | Message generation                                                                                                                 |
| `TWILIO_ACCOUNT_SID`    | SMS                                                                                                                                |
| `TWILIO_AUTH_TOKEN`     | SMS                                                                                                                                |
| `TWILIO_PHONE_NUMBER`   | SMS                                                                                                                                |
| `STRIPE_SECRET_KEY`     | Checkout                                                                                                                           |
| `STRIPE_WEBHOOK_SECRET` | `POST /api/webhook/stripe`                                                                                                         |
| `GHCR_PULL_TOKEN`       | Optional `read:packages` token when the GHCR packages are private. The workflow creates a `ghcr-pull` image pull secret.           |

Variables:

| Name             | Used for                                                                                                |
| ---------------- | ------------------------------------------------------------------------------------------------------- |
| `PREVIEW_DOMAIN` | Apex for `pr-<number>.<domain>`. When it is empty, previews are rendered with HTTP and TLS is left off. |
| `PROD_DOMAIN`    | Production API host. The preview web host is `preview.<PROD_DOMAIN>`.                                   |
| `PROD_NAMESPACE` | Optional. Defaults to `loved-ones`.                                                                     |

Non-empty app secrets are merged into the `loved-ones-env` secret in the target namespace. Empty values do not erase keys that are already there. The chart reads that secret with `envFrom`. On a preview namespace the chart sets `DATABASE_URL` itself, so the workflow does not write a database URL for pull requests.

The workflows use `GITHUB_TOKEN` to push to GHCR. Package names are `loved-ones-scheduler` and `loved-ones-scheduler-preview` under the repository owner. If the packages are private, either make them public in the package settings or set `GHCR_PULL_TOKEN`. Image tags are the commit SHA in production and `pr-<number>` on pull requests. Preview tags move, so those pods use `imagePullPolicy: Always`.

## Ingress, DNS, and certificates

Install ingress-nginx and cert-manager once on the cluster:

```bash
helm upgrade --install ingress-nginx ingress-nginx \
  --repo https://kubernetes.github.io/ingress-nginx \
  --namespace ingress-nginx --create-namespace

helm upgrade --install cert-manager cert-manager \
  --repo https://charts.jetstack.io \
  --namespace cert-manager --create-namespace \
  --set crds.enabled=true
```

Create a ClusterIssuer that matches `ingress.certManager.clusterIssuer` (the chart default is `letsencrypt-prod`). Point these DNS records at the ingress load balancer:

- `PROD_DOMAIN`
- `preview.PROD_DOMAIN`, or a wildcard `*.PROD_DOMAIN`
- `*.PREVIEW_DOMAIN` for pull requests

The chart sets `cert-manager.io/cluster-issuer` and puts both hosts on one TLS secret. `ingress.className` defaults to `nginx`. Override it for another ingress controller. Annotations in `ingress.annotations` are copied onto the Ingress. The cert-manager annotation is added only when it is not already in that map.

A sample deployer account is in `deploy/manifests/preview-deployer.yaml`. It can create and delete namespaces and install this chart. Use it on a cluster reserved for this app. On a shared cluster, replace it with a binding that only covers the production namespace and `pr-*` namespaces.

```bash
kubectl apply -f deploy/manifests/preview-deployer.yaml
kubectl -n loved-ones-system create token loved-ones-deployer --duration=8760h
```

Build a kubeconfig for that token and store it as `KUBECONFIG`.

## Workflows

`.github/workflows/ci.yml` lints the chart, renders production and preview values, checks the manifests with kubeconform, and builds both images without pushing them.

`.github/workflows/preview-env.yml` runs on pull request `opened`, `synchronize`, `reopened`, and `closed`.

- On open or update it builds and pushes both images to GHCR. If `KUBECONFIG` is set, it installs release `loved-ones` into namespace `pr-<number>` and writes a sticky comment with the web and API URLs. If `KUBECONFIG` is missing, the apply is skipped, the job stays green, and the step summary says how to connect the cluster.
- On close it uninstalls the release and deletes the namespace, then updates the same comment. That step is also skipped when `KUBECONFIG` is unset.

`.github/workflows/deploy-prod.yml` runs on pushes to `main` and `workflow_dispatch`. It pushes images tagged with the commit SHA and, when `KUBECONFIG` is set, upgrades the production release. Without `KUBECONFIG` it reports that the images were pushed and does not fail.

Fork pull requests cannot push to this repository's GHCR, so their preview jobs are skipped.

## Install by hand

Render and check the manifests:

```bash
helm lint deploy/helm/loved-ones
helm lint deploy/helm/loved-ones -f deploy/helm/loved-ones/values-prod.yaml
helm lint deploy/helm/loved-ones -f deploy/helm/loved-ones/values-preview.yaml
deploy/scripts/validate-manifests.sh
```

Production, after `loved-ones-env` exists or the workflow has created it:

```bash
helm upgrade --install loved-ones deploy/helm/loved-ones \
  --namespace loved-ones --create-namespace \
  --atomic --wait --timeout 15m \
  --values deploy/helm/loved-ones/values-prod.yaml \
  --set global.imageOwner=OWNER \
  --set backend.image.tag=GIT_SHA \
  --set previewWeb.image.tag=GIT_SHA \
  --set ingress.backendHost=lovedones.example.com \
  --set ingress.previewHost=preview.lovedones.example.com
```

One pull request:

```bash
helm upgrade --install loved-ones deploy/helm/loved-ones \
  --namespace pr-42 --create-namespace \
  --atomic --wait --timeout 10m \
  --values deploy/helm/loved-ones/values-preview.yaml \
  --set-string previewEnv.prNumber=42 \
  --set previewEnv.domain=preview.example.com \
  --set global.imageOwner=OWNER \
  --set backend.image.tag=pr-42 \
  --set previewWeb.image.tag=pr-42
```

Remove it with `helm uninstall loved-ones --namespace pr-42` and `kubectl delete namespace pr-42`.

To keep preview data on a volume, set `postgresql.persistence.enabled=true` and, if the cluster has no default StorageClass, set `postgresql.persistence.storageClass`. The password in `values-preview.yaml` is for throwaway databases. Production leaves `postgresql.enabled` false and reads `DATABASE_URL` from `loved-ones-env`.

Pods run as non-root, drop all capabilities, and set a runtime-default seccomp profile. The API and preview containers use a read-only root filesystem with emptyDir mounts for `/tmp` (and nginx cache and logs). The Postgres container keeps a writable root filesystem because its entrypoint writes outside those mounts. Probes call `/api/health` and `/healthz` and do not depend on Postgres, OpenAI, Stripe, or Twilio.

## Local cluster

kind:

```bash
kind create cluster
helm upgrade --install ingress-nginx ingress-nginx \
  --repo https://kubernetes.github.io/ingress-nginx \
  --namespace ingress-nginx --create-namespace \
  --set controller.service.type=NodePort

docker build -t docker.io/library/loved-ones-scheduler:dev .
docker build -f mobile/preview/Dockerfile \
  --build-arg VITE_API_BASE_URL=http://pr-1.127.0.0.1.nip.io \
  --build-arg VITE_DATA_SOURCE=api \
  -t docker.io/library/loved-ones-scheduler-preview:dev mobile
kind load docker-image docker.io/library/loved-ones-scheduler:dev docker.io/library/loved-ones-scheduler-preview:dev

kubectl create namespace pr-1
kubectl -n pr-1 create secret generic loved-ones-env \
  --from-literal=OPENAI_API_KEY="$OPENAI_API_KEY" \
  --from-literal=STRIPE_SECRET_KEY="$STRIPE_SECRET_KEY" \
  --from-literal=STRIPE_WEBHOOK_SECRET="$STRIPE_WEBHOOK_SECRET" \
  --from-literal=TWILIO_ACCOUNT_SID="$TWILIO_ACCOUNT_SID" \
  --from-literal=TWILIO_AUTH_TOKEN="$TWILIO_AUTH_TOKEN" \
  --from-literal=TWILIO_PHONE_NUMBER="$TWILIO_PHONE_NUMBER"

helm upgrade --install loved-ones deploy/helm/loved-ones \
  --namespace pr-1 \
  --values deploy/helm/loved-ones/values-preview.yaml \
  --set-string previewEnv.prNumber=1 \
  --set previewEnv.domain=127.0.0.1.nip.io \
  --set global.imageRegistry=docker.io \
  --set global.imageOwner=library \
  --set backend.image.repository=loved-ones-scheduler \
  --set backend.image.tag=dev \
  --set previewWeb.image.repository=loved-ones-scheduler-preview \
  --set previewWeb.image.tag=dev \
  --set ingress.tls.enabled=false \
  --set ingress.certManager.enabled=false
```

`kind load` stores the image as `docker.io/library/<name>:<tag>`, which is why the registry and owner are overridden. Open `http://pr-1.127.0.0.1.nip.io` and `http://pr-1-api.127.0.0.1.nip.io/api/health`. Map those names in `/etc/hosts` if you are not using nip.io. k3d is the same flow with `k3d cluster create` and `k3d image import`.

## Docker Compose

Without a cluster:

```bash
docker compose -f deploy/docker-compose.yml up --build
```

The API listens on `http://localhost:3000` (`/api/health`). The web preview listens on `http://localhost:8080` and calls the API at `http://localhost:3000`. Postgres is `postgresql://loved:loved@localhost:5432/loved_ones`. Pass Stripe, OpenAI, and Twilio through the environment or a `.env` file next to the compose file. Compose runs the same migrate command before the API starts.

Build the images on their own:

```bash
docker build -t loved-ones-scheduler:dev .
docker build -f mobile/preview/Dockerfile \
  --build-arg VITE_API_BASE_URL=http://localhost:3000 \
  --build-arg VITE_DATA_SOURCE=api \
  -t loved-ones-scheduler-preview:dev \
  mobile
```

`API_BASE_URL` at container start overrides the build argument. `DATA_SOURCE=preview` keeps the in-memory sample account even when an API URL is set.
