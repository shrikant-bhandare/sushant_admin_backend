const path = require("path");
const fs = require("fs");
const ShortUrl = require("../models/ShortUrl");
const SaleOrder = require("../models/SaleOrder");
const { serverBaseUrl } = require("../config");

exports.multerDestination = function (req, file, cb) {
    console.log("Multer Destination:", req.body.folderPath);
    // Use the folderPath from the request body or default to "public/invoices"
const now = new Date();
const year = now.getFullYear();
const month = String(now.getMonth() + 1).padStart(2, "0");
const day = String(now.getDate()).padStart(2, "0");
const defaultFolderPath = `public/invoices/${year}/${month}/${day}/`;
  const folderPath = req.body.folderPath || defaultFolderPath;
  const fullPath = path.join(__dirname, "..", folderPath);
  fs.mkdirSync(fullPath, { recursive: true }); // Dynamically create folders if not exist
  cb(null, fullPath);
};

exports.multerFilename = function (req, file, cb) {
  cb(null, file.originalname);
};

exports.uploadInvoice = async (req, res) => {
  try {
    // Use the same logic as in multerDestination for folderPath
    const folderPath = req.body.folderPath || "invoices";
    const file = req.file;
    if (!file) {
      return res.status(400).json({ success: false, message: "No file uploaded." });
    }
    
    // Build the accessible URL (adjust as per your static serving setup)
    const url = `${serverBaseUrl}/${folderPath}${folderPath.endsWith("/") ? "" : "/"}${file.originalname}`;
    
    // Build the server file path for WhatsApp sending - use the actual path where multer saved the file
    const actualFilePath = file.path; // This is the actual path where multer saved the file
    const relativeFilePath = `${folderPath}${folderPath.endsWith("/") ? "" : "/"}${file.originalname}`;
    
    console.log('📁 File upload details:', {
      originalName: file.originalname,
      savedPath: actualFilePath,
      relativeePath: relativeFilePath,
      url: url
    });
    
    return res.status(200).json({
      success: true,
      message: "Invoice uploaded successfully.",
      url,
      filePath: actualFilePath, // Return the actual file path where the file was saved
      relativePath: relativeFilePath // Also return relative path for reference
    });
  } catch (err) {
    console.error("Error uploading invoice:", err);
    return res.status(500).json({ success: false, message: "Failed to upload invoice." });
  }
};

// GET /api/invoices/view/:ticketNumber - Serve branded invoice view/download page
exports.viewInvoice = async (req, res) => {
  try {
    const { ticketNumber } = req.params;

    // Look up sale order by ticketNumber to get _id
    const saleOrder = await SaleOrder.findOne({ ticketNumber }).select('_id').lean();
    if (!saleOrder) {
      return res.status(404).send(getNotFoundHtml(ticketNumber));
    }

    const orderId = saleOrder._id.toString();
    const pdfPath = findInvoicePdfById(orderId);

    if (!pdfPath) {
      return res.status(404).send(getNotFoundHtml(ticketNumber));
    }

    // Read PDF as base64 — no URL exposed in HTML
    const pdfBase64 = fs.readFileSync(pdfPath).toString('base64');

    res.send(getPdfViewerHtml(ticketNumber, pdfBase64));

  } catch (error) {
    console.error("Error serving invoice view:", error);
    res.status(500).send("Internal server error");
  }
};

// GET /api/invoices/pdf/:orderId - Stream PDF binary (no public link exposure)
// Supports ?download=true to force download instead of inline view
exports.servePdf = async (req, res) => {
  try {
    const { orderId } = req.params;
    const pdfPath = findInvoicePdfById(orderId);

    if (!pdfPath) {
      return res.status(404).json({ success: false, message: "Invoice PDF not found." });
    }

    const filename = `Invoice_${orderId}.pdf`;
    const disposition = req.query.download === 'true' ? 'attachment' : 'inline';

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `${disposition}; filename="${filename}"`);
    res.setHeader('Cache-Control', 'no-store'); // prevent caching of sensitive docs
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const fileStream = fs.createReadStream(pdfPath);
    fileStream.on('error', (err) => {
      console.error('Error streaming PDF:', err);
      if (!res.headersSent) {
        res.status(500).json({ success: false, message: "Error reading invoice file." });
      }
    });
    fileStream.pipe(res);

  } catch (error) {
    console.error("Error serving PDF:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// POST /api/invoices/short-url - Create a short URL for an invoice
exports.createShortUrl = async (req, res) => {
  try {
    const { ticketNumber, orderId, type = "invoice" } = req.body;

    if (!ticketNumber) {
      return res.status(400).json({ success: false, message: "ticketNumber is required" });
    }

    // Build the actual invoice view URL (internal target)
    const baseUrl = serverBaseUrl || `http://localhost:${process.env.PORT || 3000}`;
    const targetUrl = `${baseUrl}/api/invoices/view/${encodeURIComponent(ticketNumber)}`;

    // Create or reuse existing short URL
    const shortUrl = await ShortUrl.createShortUrl({
      targetUrl,
      ticketNumber,
      type,
      createdBy: req.user?.name || req.user?.email || "system",
      metadata: { ticketNumber, orderId },
    });

    // Build the public short URL
    const shortLink = `${baseUrl}/s/${shortUrl.code}`;

    return res.status(200).json({
      success: true,
      shortUrl: shortLink,
      code: shortUrl.code,
      ticketNumber,
    });
  } catch (error) {
    console.error("Error creating short URL:", error);
    return res.status(500).json({ success: false, message: "Failed to create short URL" });
  }
};

// GET /s/:code - Resolve short URL and redirect to invoice page
exports.resolveShortUrl = async (req, res) => {
  try {
    const { code } = req.params;

    const shortUrl = await ShortUrl.recordClick(code);

    if (!shortUrl) {
      return res.status(404).send(getExpiredHtml());
    }

    // Check expiry
    if (shortUrl.expiresAt && new Date() > shortUrl.expiresAt) {
      return res.status(410).send(getExpiredHtml());
    }

    // Extract ticket number and orderId, find invoice directly
    const ticketNumber = shortUrl.ticketNumber;
    const orderId = shortUrl.metadata?.orderId;

    // Try direct lookup by orderId first, fall back to ticketNumber lookup
    let pdfPath = null;
    let resolvedOrderId = orderId;

    if (orderId) {
      pdfPath = findInvoicePdfById(orderId);
    }

    if (!pdfPath && ticketNumber) {
      // Fallback: look up SaleOrder by ticketNumber to get _id
      const saleOrder = await SaleOrder.findOne({ ticketNumber }).select('_id').lean();
      if (saleOrder) {
        resolvedOrderId = saleOrder._id.toString();
        pdfPath = findInvoicePdfById(resolvedOrderId);
      }
    }

    if (!pdfPath) {
      return res.status(404).send(getNotFoundHtml(ticketNumber || "Unknown"));
    }

    // Read PDF as base64 — no URL exposed in HTML
    const pdfBase64 = fs.readFileSync(pdfPath).toString('base64');

    // Serve the PDF viewer page directly (no redirect chain, no URL exposure)
    res.send(getPdfViewerHtml(ticketNumber, pdfBase64));

  } catch (error) {
    console.error("Error resolving short URL:", error);
    res.status(500).send("Internal server error");
  }
};

// ── Helper: Find invoice PDF file path by _id (direct lookup, no recursive search) ──

function findInvoicePdfById(orderId) {
  const baseDir = path.join(__dirname, "..", "public", "invoices");

  // Direct search: look for {orderId}.pdf in date-based subdirectories
  if (!fs.existsSync(baseDir)) return null;

  const targetFilename = `${orderId}.pdf`;
  let pdfPath = null;

  const search = (dir) => {
    if (pdfPath) return; // already found
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (pdfPath) return;
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        search(fullPath);
      } else if (entry.name === targetFilename) {
        pdfPath = fullPath;
        return;
      }
    }
  };

  search(baseDir);
  return pdfPath;
}

// ── HTML template helpers ──

function getNotFoundHtml(ticketNumber) {
  return '<!DOCTYPE html>' +
    '<html lang="en">' +
    '<head>' +
    '<meta charset="UTF-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<title>Invoice Not Found - Sushant Computerized Mobile Repaire Center</title>' +
    '<style>' +
    '* { margin: 0; padding: 0; box-sizing: border-box; }' +
    'body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f5f5f5; display: flex; justify-content: center; align-items: center; min-height: 100vh; padding: 20px; }' +
    '.card { background: white; border-radius: 16px; padding: 40px; max-width: 420px; width: 100%; text-align: center; box-shadow: 0 4px 24px rgba(0,0,0,0.1); }' +
    '.icon { font-size: 48px; margin-bottom: 16px; }' +
    'h1 { font-size: 22px; color: #333; margin-bottom: 8px; }' +
    'p { color: #666; font-size: 14px; line-height: 1.5; margin-bottom: 20px; }' +
    '.brand { color: #2563eb; font-weight: 600; }' +
    'a { display: inline-block; background: #2563eb; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 500; }' +
    '</style>' +
    '</head>' +
    '<body>' +
    '<div class="card">' +
    '<div class="icon">\u274c</div>' +
    '<h1>Invoice Not Found</h1>' +
    '<p>The invoice for ticket <strong>' + ticketNumber + '</strong> could not be found. It may have been moved or deleted.</p>' +
    '<p>Please contact <span class="brand">Sushant Computerized Mobile Repaire Center</span> support for assistance.</p>' +
    '<p>\ud83d\udccd Bramhanpuri, Near Swami Samarth Mandir, Urun Ishwarpur, Maharashtra 415409<br>\ud83d\udd57 Timings: 8.30 am to 8.00 pm</p>' +
    '<a href="tel:+919763636381">\ud83d\udcde Call Support: 9763636381</a>' +
    '</div>' +
    '</body>' +
    '</html>';
}

function getExpiredHtml() {
  return '<!DOCTYPE html>' +
    '<html lang="en">' +
    '<head>' +
    '<meta charset="UTF-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<title>Link Expired - Sushant Computerized Mobile Repaire Center</title>' +
    '<style>' +
    '* { margin: 0; padding: 0; box-sizing: border-box; }' +
    'body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f5f5f5; display: flex; justify-content: center; align-items: center; min-height: 100vh; padding: 20px; }' +
    '.card { background: white; border-radius: 16px; padding: 40px; max-width: 420px; width: 100%; text-align: center; box-shadow: 0 4px 24px rgba(0,0,0,0.1); }' +
    '.icon { font-size: 48px; margin-bottom: 16px; }' +
    'h1 { font-size: 22px; color: #333; margin-bottom: 8px; }' +
    'p { color: #666; font-size: 14px; line-height: 1.5; margin-bottom: 20px; }' +
    '.brand { color: #2563eb; font-weight: 600; }' +
    'a { display: inline-block; background: #2563eb; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 500; }' +
    '</style>' +
    '</head>' +
    '<body>' +
    '<div class="card">' +
    '<div class="icon">\u23f3</div>' +
    '<h1>Link Expired or Invalid</h1>' +
    '<p>This invoice link is no longer valid. It may have expired or been deactivated.</p>' +
    '<p>Please contact <span class="brand">Sushant Computerized Mobile Repaire Center</span> to request a new invoice link.</p>' +
    '<p>\ud83d\udccd Bramhanpuri, Near Swami Samarth Mandir, Urun Ishwarpur, Maharashtra 415409<br>\ud83d\udd57 Timings: 8.30 am to 8.00 pm</p>' +
    '<a href="tel:+919763636381">\ud83d\udcde Call Support: 9763636381</a>' +
    '</div>' +
    '</body>' +
    '</html>';
}

function getPdfViewerHtml(ticketNumber, pdfBase64) {
  return '<!DOCTYPE html>' +
    '<html lang="en">' +
    '<head>' +
    '<meta charset="UTF-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<title>Invoice ' + ticketNumber + ' - Sushant Computerized Mobile Repaire Center</title>' +
    '<meta name="description" content="View and download your invoice from Sushant Computerized Mobile Repaire Center">' +
    '<meta property="og:title" content="Invoice ' + ticketNumber + ' - Sushant Computerized Mobile Repaire Center">' +
    '<meta property="og:description" content="Tap to view and download your invoice for ' + ticketNumber + '.">' +
    '<meta property="og:type" content="website">' +
    '<meta property="og:site_name" content="Sushant Computerized Mobile Repaire Center">' +
    '<style>' +
    '* { margin: 0; padding: 0; box-sizing: border-box; }' +
    'html, body { height: 100%; overflow: hidden; }' +
    'body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #1a1a2e; display: flex; flex-direction: column; }' +
    '.toolbar { background: #16213e; color: white; padding: 10px 20px; display: flex; align-items: center; justify-content: space-between; flex-shrink: 0; box-shadow: 0 2px 8px rgba(0,0,0,0.3); z-index: 10; }' +
    '.toolbar-left { display: flex; align-items: center; gap: 12px; }' +
    '.toolbar-left .brand { font-size: 16px; font-weight: 700; color: #60a5fa; }' +
    '.toolbar-left .ticket { font-size: 14px; color: #94a3b8; }' +
    '.toolbar-left .ticket strong { color: #e2e8f0; }' +
    '.toolbar-right { display: flex; align-items: center; gap: 10px; }' +
    '.download-btn { display: inline-flex; align-items: center; gap: 8px; background: linear-gradient(135deg, #2563eb, #1d4ed8); color: white; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px; border: none; cursor: pointer; transition: transform 0.15s, box-shadow 0.15s; }' +
    '.download-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 16px rgba(37,99,235,0.5); }' +
    '.download-btn:active { transform: translateY(0); }' +
    '.download-btn svg { width: 18px; height: 18px; fill: currentColor; }' +
    '.pdf-container { flex: 1; position: relative; overflow: hidden; }' +
    '.pdf-container iframe { width: 100%; height: 100%; border: none; }' +
    '.loading { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; color: white; }' +
    '.loading .spinner { width: 40px; height: 40px; border: 3px solid rgba(255,255,255,0.2); border-top-color: #60a5fa; border-radius: 50%; animation: spin 0.8s linear infinite; margin-bottom: 16px; }' +
    '@keyframes spin { to { transform: rotate(360deg); } }' +
    '.fallback { display: none; flex-direction: column; align-items: center; justify-content: center; height: 100%; color: white; text-align: center; padding: 40px; }' +
    '.fallback h2 { font-size: 22px; margin-bottom: 12px; }' +
    '.fallback p { color: #94a3b8; margin-bottom: 24px; font-size: 15px; }' +
    '.fallback .download-btn { font-size: 16px; padding: 14px 32px; }' +
    '@media (max-width: 600px) { .toolbar { padding: 8px 12px; } .toolbar-left .brand { font-size: 14px; } .download-btn { padding: 8px 14px; font-size: 13px; } .download-btn span.btn-label { display: none; } }' +
    '</style>' +
    '</head>' +
    '<body>' +
    '<div class="toolbar">' +
    '<div class="toolbar-left">' +
    '<span class="brand">Sushant Computerized Mobile Repaire Center</span>' +
    '<span class="ticket">Invoice: <strong>' + ticketNumber + '</strong></span>' +
    '</div>' +
    '<div class="toolbar-right">' +
    '<button class="download-btn" id="downloadBtn" onclick="downloadPdf()" title="Download Invoice">' +
    '<svg viewBox="0 0 24 24"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>' +
    '<span class="btn-label">Download</span>' +
    '</button>' +
    '</div>' +
    '</div>' +
    '<div class="pdf-container" id="pdfContainer">' +
    '<div class="loading" id="loadingIndicator"><div class="spinner"></div><span>Loading invoice...</span></div>' +
    '</div>' +
    '<div class="fallback" id="fallback">' +
    '<h2>Invoice ' + ticketNumber + '</h2>' +
    '<p>Your browser cannot display the PDF inline.<br>Click below to download it directly.</p>' +
    '<button class="download-btn" onclick="downloadPdf()">' +
    '<svg viewBox="0 0 24 24" style="width:22px;height:22px;fill:currentColor;"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>' +
    '<span>Download Invoice</span>' +
    '</button>' +
    '</div>' +
    '<script>' +
    '(function(){' +
    '  var d="' + pdfBase64 + '";' +
    '  var b=atob(d);' +
    '  var n=b.length;' +
    '  var u=new Uint8Array(n);' +
    '  for(var i=0;i<n;i++) u[i]=b.charCodeAt(i);' +
    '  var blob=new Blob([u],{type:"application/pdf"});' +
    '  var url=URL.createObjectURL(blob);' +
    '  d="";' +
    '  var container=document.getElementById("pdfContainer");' +
    '  var loading=document.getElementById("loadingIndicator");' +
    '  var frame=document.createElement("iframe");' +
    '  frame.style.cssText="width:100%;height:100%;border:none;";' +
    '  frame.src=url;' +
    '  frame.onload=function(){if(loading)loading.style.display="none";};' +
    '  container.appendChild(frame);' +
    '  setTimeout(function(){if(loading&&loading.style.display!=="none"){' +
    '    loading.style.display="none";' +
    '    var isMobile=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent);' +
    '    if(isMobile){container.style.display="none";document.getElementById("fallback").style.display="flex";}' +
    '  }},4000);' +
    '  window._pdfBlob=blob;' +
    '  window._pdfUrl=url;' +
    '  window._ticketNumber="' + ticketNumber + '";' +
    '})();' +
    'function downloadPdf(){' +
    '  var a=document.createElement("a");' +
    '  a.href=window._pdfUrl;' +
    '  a.download="Invoice_"+window._ticketNumber+".pdf";' +
    '  document.body.appendChild(a);' +
    '  a.click();' +
    '  document.body.removeChild(a);' +
    '}' +
    '</script>' +
    '</body>' +
    '</html>';
}
