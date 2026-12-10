# FarmDirect
[Open FarmDirect on Vercel](https://farmdirect-ivory-six.vercel.app/) | [Download the Word report](./docs/project-report.docx?raw=true)

A browser-local produce market simulator. Create and edit listings, filter the catalogue, add stock to a sample basket, and record local sample orders. Nothing is sent to growers or buyers. There are no actual transactions, payment fields, deliveries, accounts, or external data.

1. Add an item with category, unit, price in rupees and available stock.
2. Add items to the sample basket up to the stock limit.
3. Record a sample order to clear the basket and reduce stock. Reloading preserves the local catalogue and order history.

Run with VS Code Live Server or serve the folder via a static HTTP server. No build step. To repeat the tests, install Python Playwright and Chromium and run `python tests.py`. The app itself only uses HTML, CSS and JavaScript.
