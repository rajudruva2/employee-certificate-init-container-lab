# Employee App – Kubernetes Secret + Init Container Lab

## Scenario

The Employee Management application requires a company certificate before startup.
The certificate is stored in a Kubernetes Secret (not in Git). Kubernetes mounts the
Secret into an init container. The init container copies the certificate into a shared
`emptyDir`; the main Node.js application validates the X.509 certificate and exits if
the file is missing or invalid.

## Repository layout

```text
employee-secret-init-container-lab/
├── README.md
├── .gitignore
├── app/
│   ├── Dockerfile
│   ├── package.json
│   └── server.js
├── k8s/
│   ├── namespace.yaml
│   └── employee-app.yaml
└── scripts/
    └── create-secret.sh
```

## 1. Prepare a certificate outside this Git repository

Use the certificate provided by your organization. Store it in a protected location
on your workstation or deployment environment, for example `/secure/company.crt`.

Do not put the certificate, private key, password, or real Secret YAML in this repository.
The `.gitignore` excludes common certificate and key file extensions as an extra safeguard.

For a local classroom-only test certificate, you can generate one outside the repository:

```bash
mkdir -p /secure
openssl req -x509 -newkey rsa:2048 -sha256 -days 30 -nodes \
  -keyout /secure/company.key \
  -out /secure/company.crt \
  -subj "/CN=training-company-ca"
chmod 600 /secure/company.key
```

The generated certificate is only for training; it is not a production CA certificate.
The private key is not needed by this lab application and must not be committed.

## 2. Create the Kubernetes Secret

From the repository root, run:

```bash
chmod +x scripts/create-secret.sh
./scripts/create-secret.sh /secure/company.crt
```

Or use kubectl directly:

```bash
kubectl create namespace certificate-lab
kubectl create secret generic company-certificate \
  --from-file=company.crt=/secure/company.crt \
  -n certificate-lab
```

Confirm the Secret exists (this does not print its value):

```bash
kubectl get secret company-certificate -n certificate-lab
```

## 3. Build and push the application image

Replace the image name with your Docker Hub username:

```bash
docker build -t YOUR_DOCKERHUB_USERNAME/employee-cert-app:v1 ./app
docker push YOUR_DOCKERHUB_USERNAME/employee-cert-app:v1
```

Edit `k8s/employee-app.yaml` and replace:
`YOUR_DOCKERHUB_USERNAME/employee-cert-app:v1`

with the image you pushed.

## 4. Deploy the application

```bash
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/employee-app.yaml
kubectl get pods -n certificate-lab -w
```

The Secret must be created before the Deployment's Pod starts. If it is absent, Kubernetes
will not be able to mount the Secret and the application Pod will remain in a startup error state.

## 5. Verify

```bash
kubectl get pods -n certificate-lab
kubectl logs deployment/employee-app -n certificate-lab -c setup-certificate
kubectl logs deployment/employee-app -n certificate-lab -c employee-app
kubectl port-forward service/employee-app 8080:8080 -n certificate-lab
```

Open `http://localhost:8080/` or run:

```bash
curl http://localhost:8080/health
```

Expected health response:

```json
{"status":"ok","certificateLoaded":true}
```

## 6. Student failure exercises

1. Delete the Secret and recreate the Pod. Observe the Secret volume mount failure.
2. Change `items.key` from `company.crt` to `wrong.crt`. Observe the init container failure.
3. Change the init container copy source to `/secret/missing.crt`. Observe the init container failure.
4. Change the copy destination to `/certs/wrong-name.crt`. Observe the main app startup failure.
5. Remove the `shared-certs` mount from the main container. Observe the main app startup failure.
6. Restore the correct configuration and confirm the Pod becomes Ready.

To recreate the Pod after changing the Secret or Deployment:

```bash
kubectl rollout restart deployment/employee-app -n certificate-lab
```

## 7. Cleanup

```bash
kubectl delete namespace certificate-lab
```

## Security notes

- Kubernetes Secret values are base64-encoded, not encrypted by default.
- Enable Kubernetes encryption at rest and tightly restrict Secret access with RBAC.
- Avoid printing Secret contents in terminal logs, CI output, or support tickets.
- Protect the source certificate file and remove temporary copies when no longer needed.
- For production, consider an external secret manager and a controlled certificate rotation process.
- This lab's main app parses the certificate; it does not establish a TLS connection using it.
