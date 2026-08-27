import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import Stripe from "stripe";
import dotenv from "dotenv";
import {
  dbGetProducts,
  dbSaveProduct,
  dbDeleteProduct,
  dbCreateOrder,
  dbCreateTicket,
  dbLookupTickets,
  dbGetAllTickets,
  dbUpdateTicketStatus,
  dbGetUsers,
  dbAuthenticateUser,
  dbSaveUser,
  dbDeleteUser,
  dbCancelOrder,
  dbGetAllOrders,
  dbUpdateOrderStatus,
  dbGetOrderOrTicket,
  dbGetCustomerTickets,
  dbGetCustomerOrders,
} from "./src/db/dbService";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

let stripeClient: Stripe | null = null;

function getStripe(): Stripe | null {
  let envKey = (process.env.STRIPE_SECRET_KEY || "").trim().replace(/^["']|["']$/g, "").trim();

  if ((!envKey || (!envKey.startsWith("sk_") && !envKey.startsWith("rk_"))) && fs.existsSync(path.resolve(process.cwd(), ".env"))) {
    try {
      const parsed = dotenv.parse(fs.readFileSync(path.resolve(process.cwd(), ".env")));
      if (parsed.STRIPE_SECRET_KEY) {
        envKey = parsed.STRIPE_SECRET_KEY.trim().replace(/^["']|["']$/g, "").trim();
        process.env.STRIPE_SECRET_KEY = envKey;
      }
    } catch (e) {
      console.error("Error reading .env in getStripe:", e);
    }
  }

  if (!envKey || (!envKey.startsWith("sk_") && !envKey.startsWith("rk_"))) {
    return null;
  }

  if (!stripeClient) {
    try {
      stripeClient = new Stripe(envKey);
    } catch (e) {
      console.warn("Failed to initialize Stripe client:", e);
      return null;
    }
  }
  return stripeClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Raw body middleware for Stripe webhooks
  app.use("/api/webhook", express.raw({ type: "application/json" }));
  
  // JSON and URL-encoded parsers for standard API routes (increased limit for image uploads)
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // Serve uploaded product images statically
  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  app.use("/uploads", express.static(uploadsDir));

  // Image upload endpoint
  app.post("/api/upload", (req, res) => {
    try {
      const { image } = req.body;
      if (!image || typeof image !== "string") {
        return res.status(400).json({ error: "Nenhuma imagem informada" });
      }

      if (image.startsWith("http://") || image.startsWith("https://") || image.startsWith("/uploads/")) {
        return res.json({ success: true, url: image });
      }

      const matches = image.match(/^data:image\/([a-zA-Z0-9-+.]+);base64,(.+)$/);
      if (!matches || matches.length !== 3) {
        return res.status(400).json({ error: "Formato de imagem inválido" });
      }

      const ext = matches[1] === "jpeg" ? "jpg" : matches[1];
      const base64Data = matches[2];
      const buffer = Buffer.from(base64Data, "base64");

      const fileName = `img_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${ext}`;
      const filePath = path.join(uploadsDir, fileName);

      fs.writeFileSync(filePath, buffer);

      const fileUrl = `/uploads/${fileName}`;
      res.json({ success: true, url: fileUrl });
    } catch (e: any) {
      console.error("Upload error:", e);
      res.status(500).json({ error: e.message });
    }
  });

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString(), database: "PostgreSQL" });
  });

  // PHP API Compatibility Router
  app.all("/api.php", async (req, res) => {
    try {
      const action = (req.query.action || (req.body && req.body.action) || "").toString();

      if (action === "login") {
        const username = req.body?.username || req.query.username || "";
        const password = req.body?.password || req.query.password || "";
        if (!username || !password) {
          return res.status(400).json({ error: "Usuário e senha são obrigatórios" });
        }
        const user = await dbAuthenticateUser(username.toString(), password.toString());
        if (user) {
          return res.json({ success: true, user });
        }
        return res.status(401).json({ error: "Credenciais inválidas!" });
      }

      if (action === "users" || action === "get_users") {
        const users = await dbGetUsers();
        return res.json({ success: true, users });
      }

      if (action === "save_user" || action === "create_user") {
        const newUser = req.body || {};
        const cleanUser = newUser.username || newUser.email;
        if (!cleanUser || !newUser.password) {
          return res.status(400).json({ error: "E-mail/Usuário e senha são obrigatórios" });
        }
        const saved = await dbSaveUser({
          ...newUser,
          username: cleanUser,
          email: newUser.email || cleanUser,
        });
        const { password, ...safe } = saved;
        return res.json({ success: true, user: safe });
      }

      if (action === "delete_user") {
        const id = req.body?.id || req.query.id || "";
        await dbDeleteUser(id.toString());
        return res.json({ success: true });
      }

      if (action === "update_order_status" || action === "order_status") {
        const orderId = req.body?.orderId || req.body?.id || req.query.orderId || "";
        const ticketCode = req.body?.ticketCode || req.body?.code || req.query.ticketCode || "";
        const status = req.body?.status || req.query.status || "";
        if ((!orderId && !ticketCode) || !status) {
          return res.status(400).json({ error: "orderId/ticketCode e status são obrigatórios" });
        }
        const updated = await dbUpdateOrderStatus(orderId.toString(), ticketCode.toString(), status.toString());
        return res.json({ success: true, order: updated });
      }

      if (action === "track_order" || action === "track") {
        const code = (req.query.code || req.query.q || req.body?.code || "").toString();
        const result = await dbGetOrderOrTicket(code);
        return res.json(result || { order: null, ticket: null });
      }

      if (action === "orders" || action === "get_orders" || action === "orders_all") {
        if (req.method === "POST" || req.body?.items) {
          const newOrder = req.body;
          const saved = await dbCreateOrder(newOrder);
          return res.json({ success: true, order: saved });
        }
        const orders = await dbGetAllOrders();
        return res.json(orders);
      }

      if (action === "create_order") {
        const saved = await dbCreateOrder(req.body);
        return res.json({ success: true, order: saved });
      }

      if (action === "cancel_order") {
        const code = req.body?.orderId || req.body?.ticketCode || req.query.code || "";
        const result = await dbCancelOrder(code.toString());
        return res.json(result);
      }

      if (action === "products" || action === "get_products") {
        const prods = await dbGetProducts();
        return res.json(prods);
      }

      if (action === "save_product" || action === "create_product") {
        const saved = await dbSaveProduct(req.body);
        return res.json({ success: true, product: saved });
      }

      if (action === "delete_product") {
        const id = req.body?.id || req.query.id || "";
        await dbDeleteProduct(id.toString());
        return res.json({ success: true });
      }

      if (action === "tickets" || action === "lookup_tickets" || action === "tickets_all") {
        const tickets = await dbGetAllTickets();
        return res.json(tickets);
      }

      if (action === "create_ticket") {
        const saved = await dbCreateTicket(req.body);
        return res.json({ success: true, ticket: saved });
      }

      if (action === "customer_orders" || action === "my_orders") {
        const email = (req.query.email || req.body?.email || "").toString();
        const phone = (req.query.phone || req.body?.phone || "").toString();
        const orders = await dbGetCustomerOrders(email, phone);
        return res.json(orders);
      }

      if (action === "customer_tickets" || action === "my_tickets") {
        const email = (req.query.email || req.body?.email || "").toString();
        const phone = (req.query.phone || req.body?.phone || "").toString();
        const tickets = await dbGetCustomerTickets(email, phone);
        return res.json(tickets);
      }

      if (action === "stripe_config" || action === "config_stripe") {
        const stripe = getStripe();
        const publishableKey = (process.env.VITE_STRIPE_PUBLISHABLE_KEY || process.env.STRIPE_PUBLISHABLE_KEY || "").trim();
        return res.json({
          configured: Boolean(stripe),
          publishableKey: publishableKey || null,
          mode: publishableKey.startsWith("pk_live") ? "live" : "test",
          message: stripe ? "Stripe gateway configured and operational" : "Stripe secret key missing in environment (.env)"
        });
      }

      if (action === "login") {
        const username = req.body?.username || req.body?.loginIdentifier || req.body?.email || req.query.username || "";
        const password = req.body?.password || req.query.password || "";
        if (!username || !password) {
          return res.status(400).json({ success: false, error: "Usuário e senha são obrigatórios" });
        }
        const user = await dbAuthenticateUser(username.toString(), password.toString());
        if (user) {
          return res.json({ success: true, user, ...user });
        }
        return res.status(401).json({ success: false, error: "Credenciais inválidas!" });
      }

      if (action === "users" || action === "get_users") {
        const users = await dbGetUsers();
        return res.json(users);
      }

      if (action === "save_user" || action === "create_user") {
        const saved = await dbSaveUser(req.body);
        return res.json({ success: true, user: saved });
      }

      if (action === "delete_user") {
        const id = req.body?.id || req.query.id || "";
        await dbDeleteUser(id.toString());
        return res.json({ success: true });
      }

      if (action === "checkout") {
        return handleCheckout(req, res);
      }

      return res.json({ status: "ok", action });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // STRIPE CONFIG / STATUS CHECK
  app.get(["/api/config/stripe", "/api/stripe-config", "/api/stripe/config"], (req, res) => {
    const stripe = getStripe();
    const publishableKey = (process.env.VITE_STRIPE_PUBLISHABLE_KEY || process.env.STRIPE_PUBLISHABLE_KEY || "").trim();
    res.json({
      configured: Boolean(stripe),
      publishableKey: publishableKey || null,
      mode: publishableKey.startsWith("pk_live") ? "live" : "test",
      message: stripe ? "Stripe gateway configured and operational" : "Stripe secret key missing in environment (.env)"
    });
  });

  // AUTH API - User Login
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      if (!username || !password) {
        return res.status(400).json({ error: "Usuário e senha são obrigatórios" });
      }

      const user = await dbAuthenticateUser(username, password);
      if (user) {
        return res.json({ success: true, user });
      }
      return res.status(401).json({ error: "Credenciais inválidas!" });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // USERS MANAGEMENT API
  app.get("/api/users", async (req, res) => {
    try {
      const users = await dbGetUsers();
      res.json(users);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post(["/api/users", "/api/users/save", "/api/auth/register"], async (req, res) => {
    try {
      const newUser = req.body;
      const cleanUser = newUser.username || newUser.email;
      if (!cleanUser || !newUser.password) {
        return res.status(400).json({ error: "E-mail/Usuário e senha são obrigatórios" });
      }
      const userToSave = {
        ...newUser,
        username: cleanUser,
        email: newUser.email || cleanUser,
      };
      const saved = await dbSaveUser(userToSave);
      const { password, ...safe } = saved;
      res.json({ success: true, user: safe });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/users/:id", async (req, res) => {
    try {
      await dbDeleteUser(req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // CANCEL ORDER / SALE
  app.post("/api/orders/cancel", async (req, res) => {
    try {
      const { orderId } = req.body;
      if (!orderId) {
        return res.status(400).json({ error: "orderId is required" });
      }
      await dbCancelOrder(orderId);
      res.json({ success: true, message: "Venda cancelada com sucesso" });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // CREATE NEW ORDER (POS REGISTER / FRONTEND)
  app.post("/api/orders", async (req, res) => {
    try {
      const {
        ticketCode,
        customerName,
        customerEmail,
        customerPhone,
        items,
        subtotal,
        tax,
        totalPrice,
        status,
        paymentMethod,
        pickupTime,
      } = req.body;

      const orderId = req.body.id || ("ORD-" + Date.now().toString(36).toUpperCase());
      const finalTicketCode = ticketCode || ("FT-" + Math.floor(100000 + Math.random() * 900000));

      const newOrder = {
        id: orderId,
        ticketCode: finalTicketCode,
        customerName: customerName || "Balcão / Cliente PDV",
        customerEmail: customerEmail || "",
        customerPhone: customerPhone || "",
        items: items || [],
        subtotal: subtotal || 0,
        tax: tax || 0,
        totalPrice: totalPrice || 0,
        status: status || "RECEBIDO",
        paymentMethod: paymentMethod || "CARD",
        pickupTime: pickupTime || "10-15 min",
        createdAt: new Date().toISOString(),
      };

      const savedOrder = await dbCreateOrder(newOrder);

      // Auto-save customer record to users table if customer information is provided
      if (newOrder.customerName && (newOrder.customerEmail || newOrder.customerPhone || newOrder.customerName !== "Balcão / Cliente PDV")) {
        try {
          await dbSaveUser({
            username: newOrder.customerEmail || newOrder.customerPhone || ("cust_" + newOrder.customerName.toLowerCase().replace(/\s+/g, "_")),
            name: newOrder.customerName,
            email: newOrder.customerEmail,
            phone: newOrder.customerPhone,
            role: "CUSTOMER",
          });
        } catch (cuErr) {
          console.warn("Auto save customer in /api/orders error:", cuErr);
        }
      }

      // Save corresponding ticket record for tracking
      const newTicket = {
        id: "TCK-" + orderId,
        orderId,
        ticketCode: finalTicketCode,
        guestName: newOrder.customerName,
        guestEmail: newOrder.customerEmail,
        guestPhone: newOrder.customerPhone,
        packageName: (items && items.length > 0) ? items[0].name : "Pedido Lanchonete / PDV",
        quantity: (items && items.length > 0) ? items.reduce((acc: number, i: any) => acc + (i.quantity || 1), 0) : 1,
        totalAmount: totalPrice || 0,
        status: "VALID",
        qrCodeData: `https://familyfuntown.com/ticket/${finalTicketCode}`,
        validDate: new Date().toISOString().split("T")[0],
        createdAt: new Date().toISOString(),
      };
      await dbCreateTicket(newTicket);

      res.json({ success: true, order: savedOrder, ticket: newTicket });
    } catch (e: any) {
      console.error("Error creating order:", e);
      res.status(500).json({ error: e.message });
    }
  });

  // GET ALL ORDERS (KITCHEN & OPERATORS PANEL)
  app.get(["/api/orders", "/api/orders/all"], async (req, res) => {
    try {
      const orders = await dbGetAllOrders();
      res.json(orders);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // UPDATE ORDER STATUS (KITCHEN / KDS STAGES)
  app.post("/api/orders/status", async (req, res) => {
    try {
      const { orderId, ticketCode, status } = req.body;
      if ((!orderId && !ticketCode) || !status) {
        return res.status(400).json({ error: "orderId or ticketCode and status are required" });
      }
      const updated = await dbUpdateOrderStatus(orderId, ticketCode, status);
      res.json({ success: true, order: updated });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // LIVE ORDER / TICKET TRACKING FOR CUSTOMERS
  app.get("/api/orders/track", async (req, res) => {
    try {
      const code = (req.query.code as string) || (req.query.q as string) || "";
      if (!code.trim()) {
        return res.json({ order: null, ticket: null });
      }
      const result = await dbGetOrderOrTicket(code);
      res.json(result || { order: null, ticket: null });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Download SQL Schema for InfinityFree / phpMyAdmin
  app.get(["/api/download/database.sql", "/api/download/schema.sql", "/database.sql"], (req, res) => {
    const sqlPath = path.join(process.cwd(), "database.sql");
    res.setHeader("Content-Type", "text/plain");
    res.setHeader("Content-Disposition", 'attachment; filename="database.sql"');
    res.sendFile(sqlPath);
  });

  // Stripe config status check
  app.get("/api/config/stripe", (req, res) => {
    const sk = (process.env.STRIPE_SECRET_KEY || "").trim();
    const secretKeyExists = !!(sk && (sk.startsWith("sk_") || sk.startsWith("rk_")));
    const pubKey = (process.env.VITE_STRIPE_PUBLISHABLE_KEY || "").trim();

    res.json({
      configured: secretKeyExists,
      publishableKey: secretKeyExists ? pubKey : null,
      message: secretKeyExists
        ? "Stripe API keys are configured and ready."
        : "Stripe API key (STRIPE_SECRET_KEY) is not set yet. Configure it in .env or AI Studio Secrets.",
    });
  });

  // CUSTOMER TICKETS & ORDERS API
  app.get("/api/customer/tickets", async (req, res) => {
    try {
      const email = req.query.email as string;
      const phone = req.query.phone as string;
      const tickets = await dbGetCustomerTickets(email, phone);
      res.json(tickets);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/customer/orders", async (req, res) => {
    try {
      const email = req.query.email as string;
      const phone = req.query.phone as string;
      const orders = await dbGetCustomerOrders(email, phone);
      res.json(orders);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // --- PRODUCTS API (SQL Database Connected) ---
  // --- USER & AUTH API ---
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      const user = await dbAuthenticateUser(username, password);
      if (user) {
        res.json({ success: true, user });
      } else {
        res.status(401).json({ error: "Credenciais inválidas" });
      }
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/users", async (req, res) => {
    try {
      const users = await dbGetUsers();
      res.json(users);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/users/save", async (req, res) => {
    try {
      const user = await dbSaveUser(req.body);
      res.json({ success: true, user });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/users", async (req, res) => {
    try {
      const user = await dbSaveUser(req.body);
      res.json({ success: true, user });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/users/:id", async (req, res) => {
    try {
      await dbDeleteUser(req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/products", async (req, res) => {
    try {
      const products = await dbGetProducts();
      res.json(products);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/products/save", async (req, res) => {
    try {
      const product = req.body;
      if (!product.id) {
        product.id = "p_" + Date.now().toString(36);
      }
      const saved = await dbSaveProduct(product);
      res.json({ success: true, product: saved });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/products", async (req, res) => {
    try {
      const product = req.body;
      if (!product.id) {
        product.id = "p_" + Date.now().toString(36);
      }
      const saved = await dbSaveProduct(product);
      res.json({ success: true, product: saved });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/upload", (req, res) => {
    try {
      const { image } = req.body;
      if (!image) {
        return res.status(400).json({ error: "No image provided" });
      }
      res.json({ success: true, url: image });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/products/:id", async (req, res) => {
    try {
      await dbDeleteProduct(req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // --- TICKETS CONSULTATION & LOOKUP API ---
  app.get("/api/tickets/lookup", async (req, res) => {
    try {
      const queryStr = (req.query.q as string) || "";
      if (!queryStr.trim()) {
        return res.json([]);
      }
      const results = await dbLookupTickets(queryStr);
      res.json(results);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/tickets/all", async (req, res) => {
    try {
      const tickets = await dbGetAllTickets();
      res.json(tickets);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/tickets/checkin", async (req, res) => {
    try {
      const { ticketCode, status } = req.body;
      if (!ticketCode) {
        return res.status(400).json({ error: "ticketCode is required" });
      }
      const updated = await dbUpdateTicketStatus(ticketCode, status || "USED");
      res.json({ success: true, ticket: updated });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Create ticket directly (e.g. Park Pass / Package Purchase Manual)
  app.post("/api/tickets/create", async (req, res) => {
    try {
      const { guestName, guestEmail, guestPhone, packageName, quantity, totalAmount } = req.body;
      const ticketCode = "FT-" + Math.floor(100000 + Math.random() * 900000);
      const ticketId = "TCK-" + Date.now().toString(36).toUpperCase();
      const orderId = "ORD-" + Date.now().toString(36).toUpperCase();
      const qtyNum = parseInt(quantity) || 1;
      const priceNum = parseFloat(totalAmount) || 0;

      const newTicket = {
        id: ticketId,
        orderId,
        ticketCode,
        guestName: guestName || "Cliente Venda Manual",
        guestEmail: guestEmail || "",
        guestPhone: guestPhone || "",
        packageName: packageName || "Park Pass",
        quantity: qtyNum,
        totalAmount: priceNum,
        status: "VALID",
        qrCodeData: `https://familyfuntown.com/ticket/${ticketCode}`,
        validDate: new Date().toISOString().split("T")[0],
        createdAt: new Date().toISOString(),
      };

      await dbCreateTicket(newTicket);

      // Create corresponding order record for accounting and kitchen/order logs
      const newOrder = {
        id: orderId,
        ticketCode,
        customerName: newTicket.guestName,
        customerEmail: newTicket.guestEmail,
        customerPhone: newTicket.guestPhone,
        items: [
          {
            name: `${newTicket.packageName} (${qtyNum}x Ingresso)`,
            quantity: qtyNum,
            unitPrice: qtyNum > 0 ? priceNum / qtyNum : priceNum,
            totalPrice: priceNum,
          },
        ],
        subtotal: priceNum,
        tax: 0,
        totalPrice: priceNum,
        status: "PAID",
        paymentMethod: "BALCAO_MANUAL",
        pickupTime: "Imediato",
        createdAt: new Date().toISOString(),
      };
      await dbCreateOrder(newOrder);

      res.json({ success: true, ticket: newTicket, order: newOrder });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // --- CHECKOUT API (Stripe API Integration & Counter Payment) ---
  app.get("/api/checkout", (req, res) => {
    res.json({
      status: "online",
      message: "O endpoint /api/checkout é uma rota POST para processamento de pagamentos.",
      usage: "Envie uma requisição POST com os dados do pedido/ingresso para gerar o link do Stripe Checkout."
    });
  });

  app.get("/api/checkout/verify", async (req, res) => {
    try {
      const sessionId = req.query.session_id as string;
      const orderId = req.query.orderId as string;
      const ticketCode = req.query.ticketCode as string;

      if (sessionId) {
        const stripe = getStripe();
        if (stripe) {
          try {
            const session = await stripe.checkout.sessions.retrieve(sessionId);
            if (session && session.payment_status === "paid") {
              const metaOrderId = (session.metadata?.orderId as string) || orderId;
              const metaTicketCode = (session.metadata?.ticketCode as string) || ticketCode;

              const current = await dbGetOrderOrTicket(metaTicketCode || metaOrderId);
              const currentOrderStatus = current?.order?.status;

              // Only update status if order is currently pending payment or unpaid
              if (!currentOrderStatus || currentOrderStatus === "PENDING_PAYMENT" || currentOrderStatus === "PENDING_BALCAO" || currentOrderStatus === "UNPAID" || currentOrderStatus === "PENDING" || currentOrderStatus === "PAID") {
                if (metaOrderId || metaTicketCode) {
                  await dbUpdateOrderStatus(metaOrderId, metaTicketCode, "RECEBIDO");
                }
              }

              const currentTicketStatus = current?.ticket?.status;
              if (!currentTicketStatus || currentTicketStatus === "PENDING_PAYMENT" || currentTicketStatus === "PENDING_BALCAO" || currentTicketStatus === "UNPAID") {
                if (metaTicketCode) {
                  await dbUpdateTicketStatus(metaTicketCode, "VALID");
                }
              }

              const result = await dbGetOrderOrTicket(metaTicketCode || metaOrderId);
              return res.json({
                paid: true,
                status: result?.order?.status || "RECEBIDO",
                session,
                order: result?.order,
                ticket: result?.ticket,
              });
            } else {
              return res.json({ paid: false, status: session?.payment_status || "unpaid" });
            }
          } catch (stErr: any) {
            console.warn("Stripe session retrieve error:", stErr?.message || stErr);
          }
        }
      }

      // Check database status directly if already updated by webhook or POS / In-Person staff sale
      if (ticketCode || orderId) {
        const result = await dbGetOrderOrTicket(ticketCode || orderId);
        const tStatus = result?.ticket?.status;
        const oStatus = result?.order?.status;
        const pMethod = result?.order?.paymentMethod;

        // In-person physical sales from POS / Panel or already active tickets
        const isAlreadyActive =
          tStatus === "VALID" ||
          tStatus === "USED" ||
          oStatus === "PAID" ||
          oStatus === "RECEBIDO" ||
          oStatus === "PREPARING" ||
          oStatus === "READY" ||
          oStatus === "DELIVERED" ||
          oStatus === "COMPLETED" ||
          oStatus === "CONFIRMED" ||
          pMethod === "BALCAO_MANUAL" ||
          pMethod === "CASH" ||
          pMethod === "CARD" ||
          pMethod === "CONTACTLESS" ||
          pMethod === "COMPLIMENTARY";

        if (isAlreadyActive) {
          return res.json({
            paid: true,
            status: oStatus || "PAID",
            isPhysicalSale: pMethod === "BALCAO_MANUAL" || pMethod === "CASH",
            order: result?.order,
            ticket: result?.ticket,
          });
        }

        if (result?.order || result?.ticket) {
          return res.json({
            paid: false,
            status: oStatus || tStatus || "PENDING",
            order: result.order,
            ticket: result.ticket,
          });
        }
      }

      return res.json({ paid: false, status: "PENDING" });
    } catch (e: any) {
      console.error("Error verifying checkout session:", e);
      res.status(500).json({ error: e.message });
    }
  });

  async function handleCheckout(req: express.Request, res: express.Response) {
    try {
      const body = req.body || {};
      const items = body.items;
      const pickupTime = body.pickupTime;
      const customerName = body.customerName;
      const customerEmail = body.customerEmail;
      const customerPhone = body.customerPhone;
      const packageName = body.packageName;
      const unitPrice = body.unitPrice;
      const quantity = body.quantity;
      const reqTotalPrice = body.totalPrice;
      const paymentMethod = (body.paymentMethod || "").toString().toLowerCase();
      const payAtCounter = Boolean(body.payAtCounter || paymentMethod === "balcao");

      const cleanName = (customerName || "Cliente Family Fun Town").toString().trim();
      const cleanEmail = (customerEmail || "").toString().trim();
      const cleanPhone = (customerPhone || "").toString().trim();
      const cleanPackage = (packageName || "").toString().trim();
      const visitDate = (body.visitDate || new Date().toISOString().split("T")[0]).toString();
      const timeSlot = (body.timeSlot || "All Day Access").toString();

      const ticketCode = "FT-" + Math.floor(100000 + Math.random() * 900000);
      const orderId = "ORD-" + Date.now().toString(36).toUpperCase();

      let subtotal = 0;
      if (items && Array.isArray(items) && items.length > 0) {
        subtotal = items.reduce((acc: number, i: any) => {
          if (!i) return acc;
          const qty = Math.max(1, parseInt(i.quantity) || 1);
          const itemUnitPrice = parseFloat(i.unitPrice || i.price || (i.totalPrice ? i.totalPrice / qty : 0)) || 0;
          const itemTotal = parseFloat(i.totalPrice) || (itemUnitPrice * qty);
          return acc + itemTotal;
        }, 0);
      } else {
        const reqTot = parseFloat(reqTotalPrice) || 0;
        const uPrice = parseFloat(unitPrice) || 0;
        const qty = Math.max(1, parseInt(quantity) || 1);
        subtotal = reqTot > 0 ? reqTot : (uPrice > 0 ? uPrice * qty : 24.99);
      }

      subtotal = Math.max(0.50, subtotal);
      const tax = Math.round(subtotal * 0.065 * 100) / 100;
      const totalPrice = Math.round((subtotal + tax) * 100) / 100;

      const isFoodOrder = (items && Array.isArray(items) && items.length > 0) || body.orderType === "FOOD";

      const dbItems = (items && Array.isArray(items) && items.length > 0) 
        ? items.map((i: any) => ({
            name: (i.name || i.title || "Item Lanchonete").toString(),
            quantity: Math.max(1, parseInt(i.quantity) || 1),
            unitPrice: parseFloat(i.unitPrice || i.price || 0) || 0,
            totalPrice: parseFloat(i.totalPrice) || 0,
            customizations: Array.isArray(i.customizations) ? i.customizations : [],
          }))
        : [{ name: cleanPackage || "Park Pass", quantity: Math.max(1, parseInt(quantity) || 1), unitPrice: subtotal, totalPrice: subtotal }];

      // Initial Status: PENDING_PAYMENT until Stripe confirms payment
      const initialStatus = payAtCounter ? "PENDING_BALCAO" : "PENDING_PAYMENT";

      // Save order record
      try {
        await dbCreateOrder({
          id: orderId,
          ticketCode,
          customerName: cleanName,
          customerEmail: cleanEmail,
          customerPhone: cleanPhone,
          items: dbItems,
          subtotal,
          tax,
          totalPrice,
          status: initialStatus,
          paymentMethod: payAtCounter ? "BALCAO" : "stripe",
          pickupTime: pickupTime || "15 mins",
          visitDate,
          timeSlot,
          orderType: isFoodOrder ? "FOOD" : "TICKET",
        });

        // Auto-save customer into users database table
        if (cleanName && (cleanEmail || cleanPhone || cleanName !== "Cliente Family Fun Town")) {
          await dbSaveUser({
            username: cleanEmail || cleanPhone || ("cust_" + cleanName.toLowerCase().replace(/\s+/g, "_")),
            name: cleanName,
            email: cleanEmail,
            phone: cleanPhone,
            role: "CUSTOMER",
          });
        }
      } catch (dbErr) {
        console.error("Non-fatal error creating order in DB:", dbErr);
      }

      // Save ticket record as PENDING_PAYMENT ONLY if it is an Attraction/Park Ticket purchase (NOT food orders)
      if (!isFoodOrder) {
        try {
          await dbCreateTicket({
            id: "TCK-" + orderId,
            orderId,
            ticketCode,
            guestName: cleanName,
            guestEmail: cleanEmail,
            guestPhone: cleanPhone,
            packageName: cleanPackage || "Family Fun Town Pass",
            quantity: Math.max(1, parseInt(quantity) || 1),
            totalAmount: totalPrice,
            status: payAtCounter ? "PENDING_BALCAO" : "PENDING_PAYMENT",
            qrCodeData: `https://familyfuntown.com/ticket/${ticketCode}`,
            validDate: visitDate,
            timeSlot,
            createdAt: new Date().toISOString(),
          });
        } catch (tckErr) {
          console.error("Non-fatal error creating ticket in DB:", tckErr);
        }
      }

      const origin = req.headers.origin || (req.get("host") ? `${req.protocol}://${req.get("host")}` : "");
      const appUrl = origin || process.env.APP_URL || "http://localhost:3000";
      const pkgParam = encodeURIComponent(cleanPackage || (dbItems.length > 0 ? dbItems[0].name : "Family Fun Pass"));

      // IF COUNTER / BALCAO PAYMENT REQUESTED
      if (payAtCounter) {
        const balcaoUrl = `${appUrl}/checkout/success?orderId=${orderId}&ticketCode=${ticketCode}&name=${encodeURIComponent(cleanName)}&email=${encodeURIComponent(cleanEmail)}&phone=${encodeURIComponent(cleanPhone)}&package=${pkgParam}&paymentMethod=balcao`;
        return res.json({
          success: true,
          payAtCounter: true,
          url: balcaoUrl,
          orderId,
          ticketCode,
        });
      }

      // STRIPE ONLINE PAYMENT
      const stripe = getStripe();

      if (!stripe) {
        return res.status(400).json({
          error: "A API do Stripe não está configurada no servidor (chave STRIPE_SECRET_KEY não definida em .env). Por favor, defina a chave STRIPE_SECRET_KEY nas variáveis de ambiente."
        });
      }

      try {
        let lineItems = [];
        if (items && Array.isArray(items) && items.length > 0) {
          lineItems = items.map((item: any) => {
            const name = (item.name || item.title || "Item Lanchonete").toString();
            const rawUnitPrice = parseFloat(item.unitPrice || item.price || (item.totalPrice ? item.totalPrice / (item.quantity || 1) : 0)) || 0;
            const unitAmount = Math.max(50, Math.round(rawUnitPrice * 100));
            return {
              price_data: {
                currency: "usd",
                product_data: {
                  name,
                  description: Array.isArray(item.customizations) && item.customizations.length > 0
                    ? item.customizations.join(" • ")
                    : undefined,
                },
                unit_amount: unitAmount,
              },
              quantity: Math.max(1, parseInt(item.quantity) || 1),
            };
          });
        } else {
          const itemQty = Math.max(1, parseInt(quantity) || 1);
          const rawUnitPrice = parseFloat(unitPrice) || (totalPrice / itemQty) || 24.99;
          const unitAmount = Math.max(50, Math.round(rawUnitPrice * 100));
          lineItems = [{
            price_data: {
              currency: "usd",
              product_data: {
                name: cleanPackage || "Ingresso / Passaporte Family Fun Town",
                description: `Passaporte de Diversão - Qtd: ${itemQty}`,
              },
              unit_amount: unitAmount,
            },
            quantity: itemQty,
          }];
        }

        if (tax > 0) {
          lineItems.push({
            price_data: {
              currency: "usd",
              product_data: {
                name: "Florida Sales Tax & Fees (6.5%)",
                description: "Taxa de vendas e impostos estaduais",
              },
              unit_amount: Math.round(tax * 100),
            },
            quantity: 1,
          });
        }

        const validEmail = (cleanEmail && cleanEmail.includes("@") && cleanEmail.includes(".")) ? cleanEmail : undefined;

        const session = await stripe.checkout.sessions.create({
          payment_method_types: ["card"],
          line_items: lineItems,
          mode: "payment",
          customer_email: validEmail,
          success_url: `${appUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}&orderId=${orderId}&ticketCode=${ticketCode}&name=${encodeURIComponent(cleanName)}&email=${encodeURIComponent(cleanEmail)}&phone=${encodeURIComponent(cleanPhone)}&package=${pkgParam}`,
          cancel_url: `${appUrl}/?canceled=true`,
          metadata: {
            orderId,
            ticketCode,
            packageName: cleanPackage || "Park Order",
            pickupTime: pickupTime || "ASAP",
          },
        });

        if (session?.url) {
          return res.json({ url: session.url, sessionId: session.id, orderId, ticketCode });
        } else {
          return res.status(500).json({ error: "Sessão de pagamento do Stripe não retornou URL válida." });
        }
      } catch (stripeErr: any) {
        console.error("Stripe Checkout Error:", stripeErr);
        const errMsg = stripeErr?.raw?.message || stripeErr?.message || String(stripeErr);
        return res.status(400).json({
          error: "Erro na API do Stripe: " + errMsg
        });
      }
    } catch (err: any) {
      console.error("Checkout Endpoint Exception:", err);
      return res.status(500).json({ error: "Erro interno no processamento do checkout: " + (err?.message || err) });
    }
  }

  app.post("/api/checkout", handleCheckout);

  // Stripe Webhook Listener
  app.post("/api/webhook", async (req, res) => {
    const sig = req.headers["stripe-signature"];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!webhookSecret || !sig) {
      return res.json({ received: true, note: "Webhook secret not configured, skipped verification." });
    }

    const stripe = getStripe();
    if (!stripe) {
      return res.status(400).send("Stripe client not initialized");
    }

    try {
      const event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
      if (event.type === "checkout.session.completed") {
        const session = event.data.object as Stripe.Checkout.Session;
        console.log("Stripe Webhook: Payment Completed. Session ID:", session.id);
        const metaOrderId = (session.metadata?.orderId as string) || "";
        const metaTicketCode = (session.metadata?.ticketCode as string) || "";

        if (metaOrderId || metaTicketCode) {
          try {
            await dbUpdateOrderStatus(metaOrderId || metaTicketCode, metaTicketCode || metaOrderId, "RECEBIDO");
            console.log(`Order status updated to RECEBIDO for orderId=${metaOrderId}, ticketCode=${metaTicketCode}`);
          } catch (ordErr) {
            console.error("Webhook order status update error:", ordErr);
          }
        }

        if (metaTicketCode) {
          try {
            await dbUpdateTicketStatus(metaTicketCode, "VALID");
            console.log(`Ticket status updated to VALID for ticketCode=${metaTicketCode}`);
          } catch (tckErr) {
            console.error("Webhook ticket status update error:", tckErr);
          }
        }
      }
      res.json({ received: true });
    } catch (err: any) {
      console.error("Webhook Error:", err);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }
  });

  // Global Express Error Handler Middleware for API routes
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error("Global API Error Handler caught:", err);
    if (res.headersSent) {
      return next(err);
    }
    const message = err?.message || "Ocorreu um erro interno no servidor.";
    res.status(500).json({ error: message });
  });

  // Vite Middleware in Dev vs Static Serving in Production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
