/* eslint-disable no-console */
import assert from 'node:assert';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { loadConfig } from '../src/api/config/config-loader.js';
import { MongoInstaller } from '../src/api/installers/mongo.installer.js';
import { createApp, registerLayers } from '../src/api/app.js';
import { UserModel } from '../src/domain/documents/user.document.js';
import { RefreshTokenModel } from '../src/domain/documents/refresh-token.document.js';
import { ChatModel } from '../src/domain/documents/chat.document.js';
import { MessageModel } from '../src/domain/documents/message.document.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function request(
  baseUrl: string,
  method: string,
  urlPath: string,
  body: unknown = null,
  token: string | null = null,
) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let json: Record<string, any>;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: res.status, json };
}

async function verifyDeploymentFiles() {
  const rootDir = path.resolve(__dirname, '../..');
  const backendDir = path.resolve(__dirname, '..');

  const requiredFiles = [
    path.join(rootDir, 'docs', 'PDR.md'),
    path.join(rootDir, 'docs', 'RUN_GUIDE.md'),
    path.join(backendDir, '.gitignore'),
    path.join(backendDir, 'render.yaml'),
    path.join(backendDir, 'Dockerfile'),
    path.join(backendDir, 'tsconfig.json'),
    path.join(backendDir, 'package.json'),
    path.join(backendDir, '.env.example'),
    path.join(backendDir, '.env'),
    path.join(backendDir, 'dist', 'api', 'index.js'),
  ];

  for (const filePath of requiredFiles) {
    assert(fs.existsSync(filePath), `Missing deployment/project file: ${filePath}`);
  }

  const pkg = JSON.parse(
    fs.readFileSync(path.join(backendDir, 'package.json'), 'utf8'),
  );
  assert.strictEqual(
    pkg.scripts?.start,
    'node dist/api/index.js',
    'package.json start script must run compiled dist/api/index.js',
  );
  console.log('[PASS] Clean-Architecture build & deployment files verified');
}

async function run() {
  await verifyDeploymentFiles();

  const config = loadConfig();
  console.log('[INFO] Connecting to MongoDB Atlas (db: gemini)...');
  await MongoInstaller.install(config);
  console.log('[PASS] MongoDB Atlas connected successfully');

  await registerLayers(config);
  const app = createApp(config);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert(address && typeof address === 'object');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  console.log(`[INFO] Ephemeral test server listening at ${baseUrl}`);

  const testEmail = `verify_${Date.now()}@example.com`;
  let createdUserId: string | null = null;

  try {
    // 1. Health check
    const health = await request(baseUrl, 'GET', '/api/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.json.db, 'connected');
    console.log('[PASS] GET /api/health ->', health.json);

    // 2. Guest Temporary Chat (Gemini API key + Neon alias + zero DB persistence)
    const guestChat = await request(baseUrl, 'POST', '/api/chat/send', {
      message: 'Reply with exact word: GEMINI_KEY_OK',
      model: 'neon',
    });
    assert.strictEqual(
      guestChat.status,
      200,
      `Gemini API call failed: ${JSON.stringify(guestChat.json)}`,
    );
    assert.strictEqual(guestChat.json.isTemporary, true);
    assert(guestChat.json.reply && guestChat.json.reply.length > 0);
    console.log('[PASS] Gemini API Key & neon model verified via Guest Chat');

    // 3. Multimodal Image Chat test (1x1 red PNG)
    const sampleRedPixelPng =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';
    const imageChat = await request(baseUrl, 'POST', '/api/chat/send', {
      message: 'Describe this image briefly in one short sentence.',
      images: [{ mimeType: 'image/png', dataBase64: sampleRedPixelPng }],
      model: 'gemini-3.5-flash-lite',
    });
    assert.strictEqual(imageChat.status, 200);
    assert(imageChat.json.reply && imageChat.json.reply.length > 0);
    console.log('[PASS] Multimodal Image Chat verified:', imageChat.json.reply);

    // 4. Auth Register (30m access + 1d refresh)
    const reg = await request(baseUrl, 'POST', '/api/auth/register', {
      name: 'Verify User',
      email: testEmail,
      password: 'Password123!',
    });
    assert.strictEqual(reg.status, 201);
    assert(reg.json.accessToken && reg.json.refreshToken);
    createdUserId = reg.json.user.id;
    console.log('[PASS] POST /api/auth/register');

    // 5. Refresh Token Rotation
    const refreshed = await request(baseUrl, 'POST', '/api/auth/refresh', {
      refreshToken: reg.json.refreshToken,
    });
    assert.strictEqual(refreshed.status, 200);
    console.log('[PASS] POST /api/auth/refresh (token rotation)');

    const accessToken = refreshed.json.accessToken as string;
    const refreshToken = refreshed.json.refreshToken as string;

    // 6. Logged-in Explicit Temporary Chat (0 DB rows)
    const tempAuthChat = await request(
      baseUrl,
      'POST',
      '/api/chat/send',
      { message: 'Say hi in 3 words', isTemporary: true },
      accessToken,
    );
    assert.strictEqual(tempAuthChat.status, 200);
    assert.strictEqual(tempAuthChat.json.isTemporary, true);
    const chatsAfterTemp = await ChatModel.countDocuments({ userId: createdUserId });
    assert.strictEqual(chatsAfterTemp, 0);
    console.log('[PASS] Logged-in Temporary Chat (0 DB rows created)');

    // 7. Persistent Chat CRUD
    const persistentChat = await request(
      baseUrl,
      'POST',
      '/api/chat/send',
      { message: 'What is 2 + 2? Reply briefly.', isTemporary: false },
      accessToken,
    );
    assert.strictEqual(persistentChat.status, 200);
    assert.strictEqual(persistentChat.json.isTemporary, false);
    const chatId = persistentChat.json.chat.id as string;

    const listRes = await request(baseUrl, 'GET', '/api/chats', null, accessToken);
    assert.strictEqual(listRes.status, 200);
    assert.strictEqual(listRes.json.chats.length, 1);

    const getRes = await request(
      baseUrl,
      'GET',
      `/api/chats/${chatId}`,
      null,
      accessToken,
    );
    assert.strictEqual(getRes.status, 200);
    assert.strictEqual(getRes.json.messages.length, 2);

    const renameRes = await request(
      baseUrl,
      'PATCH',
      `/api/chats/${chatId}`,
      { title: 'Renamed Verify Chat' },
      accessToken,
    );
    assert.strictEqual(renameRes.status, 200);
    assert.strictEqual(renameRes.json.chat.title, 'Renamed Verify Chat');

    const delRes = await request(
      baseUrl,
      'DELETE',
      `/api/chats/${chatId}`,
      null,
      accessToken,
    );
    assert.strictEqual(delRes.status, 200);
    console.log('[PASS] Persistent Chat CRUD + MongoDB persistence verified');

    // 8. Logout & Refresh Revocation
    const logoutRes = await request(baseUrl, 'POST', '/api/auth/logout', {
      refreshToken,
    });
    assert.strictEqual(logoutRes.status, 200);
    const reuseRes = await request(baseUrl, 'POST', '/api/auth/refresh', {
      refreshToken,
    });
    assert.strictEqual(reuseRes.status, 401);
    console.log('[PASS] Logout & Refresh Token revocation verified');

    // 9. Google OAuth start/poll & invalid token rejection
    const googleStart = await request(baseUrl, 'GET', '/api/auth/google/start');
    assert.strictEqual(googleStart.status, 200);
    assert(googleStart.json.authUrl.includes('accounts.google.com/o/oauth2/v2/auth'));

    const googlePoll = await request(
      baseUrl,
      'GET',
      `/api/auth/google/poll?state=${encodeURIComponent(googleStart.json.state)}`,
    );
    assert.strictEqual(googlePoll.status, 200);
    assert.strictEqual(googlePoll.json.ready, false);

    const invalidGoogle = await request(baseUrl, 'POST', '/api/auth/google', {
      idToken: 'invalid.google.token',
    });
    assert.strictEqual(invalidGoogle.status, 401);
    console.log('[PASS] Google OAuth start/poll & token rejection verified');

    console.log('\nALL CLEAN-ARCHITECTURE LOCAL & DEPLOYMENT CHECKS PASSED!');
  } finally {
    if (createdUserId) {
      await MessageModel.deleteMany({ userId: createdUserId });
      await ChatModel.deleteMany({ userId: createdUserId });
      await RefreshTokenModel.deleteMany({ userId: createdUserId });
      await UserModel.deleteOne({ _id: createdUserId });
    }
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await MongoInstaller.disconnect();
  }
}

run().catch((err) => {
  console.error('\n[FAIL]', err);
  process.exit(1);
});
