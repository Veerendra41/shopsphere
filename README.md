# ShopSphere

![CI](https://github.com/Veerendra41/shopsphere/actions/workflows/ci.yml/badge.svg)

A responsive e-commerce app built with MongoDB, Express, Angular and Node.js.

**Live demo:** https://shopsphere-9s7z.onrender.com
(demo payments only; first load can take about a minute)

## Features
**Customers**
- JWT login and password reset with email OTP
- Search, category filters, price sort, sizes, cart, wishlist
- Order history and cancellation with stock restore
- Star Points rewards: earn on delivery, redeem at checkout
- Ratings and reviews from verified buyers
- Delivery location: browser geolocation or manual city and PIN

**Admin**
- Product and order management
- Revenue, pending orders, low stock and customer overview

**Engineering**
- Server-side price and stock checks, rate limiting, Helmet
- API tests, GitHub Actions CI, Docker
- Deployed on Render with MongoDB Atlas; email through Brevo API

## Screenshots
![Homepage](screenshots/home.png)
![Product page](screenshots/product.png)
![Admin dashboard](screenshots/admin.png)

## Run locally
Create `.env` with `JWT_SECRET`. For OTP emails add `BREVO_API_KEY` and `MAIL_FROM`.

    sudo docker-compose up -d
    sudo docker-compose exec api node seed.js   # first time only; replaces products
    cd shop-ui && npm install
    npx ng serve --proxy-config proxy.conf.json

## Tests
    sudo docker-compose exec -e MONGO_URI=mongodb://mongo:27017/shopsphere_test api npm test

## Known limitations
Payments are mocked (Razorpay integration code included). No webhooks or refunds.
