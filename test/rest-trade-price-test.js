'use strict';

var assert = require('assert');
var express = require('express');
var bodyParser = require('body-parser');
const axios = require('axios');

describe('REST Trade Price Endpoint', function () {
  var expressServer;
  var server;
  var url;

  before(function (done) {
    expressServer = express();
    expressServer.use(bodyParser.json());

    expressServer.post('/api/trade-price', async (req, res) => {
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

    server = expressServer.listen(0, function () {
      var port = server.address().port;
      url = 'http://127.0.0.1:' + port;
      done();
    });
  });

  after(function () {
    server.close();
  });

  it('should return default price for normal ticker symbol', function (done) {
    axios
      .post(url + '/api/trade-price', { tickerSymbol: 'AAPL' })
      .then((res) => {
        assert.strictEqual(res.status, 200);
        assert.deepStrictEqual(res.data, { price: 19.56, tax: -1.23, other: 20.001 });
        done();
      })
      .catch((err) => {
        done(err);
      });
  });

  it('should return custom token value when X-Some-Token header is present', function (done) {
    axios
      .post(
        url + '/api/trade-price',
        { tickerSymbol: 'AAPL' },
        { headers: { 'X-Some-Token': '42.50' } }
      )
      .then((res) => {
        assert.strictEqual(res.status, 200);
        assert.deepStrictEqual(res.data, { price: '42.50' });
        done();
      })
      .catch((err) => {
        done(err);
      });
  });

  it('should return 500 error when ticker symbol is "trigger error"', function (done) {
    axios
      .post(url + '/api/trade-price', { tickerSymbol: 'trigger error' })
      .then(() => {
        done(new Error('Expected request to fail'));
      })
      .catch((err) => {
        assert.strictEqual(err.response.status, 500);
        assert.strictEqual(err.response.data.error.message, 'triggered server error');
        done();
      });
  });

  it('should handle Async case with callback pattern', function (done) {
    axios
      .post(url + '/api/trade-price', { tickerSymbol: 'Async' })
      .then((res) => {
        assert.strictEqual(res.status, 200);
        assert.deepStrictEqual(res.data, { price: 19.56 });
        done();
      })
      .catch((err) => {
        done(err);
      });
  });

  it('should handle Promise case', function (done) {
    axios
      .post(url + '/api/trade-price', { tickerSymbol: 'Promise' })
      .then((res) => {
        assert.strictEqual(res.status, 200);
        assert.deepStrictEqual(res.data, { price: 13.76 });
        done();
      })
      .catch((err) => {
        done(err);
      });
  });

  it('should return 500 error for Promise Error case', function (done) {
    axios
      .post(url + '/api/trade-price', { tickerSymbol: 'Promise Error' })
      .then(() => {
        done(new Error('Expected request to fail'));
      })
      .catch((err) => {
        assert.strictEqual(err.response.status, 500);
        assert.strictEqual(err.response.data.error.message, 'triggered server error');
        done();
      });
  });

  it('should return 400 error for SOAP Fault v1.2', function (done) {
    axios
      .post(url + '/api/trade-price', { tickerSymbol: 'SOAP Fault v1.2' })
      .then(() => {
        done(new Error('Expected request to fail'));
      })
      .catch((err) => {
        assert.strictEqual(err.response.status, 400);
        assert.deepStrictEqual(err.response.data, {
          error: {
            code: 'soap:Sender',
            subcode: 'rpc:BadArguments',
            message: 'Processing Error'
          }
        });
        done();
      });
  });

  it('should return 400 error for SOAP Fault v1.1', function (done) {
    axios
      .post(url + '/api/trade-price', { tickerSymbol: 'SOAP Fault v1.1' })
      .then(() => {
        done(new Error('Expected request to fail'));
      })
      .catch((err) => {
        assert.strictEqual(err.response.status, 400);
        assert.deepStrictEqual(err.response.data, {
          error: {
            code: 'soap:Client.BadArguments',
            message: 'Error while processing arguments'
          }
        });
        done();
      });
  });
});
