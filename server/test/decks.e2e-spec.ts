import request from 'supertest';
import {
  ORIGIN,
  TestContext,
  createTestApp,
  resetDatabase,
  sampleDeck,
  signupAgent,
} from './helpers';

describe('Decks (e2e)', () => {
  let ctx: TestContext;
  let http: ReturnType<TestContext['app']['getHttpServer']>;

  beforeAll(async () => {
    ctx = await createTestApp();
    http = ctx.app.getHttpServer();
  });

  beforeEach(async () => {
    await resetDatabase(ctx.db);
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  const create = async (agent: request.Agent, body: object) =>
    agent.post('/api/v1/decks').set('Origin', ORIGIN).send(body);

  describe('create and read', () => {
    it('creates a private deck owned by the caller', async () => {
      const { agent, user } = await signupAgent(ctx.app);
      const res = await create(agent, sampleDeck('Capitals'));
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        title: 'Capitals',
        isPublic: false,
        pinned: false,
        cardCount: 4,
        isOwner: true,
        owner: { id: user.id, username: user.username },
      });
      expect(res.body.owner).not.toHaveProperty('email');
    });

    it('requires authentication to create', async () => {
      await request(http).post('/api/v1/decks').send(sampleDeck()).expect(401);
    });

    it('validates cards', async () => {
      const { agent } = await signupAgent(ctx.app);
      expect((await create(agent, { title: 'Empty', cards: [] })).status).toBe(400);
      expect(
        (await create(agent, { title: 'Blank', cards: [{ question: '  ', answer: 'x' }] })).status,
      ).toBe(400);
      expect(
        (await create(agent, { title: '', cards: [{ question: 'q', answer: 'a' }] })).status,
      ).toBe(400);
      const tooMany = Array.from({ length: 501 }, (_, i) => ({ question: `q${i}`, answer: 'a' }));
      expect((await create(agent, { title: 'Huge', cards: tooMany })).status).toBe(400);
    });

    it('enforces unique titles per user, but not across users', async () => {
      const a = await signupAgent(ctx.app);
      const b = await signupAgent(ctx.app);
      expect((await create(a.agent, sampleDeck('Same'))).status).toBe(201);
      expect((await create(a.agent, sampleDeck('Same'))).status).toBe(409);
      expect((await create(b.agent, sampleDeck('Same'))).status).toBe(201);
    });
  });

  describe('authorization', () => {
    it('hides private decks from other users and anonymous visitors (404, not 403)', async () => {
      const owner = await signupAgent(ctx.app);
      const other = await signupAgent(ctx.app);
      const { body } = await create(owner.agent, sampleDeck());

      await owner.agent.get(`/api/v1/decks/${body.id}`).expect(200);
      await other.agent.get(`/api/v1/decks/${body.id}`).expect(404);
      await request(http).get(`/api/v1/decks/${body.id}`).expect(404);
      await other.agent
        .patch(`/api/v1/decks/${body.id}`)
        .set('Origin', ORIGIN)
        .send({ title: 'pwned' })
        .expect(404);
      await other.agent.delete(`/api/v1/decks/${body.id}`).set('Origin', ORIGIN).expect(404);
    });

    it('lets anyone read a public deck but only the owner modify it', async () => {
      const owner = await signupAgent(ctx.app);
      const other = await signupAgent(ctx.app);
      const { body } = await create(owner.agent, { ...sampleDeck(), isPublic: true, pinned: true });

      const anon = await request(http).get(`/api/v1/decks/${body.id}`).expect(200);
      expect(anon.body).toMatchObject({ isOwner: false, pinned: false });
      expect(anon.body.cards).toHaveLength(4);

      await other.agent
        .patch(`/api/v1/decks/${body.id}`)
        .set('Origin', ORIGIN)
        .send({ title: 'pwned' })
        .expect(403);
      await other.agent.delete(`/api/v1/decks/${body.id}`).set('Origin', ORIGIN).expect(403);
      await owner.agent.get(`/api/v1/decks/${body.id}`).expect(200);
    });

    it('rejects attempts to reassign ownership via the body', async () => {
      const owner = await signupAgent(ctx.app);
      const { body } = await create(owner.agent, sampleDeck());
      await owner.agent
        .patch(`/api/v1/decks/${body.id}`)
        .set('Origin', ORIGIN)
        .send({ userId: '00000000-0000-4000-8000-000000000000' })
        .expect(400);
    });

    it('rejects malformed ids with 400', async () => {
      await request(http).get('/api/v1/decks/not-a-uuid').expect(400);
    });
  });

  describe('update and delete', () => {
    it('partially updates only provided fields', async () => {
      const { agent } = await signupAgent(ctx.app);
      const { body } = await create(agent, sampleDeck('Original'));

      const pinned = await agent
        .patch(`/api/v1/decks/${body.id}`)
        .set('Origin', ORIGIN)
        .send({ pinned: true })
        .expect(200);
      expect(pinned.body).toMatchObject({ title: 'Original', pinned: true, cardCount: 4 });

      const renamed = await agent
        .patch(`/api/v1/decks/${body.id}`)
        .set('Origin', ORIGIN)
        .send({ title: 'Renamed', cards: [{ question: 'only', answer: 'one' }] })
        .expect(200);
      expect(renamed.body).toMatchObject({ title: 'Renamed', pinned: true, cardCount: 1 });
    });

    it('deletes a deck', async () => {
      const { agent } = await signupAgent(ctx.app);
      const { body } = await create(agent, sampleDeck());
      await agent.delete(`/api/v1/decks/${body.id}`).set('Origin', ORIGIN).expect(204);
      await agent.get(`/api/v1/decks/${body.id}`).expect(404);
    });
  });

  describe('listing', () => {
    it('lists own decks with pinned first, search and pagination', async () => {
      const { agent } = await signupAgent(ctx.app);
      for (const title of ['Alpha', 'Beta', 'Gamma', 'Delta 100%']) {
        await create(agent, sampleDeck(title));
      }
      const gamma = (await agent.get('/api/v1/decks?search=gam')).body.items[0];
      await agent.patch(`/api/v1/decks/${gamma.id}`).set('Origin', ORIGIN).send({ pinned: true });

      const list = await agent.get('/api/v1/decks?sort=title&order=asc').expect(200);
      expect(list.body.items.map((d: { title: string }) => d.title)).toEqual([
        'Gamma',
        'Alpha',
        'Beta',
        'Delta 100%',
      ]);
      expect(list.body).toMatchObject({ total: 4, page: 1, totalPages: 1 });

      const page2 = await agent
        .get('/api/v1/decks?limit=3&page=2&sort=title&order=asc')
        .expect(200);
      expect(page2.body).toMatchObject({ total: 4, page: 2, totalPages: 2 });
      expect(page2.body.items).toHaveLength(1);

      // LIKE wildcards are matched literally.
      const pct = await agent.get(`/api/v1/decks?search=${encodeURIComponent('%')}`).expect(200);
      expect(pct.body.items.map((d: { title: string }) => d.title)).toEqual(['Delta 100%']);
    });

    it('caps page size', async () => {
      const { agent } = await signupAgent(ctx.app);
      await agent.get('/api/v1/decks?limit=1000').expect(400);
    });

    it('public catalogue contains only public decks and works anonymously', async () => {
      const a = await signupAgent(ctx.app);
      await create(a.agent, { ...sampleDeck('Visible'), isPublic: true });
      await create(a.agent, sampleDeck('Hidden'));

      const res = await request(http).get('/api/v1/decks/public').expect(200);
      expect(res.body.items.map((d: { title: string }) => d.title)).toEqual(['Visible']);
      expect(res.body.items[0]).not.toHaveProperty('cards');
    });
  });

  describe('copy', () => {
    it("copies another user's public deck into the caller's library as private", async () => {
      const owner = await signupAgent(ctx.app);
      const other = await signupAgent(ctx.app);
      const { body } = await create(owner.agent, { ...sampleDeck('Shared'), isPublic: true });

      const first = await other.agent
        .post(`/api/v1/decks/${body.id}/copy`)
        .set('Origin', ORIGIN)
        .expect(201);
      expect(first.body).toMatchObject({
        title: 'Shared (copy)',
        isPublic: false,
        isOwner: true,
        cardCount: 4,
      });
      const second = await other.agent
        .post(`/api/v1/decks/${body.id}/copy`)
        .set('Origin', ORIGIN)
        .expect(201);
      expect(second.body.title).toBe('Shared (copy 2)');
    });

    it('cannot copy a private deck of another user', async () => {
      const owner = await signupAgent(ctx.app);
      const other = await signupAgent(ctx.app);
      const { body } = await create(owner.agent, sampleDeck());
      await other.agent.post(`/api/v1/decks/${body.id}/copy`).set('Origin', ORIGIN).expect(404);
    });
  });

  describe('quiz', () => {
    it('generates a multiple-choice quiz from the deck', async () => {
      const { agent } = await signupAgent(ctx.app);
      const { body } = await create(agent, sampleDeck());
      const quiz = await agent.get(`/api/v1/decks/${body.id}/quiz?count=2`).expect(200);
      expect(quiz.body.questions).toHaveLength(2);
      for (const q of quiz.body.questions) {
        expect(q.options).toHaveLength(4);
        expect(q.options[q.correctOption]).toBe(`A${q.cardIndex + 1}`);
      }
    });

    it('respects deck visibility', async () => {
      const { agent } = await signupAgent(ctx.app);
      const { body } = await create(agent, sampleDeck());
      await request(http).get(`/api/v1/decks/${body.id}/quiz`).expect(404);
    });
  });

  describe('account deletion', () => {
    it('requires the password and cascades to decks', async () => {
      const { agent } = await signupAgent(ctx.app);
      const { body } = await create(agent, { ...sampleDeck(), isPublic: true });

      await agent
        .delete('/api/v1/users/me')
        .set('Origin', ORIGIN)
        .send({ password: 'Wrong-pass-1' })
        .expect(401);
      await agent
        .delete('/api/v1/users/me')
        .set('Origin', ORIGIN)
        .send({ password: 'Valid-password-1' })
        .expect(204);

      await request(http).get(`/api/v1/decks/${body.id}`).expect(404);
      await agent.get('/api/v1/users/me').expect(401);
    });
  });
});
