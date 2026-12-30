# ShopSphere

![CI](https://github.com/Veerendra41/shopsphere/actions/workflows/ci.yml/badge.svg)

E-commerce app built with MongoDB, Express, Angular and Node.js.

## Features
- JWT login with customer and admin roles
- Search, category filter, price sort, sizes, cart, wishlist
- Demo payment (mock) and cash on delivery; Razorpay integration code included
- Order history, cancel with stock restore
- Admin: manage products and order status
- Helmet, rate limiting, API tests, Docker, CI

## Architecture
    Angular -> Express REST API -> MongoDB
                     |
                  Razorpay

## Run locally
Create `.env` with `JWT_SECRET`, `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.

    sudo docker-compose up -d
    sudo docker-compose exec api node seed.js   # first time only; replaces products
    cd shop-ui && npm install
    npx ng serve --proxy-config proxy.conf.json

## Tests
    sudo docker-compose exec -e MONGO_URI=mongodb://mongo:27017/shopsphere_test api npm test

## Known limitations
No payment webhooks or automatic refunds yet.

## Screenshots
![Homepage](screenshots/home.png)
![Product page](screenshots/product.png)
![Admin dashboard](screenshots/admin.png)
