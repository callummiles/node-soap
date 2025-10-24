'use strict';

const express = require('express');
const bodyParser = require('body-parser');

const app = express();
const PORT = 3000;

app.use(bodyParser.json());

app.post('/api/trade-price', async (req, res) => {
  try {
    const { tickerSymbol } = req.body;
    const customToken = req.headers['x-some-token'];

    if (customToken) {
      return res.json({ price: customToken });
    }

    if (tickerSymbol === 'trigger error') {
      throw new Error('triggered server error');
    }

    if (tickerSymbol === 'Async') {
      return new Promise((resolve) => {
        setImmediate(() => {
          resolve(res.json({ price: 19.56 }));
        });
      });
    }

    if (tickerSymbol === 'Promise Error') {
      return await Promise.reject(new Error('triggered server error'));
    }

    if (tickerSymbol === 'Promise') {
      return Promise.resolve().then(() => {
        res.json({ price: 13.76 });
      });
    }

    if (tickerSymbol === 'SOAP Fault v1.2') {
      return res.status(400).json({
        error: {
          code: 'soap:Sender',
          subcode: 'rpc:BadArguments',
          message: 'Processing Error'
        }
      });
    }

    if (tickerSymbol === 'SOAP Fault v1.1') {
      return res.status(400).json({
        error: {
          code: 'soap:Client.BadArguments',
          message: 'Error while processing arguments'
        }
      });
    }

    return res.json({ price: 19.56, tax: -1.23, other: 20.001 });

  } catch (error) {
    res.status(500).json({
      error: {
        message: error.message || 'Internal server error'
      }
    });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`REST API server listening on http://localhost:${PORT}`);
  console.log(`Trade price endpoint: POST http://localhost:${PORT}/api/trade-price`);
  console.log(`\nExample request:`);
  console.log(`curl -X POST http://localhost:${PORT}/api/trade-price \\`);
  console.log(`  -H "Content-Type: application/json" \\`);
  console.log(`  -d '{"tickerSymbol": "AAPL"}'`);
  console.log(`\nWith custom header:`);
  console.log(`curl -X POST http://localhost:${PORT}/api/trade-price \\`);
  console.log(`  -H "Content-Type: application/json" \\`);
  console.log(`  -H "X-Some-Token: 42.50" \\`);
  console.log(`  -d '{"tickerSymbol": "AAPL"}'`);
});
