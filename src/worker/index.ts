import { Hono } from "hono";
import {
  exchangeCodeForSessionToken,
  getOAuthRedirectUrl,
  authMiddleware,
  deleteSession,
  MOCHA_SESSION_TOKEN_COOKIE_NAME,
} from "@getmocha/users-service/backend";
import { getCookie, setCookie } from "hono/cookie";
import { CollaboratorInputSchema, EPIInputSchema, DeliveryInputSchema } from "@/shared/types";
import { generateDeliveryPDF } from "@/worker/pdf-generator";

interface Bindings extends Env {
  MOCHA_USERS_SERVICE_API_URL: string;
  MOCHA_USERS_SERVICE_API_KEY: string;
  DB: D1Database;
  R2_BUCKET: R2Bucket;
}

const app = new Hono<{ Bindings: Bindings }>();

// Authentication endpoints
app.get('/api/oauth/google/redirect_url', async (c) => {
  const redirectUrl = await getOAuthRedirectUrl('google', {
    apiUrl: c.env.MOCHA_USERS_SERVICE_API_URL,
    apiKey: c.env.MOCHA_USERS_SERVICE_API_KEY,
  });

  return c.json({ redirectUrl }, 200);
});

app.post("/api/sessions", async (c) => {
  const body = await c.req.json();

  if (!body.code) {
    return c.json({ error: "No authorization code provided" }, 400);
  }

  const sessionToken = await exchangeCodeForSessionToken(body.code, {
    apiUrl: c.env.MOCHA_USERS_SERVICE_API_URL,
    apiKey: c.env.MOCHA_USERS_SERVICE_API_KEY,
  });

  setCookie(c, MOCHA_SESSION_TOKEN_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    path: "/",
    sameSite: "none",
    secure: true,
    maxAge: 60 * 24 * 60 * 60,
  });

  return c.json({ success: true }, 200);
});

app.get("/api/users/me", authMiddleware, async (c) => {
  const mochaUser = c.get("user");
  
  if (!mochaUser) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  
  // Check if user exists in our database
  const user = await c.env.DB.prepare(
    "SELECT * FROM users WHERE mocha_user_id = ?"
  ).bind(mochaUser.id).first();

  if (!user) {
    // Create user with default almoxarife role
    const result = await c.env.DB.prepare(
      `INSERT INTO users (mocha_user_id, email, name, role) VALUES (?, ?, ?, ?)`
    ).bind(
      mochaUser.id,
      mochaUser.email,
      mochaUser.google_user_data.name || null,
      'almoxarife'
    ).run();

    const newUser = await c.env.DB.prepare(
      "SELECT * FROM users WHERE id = ?"
    ).bind(result.meta.last_row_id).first();

    return c.json({ ...mochaUser, appUser: newUser });
  }

  return c.json({ ...mochaUser, appUser: user });
});

app.get('/api/logout', async (c) => {
  const sessionToken = getCookie(c, MOCHA_SESSION_TOKEN_COOKIE_NAME);

  if (typeof sessionToken === 'string') {
    await deleteSession(sessionToken, {
      apiUrl: c.env.MOCHA_USERS_SERVICE_API_URL,
      apiKey: c.env.MOCHA_USERS_SERVICE_API_KEY,
    });
  }

  setCookie(c, MOCHA_SESSION_TOKEN_COOKIE_NAME, '', {
    httpOnly: true,
    path: '/',
    sameSite: 'none',
    secure: true,
    maxAge: 0,
  });

  return c.json({ success: true }, 200);
});

// Collaborators endpoints
app.get("/api/collaborators", authMiddleware, async (c) => {
  const { results } = await c.env.DB.prepare(
    "SELECT * FROM collaborators ORDER BY name ASC"
  ).all();

  return c.json(results);
});

app.get("/api/collaborators/:id", authMiddleware, async (c) => {
  const id = c.req.param('id');
  const collaborator = await c.env.DB.prepare(
    "SELECT * FROM collaborators WHERE id = ?"
  ).bind(id).first();

  if (!collaborator) {
    return c.json({ error: "Colaborador não encontrado" }, 404);
  }

  return c.json(collaborator);
});

app.post("/api/collaborators", authMiddleware, async (c) => {
  const body = await c.req.json();
  const validation = CollaboratorInputSchema.safeParse(body);

  if (!validation.success) {
    return c.json({ error: validation.error.errors }, 400);
  }

  const data = validation.data;

  const result = await c.env.DB.prepare(
    `INSERT INTO collaborators (
      name, cpf, company, function, sector, registration, 
      admission_date, phone, email, shirt_size, pants_size, shoe_size
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    data.name,
    data.cpf,
    data.company,
    data.function,
    data.sector,
    data.registration,
    data.admission_date,
    data.phone,
    data.email,
    data.shirt_size,
    data.pants_size,
    data.shoe_size
  ).run();

  const collaborator = await c.env.DB.prepare(
    "SELECT * FROM collaborators WHERE id = ?"
  ).bind(result.meta.last_row_id).first();

  return c.json(collaborator, 201);
});

app.put("/api/collaborators/:id", authMiddleware, async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json();
  const validation = CollaboratorInputSchema.safeParse(body);

  if (!validation.success) {
    return c.json({ error: validation.error.errors }, 400);
  }

  const data = validation.data;

  await c.env.DB.prepare(
    `UPDATE collaborators SET 
      name = ?, cpf = ?, company = ?, function = ?, sector = ?,
      registration = ?, admission_date = ?, phone = ?, email = ?,
      shirt_size = ?, pants_size = ?, shoe_size = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?`
  ).bind(
    data.name,
    data.cpf,
    data.company,
    data.function,
    data.sector,
    data.registration,
    data.admission_date,
    data.phone,
    data.email,
    data.shirt_size,
    data.pants_size,
    data.shoe_size,
    id
  ).run();

  const collaborator = await c.env.DB.prepare(
    "SELECT * FROM collaborators WHERE id = ?"
  ).bind(id).first();

  return c.json(collaborator);
});

app.delete("/api/collaborators/:id", authMiddleware, async (c) => {
  const id = c.req.param('id');

  await c.env.DB.prepare(
    "DELETE FROM collaborators WHERE id = ?"
  ).bind(id).run();

  return c.json({ success: true });
});

// EPIs endpoints
app.get("/api/epis", authMiddleware, async (c) => {
  const { results } = await c.env.DB.prepare(
    "SELECT * FROM epis ORDER BY name ASC"
  ).all();

  return c.json(results);
});

app.get("/api/epis/:id", authMiddleware, async (c) => {
  const id = c.req.param('id');
  const epi = await c.env.DB.prepare(
    "SELECT * FROM epis WHERE id = ?"
  ).bind(id).first();

  if (!epi) {
    return c.json({ error: "EPI não encontrado" }, 404);
  }

  return c.json(epi);
});

app.post("/api/epis", authMiddleware, async (c) => {
  const body = await c.req.json();
  const validation = EPIInputSchema.safeParse(body);

  if (!validation.success) {
    return c.json({ error: validation.error.errors }, 400);
  }

  const data = validation.data;

  const result = await c.env.DB.prepare(
    `INSERT INTO epis (name, ca_number, expiration_date, quantity, category) 
     VALUES (?, ?, ?, ?, ?)`
  ).bind(
    data.name,
    data.ca_number,
    data.expiration_date,
    data.quantity,
    data.category
  ).run();

  const epi = await c.env.DB.prepare(
    "SELECT * FROM epis WHERE id = ?"
  ).bind(result.meta.last_row_id).first();

  return c.json(epi, 201);
});

app.put("/api/epis/:id", authMiddleware, async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json();
  const validation = EPIInputSchema.safeParse(body);

  if (!validation.success) {
    return c.json({ error: validation.error.errors }, 400);
  }

  const data = validation.data;

  await c.env.DB.prepare(
    `UPDATE epis SET 
      name = ?, ca_number = ?, expiration_date = ?, 
      quantity = ?, category = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?`
  ).bind(
    data.name,
    data.ca_number,
    data.expiration_date,
    data.quantity,
    data.category,
    id
  ).run();

  const epi = await c.env.DB.prepare(
    "SELECT * FROM epis WHERE id = ?"
  ).bind(id).first();

  return c.json(epi);
});

app.delete("/api/epis/:id", authMiddleware, async (c) => {
  const id = c.req.param('id');

  await c.env.DB.prepare(
    "DELETE FROM epis WHERE id = ?"
  ).bind(id).run();

  return c.json({ success: true });
});

// Deliveries endpoints
app.get("/api/deliveries", authMiddleware, async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT 
      d.id, d.collaborator_id, d.delivery_date, d.signature_type,
      d.signature_status, d.pdf_url, d.hash, d.created_at,
      co.name as collaborator_name
    FROM deliveries d
    INNER JOIN collaborators co ON d.collaborator_id = co.id
    ORDER BY d.delivery_date DESC`
  ).all();

  return c.json(results);
});

app.get("/api/deliveries/:id", authMiddleware, async (c) => {
  const id = c.req.param('id');
  
  const delivery = await c.env.DB.prepare(
    `SELECT 
      d.*,
      co.name as collaborator_name,
      co.cpf, co.company, co.function
    FROM deliveries d
    INNER JOIN collaborators co ON d.collaborator_id = co.id
    WHERE d.id = ?`
  ).bind(id).first();

  if (!delivery) {
    return c.json({ error: "Entrega não encontrada" }, 404);
  }

  // Get delivery items
  const { results: items } = await c.env.DB.prepare(
    `SELECT 
      di.id, di.epi_id, di.quantity,
      e.name as epi_name, e.ca_number
    FROM delivery_items di
    INNER JOIN epis e ON di.epi_id = e.id
    WHERE di.delivery_id = ?`
  ).bind(id).all();

  return c.json({ ...delivery, items });
});

app.post("/api/deliveries", authMiddleware, async (c) => {
  const body = await c.req.json();
  const validation = DeliveryInputSchema.safeParse(body);

  if (!validation.success) {
    return c.json({ error: validation.error.errors }, 400);
  }

  const data = validation.data;
  const mochaUser = c.get("user");

  if (!mochaUser) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  // Get user from database
  const user = await c.env.DB.prepare(
    "SELECT id FROM users WHERE mocha_user_id = ?"
  ).bind(mochaUser.id).first();

  if (!user) {
    return c.json({ error: "User not found" }, 404);
  }

  // Generate hash for the delivery
  const hashData = JSON.stringify({
    collaborator_id: data.collaborator_id,
    items: data.items,
    timestamp: new Date().toISOString(),
  });
  
  const hashBuffer = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(hashData)
  );
  const hash = Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');

  // Set expiration for remote signatures (7 days from now)
  let linkExpiration = null;
  if (data.signature_type === 'remote') {
    const expirationDate = new Date();
    expirationDate.setDate(expirationDate.getDate() + 7);
    linkExpiration = expirationDate.toISOString();
  }

  // Create delivery
  const deliveryResult = await c.env.DB.prepare(
    `INSERT INTO deliveries (
      collaborator_id, delivery_date, signature_type, signature_status,
      signature_data, hash, link_expiration, created_by
    ) VALUES (?, CURRENT_TIMESTAMP, ?, ?, ?, ?, ?, ?)`
  ).bind(
    data.collaborator_id,
    data.signature_type,
    data.signature_type === 'local' ? 'signed' : 'pending',
    data.signature_data || null,
    hash,
    linkExpiration,
    user.id
  ).run();

  const deliveryId = deliveryResult.meta.last_row_id;

  // Create delivery items and update stock
  for (const item of data.items) {
    await c.env.DB.prepare(
      `INSERT INTO delivery_items (delivery_id, epi_id, quantity)
       VALUES (?, ?, ?)`
    ).bind(deliveryId, item.epi_id, item.quantity).run();

    // Decrease EPI stock
    await c.env.DB.prepare(
      `UPDATE epis SET quantity = quantity - ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`
    ).bind(item.quantity, item.epi_id).run();
  }

  // Generate PDF for local signatures immediately
  if (data.signature_type === 'local' && data.signature_data) {
    try {
      await generateAndUploadPDF(c, deliveryId);
    } catch (error) {
      console.error('Error generating PDF:', error);
    }
  }

  const delivery = await c.env.DB.prepare(
    "SELECT * FROM deliveries WHERE id = ?"
  ).bind(deliveryId).first();

  return c.json({ ...delivery, hash }, 201);
});

// Public signature endpoint (no auth required)
app.get("/api/deliveries/sign/:hash", async (c) => {
  const hash = c.req.param('hash');
  
  const delivery = await c.env.DB.prepare(
    `SELECT 
      d.id, d.delivery_date, d.signature_status, d.link_expiration,
      co.name as collaborator_name
    FROM deliveries d
    INNER JOIN collaborators co ON d.collaborator_id = co.id
    WHERE d.hash = ? AND d.signature_type = 'remote'`
  ).bind(hash).first();

  if (!delivery) {
    return c.json({ error: "Link inválido" }, 404);
  }

  // Check if already signed
  if (delivery.signature_status === 'signed') {
    return c.json({ error: "Já assinado" }, 410);
  }

  // Check if expired
  if (delivery.link_expiration) {
    const expirationDate = new Date(delivery.link_expiration as string);
    if (expirationDate < new Date()) {
      await c.env.DB.prepare(
        "UPDATE deliveries SET signature_status = 'expired' WHERE id = ?"
      ).bind(delivery.id).run();
      return c.json({ error: "Link expirado" }, 410);
    }
  }

  // Get delivery items
  const { results: items } = await c.env.DB.prepare(
    `SELECT 
      e.name as epi_name, di.quantity
    FROM delivery_items di
    INNER JOIN epis e ON di.epi_id = e.id
    WHERE di.delivery_id = ?`
  ).bind(delivery.id).all();

  return c.json({
    id: delivery.id,
    collaborator_name: delivery.collaborator_name,
    delivery_date: delivery.delivery_date,
    signature_status: delivery.signature_status,
    items,
  });
});

app.post("/api/deliveries/sign/:hash", async (c) => {
  const hash = c.req.param('hash');
  const body = await c.req.json();

  if (!body.signature_data) {
    return c.json({ error: "Assinatura é obrigatória" }, 400);
  }

  const delivery = await c.env.DB.prepare(
    `SELECT id, signature_status, link_expiration
    FROM deliveries
    WHERE hash = ? AND signature_type = 'remote'`
  ).bind(hash).first();

  if (!delivery) {
    return c.json({ error: "Link inválido" }, 404);
  }

  if (delivery.signature_status === 'signed') {
    return c.json({ error: "Já assinado" }, 410);
  }

  // Check if expired
  if (delivery.link_expiration) {
    const expirationDate = new Date(delivery.link_expiration as string);
    if (expirationDate < new Date()) {
      await c.env.DB.prepare(
        "UPDATE deliveries SET signature_status = 'expired' WHERE id = ?"
      ).bind(delivery.id).run();
      return c.json({ error: "Link expirado" }, 410);
    }
  }

  // Update delivery with signature
  await c.env.DB.prepare(
    `UPDATE deliveries 
    SET signature_data = ?, signature_status = 'signed', updated_at = CURRENT_TIMESTAMP
    WHERE id = ?`
  ).bind(body.signature_data, delivery.id).run();

  // Generate PDF after signature is captured
  try {
    await generateAndUploadPDF(c, delivery.id as number);
  } catch (error) {
    console.error('Error generating PDF:', error);
  }

  return c.json({ success: true });
});

// PDF download endpoint
app.get("/api/deliveries/:id/pdf", authMiddleware, async (c) => {
  const id = c.req.param('id');
  
  const delivery = await c.env.DB.prepare(
    "SELECT pdf_url FROM deliveries WHERE id = ?"
  ).bind(id).first();

  if (!delivery || !delivery.pdf_url) {
    return c.json({ error: "PDF não encontrado" }, 404);
  }

  const pdfKey = delivery.pdf_url as string;
  const object = await c.env.R2_BUCKET.get(pdfKey);

  if (!object) {
    return c.json({ error: "PDF não encontrado no armazenamento" }, 404);
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("content-disposition", `attachment; filename="entrega_${id}.pdf"`);

  return c.body(object.body, { headers });
});

// Helper function to generate and upload PDF
async function generateAndUploadPDF(c: any, deliveryId: number) {
  // Get full delivery data
  const delivery = await c.env.DB.prepare(
    `SELECT 
      d.*,
      co.name as collaborator_name, co.cpf, co.company, co.function
    FROM deliveries d
    INNER JOIN collaborators co ON d.collaborator_id = co.id
    WHERE d.id = ?`
  ).bind(deliveryId).first();

  if (!delivery) {
    throw new Error('Delivery not found');
  }

  // Get delivery items
  const { results: items } = await c.env.DB.prepare(
    `SELECT 
      e.name as epi_name, e.ca_number, di.quantity
    FROM delivery_items di
    INNER JOIN epis e ON di.epi_id = e.id
    WHERE di.delivery_id = ?`
  ).bind(deliveryId).all();

  // Generate PDF
  const pdfBuffer = await generateDeliveryPDF({
    delivery: {
      id: delivery.id as number,
      delivery_date: delivery.delivery_date as string,
      hash: delivery.hash as string,
    },
    collaborator: {
      name: delivery.collaborator_name as string,
      cpf: delivery.cpf as string,
      company: delivery.company as string,
      function: delivery.function as string,
    },
    items: items as any,
    signature_data: delivery.signature_data as string | null,
  });

  // Upload to R2
  const pdfKey = `deliveries/${deliveryId}/comprovante.pdf`;
  await c.env.R2_BUCKET.put(pdfKey, pdfBuffer, {
    httpMetadata: {
      contentType: 'application/pdf',
      contentDisposition: `attachment; filename="entrega_${deliveryId}.pdf"`,
    },
  });

  // Update delivery with PDF URL
  await c.env.DB.prepare(
    "UPDATE deliveries SET pdf_url = ? WHERE id = ?"
  ).bind(pdfKey, deliveryId).run();
}

export default app;
