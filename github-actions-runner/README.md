# github-actions-runner

Actions Runner Controller (ARC) runner scale set `arc-local-k3s` for the
`law-of-japan` GitHub organization, deployed by Argo CD.

- `argocd-application.yaml` — AppProject and Application (apply by hand once).
- `sealed-secret.yaml` — GitHub token for the scale set (Secret `arc-github-config`).

The controller lives in the cluster-only Application `arc`
(`gha-runner-scale-set-controller`, namespace `gh-actions-system`).

## Creating / rotating the GitHub token

The token needs the `admin:org` scope (classic PAT) for an organization-level
scale set. The Secret key must be exactly `github_token`.

```bash
kubectl create secret generic arc-github-config -n gh-actions-runner --dry-run=client -o yaml \
  --from-literal=github_token=<token> \
| kubeseal -o yaml > github-actions-runner/sealed-secret.yaml
```

## Upgrading

The controller and the scale set must run the same chart version, and the
CRDs change between versions. Upgrade in this order:

1. `argocd app delete arc-local-k3s --cascade` (removes runners and listener).
2. `argocd app set arc --revision <new> --sync-option ServerSideApply=true`, then `argocd app sync arc`.
3. Bump `targetRevision` in `argocd-application.yaml`, push, and
   `kubectl apply -f github-actions-runner/argocd-application.yaml`.
