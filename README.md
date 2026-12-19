# Employee Certificate Init Container Lab

## Scenario
The Employee Management app requires a company CA certificate before startup. An init
container downloads the certificate into a shared `emptyDir`; the main Node.js app exits
if the file is missing or is not a parseable X.509 certificate.

The repo includes an in-cluster Nginx certificate server, so no external certificate URL
is needed. The included self-signed certificate is for training only.

## Build the application image
From the repository root:
```bash
docker build -t YOUR_DOCKERHUB_USERNAME/employee-cert-app:v1 ./app
docker push YOUR_DOCKERHUB_USERNAME/employee-cert-app:v1
```
Update the image in `k8s/employee-app.yaml`.

## Deploy
```bash
kubectl apply -f k8s/certificate-server.yaml
kubectl apply -f k8s/employee-app.yaml
kubectl get pods -n certificate-lab -w
```

## Verify
```bash
kubectl logs deployment/employee-app -n certificate-lab -c download-certificate
kubectl logs deployment/employee-app -n certificate-lab -c employee-app
kubectl port-forward deployment/employee-app 8080:8080 -n certificate-lab
```
Then open `http://localhost:8080/` or run `curl http://localhost:8080/health`.

## Failure exercises
1. Change the download URL to `/missing.crt`: init container fails and retries.
2. Change output filename to `/certs/wrong-name.crt`: main app exits because expected file is absent.
3. Remove the shared volume mount from the main container: main app exits because it cannot see the file.
4. Restore the correct configuration: app starts and becomes Ready.

## Cleanup
```bash
kubectl delete namespace certificate-lab
```

## Production caution
Use your approved HTTPS certificate endpoint, validate the server identity, and verify the
downloaded certificate fingerprint/signature. Never trust an arbitrary downloaded certificate.
The included demo certificate is not a production CA.
