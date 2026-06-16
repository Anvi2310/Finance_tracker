import client from './client.js';
export const getHoldings         = ()  => client.get('/portfolio/holdings');
export const addHolding          = d   => client.post('/portfolio/holdings', d);
export const deleteHolding       = id  => client.delete(`/portfolio/holdings/${id}`);
export const getPortfolioTxns    = ()  => client.get('/portfolio/transactions');
export const addPortfolioTxn     = d   => client.post('/portfolio/transactions', d);
export const getMarketQuotes     = sym => client.get('/portfolio/market', { params: { symbols: sym } });
