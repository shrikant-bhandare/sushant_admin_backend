const swaggerJsdoc = require("swagger-jsdoc");
const swaggerUi = require("swagger-ui-express");

const options = {
    definition: {
        openapi: "3.0.0",
        info: {
            title: "Sushant Computerized Mobile Repaire Center API",
            version: "1.0.0",
            description: "API documentation for Sushant Computerized Mobile Repaire Center backend services",
        },
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT",
                },
            },
        },
        security: [{ bearerAuth: [] }],
    },
    apis: ["./routes/*.js", "./models/*.js"],
    basePath: "/api",
};

const specs = swaggerJsdoc(options);

// Basic auth middleware for Swagger docs
const swaggerBasicAuth = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Basic ')) {
        res.set('WWW-Authenticate', 'Basic realm="Swagger Docs"');
        return res.status(401).send('Authentication required to view API docs.');
    }

    const base64Credentials = authHeader.split(' ')[1];
    const credentials = Buffer.from(base64Credentials, 'base64').toString('ascii');
    const [username, password] = credentials.split(':');

    const validUser = process.env.SWAGGER_USER || 'admin';
    const validPass = process.env.SWAGGER_PASSWORD || 'iFixer@2026';

    if (username === validUser && password === validPass) {
        return next();
    }

    res.set('WWW-Authenticate', 'Basic realm="Swagger Docs"');
    return res.status(401).send('Invalid credentials.');
};

module.exports = (app) => {
    app.use("/api-docs", swaggerBasicAuth, swaggerUi.serve, swaggerUi.setup(specs));
};
