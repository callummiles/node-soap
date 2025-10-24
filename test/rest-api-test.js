'use strict';

var assert = require('assert');
var express = require('express');
var bodyParser = require('body-parser');
const axios = require('axios');
var expressServer;
var server;
var url;

describe('REST API - GetLastTradePrice endpoint', function () {
  before(function (done) {
    expressServer = express();
    expressServer.use(bodyParser.json());

    expressServer.post('/api/trade-price', async function (req, res) {
      try {
        if (req.headers['x-some-token']) {
          return res.json({ price: req.headers['x-some-token'] });
        }

        const { tickerSymbol } = req.body;

        if (tickerSymbol === 'trigger error') {
          throw new Error('triggered server error');
        }

        if (tickerSymbol === 'Async') {
          return res.json({ price: 19.56 });
        }

        if (tickerSymbol === 'Promise Error') {
          try {
            await Promise.reject(new Error('triggered server error'));
          } catch (err) {
            return res.status(500).json({ error: err.message });
          }
        }

        if (tickerSymbol === 'Promise') {
          const result = await Promise.resolve({ price: 13.76 });
          return res.json(result);
        }

        if (tickerSymbol === 'SOAP Fault v1.2') {
          return res.status(400).json({
            error: 'Processing Error',
            code: 'soap:Sender',
            subcode: 'rpc:BadArguments',
          });
        }

        if (tickerSymbol === 'SOAP Fault v1.1') {
          return res.status(400).json({
            error: 'Error while processing arguments',
            code: 'soap:Client.BadArguments',
          });
        }

        return res.json({ price: 19.56, tax: -1.23, other: 20.001 });
      } catch (err) {
        return res.status(500).json({ error: err.message });
      }
    });

    server = expressServer.listen(51516, function () {
      url = 'http://' + server.address().address + ':' + server.address().port;
      if (server.address().address === '0.0.0.0' || server.address().address === '::') {
        url = 'http://127.0.0.1:' + server.address().port;
      }
      done();
    });
  });

  after(function () {
    server.close();
  });

  it('should return price from x-some-token header when present', function (done) {
    axios
      .post(
        url + '/api/trade-price',
        { tickerSymbol: 'ANY' },
        {
          headers: {
            'x-some-token': '42.50',
            'Content-Type': 'application/json',
          },
        },
      )
      .then((res) => {
        assert.equal(res.status, 200);
        assert.deepEqual(res.data, { price: '42.50' });
        done();
      })
      .catch((err) => {
        done(err);
      });
  });

  it('should return 500 error when tickerSymbol is "trigger error"', function (done) {
    axios
      .post(
        url + '/api/trade-price',
        { tickerSymbol: 'trigger error' },
        {
          headers: {
            'Content-Type': 'application/json',
          },
        },
      )
      .then(() => {
        done(new Error('Expected request to fail'));
      })
      .catch((err) => {
        assert.equal(err.response.status, 500);
        assert.equal(err.response.data.error, 'triggered server error');
        done();
      });
  });

  it('should handle "Async" tickerSymbol with callback pattern', function (done) {
    axios
      .post(
        url + '/api/trade-price',
        { tickerSymbol: 'Async' },
        {
          headers: {
            'Content-Type': 'application/json',
          },
        },
      )
      .then((res) => {
        assert.equal(res.status, 200);
        assert.deepEqual(res.data, { price: 19.56 });
        done();
      })
      .catch((err) => {
        done(err);
      });
  });

  it('should handle "Promise" tickerSymbol with resolved promise', function (done) {
    axios
      .post(
        url + '/api/trade-price',
        { tickerSymbol: 'Promise' },
        {
          headers: {
            'Content-Type': 'application/json',
          },
        },
      )
      .then((res) => {
        assert.equal(res.status, 200);
        assert.deepEqual(res.data, { price: 13.76 });
        done();
      })
      .catch((err) => {
        done(err);
      });
  });

  it('should return 500 error when tickerSymbol is "Promise Error"', function (done) {
    axios
      .post(
        url + '/api/trade-price',
        { tickerSymbol: 'Promise Error' },
        {
          headers: {
            'Content-Type': 'application/json',
          },
        },
      )
      .then(() => {
        done(new Error('Expected request to fail'));
      })
      .catch((err) => {
        assert.equal(err.response.status, 500);
        assert.equal(err.response.data.error, 'triggered server error');
        done();
      });
  });

  it('should return 400 error for "SOAP Fault v1.2" tickerSymbol', function (done) {
    axios
      .post(
        url + '/api/trade-price',
        { tickerSymbol: 'SOAP Fault v1.2' },
        {
          headers: {
            'Content-Type': 'application/json',
          },
        },
      )
      .then(() => {
        done(new Error('Expected request to fail'));
      })
      .catch((err) => {
        assert.equal(err.response.status, 400);
        assert.equal(err.response.data.error, 'Processing Error');
        assert.equal(err.response.data.code, 'soap:Sender');
        assert.equal(err.response.data.subcode, 'rpc:BadArguments');
        done();
      });
  });

  it('should return 400 error for "SOAP Fault v1.1" tickerSymbol', function (done) {
    axios
      .post(
        url + '/api/trade-price',
        { tickerSymbol: 'SOAP Fault v1.1' },
        {
          headers: {
            'Content-Type': 'application/json',
          },
        },
      )
      .then(() => {
        done(new Error('Expected request to fail'));
      })
      .catch((err) => {
        assert.equal(err.response.status, 400);
        assert.equal(err.response.data.error, 'Error while processing arguments');
        assert.equal(err.response.data.code, 'soap:Client.BadArguments');
        done();
      });
  });

  it('should return default response for any other tickerSymbol', function (done) {
    axios
      .post(
        url + '/api/trade-price',
        { tickerSymbol: 'AAPL' },
        {
          headers: {
            'Content-Type': 'application/json',
          },
        },
      )
      .then((res) => {
        assert.equal(res.status, 200);
        assert.deepEqual(res.data, { price: 19.56, tax: -1.23, other: 20.001 });
        done();
      })
      .catch((err) => {
        done(err);
      });
  });
});
