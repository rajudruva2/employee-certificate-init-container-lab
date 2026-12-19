const fs = require('fs');
const http = require('http');
const { X509Certificate } = require('crypto');

const certPath = process.env.CERT_PATH || '/certs/company.crt';

if (!fs.existsSync(certPath)) {
  console.error(`[STARTUP FAILED] Required certificate not found: ${certPath}`);
  process.exit(1);
}

let certificate;
try {
  certificate = new X509Certificate(fs.readFileSync(certPath, 'utf8'));
  console.log(`[STARTUP] Certificate loaded: ${certificate.subject}`);
  console.log(`[STARTUP] Certificate valid until: ${certificate.validTo}`);
} catch (error) {
  console.error(`[STARTUP FAILED] Certificate is unreadable or invalid: ${error.message}`);
  process.exit(1);
}

http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'content-type': 'application/json' });
    return res.end(JSON.stringify({ status: 'ok', certificateLoaded: true }));
  }

  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(`<h1>Employee Management Application</h1>
    <p>Application started successfully.</p>
    <p>Certificate subject: ${certificate.subject}</p>
    <p>Certificate expires: ${certificate.validTo}</p>`);
}).listen(8080, '0.0.0.0', () => {
  console.log('Employee Management application listening on port 8080');
});
