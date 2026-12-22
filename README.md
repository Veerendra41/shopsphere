# ShopSphere

Needs Node.js (current LTS) and MongoDB running locally.

## Backend
    cd backend
    npm install
    cp .env.example .env     # set JWT_SECRET
    npm run seed             # WARNING: replaces all products with samples
    npm start

## Frontend (second terminal, from the shopsphere folder)
    npx @angular/cli@latest new shop-ui --defaults --skip-git
    cp -r frontend/src/. shop-ui/src/
    cp frontend/proxy.conf.json shop-ui/
    cd shop-ui
    npx ng serve --proxy-config proxy.conf.json

Open http://localhost:4200

## Make yourself admin
Register on the site, then in mongosh:

    use shopsphere
    db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })

Log in again (API/Postman) to get an admin token.

## Not built yet
Wishlist, admin dashboard screens (the APIs exist), category management,
online payment, saved login and cart after refresh, separate Angular pages and routing.
