const fs = require('fs');
const http = require('http');
const { X509Certificate } = require('crypto');

const certPath = process.env.CERT_PATH || '/certs/company.crt';
if (!fs.existsSync(certPath)) {
  console.error(`[STARTUP FAILED] Required certificate not found: ${certPath}`);
  process.exit(1);
}

let cert;
try {
  cert = new X509Certificate(fs.readFileSync(certPath, 'utf8'));
  console.log(`[STARTUP] Certificate loaded: ${cert.subject}`);
  console.log(`[STARTUP] Certificate valid until: ${cert.validTo}`);
} catch (e) {
  console.error(`[STARTUP FAILED] Certificate is missing, unreadable, or invalid: ${e.message}`);
  process.exit(1);
}

http.createServer((req, res) => {
  res.writeHead(200, {'content-type': req.url === '/health' ? 'application/json' : 'text/html'});
  if (req.url === '/health') return res.end(JSON.stringify({status: 'ok', certificateLoaded: true}));
  res.end(`<h1>Employee Management Application</h1>
    <p>Application started successfully.</p>
    <p>Certificate subject: ${cert.subject}</p><p>Expires: ${cert.validTo}</p>`);
}).listen(8080, '0.0.0.0', () => console.log('Listening on port 8080'));
