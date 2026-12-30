import { createServer } from "node:http";

import { loadEnvFile } from "node:process";


// Load environment variables first

loadEnvFile();


// Import database after loading environment

const {
  db,
  initializeDatabase
} = await import("./config/database.js");


// Import enquiry routes

const {
  handleCreateEnquiry,
  handleGetEnquiry,
  handleDownloadAttachment,
  handleAddAttachments,
  handleRemoveAttachment,
  handleUpdateEnquiry
} = await import("./routes/enquiry.routes.js");


// Initialize database

initializeDatabase();

const { cleanupRemovedAttachments } = await import("./utils/attachmentStorage.js");
cleanupRemovedAttachments();


// Server configuration

const PORT = Number(
  process.env.PORT || 3001
);

const HOST =
  process.env.HOST || "127.0.0.1";


// Create HTTP server

const server = createServer(async (req, res) => {

  res.setHeader(
    "Content-Type",
    "application/json; charset=utf-8"
  );

  res.setHeader(
    "X-Content-Type-Options",
    "nosniff"
  );

  res.setHeader(
    "Cache-Control",
    "no-store"
  );


  // Extract pathname without query parameters

  const pathname =
    req.url?.split("?")[0] || "/";


  // Never log query parameters or authorization tokens

  console.log(
    `[${req.method}] ${pathname}`
  );


  try {

    if (pathname === "/api/enquiry/attachments") {
      if (req.method === "POST") {
        await handleAddAttachments(req, res);
      } else {
        res.writeHead(405, { Allow: "POST" });
        res.end(JSON.stringify({ success: false, message: "Method not allowed" }));
      }
      return;
    }

    const attachmentRoute = /^\/api\/enquiry\/attachments\/([^/]+)$/.exec(pathname);
    if (attachmentRoute) {
      if (req.method === "GET") {
        await handleDownloadAttachment(req, res, attachmentRoute[1]);
      } else if (req.method === "DELETE") {
        await handleRemoveAttachment(req, res, attachmentRoute[1]);
      } else {
        res.writeHead(405, { Allow: "GET, DELETE" });
        res.end(JSON.stringify({ success: false, message: "Method not allowed" }));
      }
      return;
    }


    // ==========================================
    // GET /api/health
    // ==========================================

    if (
      req.method === "GET" &&
      pathname === "/api/health"
    ) {

      try {

        db.prepare("SELECT 1").get();

        res.writeHead(200);

        res.end(JSON.stringify({
          success: true,
          message: "Insho backend is running",
          database: "connected",
          timestamp: new Date().toISOString()
        }));

      } catch {

        res.writeHead(503);

        res.end(JSON.stringify({
          success: false,
          database: "unavailable"
        }));

      }

      return;
    }


    // ==========================================
    // POST /api/enquiry
    // Create new enquiry
    // ==========================================

    if (
      req.method === "POST" &&
      pathname === "/api/enquiry"
    ) {

      await handleCreateEnquiry(req, res);

      return;
    }


    // ==========================================
    // GET /api/enquiry/edit
    // Retrieve existing enquiry
    //
    // PATCH /api/enquiry/edit
    // Update existing enquiry
    // ==========================================

    if (pathname === "/api/enquiry/edit") {


      // Retrieve existing enquiry

      if (req.method === "GET") {

        await handleGetEnquiry(req, res);

        return;
      }


      // Update existing enquiry

      if (req.method === "PATCH") {

        await handleUpdateEnquiry(req, res);

        return;
      }


      // Unsupported editing method

      res.setHeader("Allow", "GET, PATCH");

      res.writeHead(405);

      res.end(JSON.stringify({
        success: false,
        message: "Method not allowed"
      }));

      return;
    }


    // Unsupported enquiry submission method

    if (pathname === "/api/enquiry") {

      res.setHeader("Allow", "POST");

      res.writeHead(405);

      res.end(JSON.stringify({
        success: false,
        message: "Method not allowed"
      }));

      return;
    }


    // Route not found

    res.writeHead(404);

    res.end(JSON.stringify({
      success: false,
      message: "Route not found"
    }));


  } catch (error) {

    console.error("[SERVER] Request failed", error);

    if (res.destroyed || res.writableEnded) {
      return;
    }

    if (res.headersSent) {
      res.destroy();
      return;
    }

    res.writeHead(500);

    res.end(JSON.stringify({
      success: false,
      message: "Internal server error"
    }));
  }
});


// Request timeout configuration

server.requestTimeout = 120000;

server.headersTimeout = 15000;

server.keepAliveTimeout = 5000;


// Start server

server.listen(PORT, HOST, () => {

  console.log("--------------------------------");

  console.log("Insho Backend Started");

  console.log(`Server: http://${HOST}:${PORT}`);

  console.log(`Health: http://${HOST}:${PORT}/api/health`);

  console.log(`Enquiry: http://${HOST}:${PORT}/api/enquiry`);

  console.log(`Edit: http://${HOST}:${PORT}/api/enquiry/edit`);

  console.log("--------------------------------");
});


// Graceful shutdown

function shutdown(): void {

  console.log("[SERVER] Shutting down...");

  server.close(() => {

    db.close();

    console.log("[DATABASE] Connection closed");

    process.exit(0);

  });
}

process.once("SIGINT", shutdown);

process.once("SIGTERM", shutdown);
