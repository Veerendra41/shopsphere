# ShopSphere

![CI](https://github.com/Veerendra41/shopsphere/actions/workflows/ci.yml/badge.svg)

E-commerce app built with MongoDB, Express, Angular and Node.js.

**Live demo:** https://shopsphere-9s7z.onrender.com
(demo payments only; first load can take about a minute)

## Features
- ★ Star Points rewards: earn on delivery, redeem at checkout
- Ratings and reviews from verified buyers
- Delivery location: browser geolocation or manual city and PIN
- Responsive layouts for mobile, tablet and desktop
- JWT login with customer and admin roles
- Search, category filter, price sort, sizes, cart, wishlist
- Mock payment flow and cash on delivery; Razorpay integration code included
- Order history, cancellation with stock restore
- Admin dashboard: products and order status
- Helmet, rate limiting, API tests, Docker, GitHub Actions CI

## Screenshots
![Homepage](screenshots/home.png)
![Product page](screenshots/product.png)
![Admin dashboard](screenshots/admin.png)

## Run locally
Create `.env` with `JWT_SECRET=<long random text>`, then:

    sudo docker-compose up -d
    sudo docker-compose exec api node seed.js   # first time only; replaces products
    cd shop-ui && npm install
    npx ng serve --proxy-config proxy.conf.json

Open http://localhost:4200

## Tests
    sudo docker-compose exec -e MONGO_URI=mongodb://mongo:27017/shopsphere_test api npm test

## Known limitations
No real payments, webhooks or refunds.
