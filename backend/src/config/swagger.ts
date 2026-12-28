import swaggerJsdoc from 'swagger-jsdoc';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'LEGPRO HRIS API Documentation',
      version: '1.0.0',
      description: 'REST API endpoints for LEGPRO HRIS client and portal management',
      contact: {
        name: 'LEGPRO Support',
        email: 'support@legpro.com',
      },
    },
    servers: [
      {
        url: 'http://localhost:5000/api',
        description: 'Development Server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: ['./src/modules/**/*.ts', './src/routes/**/*.ts'],
};

export const specs = swaggerJsdoc(options);
