#!/bin/sh
set -eu

if [ "$#" -ne 1 ]; then
  echo "Usage: $0 /absolute/path/to/company.crt" >&2
  exit 1
fi

CERT_FILE="$1"
if [ ! -f "$CERT_FILE" ]; then
  echo "Certificate file not found: $CERT_FILE" >&2
  exit 1
fi

kubectl create namespace certificate-lab --dry-run=client -o yaml | kubectl apply -f -
kubectl -n certificate-lab create secret generic company-certificate \
  --from-file=company.crt="$CERT_FILE" \
  --dry-run=client -o yaml | kubectl apply -f -

echo "Kubernetes Secret company-certificate is ready in certificate-lab."
