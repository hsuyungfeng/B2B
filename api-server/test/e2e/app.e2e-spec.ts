import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  describe('API Documentation', () => {
    it('/api (GET) - should return Swagger UI', () => {
      return request(app.getHttpServer())
        .get('/api')
        .expect(200)
        .expect('Content-Type', /html/);
    });

    it('/api-json (GET) - should return OpenAPI spec', () => {
      return request(app.getHttpServer())
        .get('/api-json')
        .expect(200)
        .expect('Content-Type', /json/);
    });
  });

  describe('Authentication', () => {
    it('/auth/login (POST) - should require credentials', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({})
        .expect(400); // Bad request due to missing credentials
    });

    it('/auth/register (POST) - should require registration data', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({})
        .expect(400); // Bad request due to missing data
    });
  });
});
