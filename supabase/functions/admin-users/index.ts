// Edge Function: admin-users
// Admin-only user management for SpecBuilder. Uses the service role (auto env)
// so it can create auth users — this MUST live server-side, never in the browser.
//
// Auth model:
//   - Normal calls require a valid JWT whose profile.role = 'admin'.
//   - Bootstrap: when NO admin exists yet, a call carrying the correct
//     `x-bootstrap-secret` header may create the first admin. Once an admin
//     exists this path is permanently inert.
//
// Email: if RESEND_API_KEY (+ optional MAIL_FROM) secrets are set, the temp
// password is emailed via Resend. Otherwise it is only returned in the response
// so the admin can share it manually.

import { createClient } from 'jsr:@supabase/supabase-js@2';

const BOOTSTRAP_SECRET = 'sb-bootstrap-9f3a7c2e8d1b4a6f';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type, x-bootstrap-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });

function genPassword(len = 14): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%*';
  const arr = new Uint32Array(len);
  crypto.getRandomValues(arr);
  return Array.from(arr, (n) => chars[n % chars.length]).join('');
}

async function sendTempPasswordEmail(email: string, password: string): Promise<boolean> {
  const apiKey = Deno.env.get('RESEND_API_KEY');
  if (!apiKey) return false;
  const from = Deno.env.get('MAIL_FROM') ?? 'SpecBuilder <onboarding@resend.dev>';
  const appUrl = Deno.env.get('APP_URL') ?? '';
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to: [email],
      subject: 'Tu acceso a SpecBuilder',
      html: `
        <h2>Bienvenido a SpecBuilder</h2>
        <p>Se creó tu cuenta. Estos son tus datos de acceso temporales:</p>
        <p><strong>Email:</strong> ${email}<br/>
           <strong>Contraseña temporal:</strong> <code>${password}</code></p>
        <p>Por seguridad, cambia tu contraseña al iniciar sesión.</p>
        ${appUrl ? `<p><a href="${appUrl}">Entrar a SpecBuilder</a></p>` : ''}
      `,
    }),
  });
  return res.ok;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
  const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  let body: { action?: string; email?: string; role?: string; full_name?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Invalid JSON body' }, 400);
  }

  // ── Authorize caller ──
  const authHeader = req.headers.get('Authorization') ?? '';
  const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();
  const bootstrapSecret = req.headers.get('x-bootstrap-secret') ?? '';

  const { count: adminCount } = await admin
    .from('profiles')
    .select('id', { count: 'exact', head: true })
    .eq('role', 'admin');

  let isAuthorized = false;
  if (jwt) {
    const { data: userData } = await admin.auth.getUser(jwt);
    if (userData.user) {
      const { data: prof } = await admin
        .from('profiles')
        .select('role')
        .eq('id', userData.user.id)
        .single();
      isAuthorized = prof?.role === 'admin';
    }
  }
  if (!isAuthorized && (adminCount ?? 0) === 0 && bootstrapSecret === BOOTSTRAP_SECRET) {
    isAuthorized = true; // first-admin bootstrap
  }
  if (!isAuthorized) return json({ error: 'No autorizado (se requiere admin)' }, 403);

  const action = body.action ?? 'create';

  if (action === 'create') {
    const email = (body.email ?? '').trim().toLowerCase();
    const role = body.role === 'admin' ? 'admin' : 'user';
    if (!email) return json({ error: 'Email requerido' }, 400);

    const tempPassword = genPassword();
    const { data: created, error } = await admin.auth.admin.createUser({
      email,
      password: tempPassword,
      email_confirm: true,
      app_metadata: { role },
      user_metadata: body.full_name ? { full_name: body.full_name } : {},
    });
    if (error) return json({ error: error.message }, 400);

    // Ensure profile role is correct (the trigger reads app_metadata, this is a safety net).
    await admin
      .from('profiles')
      .upsert(
        { id: created.user!.id, email, role, full_name: body.full_name ?? null },
        { onConflict: 'id' },
      );

    const emailed = await sendTempPasswordEmail(email, tempPassword);
    return json({ ok: true, email, role, tempPassword, emailed });
  }

  if (action === 'delete') {
    const email = (body.email ?? '').trim().toLowerCase();
    if (!email) return json({ error: 'Email requerido' }, 400);
    const { data: prof } = await admin.from('profiles').select('id').eq('email', email).single();
    if (!prof) return json({ error: 'Usuario no encontrado' }, 404);
    const { error } = await admin.auth.admin.deleteUser(prof.id);
    if (error) return json({ error: error.message }, 400);
    return json({ ok: true });
  }

  return json({ error: 'Acción no soportada' }, 400);
});
