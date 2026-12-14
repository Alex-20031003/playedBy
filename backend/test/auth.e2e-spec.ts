import { randomUUID } from 'node:crypto';
import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { Prisma } from '../src/generated/prisma/client.js';
import { DatabaseService } from '../src/modules/database/database.service.js';

interface TestUser {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
}

interface TestSession {
  id: string;
  userId: string;
  createdAt: Date;
  expiresAt: Date;
  lastActiveAt: Date;
}

function createDatabaseDouble() {
  const users = new Map<string, TestUser>();
  const sessions = new Map<string, TestSession>();
  return {
    user: {
      create: async ({ data }: { data: Omit<TestUser, 'id'> }) => {
        if (
          [...users.values()].some(
            (user) =>
              user.username === data.username || user.email === data.email,
          )
        ) {
          throw new Prisma.PrismaClientKnownRequestError(
            'Unique constraint failed',
            {
              code: 'P2002',
              clientVersion: '7.10.1',
            },
          );
        }
        const user = { id: randomUUID(), ...data };
        users.set(user.id, user);
        return { id: user.id, username: user.username, email: user.email };
      },
      findFirst: async ({
        where,
      }: {
        where: { OR: { username?: string; email?: string }[] };
      }) =>
        [...users.values()].find((user) =>
          where.OR.some(
            (filter) =>
              filter.username === user.username || filter.email === user.email,
          ),
        ) ?? null,
      findUnique: async ({ where }: { where: { id: string } }) => {
        const user = users.get(where.id);
        return user
          ? { id: user.id, username: user.username, email: user.email }
          : null;
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: { passwordHash: string };
      }) => {
        const user = users.get(where.id)!;
        user.passwordHash = data.passwordHash;
      },
    },
    session: {
      create: async ({ data }: { data: TestSession }) => {
        sessions.set(data.id, data);
      },
      findUnique: async ({ where }: { where: { id: string } }) =>
        sessions.get(where.id) ?? null,
      updateMany: async ({
        where,
        data,
      }: {
        where: { id: string; lastActiveAt: { lt: Date } };
        data: { lastActiveAt: Date };
      }) => {
        const session = sessions.get(where.id);
        if (session && session.lastActiveAt < where.lastActiveAt.lt)
          session.lastActiveAt = data.lastActiveAt;
      },
      deleteMany: async ({
        where,
      }: {
        where: { id?: string; userId?: string };
      }) => {
        let count = 0;
        for (const [id, session] of sessions) {
          if (id === where.id || session.userId === where.userId) {
            sessions.delete(id);
            count++;
          }
        }
        return { count };
      },
      findMany: async ({ where }: { where: { userId: string } }) =>
        [...sessions.values()].filter(
          (session) => session.userId === where.userId,
        ),
    },
  };
}

describe('Local authentication (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(DatabaseService)
      .useValue(createDatabaseDouble())
      .overrideProvider(PasswordHasher)
      .useValue(new PasswordHasher({ logN: 10 }))
      .compile();
    app = module.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    app.enableCsrfProtection({ trustedOrigins: ['http://localhost:3000'] });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('registers, authenticates with either identifier, and revokes a session', async () => {
    const server = app.getHttpServer();
    const credentials = {
      username: 'Player_One',
      email: 'PLAYER@example.com',
      password: 'a secure password',
    };
    const signedUp = await request(server)
      .post('/auth/sign-up')
      .send(credentials)
      .expect(201);
    expect(signedUp.body).toMatchObject({
      username: 'player_one',
      email: 'player@example.com',
    });
    expect(signedUp.body).not.toHaveProperty('passwordHash');
    const cookie = signedUp.headers['set-cookie'];
    expect(cookie).toBeDefined();

    await request(server).get('/auth/me').expect(401);
    await request(server)
      .get('/auth/me')
      .set('Cookie', cookie)
      .expect(200)
      .expect(({ body }) => expect(body.username).toBe('player_one'));

    await request(server)
      .post('/auth/sign-out')
      .set('Cookie', cookie)
      .expect(204);
    await request(server).get('/auth/me').set('Cookie', cookie).expect(401);

    await request(server)
      .post('/auth/sign-in')
      .send({ identifier: 'PLAYER_ONE', password: credentials.password })
      .expect(200);
    await request(server)
      .post('/auth/sign-in')
      .send({
        identifier: 'player@example.com',
        password: credentials.password,
      })
      .expect(200);
    await request(server)
      .post('/auth/sign-up')
      .send({ ...credentials, username: 'different' })
      .expect(409);
  });

  it('rejects invalid input and credentials', async () => {
    const server = app.getHttpServer();
    await request(server)
      .post('/auth/sign-up')
      .send({ username: 'x', email: 'invalid', password: 'short' })
      .expect(400);
    await request(server)
      .post('/auth/sign-in')
      .send({ identifier: 'player_one', password: 'wrong' })
      .expect(401);
    await request(server)
      .post('/auth/sign-in')
      .send({ identifier: 'missing', password: 'wrong' })
      .expect(401);
    await request(server)
      .post('/auth/sign-in')
      .set('Origin', 'https://other.example')
      .send({ identifier: 'player_one', password: 'a secure password' })
      .expect(403);
  });
});
